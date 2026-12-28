/** Working at the anvil: strokes on the beat. Each level adds something to watch for. */
import { snd } from '../audio.ts';
import { ease, h, wait, type Kid } from './dom.ts';
import { app, playBox } from './shell.ts';
const frame = () => new Promise(requestAnimationFrame);
/** plain: tap as the rings meet. cold: do not tap at all. twice: tap, and tap again at once. */
type Blow = 'plain' | 'cold' | 'twice';
export const blows = (L: number): Blow[] => { const o: Blow[] = ['plain', L > 3 ? 'twice' : 'plain', 'plain']; if (L > 2) o.splice(1 + (Math.random() * 2 | 0), 0, 'cold'); if (L > 4) o[o.length - 1] = 'twice'; return o; };
export async function strokes(name: string, noise: string, L = 1, body?: { wind: (k: number) => void; hit: (ok: boolean, n: number) => void }, news?: Kid): Promise<number> {
  const slow = ease.easy, lv = slow ? 1 : L, WIN: [number, number] = [0.79 + Math.min(4, L) * 0.018, 1.3 - Math.min(4, L) * 0.03]; let hits = 0, left = false, spoilt = 0; const plan = blows(lv), ring = h('i.r'), pips = [0, 1, 2].map(() => h('i')), msg = h('b', 'Tap as the rings meet'), box = h('button.beat', { 'aria-label': 'Strike', quiet: 1 }, h('span.nm', name), h('span.o', h('i.t'), ring), h('span.pips', pips), msg), skip = h('button.btn.sm.skipw', { tap: () => { left = true; } }, 'Skip'), note = news ? h('div.beatn', news) : null; playBox().append(box, skip); if (note) playBox().append(note); app.ui.classList.add('quiet');
  const gone = () => { skip.remove(); note?.remove(); }, tapped_ = async (secs: number) => { let hit = false; const on = () => { hit = true; }, t0 = performance.now(); box.addEventListener('pointerdown', on); while (!hit && !left && box.isConnected && performance.now() - t0 < secs * 1000) await frame(); box.removeEventListener('pointerdown', on); return hit; };
  await wait(news ? 1900 : 260); let done = 0; for (const kind of plan) {
    box.classList.remove('hit', 'miss', 'cold', 'twice'); if (kind !== 'plain') box.classList.add(kind); if (kind === 'cold') msg.textContent = 'Cold iron. Do not tap'; else if (kind === 'twice') msg.textContent = 'Strike twice'; else if (done) msg.textContent = 'Now the next one';
    const go = slow ? 2700 : (1130 - Math.min(4, L) * 95) * (lv > 1 ? 0.78 + Math.random() * 0.6 : 1), stop = lv > 4 && kind !== 'cold' && Math.random() < 0.6 ? 0.35 + Math.random() * 0.25 : 0, hold = 380; let tapped = 0; const t0 = performance.now(), at = () => { let e = performance.now() - t0; if (stop) { const s = stop * go; e = e < s ? e : e < s + hold ? s : e - hold; } return 2.7 - (e / go) * 1.7; }, on = () => { if (!tapped) tapped = at(); }; box.addEventListener('pointerdown', on);
    while (!tapped && !left && (slow || at() > WIN[0])) { if (slow && at() < 1) { tapped = -1; break; } ring.style.transform = `scale(${at()})`; if (kind !== 'cold') body?.wind(Math.min(1, Math.max(0, (2.7 - at()) / 1.6))); await frame(); if (!box.isConnected) { gone(); return hits; } } box.removeEventListener('pointerdown', on); if (left) break;
    if (tapped === -1) { msg.textContent = 'Now. Tap when you like'; ring.style.transform = 'scale(1)'; if (!(await tapped_(999)) || !box.isConnected) { if (left) break; gone(); return hits; } tapped = 1; }
    if (kind === 'cold') { const ok = !tapped; if (!ok) spoilt++; msg.textContent = ok ? 'Good. You let it go' : 'It cracks. That was cold iron'; box.classList.add(ok ? 'hit' : 'miss'); snd.play(ok ? 'good' : 'no'); await wait(420); continue; }
    let ok = tapped >= WIN[0] && tapped <= WIN[1]; if (ok && kind === 'twice') { snd.play(noise); body?.hit(true, hits + 1); msg.textContent = 'Again!'; ok = await tapped_(0.6); if (left) break; if (!ok) tapped = 0.5; }
    if (ok) hits++; body?.hit(ok, hits); snd.play(noise); if (ok) snd.play('coin'); pips[done++].className = ok ? 'on' : 'no'; msg.textContent = ok ? ['Good stroke', 'Well done', 'Perfect'][hits - 1] : tapped > WIN[1] ? 'Too soon' : 'Too late'; box.classList.add(ok ? 'hit' : 'miss'); await wait(330);
  }
  if (left) hits = Math.max(1, hits); else hits = Math.max(0, hits - spoilt); await wait(200); box.remove(); gone(); app.ui.classList.remove('quiet'); return hits;
}
