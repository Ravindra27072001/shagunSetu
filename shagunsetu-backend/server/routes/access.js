import { Router } from 'express';
import { getAccessByToken, inviteAccess } from '../controllers/accessController.js';
import { requireAuth, requireHostOrAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/invite', requireAuth, requireHostOrAdmin, inviteAccess);
router.get('/:token', getAccessByToken);

export default router;
