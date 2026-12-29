/** Every open mission in one place, and the choice of which one the arrow follows. */
import { BN, SEASONS } from '../sim/defs.ts';
import { D, S, SE, fmt, here, live, me, type Person, type R } from '../sim/game.ts';
import * as A from '../sim/arcs.ts';
import { deals, holds, iconOf, nameOf } from '../sim/craft.ts';
import { EK, mineE, offers, quit, todo } from '../sim/errands.ts';
import * as O from '../sim/orders.ts';
import { claims } from '../sim/foul.ts';
import * as L from '../sim/plans.ts';
import { face } from './portrait.ts';
import * as Q from '../sim/loops.ts';
import { seasonPage, seasonRow } from './season.ts';
import { bar, h, ic, type Kid } from './dom.ts';
import { now } from './guide.ts';
import { order, project, talePage, wishes } from './journal.ts';
import { rowB, sure, to, whereW } from './pages.ts';
import { close, open, refresh } from './shell.ts';
import { snd } from '../audio.ts';
const low = (s: string) => s.replace(/^./, c => c.toLowerCase()), left = (n: number) => (n <= 0 ? 'Last day' : `${n} ${n === 1 ? 'day' : 'days'} left`), town = (p: number) => (p === me().at ? 'Here' : `In ${S.L[p].n}`);
interface M { k: string; i: string; n: string; s: string; coin?: number; f?: number; due?: number; more?: () => void }
/** People whose next word in a story is waiting right here. */
export const callers = (): Person[] => A.arcs().filter(a => !a.ok && !A.accepted().includes(a)).flatMap(a => { const q = A.stageOf(a), p = q?.k === 'see' ? live(a.c[q.who]) : undefined; return p && p.at === me().at ? [p] : []; });
/** Everything you have said yes to, by kind. */
export function missions(): [string, M[]][] {
  const E = mineE().map((e): M => ({ k: 'e' + e.id, i: EK[e.k].i, n: todo(e), s: `For ${live(e.by)?.n ?? 'somebody'}. ${e.till - SE() < 1 ? `Before ${SEASONS[SE() % 4].toLowerCase()} ends` : 'No hurry'}`, coin: e.coin, due: e.till - SE() < 1 ? 7 - (S.day % 7) : undefined, more: () => sure('Give up this errand?', `${live(e.by)?.n ?? 'They'} will trust you less, and ask somebody else.`, 'Give it up', (): R => { quit(e); return { t: 'You let them down', i: 'cross', bad: 1 }; }) }));
  const T = A.accepted().map((a): M => { const q = A.stageOf(a)!, x = A.ctx(a), t = A.taleOf(a), l = A.leftOf(a), who = q.k === 'see' ? x.p(q.who) : undefined; return { k: 'arc:' + a.id, i: t.i, n: q.n(x), s: `${t.n}. ${who ? town(who.at) : q.k === 'wait' ? 'Give it time' : q.k === 'do' && q.need > 1 ? A.countOf(a) : ''}`, f: q.k === 'do' && q.need > 1 ? A.progress(a) : undefined, due: l >= 0 ? l : undefined, more: () => talePage(a) }; });
  const W = O.orders().map((o): M => ({ k: 'o' + o.id, i: 'quill', n: `Finish ${o.what}`, s: `${town(o.p)}, at the ${BN[o.b].toLowerCase()}`, coin: o.coin, f: o.done / o.n, due: Math.max(0, o.till - S.day), more: () => order(o) }));
  const C = deals().map((q): M => ({ k: 'd' + q.id, i: iconOf(q.k), n: `Bring ${q.n} ${low(nameOf(q.k))}`, s: town(q.p), coin: q.coin, f: Math.min(1, holds(q.k, !!q.fine) / q.n), due: Math.max(0, q.till - S.day), more: () => to.deals() }));
  const B = (D().owe ?? []).flatMap((o): M[] => { const p = live(o.p); return p ? [{ k: 'b' + o.p, i: 'debt', n: `Pay ${p.n} back`, s: `${fmt(o.c)} crowns. ${town(p.at)}`, due: Math.max(0, o.d - S.day), more: () => { close(true); to.goPerson(p); } }] : []; });
  const U = claims().flatMap((c): M[] => { const p = live(c.p); return p ? [{ k: 'u' + c.p, i: 'i_purse', n: `Get ${fmt(c.c)} crowns back from ${p.n}`, s: `${town(p.at)}. Ask, threaten, shame them, or see the judge`, coin: c.c, more: () => { close(true); to.goPerson(p); } }] : []; });
  const P = L.projs().flatMap((p): M[] => { const q = L.planOf(p); if (!q || p.p) return []; const st = L.stepOf(q); return [{ k: 'p:' + q.id, i: q.i, n: q.n, s: st ? `Next: ${low(st.t)}` : 'Done', f: L.progressOf(q), more: () => project(q.id) }]; });
  const s = D().season, Z: M[] = s ? [{ k: 's', i: Q.KD[s.k].i(s.a), n: Q.KD[s.k].n(s.a), s: s.riv ? Q.race() : Q.KD[s.k].how, coin: s.purse, f: Math.min(1, Q.progress() / s.need), due: Q.daysLeft(), more: () => seasonPage(false) }] : [];
  return [['This season', Z], ['Stories', T], ['Favours you promised', E], ['Work with a deadline', [...W, ...C]], ['Money you owe', B], ['Money owed to you', U], ['Your own plans', P]];
}
export const openCount = () => missions().slice(0, 6).reduce((a, [, l]) => a + l.length, 0);
/** What the arrow follows: your choice, or failing that the game's. */
const following = () => (D().track === 'none' ? '' : now()?.key ?? '');
export const track = (k: string) => { D().track = following() === k ? 'none' : k; snd.play('good'); to.hud(); to.save(); refresh(); };
const card = (m: M): Kid => { const on = following() === m.k; return h('div.msn' + (on ? '.on' : ''), rowB(ic(m.i), m.n, m.s, m.coin || m.due !== undefined ? [m.coin ? h('span.num.good', `+${fmt(m.coin)}`) : null, m.due !== undefined ? h('small' + (m.due < 3 ? '.bad' : ''), left(m.due)) : null] : null, { tap: m.more, extra: m.f === undefined ? null : bar(m.f), id: 'mission' }), h('button.trk' + (on ? '.on' : ''), { 'data-a': 'track', 'aria-pressed': String(on), 'aria-label': `${on ? 'Stop tracking' : 'Track'}: ${m.n}`, tap: () => track(m.k) }, ic(on ? 'check' : 'i_compass'), h('span', on ? 'Tracking' : 'Track'))); };
export const missionsPage = () => open('missions', () => {
  const all = missions(), n = openCount(), f = following(), hot = all.flatMap(x => x[1]).find(m => m.k === f), near = offers().filter(e => live(e.by)?.at === me().at), call = callers(), go = (p: Person) => { close(true); to.goPerson(p); };
  return { t: 'Missions', i: ic('scroll'), sub: hot ? 'The golden arrow follows the one you track' : n ? 'Tap Track, and the golden arrow shows the way' : 'Nothing promised yet', body: [
    D().season ? null : seasonRow(), ...all.flatMap(([t, l]) => (l.length ? [h('h3', t), ...[...l].sort((a, b) => +(b.k === f) - +(a.k === f) || (a.due ?? 99) - (b.due ?? 99)).map(card)] : [])),
    call.length || near.length ? h('h3', `New in ${here().n}`) : null, ...call.map(p => rowB(ic('star'), `${p.n} has something to tell you`, whereW(p), null, { id: 'caller', tap: () => go(p) })), ...near.map(e => { const p = live(e.by)!; return rowB(ic(EK[e.k].i), EK[e.k].n, `${p.n}. ${whereW(p)}`, e.coin ? h('span.num.good', `+${fmt(e.coin)}`) : null, { id: 'offer', tap: () => go(p) }); }),
    ...(D().owed ?? []).flatMap((o, i) => { const p = live(o.p); return p ? [i ? null : h('h3', 'Lent out'), rowB(face(p, 'sm'), `${p.n} has ${fmt(o.c)} crowns of yours`, `Due in ${Math.max(0, o.d - S.day)} ${o.d - S.day === 1 ? 'day' : 'days'}`, null, { id: 'lent', tap: () => go(p) })] : []; }),
    L.projs().length < L.MAXP && D().tut === undefined ? rowB(ic('plus'), 'Set yourself a plan', 'A job, a friend, a home, a horse', null, { id: 'wishes', tap: wishes }) : null, n || near.length || call.length ? null : h('p', 'Nobody here needs anything today. The map shows a gold scroll where people do.')] };
}, { root: true });
