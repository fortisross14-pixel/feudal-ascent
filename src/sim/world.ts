/** The world and everyone in it. It runs whether or not the player does anything. */
import { riseSeason } from './rise.ts';
import { FAMILY, given } from './names.ts';
import { DAYS, GOODS, GT, JOBS, KINGDOMS, LANES, OFF, PLACES, ROADS, SI, SKILLS, type Fam, type PType, type Skill, type Slot, type Track } from './defs.ts';
import { credit } from './jobs.ts';
import type { Arc } from './arcs.ts';
import type { Order } from './orders.ts';
import type { Proj } from './plans.ts';
import type { Deal } from './craft.ts';
import type { Due, Offer, Season } from './loops.ts';
import { gave } from './loops.ts';
import type { Appr, Lent } from './reach.ts';
import { usual } from './calendar.ts';
import { settleOld } from './lots.ts';
import { bell, best, chance, clamp, hash, pick, rf, ri, rnd, seed, seedNow } from './rng.ts';
export interface Face { skin: number; hair: number; hc: number; beard: number; iris: number; nose: number; w: number; /** Shape of the face, 0 to 99 each, in the order figure.ts lists them. */ g?: number[]; /** Which eyes, brows, mouth and marks. */ e?: number; br?: number; m?: number; x?: number; /** Which of the nine heads, 0 to 8, and which of the four bodies, 0 to 3. */ hd?: number; bd?: number }
export interface Person {
  id: number; n: string; h: number; f: boolean; b: number; d?: number; at: number; k: number; sk: number[]; tal: number[]; str: number; cha: number; hp: number; pre: number; mo: number; fa: number; sp: number; kids: number[];
  role: string; tr?: Track; off: number[]; rel: number; /** How far they trust you with money and promises, −100 to 100. */ tru?: number; love: number; tmp: number; st: 0 | 1 | 2; look: Face; preg?: number; pf?: number; trk?: Partial<Record<Track, [number, number]>>; edu?: Track | 'home'; met?: 1; hired?: 1; sir?: 1; /** What they remember of you: what, and on which day. */ mem?: [string, number][]; anc?: number; /** Techniques learned. */ tec?: string[]; vg?: number; /** What there was between you: an old flame or a secret one, with whom, since when. */ tie?: ['ex' | 'lover', number, number]; /** A spouse: how much they suspect, how often they have caught you. A lover: how often they have asked. */ sus?: number; caught?: number; push?: number;
}
export interface House { id: number; n: string; k: number; c1: number; c2: number; ch: string; st: 0 | 1 | 2; w: number; rel: number; pre: number }
export interface Office { id: number; kind: string; p: number; k: number; who: number; since: number; vac?: number }
export interface Place { id: number; n: string; t: PType; k: number; k0: number; x: number; y: number; pop: number; w: number; war: number; pr: number[]; ev?: { t: string; g?: number; m: number; until: number } }
export interface War { a: number; d: number; sc: number; since: number; tgt: number; last: string }
export interface Home { nm?: string; id: number; p: number; /** The lot it stands on. */ lot?: number; plot: number; w: number; h: number; rooms: { t: string; x: number; y: number; lv: number }[] }
/** One area of a lot. k: a yard's kind, or 'house' (then lv is the house's id). w: who works it. */
export interface Area { k: string; lv: number; w: number; last: number; /** What whoever works here aims for, and how well customers speak of it, 0 to 100. */ foc?: 'push' | 'fine' | 'train' | 'store'; cus?: number }
/** A piece of land you own: which place, which of its lots, and what stands on each area. */
/** `c`: what was paid for it. */
export interface Lot { p: number; n: number; a: (Area | null)[]; c?: number; /** Rented, not owned: what it costs each season, and who shares it. */ r?: number; mate?: number }
export interface Holding { id: number; k: string; p: number; lv: number; m: number; last: number }
export interface Claim { o: number; by: 'blood' | 'marriage' | 'forged' | 'promise'; s: number }
export interface Captive { id: number; since: number; price: number; why: string }
export interface Dyn {
  h: number; coin: number; pre: number; inf: number; leg: number; men: number; mor: number; inv: string[]; eq: Partial<Record<Slot, string>>; homes: Home[]; home: number; biz: Holding[]; debt: { a: number; r: number; s: number }[]; goods: number[]; paid: number[];
  claims: Claim[]; caps: Captive[]; rep: number[]; /** The last job worked by hand. */ routine: { t: 'job' | 'own'; id: string } | null; /** The last lesson taken, and what to fill skipped days with. */ study?: string; fill?: 'job' | 'study' | 'rest';
  /** Hour of the day, 6 to 26. */ hr: number; /** Rest, food, company: 0 to 100. */ need: [number, number, number]; /** Things that can only be done once a day. */ did: Record<string, 1>; /** Coin at sunrise. */ dawn: number; done: string[]; gen: number; stat: Record<string, number>; heir: number; sides: Record<string, number>;
  /** A rented bed: where, a room (0) or a cottage (1), and what it costs each season. */ rent?: { p: number; k: 0 | 1; c: number }; /** Favours: when each was asked, raises by house, prices cut, money owed to friends, who rides along, a friend for life. */ asked?: Record<string, number>; raise?: Record<string, number>; cut?: Record<number, [number, number]>; owe?: { p: number; c: number; d: number }[]; pal?: { p: number; d: number }; sworn?: number; /** People who did not pay you back, and whom you have not forgiven. */ bad?: { p: number; c: number; d: number; sh?: number; law?: number }[]; /** Marriage: whom you live with (-1 apart), until when they will not speak to you, whom you swore off, the wedding day, the last trouble. */ nest?: number; cold?: number; vow?: number; wedday?: number; lastHeart?: number; /** How far the first-day lessons have got; missing once they are over. */ tut?: number; errs?: Errand[]; /** Shifts worked at each job, guilds joined, and small things carried. */ jobs?: Record<string, number>; guilds?: string[]; bag?: Record<string, number>; /** Who wants something, place by place. */ board?: Record<number, { d: number; l: Errand[] }>;
  /** The season's undertaking, the one waiting to be settled, this season's three, how far you have got in each kind, the last one, a purse riding on the next, and for how long. */ season?: Season; due?: Due; three?: { s: number; p: number; l: Offer[] }; way?: Record<string, number>; lastU?: string; carry?: number; rode?: number; /** Who always wants what you want, and how much attention you draw. */ rival?: number; heat?: number; /** Gifts to towns, letters sent, moves used and moves handed down, safe roads until, a fast ride, a great piece, longest runs in practice. */ found?: Record<number, string[]>; /** Gifts carried through a whole kingdom. */ works?: Record<number, string[]>; gaveS?: number; intro?: string[]; move?: { s: number; n: number }; taught?: Skill[]; safe?: number; fleet?: 1; great?: 1; best?: Record<string, number>; pressed?: { d: number; free?: 1; slip?: 1 }; /** Today's rush, people you teach, trades with somebody of yours in them, and what a king owes you. */ rush?: { d: number; p: number; f?: Fam }; appr?: Appr[]; trained?: Fam[]; lent?: Lent; honoured?: number[]; /** Since when the family has held each title, and a great seat; when each knack was last used; the table you keep; a season without tax. */ held?: Record<number, number>; seat?: number; nob?: number; /** Until when the realm watches a family that rose and lost. */ reb?: number; knk?: Record<string, number>; belt?: number; untax?: number;
  /** Land, building materials (timber, stone, iron), and sets for rooms and trades. */ lots?: Lot[]; mat?: [number, number, number]; kits?: Record<string, number>;
  /** Stories being lived, and the day each was last over. */ fest?: { s: number; prep?: 1; levy?: 1 }; sign?: { f: Fam; s: number }; lastMom?: number; /** Things made, plain and fine; half-finished batches; what each market is tired of; contracts in hand. */ made?: Record<string, [number, number]>; part?: Record<string, number>; glut?: Record<string, [number, number]>; deals?: Deal[]; dealt?: number[]; /** Places visited, hidden places heard of or found, and where you mean to go. */ seen?: Record<number, number>; sites?: Record<number, { r?: 1; f?: number; g?: number }>; sigs?: Record<number, number>; pin?: number; /** Matters of office: safety and loyalty by place, what has been settled, what was left lying, and who sits in for you. */ gov?: Record<number, [number, number]>; ruled?: string[]; undone?: Record<number, number>; angry?: number; depu?: number; /** Names earned, things handed down, lives already lived, a will, and a gentler world. */ legs?: { id: string; p: number; s: number; g: number }[]; looms?: { n: string; i: string; s: Skill; y: number }[]; lives?: { p: number; n: string; b: number; d: number; how: string; s: Skill; v: number; o: string; k: number; w: number; r: number }[]; will?: 1; calm?: 1; /** Who runs your yards for you, place by place. */ stew?: Record<number, number>; pupil?: number; owed?: { p: number; c: number; d: number; ok: number }[]; gifts?: Record<string, [number, number]>; shares?: { n: string; c: number; p: number }[]; arcs?: Arc[]; told?: Record<string, number>; lastTale?: number; /** What the corner of the screen follows. */ track?: string; /** Special orders in hand. */ orders?: Order[]; ordn?: number; /** Things you have set yourself to do, and the ambition you picked. */ proj?: Proj[]; amb?: string; /** The day this one took up the name. */ born?: number;
}
export interface Log { s: number; t: string; i: string; big?: 1; me?: 1; k?: number }
export interface Ev { id: string; a?: any; /** Its own dice, thrown once. */ r?: number }
export interface State { v: number; seed: number; day: number; me: number; nid: number; P: Record<number, Person>; H: House[]; O: Office[]; L: Place[]; wars: War[]; rl: number[][]; tre: number[]; D: Dyn; log: Log[]; ev: Ev[]; tour: { p: number; s: number; t: number }[]; over?: 1; hist: { s: number; w: number; p: number }[]; past: number[] }
export let S: State;
export const load = (s: State) => { S = s; seed(s.seed); dist = null; if (s.v < 2) older(s); if (s.v < 3) grown(s); if (s.v < 4) landed(s); if (s.D && !s.D.held) riseSeason(); };
/** Lives begun before land came in lots. */
function landed(s: State) { s.v = 4; if (!s.D) return; settleOld(); delete (s.D as { offers?: unknown }).offers; }
/** Lives begun before trades had levels: their skill speaks for the years they put in, and every town gets its young people. */
function grown(s: State) { s.v = 3; if (s.D && s.P[s.me]) { credit(); if ((s.P[s.me].trk?.guild?.[0] ?? -1) >= 1) s.D.guilds = ['smith', 'wood', 'tailor', 'trade', 'dock']; } if (s.D && s.P[s.me]) youths(s.L[s.P[s.me].at], 2); }
/** Lives begun when a season had thirty days and nobody had to eat. Season, year and everybody's age stay as they were. */
function older(s: State) { const q = Math.floor(s.day / 30), d = s.D; s.day = q * DAYS + Math.min(DAYS - 1, Math.floor(((s.day % 30) * DAYS) / 30)); d.hr = 8; d.need = [90, 70, 60]; d.did = {}; d.dawn = d.coin; const r = d.routine as { t: string; id: string } | null; if (r && r.t === 'lesson') d.study = r.id; if (r && r.t !== 'job') d.routine = null; if (d.tut !== undefined && d.tut >= 3) d.tut++; const m = s.P[s.me], w = m && s.P[m.sp]; if (w) w.love = 65; for (const id in s.P) { const p = s.P[id]; if (p.rel > 20) p.tru = Math.round(p.rel * 0.35); } s.v = 2; }
export const dump = () => { S.seed = seedNow(); return JSON.stringify(S); };
export const SE = () => Math.floor(S.day / DAYS);
export const YEAR0 = 412;
export const yearOf = (s: number) => YEAR0 + Math.floor(s / 4);
export const age = (p: Person, s = p.d ?? SE()) => Math.floor((s - p.b) / 4);
export const live = (id: number): Person | undefined => { const p = S.P[id]; return p && p.d === undefined ? p : undefined; };
export const people = () => Object.values(S.P).filter(p => p.d === undefined);
export const me = () => S.P[S.me];
export const full = (p: Person) => { const h = S.H[p.h]; return h ? `${p.n} ${h.n}` : p.n; };
export const offName = (o: Office, f = false) => { const n = OFF[o.kind].n[f ? 1 : 0]; return ['king', 'marshal', 'chancellor', 'bishop'].includes(o.kind) ? `${n} of ${KINGDOMS[o.k].n}` : `${n} of ${S.L[o.p].n}`; };
export const topOff = (p: Person) => best(p.off.map(i => S.O[i]), o => OFF[o.kind].w);
export const titled = (p: Person) => { const o = topOff(p); return o ? `${OFF[o.kind].n[p.f ? 1 : 0]} ${p.n}` : p.sir ? `${p.f ? 'Dame' : 'Sir'} ${p.n}` : full(p); };
export const lordOf = (pl: Place): Person | undefined => { const o = S.O.find(o => o.p === pl.id && ['king', 'duke', 'count', 'baron', 'abbot', 'mayor', 'captain'].includes(o.kind) && o.who >= 0); return o ? live(o.who) : undefined; };
export const kingOf = (k: number) => { const o = S.O.find(o => o.kind === 'king' && o.k === k)!; return live(o.who); };
export const warOf = (k: number) => S.wars.find(w => w.a === k || w.d === k);
export const say = (t: string, i: string, o: Partial<Log> = {}) => { S.log.push({ s: SE(), t, i, ...o }); if (S.log.length > 420) { const x = S.log.findIndex(l => !l.big && !l.me); S.log.splice(x < 0 ? 0 : x, 1); } };
export const mine = (p: Person) => p.h === S.D.h;
export const kin = (p: Person) => p.id !== S.me && (mine(p) || p.sp === S.me || !!me()?.kids.includes(p.id) || p.kids.includes(S.me));
// ── roads
let dist: { d: number[][]; via: number[][] } | null = null;
const D2 = (a: number, b: number) => Math.hypot(PLACES[a].x - PLACES[b].x, PLACES[a].y - PLACES[b].y);
function graph() {
  if (dist) return dist; const n = PLACES.length, d: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : 1e9))), via = d.map((r, i) => r.map(() => i));
  for (const [a, b] of ROADS) { d[a][b] = d[b][a] = D2(a, b); via[a][b] = b; via[b][a] = a; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) { d[i][j] = d[i][k] + d[k][j]; via[i][j] = via[i][k]; }
  return (dist = { d, via });
}
export const roadLen = (a: number, b: number) => graph().d[a][b];
export const route = (a: number, b: number) => { const g = graph(), o = [a]; while (a !== b && o.length < 40) { a = g.via[a][b]; o.push(a); } return o; };
export const hasLane = (a: number, b: number) => LANES.some(l => (l[0] === a && l[1] === b) || (l[1] === a && l[0] === b));
// ── people
const TINC: [number, number][] = [[0xa83232, 0xf0e0b8], [0x35608c, 0xf0ead8], [0x3f6f4a, 0xf0dca0], [0x6a3a6e, 0xe9d9c0], [0xc08a2c, 0x3a2a3a], [0x2f3a4a, 0xd8b45a], [0x8a4a2a, 0xf0e4cc], [0x2f7a78, 0xf4e6c4], [0x9c3a5a, 0xf0e0c8], [0x56662e, 0xf4ecd0], [0x4a4a8a, 0xe8c860], [0x7a1f2a, 0xd9dde2]];
export const TINCTURES = TINC;
export const CHARGES = ['c_tower', 'c_stag', 'c_wolf', 'c_bear', 'c_raven', 'c_lion', 'c_boar', 'c_fish', 'c_oak', 'c_wheat', 'c_sun', 'c_moon', 'c_star', 'c_rose', 'c_key', 'c_anchor', 'c_hammer', 'c_swords', 'c_horse', 'c_serpent'];
export function newHouse(k: number, st: 0 | 1 | 2, n?: string): House {
  const usedNames = new Set(S.H.map(h => h.n)); let q = n ?? pick(FAMILY[k]); for (let i = 0; i < 40 && !n && usedNames.has(q); i++) q = pick(FAMILY[k]);
  const t = pick(TINC), h: House = { id: S.H.length, n: q, k, c1: t[0], c2: t[1], ch: pick(CHARGES), st, w: st === 2 ? ri(1500, 5000) : st ? ri(200, 900) : ri(5, 60), rel: 0, pre: st === 2 ? ri(60, 180) : st ? ri(8, 40) : 0 }; S.H.push(h); return h;
}
const SKIN = [[0xf4cdb0, 0xf0c4a0, 0xe8b48c, 0xd9a074], [0xf6d6c0, 0xf4cdb0, 0xf0c4a0, 0xe8b48c], [0xe8b48c, 0xd9a074, 0xb87c50, 0x9a6240, 0x7a4a30]], HAIR = [[0x5a3825, 0x7a4a28, 0xa84a28, 0x3a2418, 0x1f1a1a, 0xc89a50, 0x8a6238], [0xd8b060, 0xc89a50, 0xb05a30, 0x6a4a30, 0xe6cc88, 0x3a2418, 0xa84a28], [0x2a1c18, 0x3a2418, 0x1f1a1a, 0x5a3825, 0x7a4a28, 0x15120f]], IRIS = [0x4f7a5a, 0x4a6e8a, 0x6a4a2a, 0x7a6a3a, 0x5a5a62, 0x3f8fb0, 0x3a2a1e];
export const FACES = { SKIN: [0xf6d6c0, 0xf4cdb0, 0xf0c4a0, 0xe8b48c, 0xd9a074, 0xb87c50, 0x9a6240, 0x7a4a30, 0x5e3824], HAIR: [0xd8b060, 0xc89a50, 0xb05a30, 0xa84a28, 0x7a4a28, 0x5a3825, 0x3a2418, 0x1f1a1a, 0xb8b0a8], IRIS, HM: ['hair_short', 'hair_crop', 'hair_bowl', 'hair_long', 'hair_curly', 'hair_bald', 'hair_swept', 'hair_mop', 'hair_tail', 'hair_thin', 'hair_none'], HF: ['hair_loose', 'hair_plait', 'hair_bun', 'hair_crown', 'hair_coils', 'hair_curly', 'hair_bob', 'hair_twin', 'hair_sleek', 'hair_ftail'], BEARD: ['', 'beard_short', 'beard_full', 'beard_long', 'beard_tash', 'beard_goat', 'beard_chin', 'beard_fork'], EYES: 5, BROW: ['brow_a', 'brow_b', 'brow_c', 'brow_d', 'brow_e', 'brow_f', 'brow_g'], MARK: ['', 'freckles', 'mole', 'blush', 'bags', 'scar'] };
const GN = 14, pickW = (a: number[]) => { let r = rnd() * a.reduce((x, y) => x + y, 0), i = 0; while ((r -= a[i]) > 0 && i < a.length - 1) i++; return i; };
/** Everything about a face that is not its colour. Anyone older than this rule gets one from their number, the same every time. */
export function feats(p: { id: number; f: boolean; look: Face }) { const l = p.look, H = (i: number) => hash(p.id, 100 + i), bd = H(41); return { id: p.id, hd: l.hd ?? Math.floor(H(40) * 9), bd: l.bd ?? (p.f ? (bd < 0.27 ? 0 : bd < 0.62 ? 1 : bd < 0.78 ? 2 : 3) : bd < 0.25 ? 0 : bd < 0.62 ? 1 : bd < 0.78 ? 2 : 3), g: l.g ?? Array.from({ length: GN }, (_, i) => Math.floor(H(i) * 100)), e: l.e ?? Math.floor(H(30) * 5), br: l.br ?? (p.f ? [1, 5, 1, 4, 0][Math.floor(H(31) * 5)] : Math.floor(H(31) * 7)), m: l.m ?? Math.floor(H(32) * 6), x: l.x ?? [0, 0, 0, 1, 2, 3, 4, 5][Math.floor(H(33) * 8)] }; }
/** Which head a man's features would be on a woman, and the other way round. */
const HER = [0, 4, 2, 3, 6, 5, 6, 4, 8], HIS = [0, 5, 2, 3, 1, 5, 4, 2, 8];
const like = (f: boolean, a: Person, b: Person) => { const q = chance(0.5) ? a : b, hd = feats(q).hd; return q.f === f ? hd : f ? HER[hd] : HIS[hd]; };
export function face(k: number, f: boolean, a?: Person, b?: Person): Face {
  const g = <T>(fn: (l: Face) => T, d: T): T => { const q = chance(0.5) ? a : b; return q ? fn(q.look) : d; };
  return { skin: g(l => l.skin, pick(SKIN[k])), hair: f ? ri(0, 9) : pick([0, 1, 2, 3, 4, 6, 7, 8]), hc: g(l => l.hc, pick(HAIR[k])), beard: f ? 0 : chance(0.3) ? 0 : ri(1, 7), iris: g(l => l.iris, pick(IRIS)), nose: a && b && chance(0.6) ? g(l => l.nose, 0) : f ? pickW([2, 0.4, 4, 1, 1, 4, 0.3, 2]) : ri(0, 7), w: rf(0.93, 1.07),
    // children take after one parent or the other, feature by feature, and a little after nobody
    g: Array.from({ length: GN }, (_, i) => { const q = a && b ? (chance(0.5) ? a : b) : undefined; return q ? Math.round(clamp(feats(q).g[i] + rf(-14, 14), 0, 99)) : ri(0, 99); }), e: a && b && chance(0.7) ? feats(chance(0.5) ? a : b).e : ri(0, 4), br: f ? pickW([1.5, 4, 0.3, 0.8, 2, 4, 0]) : ri(0, 6), m: 0, hd: a && b && chance(0.75) ? like(f, a, b) : ri(0, 8), bd: a && b && chance(0.5) ? feats(f ? b : a).bd : pickW(f ? [2.7, 3.5, 1.6, 2.2] : [2.5, 3.7, 1.6, 2.2]), x: pickW([5, f ? 2 : 1.5, 1, f ? 2 : 1, 1, f ? 0.2 : 0.7]) };
}
export function person(o: Partial<Person> & { k: number; at: number; h: number }, years = 25): Person {
  const f = o.f ?? chance(0.5), mo = live(o.mo ?? -1), fa = live(o.fa ?? -1), T = (i: number) => clamp(mo && fa ? bell((mo.tal[i] + fa.tal[i]) / 2, 0.28) : bell(1, 0.42), 0.35, 1.9);
  const p: Person = { id: S.nid++, n: given(o.k, f), f, b: SE() - years * 4 - ri(0, 3), sk: SKILLS.map(() => 0), tal: SKILLS.map((_, i) => Math.round(T(i) * 100) / 100), str: Math.round(bell(mo && fa ? (mo.str + fa.str) / 2 : 10, 3)), cha: Math.round(bell(mo && fa ? (mo.cha + fa.cha) / 2 : 10, 3)), hp: 90, pre: 0, mo: -1, fa: -1, sp: -1, kids: [], role: 'child', off: [], rel: 0, love: 0, tmp: ri(0, 5), st: 0, look: face(o.k, f, mo, fa), ...o };
  S.P[p.id] = p; return p;
}
/** What a role knows. */
const ROLE: Record<string, [Skill, number][]> = {
  farmer: [['farming', 45]], smith: [['crafting', 58]], maker: [['crafting', 48]], tailor: [['crafting', 52], ['commerce', 30]], keeper: [['diplomacy', 42], ['commerce', 38]], merchant: [['commerce', 56], ['diplomacy', 30]], banker: [['commerce', 72], ['admin', 45]], priest: [['faith', 55], ['scholarship', 35]], monk: [['faith', 45], ['scholarship', 40]], healer: [['medicine', 56]], scholar: [['scholarship', 64]], guard: [['sword', 38], ['command', 18]], captain: [['sword', 56], ['command', 52]], groom: [['riding', 50]], clerk: [['admin', 48], ['scholarship', 30]], sailor: [['commerce', 34], ['command', 24]], miner: [['crafting', 36]], bard: [['diplomacy', 48], ['intrigue', 40]], noble: [['diplomacy', 40], ['command', 36], ['sword', 38], ['riding', 42], ['admin', 40]], lady: [['diplomacy', 44], ['admin', 36], ['intrigue', 36]], child: [],
};
export function skillUp(p: Person, role: string, a: number) { const k = clamp((a - 12) / 22, 0, 1.15); for (const [s, v] of ROLE[role] ?? []) p.sk[SI[s]] = clamp(Math.max(p.sk[SI[s]], bell(v * k, 9) * (0.55 + 0.45 * p.tal[SI[s]]))); for (let i = 0; i < 2; i++) { const s = ri(0, 11); p.sk[s] = Math.max(p.sk[s], rf(0, 22) * k); } p.sk = p.sk.map(v => Math.round(v * 10) / 10); }
export const ROLES: Record<PType, string[]> = {
  city: ['smith', 'tailor', 'keeper', 'merchant', 'banker', 'priest', 'healer', 'scholar', 'guard', 'clerk', 'groom', 'bard'], town: ['smith', 'tailor', 'keeper', 'merchant', 'priest', 'healer', 'guard'], castle: ['guard', 'groom', 'smith', 'priest', 'keeper'], abbey: ['monk', 'monk', 'healer', 'scholar'],
  village: ['farmer', 'farmer', 'keeper', 'priest'], port: ['sailor', 'merchant', 'keeper', 'banker', 'tailor', 'priest'], mine: ['miner', 'smith', 'keeper'], fortress: ['guard', 'guard', 'smith', 'healer', 'groom'],
};
const nobleRole = (f: boolean) => (f ? 'lady' : 'noble');
/** A household: a couple, some children, perhaps someone unmarried. */
function family(pl: Place, st: 0 | 1 | 2, role: string, h = newHouse(pl.k, st)): Person {
  const a = ri(24, 56), f = st === 2 ? chance(0.3) : ['tailor', 'healer', 'keeper', 'farmer', 'merchant', 'bard', 'scholar', 'clerk'].includes(role) ? chance(0.45) : chance(0.15), R = (g: boolean) => (st === 2 ? nobleRole(g) : role);
  const p = person({ k: pl.k, at: pl.id, h: h.id, f, st, role: R(f) }, a); skillUp(p, p.role, a);
  if (role === 'monk' || (role === 'priest' && chance(0.6))) return p;
  if (chance(st === 2 ? 0.92 : 0.66)) {
    const s = person({ k: pl.k, at: pl.id, h: h.id, f: !f, st, role: st === 2 ? nobleRole(!f) : pick(['farmer', 'maker', 'keeper', 'tailor', role]) }, clamp(a + ri(-6, 4), 20, 60)); skillUp(s, s.role, age(s)); p.sp = s.id; s.sp = p.id;
    const mo = p.f ? p : s, fa = p.f ? s : p, ma = age(mo), n = st === 2 ? ri(1, 4) : ri(0, 2);
    for (let i = 0; i < n; i++) { const ca = ma - ri(19, 34); if (ca < 0) continue; const c = person({ k: pl.k, at: pl.id, h: h.id, st, mo: mo.id, fa: fa.id }, ca); c.role = ca < 14 ? 'child' : st === 2 ? nobleRole(c.f) : pick([role, 'farmer', 'maker', 'guard', 'keeper']); if (ca >= 14) skillUp(c, c.role, ca); mo.kids.push(c.id); fa.kids.push(c.id); }
  } return p;
}
/** Nobody should have to marry the only stranger in town: keep a few unmarried people of eighteen to twenty-five everywhere. */
export function youths(pl: Place, n: number, p = 1) {
  const L = people().filter(x => x.at === pl.id && x.sp < 0 && x.role !== 'monk' && x.id !== S.me && !(S.me >= 0 && S.P[S.me] && kin(x)) && age(x) >= 18 && age(x) <= 25);
  for (const f of [true, false]) for (let i = L.filter(x => x.f === f).length; i < n; i++) if (chance(p)) { const mv = people().filter(x => x.k === pl.k && x.at !== pl.id && x.f === f && x.sp < 0 && x.st < 2 && !x.off.length && x.id !== S.me && x.love < 5 && Math.abs(x.rel) < 14 && x.role !== 'monk' && !mine(x) && !x.hired && !(S.me >= 0 && S.P[S.me] && kin(x)) && !(S.D?.errs ?? []).some(e => e.by === x.id || e.to === x.id) && age(x) >= 18 && age(x) <= 24); if (mv.length > 2) { const q = pick(mv); q.at = pl.id; q.cha = Math.max(q.cha, ri(8, 15)); continue; } const r = pick(ROLES[pl.t].filter(q => !['monk', 'priest', 'banker', 'scholar', 'healer'].includes(q)).concat('maker', 'keeper')), st = chance(0.25) ? 1 : 0, a = ri(18, 23), q = person({ k: pl.k, at: pl.id, h: newHouse(pl.k, st).id, st, f, role: r }, a); skillUp(q, r, a); q.cha = Math.max(q.cha, ri(8, 15)); }
}
export function newWorld(sd: number) {
  seed(sd); dist = null;
  S = { v: 4, seed: sd, day: 0, me: -1, nid: 1, P: {}, H: [], O: [], L: [], wars: [], rl: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], tre: [4000, 4000, 4500], D: null as any, log: [], ev: [], tour: [], hist: [], past: [] };
  S.L = PLACES.map((p, i) => ({ id: i, n: p.n, t: p.t, k: p.k, k0: p.k, x: p.x, y: p.y, pop: { city: 9000, town: 2600, castle: 700, abbey: 180, village: 420, port: 4200, mine: 600, fortress: 500 }[p.t] * (p.cap ? 2 : 1) * rf(0.8, 1.2) | 0, w: ri(45, 65), war: 0, pr: GOODS.map(() => rf(0.88, 1.14)) }));
  const add = (kind: string, p: number, who: number) => { const o: Office = { id: S.O.length, kind, p, k: S.L[p].k, who, since: -ri(2, 60) }; S.O.push(o); if (who >= 0) { S.P[who].off.push(o.id); S.P[who].pre += OFF[kind].pre; } return o; };
  for (const pl of S.L) {
    const d = PLACES[pl.id], seat = d.cap ? 'king' : d.duke ? 'duke' : pl.t === 'castle' ? 'count' : pl.t === 'village' || pl.t === 'mine' ? 'baron' : null;
    if (seat) { const l = family(pl, 2, 'noble'), h = S.H[l.h]; h.w *= seat === 'king' ? 6 : seat === 'duke' ? 3 : 1; h.pre += OFF[seat].pre; if (seat === 'king') { l.pre += 200; const c = KINGDOMS[pl.k]; h.c1 = c.c; h.c2 = c.c2; h.ch = c.charge; } add(seat, pl.id, l.id); if (chance(0.6)) { const s = person({ k: pl.k, at: pl.id, h: h.id, st: 2, f: chance(0.5) }, ri(19, 34)); s.role = nobleRole(s.f); skillUp(s, s.role, age(s)); } }
    for (const r of ROLES[pl.t]) family(pl, ['merchant', 'banker', 'scholar', 'clerk', 'smith'].includes(r) ? 1 : 0, r);
  }
  const off = (kind: string, p: Place, s: Skill, role: string) => { let q = best(people().filter(x => x.at === p.id && !x.off.length && age(x) > 25), x => x.sk[SI[s]]); if (!q || q.sk[SI[s]] < OFF[kind].min) { q = person({ k: p.k, at: p.id, h: newHouse(p.k, 1).id, st: 1, role }, ri(32, 56)); q.sk[SI[s]] = ri(OFF[kind].min + 4, Math.min(90, OFF[kind].min + 24)); skillUp(q, role, 40); } add(kind, p.id, q.id); };
  for (let k = 0; k < 3; k++) { const L = S.L.filter(p => p.k === k), cap = L.find(p => PLACES[p.id].cap)!; off('marshal', cap, 'command', 'captain'); off('chancellor', cap, 'admin', 'clerk'); off('bishop', cap, 'faith', 'priest'); off('guildmaster', cap, 'commerce', 'merchant'); for (const p of L) { if (p.t === 'town' || p.t === 'port' || (p.t === 'city' && p !== cap)) off('mayor', p, 'admin', 'clerk'); if (p.t === 'abbey') off('abbot', p, 'faith', 'monk'); if (p.t === 'fortress') off('captain', p, 'command', 'captain'); } }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) S.rl[a][b] = S.rl[b][a] = ri(-30, 25);
}
// ── inheritance
/** Children by age, then their children, then brothers and sisters, then anyone of the house. */
export function heirOf(p: Person, named = -1): Person | undefined {
  const n = live(named); if (n && n.id !== p.id) return n;
  const line = (q: Person): Person | undefined => { for (const c of q.kids.map(i => S.P[i]).filter(Boolean).sort((a, b) => a.b - b.b)) { if (c.d === undefined) return c; const g = line(c); if (g) return g; } return undefined; };
  const a = line(p); if (a) return a; const pa = S.P[p.fa] ?? S.P[p.mo]; if (pa) { const b = pa.kids.map(i => live(i)).filter(x => x && x.id !== p.id).sort((x, y) => x!.b - y!.b)[0]; if (b) return b; }
  return best(people().filter(x => x.h === p.h && x.id !== p.id && x.id !== p.sp), x => -x.b) ?? live(p.sp);
}
export function vacate(o: Office) { const p = S.P[o.who]; if (p) p.off = p.off.filter(i => i !== o.id); o.who = -1; o.vac = SE(); }
export function install(o: Office, p: Person, how = '') {
  if (o.who >= 0) vacate(o); o.who = p.id; o.vac = undefined; o.since = SE(); p.off.push(o.id); p.pre += OFF[o.kind].pre * 0.5; const nb = !!OFF[o.kind].her; if (nb) { p.st = 2; S.H[p.h].st = 2; if (p.id !== S.me && !mine(p)) p.role = nobleRole(p.f); }
  if (p.id !== S.me && (!mine(p) || p.id !== S.me)) { p.at = o.p; if (o.kind === 'king' || !mine(p)) p.k = o.k; const s = live(p.sp); if (s && s.id !== S.me) s.at = o.p; for (const c of p.kids) { const q = live(c); if (q && age(q) < 18 && !(S.me >= 0 && me().kids.includes(q.id))) q.at = o.p; } }
  if (mine(p)) S.D.pre += OFF[o.kind].pre * (p.id === S.me ? 1 : 0.6);
  const w = OFF[o.kind].w; if (S.me >= 0 && (w > 25 || p.id === S.me || kin(p) || o.p === me().at)) say(`${full(p)} becomes ${offName(o, p.f)}${how ? ', ' + how : ''}.`, o.kind, { big: w > 50 || mine(p) ? 1 : undefined, me: mine(p) ? 1 : undefined, k: o.k });
}
/** Who gets an empty chair when nobody interferes. */
export function fill(o: Office) {
  const d = OFF[o.kind], s = SI[d.s], K = people().filter(p => p.k === o.k && age(p) >= 22 && age(p) < 62 && !mine(p) && p.id !== S.me && p.sp !== S.me && !p.off.some(i => OFF[S.O[i].kind].w >= d.w));
  if (o.kind === 'king') { const q = best(people().filter(p => p.k === o.k && p.st === 2 && age(p) > 15 && p.id !== S.me && !mine(p)), p => p.off.reduce((a, i) => a + OFF[S.O[i].kind].w, 0) + p.pre * 0.1 + rf(0, 25)); if (q) install(o, q, 'chosen by the great houses'); return; }
  let q = d.her ? best(K.filter(p => p.st >= 1 && !p.off.length), p => p.st * 12 + p.pre * 0.2 + rf(0, 30)) : best(K.filter(p => p.sk[s] >= d.min && !p.off.length), p => p.sk[s] + p.pre * 0.1 + (p.at === o.p ? 10 : 0) + rf(0, 22));
  if (!q) { const role = { marshal: 'captain', captain: 'captain', bishop: 'priest', abbot: 'monk', guildmaster: 'merchant', mayor: 'clerk', chancellor: 'clerk' }[o.kind] ?? 'noble', h = newHouse(o.k, d.her ? 2 : 1); q = person({ k: o.k, at: o.p, h: h.id, st: h.st, role }, ri(28, 50)); skillUp(q, role, 40); q.sk[s] = Math.max(q.sk[s], d.min + ri(2, 20)); }
  install(o, q, d.by === 'vote' ? 'by vote' : d.by === 'church' ? 'by the synod' : 'by royal grant');
}
export function die(p: Person, how = '') {
  if (p.d !== undefined) return; p.d = SE(); const sp = S.P[p.sp]; if (sp) sp.sp = -1; const big = topOff(p), named = mine(p) && p.id === S.me ? S.D.heir : -1;
  if (p.id !== S.me && (kin(p) || p.rel > 45 || (big && OFF[big.kind].w > 25))) say(`${titled(p)} dies at ${age(p)}${how ? ', ' + how : ''}.`, 'tomb', { big: big?.kind === 'king' || kin(p) ? 1 : undefined, me: kin(p) ? 1 : undefined, k: p.k });
  if (p.id !== S.me && S.me >= 0 && kin(p)) S.ev.push({ id: 'kinDead', a: { p: p.id } });
  S.D && (S.D.caps = S.D.caps.filter(c => c.id !== p.id));
  const her = p.off.map(i => S.O[i]).filter(o => OFF[o.kind].her); for (const i of [...p.off]) vacate(S.O[i]);
  for (const o of her) { const h = heirOf(p, named); if (h) { install(o, h, 'by inheritance'); if (h.id !== S.me && !mine(h)) S.H[h.h].st = 2; } else if (o.kind === 'king') { say(`The throne of ${KINGDOMS[o.k].n} stands empty. No heir lives.`, 'crown', { big: 1, k: o.k }); if (S.me >= 0) S.ev.push({ id: 'crisis', a: { o: o.id } }); } }
}
export function wed(a: Person, b: Person) {
  a.sp = b.id; b.sp = a.id; a.love = b.love = 0; if (S.me === a.id) b.love = 70; else if (S.me === b.id) a.love = 70; const keep = mine(a) && S.me >= 0 ? a : mine(b) && S.me >= 0 ? b : a.off.length ? a : b.off.length ? b : a.f ? b : a, other = keep === a ? b : a;
  // The one who marries into the greater seat moves there.
  const stay = keep.id === S.me || other.id !== S.me ? keep : other, go = stay === keep ? other : keep, so = topOff(go), ss = topOff(stay);
  if (go.id !== S.me && !(so && (!ss || OFF[so.kind].w > OFF[ss.kind].w) && stay.id !== S.me)) { go.at = stay.at; } else if (stay.id !== S.me) stay.at = go.at;
  if (a.st !== b.st) { const m = Math.max(a.st, b.st) as 0 | 1 | 2; if (m === 2) (a.st < b.st ? a : b).st = 1; }
}
/** Younger lines drift out of the nobility unless somebody near them holds land. */
const rankBorn = (mo: Person, fa?: Person): 0 | 1 | 2 => { const m = Math.max(mo.st, fa?.st ?? 0); if (m < 2) return m as 0 | 1; const landed = (p?: Person) => !!p && (p.off.some(i => OFF[S.O[i].kind].her) || [p.mo, p.fa].some(i => S.P[i]?.off.some(j => OFF[S.O[j].kind].her))); return landed(mo) || landed(fa) ? 2 : 1; };
export function birth(mo: Person, fa: Person | undefined): Person {
  const h = S.me >= 0 && (mo.id === S.me || fa?.id === S.me) ? S.D.h : S.me >= 0 && fa && mine(mo) && !mine(fa) && fa.st < mo.st ? mo.h : fa?.h ?? mo.h; // a child of the player carries the player's name
  const c = person({ k: mo.k, at: mo.at, h, mo: mo.id, fa: fa?.id ?? -1, st: rankBorn(mo, fa), hp: 80 }, 0); c.b = SE(); mo.kids.push(c.id); fa?.kids.push(c.id); return c;
}
// ── the turn of a season
const mort = (a: number) => (a < 3 ? 0.006 : a < 40 ? 0.0009 : a < 55 ? 0.0035 : a < 65 ? 0.011 : a < 75 ? 0.028 : a < 85 ? 0.065 : 0.13);
export const TARGET = 460;
export function worldSeason() {
  const s = SE(), q = s % 4, A = people(), N = A.length, ferv = clamp(1.7 - N / TARGET, 0.08, 1);
  for (const p of A) {
    if (p.d !== undefined || p.id === S.me) continue; const a = age(p), my = kin(p); if (chance(mort(a) * (my ? 0.8 : 1) * (p.hp < 40 ? 2.5 : 1) * (S.L[p.at].ev?.t === 'plague' ? 3 : 1))) { die(p, a > 62 ? 'of old age' : S.L[p.at].ev?.t === 'plague' ? 'of the fever' : pick(['of a winter cough', 'of a fever', 'after a fall', 'in their sleep'])); continue; }
    if (a >= 14 && p.role === 'child' && !my) { p.role = p.st === 2 ? nobleRole(p.f) : pick(ROLES[S.L[p.at].t]); if (p.role === 'banker') p.role = 'clerk'; }
    if (a >= 14 && a < 50 && !my) { const r = ROLE[p.role]; if (r?.length) { const [k, v] = pick(r); const i = SI[k]; if (p.sk[i] < v + 22) p.sk[i] = Math.round(clamp(p.sk[i] + rf(0.2, 1.1) * p.tal[i]) * 10) / 10; } }
    if (p.preg !== undefined && s >= p.preg) { const f = S.P[p.pf ?? -1]; p.preg = undefined; const c = birth(p, f); if (my || f?.id === S.me || mine(c)) S.ev.push({ id: f?.id === S.me || mine(p) ? 'born' : 'kinBorn', a: { p: c.id } }); else if (topOff(p)?.kind === 'king' || (f && topOff(f)?.kind === 'king')) say(`An heir is born to the throne of ${KINGDOMS[p.k].n}: ${c.n}.`, 'baby', { k: p.k }); }
    const sp = live(p.sp);
    if (p.f && sp && !sp.f && p.preg === undefined && a >= 18 && a < 42 && p.id !== S.me && sp.id !== S.me) { const kids = p.kids.filter(i => live(i)).length, base = p.st === 2 || my ? 0.085 : 0.05 * ferv; if (kids < (p.st === 2 || my ? 4 : 2) && chance(base * (kids ? 0.7 : 1.4))) { p.preg = s + 3; p.pf = sp.id; } }
    if (!sp && a >= 18 && a < 45 && p.role !== 'monk' && p.role !== 'priest' && p.love < 20 && !(my && mine(p)) && chance(p.st === 2 ? 0.09 : 0.05 * ferv)) {
      const pool = A.filter(x => x.d === undefined && x.f !== p.f && x.sp < 0 && x.id !== S.me && x.love < 20 && !mine(x) && age(x) >= 18 && age(x) < 45 && Math.abs(age(x) - a) < 14 && x.h !== p.h && x.role !== 'monk' && (p.st === 2 ? x.st === 2 && (x.k === p.k || chance(0.15)) : x.at === p.at && x.st < 2));
      const m = best(pool, x => (x.st === 2 ? S.H[x.h].pre * 0.05 : 0) + rf(0, 12)); if (m) { wed(p, m); const o = topOff(p) ?? topOff(m); if (o?.kind === 'king' || (p.st === 2 && m.st === 2 && p.k !== m.k)) { S.rl[p.k][m.k] = S.rl[m.k][p.k] = clamp(S.rl[p.k][m.k] + 18, -100, 100); say(`${full(p)} of ${KINGDOMS[p.k].n} marries ${full(m)}.`, 'ring', { k: p.k }); } }
    }
  }
  // chairs that have stood empty, chairs whose time is up
  for (const o of S.O) {
    const h = live(o.who); if (h && !OFF[o.kind].her) { const a = age(h); if ((a > 66 && chance(0.09)) || (o.kind === 'mayor' && s - o.since >= 12 && h.id !== S.me)) { const v = o.kind === 'mayor'; vacate(o); if (!v) say(`${full(h)} lays down the office of ${offName(o, h.f)}.`, o.kind, { k: o.k }); } else if (o.kind === 'mayor' && h.id === S.me && s - o.since === 12) { S.ev.push({ id: 'reelect', a: { o: o.id } }); o.since = s; } }
    if (o.who < 0 && s - (o.vac ?? s) >= (o.kind === 'king' ? 1 : 2)) fill(o);
  }
  // people come where there is work
  for (const pl of S.L) { const here = A.filter(p => p.d === undefined && p.at === pl.id && !mine(p)); for (const r of new Set(ROLES[pl.t])) if (!here.some(p => p.role === r && age(p) >= 18) && chance(N > 620 ? 0.12 : 0.5)) family(pl, ['merchant', 'banker', 'scholar', 'clerk', 'smith'].includes(r) ? 1 : 0, r); }
  if (S.me >= 0) youths(S.L[me().at], 2, 0.5);
  // trade
  for (const pl of S.L) {
    for (let g = 0; g < GOODS.length; g++) pl.pr[g] = clamp(pl.pr[g] + (usual(g, q) - pl.pr[g]) * 0.25 + rf(-0.11, 0.11), 0.6, 1.7);
    pl.w = clamp(pl.w + (52 - pl.w) * 0.06 + rf(-3, 3) - (pl.war > s ? 7 : 0), 12, 96); pl.pop = Math.max(60, Math.round(pl.pop * (1 + (pl.w - 48) / 9000))); if (pl.ev && pl.ev.until <= s) pl.ev = undefined;
    if (!pl.ev && chance(0.035)) { const e = pick(([['plague', undefined, 1], ['harvest', 0, 0.55], ['blight', 0, 1.9], ['fair', undefined, 1], ['shortage', ri(0, 11), 1.8], ['glut', ri(0, 11), 0.55], ['bandits', undefined, 1]] as [string, number | undefined, number][]).filter(e => ((e[0] !== 'harvest' && e[0] !== 'blight') || pl.t === 'village') && (e[0] !== 'plague' || !gave('well', pl.id)))); pl.ev = { t: e[0], g: e[1], m: e[2], until: s + ri(2, 4) }; pl.w = clamp(pl.w + ({ plague: -14, harvest: 9, blight: -9, fair: 8, bandits: -8 }[e[0]] ?? 0)); if (S.me >= 0 && (pl.k === me().k || e[0] === 'plague')) say(evText(pl), { plague: 'skull', harvest: 'grain', blight: 'grain', fair: 'flag', bandits: 'warning' }[e[0]] ?? GOODS[e[1] ?? 0], { k: pl.k }); }
  }
  for (let k = 0; k < 3; k++) { const L = S.L.filter(p => p.k === k); S.tre[k] = clamp(S.tre[k] + L.reduce((a, p) => a + p.w * (p.t === 'city' ? 1.6 : p.t === 'port' ? 1.3 : 0.6), 0) - L.length * 36 - (warOf(k) ? 300 : 0), 0, 30000); }
  if (q === 1 || q === 2) for (let k = 0; k < 3; k++) { const L = S.L.filter(p => p.k === k && ['castle', 'city', 'town'].includes(p.t)); if (L.length) { const p = pick(L); S.tour = S.tour.filter(t => t.s >= s && S.L[t.p].k !== k); S.tour.push({ p: p.id, s, t: PLACES[p.id].cap ? 3 : p.t === 'town' ? 1 : 2 }); if (S.me >= 0 && k === me().k) say(`Lists go up at ${p.n}. A tournament this ${q === 1 ? 'summer' : 'autumn'}.`, 'lists', { k }); } } else S.tour = [];
  wars(s);
  if (s % 4 === 0) for (const id in S.P) { const p = S.P[id]; if (p.d !== undefined && s - p.d > 12 && !mine(p) && !p.kids.some(c => live(c) && (S.P[c].st === 2 || mine(S.P[c]))) && !S.past.includes(p.id) && !(S.P[p.sp] && mine(S.P[p.sp]))) delete S.P[id]; }
}
export const evText = (pl: Place) => { const e = pl.ev!, g = GOODS[e.g ?? 0]; return ({ plague: `Fever in ${pl.n}. Healers are wanted, travellers are not.`, harvest: `A golden harvest at ${pl.n}. Grain is cheap.`, blight: `Blight in the fields of ${pl.n}. Grain is dear.`, fair: `A great fair opens at ${pl.n}.`, shortage: `${pl.n} is short of ${g}.`, glut: `${pl.n} has more ${g} than it can use.`, bandits: `Outlaws hold the roads near ${pl.n}.` } as Record<string, string>)[e.t]; };
export const armyOf = (k: number, not?: Set<number>) => S.L.filter(p => p.k === k && !not?.has(p.id)).reduce((a, p) => a + { city: 90, town: 40, castle: 110, abbey: 5, village: 14, port: 50, mine: 18, fortress: 150 }[p.t] * (0.6 + p.w / 120), 0) * (0.8 + Math.min(S.tre[k], 9000) / 22000);
function wars(s: number) {
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
    const w = S.wars.find(w => (w.a === a && w.d === b) || (w.a === b && w.d === a)); if (w) continue; const t = kingOf(a)?.tmp === 5 || kingOf(b)?.tmp === 5 ? 1.5 : 1; S.rl[a][b] = S.rl[b][a] = clamp(S.rl[a][b] + (0 - S.rl[a][b]) * 0.03 + rf(-12.5, 9) * t, -100, 100);
    if (S.rl[a][b] < -48 && !warOf(a) && !warOf(b) && chance(0.35)) { const at = armyOf(a) * rf(0.8, 1.2) > armyOf(b) ? a : b, df = at === a ? b : a; startWar(at, df); }
  }
  for (const w of [...S.wars]) {
    const mar = (k: number) => { const o = S.O.find(o => o.kind === 'marshal' && o.k === k); return live(o?.who ?? -1)?.sk[2] ?? 40; }, x = armyOf(w.a) * (0.6 + mar(w.a) / 110) * rf(0.7, 1.35), y = armyOf(w.d) * (0.66 + mar(w.d) / 110) * rf(0.7, 1.35), t = S.L[w.tgt];
    w.sc = clamp(w.sc + ((x - y) / (x + y)) * 95, -100, 100); w.last = x > y ? `${KINGDOMS[w.a].n} gains ground near ${t.n}` : `${KINGDOMS[w.d].n} holds at ${t.n}`; t.war = s + 1; if (S.me >= 0) say(w.last + '.', 'army', { k: w.a });
    if (Math.abs(w.sc) >= 78 || (s - w.since >= 7 && chance(0.4))) endWar(w);
  }
}
export function startWar(a: number, d: number, tgt = -1) {
  if (warOf(a) || warOf(d)) return; const mineL = S.L.filter(p => p.k === a), T = S.L.filter(p => p.k === d && !PLACES[p.id].cap), t = tgt >= 0 ? S.L[tgt] : best(T, p => -Math.min(...mineL.map(m => Math.hypot(m.x - p.x, m.y - p.y))) + (p.k0 === a ? 14 : 0) + rf(0, 8))!;
  S.wars.push({ a, d, sc: 0, since: SE(), tgt: t.id, last: 'The banners are raised' }); S.rl[a][d] = S.rl[d][a] = -80; say(`War. ${KINGDOMS[a].n} marches on ${t.n}.`, 'battle', { big: 1, k: a }); if (S.me >= 0 && (me().k === a || me().k === d)) S.ev.push({ id: 'war', a: { a, d, t: t.id } });
}
export function endWar(w: War) {
  S.wars = S.wars.filter(x => x !== w); const t = S.L[w.tgt]; S.rl[w.a][w.d] = S.rl[w.d][w.a] = -12; t.war = 0; const left = S.L.filter(p => p.k === w.d).length;
  if (w.sc > 30 && left > 6) {
    t.k = w.a; t.w = clamp(t.w - 12); for (const o of S.O.filter(o => o.p === t.id)) { o.k = w.a; const h = live(o.who); if (!h) continue; if (mine(h) && h.id === S.me) { S.ev.push({ id: 'conquered', a: { o: o.id, k: w.a } }); } else if (OFF[o.kind].her && chance(0.5)) { vacate(o); } else { h.k = w.a; } }
    for (const p of people()) if (p.at === t.id && p.id !== S.me && !p.off.some(i => S.O[i].p !== t.id)) p.k = w.a; say(`Peace. ${t.n} now flies the flag of ${KINGDOMS[w.a].n}.`, 'flag', { big: 1, k: w.a });
  } else say(`Peace. ${KINGDOMS[w.a].n} and ${KINGDOMS[w.d].n} lay down arms at ${t.n}.`, 'handshake', { big: 1, k: w.d });
}
/** Power of a house in its kingdom: offices, coin, fame. */
export function power(h: number): number { let w = 0; for (const o of S.O) if (o.who >= 0 && S.P[o.who]?.h === h) w += OFF[o.kind].w; const H = S.H[h], mineH = S.D && h === S.D.h, c = mineH ? S.D.coin + S.D.biz.length * 400 : H.w, pr = mineH ? S.D.pre : H.pre; let mar = 0; if (mineH) for (const p of people()) if (mine(p) && p.sp >= 0) { const t = live(p.sp), o = t && t.h !== h ? topOff(t) : undefined; if (o) mar += OFF[o.kind].w * 0.35; } return w + mar + Math.sqrt(Math.max(0, c)) * 0.12 + Math.min(60, pr * 0.03); }
export function houses(k: number) { const o: { h: House; p: number }[] = [], seen = new Set<number>(); for (const p of people()) { if (seen.has(p.h)) continue; const H = S.H[p.h]; if ((H.st < 1 && p.h !== S.D?.h) || (p.h === S.D?.h ? me().k : p.k) !== k) continue; seen.add(p.h); o.push({ h: H, p: power(p.h) }); } return o.sort((a, b) => b.p - a.p); }
export const priceBase = (pl: Place, g: number, base: number) => { const id = GOODS[g]; let m = (GT[pl.t][id] ?? 1) * pl.pr[g]; if (pl.ev && pl.ev.g === g) m *= pl.ev.m; if (pl.war > SE()) m *= id === 'grain' || id === 'iron' || id === 'herbs' ? 1.45 : 1.05; if (id === 'wool' && pl.k === 1) m *= 1.2; if (id === 'spice' && pl.k === 1) m *= 1.25; if (id === 'timber' && pl.k === 1) m *= 0.8; if (id === 'wine' && pl.k === 2) m *= 0.8; return base * m; };
export { JOBS, hash, rnd };
/** Something somebody in the street needs doing. at: who or where it leads. n: how many, got: how many so far. */
export interface Errand { id: number; k: 'letter' | 'bring' | 'lost' | 'hens' | 'talk' | 'afar' | 'brawl' | 'shift' | 'lend' | 'meal'; by: number; p: number; to?: number; tp?: number; g?: number; n?: number; got?: number; coin: number; till: number; ready?: 1 }
