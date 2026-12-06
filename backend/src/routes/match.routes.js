import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getMatches, getMatchMessages } from '../controllers/match.controller.js';

const router = Router();

router.use(requireAuth);
router.get('/', getMatches);
router.get('/:matchId/messages', getMatchMessages);

export default router;
