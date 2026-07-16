import crypto from 'crypto';
import mongoose from 'mongoose';
import Razorpay from 'razorpay';
import Event from '../models/Event.js';
import Transaction from '../models/Transaction.js';
import { validateGuestSideForEvent } from './transactionController.js';

const SIDE_VALUES = ['bride', 'groom', 'both', 'neutral'];
const MAX_AMOUNT_INR = 10_00_000;

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const err = new Error('Razorpay is not configured (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)');
    err.status = 503;
    throw err;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

/** Create a Razorpay order for guest checkout (amount in INR, whole rupees). */
export async function createRazorpayOrder(req, res) {
  const { eventId, guestName, guestSide, guestMessage, amount } = req.body;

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
    return res.status(400).json({ message: 'amount must be at least ₹1' });
  }
  if (amt > MAX_AMOUNT_INR) {
    return res.status(400).json({ message: `amount must be at most ₹${MAX_AMOUNT_INR}` });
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

  let rzp;
  try {
    rzp = getRazorpay();
  } catch (e) {
    return res.status(e.status || 500).json({ message: e.message });
  }

  const amountPaise = Math.round(amt * 100);
  const receipt = `sg_${String(eventId).slice(-8)}_${Date.now()}`.slice(0, 40);

  const order = await rzp.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes: {
      eventId: String(eventId),
      guestName: String(guestName).trim().slice(0, 120),
      guestSide,
      guestMessage: guestMessage != null ? String(guestMessage).trim().slice(0, 500) : '',
    },
  });

  res.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    eventName: event.eventName,
  });
}

/** Verify Razorpay signature and persist transaction (idempotent on payment id). */
export async function verifyRazorpayPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required',
    });
  }

  let rzp;
  try {
    rzp = getRazorpay();
  } catch (e) {
    return res.status(e.status || 500).json({ message: e.message });
  }

  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(razorpay_signature), 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ message: 'Invalid payment signature' });
  }

  const existing = await Transaction.findOne({ razorpayPaymentId: razorpay_payment_id });
  if (existing) {
    return res.json({
      transaction: {
        id: existing._id,
        eventId: existing.eventId,
        guestName: existing.guestName,
        guestArea: existing.guestArea,
        guestSide: existing.guestSide,
        side: existing.guestSide,
        guestMessage: existing.guestMessage,
        amount: existing.amount,
        status: existing.status,
        createdAt: existing.createdAt,
      },
      duplicate: true,
    });
  }

  const payment = await rzp.payments.fetch(razorpay_payment_id);
  if (payment.order_id !== razorpay_order_id) {
    return res.status(400).json({ message: 'Payment does not match order' });
  }

  const okStatuses = ['captured', 'authorized'];
  if (!okStatuses.includes(payment.status)) {
    return res.status(400).json({ message: `Payment not successful (status: ${payment.status})` });
  }

  const orderDoc = await rzp.orders.fetch(razorpay_order_id);
  const notes = orderDoc.notes || {};
  const eventIdFromNotes = notes.eventId;
  if (!eventIdFromNotes || !mongoose.Types.ObjectId.isValid(eventIdFromNotes)) {
    return res.status(400).json({ message: 'Order metadata is invalid' });
  }

  const event = await Event.findById(eventIdFromNotes);
  if (!event || event.status === 'cancelled') {
    return res.status(404).json({ message: 'Event not found' });
  }

  const guestSide = notes.guestSide;
  const sideErr = validateGuestSideForEvent(event, guestSide);
  if (sideErr) {
    return res.status(400).json({ message: sideErr });
  }

  const amountRupees = Math.round(Number(payment.amount) / 100);
  if (!Number.isFinite(amountRupees) || amountRupees < 1) {
    return res.status(400).json({ message: 'Invalid payment amount' });
  }

  const guestName = notes.guestName ? String(notes.guestName).trim() : '';
  if (!guestName) {
    return res.status(400).json({ message: 'Order is missing guest name' });
  }

  const tx = await Transaction.create({
    eventId: event._id,
    guestName,
    guestArea: '—',
    guestSide,
    guestMessage: notes.guestMessage != null ? String(notes.guestMessage).trim() : '',
    amount: amountRupees,
    status: 'completed',
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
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
