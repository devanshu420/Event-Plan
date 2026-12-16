import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApiApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT || process.env.BACKEND_PORT || 5000);

async function startBackend() {
  try {
    await connectDB();

    const app = createApiApp();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[Utsava Backend] Running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Utsava Backend] Startup failed:', error.message);
    process.exit(1);
  }
}

startBackend();
