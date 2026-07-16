import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEventsAdmin,
  listMyEvents,
} from '../controllers/eventController.js';
import { requireAdmin, requireAuth, requireHostOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/my-events', requireAuth, requireHostOrAdmin, listMyEvents);
router.post('/', requireAuth, requireHostOrAdmin, createEvent);
router.get('/', requireAuth, requireAdmin, listEventsAdmin);
router.get('/:eventId', getEventById);
router.delete('/:eventId', requireAuth, requireAdmin, deleteEvent);

export default router;
