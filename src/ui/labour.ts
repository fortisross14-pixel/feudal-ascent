/** Working with your own hands: three strokes, each better if it lands on the beat. Missing one costs nothing. */
import { snd } from '../audio.ts';
import { h, wait } from './dom.ts';
import { app, playBox } from './shell.ts';
export async function strokes(name: string, noise: string, L = 1, body?: { wind: (k: number) => void; hit: (ok: boolean, n: number) => void }): Promise<number> {
  const GO = 1130 - L * 130, WIN: [number, number] = [0.79 + L * 0.02, 1.3 - L * 0.035]; let hits = 0; const ring = h('i.r'), pips = [0, 1, 2].map(() => h('i')), msg = h('b', 'Tap as the rings meet'), box = h('button.beat', { 'aria-label': 'Strike', quiet: 1 }, h('span.nm', name), h('span.o', h('i.t'), ring), h('span.pips', pips), msg); playBox().append(box); app.ui.classList.add('quiet');
  await wait(260); for (let n = 0; n < 3; n++) { box.classList.remove('hit', 'miss'); let tapped = 0; const t0 = performance.now(), at = () => 2.7 - ((performance.now() - t0) / GO) * 1.7, on = () => { if (!tapped) tapped = at(); }; box.addEventListener('pointerdown', on); while (!tapped && at() > WIN[0]) { ring.style.transform = `scale(${at()})`; body?.wind(Math.min(1, Math.max(0, (2.7 - at()) / 1.6))); await new Promise(requestAnimationFrame); if (!box.isConnected) return hits; } box.removeEventListener('pointerdown', on); const ok = tapped >= WIN[0] && tapped <= WIN[1]; if (ok) hits++; body?.hit(ok, hits); if (ok) { snd.play(noise); snd.play('coin'); } else snd.play(noise); pips[n].className = ok ? 'on' : 'no'; msg.textContent = ok ? ['Good stroke', 'Well done', 'Perfect'][hits - 1] : tapped > WIN[1] ? 'Too soon' : 'Too late'; box.classList.add(ok ? 'hit' : 'miss'); await wait(330); }
  await wait(200); box.remove(); app.ui.classList.remove('quiet'); return hits;
}
