import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/error.js';
import { saveImage, deleteImage } from './storage.service.js';

// Only these recipes count publicly (drafts and private recipes stay hidden)
const visibleRecipes = { visibility: 'public', publishedAt: { not: null } };

export async function getPublicProfile(id) {
    const [user, likesReceived] = await Promise.all([
        prisma.user.findUnique({
            where: { id },
            // "select" = whitelist, so email and passwordHash can never leak
            select: {
                id: true,
                firstName: true,
                lastName: true,
                bio: true,
                avatarUrl: true,
                coverUrl: true,
                createdAt: true,
                badges: {
                    orderBy: { awardedAt: 'desc' },
                    select: {
                        awardedAt: true,
                        badge: { select: { id: true, name: true, icon: true, description: true } },
                    },
                },
                _count: {
                    select: { followers: true, following: true, recipes: { where: visibleRecipes } },
                },
            },
        }),
        prisma.like.count({ where: { recipe: { authorId: id, ...visibleRecipes } } }),
    ]);
    if (!user) throw new AppError('User not found', 404);

    const { badges, _count, ...profile } = user;
    return {
        ...profile,
        badges: badges.map(({ awardedAt, badge }) => ({ ...badge, awardedAt })),
        counts: {
            recipes: _count.recipes,
            followers: _count.followers,
            following: _count.following,
            likesReceived,
        },
    };
}

export async function updateMe(userId, data) {
    return prisma.user.update({
        where: { id: userId },
        data, // only firstName / lastName / bio get here (zod strips everything else)
        omit: { passwordHash: true },
    });
}

export async function updateAvatar(userId, file) {
    if (!file) throw new AppError('No file uploaded (form field "avatar")', 400);

    const current = await prisma.user.findUnique({ where: { id: userId }, select: { avatarUrl: true } });
    if (!current) throw new AppError('Authentication required', 401);

    const avatarUrl = await saveImage(file.buffer, 'avatars');
    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data: { avatarUrl },
            omit: { passwordHash: true },
        });
        await deleteImage(current.avatarUrl); // remove the old file
        return user;
    } catch (err) {
        await deleteImage(avatarUrl); // DB failed: don't leave an orphan file
        throw err;
    }
}