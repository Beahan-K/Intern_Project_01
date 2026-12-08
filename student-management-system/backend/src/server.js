import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedInitialData } from './seed.js';

const PORT = Number(process.env.PORT) || 5001;

async function start() {
  try {
    const { uri } = await connectDB();
    console.log(`[MongoDB] Connected (${process.env.USE_MEMORY_DB === 'true' ? 'in-memory' : uri})`);

    if (process.env.USE_MEMORY_DB === 'true' || process.env.AUTO_SEED === 'true') {
      await seedInitialData();
    }

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[API] Server listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('\n[API] Shutting down...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Startup Error]', err);
    process.exit(1);
  }
}

start();
