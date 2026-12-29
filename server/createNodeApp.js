import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import express from 'express';
import { WebSocketServer } from 'ws';
import { RoundsFeed } from './roundsFeed.js';
import {
  initAuth,
  registerAuthRoutes,
  registerAdminRoutes,
  authMiddleware,
  requireVip,
  verifyToken,
  sanitizeUser,
  findById,
  isVipOrAbove,
  getStorageMode,
} from './auth/index.js';
import { ActiveSessions } from './auth/activeSessions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createNodeApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json());

  const activeSessions = new ActiveSessions();
  const clients = new Set();
  const feed = new RoundsFeed({
    onUpdate: (data) => {
      const payload = JSON.stringify({ type: 'rounds', data });
      for (const ws of clients) if (ws.readyState === 1) ws.send(payload);
    },
  });

  await initAuth();
  registerAuthRoutes(app);
  registerAdminRoutes(app, activeSessions);

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', async (ws, req) => {
    try {
      const token = new URL(req.url, 'http://localhost').searchParams.get('token');
      const payload = token ? verifyToken(token) : null;
      const user = payload ? sanitizeUser(await findById(payload.sub)) : null;
      if (!user || !isVipOrAbove(user)) {
        ws.close(4403, 'VIP required');
        return;
      }
      activeSessions.register(ws, user);
      clients.add(ws);
      ws.send(JSON.stringify({ type: 'rounds', data: feed.snapshot() }));
      ws.on('message', () => activeSessions.touch(ws));
      ws.on('close', () => {
        clients.delete(ws);
        activeSessions.remove(ws);
      });
    } catch (err) {
      console.error('[ws]', err.message);
      ws.close(1011);
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      platform: 'node',
      storage: getStorageMode(),
      table: feed.status,
      rounds: feed.rounds.length,
    });
  });

  app.get('/api/rounds', authMiddleware, requireVip, (_req, res) => res.json(feed.snapshot()));

  const distPath = path.join(__dirname, '../dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Rota API não encontrada' });
    }
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) res.status(404).json({ error: 'Falta o build do site: npm run build' });
    });
  });

  return { app, httpServer, feed };
}
