export const IS_VERCEL = !!process.env.VERCEL;

/** Vercel usa handlers dedicados em /api; Render/local usa servidor Node completo. */
export async function createApp(options = {}) {
  const vercel = options.vercel ?? IS_VERCEL;
  if (vercel) {
    throw new Error('createApp({ vercel: true }) não suportado — usa handlers /api/*');
  }
  const { createNodeApp } = await import('./createNodeApp.js');
  return createNodeApp();
}
