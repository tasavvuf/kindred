import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMyProfile, upsertMyProfile } from '../controllers/profile.controller.js';

const router = Router();

// All profile routes require a valid Better Auth session
router.use(requireAuth);

router.get('/me', getMyProfile);
router.put('/me', upsertMyProfile);

export default router;
