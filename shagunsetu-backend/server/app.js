import bcrypt from 'bcryptjs';
import express from 'express';
import cors from 'cors';
import accessRoutes from './routes/access.js';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import transactionRoutes from './routes/transactions.js';
import paymentRoutes from './routes/payments.js';
import User from './models/User.js';

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shagunsetu-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/access', accessRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

// Idempotent: promote/create the admin from ADMIN_EMAIL/ADMIN_PASSWORD if set.
export async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  const normalized = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalized });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.passwordHash = await bcrypt.hash(String(password), 10);
      await existing.save();
      console.log('Promoted user to admin:', normalized);
    }
    return;
  }
  const passwordHash = await bcrypt.hash(String(password), 10);
  await User.create({ email: normalized, passwordHash, role: 'admin' });
  console.log('Seeded admin user:', normalized);
}

export default app;
