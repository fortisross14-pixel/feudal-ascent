/** Where to go next: the first day's lessons, then whatever errand is in hand. Draws the arrow and lights up buttons. */
import { BN, GR, JOB, type Bld } from '../sim/defs.ts';
import * as G from '../sim/game.ts';
import { D, S, age, live, me, mine, type Person } from '../sim/game.ts';
import { EK, mineE, offers, todo } from '../sim/errands.ts';
import * as A from '../sim/arcs.ts';
import { MENTORS } from '../sim/tales.ts';
import { orders } from '../sim/orders.ts';
import { idOf, planOf, progressOf, projs, stepOf } from '../sim/plans.ts';
import { app, cardOpen, hud, toast } from './shell.ts';
import { snd } from '../audio.ts';
/** b: a building, spot: a station inside it, p: a person, ui: something on the glass. */
export interface Aim { b?: string; spot?: string; p?: number; xz?: { x: number; z: number }; out?: 1; ui?: string }
export interface Step { n: string; d: string; i: string; f: number; aim: Aim; key: string }
export const seen = { self: false, lived: false }; let friend = -1, start: { x: number; z: number } | null = null, cache = { k: '', v: null as Step | null };
export const lesson = () => (D().tut === undefined ? -1 : D().tut!);
export const forget = () => { friend = -1; start = null; cache.k = memo.k = ''; seen.self = seen.lived = false; };
/** The old hand of your beginning, and the trade they set you to. */
const mentor = () => A.arcs().find(a => a.id.startsWith('men_')), theirs = () => { const a = mentor(); return a?.st === 'b' ? MENTORS.find(m => 'men_' + m.bg === a.id)?.fam : undefined; };
/** The work you would do best here. */
export function bestJob() { const mf = theirs(); let b = '', id = '', v = 0; for (const x of G.bldsOf(me().at)) for (const a of G.acts(x)) if (a.id.startsWith('job:') && !a.no) { const p = G.jobPay(JOB[a.id.slice(4)]) * (JOB[a.id.slice(4)].fam === mf ? 9 : 1); if (p > v) { v = p; b = x; id = a.id; } } return b ? { b, id } : null; }
const cheap = () => G.bldsOf(me().at).filter(b => G.isOpen(b)).flatMap(b => G.stock(b).gear.map(g => ({ ...g, at: b }))).filter(g => !D().inv.includes(g.id) && g.slot !== 'horse' && (g.ch ?? 0) >= 0 && ((g.ch ?? 0) + (g.df ?? 0) + (g.st ?? 0) > 0 || !!g.sk) && !G.barred(g)).sort((a, b) => a.price - b.price)[0];
const lodge = () => (app.lodge.tavern ? 'tavern' : app.lodge.let ? 'let' : '');
function newFriend(): Person | null { const p = live(friend); if (p && p.at === me().at) return p; const t = app.town; if (!t?.you) return null; { const a = mentor(), q = a?.st === 'a' ? live(a.c.m) : undefined; if (q && q.at === me().at) { if (!t.where(q)) t.call(q); friend = q.id; t.pin(friend); return q; } } const ok = (q: Person) => q.id >= 0 && q.id !== S.me && age(q) > 16 && age(q) < 60 && !mine(q) && q.st < 2 && q.rel > -5 && q.tmp !== 5; if (!t.walkers.some(w => ok(w.p) && !w.exit)) { const q = G.nearBy().find(q => ok(q) && !G.postOf(q)); if (q) t.call(q); } const L = t.walkers.filter(w => ok(w.p) && !w.exit).sort((a, b) => Math.hypot(a.x - t.you!.x, a.z - t.you!.z) - Math.hypot(b.x - t.you!.x, b.z - t.you!.z)); if (!L.length) return null; friend = L[0].p.id; t.pin(friend); return L[0].p; }
const meal = () => (['tavern', 'market', 'farm'] as const).find(b => G.bldsOf(me().at).includes(b) && G.meals(b).length) ?? '';
/** Nothing more will be earned today. */
const tired = () => D().hr >= 20 || D().need[0] < 12;
const bedtime = (): Step => ({ n: 'Enough for one day', d: 'Tap Go to bed. Everything opens again in the morning.', i: 'bed', f: 0, key: 'night', aim: { ui: document.querySelector('#sheet') ? '#sheet [data-a=sleep],#sheet [data-a=night]:not([aria-disabled]),#sheet [data-a=hay]' : '#go' } });
const work = (n: string, d: string): Step => { const j = bestJob(); if (!j && (tired() || D().hr > 18)) return bedtime(); return { n, d, i: 'c_hammer', f: 0, key: 'work', aim: j ? { b: j.b, spot: 'work', ui: `#sheet [data-a="${j.id}"]` } : { out: 1 } }; };
const LEARN: { done: () => boolean; skip?: () => boolean; s: () => Step }[] = [
  { done: () => (app.town?.you?.walked ?? 0) > 5, s: () => { const t = app.town; if (t?.you && !start) { const [x, z] = t.nav.near(t.you.x + 3.5, t.you.z + 5); start = { x, z }; } return { n: 'Tap the ground to walk', d: 'Hold your finger down to keep walking. Two fingers zoom and turn.', i: 'travel', f: 0, key: 'walk', aim: start ? { xz: start } : {} }; } },
  { done: () => (D().stat.talk ?? 0) >= 1, s: () => { const p = newFriend(); const a = p && mentor(); return { n: p ? `Say hello to ${p.n}` : 'Say hello to somebody', d: a && a.c.m === p!.id ? 'Tap them and you walk over. They have been waiting to tell you something.' : 'Tap a person and you walk over to them. Then tap Talk, and watch the bars.', i: 'talk', f: 0, key: 'talk', aim: { p: friend, ui: '#sheet [data-a=arc],#sheet [data-a=talk]' } }; } },
  { done: () => (D().stat.work ?? 0) >= 1, s: () => { const j = bestJob(); return work(app.room && j?.b === app.room.id ? 'Tap the hammer to work' : `Find work: ${j ? BN[j.b as Bld].toLowerCase() : 'any hammer sign'}`, 'A hammer sign means they are hiring. Tap the door to go in.'); } },
  { done: () => (D().stat.ate ?? 0) >= 1, skip: () => !meal(), s: () => (G.can(1) ? { n: 'Get something to eat', d: 'The little bars by your face are rest, food and company. Work goes badly when they run low.', i: 'dining', f: 0, key: 'eat', aim: { b: meal(), spot: 'host', ui: '#sheet [data-a=eat]' } } : work('Earn enough for supper', 'A bowl of stew costs one crown.')) },
  { done: () => seen.self, s: () => ({ n: 'See what you learned', d: 'Tap your own face, up in the corner.', i: 'skills', f: 0, key: 'self', aim: { ui: '#who' } }) },
  { done: () => !!D().rent || !!D().homes.length, skip: () => !lodge(), s: () => { const l = lodge(), c = G.rentCost(l === 'let' ? 1 : 0); return tired() ? bedtime() : G.can(c) ? { n: l === 'let' ? 'Rent the cottage' : 'Rent a room at the tavern', d: `A key sign means a bed to rent. It costs ${c} crowns a season.`, i: 'key', f: 0, key: 'rent', aim: { b: l, spot: 'rent', ui: '#sheet [data-a=rent]' } } : work('Earn enough for a room', `A bed costs ${c} crowns a season.`); } },
  { done: () => (D().stat.bought ?? 0) >= 1, skip: () => !cheap(), s: () => { const g = cheap(); return tired() ? bedtime() : G.can(G.gearCost(g)) ? { n: `Buy something: ${g.n.toLowerCase()}`, d: 'A bag sign means a shop. Clothes and arms change how people see you.', i: 'bag', f: 0, key: 'buy', aim: { b: g.at, spot: 'buy', ui: `#sheet footer .btn.a:not([aria-disabled]),#sheet [data-g="${g.id}"]:not(.on),#sheet [data-a=shop]` } } : work('Earn enough to shop', `The cheapest thing here is ${G.gearCost(g)} crowns.`); } },
  { done: () => (D().stat.errand ?? 0) >= 1, skip: () => !mineE().length && !offers().length, s: () => { if (tired()) return bedtime(); const e = mineE()[0]; if (e) return ofErrand(); const o = offers()[0]; return { n: `${live(o.by)?.n} needs help`, d: 'An exclamation mark means somebody has an errand for you.', i: 'handshake', f: 0, key: 'errand', aim: { p: o.by, ui: '#sheet [data-a=errand]' } }; } },
  { done: () => S.day > 0 && seen.lived, s: () => { const v = bedtime(); return { ...v, n: 'Go to bed', d: 'The day ends when you say so, or at two in the morning when you drop. Seven days make a season.', key: 'live' }; } },
];
/** The errand that can be moved along from here. */
export function tracked() { const p = me().at, L = mineE(); { const t = L.find(e => 'e' + e.id === D().track); if (t) return t; } return L.find(e => (e.ready ? e.p === p : e.k !== 'afar' && e.p === p)) ?? L[0]; }
function ofErrand(): Step { const e = tracked(), t = app.town, here = e.p === me().at; let aim: Aim = {}; if (e.ready) aim = here ? { p: e.by } : { out: 1 }; else if (e.k === 'afar') aim = { out: 1 }; else if (!here) aim = { out: 1 }; else if (e.k === 'letter' || e.k === 'talk') aim = { p: e.to }; else if (e.k === 'brawl') aim = { p: e.by }; else if (e.k === 'bring') aim = D().goods[e.g!] >= e.n! ? { p: e.by } : { b: 'market', spot: 'buy', ui: '#sheet [data-a=trade]' }; else if (e.k === 'lost') aim = t ? { xz: t.corner(e.to!) } : { out: 1 }; else if (e.k === 'hens' && t?.you && t.hens.length) { const u = t.you, a = [...t.hens].sort((x, y) => Math.hypot(x.x - u.x, x.z - u.z) - Math.hypot(y.x - u.x, y.z - u.z))[0]; aim = { xz: { x: a.x, z: a.z } }; } else aim = { out: 1 };
  if (aim.p !== undefined) aim.ui = '#sheet [data-a=estep]'; return { n: todo(e), d: `${EK[e.k].n}, for ${live(e.by)?.n ?? 'nobody'}. Worth ${e.coin} crowns.`, i: EK[e.k].i, f: e.ready ? 0.95 : e.n && e.k === 'hens' ? (e.got ?? 0) / e.n : 0.4, aim, key: 'e' + e.id }; }
/** Turn a place in a story or a project into somewhere to point. */
const aimOf = (w: A.Where | undefined, ui?: string): Aim => (!w ? {} : w.p !== undefined && live(w.p)?.at !== me().at ? { out: 1 } : { ...w, ui: ui ?? (w.p !== undefined ? '#sheet [data-a=arc],#sheet [data-a=talk]' : w.b?.startsWith('lot:') ? '#sheet [data-a=corner]' : w.spot === 'work' ? '#sheet [data-a^="job:"]:not([aria-disabled])' : undefined) });
function ofArc(a: A.Arc): Step | null { const s = A.stageOf(a), x = A.ctx(a), t = A.taleOf(a); if (!s) return null; const l = A.leftOf(a), who = s.k === 'see' ? x.p(s.who) : undefined; return { n: s.n(x), d: s.k === 'do' ? s.d(x) : who && who.at !== me().at ? `${who.n} is in ${S.L[who.at].n}.` : `${t.n}${l >= 0 && l < 4 ? `. ${l} days left` : ''}`, i: t.i, f: s.k === 'see' ? 0.9 : A.progress(a), aim: s.k === 'see' ? aimOf({ p: who!.id }) : s.k === 'do' ? aimOf(s.aim?.(x)) : {}, key: 'arc:' + a.id }; }
function ofOrder(id: number): Step | null { const o = orders().find(o => o.id === id); return o ? { n: `Finish ${o.what}`, d: `${o.done} of ${o.n} done. ${Math.max(0, o.till - S.day)} days left.`, i: 'quill', f: o.done / o.n, aim: o.p === me().at ? { b: o.b, spot: 'work', ui: '#sheet [data-a=order],#sheet [data-a=dowork]' } : { out: 1 }, key: 'o' + id } : null; }
function ofPlan(id: string): Step | null { const p = projs().find(p => idOf(p) === id && !p.p), q = p && planOf(p), s = q && stepOf(q); return s ? { n: s.t, d: `${q.n}. ${s.how ?? ''}`, i: q.i, f: progressOf(q), aim: aimOf(s.aim), key: 'p:' + id } : null; }
/** What you chose to follow, or failing that whatever is most pressing. */
function thread(): Step | null {
  const t = D().track; if (t) { const s = t.startsWith('arc:') ? (a => (a ? ofArc(a) : null))(A.arcs().find(a => a.id === t.slice(4))) : t[0] === 'e' && mineE().some(e => 'e' + e.id === t) ? ofErrand() : t[0] === 'o' ? ofOrder(+t.slice(1)) : t.startsWith('p:') ? ofPlan(t.slice(2)) : null; if (s) return s; }
  const a = A.accepted()[0]; if (a) { const s = ofArc(a); if (s) return s; } if (mineE().length) return ofErrand(); if (orders().length) return ofOrder(orders()[0].id); for (const p of projs()) { const s = ofPlan(idOf(p)); if (s) return s; } return null;
}
let memo = { k: '', v: null as Step | null };
/** What the corner of the screen should say, or null when the player is free to choose. */
export function now(): Step | null { const t = lesson(); if (t >= 0 && t < LEARN.length) { const k = [t, S.day, D().hr | 0, D().stat.ate, !!document.querySelector('#sheet'), D().coin | 0, app.mode, app.room?.id, D().stat.talk, mineE().map(e => `${e.id}${e.ready}${e.got}`).join()].join('|'); if (k !== cache.k || t === 1) { const v = LEARN[t].s(); v.f = (t + 0.3) / LEARN.length; cache = { k, v }; } return cache.v; } { const q = app.town?.you, k = [D().track, S.day, D().hr | 0, D().coin | 0, me().at, app.mode, q ? `${Math.round(q.x / 3)},${Math.round(q.z / 3)}` : '', mineE().map(e => `${e.id}${e.ready}${e.got}`).join(), A.arcs().map(a => a.id + a.st).join(), orders().length, projs().length, D().stat.work, D().stat.talk].join('|'); if (k !== memo.k) memo = { k, v: thread() }; return memo.v; } }
export const skipAll = () => { D().tut = undefined; cache.k = ''; aimAt(null); hud(); };
/** Move on when a lesson has been learned. */
export function check(finished: () => void) {
  if (lesson() < 0 || app.busy || cardOpen() || ['title', 'scene', 'map'].includes(app.mode)) return; const L = LEARN[lesson()]; if (!L) { D().tut = undefined; return; } const ok = L.done(); if (!ok && !L.skip?.()) return;
  D().tut = lesson() + 1; cache.k = ''; if (ok) { snd.play('good'); const w = ['That is walking', 'You made a friend', 'Your first wages', 'That is better', 'Skills grow by doing', 'A bed of your own', 'Money well spent', 'Word gets around', ''][lesson() - 1]; if (w) toast({ t: w, i: 'check' }); } if (D().tut! >= LEARN.length) { D().tut = undefined; finished(); } hud(); document.querySelector('#goal')?.classList.add('new');
}
export const STEPS = LEARN.length;
let lit: Element | null = null;
function light(sel?: string) { const e = sel ? document.querySelector(sel) : null; if (e !== lit) lit?.classList.remove('pulse'); lit = e; e?.classList.add('pulse'); }
/** Point the arrow. Called a few times a second, since people wander. */
export function aimAt(s: Step | null) {
  const v = app.town ?? app.room ?? app.home, you = v?.you, a = s?.aim; light(cardOpen() ? undefined : app.map && lesson() >= 0 && !app.busy ? '#dock button.on' : a?.ui); if (!you) return; if (!a || app.busy || app.run) { you.guide(null); return; }
  if (app.town) { const t = app.town; if (a.xz) you.guide({ ...a.xz, y: 1.4 }); else if (a.p !== undefined) { const w = live(a.p) && t.where(S.P[a.p]); if (w) { t.pin(a.p); if (Math.hypot(w.x - you.x, w.z - you.z) < 1.8 && document.querySelector('#sheet')) you.guide(null); else you.guide({ x: w.x, z: w.z, y: 2.5, who: a.p }); } else { const q = live(a.p) ? t.spotOf(G.whereIs(S.P[a.p])) : undefined; you.guide(q ? { x: q.dx, z: q.dz, y: 2.1, door: q.id } : null); } } else if (a.b) { const q = t.spotOf(a.b); you.guide(q ? { x: q.dx, z: q.dz, y: 2.1, door: a.b } : null); } else if (a.out) { const e = [...t.exits].sort((x, y) => Math.hypot(x.x - you.x, x.z - you.z) - Math.hypot(y.x - you.x, y.z - you.z))[0]; you.guide(e ? { x: e.x, z: e.z, y: 2.6 } : null); } else you.guide(null); }
  else if (app.room) { const r = app.room; if (document.querySelector('#sheet')) { you.guide(null); return; } if (a.p !== undefined && live(a.p) && r.where(S.P[a.p])) { const w = r.where(S.P[a.p])!; you.guide({ x: w.x, z: w.z, y: 2.4, who: a.p }); return; } if (a.b === r.id && a.spot) { const q = r.at(a.spot); if (q) { you.guide({ x: q.x, z: q.z, y: 2.3 }); return; } if (r.host) { you.guide({ x: r.host.x, z: r.host.z, y: 2.4, who: r.host.p.id }); return; } you.guide({ x: r.plan.host[0], z: r.plan.host[1] + 1.2, y: 2.3 }); return; } if (a.ui && !a.b && a.p === undefined && !a.xz) you.guide(null); else you.guide({ x: r.door.x, z: r.door.z, y: 1.2 }); }
  else if (app.home) you.guide(a.ui && !a.b && a.p === undefined ? null : app.home.out());
}
void GR;
