import 'dotenv/config';
import app, { seedAdmin } from '../server/app.js';
import { connectDB } from '../server/db.js';

// Vercel serverless entry. vercel.json rewrites every request here; the Express
// app then routes on the original URL (e.g. /api/auth/login).
let bootstrap;
async function ready() {
  await connectDB();
  await seedAdmin();
}

export default async function handler(req, res) {
  if (!bootstrap) {
    bootstrap = ready().catch((e) => {
      bootstrap = null; // let the next request retry the connection
      throw e;
    });
  }
  await bootstrap;
  return app(req, res);
}
