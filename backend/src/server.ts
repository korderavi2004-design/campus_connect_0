import 'dotenv/config';
import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logEvent } from './config/logger.js';
import { initDatabase, saveDatabase } from './repositories/store.js';
import { attachWebSocketServer } from './ws/wsServer.js';

async function startServer() {
  const db = await initDatabase();
  const server = http.createServer();
  const wsHub = attachWebSocketServer(server, db);

  const { app } = await createApp({
    db,
    save: () => saveDatabase(db),
    emitToUser: wsHub.emitToUser,
    disconnectUserSockets: wsHub.disconnectUserSockets,
  });

  server.on('request', app);

  server.listen(env.port, '0.0.0.0', () => {
    logEvent('info', `Campus Connect backend listening on http://0.0.0.0:${env.port}`, {
      port: env.port,
      nodeEnv: env.nodeEnv,
    });
  });
}

startServer().catch((err) => {
  logEvent('error', 'Failed to start server', {
    error: err instanceof Error ? err.message : 'Unknown error',
  });
  process.exit(1);
});
