import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    plannerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Planner',
      index: true,
    },
    eventName: { type: String, required: true, trim: true },
    eventDate: { type: Date, required: true },
    /** @deprecated Legacy single VPA; used when upiBride/upiGroom absent */
    upiId: { type: String, trim: true, default: '' },
    /** Bride / Groom / Both collections */
    sideType: {
      type: String,
      enum: ['bride', 'groom', 'both'],
      default: 'both',
    },
    /** @deprecated Use sideType */
    eventSide: {
      type: String,
      enum: ['bride', 'groom', 'both'],
    },
    upiBride: { type: String, trim: true, default: '' },
    upiGroom: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);
