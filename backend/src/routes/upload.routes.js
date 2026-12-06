import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getCloudinarySignature } from '../controllers/upload.controller.js';

const router = Router();

router.post('/signature', requireAuth, getCloudinarySignature);

export default router;
