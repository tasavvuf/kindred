import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMe } from '../controllers/profile.controller.js';
import {
  dismissIncomingLike,
  getLikesYou,
} from '../controllers/interaction.controller.js';
import profileRoutes from './profile.routes.js';
import uploadRoutes from './upload.routes.js';
import feedRoutes from './feed.routes.js';
import interactionRoutes from './interaction.routes.js';
import matchRoutes from './match.routes.js';

const router = Router();

// Simple health-check endpoint to verify the server is running
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
  });
});

// Current logged-in user + profile
router.get('/me', requireAuth, getMe);

// Unblurred Likes You inbox
router.get('/likes-you', requireAuth, getLikesYou);
router.post('/likes-you/:id/dismiss', requireAuth, dismissIncomingLike);

// Feature route modules
router.use('/profile', profileRoutes);
router.use('/upload', uploadRoutes);
router.use('/feed', feedRoutes);
router.use('/interactions', interactionRoutes);
router.use('/matches', matchRoutes);

export default router;
