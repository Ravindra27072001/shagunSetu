import mongoose from 'mongoose';

const eventAccessSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ['viewer'], default: 'viewer' },
    side: {
      type: String,
      required: true,
      enum: ['bride', 'groom'],
    },
    token: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true }
);

eventAccessSchema.index({ eventId: 1, email: 1 }, { unique: true });

export default mongoose.model('EventAccess', eventAccessSchema);
