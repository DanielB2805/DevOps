import * as usersService from '../services/users.service.js';

export async function getProfile(req, res) {
    const user = await usersService.getPublicProfile(req.params.id);
    res.json({ user });
}

export async function updateMe(req, res) {
    const user = await usersService.updateMe(req.user.id, req.body);
    res.json({ user });
}

export async function uploadAvatar(req, res) {
    const user = await usersService.updateAvatar(req.user.id, req.file);
    res.json({ user });
}