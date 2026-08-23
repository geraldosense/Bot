export const IS_VERCEL = !!process.env.VERCEL;

/** Entrada única — Vercel usa handlers dedicados; Render/local usa servidor completo. */
export async function createApp(options = {}) {
  const vercel = options.vercel ?? IS_VERCEL;
  if (vercel) {
    const { createVercelAdminApp } = await import('./createVercelAdminApp.js');
    return createVercelAdminApp();
  }
  const { createNodeApp } = await import('./createNodeApp.js');
  return createNodeApp();
}
