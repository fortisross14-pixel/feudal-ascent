/** Putting the game on the home screen: the browser's own prompt where there is one, short steps where there is not. */
import { card, toast } from './shell.ts';
import { h, ic } from './dom.ts';
type Ask = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
const w = window as unknown as { askInstall?: Ask | null }, nav = navigator as Navigator & { standalone?: boolean };
const running = () => nav.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
const apple = /iPad|iPhone|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
let done = false;
export const installable = () => !done && location.protocol.startsWith('http') && !running();
export async function install() {
  const a = w.askInstall; if (a) { w.askInstall = null; await a.prompt(); if ((await a.userChoice).outcome === 'accepted') { done = true; document.querySelector('.get')?.remove(); } return; }
  card({ t: 'Install the game', d: apple ? 'Tap Share in the browser bar, then Add to Home Screen. Do it before you begin: lives started here stay in the browser.' : 'Open the browser menu, then choose Install or Add to Home Screen.', i: 'install', ch: [{ n: 'Got it', run: () => {} }] }, () => {}, true);
}
/** The button on the title screen. */
export function offer(title: HTMLElement) { if (installable()) title.append(h('button.get', { tap: () => void install() }, ic('install'), 'Install')); }
addEventListener('appinstalled', () => { done = true; document.querySelector('.get')?.remove(); toast({ t: 'Installed. Look for it on your home screen', i: 'install' }); });
/** Keeps a copy so the game opens without a connection. Not while developing: it would serve old code. */
if (import.meta.env.PROD && 'serviceWorker' in nav && location.protocol.startsWith('http')) { const go = () => void nav.serviceWorker.register('./sw.js').catch(() => {}); if (document.readyState === 'complete') go(); else addEventListener('load', go); void nav.storage?.persist?.().catch(() => {}); }
