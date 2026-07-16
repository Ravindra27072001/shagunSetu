import crypto from 'crypto';
import mongoose from 'mongoose';
import Event from '../models/Event.js';
import EventAccess from '../models/EventAccess.js';
import Transaction from '../models/Transaction.js';
import { getSideType, resolveUpiIds } from '../utils/eventUpi.js';

function filterTxForViewer(transactions, viewerSide) {
  return transactions.filter((t) =>
    viewerSide === 'bride'
      ? t.guestSide === 'bride' || t.guestSide === 'both'
      : t.guestSide === 'groom' || t.guestSide === 'both'
  );
}

function serializePublicEventForViewer(event, viewerSide) {
  const { bride, groom, sideType } = resolveUpiIds(event);
  const base = {
    id: event._id,
    eventName: event.eventName,
    eventDate: event.eventDate,
    sideType,
    eventSide: sideType,
  };
  if (viewerSide === 'bride') {
    return { ...base, upiBride: bride, upiGroom: '', upiId: bride };
  }
  return { ...base, upiBride: '', upiGroom: groom, upiId: groom };
}

export async function inviteAccess(req, res) {
  const { eventId, email, side } = req.body;
  if (!eventId || !email || !['bride', 'groom'].includes(side)) {
    return res.status(400).json({ message: 'eventId, email, and side (bride|groom) are required' });
  }
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }

  const event = await Event.findById(eventId);
  if (!event || event.status === 'cancelled') {
    return res.status(404).json({ message: 'Event not found' });
  }
  if (event.hostId?.toString() !== req.userId) {
    return res.status(403).json({ message: 'Only the host can invite family viewers' });
  }
  if (getSideType(event) !== 'both') {
    return res.status(400).json({
      message: 'Family invites are only available when the event uses both bride and groom collections.',
    });
  }

  const normalized = String(email).trim().toLowerCase();
  const token = crypto.randomBytes(32).toString('hex');

  await EventAccess.findOneAndUpdate(
    { eventId: event._id, email: normalized },
    {
      eventId: event._id,
      email: normalized,
      role: 'viewer',
      side,
      token,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const viewPath = `/view/${token}`;
  res.status(201).json({
    token,
    viewPath,
    side,
    email: normalized,
  });
}

export async function getAccessByToken(req, res) {
  const { token } = req.params;
  if (!token || token.length < 32) {
    return res.status(400).json({ message: 'Invalid access link' });
  }

  const access = await EventAccess.findOne({ token }).lean();
  if (!access) {
    return res.status(404).json({ message: 'Access denied or invalid link.' });
  }

  const event = await Event.findById(access.eventId).lean();
  if (!event || event.status === 'cancelled') {
    return res.status(404).json({ message: 'Event not found' });
  }

  if (access.side !== 'bride' && access.side !== 'groom') {
    return res.status(403).json({ message: 'Access denied' });
  }

  const allTx = await Transaction.find({ eventId: event._id }).sort({ createdAt: -1 }).lean();
  const filtered = filterTxForViewer(allTx, access.side);
  const totalAmount = filtered.reduce((s, t) => s + t.amount, 0);

  const viewerEvent = serializePublicEventForViewer(event, access.side);

  res.json({
    access: {
      side: access.side,
      email: access.email,
      role: access.role,
    },
    event: viewerEvent,
    summary: {
      totalAmount,
      totalGuests: filtered.length,
      brideTotal: access.side === 'bride' ? totalAmount : 0,
      groomTotal: access.side === 'groom' ? totalAmount : 0,
    },
    transactions: filtered.map((t) => ({
      id: t._id,
      guestName: t.guestName,
      guestSide: t.guestSide,
      side: t.guestSide,
      guestMessage: t.guestMessage,
      amount: t.amount,
      createdAt: t.createdAt,
    })),
  });
}
