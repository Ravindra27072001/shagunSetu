import 'dotenv/config';
import app from '../server/app.js';

// Vercel serverless entry. vercel.json rewrites every request here; the Express
// app connects to Mongo lazily per request (see server/app.js) and routes on the
// original URL (e.g. /api/auth/login).
export default app;
