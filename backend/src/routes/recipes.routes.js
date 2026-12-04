import { Router } from 'express';
import { z } from 'zod';
import validate from '../middleware/validate.js';
import optionalAuth from '../middleware/optionalAuth.js';
import requireAuth from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { missingToPublish } from '../services/recipeRules.js';
import * as ctrl from '../controllers/recipes.controller.js';

const router = Router();

// Pagination defaults and limits from docs/API.md
const listSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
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

const sectionSchema = z.object({
  title: optionalText(100), // null = ingredients without a section
  ingredients: z.array(ingredientSchema).default([]),
});

const stepSchema = z.object({
  title: optionalText(150),
  description: requiredText('Description is required'),
});

// Field rules from docs/API.md (POST /recipes)
const recipeBodySchema = z.object({
  title: requiredText('Title is required').max(150),
  description: optionalText(2000),
  coverUrl: optionalText(500).refine((url) => !url || /^(\/uploads\/|https?:\/\/)/.test(url), {
    message: 'Must be an uploaded image URL',
  }),
  // Upper limits keep values inside the integer columns (and sensible)
  prepMinutes: z.number().int().min(0).max(10000).nullish(),
  cookMinutes: z.number().int().min(0).max(10000).nullish(),
  servings: z.number().int().min(1).max(1000).nullish(),
  difficulty: z.enum(['easy', 'medium', 'hard']).nullish(),
  cookNote: optionalText(2000),
  visibility: z.enum(['public', 'private']).default('public'),
  allowComments: z.boolean().default(true),
  categoryIds: z.array(z.number().int().positive()).default([]),
  ingredientSections: z.array(sectionSchema).default([]),
  steps: z.array(stepSchema).default([]),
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
router.post('/', requireAuth, validate(createSchema), asyncHandler(ctrl.create));
router.put('/:id', requireAuth, validate(updateSchema), asyncHandler(ctrl.update));
router.delete('/:id', requireAuth, asyncHandler(ctrl.remove));

export default router;
