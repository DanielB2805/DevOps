import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import optionalAuth from '../middleware/optionalAuth.js';
import requireAuth from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createRecipeLimiter } from '../middleware/rateLimiters.js';
import { missingToPublish } from '../services/recipeRules.js';
import { isOwnImageUrl } from '../services/storage.service.js';
import * as ctrl from '../controllers/recipes.controller.js';

const router = Router();

const DIFFICULTIES = ['easy', 'medium', 'hard'];

// An empty query value (?difficulty=) counts as "not set", like a missing one
const optionalParam = (schema) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

// Pagination defaults and limits, filters and sorting from docs/API.md (GET /recipes, C-20)
const listSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    search: optionalParam(z.string().trim().max(100)).transform((value) => value || undefined),
    // "dinner,vegan" -> ['dinner', 'vegan'] (lower case, without empty entries and duplicates)
    category: optionalParam(z.string().max(500))
      .transform((value) => [
        ...new Set(
          (value ?? '')
            .split(',')
            .map((slug) => slug.trim().toLowerCase())
            .filter(Boolean),
        ),
      ])
      .pipe(z.array(z.string().max(50)).max(10, 'At most 10 categories')),
    // One or more: "easy,medium" -> ['easy', 'medium'] (recipes with any of them)
    difficulty: optionalParam(z.string().max(50))
      .transform((value) => [
        ...new Set(
          (value ?? '')
            .split(',')
            .map((d) => d.trim().toLowerCase())
            .filter(Boolean),
        ),
      ])
      .refine((values) => values.every((d) => DIFFICULTIES.includes(d)), {
        message: 'Use easy, medium or hard',
      }),
    maxTime: optionalParam(z.coerce.number().int().min(0).max(10000)),
    author: optionalParam(z.guid('Must be a user id')),
    sort: optionalParam(z.enum(['newest', 'trending', 'popular'])).transform(
      (value) => value ?? 'newest',
    ),
  }),
});

// Optional text: trimmed, and an empty string counts as "not set" (forms often send "")
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

// Required text with the same message whether the field is missing or empty
const requiredText = (message) => z.string({ error: message }).trim().min(1, message);

const ingredientSchema = z.object({
  quantity: z.number().positive().max(99999999).nullish(), // fits numeric(10, 2)
  unit: optionalText(20),
  name: requiredText('Name is required').max(200),
  note: optionalText(200),
});

// Upper limits for the lists, far above any real recipe. Without them one request
// could create thousands of rows.
const sectionSchema = z.object({
  title: optionalText(100), // null = ingredients without a section
  ingredients: z.array(ingredientSchema).max(100, 'At most 100 ingredients').default([]),
});

const stepSchema = z.object({
  title: optionalText(150),
  description: requiredText('Description is required').max(2000),
});

// Field rules from docs/API.md (POST /recipes)
const recipeBodySchema = z.object({
  title: requiredText('Title is required').max(150),
  description: optionalText(2000),
  // Only images uploaded through our own API (POST /uploads/recipe-image)
  coverUrl: optionalText(500).refine((url) => !url || isOwnImageUrl(url), {
    message: 'Must be an uploaded image URL',
  }),
  // Upper limits keep values inside the integer columns (and sensible)
  prepMinutes: z.number().int().min(0).max(10000).nullish(),
  cookMinutes: z.number().int().min(0).max(10000).nullish(),
  servings: z.number().int().min(1).max(1000).nullish(),
  difficulty: z.enum(DIFFICULTIES).nullish(),
  cookNote: optionalText(2000),
  visibility: z.enum(['public', 'private']).default('public'),
  allowComments: z.boolean().default(true),
  categoryIds: z.array(z.number().int().positive()).max(20, 'At most 20 categories').default([]),
  ingredientSections: z.array(sectionSchema).max(20, 'At most 20 sections').default([]),
  steps: z.array(stepSchema).max(100, 'At most 100 steps').default([]),
  publish: z.boolean().default(false),
});

// A draft only needs a title, publishing has extra rules
const createSchema = z.object({
  body: recipeBodySchema.superRefine((recipe, ctx) => {
    if (!recipe.publish) return;
    for (const { field, message } of missingToPublish(recipe)) {
      ctx.addIssue({ code: 'custom', path: [field], message });
    }
  }),
});

// PUT has no defaults for these three: leaving them out keeps the saved value, so an edit never
// makes a private recipe public or unpublishes it by accident. Whether the recipe has to be
// complete depends on the saved state, so the service checks that.
const updateSchema = z.object({
  body: recipeBodySchema.extend({
    visibility: z.enum(['public', 'private']).optional(),
    allowComments: z.boolean().optional(),
    publish: z.boolean().optional(),
  }),
});

router.get('/', optionalAuth, validate(listSchema), asyncHandler(ctrl.list));
router.get('/:id', optionalAuth, asyncHandler(ctrl.getById));
router.post(
  '/',
  requireAuth,
  createRecipeLimiter,
  validate(createSchema),
  asyncHandler(ctrl.create),
);
router.put('/:id', requireAuth, validate(updateSchema), asyncHandler(ctrl.update));
router.delete('/:id', requireAuth, asyncHandler(ctrl.remove));

export default router;
