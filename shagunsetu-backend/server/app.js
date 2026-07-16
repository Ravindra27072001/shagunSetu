import bcrypt from 'bcryptjs';
import express from 'express';
import cors from 'cors';
import accessRoutes from './routes/access.js';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import transactionRoutes from './routes/transactions.js';
import paymentRoutes from './routes/payments.js';
import User from './models/User.js';
import { connectDB } from './db.js';

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json());

// No DB needed — safe for health checks and CORS preflight warm-ups.
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shagunsetu-backend' });
});

// Lazily connect (and seed once) before the data routes. On failure we call
// next(err) so the error handler returns JSON *with* CORS headers, instead of
// crashing the serverless function (which would surface as a CORS error).
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    await ensureAdminSeeded();
    next();
  } catch (e) {
    next(e);
  }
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

// Run the seed at most once per warm instance; a failure is logged but does not
// block API traffic (and will be retried on the next cold start).
let seedPromise;
function ensureAdminSeeded() {
  if (!seedPromise) {
    seedPromise = seedAdmin().catch((e) => {
      seedPromise = null;
      console.error('Admin seed failed:', e.message);
    });
  }
  return seedPromise;
}

export default app;
