import mongoose from 'mongoose';
import Event from '../models/Event.js';

/**
 * After requireAuth. Ensures the user may read dashboard data for this event
 * (admin, or host owner).
 */
export async function requireEventHostOrAdmin(req, res, next) {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }

  const event = await Event.findById(eventId).lean();
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  if (req.userRole === 'admin') {
    req.event = event;
    return next();
  }

  const hostId = event.hostId?.toString();
  if (hostId && hostId === req.userId) {
    req.event = event;
    return next();
  }

  return res.status(403).json({ message: 'Not allowed to view this event' });
}
