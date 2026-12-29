import { loadEnv } from '../scripts/load-env.mjs';

// Antes de importar o resto, que lê as variáveis ao carregar
loadEnv();

const { createNodeApp } = await import('./createNodeApp.js');

const PORT = process.env.PORT || 3001;
const { httpServer, feed } = await createNodeApp();

httpServer.listen(PORT, '0.0.0.0', () => {
  feed.start();
  console.log(`Sense Bot em ${process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`}`);
});

process.on('SIGINT', () => {
  feed.stop();
  process.exit(0);
});
