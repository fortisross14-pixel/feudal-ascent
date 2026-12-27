/** Which version this is, and fetching a newer one. The numbers are set by the build (vite.config.ts). */
import { settled } from './store.ts';
declare const __VERSION__: string; declare const __BUILT__: string;
export const VERSION = __VERSION__, BUILT = new Date(__BUILT__).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const page = () => location.href.split(/[?#]/)[0];
/** Look for a newer version. Saves first; the page is only reloaded once that save is safe and the new page is really here. */
export async function update(save: () => void): Promise<string> {
  let v = ''; try { const r = await fetch(new URL(`version.json?t=${Date.now()}`, page()), { cache: 'no-store' }); if (!r.ok) throw 0; v = String((await r.json()).version ?? ''); } catch { return navigator.onLine === false ? 'You are offline. Try again with a connection' : 'Could not check just now. Try again in a minute'; }
  if (!v || v === VERSION) return 'You already have the newest version';
  save(); if (!(await settled())) return 'Your life could not be saved, so nothing was changed. Free some space first';
  try { const r = await fetch(page(), { cache: 'reload' }), t = await r.clone().text(); if (!r.ok || !t.includes(`"${v}"`) && !t.includes(`\`${v}\``)) return `Version ${v} is still on its way. Try again in a minute`; for (const k of (await globalThis.caches?.keys()) ?? []) if (k.startsWith('blood-crown-')) await (await caches.open(k)).put(new URL('./', page()).href, r.clone()); } catch { return 'The connection dropped. Try again in a minute'; }
  location.reload(); return `Getting version ${v}`;
}
