import http from 'node:http';
import { createApp } from './server/app.ts';
import { env } from './server/config/env.ts';
import { logEvent } from './server/config/logger.ts';
import { loadDatabase, saveDatabase } from './server/store.ts';
import { attachWebSocketServer } from './server/ws/wsServer.ts';

async function startServer() {
  const db = loadDatabase();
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
    logEvent('info', `Campus Connect listening on http://0.0.0.0:${env.port}`, {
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
