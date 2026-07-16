import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Transaction from '../models/Transaction.js';
import { getSideType, getUpiForGuestPayment, resolveUpiIds } from '../utils/eventUpi.js';

const SIDE_VALUES = ['bride', 'groom', 'both', 'neutral'];

export function validateGuestSideForEvent(event, guestSide) {
  const st = getSideType(event);
  if (st === 'bride') {
    if (guestSide !== 'bride') {
      return 'This event only accepts bride-side gifts.';
    }
  } else if (st === 'groom') {
    if (guestSide !== 'groom') {
      return 'This event only accepts groom-side gifts.';
    }
  } else {
    if (guestSide !== 'bride' && guestSide !== 'groom') {
      return 'Please choose bride or groom side for your gift.';
    }
  }
  return null;
}

export async function confirmTransaction(req, res) {
  const { eventId, guestName, guestArea, guestSide, guestMessage, amount } = req.body;

  if (!eventId || !guestName || !guestSide) {
    return res.status(400).json({ message: 'eventId, guestName, and guestSide are required' });
  }
  if (!SIDE_VALUES.includes(guestSide)) {
    return res.status(400).json({
      message: `guestSide must be one of: ${SIDE_VALUES.join(', ')}`,
    });
  }
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt < 1) {
    return res.status(400).json({ message: 'amount must be at least 1' });
  }

  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }

  const event = await Event.findById(eventId);
  if (!event || event.status === 'cancelled') {
    return res.status(404).json({ message: 'Event not found' });
  }

  const sideErr = validateGuestSideForEvent(event, guestSide);
  if (sideErr) {
    return res.status(400).json({ message: sideErr });
  }

  const upi = getUpiForGuestPayment(event, guestSide);
  if (!upi) {
    return res.status(400).json({ message: 'UPI is not configured for the selected side.' });
  }

  const area =
    guestArea != null && String(guestArea).trim() !== ''
      ? String(guestArea).trim()
      : '—';

  const tx = await Transaction.create({
    eventId: event._id,
    guestName: String(guestName).trim(),
    guestArea: area,
    guestSide,
    guestMessage: guestMessage != null ? String(guestMessage).trim() : '',
    amount: Math.round(amt),
    status: 'completed',
  });

  res.status(201).json({
    transaction: {
      id: tx._id,
      eventId: tx.eventId,
      guestName: tx.guestName,
      guestArea: tx.guestArea,
      guestSide: tx.guestSide,
      side: tx.guestSide,
      guestMessage: tx.guestMessage,
      amount: tx.amount,
      status: tx.status,
      createdAt: tx.createdAt,
    },
  });
}

export async function listTransactionsByEvent(req, res) {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return res.status(400).json({ message: 'Invalid eventId' });
  }

  const event = await Event.findById(eventId).lean();
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }

  const transactions = await Transaction.find({ eventId })
    .sort({ createdAt: -1 })
    .lean();

  const totalAmount = transactions.reduce((s, t) => s + t.amount, 0);
  const totalGuests = transactions.length;

  const brideTotal = transactions
    .filter((t) => t.guestSide === 'bride' || t.guestSide === 'both')
    .reduce((s, t) => s + t.amount, 0);
  const groomTotal = transactions
    .filter((t) => t.guestSide === 'groom' || t.guestSide === 'both')
    .reduce((s, t) => s + t.amount, 0);

  const { bride, groom, sideType } = resolveUpiIds(event);

  res.json({
    event: {
      id: event._id,
      eventName: event.eventName,
      eventDate: event.eventDate,
      sideType,
      eventSide: sideType,
      upiBride: bride,
      upiGroom: groom,
      upiId: event.upiId || '',
    },
    summary: {
      totalAmount,
      totalGuests,
      brideTotal,
      groomTotal,
    },
    transactions: transactions.map((t) => ({
      id: t._id,
      guestName: t.guestName,
      guestArea: t.guestArea,
      guestSide: t.guestSide,
      side: t.guestSide,
      guestMessage: t.guestMessage,
      amount: t.amount,
      status: t.status,
      createdAt: t.createdAt,
    })),
  });
}
