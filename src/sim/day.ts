/** One day after another: the clock, what a body needs, meals, beds and nights. A season is seven days. */
import { DAYS, type Bld } from './defs.ts';
import { chance, clamp, ri } from './rng.ts';
import { JOB, LESSONS } from './defs.ts';
import { routineJob } from './lots.ts';
import { arcsDay } from './arcs.ts';
import { ordersDay } from './orders.ts';
import { dealsDay } from './craft.ts';
import { rule, tless } from './tech.ts';
import { riseSeason } from './rise.ts';
import { knackDay } from './knack.ts';
import { courtSeason, tally } from './court.ts';
import { festNight } from './calendar.ts';
import { moments, owed } from './moments.ts';
import { foulDay } from './foul.ts';
import { loopDay } from './loops.ts';
import { reachDay } from './reach.ts';
import { D, S, age, bldsOf, can, duesDay, heartsDay, family, heal, homeHere, lastSeason, lesson, like, live, lodging, me, milestones, mySeason, nearBy, offers, pay, residence, roll, roomLv, work, worldSeason, type Act, type R } from './game.ts';
/** Hours a shift of work, a lesson, and the waking day. At DROP you fall asleep wherever you stand. */
export const SHIFT = 5, LESSON = 3, WAKE = 6, DROP = 26;
/** How one shift, or one lesson, compares with the five days of practice the skill sums are written in. */
export const WORKF = 0.8, LESSF = 0.5;
export const hour = () => S.D.hr;
export const clock = (t = S.D.hr) => { const m = Math.floor((t * 60 + 0.5) / 10) * 10, h = Math.floor(m / 60) % 24; return `${h}:${String(m % 60).padStart(2, '0')}`; };
export const dayOf = () => (S.day % DAYS) + 1;
export const NEED = [{ n: 'Rest', i: 'bed', lo: 'You are tired. Go to bed', no: 'Worn out' }, { n: 'Food', i: 'dining', lo: 'You are hungry. Find a meal', no: 'Starving' }, { n: 'Company', i: 'talk', lo: 'You feel alone. Talk to someone', no: 'Lonely' }] as const;
/** How well you work and learn in the state you are in. */
export const vigour = () => { const [r, f, c] = S.D.need, q = (v: number, a: number, b: number) => (v < 10 ? a : v < 28 ? b : 1); return q(r, 0.6, 0.82) * q(f, 0.6, 0.82) * q(c, 0.85, 0.93) * (Math.min(r, f, c) > 55 ? 1.1 : 1); };
export const mood = () => { const v = vigour(), n = S.D.need, i = n.indexOf(Math.min(...n)); return v > 1 ? 'In good heart: work and lessons go 10% better' : v === 1 ? 'Well enough' : `${NEED[i].lo}. You work ${Math.round((1 - v) * 100)}% worse`; };
/** Time passes and the body notices. */
export function drift(h: number, tired = 0, co = 0) { const d = S.D, n = d.need, e = d.calm ? 0.6 : 1; d.hr += h; n[0] = clamp(n[0] - h * 3.6 * e - (tired > 0 ? tired * tless('tire') : tired)); n[1] = clamp(n[1] - h * 4.2 * e); n[2] = clamp(n[2] - h * 1.5 * e + co); if (n[1] <= 0) heal(-0.7 * h); }
export function spend(h: number, tired = 0, co = 0) { drift(h, tired, co); if (S.D.hr >= DROP) night('faint'); }
export type Bed = 'bed' | 'rough' | 'camp' | 'faint';
/** What the morning has to say for itself. Read and cleared by the interface. */
export const woke: { v: { q: Bed; coin: number; turn: { inc: number; out: number } | null } | null } = { v: null };
const homely = () => { const h = homeHere(); return h ? family().filter(p => p.at === h.p).length : 0; };
/** Sleep. The next thing you know it is tomorrow. */
export function night(q: Bed) {
  const d = S.D, late = Math.max(0, d.hr - 24), n = d.need, c0 = d.coin; festNight(S.day); if (S.day % DAYS === DAYS - 1) tally(); S.day++; d.hr = q === 'faint' ? 9 : WAKE; d.did = {}; n[0] = { bed: clamp(100 - late * 10), camp: rule('camp') ? 100 : 80, rough: rule('camp') ? 100 : 62, faint: 48 }[q]; if (n[1] < 5) heal(-4); n[1] = clamp(n[1] - 12); n[2] = clamp(n[2] + (homely() ? 16 : -3)); heal({ bed: 2.2 + (homeHere() ? roomLv('bed') : 0), camp: rule('camp') ? 1.5 : 0, rough: rule('camp') ? 1.5 : -2, faint: -6 }[q]); if (q === 'faint') pay(Math.min(Math.max(0, d.coin), Math.round(Math.max(0, d.coin) * 0.04)));
  const dawn = d.dawn; let turn: { inc: number; out: number } | null = null; if (S.day % DAYS === 0) { worldSeason(); courtSeason(); riseSeason(); mySeason(); turn = lastSeason(); } else if (S.day % DAYS === 3) roll(); if (S.day % DAYS) milestones(); if (S.P[S.me]?.d === undefined) { arcsDay(); ordersDay(); dealsDay(); owed(); moments(); duesDay(); foulDay(); heartsDay(); reachDay(); knackDay(); loopDay(); for (const l of S.L) offers(l.id); } woke.v = { q, coin: Math.round((c0 - dawn) * 10) / 10, turn }; d.dawn = d.coin;
}
/** Whole days away: on campaign, over parchment, at a long wedding. Somebody feeds you. */
export function pass(days: number) { for (let i = 0; i < days && !S.over; i++) { night('camp'); const n = S.D.need; n[1] = Math.max(60, n[1]); n[2] = Math.max(45, n[2]); } }
/** A road longer than the day has a camp in the middle of it. */
export function journey(h: number) { const d = S.D; for (let i = 0; i < 40 && h > 0 && !S.over; i++) { const left = Math.max(0, (rule('night') ? 25.9 : 21) - d.hr), k = Math.min(h, left); if (k > 0) { drift(k, k * 0.6); h -= k; d.need[1] = Math.max(25, d.need[1]); } if (h > 0.01) { night('camp'); d.need[1] = Math.max(45, d.need[1]); } else break; } }
// ── once a day, and not after midnight
/** Close what cannot be done any more today, and remember what has been. */
export function gate(l: Act[], who: string | number = ''): Act[] {
  for (const a of l) { if (a.once) { const k = `${a.id}${who}`, run = a.run; if (S.D.did[k]) { a.no = a.once; a.hot = undefined; } else a.run = () => { S.D.did[k] = 1; return run(); }; } if (a.h && !a.no && S.D.hr + a.h > DROP - 0.5) a.no = 'Too late today. Go to bed'; } return l;
}
// ── meals
const eat = (f: number, c: number, h: number, co: number, t: string): (() => R) => () => { if (c) pay(c); S.D.need[1] = clamp(S.D.need[1] + f); spend(h, 0, co); S.D.need[1] = Math.max(S.D.need[1], 5); S.D.stat.ate = (S.D.stat.ate ?? 0) + 1; return { t, i: 'dining', act: 'sit' }; };
const full = () => (S.D.need[1] > 90 ? 'You could not eat another bite' : undefined), short = (c: number) => (can(c) ? undefined : `Needs ${c} ${c === 1 ? 'crown' : 'crowns'}`);
export function meals(b: Bld | 'hearth' | 'let'): Act[] {
  const o: Act[] = [], hot = S.D.need[1] < 45 ? 1 : undefined, add = (id: string, n: string, sub: string, f: number, c: number, h: number, co: number, t: string) => o.push({ id, n, sub, ic: 'dining', run: eat(f, c, h, co, t), cost: c || undefined, no: full() ?? short(c), grp: 'Eat', h, hot });
  if (b === 'tavern') { add('eat', 'A bowl of stew', 'Fills you half up', 52, 1, 0.5, 6, 'Hot, brown, and gone'); add('eat2', 'A proper dinner', 'Fills you right up, in good company', 95, 4, 1, 22, 'You push the plate away at last'); }
  else if (b === 'market') add('eat', 'A hot pie', 'Eaten standing up', 42, 1, 0.25, 0, 'Better not to ask what was in it'); else if (b === 'farm' && !bldsOf(me().at).includes('tavern')) add('eat', 'A place at the farm table', 'Bread, broth and gossip', 60, 1, 0.5, 14, 'They wave you back for seconds');
  else if (b === 'let') add('eat', 'Cook a pot of something', 'Beans, mostly', 60, 1, 1, 0, 'You have made worse'); else if (b === 'hearth') { const n = homely(); add('eat', n ? 'Eat with the family' : 'Eat at home', roomLv('kitchen') ? 'From your own kitchen' : 'Whatever is in the pot', roomLv('kitchen') ? 95 : 72, 0, 1, n ? 26 : 0, n ? 'Everyone talks at once' : 'Quiet, and warm'); const a = o.at(-1)!, run = a.run; a.run = () => { if (!S.D.did.table) { S.D.did.table = 1; S.D.stat.table = (S.D.stat.table ?? 0) + 1; for (const p of family()) if (p.at === me().at) { like(p, 1.5); if (p.id === me().sp) p.love = clamp(p.love + 1.5); } } return run(); }; }
  return o;
}
// ── beds
/** Where you may sleep in this town, best first. */
export const myBed = (): 'home' | 'let' | 'room' | '' => (homeHere() ? 'home' : lodging() ? (lodging()!.k ? 'let' : 'room') : '');
const NEXT = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'last'];
export const sleep = (q: Bed): R => { night(q); return { i: 'bed' }; };
/** A bed of your own: sleep now, doze, or let time go by. */
export function bedActs(): Act[] {
  const late = S.D.hr >= 19 || S.D.need[0] < 35, last = dayOf() === DAYS; return gate([
    { id: 'sleep', n: 'Sleep until morning', sub: last ? 'A new season begins tomorrow' : `Tomorrow is the ${NEXT[dayOf()]} day of the season`, ic: 'bed', hot: late ? 1 : undefined, run: () => sleep('bed') },
    ...(S.D.hr < 18 ? [{ id: 'nap', n: 'Lie down a while', sub: 'Two hours with your boots off', ic: 'hourglass', h: 2, no: S.D.need[0] > 85 ? 'You are not tired' : undefined, run: (): R => { spend(2); S.D.need[0] = clamp(S.D.need[0] + 26); heal(1.5); return { t: 'You feel better for it', i: 'bed' }; } } as Act] : []),
    ...(S.D.tut === undefined ? [{ id: 'skip', n: 'Let time go by', sub: 'Days or a whole season, until something needs you', ic: 'calendar', run: (): R => ({ go: 'skip' }) } as Act] : []),
  ]);
}
/** For anyone without a bed here. */
export const roughActs = (): Act[] => [{ id: 'hay', n: 'Sleep in the hay', sub: rule('camp') ? 'Free, and you sleep like a stone out here' : 'Free, cold, and bad for you', ic: 'yard', run: () => sleep('rough') }];
// ── letting time go by
export const jobNow = () => { const r = S.D.routine; if (r?.t === 'own') return routineJob(r.id); const B = bldsOf(me().at); return r && B.includes(JOB[r.id]?.b) ? JOB[r.id] : null; };
export const studyNow = () => { if (!S.D.study) return null; const [s, c, cap, h] = S.D.study.split('|'); return can(+c) && (h === '1' ? !!homeHere() : bldsOf(me().at).some(b => LESSONS[b]?.some(l => l[0] === s))) ? { s, c: +c, cap: +cap, home: h === '1' } : null; };
/** What a day's food costs when there is no hearth of your own. */
export const BOARD = 2;
/** One ordinary day, lived without you having to steer it. */
export function autoDay(): R {
  const d = S.D, j = jobNow(), l = studyNow(), f = d.fill ?? 'job'; let r: R; if (f === 'job' && j) r = work(j.id, 0, true, j.own ? j : undefined); else if (f === 'study' && l) r = lesson(l.s as never, l.c, l.cap, l.home, true); else { heal(2.5); r = { t: 'A quiet day', i: 'bed', act: 'sit' }; }
  if (!homeHere()) pay(Math.min(BOARD, Math.max(0, d.coin))); const sp = live(me().sp); if (sp && sp.at === me().at && residence()) { sp.love = clamp(sp.love + 0.8); like(sp, 0.4); } if (chance(0.5)) { const L = nearBy().filter(p => age(p) > 15); if (L.length) like(L[ri(0, L.length - 1)], ri(1, 3)); }
  d.need = [85, 78, clamp(d.need[2] + ((sp ? 70 : 52) - d.need[2]) * 0.4)]; night(myBed() ? 'bed' : 'camp'); return r;
}
