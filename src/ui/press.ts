/** Stop, or press on: the choice at the end of every good shift. And the same work for nothing, just to see how long you can keep it up. */
import { FAMS, type Fam, type Job } from '../sim/defs.ts';
import { D, S, fmt, jobPay, me } from '../sim/game.ts';
import { rushK } from '../sim/reach.ts';
import { rule } from '../sim/tech.ts';
import * as Q from '../sim/loops.ts';
import { h, ic } from './dom.ts';
import { shift } from './games.ts';
import { app, playBox } from './shell.ts';
import { snd } from '../audio.ts';
type Body = { wind: (k: number) => void; hit: (ok: boolean, n: number) => void };
/** Whatever is new at a level is explained once, whether you meet it at work, pressing on, or in practice. */
const round = async (fam: Fam, L: number, n: string, had: number, body: Body) => { const k = 'tw_' + fam, st = D().stat, v = await shift(fam, L, n, Math.max(had, st[k] ?? 0), body); st[k] = Math.max(st[k] ?? 0, had, L); return v; };
/** How many stars the next round asks for. */
const asks = (p: number) => (p > 1 ? 3 : 2), stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
/** A small board with two buttons. True for the second. */
function choose(t: string, sub: string, cells: [string, string, string?, string?][], no: string, yes: string, icon: string): Promise<boolean> {
  return new Promise(r => { app.ui.classList.add('quiet'); const end = (v: boolean) => { box.remove(); app.ui.classList.remove('quiet'); r(v); }, box = h('div.press', { role: 'dialog', 'aria-label': t }, h('div.ph', ic(icon), h('div', h('b', t), h('small', sub))), cells.length ? h('div.pc', cells.map(([a, b, c, x]) => h('div' + (c ? '.' + c : ''), h('small', a), h('b.num', b), x ? h('small.x', x) : null))) : null, h('div.pb', h('button.btn', { 'data-a': 'stop', tap: () => end(false) }, no), h('button.btn.a', { 'data-a': 'press', tap: () => end(true) }, yes))); playBox().append(box); });
}
/** After a shift: as long as it goes well, offer one more round, a step harder. Leaves the result where the pay will find it. */
export async function pressOn(j: Job, n: number, body: Body): Promise<void> {
  Q.flow.p = Q.flow.bust = 0; const pay = jobPay(j) * rushK(j), M = (k: number) => `+${fmt(Math.round(pay * k * 10) / 10)}`; if (D().tut !== undefined) return; const s = D().season, on = s?.k === 'work' && s.a === j.fam, C = (k: number) => (on ? `counts as ${String(Q.COUNT[k]).replace('1.5', '1½')}` : 'crowns');
  const day = () => (D().pressed?.d === S.day ? D().pressed! : (D().pressed = { d: S.day })); let sorry = false;
  while (n > 1 && Q.flow.p < 3 && (D().need[0] > 14 || (rule('blood') && me().hp > 40))) {
    const p = Q.flow.p, free = rule('free') && !day().free, blood = !free && D().need[0] <= 14, go = await choose(sorry ? 'Forgiven. Once more?' : p ? ['', 'Still going well', 'Nearly a masterpiece'][p] : 'Good work. Press on?', `One harder round, for ${stars(asks(p))} or better. ${free ? 'This one costs no rest' : blood ? 'You are worn out: it takes health' : 'It tires you'}${p > 1 ? '. A masterpiece also brings prestige and trust' : ''}`, [['Stop now', M(Q.pressK(n, p, 0)), undefined, C(p)], ['If it goes well', M(Q.pressK(n, p + 1, 0)), 'good', C(p + 1)], ['If you slip', M(Q.pressK(n, p, 1)), 'bad', C(0)]], 'Stop here', 'Press on', FAMS[j.fam].i); if (!go) return;
    sorry = false; if (free) day().free = 1; else if (blood) me().hp = Math.max(1, me().hp - 4); else D().need[0] = Math.max(0, D().need[0] - Q.TIRE); const g = await round(j.fam, Math.min(5, j.lv + p + 1), p > 1 ? 'The last touch' : j.n, j.lv, body); if (g < asks(p)) { if (rule('save') && !day().slip) { day().slip = 1; sorry = true; continue; } Q.flow.bust = 1; snd.play('bad'); return; } Q.flow.p++; snd.play(Q.flow.p > 2 ? 'grand' : 'good');
  }
}
/** Rounds without pay, clock or cost, a little harder each time, until one goes wrong. */
export async function practise(fam: Fam, body: Body): Promise<void> {
  for (;;) {
    let run = 0; for (;;) { const L = Math.min(5, 1 + (run >> 1)), need = run > 9 ? 3 : 2, n = await round(fam, L, `Practice, round ${run + 1}`, 0, body); if (n < need) break; run++; }
    const B = (D().best ??= {}), old = B[fam] ?? 0; if (run > old) B[fam] = run; snd.play(run > old && old ? 'grand' : 'page'); if (!(await choose(run > old ? `Your best yet: ${run} in a row` : `${run} in a row`, run > old ? (old ? `It was ${old}` : 'Try to beat it') : old ? `Your best is ${old}` : 'Everybody starts somewhere', [], 'Enough', 'Again', FAMS[fam].i))) return;
  }
}
