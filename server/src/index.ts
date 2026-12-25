import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { env } from './config/env.js';
import { registerRealtimeServer } from './ws/realtime.js';

async function main(): Promise<void> {
  await connectDatabase();
  configureCloudinary();
  const app = createApp();
  const server = http.createServer(app);
  registerRealtimeServer(server);

  server.listen(env.port, () => {
    console.log(`Nsangiza Hub API listening on port ${env.port} (${env.nodeEnv}).`);
    if (!env.serveClient) {
      console.log('Client static serving is disabled (SERVE_CLIENT=false).');
    }
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
