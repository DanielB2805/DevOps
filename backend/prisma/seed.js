// Seed data for local development and the live demo (D-05).
// Same recipes, categories and IDs as frontend/src/mocks/mockRecipes.json.
// Run with `npm run seed`: it empties all tables and fills them again.
// Test logins are documented in the README ("Test users").
import bcrypt from 'bcrypt';
import { prisma } from '../src/config/prisma.js';

const PASSWORD = 'Password123!';

// Photos from frontend/src/assets/Mock Images, uploaded once to Cloudinary (folder "seed").
// f_auto,q_auto lets Cloudinary send a smaller format (WebP/AVIF) instead of the 2.5 MB PNGs.
const IMAGES = 'https://res.cloudinary.com/r44ftp5x/image/upload/f_auto,q_auto/seed';

const users = [
  {
    key: 'lena',
    id: '6f1c2a9e-3b7d-4c1a-9f2e-8a5b4c3d2e1f',
    firstName: 'Lena',
    lastName: 'Hofer',
    email: 'lena@example.com',
  },
  {
    key: 'jonas',
    id: '2d4e6f80-1a3c-4e5b-8d7f-9a0b1c2d3e4f',
    firstName: 'Jonas',
    lastName: 'Weber',
    email: 'jonas@example.com',
  },
  {
    key: 'mia',
    id: '8c7b6a59-4d3e-4f2a-b1c0-d9e8f7a6b5c4',
    firstName: 'Mia',
    lastName: 'Schulz',
    email: 'mia@example.com',
  },
];

const categories = [
  { id: 1, name: 'Breakfast', slug: 'breakfast', type: 'meal' },
  { id: 2, name: 'Lunch', slug: 'lunch', type: 'meal' },
  { id: 3, name: 'Dinner', slug: 'dinner', type: 'meal' },
  { id: 4, name: 'Dessert', slug: 'dessert', type: 'meal' },
  { id: 5, name: 'Vegetarian', slug: 'vegetarian', type: 'diet' },
  { id: 6, name: 'Vegan', slug: 'vegan', type: 'diet' },
  { id: 7, name: 'Gluten-free', slug: 'gluten-free', type: 'diet' },
  { id: 8, name: 'Pasta', slug: 'pasta', type: 'dish' },
  { id: 9, name: 'Noodles', slug: 'noodles', type: 'dish' },
  { id: 10, name: 'Soup', slug: 'soup', type: 'dish' },
  { id: 11, name: 'Salad', slug: 'salad', type: 'dish' },
];

// Ingredients are [quantity, unit, name, note]. A section with title null = ingredients without a section.
// Steps are [title, description]. publishedAt null = draft.
const recipes = [
  {
    id: '0b8e7d6c-5a4f-4e3d-9c2b-1a0f9e8d7c6b',
    author: 'lena',
    title: 'Cheese Spätzle',
    description: 'Swabian egg noodles layered with mountain cheese and crispy fried onions.',
    prep: 20,
    cook: 25,
    servings: 4,
    difficulty: 'medium',
    cookNote: 'The dough is right when it slowly tears off the spoon in thick strands.',
    allowComments: true,
    publishedAt: '2026-10-15T18:00:00Z',
    image: 'cheese-spaetzle',
    categories: ['dinner', 'vegetarian', 'noodles'],
    sections: [
      {
        title: null,
        ingredients: [
          [400, 'g', 'flour', null],
          [4, null, 'eggs', null],
          [150, 'ml', 'sparkling water', null],
          [1, 'tsp', 'salt', null],
        ],
      },
      {
        title: 'For the topping',
        ingredients: [
          [200, 'g', 'mountain cheese', 'grated'],
          [3, null, 'onions', 'in thin rings'],
          [2, 'tbsp', 'butter', null],
          [null, null, 'chives', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Make the dough',
        'Beat flour, eggs, sparkling water and salt with a wooden spoon until the dough forms bubbles.',
      ],
      [
        'Cook the spätzle',
        'Press the dough through a spätzle maker into boiling salted water. Lift them out as soon as they float.',
      ],
      [
        'Fry the onions',
        'Fry the onion rings in butter over medium heat until dark golden and crispy.',
      ],
      [
        'Layer and serve',
        'Layer spätzle and cheese in a warm dish, top with the onions and chives.',
      ],
    ],
  },
  {
    id: '3a9c1e7f-2b4d-4f6a-8c0e-5d7b9a1c3e5f',
    author: 'jonas',
    title: 'Schnitzel with Potato Salad',
    description:
      'Thin pork schnitzel in a golden, wavy crust with Swabian potato salad. No mayonnaise.',
    prep: 30,
    cook: 30,
    servings: 4,
    difficulty: 'medium',
    cookNote:
      'Keep the pan moving while frying, so the crust puffs up and comes away from the meat.',
    allowComments: true,
    publishedAt: '2026-10-12T17:30:00Z',
    image: 'schnitzel-with-potato-salad',
    categories: ['dinner'],
    sections: [
      {
        title: 'For the potato salad',
        ingredients: [
          [1, 'kg', 'waxy potatoes', null],
          [1, null, 'onion', 'finely diced'],
          [250, 'ml', 'hot beef stock', null],
          [4, 'tbsp', 'white wine vinegar', null],
          [1, 'tsp', 'mustard', null],
        ],
      },
      {
        title: 'For the schnitzel',
        ingredients: [
          [4, null, 'pork escalopes', 'pounded thin'],
          [2, null, 'eggs', null],
          [80, 'g', 'flour', null],
          [150, 'g', 'breadcrumbs', null],
          [null, null, 'lemon wedges', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Make the potato salad',
        'Boil the potatoes in their skins, peel and slice them while warm. Pour over stock, vinegar, mustard and onion and let it soak for 30 minutes.',
      ],
      [
        'Bread the schnitzel',
        "Season the escalopes, then coat them in flour, beaten egg and breadcrumbs. Don't press the crumbs on.",
      ],
      [
        'Fry',
        'Fry in plenty of hot oil for 2 minutes per side until golden, then drain on paper towels and serve with lemon.',
      ],
    ],
  },
  {
    id: '5e2f8a1b-6c3d-4e9f-a0b7-c1d2e3f4a5b6',
    author: 'mia',
    title: 'German French Toast',
    description:
      "Yesterday's bread soaked in milk and egg, fried golden and served with cinnamon sugar and apple sauce.",
    prep: 5,
    cook: 10,
    servings: 2,
    difficulty: 'easy',
    allowComments: true,
    publishedAt: '2026-10-16T06:45:00Z',
    image: 'german-french-toast',
    categories: ['breakfast', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [4, 'slices', 'stale white bread', null],
          [200, 'ml', 'milk', null],
          [2, null, 'eggs', null],
          [1, 'tbsp', 'butter', null],
        ],
      },
      {
        title: 'Topping',
        ingredients: [
          [2, 'tbsp', 'cinnamon sugar', null],
          [1, 'handful', 'apple sauce', 'or stewed plums'],
        ],
      },
    ],
    steps: [
      [null, 'Whisk milk and eggs in a deep plate.'],
      [null, 'Soak each slice of bread briefly on both sides.'],
      [
        null,
        'Fry in butter until golden, sprinkle with cinnamon sugar and serve with apple sauce.',
      ],
    ],
  },
  {
    id: '7b1d3f5a-9c2e-4a6b-8d0f-e1a2b3c4d5e6',
    author: 'lena',
    title: 'German Potato Soup',
    description: 'Creamy potato soup with carrots, leek and marjoram. Fully vegan.',
    prep: 15,
    cook: 30,
    servings: 4,
    difficulty: 'easy',
    cookNote: 'Only blend half of the soup, so some pieces of potato stay.',
    allowComments: true,
    publishedAt: '2026-10-10T11:00:00Z',
    image: 'german-potato-soup',
    categories: ['lunch', 'vegan', 'gluten-free', 'soup'],
    sections: [
      {
        title: null,
        ingredients: [
          [1, 'kg', 'floury potatoes', 'diced'],
          [2, null, 'carrots', 'diced'],
          [1, null, 'leek', 'in rings'],
          [2, 'tbsp', 'vegetable oil', null],
          [1.2, 'l', 'vegetable stock', null],
          [1, 'tsp', 'dried marjoram', null],
          [null, null, 'parsley', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Sweat the vegetables',
        'Cook leek and carrots in the oil for 5 minutes without letting them brown.',
      ],
      [
        'Simmer',
        'Add potatoes, stock and marjoram and simmer for 25 minutes until the potatoes are soft.',
      ],
      [
        'Blend',
        'Blend half of the soup, stir it back in, season with salt and pepper and serve with parsley.',
      ],
    ],
  },
  {
    id: '9d4f6b8c-1e3a-4c5d-b7e9-f0a1b2c3d4e5',
    author: 'jonas',
    title:
      "Grandma's Beef Rouladen with Red Cabbage and Homemade Potato Dumplings from an Old Sunday Recipe from the Sauerland",
    description:
      'A long Sunday project: beef rolls filled with mustard, bacon and pickles, braised in a dark gravy, with red cabbage and potato dumplings. Tastes even better on the second day.',
    prep: 60,
    cook: 150,
    servings: 6,
    difficulty: 'hard',
    cookNote:
      'Brown the rolls really dark on all sides, that is where the colour of the gravy comes from.',
    allowComments: false,
    publishedAt: '2026-10-08T19:00:00Z',
    image: 'grandmas-beef-rouladen',
    categories: ['dinner'],
    sections: [
      {
        title: 'For the rouladen',
        ingredients: [
          [1.2, 'kg', 'beef topside', 'in 6 thin slices'],
          [3, 'tbsp', 'hot mustard', null],
          [12, 'slices', 'smoked bacon', null],
          [3, null, 'pickled gherkins', 'in strips'],
          [2, null, 'onions', '1 in strips, 1 diced'],
          [500, 'ml', 'beef stock', null],
          [250, 'ml', 'dry red wine', null],
        ],
      },
      {
        title: 'For the potato dumplings',
        ingredients: [
          [1, 'kg', 'floury potatoes', 'boiled the day before'],
          [100, 'g', 'potato starch', null],
          [1, null, 'egg', null],
          [null, null, 'nutmeg', 'freshly grated'],
        ],
      },
      {
        title: 'For the red cabbage',
        ingredients: [
          [1, null, 'red cabbage', 'finely shredded'],
          [2, null, 'tart apples', 'diced'],
          [3, 'tbsp', 'red wine vinegar', null],
          [2, null, 'bay leaves', null],
          [4, null, 'cloves', null],
        ],
      },
    ],
    steps: [
      [
        'Fill and roll',
        'Spread the beef slices with mustard, lay bacon, gherkin and onion strips on top, roll them up tightly and close with toothpicks.',
      ],
      [
        'Brown and braise',
        'Brown the rolls on all sides, add the diced onion, deglaze with red wine and stock, cover and braise on low heat for 2 hours.',
      ],
      [
        'Cook the red cabbage',
        'Simmer cabbage, apples, vinegar, bay leaves and cloves with a splash of water for 1 hour.',
      ],
      [
        'Make the dumplings',
        'Press the potatoes, knead with starch, egg, salt and nutmeg, form dumplings and let them steep in barely simmering salted water for 20 minutes.',
      ],
    ],
  },
  {
    id: 'c2e4a6b8-3d5f-4a7b-9c1e-a2b3c4d5e6f7',
    author: 'mia',
    title: 'Cucumber Salad',
    description:
      'Thinly sliced cucumber in a creamy dill dressing. The classic side for every summer barbecue.',
    prep: 15,
    cook: 0,
    servings: 4,
    difficulty: 'easy',
    allowComments: true,
    publishedAt: '2026-10-14T12:00:00Z',
    image: 'cucumber-salad',
    categories: ['lunch', 'vegetarian', 'gluten-free', 'salad'],
    sections: [
      {
        title: null,
        ingredients: [
          [2, null, 'cucumbers', 'very thinly sliced'],
          [1, null, 'small onion', 'finely diced'],
          [1, 'tsp', 'salt', null],
        ],
      },
      {
        title: 'For the dressing',
        ingredients: [
          [150, 'g', 'sour cream', null],
          [1, 'tbsp', 'white wine vinegar', null],
          [1, 'tsp', 'sugar', null],
          [1, 'bunch', 'dill', 'chopped'],
        ],
      },
    ],
    steps: [
      [
        'Salt the cucumber',
        'Mix the cucumber slices with the salt and leave them for 10 minutes, then squeeze out the water.',
      ],
      ['Dress and serve', 'Stir the dressing, mix it with cucumber and onion and serve cold.'],
    ],
  },
  {
    id: 'e6a8c0d2-5f7b-4d9e-a1c3-b4c5d6e7f8a9',
    author: 'lena',
    title: 'Black Forest Cake',
    description:
      'Chocolate sponge, kirsch-soaked cherries and lots of whipped cream. A cake for special days.',
    prep: 60,
    cook: 30,
    servings: 12,
    difficulty: 'hard',
    cookNote: 'Bake the sponge the day before: cold, it is much easier to cut into three layers.',
    allowComments: true,
    publishedAt: '2026-10-17T15:00:00Z',
    image: 'black-forest-cake',
    categories: ['dessert', 'vegetarian'],
    sections: [
      {
        title: 'For the sponge',
        ingredients: [
          [6, null, 'eggs', null],
          [180, 'g', 'sugar', null],
          [120, 'g', 'flour', null],
          [40, 'g', 'cocoa powder', null],
        ],
      },
      {
        title: 'For the filling',
        ingredients: [
          [1, 'jar', 'sour cherries', 'drained, keep the juice'],
          [4, 'tbsp', 'kirsch', null],
          [800, 'ml', 'whipping cream', 'cold'],
          [100, 'g', 'dark chocolate', 'grated, to decorate'],
        ],
      },
    ],
    steps: [
      [
        'Bake the sponge',
        'Beat eggs and sugar for 10 minutes until very fluffy, fold in flour and cocoa and bake at 180 °C for 30 minutes.',
      ],
      [
        'Fill',
        'Cut the sponge into three layers, soak them with kirsch and spread cherries and whipped cream between them.',
      ],
      [
        'Decorate',
        'Cover the cake with cream, sprinkle with grated chocolate and put a few cherries on top. Chill for 2 hours.',
      ],
    ],
  },
  {
    id: 'a0b2c4d6-7e9f-4b1c-8d3e-f5a6b7c8d9e0',
    author: 'mia',
    title: 'Vegan Maultaschen',
    allowComments: true,
    publishedAt: null,
    image: 'vegan-maultaschen',
    categories: ['vegan', 'pasta'],
    sections: [
      {
        title: null,
        ingredients: [
          [300, 'g', 'pasta dough', 'without egg'],
          [200, 'g', 'spinach', null],
        ],
      },
    ],
    steps: [],
  },
];

async function main() {
  // Empty every table. CASCADE also clears all tables that point to these four, and
  // RESTART IDENTITY resets the serial IDs, so each run gives the same result.
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "users", "recipes", "categories", "badges" RESTART IDENTITY CASCADE',
  );

  await prisma.category.createMany({ data: categories });
  // Categories were inserted with fixed IDs, so the ID counter must continue after them
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('categories', 'id'), (SELECT MAX(id) FROM categories))`,
  );

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  await prisma.user.createMany({
    data: users.map(({ key, ...user }) => ({ ...user, passwordHash })),
  });
  const userIds = Object.fromEntries(users.map((u) => [u.key, u.id]));
  const categoryIds = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  for (const recipe of recipes) {
    await prisma.recipe.create({
      data: {
        id: recipe.id,
        authorId: userIds[recipe.author],
        title: recipe.title,
        description: recipe.description,
        coverUrl: recipe.image && `${IMAGES}/${recipe.image}`,
        prepMinutes: recipe.prep,
        cookMinutes: recipe.cook,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        cookNote: recipe.cookNote,
        allowComments: recipe.allowComments,
        publishedAt: recipe.publishedAt && new Date(recipe.publishedAt),
        categories: {
          create: recipe.categories.map((slug) => ({ categoryId: categoryIds[slug] })),
        },
        // Step numbers start at 1 (API.md)
        steps: {
          create: recipe.steps.map(([title, description], i) => ({
            position: i + 1,
            title,
            description,
          })),
        },
      },
    });

    for (const [position, section] of recipe.sections.entries()) {
      const sectionId = section.title
        ? (
            await prisma.ingredientSection.create({
              data: { recipeId: recipe.id, title: section.title, position },
            })
          ).id
        : null;
      await prisma.ingredient.createMany({
        data: section.ingredients.map(([quantity, unit, name, note], i) => ({
          recipeId: recipe.id,
          sectionId,
          position: i,
          quantity,
          unit,
          name,
          note,
        })),
      });
    }
  }

  console.log(
    `Seeded ${users.length} users, ${categories.length} categories and ${recipes.length} recipes.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
