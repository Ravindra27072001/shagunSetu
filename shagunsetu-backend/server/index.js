import 'dotenv/config';
import app, { seedAdmin } from './app.js';
import { connectDB } from './db.js';

// Local / long-running server entry (`npm run dev`, `npm start`).
// On Vercel the app is served by ../api/index.js instead — see vercel.json.
const PORT = process.env.PORT || 5000;

connectDB()
  .then(async () => {
    await seedAdmin();
    app.listen(PORT, () => {
      console.log(`ShagunSetu API listening on port ${PORT}`);
    });
  })
  .catch(() => {
    process.exit(1);
  });
