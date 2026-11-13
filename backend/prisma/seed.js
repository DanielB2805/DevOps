// Seed data for local development (D-05).
// Run with `npm run seed`: it empties all tables and fills them again.
// Test logins are documented in the README ("Test users").
import bcrypt from 'bcrypt';
import { prisma } from '../src/config/prisma.js';

const PASSWORD = 'Password123!';

const users = [
  {
    key: 'lena',
    firstName: 'Lena',
    lastName: 'Hofer',
    email: 'lena@example.com',
    bio: 'Home cook, noodle enthusiast.',
    diets: ['vegan', 'gluten-free'],
  },
  {
    key: 'jonas',
    firstName: 'Jonas',
    lastName: 'Weber',
    email: 'jonas@example.com',
    bio: 'Slow cooking on Sundays, quick pasta on weekdays.',
    diets: [],
  },
  {
    key: 'mia',
    firstName: 'Mia',
    lastName: 'Schulz',
    email: 'mia@example.com',
    bio: 'Mostly vegetarian, always hungry.',
    diets: ['vegetarian'],
  },
];

const categories = [
  { name: 'Breakfast', slug: 'breakfast', type: 'meal' },
  { name: 'Lunch', slug: 'lunch', type: 'meal' },
  { name: 'Dinner', slug: 'dinner', type: 'meal' },
  { name: 'Dessert', slug: 'dessert', type: 'meal' },
  { name: 'Vegetarian', slug: 'vegetarian', type: 'diet' },
  { name: 'Vegan', slug: 'vegan', type: 'diet' },
  { name: 'Gluten-free', slug: 'gluten-free', type: 'diet' },
  { name: 'Noodles', slug: 'noodles', type: 'dish' },
];

// Ingredients are [quantity, unit, name, note]. A section with title null = ingredients without a section.
// Steps are [title, description]. daysAgo sets publishedAt; null = draft.
const recipes = [
  {
    author: 'lena',
    title: 'Spicy Garlic Udon',
    description: 'Chewy noodles in a quick chili-garlic sauce.',
    prep: 10,
    cook: 15,
    servings: 2,
    difficulty: 'easy',
    daysAgo: 2,
    categories: ['dinner', 'noodles'],
    cookNote: 'Add the chili oil at the very end so it stays bright.',
    sections: [
      { title: null, ingredients: [[400, 'g', 'thick udon noodles', null]] },
      {
        title: 'For the sauce',
        ingredients: [
          [2, 'tbsp', 'soy sauce', null],
          [3, null, 'garlic cloves', 'finely sliced'],
          [1, 'tbsp', 'chili oil', null],
          [1, 'tsp', 'sugar', null],
          [null, null, 'spring onions', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Cook the noodles',
        'Boil the udon for 3 minutes, then drain and rinse briefly with cold water.',
      ],
      [
        'Build the sauce',
        'Fry the garlic in a little oil until golden, then add soy sauce and sugar.',
      ],
      [
        'Toss and serve',
        'Toss the noodles in the sauce, drizzle with chili oil and top with spring onions.',
      ],
    ],
  },
  {
    author: 'jonas',
    title: 'Spaghetti Carbonara',
    description: 'The Roman classic with eggs, pecorino and crispy guanciale. No cream.',
    prep: 10,
    cook: 15,
    servings: 2,
    difficulty: 'medium',
    daysAgo: 5,
    categories: ['dinner'],
    cookNote: 'Take the pan off the heat before adding the eggs, otherwise you get scrambled eggs.',
    sections: [
      {
        title: null,
        ingredients: [
          [200, 'g', 'spaghetti', null],
          [100, 'g', 'guanciale', 'cut into strips'],
          [3, null, 'eggs', 'yolks only for 2 of them'],
          [50, 'g', 'pecorino romano', 'finely grated'],
          [null, null, 'black pepper', 'freshly ground'],
        ],
      },
    ],
    steps: [
      [
        'Cook the pasta',
        'Boil the spaghetti in salted water until al dente. Keep a cup of the pasta water.',
      ],
      ['Crisp the guanciale', 'Fry the guanciale in a dry pan over medium heat until crispy.'],
      ['Mix the egg cream', 'Whisk eggs, yolks, pecorino and plenty of pepper in a bowl.'],
      [
        'Combine',
        'Off the heat, toss the pasta with the guanciale, then stir in the egg mix and a splash of pasta water until creamy.',
      ],
    ],
  },
  {
    author: 'mia',
    title: 'Overnight Oats with Berries',
    description: 'Prepare it in the evening, grab it in the morning.',
    prep: 5,
    cook: 0,
    servings: 1,
    difficulty: 'easy',
    daysAgo: 1,
    categories: ['breakfast', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [50, 'g', 'rolled oats', null],
          [150, 'ml', 'milk', 'or oat milk'],
          [2, 'tbsp', 'greek yogurt', null],
          [1, 'tsp', 'chia seeds', null],
        ],
      },
      {
        title: 'Topping',
        ingredients: [
          [1, 'handful', 'mixed berries', 'fresh or frozen'],
          [1, 'tsp', 'honey', null],
        ],
      },
    ],
    steps: [
      [null, 'Mix oats, milk, yogurt and chia seeds in a jar.'],
      [null, 'Close the jar and leave it in the fridge overnight.'],
      [null, 'In the morning, top with berries and honey.'],
    ],
  },
  {
    author: 'lena',
    title: 'Roasted Tomato Soup',
    description: 'Oven-roasted tomatoes and garlic, blended smooth. Fully vegan.',
    prep: 15,
    cook: 45,
    servings: 4,
    difficulty: 'easy',
    daysAgo: 7,
    categories: ['lunch', 'vegan', 'gluten-free'],
    cookNote: 'A spoon of coconut milk on top makes it extra creamy.',
    sections: [
      {
        title: null,
        ingredients: [
          [1, 'kg', 'ripe tomatoes', 'halved'],
          [1, null, 'onion', 'quartered'],
          [4, null, 'garlic cloves', null],
          [3, 'tbsp', 'olive oil', null],
          [500, 'ml', 'vegetable stock', null],
          [null, null, 'fresh basil', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Roast',
        'Spread tomatoes, onion and garlic on a tray, drizzle with olive oil and roast at 200 °C for 35 minutes.',
      ],
      ['Simmer', 'Put everything in a pot with the stock and simmer for 10 minutes.'],
      ['Blend', 'Blend until smooth, season with salt and pepper and serve with basil.'],
    ],
  },
  {
    author: 'jonas',
    title: "Grandma's Slow-Braised Beef Goulash with Paprika, Caraway and Homemade Bread Dumplings",
    description:
      'A long Sunday project: tender beef in a deep red paprika sauce, served with fluffy bread dumplings. Tastes even better on the second day.',
    prep: 40,
    cook: 180,
    servings: 6,
    difficulty: 'hard',
    daysAgo: 9,
    categories: ['dinner'],
    cookNote: 'Use the same amount of onions as meat, they make the sauce thick.',
    sections: [
      {
        title: 'For the goulash',
        ingredients: [
          [1.2, 'kg', 'beef shoulder', 'in 4 cm cubes'],
          [1.2, 'kg', 'onions', 'finely chopped'],
          [3, 'tbsp', 'sweet paprika powder', null],
          [1, 'tsp', 'caraway seeds', 'crushed'],
          [2, 'tbsp', 'tomato paste', null],
          [750, 'ml', 'beef stock', null],
        ],
      },
      {
        title: 'For the bread dumplings',
        ingredients: [
          [300, 'g', 'stale white bread', 'diced'],
          [250, 'ml', 'warm milk', null],
          [2, null, 'eggs', null],
          [null, null, 'parsley', 'chopped'],
        ],
      },
    ],
    steps: [
      [
        'Brown the onions',
        'Cook the onions slowly in oil for about 20 minutes until golden brown.',
      ],
      [
        'Add the spices',
        "Stir in paprika, caraway and tomato paste for one minute. Don't let the paprika burn.",
      ],
      [
        'Braise',
        'Add the beef and stock, cover and braise on low heat for about 3 hours until the meat is very tender.',
      ],
      [
        'Make the dumplings',
        'Soak the bread in the milk, mix in eggs and parsley, form dumplings and simmer them in salted water for 20 minutes.',
      ],
    ],
  },
  {
    author: 'mia',
    title: 'Greek Salad',
    description: 'Crunchy vegetables, olives and a whole block of feta.',
    prep: 15,
    cook: 0,
    servings: 2,
    difficulty: 'easy',
    daysAgo: 3,
    categories: ['lunch', 'vegetarian', 'gluten-free'],
    sections: [
      {
        title: null,
        ingredients: [
          [3, null, 'tomatoes', 'in wedges'],
          [1, null, 'cucumber', 'in thick slices'],
          [1, null, 'red onion', 'in thin rings'],
          [1, null, 'green bell pepper', null],
          [80, 'g', 'kalamata olives', null],
          [200, 'g', 'feta', 'as one block'],
        ],
      },
      {
        title: 'For the dressing',
        ingredients: [
          [4, 'tbsp', 'olive oil', null],
          [1, 'tbsp', 'red wine vinegar', null],
          [1, 'tsp', 'dried oregano', null],
        ],
      },
    ],
    steps: [
      [
        'Cut the vegetables',
        'Cut all vegetables into big pieces and put them in a bowl with the olives.',
      ],
      [
        'Dress and serve',
        'Whisk the dressing, pour it over the salad and put the feta block on top.',
      ],
    ],
  },
  {
    author: 'lena',
    title: 'Chocolate Lava Cake',
    description: 'Small chocolate cakes with a liquid center. Timing is everything.',
    prep: 20,
    cook: 12,
    servings: 4,
    difficulty: 'hard',
    daysAgo: 0,
    categories: ['dessert', 'vegetarian'],
    cookNote:
      'Test one cake first: every oven is different, and 1 minute too long makes the center firm.',
    sections: [
      {
        title: null,
        ingredients: [
          [120, 'g', 'dark chocolate', '70 %'],
          [100, 'g', 'butter', 'plus extra for the molds'],
          [2, null, 'eggs', null],
          [2, null, 'egg yolks', null],
          [60, 'g', 'sugar', null],
          [2, 'tbsp', 'flour', null],
        ],
      },
    ],
    steps: [
      ['Melt', 'Melt chocolate and butter together over a water bath.'],
      ['Whisk', 'Beat eggs, yolks and sugar until pale, then fold in the chocolate and flour.'],
      [
        'Bake',
        'Fill buttered molds and bake at 220 °C for 10–12 minutes. Turn out and serve right away.',
      ],
    ],
  },
  {
    // Draft, like in mockRecipes.json: only visible to Mia
    author: 'mia',
    title: 'Vegan Pad Thai',
    daysAgo: null,
    categories: ['vegan', 'noodles'],
    sections: [
      {
        title: null,
        ingredients: [
          [200, 'g', 'rice noodles', null],
          [200, 'g', 'firm tofu', null],
        ],
      },
    ],
    steps: [],
  },
  {
    author: 'mia',
    title: 'Shakshuka',
    description: 'Eggs poached in a spicy tomato and pepper sauce, straight from the pan.',
    prep: 10,
    cook: 20,
    servings: 2,
    difficulty: 'easy',
    daysAgo: 4,
    categories: ['breakfast', 'vegetarian', 'gluten-free'],
    cookNote: 'Serve with fresh bread for dipping.',
    sections: [
      {
        title: null,
        ingredients: [
          [1, null, 'onion', 'diced'],
          [1, null, 'red bell pepper', 'diced'],
          [2, null, 'garlic cloves', 'sliced'],
          [400, 'g', 'canned tomatoes', null],
          [1, 'tsp', 'ground cumin', null],
          [1, 'tsp', 'sweet paprika powder', null],
          [4, null, 'eggs', null],
          [null, null, 'fresh parsley', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Make the sauce',
        'Fry onion and pepper in oil for 5 minutes, add garlic and spices, then the tomatoes. Simmer for 10 minutes.',
      ],
      [
        'Add the eggs',
        'Make 4 wells in the sauce, crack an egg into each, cover and cook for 6–8 minutes.',
      ],
      ['Serve', 'Sprinkle with parsley and serve straight from the pan.'],
    ],
  },
  {
    author: 'jonas',
    title: 'Banana Pancakes',
    description: 'Fluffy pancakes sweetened only with ripe bananas.',
    prep: 10,
    cook: 15,
    servings: 2,
    difficulty: 'easy',
    daysAgo: 6,
    categories: ['breakfast', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [2, null, 'ripe bananas', 'mashed'],
          [2, null, 'eggs', null],
          [120, 'g', 'flour', null],
          [150, 'ml', 'milk', null],
          [1, 'tsp', 'baking powder', null],
          [null, null, 'butter', 'for the pan'],
        ],
      },
    ],
    steps: [
      [
        'Mix the batter',
        'Whisk bananas, eggs and milk, then stir in flour and baking powder until just combined.',
      ],
      ['Fry', 'Fry small pancakes in a buttered pan for about 2 minutes per side until golden.'],
    ],
  },
  {
    author: 'lena',
    title: 'Chicken Ramen',
    description: 'A rich chicken broth with noodles, soft eggs and spring onions.',
    prep: 20,
    cook: 40,
    servings: 2,
    difficulty: 'medium',
    daysAgo: 8,
    categories: ['dinner', 'noodles'],
    cookNote: 'Cook the eggs for exactly 6.5 minutes for a jammy yolk.',
    sections: [
      {
        title: 'For the broth',
        ingredients: [
          [1, 'l', 'chicken stock', null],
          [2, 'tbsp', 'soy sauce', null],
          [1, 'tbsp', 'miso paste', null],
          [2, null, 'garlic cloves', 'grated'],
          [1, 'piece', 'ginger', 'thumb-sized, grated'],
        ],
      },
      {
        title: 'For the bowls',
        ingredients: [
          [200, 'g', 'ramen noodles', null],
          [2, null, 'chicken thighs', 'boneless'],
          [2, null, 'eggs', null],
          [2, null, 'spring onions', 'sliced'],
        ],
      },
    ],
    steps: [
      ['Make the broth', 'Simmer stock, soy sauce, miso, garlic and ginger for 20 minutes.'],
      ['Cook the chicken', 'Fry the chicken thighs for 6 minutes per side, then slice.'],
      [
        'Cook eggs and noodles',
        'Boil the eggs for 6.5 minutes, cool and peel them. Cook the noodles as the package says.',
      ],
      [
        'Build the bowls',
        'Divide noodles into bowls, pour over the broth and top with chicken, halved eggs and spring onions.',
      ],
    ],
  },
  {
    author: 'jonas',
    title: 'Mushroom Risotto',
    description: 'Creamy risotto with mixed mushrooms and parmesan.',
    prep: 10,
    cook: 30,
    servings: 3,
    difficulty: 'medium',
    daysAgo: 11,
    categories: ['dinner', 'vegetarian', 'gluten-free'],
    cookNote: 'Keep the stock hot, cold stock stops the rice from cooking evenly.',
    sections: [
      {
        title: null,
        ingredients: [
          [250, 'g', 'risotto rice', null],
          [300, 'g', 'mixed mushrooms', 'sliced'],
          [1, null, 'shallot', 'finely chopped'],
          [100, 'ml', 'dry white wine', null],
          [1, 'l', 'vegetable stock', 'hot'],
          [40, 'g', 'parmesan', 'grated'],
          [30, 'g', 'butter', null],
        ],
      },
    ],
    steps: [
      ['Fry the mushrooms', 'Fry the mushrooms in butter until golden, then set aside.'],
      [
        'Toast the rice',
        'Cook the shallot until soft, add the rice and stir for 2 minutes, then add the wine.',
      ],
      ['Add the stock', 'Add the hot stock one ladle at a time, stirring, for about 18 minutes.'],
      [
        'Finish',
        'Stir in the mushrooms, parmesan and the rest of the butter. Rest for 2 minutes before serving.',
      ],
    ],
  },
  {
    author: 'mia',
    title: 'Chickpea Curry',
    description: 'A quick weeknight curry with chickpeas, spinach and coconut milk.',
    prep: 10,
    cook: 20,
    servings: 4,
    difficulty: 'easy',
    daysAgo: 10,
    categories: ['dinner', 'vegan', 'gluten-free'],
    sections: [
      {
        title: null,
        ingredients: [
          [1, null, 'onion', 'diced'],
          [2, null, 'garlic cloves', 'grated'],
          [2, 'tbsp', 'curry paste', null],
          [400, 'g', 'canned chickpeas', 'drained'],
          [400, 'ml', 'coconut milk', null],
          [100, 'g', 'baby spinach', null],
          [null, null, 'fresh coriander', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Fry the base',
        'Fry onion and garlic for 5 minutes, then stir in the curry paste for 1 minute.',
      ],
      ['Simmer', 'Add chickpeas and coconut milk and simmer for 15 minutes.'],
      ['Finish', 'Stir in the spinach until wilted and serve with coriander.'],
    ],
  },
  {
    author: 'lena',
    title: 'Caprese Sandwich',
    description: 'Mozzarella, tomato and basil on crispy ciabatta.',
    prep: 10,
    cook: 0,
    servings: 1,
    difficulty: 'easy',
    daysAgo: 12,
    categories: ['lunch', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [1, null, 'ciabatta roll', null],
          [125, 'g', 'mozzarella', 'sliced'],
          [1, null, 'tomato', 'sliced'],
          [null, null, 'fresh basil', null],
          [1, 'tbsp', 'olive oil', null],
        ],
      },
    ],
    steps: [
      ['Toast', 'Cut the ciabatta in half and toast it in a pan.'],
      [
        'Assemble',
        'Layer mozzarella, tomato and basil, drizzle with olive oil and season with salt and pepper.',
      ],
    ],
  },
  {
    author: 'jonas',
    title: 'Red Lentil Soup',
    description: 'A warming soup with red lentils, carrots and a squeeze of lemon.',
    prep: 10,
    cook: 25,
    servings: 4,
    difficulty: 'easy',
    daysAgo: 13,
    categories: ['lunch', 'vegan', 'gluten-free'],
    sections: [
      {
        title: null,
        ingredients: [
          [250, 'g', 'red lentils', 'rinsed'],
          [2, null, 'carrots', 'diced'],
          [1, null, 'onion', 'diced'],
          [1, 'tsp', 'ground cumin', null],
          [1.2, 'l', 'vegetable stock', null],
          [0.5, null, 'lemon', 'juice only'],
        ],
      },
    ],
    steps: [
      ['Cook the vegetables', 'Fry onion and carrots for 5 minutes, then add the cumin.'],
      ['Simmer', 'Add lentils and stock and simmer for 20 minutes until the lentils fall apart.'],
      ['Blend', 'Blend half of the soup, stir it back in and finish with lemon juice.'],
    ],
  },
  {
    author: 'mia',
    title: 'Apple Crumble',
    description: 'Soft baked apples under a buttery, crunchy crumble.',
    prep: 15,
    cook: 35,
    servings: 6,
    difficulty: 'medium',
    daysAgo: 14,
    categories: ['dessert', 'vegetarian'],
    cookNote: 'Tastes best warm with vanilla ice cream.',
    sections: [
      {
        title: 'For the filling',
        ingredients: [
          [4, null, 'apples', 'peeled and diced'],
          [2, 'tbsp', 'sugar', null],
          [1, 'tsp', 'cinnamon', null],
        ],
      },
      {
        title: 'For the crumble',
        ingredients: [
          [150, 'g', 'flour', null],
          [100, 'g', 'cold butter', 'diced'],
          [80, 'g', 'brown sugar', null],
          [50, 'g', 'rolled oats', null],
        ],
      },
    ],
    steps: [
      [
        'Prepare the filling',
        'Mix the apples with sugar and cinnamon and put them in a baking dish.',
      ],
      [
        'Make the crumble',
        'Rub flour, butter and sugar together with your fingers, then mix in the oats.',
      ],
      [
        'Bake',
        'Spread the crumble over the apples and bake at 180 °C for 35 minutes until golden.',
      ],
    ],
  },
  {
    author: 'jonas',
    title: 'Beef Tacos',
    description: 'Spiced ground beef in soft tortillas with fresh salsa.',
    prep: 15,
    cook: 15,
    servings: 4,
    difficulty: 'easy',
    daysAgo: 15,
    categories: ['dinner'],
    sections: [
      {
        title: null,
        ingredients: [
          [500, 'g', 'ground beef', null],
          [1, null, 'onion', 'diced'],
          [2, 'tsp', 'taco spice', null],
          [8, null, 'small tortillas', null],
        ],
      },
      {
        title: 'For the salsa',
        ingredients: [
          [2, null, 'tomatoes', 'diced'],
          [0.5, null, 'red onion', 'finely diced'],
          [1, null, 'lime', 'juice only'],
          [null, null, 'fresh coriander', 'chopped'],
        ],
      },
    ],
    steps: [
      ['Make the salsa', 'Mix tomatoes, red onion, lime juice and coriander, season with salt.'],
      [
        'Cook the beef',
        'Fry onion and beef until browned, then stir in the taco spice and a splash of water.',
      ],
      ['Serve', 'Warm the tortillas and fill them with beef and salsa.'],
    ],
  },
  {
    author: 'lena',
    title: 'Lemon Garlic Salmon',
    description: 'Oven-baked salmon with lemon, garlic and green beans on one tray.',
    prep: 10,
    cook: 15,
    servings: 2,
    difficulty: 'medium',
    daysAgo: 16,
    categories: ['dinner', 'gluten-free'],
    sections: [
      {
        title: null,
        ingredients: [
          [2, null, 'salmon fillets', null],
          [200, 'g', 'green beans', null],
          [1, null, 'lemon', 'sliced'],
          [2, null, 'garlic cloves', 'sliced'],
          [2, 'tbsp', 'olive oil', null],
        ],
      },
    ],
    steps: [
      [
        'Prepare the tray',
        'Put salmon and green beans on a tray, top with lemon and garlic and drizzle with olive oil.',
      ],
      ['Bake', 'Bake at 200 °C for 12–15 minutes until the salmon flakes easily.'],
    ],
  },
];

// [user, recipe title, days ago]. Some are recent, so "trending (last 7 days)" has data.
const likes = [
  ['jonas', 'Spicy Garlic Udon', 1],
  ['mia', 'Spicy Garlic Udon', 2],
  ['lena', 'Spaghetti Carbonara', 4],
  ['mia', 'Spaghetti Carbonara', 3],
  ['jonas', 'Overnight Oats with Berries', 0],
  ['lena', 'Greek Salad', 2],
  ['jonas', 'Chocolate Lava Cake', 0],
  ['mia', 'Chocolate Lava Cake', 0],
  ['mia', 'Chicken Ramen', 8],
  ['lena', 'Mushroom Risotto', 10],
  ['jonas', 'Chickpea Curry', 9],
  ['lena', 'Apple Crumble', 12],
];

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function main() {
  // Empty every table. CASCADE also clears all tables that point to these four, and
  // RESTART IDENTITY resets the serial IDs, so each run gives the same result.
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "users", "recipes", "categories", "badges" RESTART IDENTITY CASCADE',
  );

  const categoryIds = {};
  for (const category of categories) {
    const { id } = await prisma.category.create({ data: category });
    categoryIds[category.slug] = id;
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const userIds = {};
  for (const { key, diets, ...user } of users) {
    const { id } = await prisma.user.create({
      data: {
        ...user,
        passwordHash,
        dietPreferences: { create: diets.map((slug) => ({ categoryId: categoryIds[slug] })) },
      },
    });
    userIds[key] = id;
  }

  const recipeIds = {};
  for (const recipe of recipes) {
    const { id } = await prisma.recipe.create({
      data: {
        authorId: userIds[recipe.author],
        title: recipe.title,
        description: recipe.description,
        prepMinutes: recipe.prep,
        cookMinutes: recipe.cook,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        cookNote: recipe.cookNote,
        publishedAt: recipe.daysAgo === null ? null : daysAgo(recipe.daysAgo),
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
    recipeIds[recipe.title] = id;

    for (const [position, section] of recipe.sections.entries()) {
      const sectionId = section.title
        ? (
            await prisma.ingredientSection.create({
              data: { recipeId: id, title: section.title, position },
            })
          ).id
        : null;
      await prisma.ingredient.createMany({
        data: section.ingredients.map(([quantity, unit, name, note], i) => ({
          recipeId: id,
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

  await prisma.like.createMany({
    data: likes.map(([user, title, days]) => ({
      userId: userIds[user],
      recipeId: recipeIds[title],
      createdAt: daysAgo(days),
    })),
  });

  console.log(
    `Seeded ${users.length} users, ${categories.length} categories, ${recipes.length} recipes and ${likes.length} likes.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
