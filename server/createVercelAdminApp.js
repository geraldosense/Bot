import express from 'express';
import cors from 'cors';
import { ensureAuthReady, registerAdminRoutes } from './auth/index.js';
import { ActiveSessions } from './auth/activeSessions.js';

let sharedRuntime = null;

/** App leve só para /api/admin/* — não carrega motor casino (evita timeout 10s). */
export async function createVercelAdminApp() {
  if (sharedRuntime) return sharedRuntime;

  const app = express();
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json());

  const activeSessions = new ActiveSessions();

  app.use(async (req, res, next) => {
    try {
      await ensureAuthReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  registerAdminRoutes(app, activeSessions);

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Rota API não encontrada' });
  });

  sharedRuntime = { app, activeSessions, vercel: true, async start() {}, stop() {} };
  return sharedRuntime;
}
