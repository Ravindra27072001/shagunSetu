import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    guestName: { type: String, required: true, trim: true },
    guestArea: { type: String, required: true, trim: true },
    guestSide: {
      type: String,
      required: true,
      enum: ['bride', 'groom', 'both', 'neutral'],
    },
    guestMessage: { type: String, default: '', trim: true },
    amount: { type: Number, required: true, min: 1 },
    razorpayOrderId: { type: String, trim: true },
    razorpayPaymentId: { type: String, trim: true, sparse: true, unique: true },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Transaction', transactionSchema);
