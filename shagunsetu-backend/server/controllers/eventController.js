import mongoose from 'mongoose';
import Event from '../models/Event.js';
import EventAccess from '../models/EventAccess.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { getSideType, isValidVpa, resolveUpiIds } from '../utils/eventUpi.js';

const EVENT_SIDES = ['bride', 'groom', 'both'];

function serializePublicEvent(event) {
  const { bride, groom, sideType } = resolveUpiIds(event);
  return {
    id: event._id,
    name: event.eventName,
    eventName: event.eventName,
    date: event.eventDate,
    eventDate: event.eventDate,
    sideType,
    eventSide: sideType,
    upiBride: bride,
    upiGroom: groom,
    upiId: event.upiId || (sideType === 'bride' ? bride : sideType === 'groom' ? groom : bride || groom),
    status: event.status || 'active',
    createdAt: event.createdAt,
  };
}

export async function listMyEvents(req, res) {
  const events = await Event.find({ hostId: req.userId, status: 'active' })
    .sort({ createdAt: -1 })
    .lean();

  const ids = events.map((e) => e._id);
  const agg =
    ids.length === 0
      ? []
      : await Transaction.aggregate([
          { $match: { eventId: { $in: ids } } },
          { $group: { _id: '$eventId', total: { $sum: '$amount' } } },
        ]);
  const totalMap = Object.fromEntries(agg.map((a) => [a._id.toString(), a.total]));

  res.json({
    events: events.map((e) => ({
      id: e._id,
      name: e.eventName,
      eventName: e.eventName,
      date: e.eventDate,
      eventDate: e.eventDate,
      sideType: getSideType(e),
      totalCollection: totalMap[e._id.toString()] || 0,
      status: e.status,
    })),
  });
}

export async function createEvent(req, res) {
  const body = req.body;
  const eventName = String(body.eventName || body.name || '').trim();
  const eventDateRaw = body.eventDate || body.date;
  const sideType = body.sideType || body.eventSide || 'both';

  if (!eventName || !eventDateRaw) {
    return res.status(400).json({ message: 'Event name and date are required' });
  }
  if (!EVENT_SIDES.includes(sideType)) {
    return res.status(400).json({ message: `sideType must be one of: ${EVENT_SIDES.join(', ')}` });
  }

  const date = new Date(eventDateRaw);
  if (Number.isNaN(date.getTime())) {
    return res.status(400).json({ message: 'Invalid event date' });
  }

  let upiBride = String(body.upiBride || '').trim();
  let upiGroom = String(body.upiGroom || '').trim();
  const legacyUpi = String(body.upiId || '').trim();

  if (sideType === 'both') {
    if (!upiBride && legacyUpi) upiBride = legacyUpi;
    if (!upiGroom && legacyUpi) upiGroom = legacyUpi;
    if (!isValidVpa(upiBride) || !isValidVpa(upiGroom)) {
      return res.status(400).json({
        message: 'When collecting for both sides, bride UPI and groom UPI are required (must include @).',
      });
    }
  } else if (sideType === 'bride') {
    if (!upiBride && legacyUpi) upiBride = legacyUpi;
    if (!isValidVpa(upiBride)) {
      return res.status(400).json({ message: 'Bride UPI ID is required and must include @' });
    }
    upiGroom = '';
  } else if (sideType === 'groom') {
    if (!upiGroom && legacyUpi) upiGroom = legacyUpi;
    if (!isValidVpa(upiGroom)) {
      return res.status(400).json({ message: 'Groom UPI ID is required and must include @' });
    }
    upiBride = '';
  }

  const legacySingle = legacyUpi || (sideType === 'bride' ? upiBride : sideType === 'groom' ? upiGroom : '');

  const event = await Event.create({
    hostId: req.userId,
    eventName,
    eventDate: date,
    sideType,
    eventSide: sideType,
    upiBride,
    upiGroom,
    upiId: sideType === 'both' ? '' : legacySingle,
  });

  res.status(201).json({
    event: serializePublicEvent(event),
  });
}

export async function getEventById(req, res) {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }
  const event = await Event.findById(eventId).lean();
  if (!event || event.status === 'cancelled') {
    return res.status(404).json({ message: 'Event not found' });
  }
  res.json({
    event: serializePublicEvent(event),
  });
}

export async function listEventsAdmin(_req, res) {
  const events = await Event.find().sort({ createdAt: -1 }).populate('hostId', 'email').lean();

  const ids = events.map((e) => e._id);
  const agg =
    ids.length === 0
      ? []
      : await Transaction.aggregate([
          { $match: { eventId: { $in: ids } } },
          { $group: { _id: '$eventId', total: { $sum: '$amount' } } },
        ]);

  const totalMap = Object.fromEntries(agg.map((a) => [a._id.toString(), a.total]));

  const [moneyRow] = await Transaction.aggregate([
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const totalMoney = moneyRow?.total || 0;
  const totalEventsCount = await Event.countDocuments();
  const hostCount = await User.countDocuments({ role: 'host' });

  res.json({
    stats: {
      totalEvents: totalEventsCount,
      totalMoney,
      totalUsers: hostCount,
    },
    events: events.map((e) => ({
      id: e._id,
      eventName: e.eventName,
      hostEmail: e.hostId?.email || '—',
      totalCollection: totalMap[e._id.toString()] || 0,
      eventDate: e.eventDate,
      status: e.status,
      sideType: getSideType(e),
      upiId: e.upiId,
    })),
  });
}

export async function deleteEvent(req, res) {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }
  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  await Transaction.deleteMany({ eventId: event._id });
  await EventAccess.deleteMany({ eventId: event._id });
  await Event.findByIdAndDelete(eventId);
  res.json({ ok: true });
}
