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
  {
    id: '4f7a2c9e-1b3d-4e5f-8a6c-2d9e0f1a3b5c',
    author: 'jonas',
    title: 'Sauerbraten with Potato Dumplings',
    description:
      'Beef marinated for three days in wine and vinegar, braised until tender and served with a sweet and sour gravy.',
    prep: 30,
    cook: 180,
    servings: 6,
    difficulty: 'hard',
    cookNote: 'Start three days ahead: the beef needs the time in the marinade to become tender.',
    allowComments: true,
    publishedAt: '2026-10-19T18:30:00Z',
    image: 'sauerbraten-with-potato-dumplings',
    categories: ['dinner'],
    sections: [
      {
        title: null,
        ingredients: [
          [1.5, 'kg', 'beef roast', 'silverside or topside'],
          [2, 'tbsp', 'clarified butter', null],
          [1, 'tsp', 'salt', null],
        ],
      },
      {
        title: 'For the marinade',
        ingredients: [
          [500, 'ml', 'red wine', null],
          [250, 'ml', 'red wine vinegar', null],
          [250, 'ml', 'water', null],
          [2, null, 'onions', 'sliced'],
          [1, null, 'carrot', 'sliced'],
          [2, null, 'bay leaves', null],
          [5, null, 'juniper berries', 'crushed'],
          [5, null, 'cloves', null],
          [1, 'tsp', 'black peppercorns', null],
        ],
      },
      {
        title: 'For the gravy and to serve',
        ingredients: [
          [50, 'g', 'gingerbread', 'crumbled'],
          [2, 'tbsp', 'raisins', null],
          [1, 'tbsp', 'sugar', null],
          [12, null, 'potato dumplings', 'ready-made'],
          [1, 'jar', 'red cabbage', null],
        ],
      },
    ],
    steps: [
      [
        'Marinate the beef',
        'Bring all marinade ingredients to the boil, let them cool and pour them over the beef. Cover and keep it in the fridge for 3 days, turning it once a day.',
      ],
      [
        'Sear the meat',
        'Take the beef out, pat it dry and season with salt. Brown it on all sides in the clarified butter in a heavy pot.',
      ],
      [
        'Braise',
        'Strain the marinade, pour half of it over the meat and add the vegetables. Cover and braise on low heat for about 3 hours, adding more marinade when needed.',
      ],
      [
        'Make the gravy',
        'Take out the meat and keep it warm. Strain the braising liquid, stir in gingerbread, raisins and sugar and simmer until the gravy thickens.',
      ],
      [
        'Serve',
        'Cook the dumplings as written on the pack and warm the red cabbage. Slice the beef and serve it with gravy, dumplings and red cabbage.',
      ],
    ],
  },
  {
    id: '6b8d0f2a-3c5e-4a7b-9d1f-4e6a8c0b2d4f',
    author: 'mia',
    title: 'Potato Pancakes with Apple Sauce',
    description:
      'Crispy fried potato pancakes with cold apple sauce. A favourite at every German Christmas market.',
    prep: 20,
    cook: 20,
    servings: 4,
    difficulty: 'easy',
    cookNote: 'Squeeze the grated potatoes really dry, otherwise the pancakes will not get crispy.',
    allowComments: true,
    publishedAt: '2026-10-20T12:15:00Z',
    image: 'potato-pancakes-with-apple-sauce',
    categories: ['lunch', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [1, 'kg', 'floury potatoes', 'peeled'],
          [1, null, 'onion', null],
          [2, null, 'eggs', null],
          [3, 'tbsp', 'flour', null],
          [1, 'tsp', 'salt', null],
          [null, null, 'nutmeg', 'a pinch'],
          [100, 'ml', 'vegetable oil', 'for frying'],
          [400, 'g', 'apple sauce', 'to serve'],
        ],
      },
    ],
    steps: [
      [
        'Grate',
        'Finely grate the potatoes and the onion. Put them in a clean kitchen towel and squeeze out as much liquid as you can.',
      ],
      ['Mix', 'Mix the potatoes with eggs, flour, salt and nutmeg.'],
      [
        'Fry',
        'Heat the oil in a large pan. Add 2 tablespoons of the mixture per pancake, press it flat and fry for 3 to 4 minutes on each side until golden brown.',
      ],
      ['Serve', 'Drain the pancakes on kitchen paper and serve them hot with the apple sauce.'],
    ],
  },
  {
    id: '8d0f2b4c-5e7a-4c9d-a1b3-6f8a0c2e4b6d',
    author: 'lena',
    title: 'Apple Strudel',
    description:
      'Thin crisp pastry rolled around apples, raisins and cinnamon. Best warm with vanilla sauce.',
    prep: 40,
    cook: 40,
    servings: 8,
    difficulty: 'medium',
    cookNote:
      'Toast the breadcrumbs in butter first: they soak up the apple juice so the pastry stays crisp.',
    allowComments: true,
    publishedAt: '2026-10-21T15:00:00Z',
    image: 'apple-strudel',
    categories: ['dessert', 'vegetarian'],
    sections: [
      {
        title: null,
        ingredients: [
          [6, 'slices', 'filo pastry', null],
          [60, 'g', 'butter', 'melted'],
          [1, 'tbsp', 'icing sugar', 'to dust'],
        ],
      },
      {
        title: 'For the filling',
        ingredients: [
          [1, 'kg', 'tart apples', 'peeled and thinly sliced'],
          [80, 'g', 'sugar', null],
          [1, 'tsp', 'cinnamon', null],
          [50, 'g', 'raisins', null],
          [1, 'tbsp', 'lemon juice', null],
          [50, 'g', 'breadcrumbs', null],
          [30, 'g', 'butter', 'for the breadcrumbs'],
        ],
      },
    ],
    steps: [
      [
        'Make the filling',
        'Toast the breadcrumbs in the butter until golden. Mix the apples with sugar, cinnamon, raisins and lemon juice.',
      ],
      [
        'Layer the pastry',
        'Lay the filo sheets on a kitchen towel, each one slightly overlapping, and brush every sheet with melted butter.',
      ],
      [
        'Roll',
        'Scatter the breadcrumbs over the pastry, spread the apples on top and roll it up with the help of the towel.',
      ],
      [
        'Bake',
        'Place the strudel on a lined baking tray with the seam underneath, brush it with butter and bake at 190 °C for about 40 minutes.',
      ],
      ['Serve', 'Let it cool a little, dust with icing sugar and serve warm.'],
    ],
  },
  {
    id: '0f2b4d6e-7a9c-4e1f-b3d5-8a0c2e4f6b8a',
    author: 'jonas',
    title: 'Königsberg Meatballs in Caper Sauce',
    description:
      'Soft meatballs simmered in stock and served in a creamy white sauce with capers and lemon.',
    prep: 25,
    cook: 30,
    servings: 4,
    difficulty: 'medium',
    cookNote: 'Only let the meatballs simmer gently. If the water boils hard, they get firm.',
    allowComments: true,
    publishedAt: '2026-10-22T18:00:00Z',
    image: 'koenigsberg-meatballs',
    categories: ['dinner'],
    sections: [
      {
        title: 'For the meatballs',
        ingredients: [
          [500, 'g', 'minced beef', null],
          [1, null, 'bread roll', 'from the day before, soaked in water'],
          [1, null, 'onion', 'finely diced'],
          [1, null, 'egg', null],
          [2, null, 'anchovy fillets', 'finely chopped'],
          [1, 'l', 'beef stock', null],
          [1, null, 'bay leaf', null],
        ],
      },
      {
        title: 'For the sauce',
        ingredients: [
          [30, 'g', 'butter', null],
          [30, 'g', 'flour', null],
          [100, 'ml', 'cream', null],
          [3, 'tbsp', 'capers', null],
          [1, 'tbsp', 'lemon juice', null],
          [800, 'g', 'potatoes', 'boiled, to serve'],
        ],
      },
    ],
    steps: [
      [
        'Shape the meatballs',
        'Squeeze the bread roll well and mix it with beef, onion, egg, anchovies, salt and pepper. Shape 12 meatballs with wet hands.',
      ],
      [
        'Simmer',
        'Bring the stock with the bay leaf to the boil, lower the heat and let the meatballs simmer for 15 minutes. Lift them out and keep 500 ml of the stock.',
      ],
      [
        'Make the sauce',
        'Melt the butter, stir in the flour and slowly whisk in the stock. Simmer for 5 minutes, then add cream, capers and lemon juice.',
      ],
      ['Serve', 'Warm the meatballs in the sauce and serve them with boiled potatoes.'],
    ],
  },
  {
    id: '2b4d6f8a-9c1e-4a3b-a5d7-0e2a4c6b8d0f',
    author: 'mia',
    title: 'German Cheesecake',
    description:
      'Käsekuchen made with quark instead of cream cheese: light, creamy and with a buttery shortcrust base.',
    prep: 30,
    cook: 70,
    servings: 12,
    difficulty: 'medium',
    cookNote:
      'Let the cake cool in the switched-off oven with the door slightly open, so the top does not crack.',
    allowComments: true,
    publishedAt: '2026-10-23T14:00:00Z',
    image: 'german-cheesecake',
    categories: ['dessert', 'vegetarian'],
    sections: [
      {
        title: 'For the base',
        ingredients: [
          [200, 'g', 'flour', null],
          [80, 'g', 'sugar', null],
          [100, 'g', 'butter', 'cold, in cubes'],
          [1, null, 'egg', null],
        ],
      },
      {
        title: 'For the filling',
        ingredients: [
          [1, 'kg', 'quark', 'low-fat'],
          [180, 'g', 'sugar', null],
          [4, null, 'eggs', null],
          [40, 'g', 'vanilla custard powder', null],
          [100, 'g', 'butter', 'melted'],
          [1, null, 'lemon', 'zest only'],
        ],
      },
    ],
    steps: [
      [
        'Make the base',
        'Knead flour, sugar, butter and egg into a smooth dough. Press it into a greased 26 cm springform tin and push it up the sides by 3 cm.',
      ],
      [
        'Make the filling',
        'Whisk quark, sugar, eggs, custard powder, melted butter and lemon zest until smooth, then pour it onto the base.',
      ],
      ['Bake', 'Bake at 170 °C for about 70 minutes, until the middle only wobbles a little.'],
      [
        'Cool',
        'Switch off the oven and leave the cake inside with the door slightly open for 1 hour. Let it cool completely before you cut it.',
      ],
    ],
  },
  {
    id: '4d6f8b0c-1e3a-4c5d-b7f9-2a4c6e8b0d2f',
    author: 'lena',
    title: 'Lentil Soup',
    description:
      'A thick, warming lentil soup with carrots and potatoes, finished with a splash of vinegar the German way.',
    prep: 15,
    cook: 30,
    servings: 4,
    difficulty: 'easy',
    cookNote: 'The splash of vinegar at the end is the secret: it makes the lentils taste fresh.',
    allowComments: true,
    publishedAt: '2026-10-24T12:00:00Z',
    image: 'lentil-soup',
    categories: ['lunch', 'vegan', 'soup'],
    sections: [
      {
        title: null,
        ingredients: [
          [250, 'g', 'red lentils', 'rinsed'],
          [1, null, 'onion', 'diced'],
          [2, null, 'carrots', 'diced'],
          [2, null, 'potatoes', 'peeled and diced'],
          [2, 'tbsp', 'olive oil', null],
          [1, 'tbsp', 'tomato paste', null],
          [1.2, 'l', 'vegetable stock', null],
          [1, 'tsp', 'dried marjoram', null],
          [1, 'tbsp', 'apple cider vinegar', null],
          [1, 'bunch', 'parsley', 'chopped'],
        ],
      },
    ],
    steps: [
      [
        'Soften the vegetables',
        'Heat the oil in a pot and cook onion, carrots and potatoes for 5 minutes. Stir in the tomato paste.',
      ],
      [
        'Simmer',
        'Add lentils, stock and marjoram and simmer for 20 to 25 minutes, until the lentils fall apart.',
      ],
      [
        'Season and serve',
        'Blend a third of the soup and stir it back in. Season with salt, pepper and the vinegar and serve with parsley and bread.',
      ],
    ],
  },
  {
    id: '6f8b0d2e-3a5c-4e7f-89b1-4c6e8a0d2f4b',
    author: 'jonas',
    title: 'Bratwurst with Sauerkraut',
    description:
      'Pan-fried bratwurst on slowly braised sauerkraut with apple, served with fried potatoes and mustard.',
    prep: 10,
    cook: 40,
    servings: 4,
    difficulty: 'easy',
    cookNote: 'Do not prick the sausages, otherwise they lose their juice and get dry.',
    allowComments: true,
    publishedAt: '2026-10-25T19:00:00Z',
    image: 'bratwurst-with-sauerkraut',
    categories: ['dinner'],
    sections: [
      {
        title: null,
        ingredients: [
          [8, null, 'bratwurst', 'raw'],
          [800, 'g', 'waxy potatoes', null],
          [2, 'tbsp', 'butter', null],
          [null, null, 'mustard', 'to serve'],
        ],
      },
      {
        title: 'For the sauerkraut',
        ingredients: [
          [1, 'jar', 'sauerkraut', 'about 700 g, drained'],
          [1, null, 'onion', 'diced'],
          [1, null, 'apple', 'grated'],
          [200, 'ml', 'apple juice', null],
          [1, null, 'bay leaf', null],
          [5, null, 'juniper berries', null],
        ],
      },
    ],
    steps: [
      [
        'Braise the sauerkraut',
        'Soften the onion in half of the butter, add sauerkraut, apple, apple juice, bay leaf and juniper berries. Cover and braise on low heat for 30 minutes.',
      ],
      [
        'Fry the potatoes',
        'Boil the potatoes in their skins, peel and slice them, then fry them in the rest of the butter until golden.',
      ],
      [
        'Fry the bratwurst',
        'Fry the sausages in a pan on medium heat for about 12 minutes, turning them often, until brown on all sides.',
      ],
      ['Serve', 'Serve the bratwurst on the sauerkraut with the fried potatoes and mustard.'],
    ],
  },
  {
    id: '8b0d2f4a-5c7e-4a9b-91d3-6e8a0c2b4d6f',
    author: 'lena',
    title: 'Bee Sting Cake',
    description:
      'Bienenstich: soft yeast cake with a crunchy honey almond topping and a vanilla cream filling.',
    prep: 60,
    cook: 25,
    servings: 12,
    difficulty: 'hard',
    cookNote:
      'Chill the cream filling well before you spread it, otherwise it runs out at the sides.',
    allowComments: true,
    publishedAt: '2026-10-26T15:30:00Z',
    image: 'bee-sting-cake',
    categories: ['dessert', 'vegetarian'],
    sections: [
      {
        title: 'For the dough',
        ingredients: [
          [400, 'g', 'flour', null],
          [7, 'g', 'dry yeast', null],
          [50, 'g', 'sugar', null],
          [200, 'ml', 'milk', 'lukewarm'],
          [60, 'g', 'butter', 'soft'],
          [1, null, 'egg', null],
          [null, null, 'salt', 'a pinch'],
        ],
      },
      {
        title: 'For the topping',
        ingredients: [
          [100, 'g', 'butter', null],
          [100, 'g', 'sugar', null],
          [2, 'tbsp', 'honey', null],
          [50, 'ml', 'cream', null],
          [200, 'g', 'flaked almonds', null],
        ],
      },
      {
        title: 'For the filling',
        ingredients: [
          [500, 'ml', 'milk', null],
          [40, 'g', 'vanilla custard powder', null],
          [80, 'g', 'sugar', null],
          [400, 'ml', 'whipping cream', null],
        ],
      },
    ],
    steps: [
      [
        'Make the dough',
        'Knead all dough ingredients for 5 minutes until smooth. Cover and let it rise in a warm place for 1 hour.',
      ],
      [
        'Make the topping',
        'Melt butter, sugar, honey and cream in a pan and let it bubble for 2 minutes. Stir in the almonds and let it cool a little.',
      ],
      [
        'Bake',
        'Roll out the dough in a greased 26 cm springform tin, spread the topping over it and let it rise for 15 minutes. Bake at 180 °C for about 25 minutes.',
      ],
      [
        'Make the filling',
        'Cook a thick pudding from milk, custard powder and sugar and let it cool completely. Whip the cream and fold it in.',
      ],
      [
        'Fill the cake',
        'Cut the cooled cake in half horizontally. Cut the top into 12 pieces, spread the filling on the base and place the pieces on top. Chill for 2 hours.',
      ],
    ],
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
