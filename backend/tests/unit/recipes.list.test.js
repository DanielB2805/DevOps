import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { UNKNOWN_UUID, bearer, createUser } from './helpers.js';

let lena;
let jonas;
let fans;
let slugs;

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

// Published, public recipe; `categories` are slugs, `likes` = [daysAgo, ...] for each like
async function recipe(title, { author = lena, categories = [], likes = [], ...data } = {}) {
  const created = await prisma.recipe.create({
    data: {
      title,
      authorId: author.id,
      publishedAt: daysAgo(1),
      ...data,
      categories: { create: categories.map((slug) => ({ categoryId: slugs[slug] })) },
    },
  });
  for (const [i, ago] of likes.entries()) {
    await prisma.like.create({
      data: { userId: fans[i].id, recipeId: created.id, createdAt: daysAgo(ago) },
    });
  }
  return created;
}

const list = (query = '', user) => {
  const req = request(app).get(`/api/recipes${query}`);
  return user ? req.set(bearer(user)) : req;
};
const titles = async (query, user) => {
  const res = await list(query, user);
  expect(res.status).toBe(200);
  return res.body.items.map((r) => r.title);
};

beforeEach(async () => {
  lena = await createUser({ firstName: 'Lena' });
  jonas = await createUser({ firstName: 'Jonas' });
  fans = [];
  for (let i = 0; i < 5; i++) fans.push(await createUser());
  slugs = {};
  for (const [slug, type] of [
    ['dinner', 'meal'],
    ['lunch', 'meal'],
    ['vegan', 'diet'],
    ['noodles', 'dish'],
  ]) {
    slugs[slug] = (await prisma.category.create({ data: { name: slug, slug, type } })).id;
  }
});

describe('GET /api/recipes (C-20): visibility and pagination', () => {
  it('lists only published, public recipes, newest first, also with a token', async () => {
    await recipe('Old', { publishedAt: daysAgo(5) });
    await recipe('New', { publishedAt: daysAgo(1) });
    await recipe('Draft', { publishedAt: null });
    await recipe('Private', { visibility: 'private' });
    await recipe('Jonas private', { author: jonas, visibility: 'private' });
    expect(await titles('')).toEqual(['New', 'Old']);
    expect(await titles('', lena)).toEqual(['New', 'Old']);
    expect(await titles('?search=private', jonas)).toEqual([]);
  });

  it('paginates filtered results with the right total, and returns cards', async () => {
    for (let i = 1; i <= 5; i++) await recipe(`Soup ${i}`, { publishedAt: daysAgo(i) });
    await recipe('Cake');
    const res = await list('?search=soup&limit=2&page=2');
    expect(res.body).toMatchObject({ total: 5, page: 2, limit: 2 });
    expect(res.body.items.map((r) => r.title)).toEqual(['Soup 3', 'Soup 4']);
    expect(Object.keys(res.body.items[0])).toEqual(
      expect.arrayContaining(['id', 'author', 'categories', 'stats', 'totalMinutes']),
    );
    const past = await list('?search=soup&limit=2&page=9');
    expect(past.body).toMatchObject({ items: [], total: 5 });
  });

  it('keeps isLiked for a logged-in user', async () => {
    const liked = await recipe('Liked');
    await recipe('Other');
    await prisma.like.create({ data: { userId: jonas.id, recipeId: liked.id } });
    const res = await list('?sort=popular', jonas);
    expect(res.body.items.map((r) => [r.title, r.isLiked])).toEqual([
      ['Liked', true],
      ['Other', false],
    ]);
  });
});

describe('GET /api/recipes (C-20): filters', () => {
  it('searches the title, case-insensitive, with % and _ as normal characters', async () => {
    await recipe('Spicy Garlic UDON');
    await recipe('Udon soup');
    await recipe('Garlic bread');
    await recipe('100% rye');
    await recipe('snake_case pasta');
    await recipe('100 rye');
    expect((await titles('?search=udon')).sort()).toEqual(['Spicy Garlic UDON', 'Udon soup']);
    expect(await titles('?search=%20%20garlic%20u%20')).toEqual(['Spicy Garlic UDON']);
    expect(await titles('?search=100%25')).toEqual(['100% rye']);
    expect(await titles('?search=_')).toEqual(['snake_case pasta']);
    expect(await titles('?search=nothing')).toEqual([]);
  });

  it('needs all categories, ignores case, empty entries and duplicates', async () => {
    await recipe('Vegan noodles', { categories: ['vegan', 'noodles', 'dinner'] });
    await recipe('Noodles', { categories: ['noodles'] });
    await recipe('Vegan salad', { categories: ['vegan', 'lunch'] });
    expect((await titles('?category=vegan')).sort()).toEqual(['Vegan noodles', 'Vegan salad']);
    expect(await titles('?category=vegan,noodles')).toEqual(['Vegan noodles']);
    expect(await titles('?category=NOODLES,,vegan,vegan,')).toEqual(['Vegan noodles']);
    expect(await titles('?category=vegan,noodles,lunch')).toEqual([]);
  });

  it('filters by difficulty and author; an unknown author gives an empty list', async () => {
    await recipe('Easy one', { difficulty: 'easy' });
    await recipe('Hard one', { difficulty: 'hard' });
    await recipe('Jonas easy', { author: jonas, difficulty: 'easy' });
    expect((await titles('?difficulty=easy')).sort()).toEqual(['Easy one', 'Jonas easy']);
    expect(await titles(`?author=${jonas.id}`)).toEqual(['Jonas easy']);
    expect(await titles(`?author=${UNKNOWN_UUID}`)).toEqual([]);
  });

  it('filters by several difficulties: recipes with any of them', async () => {
    await recipe('Easy one', { difficulty: 'easy' });
    await recipe('Medium one', { difficulty: 'medium' });
    await recipe('Hard one', { difficulty: 'hard' });
    await recipe('No difficulty');
    expect((await titles('?difficulty=easy,medium')).sort()).toEqual(['Easy one', 'Medium one']);
    expect((await titles('?difficulty=HARD,,easy,easy,')).sort()).toEqual(['Easy one', 'Hard one']);
    expect((await titles('?difficulty=easy,medium,hard')).sort()).toEqual([
      'Easy one',
      'Hard one',
      'Medium one',
    ]);
    const res = await list('?difficulty=easy,medium&limit=1');
    expect(res.body.total).toBe(2);
  });

  it('compares maxTime with the total time and leaves out recipes without a time', async () => {
    await recipe('Quick', { prepMinutes: 10, cookMinutes: 20 });
    await recipe('Prep only', { prepMinutes: 25 });
    await recipe('Cook only', { cookMinutes: 31 });
    await recipe('Slow', { prepMinutes: 30, cookMinutes: 90 });
    await recipe('No time');
    await recipe('Zero', { prepMinutes: 0, cookMinutes: 0 });
    expect((await titles('?maxTime=30')).sort()).toEqual(['Prep only', 'Quick', 'Zero']);
    expect(await titles('?maxTime=0')).toEqual(['Zero']);
  });

  it('combines everything', async () => {
    await recipe('Vegan udon', {
      categories: ['vegan', 'noodles'],
      difficulty: 'easy',
      prepMinutes: 5,
      cookMinutes: 10,
    });
    await recipe('Vegan udon deluxe', {
      categories: ['vegan', 'noodles'],
      difficulty: 'easy',
      prepMinutes: 50,
    });
    await recipe('Vegan udon hard', {
      categories: ['vegan', 'noodles'],
      difficulty: 'hard',
      cookMinutes: 5,
    });
    await recipe('Vegan udon by Jonas', {
      author: jonas,
      categories: ['vegan', 'noodles'],
      difficulty: 'easy',
      cookMinutes: 5,
    });
    await recipe('Udon', { categories: ['noodles'], difficulty: 'easy', cookMinutes: 5 });
    expect(
      await titles(
        `?search=udon&category=vegan,noodles&difficulty=easy&maxTime=30&author=${lena.id}`,
      ),
    ).toEqual(['Vegan udon']);
  });

  it('treats empty values as not set', async () => {
    await recipe('A');
    await recipe('B', { publishedAt: daysAgo(2) });
    expect(await titles('?search=&category=&difficulty=&maxTime=&author=&sort=')).toEqual([
      'A',
      'B',
    ]);
  });
});

describe('GET /api/recipes (C-20): sorting', () => {
  beforeEach(async () => {
    await recipe('Loved long ago', { publishedAt: daysAgo(30), likes: [20, 21, 22, 23, 24] });
    await recipe('Hot this week', { publishedAt: daysAgo(10), likes: [1, 2, 3] });
    await recipe('Some likes', { publishedAt: daysAgo(3), likes: [1, 15] });
    await recipe('Brand new', { publishedAt: daysAgo(0) });
    await recipe('Also new', { publishedAt: daysAgo(0.5) });
  });

  it('newest is the default', async () => {
    expect(await titles('')).toEqual([
      'Brand new',
      'Also new',
      'Some likes',
      'Hot this week',
      'Loved long ago',
    ]);
    expect(await titles('?sort=newest')).toEqual(await titles(''));
  });

  it('popular: most likes overall, ties by newest', async () => {
    expect(await titles('?sort=popular')).toEqual([
      'Loved long ago',
      'Hot this week',
      'Some likes',
      'Brand new',
      'Also new',
    ]);
  });

  it('trending: most likes in the last 7 days, ties by newest', async () => {
    expect(await titles('?sort=trending')).toEqual([
      'Hot this week',
      'Some likes',
      'Brand new',
      'Also new',
      'Loved long ago',
    ]);
  });

  it('sorts and paginates the filtered list, without duplicates or gaps', async () => {
    const pages = [];
    for (let page = 1; page <= 3; page++)
      pages.push(...(await titles(`?sort=popular&limit=2&page=${page}`)));
    expect(pages).toEqual(await titles('?sort=popular'));
  });
});

describe('GET /api/recipes (C-20): invalid values', () => {
  it.each([
    ['?sort=best', 'sort'],
    ['?difficulty=extreme', 'difficulty'],
    ['?difficulty=easy,extreme', 'difficulty'],
    ['?maxTime=abc', 'maxTime'],
    ['?maxTime=-1', 'maxTime'],
    ['?maxTime=1.5', 'maxTime'],
    ['?author=1', 'author'],
    [`?search=${'x'.repeat(101)}`, 'search'],
    [`?category=${Array.from({ length: 11 }, (_, i) => `c${i}`).join(',')}`, 'category'],
  ])('%s returns 400 for %s', async (query, field) => {
    const res = await list(query);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual([field]);
  });

  it('allows at most 10 categories', async () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `c${i}`).join(',');
    const res = await list(`?category=${eleven}`);
    expect(res.body.error.details).toEqual([
      { field: 'category', message: 'At most 10 categories' },
    ]);
  });

  it('returns 400 for unknown categories and names them', async () => {
    const res = await list('?category=vegan,snacks,cakes');
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { field: 'category', message: 'Unknown category: snacks, cakes' },
    ]);
  });

  it('is not open to SQL injection', async () => {
    await recipe('Safe');
    expect(await titles("?search=' OR 1=1 --")).toEqual([]);
    expect((await list("?category=x'); DROP TABLE recipes; --")).status).toBe(400);
    expect(await prisma.recipe.count()).toBe(1);
  });
});
