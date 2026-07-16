import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['host', 'admin'],
      default: 'host',
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
