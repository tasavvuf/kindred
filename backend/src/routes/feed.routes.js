import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getDiscoverFeed } from '../controllers/feed.controller.js';

const router = Router();

router.use(requireAuth);
router.get('/discover', getDiscoverFeed);

export default router;
