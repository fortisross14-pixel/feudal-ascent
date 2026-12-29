/**
 * The loop that ties the rest together (see docs/LOOPS.md). A season is one undertaking: choose it, stake your name on it or not, do it, settle it.
 * What it asks is read from counters the game keeps anyway, so nothing has to report here.
 */
import { BN, FAMS, GOODS, JOBS, KINGDOMS, LESSONS, RANKS, SI, SK, SKILLS, rankOf, type Bld, type Fam, type Job, type Skill } from './defs.ts';
import type { Where } from './arcs.ts';
import { duties } from './court.ts';
import { recipesAt } from './craft.ts';
import { mineE, offers as favours } from './errands.ts';
import { newDuel } from './fights.ts';
import { recall } from './memory.ts';
import { rule } from './tech.ts';
import { asks, open, served } from './jobs.ts';
import { lotAim, workAim } from './plans.ts';
import { hash, chance, clamp, pick, rf } from './rng.ts';
import { D, S, SE, age, allYards, base, bestSkill, bldsOf, brawler, bump, can, dayOf, earn, fame, family, fmt, full, heal, here, homeHere, jobPay, keeperOf, kin, kingOf, learn, like, live, lotPrice, me, mine, nearBy, odds, owned, pay, people, residence, say, skill, spend, sway, trust, type Act, type Person, type Place, type R } from './game.ts';

export type Kind = 'work' | 'learn' | 'folk' | 'trade' | 'fight' | 'build' | 'home' | 'rule' | 'make';
/** One way to spend a season. a: which trade or skill. t: how bold, 1 to 5. */
export interface Offer { k: Kind; a?: string; t: number; need: number; purse: number; inf: number; pre: number; p: number; /** Who is counting on you. */ who?: number }
export interface Season extends Offer { /** The season it belongs to. */ s: number; base: number; plus: number; /** Prestige staked. */ bet: number; /** A purse carried in from the last one. */ ride: number; riv?: { p: number; v: number; sp: number }; did?: string[]; /** Somebody else got there first. */ late?: 1 }
export interface Due { k: Kind; a?: string; t: number; s: number; win: boolean; coin: number; f: number; late?: 1; inf: number; pre: number }
const st = (k: string) => S.D.stat[k] ?? 0, low = (s: string) => s.replace(/^./, c => c.toLowerCase()), has = (b: Bld) => bldsOf(me().at).includes(b);
const teaches = (s: string) => bldsOf(me().at).find(b => LESSONS[b]?.some(l => l[0] === s && base(me(), l[0]) < l[2] - 4)), kitchen = () => !!homeHere() && family().some(p => p.at === me().at), bench = () => allYards().find(y => y.l.p === me().at && y.a.w < 0 && recipesAt(y.a.k).length);
interface KindDef { n: (a?: string) => string; d: string; i: (a?: string) => string; /** What one step of it is called. */ u: [string, string]; count: (a?: string) => number; need: (t: number) => number; ok: (a?: string) => boolean; /** Shares: coin (in weeks of wages), influence, prestige. */ g: [number, number, number]; how: string; aim: (a?: string) => Where | undefined }
export const KD: Record<Kind, KindDef> = {
  work: { n: a => `A season of ${low(FAMS[a as Fam].n)}`, d: 'Get known for one trade', i: a => FAMS[a as Fam].i, u: ['shift', 'shifts'], count: a => served(a as Fam, 1) + st('fx_' + a), need: t => 6 + t, ok: a => JOBS.some(j => j.fam === a && open(j) && has(j.b)), g: [0.24, 1, 1], how: 'Every shift in the trade counts. Press on well, and it counts for more', aim: a => workAim(a as Fam) },
  learn: { n: a => `Study ${low(SK[a as Skill].n)}`, d: 'Seven days with a teacher', i: a => a!, u: ['lesson', 'lessons'], count: a => st('les_' + a), need: t => Math.min(7, 3 + t), ok: a => !!teaches(a!), g: [0.14, 2, 4], how: 'Take lessons from anyone who teaches it', aim: a => { const b = teaches(a!); return b ? { b, spot: 'learn' } : { out: 1 }; } },
  folk: { n: () => 'Be the one they ask', d: 'Talk to people, and do what they need', i: () => 'handshake', u: ['point', 'points'], count: () => st('errand') * 4 + st('talk'), need: t => 10 + t * 2, ok: () => nearBy().filter(p => age(p) > 16).length > 5, g: [0.16, 6, 1], how: 'A talk is one point. A favour is four', aim: () => { const e = favours()[0]; if (e) return { p: e.by }; const p = nearBy().filter(p => age(p) > 16 && !S.D.did['talk' + p.id]).sort((a, b) => b.rel - a.rel)[0]; return p ? { p: p.id } : undefined; } },
  trade: { n: () => 'Turn a profit', d: 'Buy, carry and sell', i: () => 'commerce', u: ['crown', 'crowns'], count: () => Math.round(st('trade') + st('sold')), need: t => Math.max(20, Math.round((wage() * (2 + t)) / 5) * 5), ok: () => base(me(), 'commerce') > 14 || S.D.goods.some(g => g > 4) || Object.keys(S.D.made ?? {}).length > 0, g: [0.24, 1, 1], how: 'Goods you made or carried, sold for more than you paid', aim: () => (has('market') ? { b: 'market', spot: 'buy' } : { out: 1 }) },
  fight: { n: () => 'Keep the peace', d: 'Outlaws, brawls and bouts', i: () => 'sword', u: ['fight', 'fights'], count: () => st('outlaws') + st('fists') + st('duels') + st('spars'), need: t => 2 + Math.ceil(t / 2), ok: () => base(me(), 'sword') > 9 && me().hp > 50, g: [0.3, 1, 5], how: 'Hunt an outlaw, box at the tavern, or spar with somebody', aim: () => (has('barracks') ? { b: 'barracks', spot: 'host' } : has('tavern') ? { b: 'tavern', spot: 'host' } : { out: 1 }) },
  build: { n: () => 'Raise something that stays', d: 'A yard, a room, something better than before', i: () => 'build', u: ['thing', 'things'], count: () => st('yard') + st('house') + st('rooms') + st('grown') + st('hands'), need: t => 1 + Math.floor(t / 2), ok: () => owned().length > 0 && S.D.coin > 150, g: [0.3, 2, 5], how: 'Build or improve a yard or a room, or hire somebody', aim: () => lotAimMine() },
  home: { n: () => 'A season for the family', d: 'Eat together. Be there', i: () => 'family', u: ['meal', 'meals'], count: () => st('table'), need: t => Math.min(6, 3 + t), ok: () => kitchen(), g: [0.06, 3, 1], how: 'Eat at home with them, once a day', aim: () => ({ b: 'home' }) },
  rule: { n: () => 'See to your people', d: 'Settle what is waiting on your desk', i: () => 'scroll', u: ['matter', 'matters'], count: () => st('ruled'), need: t => Math.max(1, Math.min(1 + Math.ceil(t / 2), duties().length)), ok: () => duties().length > 0, g: [0.3, 6, 4], how: 'Open Realm, and judge what is brought to you', aim: () => undefined },
  make: { n: () => 'Fill the shelves', d: 'Goods of your own making', i: () => 'c_hammer', u: ['batch', 'batches'], count: () => st('made'), need: t => 3 + t, ok: () => !!bench(), g: [0.2, 1, 3], how: 'At your own yard, tap Make something instead', aim: () => { const y = bench(); return y ? { b: `lot:${y.l.n}` } : undefined; } },
};
const lotAimMine = (): Where | undefined => { const l = owned().find(l => l.p === me().at); return l ? { b: 'lot:' + l.n } : lotAim(); };
// ── what is on offer
/** What a shift is worth to you here: your best open job. */
export const wage = () => Math.max(5, ...JOBS.filter(j => has(j.b) && open(j)).map(j => jobPay(j)));
/** Seasons well spent in each kind open the next tier: one, then two more, three more, four more. */
export const RISE = [0, 1, 3, 6, 10];
export const winsIn = (k: Kind) => S.D.way?.[k] ?? 0;
export const tierOf = (k: Kind) => RISE.filter(v => winsIn(k) >= v).length;
/** Seasons still to win before the terms change. 0 at the top. */
export const toNext = (k: Kind) => (tierOf(k) > 4 ? 0 : RISE[tierOf(k)] - winsIn(k));
const key = (o: { k: string; a?: string }) => o.k + (o.a ? ':' + o.a : '');
const r5 = (n: number) => (n < 20 ? Math.round(n) : Math.round(n / 5) * 5);
export function offer(k: Kind, a?: string, extra = 0): Offer {
  const K = KD[k], t = clamp(tierOf(k) + extra, 1, 5), full_ = K.need(t), left = clamp((8 - dayOf()) / 7, 0.3, 1), need = Math.max(1, k === 'rule' ? full_ : Math.ceil(full_ * left)), f = k === 'rule' ? 1 : left, up = 1 + 0.15 * (t - 1), o: Offer = { k, a, t, need, purse: r5(wage() * 14 * K.g[0] * up * f), inf: Math.round(K.g[1] * up), pre: Math.round(K.g[2] * up), p: me().at };
  if (t > 2) { const w = k === 'work' ? keeperOf(JOBS.find(j => j.fam === a && has(j.b))?.b ?? 'market') : k === 'home' ? undefined : nearBy().filter(p => age(p) > 17 && !kin(p) && p.id !== S.D.rival).sort((x, y) => hash(y.id, SE()) - hash(x.id, SE()))[0]; if (w && !kin(w)) o.who = w.id; } return o;
}
/** Everything that could be done from here, best known first. */
export function able(): { k: Kind; a?: string }[] {
  const f = (Object.keys(FAMS) as Fam[]).filter(f => KD.work.ok(f)).sort((a, b) => served(b, 1) + base(me(), FAMS[b].s) * 0.3 - served(a, 1) - base(me(), FAMS[a].s) * 0.3), l = SKILLS.map(s => s as Skill).filter(s => KD.learn.ok(s)).sort((a, b) => base(me(), b) - base(me(), a)).slice(0, 3);
  return [...f.slice(0, 3).map(a => ({ k: 'work' as Kind, a })), ...l.map(a => ({ k: 'learn' as Kind, a })), ...(['folk', 'trade', 'fight', 'build', 'home', 'rule', 'make'] as Kind[]).filter(k => KD[k].ok()).map(k => ({ k }))];
}
/** Three ways to spend this season. Written down, so that looking again changes nothing. */
export function season3(): Offer[] {
  const d = S.D, q = d.three; if (q && q.s === SE() && q.p === me().at) return q.l; const A = able().filter(o => key(o) !== d.lastU), w = A.filter(o => o.k === 'work'), o: { k: Kind; a?: string }[] = [], add = (l: typeof A) => { const x = l.filter(x => !o.some(y => y.k === x.k && y.k !== 'work') && !o.some(y => key(y) === key(x))); if (x.length) o.push(pick(x)); };
  if (w.length) o.push(w[0]); add(A.filter(x => ['learn', 'make', 'trade', 'build'].includes(x.k))); add(A.filter(x => ['folk', 'fight', 'home', 'rule'].includes(x.k))); while (o.length < 3 && A.some(x => !o.some(y => key(y) === key(x)))) { const x = A.filter(x => !o.some(y => key(y) === key(x))); o.push(x[0]); }
  const l = o.slice(0, 3).map(x => offer(x.k, x.a, d.carry ? 1 : 0)); d.three = { s: SE(), p: me().at, l }; return l;
}
/** Prestige to choose for yourself what the season is about. */
export const TERMS = 10;
export const others = (): Offer[] => { const l = season3(); return able().filter(x => !l.some(o => key(o) === key(x))).map(x => offer(x.k, x.a, S.D.carry ? 1 : 0)); };
/** What a stake costs, and what it doubles. */
export const stakeOf = (o: Offer) => 3 + 4 * o.t;
export const TERM = ['', 'No strings', 'A rival wants it too', 'Somebody is counting on you', 'The town is watching', 'House against house'];
export const season = (): Season | undefined => S.D.season;
export const progress = (s = S.D.season) => (s ? Math.max(0, KD[s.k].count(s.a) - s.base + s.plus) : 0);
export const daysLeft = () => (S.D.season && S.D.season.s !== SE() ? 1 : 8 - dayOf());
const quick = () => S.D.heat ?? 0;
/** Say yes to one of them. */
export function begin_u(o: Offer, bet: boolean, own = false): R {
  const d = S.D; if (d.season) return { t: 'One undertaking a season', bad: 1 }; if (d.due) settle('keep'); if (own) { if (d.pre < TERMS + (bet ? stakeOf(o) : 0)) return { t: `Needs ${TERMS} prestige`, bad: 1 }; d.pre -= TERMS; } const b = bet && d.pre >= stakeOf(o) ? stakeOf(o) : 0; d.pre -= b;
  const s: Season = { ...o, s: SE(), base: KD[o.k].count(o.a), plus: 0, bet: b, ride: d.carry ?? 0 }; d.carry = undefined; if (o.t > 1) { const r = rivalNow(); if (r) s.riv = { p: r.id, v: 0, sp: o.need / Math.max(4.4, (8.6 - 0.5 * o.t - 0.12 * quick() + (d.calm ? 1.5 : 0)) * clamp(daysLeft() / 7, 0.3, 1)) }; } d.season = s; d.lastU = key(o); d.track = 's'; bump('begun');
  const r = s.riv && live(s.riv.p); say(`You set your mind on it: ${low(KD[o.k].n(o.a))}.${r ? ` So does ${r.n}.` : ''}`, KD[o.k].i(o.a), { me: 1 }); return { t: r ? `${r.n} is after the same thing` : 'The season is yours', i: r ? 'eye' : 'flag', go: 'season' };
}
// ── somebody else after the same thing
/** The person who always seems to want what you want. */
export function rivalNow(): Person | undefined {
  const r = live(S.D.rival ?? -1), fine = (p: Person) => p.id !== S.me && !kin(p) && age(p) > 19 && age(p) < 66 && p.k === me().k && p.love < 15 && p.rel < 40 && p.role !== 'monk'; if (r && fine(r)) return r;
  const l = nearBy().filter(fine).sort((a, b) => a.rel - b.rel + (hash(a.id, S.D.gen) - hash(b.id, S.D.gen)) * 30 - (a.st - b.st) * 6); S.D.rival = l[0]?.id; if (l[0]) { l[0].met = 1; say(`${full(l[0])} has begun to notice you, and does not like it.`, 'eye', { me: 1 }); } return l[0];
}
const once = (s: Season, k: string) => (s.did?.includes(k) ? 'Done already this season' : undefined), back = (s: Season, n: number) => { if (s.riv) s.riv.v = Math.max(0, s.riv.v - s.riv.sp * n); };
/** Five ways to deal with a rival: influence, coin, cunning, fists, or half the purse. Each once a season. */
export function rivalActs(): Act[] {
  const s = S.D.season, r = s?.riv && live(s.riv.p); if (!s?.riv || !r || s.late) return []; const d = S.D, m = me(), near = r.at === m.at, ci = 4 + 3 * s.t, cc = Math.max(8, r5(s.purse * 0.35)), w = clamp(0.4 + (skill(m, 'intrigue') - base(r, 'intrigue')) / 90, 0.1, 0.92), did = (k: string) => (s.did ??= []).push(k), keep = rule('share') ? 0.8 : 0.6;
  const L = (n: number) => (n === 1 ? 'a day' : `${n} days`);
  return [
    { id: 'rword', n: 'A word in the right ear', sub: `Sets them back ${L(2)}. Uses ${ci} influence`, ic: 'influence', no: once(s, 'word') ?? (d.inf < ci ? `Needs ${ci} influence` : undefined), run: (): R => { did('word'); d.inf -= ci; back(s, 2); return { t: `Doors close for ${r.n}`, i: 'influence' }; } },
    { id: 'rbid', n: 'Outbid them', sub: `Sets them back ${L(2)}`, ic: 'coin', cost: cc, no: once(s, 'bid') ?? (can(cc) ? undefined : `Needs ${cc} crowns`), run: (): R => { did('bid'); pay(cc); back(s, 2); return { t: `${r.n} finds everything already sold`, i: 'coin' }; } },
    { id: 'rtrick', n: 'Get in their way', sub: `Three days, if it works: ${Math.round(w * 100)} in 100`, ic: 'intrigue', no: (rule('twice') && !s.did?.includes('trick2') ? undefined : once(s, 'trick')) ?? (near ? undefined : `${r.n} is in ${S.L[r.at].n}`), h: 1, run: (): R => { did(s.did?.includes('trick') ? 'trick2' : 'trick'); spend(1); learn(m, 'intrigue', base(r, 'intrigue'), 3); if (chance(w)) { back(s, 3); return { t: 'Their cart is found in the pond. A mystery', i: 'intrigue' }; } like(r, -10); trust(r, -12); d.rep[m.at] = clamp((d.rep[m.at] ?? 0) - 3); return { t: 'You were seen. People talk', bad: 1, i: 'eye' }; } },
    { id: 'rface', n: 'Settle it with fists', sub: `${odds(brawler(m), brawler(r))}. Win, and they lose three days`, ic: 'fist', no: once(s, 'face') ?? (!near && !rule('call') ? `${r.n} is in ${S.L[r.at].n}` : m.hp < 25 ? 'You are in no state for it' : undefined), run: (): R => { did('face'); if (!near) r.at = m.at; return { scene: { t: 'duel', d: newDuel(brawler(m), brawler(r)), foe: r, title: `You and ${r.n}, at last`, mode: 'street', fists: 1, done: ok => { bump('fists'); learn(me(), 'sword', 22, 3); spend(0.5, 8); like(r, -6); if (ok) { heal(-3); fame(2); if (S.D.season === s) back(s, 3); return { t: `${r.n} stays in bed for three days`, i: 'victory' }; } heal(-12); return { t: `${r.n} walks away whistling`, bad: 1, i: 'wound' }; } } }; } },
    { id: 'rshare', n: 'Offer to do it together', sub: `You keep ${fmt(r5(s.purse * keep))} of ${fmt(s.purse)}. They stop being in your way`, ic: 'handshake', no: once(s, 'share') ?? (!near ? `${r.n} is in ${S.L[r.at].n}` : r.rel < -35 && !rule('share') ? `${r.n} would rather eat the purse` : undefined), run: (): R => { did('share'); s.purse = r5(s.purse * keep); s.riv = undefined; like(r, 16); trust(r, 10); d.heat = Math.max(0, quick() - 1); recall(r, 'kept'); return { t: `${r.n} did not expect that`, i: 'handshake' }; } },
  ];
}
// ── the end of it
/** Three words for how it stands, for the night page. */
export const race = (): string => { const s = S.D.season, r = s?.riv && live(s.riv.p); if (!s) return ''; const p = Math.floor(progress(s)); if (!s.riv || !r) return `${Math.min(p, s.need)} of ${s.need}`; return s.late ? `${r.n} got there first` : progress(s) / s.need >= s.riv.v / s.need ? `You are ahead of ${r.n}` : `${r.n} is ahead of you`; };
function finish(win: boolean) {
  const d = S.D, s = d.season!, r = s.riv && live(s.riv.p), w = live(s.who ?? -1), f = clamp(progress(s) / s.need, 0, 1); if (d.due) settle('keep'); d.season = undefined; if (d.track === 's') d.track = undefined;
  const coin = win ? s.purse * (s.late ? 0.5 : 1) * (s.bet ? 2 : 1) + s.ride * 1.6 : (f > 0.3 ? s.purse * 0.4 * f : 0) + (rule('ride') ? s.ride * 0.5 : 0), inf = win ? s.inf : 0, pre = win ? s.pre + (s.bet ? Math.round(s.bet * 1.4) : 0) : f >= 0.5 && rule('mercy') ? s.bet : 0;
  d.due = { k: s.k, a: s.a, t: s.t, s: s.s, win, coin: Math.round(coin), f, late: s.late, inf, pre }; if (win) { (d.way ??= {})[s.k] = Math.min(12, winsIn(s.k) + 1); bump('seasons'); fame(pre); sway(inf); d.heat = clamp(quick() + (s.riv ? 1 : 0), 0, 6); } else { bump('missed'); d.heat = Math.max(0, quick() - 1); if (pre) d.pre += pre; }
  if (w) { if (win) { trust(w, 14); like(w, 8); recall(w, 'kept'); } else { trust(w, -12); like(w, -5); recall(w, 'broke'); } } if (s.t > 3) d.rep[s.p] = clamp((d.rep[s.p] ?? 0) + (win ? 8 : -7)); if (s.t > 4 && r) { const H = S.H[r.h], n = 12; if (win) { H.pre = Math.max(0, H.pre - n); fame(n); } else { H.pre += n; fame(-n); } }
  if (s.k === 'home' && win) for (const p of family()) { like(p, 8); if (p.id === me().sp) p.love = clamp(p.love + 10); if (age(p) < 16) for (const k of SKILLS) p.sk[SI[k]] = clamp(p.sk[SI[k]] + 0.4 * p.tal[SI[k]]); } if (r && win) { like(r, -4); r.met = 1; }
  say(win ? `Done: ${low(KD[s.k].n(s.a))}.${r && !s.late ? ` ${r.n} comes second.` : ''}` : `It came to nothing: ${low(KD[s.k].n(s.a))}.`, KD[s.k].i(s.a), { me: 1 });
}
/** Has it just been done? Called after everything you do. */
export function doneNow(): boolean { const s = S.D.season; if (!s || progress(s) < s.need) return false; finish(true); return true; }
export type How = 'keep' | 'share' | 'carry';
/** Two in a row may ride, no more. */
export const rideNo = () => { const q = S.D.due; return !q?.win || q.coin < 5 ? 'Nothing to carry' : (S.D.rode ?? 0) >= maxRide() ? `${maxRide() > 2 ? 'Three times' : 'Twice'} in a row is luck enough` : ''; };
const maxRide = () => (rule('ride') ? 3 : 2);
export const shareInf = (c: number) => Math.round(Math.min(14, 3 + c / 45));
/** Keep it, share it, or let it ride on the next one. */
export function settle(h: How): R {
  const d = S.D, q = d.due; if (!q) return { t: 'Nothing to settle', bad: 1 }; d.due = undefined; if (h === 'carry' && !rideNoFor(q)) { d.carry = q.coin; d.rode = (d.rode ?? 0) + 1; d.three = undefined; return { t: `${fmt(q.coin)} crowns ride on the next one`, i: 'dice', go: 'season' }; } d.rode = 0;
  if (h === 'share' && q.coin > 3) { const c = Math.round(q.coin / 2), n = shareInf(q.coin); earn(c); sway(n); d.rep[me().at] = clamp((d.rep[me().at] ?? 0) + 4); const L = nearBy().filter(p => age(p) > 16 && !kin(p)); for (const p of L.sort((a, b) => hash(a.id, S.day) - hash(b.id, S.day)).slice(0, 8)) like(p, 3); bump('shared'); return { t: `+${fmt(c)} crowns, influence +${n}, and a loud evening`, i: 'handshake', go: 'season' }; } earn(q.coin); return { t: q.coin ? `+${fmt(q.coin)} crowns` : 'Better luck next season', i: q.coin ? 'coin' : 'calendar', go: 'season' };
}
const rideNoFor = (q: Due) => !q.win || q.coin < 5 || (S.D.rode ?? 0) >= maxRide();
/** Once a night: the rival works too, and an ended season is an ended season. */
export function loopDay() {
  const d = S.D, s = d.season; if (d.pressed && d.pressed.d < S.day) d.pressed = undefined; if (!s) return; if (s.riv && !s.late) { const r = live(s.riv.p); if (!r) s.riv = undefined; else { s.riv.v += s.riv.sp * rf(0.7, 1.3); if (s.riv.v >= s.need && progress(s) < s.need) { s.late = 1; S.ev.push({ id: 'beaten', a: { p: r.id } }); } } } if (progress(s) >= s.need) finish(true); else if (s.s !== SE() && !(rule('grace') && s.s === SE() - 1 && dayOf() === 1)) finish(false);
}
/** A new head of the family: what the old one had in hand is over, and half of what they were known for stays. */
export function inherit(old: Person) {
  const d = S.D; if (d.due) settle('keep'); if (d.carry) { earn(d.carry); d.carry = undefined; } d.season = d.three = undefined; d.lastU = undefined; d.rode = 0; d.heat = Math.min(2, quick()); d.intro = undefined; d.move = undefined; if (d.way) { const b = (Object.keys(d.way) as Kind[]).sort((x, y) => d.way![y]! - d.way![x]!)[0]; for (const k of Object.keys(d.way) as Kind[]) if (k !== b) d.way[k] = Math.floor(d.way[k]! / 2); }
  const s = bestSkill(old); if (base(old, s) >= MOVEAT && !d.taught?.includes(s)) d.taught = [...(d.taught ?? []), s].slice(-4);
}
// ── things only you can do: one move a season
export const MOVEAT = 42;
interface MoveDef { n: string; d: string; no?: () => string | undefined; h?: number; cost?: () => number; run: () => R }
const eldest = () => family().filter(p => p.at === me().at && age(p) > 5).sort((a, b) => age(a) - age(b))[0] ?? nearBy().filter(p => p.rel > 30 && age(p) > 12 && !p.off.length).sort((a, b) => b.rel - a.rel)[0], foe = () => nearBy().filter(p => p.rel < -5 && age(p) > 16).sort((a, b) => a.rel - b.rel)[0];
const most = () => { const g = S.D.goods; let b = 0; for (let i = 1; i < g.length; i++) if (g[i] > g[b]) b = i; return b; };
const inHand = () => (S.D.season ? undefined : 'You have nothing in hand this season');
export const MOVES: Record<Skill, MoveDef> = {
  sword: { n: 'Clear the roads', d: 'Nobody attacks you on the road for ten days', h: 5, run: () => { S.D.safe = S.day + 10; S.D.rep[me().at] = clamp((S.D.rep[me().at] ?? 0) + 3); return { t: 'You ride out at dawn, and the woods go quiet', i: 'sword' }; } },
  riding: { n: 'Ride through the night', d: 'Your next journey by road takes one hour, however far', no: () => (S.D.eq.horse ? undefined : 'You need a horse'), run: () => { S.D.fleet = 1; return { t: 'Fresh horses are waiting at every bridge', i: 'riding' }; } },
  command: { n: 'Call everybody out', d: 'The town works a day for you: a quarter of your undertaking, done', no: inHand, h: 3, run: () => { const s = S.D.season!; s.plus += Math.max(1, Math.round(s.need / 4)); return { t: 'Forty people, one morning', i: 'command' }; } },
  crafting: { n: 'Your best work', d: 'Your next shift comes out as a masterpiece', run: () => { S.D.great = 1; return { t: 'You sharpen everything twice', i: 'crafting' }; } },
  farming: { n: 'Open the barn', d: 'Feed the street. Everybody here likes you better', cost: () => 10 + Math.round(here().w / 5), run: () => { pay(10 + Math.round(here().w / 5)); for (const p of nearBy()) like(p, 5); S.D.rep[me().at] = clamp((S.D.rep[me().at] ?? 0) + 5); return { t: 'There is soup as far as the well', i: 'farming' }; } },
  commerce: { n: 'Corner the market', d: 'What you carry most of sells for half as much again here', no: () => (S.D.goods[most()] > 0 ? undefined : 'You carry no goods'), run: () => { const i = most(), pr = here().pr; pr[i] = clamp(pr[i] * 1.5, 0.5, 2.6); return { t: `Suddenly everybody needs ${GOODS[i]}`, i: 'commerce' }; } },
  diplomacy: { n: 'Bury it', d: 'Your worst enemy here lets it go', h: 2, no: () => (foe() ? undefined : 'You have no enemies here'), run: () => { const p = foe()!; p.rel = 5; trust(p, 10); S.D.bad = S.D.bad?.filter(b => b.p !== p.id); return { t: `${p.n} looks at your hand, and then takes it`, i: 'handshake' }; } },
  admin: { n: 'Read the small print', d: 'Your undertaking asks for a quarter less', no: inHand, run: () => { const s = S.D.season!; s.need = Math.max(1, Math.floor(s.need * 0.75)); return { t: 'Clause nine. Nobody ever reads clause nine', i: 'admin' }; } },
  intrigue: { n: 'Open their letters', d: 'Your rival loses three days, and never learns why', no: () => (S.D.season?.riv && !S.D.season.late ? undefined : 'Nobody is racing you'), run: () => { back(S.D.season!, 3); return { t: 'You put the seal back very neatly', i: 'intrigue' }; } },
  scholarship: { n: 'Teach what you know', d: 'Family or a friend here learns a great deal of your best skill', h: 3, no: () => (eldest() ? undefined : 'Nobody here to teach'), run: () => { const p = eldest()!, s = bestSkill(me()); p.sk[SI[s]] = clamp(p.sk[SI[s]] + Math.max(2, (base(me(), s) - p.sk[SI[s]]) * 0.18)); like(p, 8); trust(p, 6); return { t: `${p.n} is ${RANKS[rankOf(p.sk[SI[s]])].toLowerCase()} in ${low(SK[s].n)} now`, i: 'scholarship' }; } },
  medicine: { n: 'Go round the sick', d: 'You and everybody here mend. People remember it', h: 4, run: () => { heal(14); for (const p of nearBy()) { if (p.hp < 70) { p.hp = Math.min(100, p.hp + 18); like(p, 7); trust(p, 5); } } S.D.rep[me().at] = clamp((S.D.rep[me().at] ?? 0) + 4); return { t: 'Nineteen doors, and soup at most of them', i: 'medicine' }; } },
  faith: { n: 'Hold a vigil', d: 'Old anger cools: at home, and in the whole town', h: 3, run: () => { S.D.cold = undefined; for (const p of nearBy()) if (p.rel < 0) p.rel = Math.round(p.rel * 0.5); const w = live(me().sp); if (w) { w.love = clamp(w.love + 8); w.rel = Math.max(w.rel, 10); } return { t: 'A hundred candles, and nobody shouting', i: 'faith' }; } },
};
/** Moves you know: by your own skill, or handed down in the family. */
export const moves = (): Skill[] => SKILLS.map(s => s as Skill).filter(s => base(me(), s) >= MOVEAT || !!S.D.taught?.includes(s));
export const moveMax = () => (SKILLS.some(s => base(me(), s) >= 76) ? 2 : 1);
export const movesLeft = () => moveMax() - (S.D.move?.s === SE() ? S.D.move.n : 0);
export const moveActs = (): Act[] => moves().map(s => { const M = MOVES[s], c = M.cost?.(); return { id: 'move:' + s, n: M.n, sub: M.d, ic: s, h: M.h, cost: c, no: movesLeft() < 1 ? 'Again next season' : M.no?.() ?? (c && !can(c) ? `Needs ${c} crowns` : undefined) ?? (M.h && S.D.hr + M.h > 25 ? 'Too late today' : undefined), run: (): R => { S.D.move = { s: SE(), n: (S.D.move?.s === SE() ? S.D.move.n : 0) + 1 }; bump('moves'); const r = M.run(); if (M.h) spend(M.h, 6, 4); return r; } }; });
// ── gifts to a town
export type Gift = 'school' | 'guest' | 'watch' | 'road' | 'hall' | 'well';
export const GIFTS: Record<Gift, { n: string; d: string; i: string; ok?: (p: Place) => boolean }> = {
  school: { n: 'A school', d: 'Lessons here cost half, and teachers can take you further', i: 'library' },
  guest: { n: 'A guest house', d: 'You always have a free bed here, wherever you live', i: 'bed' },
  watch: { n: 'A night watch', d: 'No thieves here, and the roads out of town are far safer', i: 'guard' },
  road: { n: 'A paved road', d: 'Leaving here by road takes a third less time', i: 'travel' },
  hall: { n: 'A covered market', d: 'Furniture and business tools are sold here, as in a city', i: 'market', ok: p => p.t !== 'city' && bldsOf(p.id).includes('market') },
  well: { n: 'A clean well', d: 'No fever comes here, and whoever lives here stays healthier', i: 'well' },
};
export const spread = (g: Gift, k = here().k) => !!S.D?.works?.[k]?.includes(g);
export const gave = (g: Gift, p = me().at) => !!S.D && (!!S.D.found?.[p]?.includes(g) || (!!S.L[p] && spread(g, S.L[p].k)));
export const gifts = (p = me().at): Gift[] => (Object.keys(GIFTS) as Gift[]).filter(g => gave(g, p));
export const giftsAll = () => Object.values(S.D.found ?? {}).reduce((a, l) => a + l.length, 0);
export const giftCost = () => { const n = giftsAll(); return { c: Math.round((lotPrice(0) * (0.8 + 0.2 * Math.min(12, n))) / 10) * 10, i: Math.min(90, 12 + 6 * n) }; };
export const giftNo = (g: Gift): string | undefined => { const c = giftCost(), r = S.D.rep[me().at] ?? 0; return S.D.gaveS === SE() ? 'One gift a season' : r < 25 ? `Needs a better name here: ${Math.round(r)} of 25` : S.D.inf < c.i ? `Needs ${c.i} influence, you have ${Math.round(S.D.inf)}` : can(c.c) ? undefined : `Needs ${fmt(c.c)} crowns`; void g; };
export function give(g: Gift): R { const no = giftNo(g), c = giftCost(), p = me().at; if (no || gave(g)) return { t: no ?? 'It stands already', bad: 1 }; pay(c.c); S.D.inf -= c.i; ((S.D.found ??= {})[p] ??= []).push(g); S.D.gaveS = SE(); S.D.leg = Math.min(20, S.D.leg + 1); S.D.rep[p] = clamp((S.D.rep[p] ?? 0) + 14); fame(6); S.D.heat = clamp(quick() + 1, 0, 6); for (const x of nearBy()) like(x, 4); bump('founded'); say(`${here().n} gets ${low(GIFTS[g].n)}, paid for by ${full(me())}.`, GIFTS[g].i, { me: 1, big: 1 }); return { t: `${GIFTS[g].n} for ${here().n}`, i: GIFTS[g].i, go: 'season' }; }
/** The same gift, in every town of the kingdom. The one thing a great fortune is for. */
export const worksAll = () => Object.values(S.D.works ?? {}).reduce((a, l) => a + l.length, 0);
export const workCost = () => { const n = worksAll(); return { c: 10000 + 5000 * n, i: Math.min(150, 50 + 10 * n) }; };
export const workNo = (g: Gift): string | undefined => { const c = workCost(); return S.D.gaveS === SE() ? 'One gift a season' : S.D.inf < c.i ? `Needs ${c.i} influence, you have ${Math.round(S.D.inf)}` : can(c.c) ? undefined : `Needs ${fmt(c.c)} crowns`; void g; };
export function carryOut(g: Gift): R { const no = workNo(g), c = workCost(), k = here().k; if (no || spread(g) || !gave(g)) return { t: no ?? 'It cannot be done here', bad: 1 }; pay(c.c); S.D.inf -= c.i; ((S.D.works ??= {})[k] ??= []).push(g); S.D.gaveS = SE(); S.D.leg = Math.min(100, S.D.leg + 3); fame(30); S.D.heat = clamp(quick() + 2, 0, 6); for (const l of S.L) if (l.k === k) S.D.rep[l.id] = clamp((S.D.rep[l.id] ?? 0) + 8); const K = kingOf(k); if (K && K.id !== S.me) { like(K, 12); trust(K, 8); } bump('works'); say(`${GIFTS[g].n} for every town in ${KINGDOMS[k].n}, by the hand of House ${S.H[me().h].n}.`, GIFTS[g].i, { me: 1, big: 1 }); return { t: `All of ${KINGDOMS[k].n} will remember this`, i: GIFTS[g].i, go: 'season' }; }
/** What towns you gave to do for your voice each season. */
export const giftSeason = () => { const n = giftsAll(), w = worksAll(); if (n + w) S.D.inf = Math.min(999, S.D.inf + Math.min(8, n * 0.6) + Math.min(8, w * 2)); };
// ── a letter that opens a door
const soft = (j: Job) => asks(j).filter(a => !a.ok && /good terms|trust$|Be known/.test(a.t));
export const introCost = (j: Job) => 4 * j.lv;
export const introAct = (j: Job): Act | null => (open(j) || !soft(j).length || S.D.intro?.includes(j.id) ? null : { id: 'intro:' + j.id, n: 'Send a letter of introduction', sub: `In place of: ${low(soft(j)[0].t)}`, ic: 'influence', no: S.D.inf < introCost(j) ? `Needs ${introCost(j)} influence, you have ${Math.round(S.D.inf)}` : undefined, run: (): R => { S.D.inf -= introCost(j); (S.D.intro ??= []).push(j.id); bump('intros'); return { t: `They will hear you out at the ${BN[j.b].toLowerCase()}`, i: 'scroll' }; } });
// ── one more, or enough
/** How far you pressed on in this shift, and whether it went wrong. Set by the hand that worked, used up by the pay. */
export const flow = { p: 0, bust: 0 };
export const PRESS = [0, 0.15, 0.4, 0.8], TIRE = 6;
/** What one shift adds to a season of that trade, by how far you pressed. */
export const COUNT = [1, 1.5, 2, 3];
/** What the pay is multiplied by, given the stars and how far you pressed. */
export const pressK = (hits: number, p = flow.p, bust = flow.bust) => (bust ? 0.95 : (1 + hits * 0.12) * (1 + PRESS[p]));
/** Use it up. Returns the pay factor. */
export function pressed(fam: Fam, b: Bld, hits: number): number { const d = S.D; let { p, bust } = flow; flow.p = flow.bust = 0; if (d.great) { p = 3; bust = 0; d.great = undefined; } const k = pressK(hits, p, bust); if (p && !bust) { const f = 'fx_' + fam; d.stat[f] = (d.stat[f] ?? 0) + COUNT[p] - 1; if (p > 2) { bump('master'); fame(1); const K = keeperOf(b); if (K) { trust(K, 3); like(K, 1); } } } return k; }
export { mineE, mine, residence, people };
