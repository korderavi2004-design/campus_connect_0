import crypto from 'node:crypto';
import type http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifyJwt } from '../middlewares/auth.js';
import { findUserById, formatClock12h, isBlockedBetween, saveDatabase } from '../repositories/store.js';
import type { DatabaseSchema } from '../types/index.js';

export interface WsHub {
  emitToUser: (userId: string, event: string, payload: unknown) => void;
  disconnectUserSockets: (userId: string, reason: string) => void;
  close: () => void;
}

export function attachWebSocketServer(server: http.Server, db: DatabaseSchema): WsHub {
  const wsClients = new Map<string, Set<WebSocket>>();
  const wss = new WebSocketServer({ noServer: true });

  function emitToUser(userId: string, event: string, payload: unknown) {
    const sockets = wsClients.get(userId);
    if (!sockets) return;
    const data = JSON.stringify({ event, payload });
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(data);
      }
    }
  }

  function disconnectUserSockets(userId: string, reason: string) {
    const sockets = wsClients.get(userId);
    if (!sockets) return;
    const msg = JSON.stringify({ event: 'session:revoked', payload: { reason } });
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(msg);
        sock.close(4001, reason);
      }
    }
    wsClients.delete(userId);
  }

  server.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (reqUrl.pathname !== '/ws') {
        return;
      }
      const token = reqUrl.searchParams.get('token') || '';
      const jwt = verifyJwt(token);
      if (!jwt) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }
      const user = findUserById(db, jwt.sub);
      if (!user || user.sessionVersion !== jwt.sessionVersion || user.accountStatus !== 'active') {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        (ws as WebSocket & { userId?: string }).userId = user.id;
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const userId = (ws as WebSocket & { userId?: string }).userId;
    if (!userId) {
      ws.close();
      return;
    }
    let set = wsClients.get(userId);
    if (!set) {
      set = new Set();
      wsClients.set(userId, set);
    }
    set.add(ws);

    ws.send(JSON.stringify({ event: 'ws:connected', payload: { userId } }));

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(String(raw)) as {
          event?: string;
          payload?: { conversationId?: string; text?: string; idempotencyKey?: string };
        };
        if (parsed.event === 'message:send' && parsed.payload) {
          const { conversationId, text, idempotencyKey } = parsed.payload;
          if (!conversationId || typeof text !== 'string' || !text.trim() || !idempotencyKey) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'VALIDATION_ERROR', message: 'Invalid message payload.' },
              })
            );
            return;
          }
          const sender = findUserById(db, userId);
          if (!sender || sender.accountStatus !== 'active') {
            ws.send(
              JSON.stringify({
                event: 'session:revoked',
                payload: { reason: 'Account suspended.' },
              })
            );
            return;
          }
          const conv = db.conversations.find((c) => c.id === conversationId);
          if (!conv || !conv.participantIds.includes(userId)) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'FORBIDDEN', message: 'Not a conversation member.' },
              })
            );
            return;
          }
          const otherId = conv.participantIds.find((id) => id !== userId)!;
          if (isBlockedBetween(db, userId, otherId)) {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: {
                  code: 'BLOCKED_CONVERSATION',
                  message: 'Messaging is blocked between participants.',
                },
              })
            );
            return;
          }
          const otherUser = findUserById(db, otherId);
          if (otherUser && otherUser.accountStatus !== 'active') {
            ws.send(
              JSON.stringify({
                event: 'message:error',
                payload: { code: 'RECIPIENT_UNAVAILABLE', message: 'Recipient account is suspended.' },
              })
            );
            return;
          }

          const existing = db.messages.find(
            (m) => m.conversationId === conversationId && m.idempotencyKey === idempotencyKey
          );
          if (existing) {
            emitToUser(userId, 'message:new', { conversationId, message: existing });
            return;
          }

          const cleanText = text.trim().slice(0, 1000);
          const msg = {
            id: `msg-${crypto.randomUUID()}`,
            conversationId,
            senderId: userId,
            text: cleanText,
            idempotencyKey,
            timestamp: formatClock12h(),
            createdAtMs: Date.now(),
            status: 'Delivered' as const,
          };
          db.messages.push(msg);
          conv.updatedAt = new Date().toISOString();
          db.notifications.unshift({
            id: `notif-${crypto.randomUUID()}`,
            recipientId: otherId,
            type: 'message',
            title: `New message from ${sender.displayName}`,
            body: cleanText.slice(0, 120),
            read: false,
            createdAt: msg.timestamp,
          });
          saveDatabase(db);

          emitToUser(userId, 'message:new', { conversationId, message: msg });
          emitToUser(otherId, 'message:new', { conversationId, message: msg });
          emitToUser(otherId, 'notification:new', { unreadCount: 1 });
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      const userSockets = wsClients.get(userId);
      if (userSockets) {
        userSockets.delete(ws);
        if (userSockets.size === 0) wsClients.delete(userId);
      }
    });
  });

  return {
    emitToUser,
    disconnectUserSockets,
    close: () => wss.close(),
  };
}
