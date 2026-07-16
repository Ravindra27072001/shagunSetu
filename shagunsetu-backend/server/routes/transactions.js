import { Router } from 'express';
import {
  confirmTransaction,
  listTransactionsByEvent,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireEventHostOrAdmin } from '../middleware/eventAccess.js';

const router = Router();

router.post('/confirm', confirmTransaction);
router.post('/add', confirmTransaction);
router.get('/:eventId', requireAuth, requireEventHostOrAdmin, listTransactionsByEvent);

export default router;
