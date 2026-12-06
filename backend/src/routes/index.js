import { Router } from 'express';
import profileRoutes from './profile.routes.js';

const router = Router();

// Simple health-check endpoint to verify the server is running
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
  });
});

// Dating profile routes (protected by Better Auth)
router.use('/profile', profileRoutes);

export default router;
