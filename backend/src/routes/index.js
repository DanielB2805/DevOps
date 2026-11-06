import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import recipeRoutes from './recipes.routes.js';
import likesRoutes from './likes.routes.js';
import categoryRoutes from './categories.routes.js';

const router = Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/recipes', recipeRoutes);
router.use('/recipes', likesRoutes);
router.use('/categories', categoryRoutes);

export default router;
