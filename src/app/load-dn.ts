/** Load the DN browser module relative to Vite's deployment base. */
export async function loadDnModule(): Promise<unknown> {
  const base = import.meta.env.BASE_URL || '/';
  const moduleUrl = new URL('dn/index.js', new URL(base, window.location.href)).href;
  return import(/* @vite-ignore */ moduleUrl);
}
