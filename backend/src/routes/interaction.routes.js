import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createInteraction, undoLastPass } from '../controllers/interaction.controller.js';

const router = Router();

router.use(requireAuth);
router.post('/', createInteraction);
router.delete('/undo', undoLastPass);

export default router;
