import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/shagunsetu';

/**
 * On serverless (Vercel) the module can be re-evaluated across cold starts while
 * warm invocations share the same process. Cache the connection on `globalThis`
 * so we open one Mongo connection and reuse it instead of dialing per request.
 */
const cached = globalThis._mongoose || (globalThis._mongoose = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;

  const uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;
  if (!process.env.MONGODB_URI) {
    console.warn(
      `MONGODB_URI not set; using default ${DEFAULT_MONGODB_URI} (create .env from .env.example to override)`
    );
  }

  if (!cached.promise) {
    // bufferCommands: false surfaces connection errors fast instead of queuing
    // queries against a dead connection until they time out.
    cached.promise = mongoose.connect(uri, { bufferCommands: false }).catch((e) => {
      cached.promise = null; // allow a later invocation to retry
      console.error('MongoDB connection failed:', e.message);
      if (String(uri).includes('mongodb+srv')) {
        console.error(
          '\nAtlas tip: open MongoDB Atlas → Network Access → add 0.0.0.0/0 so Vercel’s dynamic IPs can connect.\n'
        );
      }
      throw e;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
