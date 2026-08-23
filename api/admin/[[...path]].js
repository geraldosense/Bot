import serverless from 'serverless-http';
import { createVercelAdminApp } from '../../server/createVercelAdminApp.js';

export const config = { maxDuration: 10 };

let handlerPromise = null;

function getHandler() {
  if (!handlerPromise) {
    handlerPromise = createVercelAdminApp().then(({ app }) => serverless(app, { binary: false }));
  }
  return handlerPromise;
}

export default async function adminCatchAll(req, res) {
  try {
    const handler = await getHandler();
    return await handler(req, res);
  } catch (err) {
    console.error('[vercel] admin error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err.message || 'Erro interno' }));
  }
}
