/** What a long arm can do: a rush worth changing your plans for, somebody to do the work you know by heart, and money a king would like to borrow. */
import { deed } from './rise.ts';
import { FAMS, JOB, JOBS, KINGDOMS, type Fam, type Job } from './defs.ts';
import { S, SE, age, allYards, base, bldsOf, bump, can, earn, fame, fmt, full, jobPay, kin, kingOf, learn, like, live, me, mine, nearBy, pay, say, sway, trust, warOf, type Person, type R } from './game.ts';
import { open, served, shifts } from './jobs.ts';
import { rule } from './tech.ts';
import { chance, clamp, hash } from './rng.ts';
import { posts } from './where.ts';
import { recall } from './memory.ts';
// ── a rush
export const RUSH = 1.6;
/** Which trade cannot keep up today. Prefers trades you have tried, so a second one is worth having. */
export function rushNow(): Fam | undefined {
  const d = S.D, at = me().at; if (d.tut !== undefined) return; if (d.rush?.d === S.day && d.rush.p === at) return d.rush.f; const r = hash(S.day + 7, at + 3); let f: Fam | undefined;
  if (r < 0.5) { const B = bldsOf(at), A = (Object.keys(FAMS) as Fam[]).filter(f => JOBS.some(j => j.fam === f && B.includes(j.b) && open(j))), K = A.filter(f => served(f, 1) > 2), L = K.length > 1 ? K : A; f = L[Math.floor(hash(S.day, at + 11) * L.length)]; } d.rush = { d: S.day, p: at, f }; return f;
}
export const rushK = (j: Job) => (!j.own && rushNow() === j.fam ? RUSH : 1);
// ── somebody to do the work you know by heart
export interface Appr { p: number; j: string; l: number; n: number; /** Kept on after the year was up. */ kept?: 1 }
/** Shifts in a job before you can teach it, days until they have learned it, and their share of what you would earn. */
export const KNOWN = 60, YEAR = 28, SHARE = 0.15;
export const apprs = () => S.D.appr ?? [];
export const apprMax = () => 1 + (base(me(), 'command') >= 42 ? 1 : 0) + (rule('teach') ? 1 : 0);
/** Jobs here that you could teach. */
export const teachable = () => JOBS.filter(j => bldsOf(me().at).includes(j.b) && shifts(j.id) >= KNOWN && !apprs().some(a => a.j === j.id && a.l === me().at)).sort((a, b) => jobPay(b) - jobPay(a));
export const pupils = () => { const K = new Set(posts(me().at).values()), W = allYards().map(y => y.a.w); return nearBy().filter(p => age(p) >= 12 && age(p) < 40 && !p.off.length && p.id !== me().sp && !K.has(p.id) && !W.includes(p.id) && !apprs().some(a => a.p === p.id) && p.role !== 'monk' && (mine(p) || kin(p) || (p.rel >= 25 && (p.tru ?? 0) >= 5))).sort((a, b) => +mine(b) - +mine(a) || base(b, 'crafting') - base(a, 'crafting') || b.rel - a.rel); };
export function takeOn(p: Person, j: Job): R { if (apprs().length >= apprMax()) return { t: `You can teach ${apprMax()} at a time`, bad: 1 }; (S.D.appr ??= []).push({ p: p.id, j: j.id, l: me().at, n: 0 }); like(p, 8); trust(p, 5); bump('appr'); say(`${full(p)} learns to be a ${j.n.toLowerCase()} from you.`, FAMS[j.fam].i, { me: 1 }); return { t: `${p.n} starts tomorrow, far too early`, i: 'handshake', go: 'season' }; }
export const apprPay = (a: Appr) => jobPay(JOB[a.j], me(), S.L[a.l]) * SHARE * (a.kept ? 1.3 : 1);
export const endAppr = (p: number) => { S.D.appr = apprs().filter(a => a.p !== p); };
/** Setting somebody up in a place of their own. */
export const freeCost = (a: Appr) => Math.max(40, Math.round((jobPay(JOB[a.j], me(), S.L[a.l]) * 14) / 10) * 10);
export function setFree(a: Appr): R { const p = live(a.p), c = freeCost(a), j = JOB[a.j]; if (!p) return {}; if (!can(c)) return { t: `Needs ${fmt(c)} crowns`, bad: 1 }; pay(c); endAppr(a.p); like(p, 25); trust(p, 30); recall(p, 'kept'); sway(S.D.trained?.includes(j.fam) ? 2 : 3 + 2 * j.lv); fame(2 + j.lv); S.D.rep[a.l] = clamp((S.D.rep[a.l] ?? 0) + 6); const T = (S.D.trained ??= []); if (!T.includes(j.fam)) T.push(j.fam); bump('freed'); say(`${full(p)} opens a place of their own, and your name is on the wall.`, FAMS[j.fam].i, { me: 1, big: 1 }); return { t: `Every door in ${FAMS[j.fam].n.toLowerCase()} knows your name`, i: 'key' }; }
// ── money for a crown
export interface Lent { k: number; a: number; /** Due in this season. */ s: number; king: number; /** Times it ran on. */ n: number }
export const LEAST = 1500;
export const lendNo = () => { const k = me().k, K = kingOf(k); return S.D.lent ? 'One loan at a time' : !K || K.id === S.me ? 'There is nobody to ask you' : S.D.coin < LEAST ? `Kings do not ask for less than ${fmt(LEAST / 4)}. Have ${fmt(LEAST)} first` : undefined; };
/** The chance that a crown does not pay. */
export const danger = (k = me().k, a = 0, n = 0, king = kingOf(k)?.id) => { const K = kingOf(k); return clamp(0.2 + (warOf(k) ? 0.2 : 0) + Math.min(0.15, a / 100000) + (S.tre[k] < a ? 0.1 : 0) + (K?.id === king ? 0 : 0.25) + n * 0.1 - (K ? K.rel / 900 + (K.tru ?? 0) / 1200 : 0), 0.08, 0.85); };
export const dangerW = (v: number) => (v < 0.12 ? 'Safe, for a king' : v < 0.22 ? 'Probably' : v < 0.36 ? 'Risky' : 'You may never see it again');
export const sums = () => [0.1, 0.25, 0.5].map(f => Math.max(100, Math.floor((S.D.coin * f) / 100) * 100));
export function lend(a: number): R { const no = lendNo(), k = me().k, K = kingOf(k)!; if (no || !can(a)) return { t: no ?? 'You do not have it', bad: 1 }; pay(a); S.tre[k] += a; S.D.lent = { k, a, s: SE() + 4, king: K.id, n: 0 }; like(K, 8); trust(K, 5); bump('lent'); say(`${full(me())} lends ${fmt(a)} crowns to the crown of ${KINGDOMS[k].n}.`, 'coin', { me: 1 }); return { t: `${fmt(a)} crowns, and a very large seal`, i: 'scroll', go: 'season' }; }
/** What a year adds to the sum. Set below the danger on purpose: a king is a road to honours, not to coin. */
export const GAIN = 1.15;
/** One king thanks the same house properly only once. */
export const owedBack = (l: Lent) => Math.round(l.a * Math.pow(GAIN, l.n + 1)), honour = (l: Lent) => { const again = S.D.honoured?.includes(kingOf(l.k)?.id ?? -1), q = again ? 0.25 : 1; return { leg: Math.round(Math.min(8, 1.5 + l.a / 2500) * q), inf: Math.round(Math.min(40, 6 + l.a / 400) * q), pre: Math.round(Math.min(40, 4 + l.a / 400) * q) }; };
export function takeCoin(l: Lent): R { const v = owedBack(l); S.D.lent = undefined; S.tre[l.k] = Math.max(0, S.tre[l.k] - v); earn(v); return { t: `+${fmt(v)} crowns, counted twice`, i: 'coin' }; }
export function takeHonour(l: Lent): R { const h = honour(l), K = kingOf(l.k); S.D.lent = undefined; deed(h.leg); sway(h.inf); fame(h.pre); if (K) { (S.D.honoured ??= []).push(K.id); like(K, 15); trust(K, 10); } bump('honours'); say(`The crown of ${KINGDOMS[l.k].n} owes House ${S.H[me().h].n} nothing but thanks, and says so aloud.`, 'crown', { me: 1, big: 1 }); return { t: `Legitimacy +${h.leg}, influence +${h.inf}`, i: 'crown' }; }
export const runOn = (l: Lent): R => { l.n++; l.s = SE() + 4; return { t: `${fmt(owedBack(l))} crowns, a year from now`, i: 'hourglass' }; };
// ── every night
export function reachDay() {
  const d = S.D; for (const a of [...apprs()]) { const p = live(a.p), j = JOB[a.j]; if (!p || p.at !== a.l || !j || p.off.length) { endAppr(a.p); if (p) say(`${p.n} no longer works for you.`, 'cross', { me: 1 }); continue; } a.n++; earn(Math.round(apprPay(a) * 10) / 10); learn(p, j.s, j.diff, 0.12); if (d.season?.k === 'work' && d.season.a === j.fam) d.season.plus += 0.5; if (a.n === YEAR && !a.kept) S.ev.push({ id: 'freed', a: { p: p.id } }); }
  const l = d.lent; if (l && SE() >= l.s && !S.ev.some(e => e.id === 'crownpays' || e.id === 'crownfails')) { S.ev.push({ id: chance(danger(l.k, l.a, l.n, l.king)) ? 'crownfails' : 'crownpays' }); l.s = SE() + 1; }
}
