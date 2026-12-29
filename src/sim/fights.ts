/** Rules of the four contests. The scenes only draw what happens here, so a skilled hand and a lucky one are judged alike. */
import { TALK, TASTE, type Skill } from './defs.ts';
import { chance, clamp, pick, rf, rnd } from './rng.ts';
export interface Fighter { n: string; sk: number; str: number; df: number; hp: number; max: number; id: number }
export type Move = 'strike' | 'feint' | 'guard';
export const BEATS: Record<Move, Move> = { strike: 'feint', feint: 'guard', guard: 'strike' };
const MV: Move[] = ['strike', 'feint', 'guard'];
export const fighter = (n: string, sk: number, str: number, df: number, hp: number, id = -1): Fighter => { const max = Math.round(60 + hp * 0.4); return { n, sk, str, df, hp: max, max, id }; };
/** What only some people can do, once a fight. */
export type Trick = 'flurry' | 'dare';
export interface Duel { /** Tricks you still have. */ tr?: Trick[]; /** Dared: their next move is plain. */ sure?: 1; a: Fighter; b: Fighter; next: Move; hint: Move | null; turn: number; lastA?: Move }
/** You read your opponent as well as your sword arm allows. The hint can be wrong. */
export function plan(d: Duel) { const w = d.b.sk / 200, c = d.lastA ? (MV.find(m => BEATS[m] === d.lastA) as Move) : null; d.next = c && chance(w) ? c : pick(MV); const see = clamp(0.4 + d.a.sk / 130 - d.b.sk / 260, 0.34, 0.95), r = rnd(); d.hint = r < see ? d.next : r < see + 0.18 ? null : pick(MV); }
export const newDuel = (a: Fighter, b: Fighter): Duel => { const d: Duel = { a, b, next: 'strike', hint: null, turn: 0 }; plan(d); return d; };
const blow = (x: Fighter, y: Fighter) => Math.max(3, Math.round(25 * (0.6 + x.str / 28) * (0.6 + x.sk / 85) * rf(0.8, 1.2) / (1 + y.df / 34)));
export interface Round { a: Move; b: Move; dmgA: number; dmgB: number; note: string; end: 0 | 1 | -1 }
export function duelMove(d: Duel, m: Move): Round {
  const f = d.next; let dmgA = 0, dmgB = 0, note = '';
  if (m === f) { if (m === 'guard') { d.a.hp = Math.min(d.a.max, d.a.hp + 3); d.b.hp = Math.min(d.b.max, d.b.hp + 3); note = 'You circle each other'; } else { dmgA = Math.round(blow(d.b, d.a) * 0.5); dmgB = Math.round(blow(d.a, d.b) * 0.5); note = 'Steel meets steel'; } }
  else if (BEATS[m] === f) { const save = clamp((d.b.sk - d.a.sk) / 130, 0, 0.5); if (chance(save)) note = 'A brilliant parry saves them'; else { dmgB = blow(d.a, d.b); note = m === 'strike' ? 'You cut through the feint' : m === 'feint' ? 'You slip past the guard' : 'You turn the blow and answer'; } }
  else { const save = clamp((d.a.sk - d.b.sk) / 130, 0, 0.5); if (chance(save)) note = 'Your training saves you'; else { dmgA = blow(d.b, d.a); note = f === 'strike' ? 'Caught mid-feint' : f === 'feint' ? 'The feint fools you' : 'Your blow is turned'; } }
  d.a.hp = Math.max(0, d.a.hp - dmgA); d.b.hp = Math.max(0, d.b.hp - dmgB); d.lastA = m; d.turn++; d.sure = undefined; const end = d.b.hp <= 0 ? 1 : d.a.hp <= 0 ? -1 : 0; if (!end) plan(d); return { a: m, b: f, dmgA, dmgB, note, end };
}
/** Two quick blows they cannot stop; or a dare, after which you see exactly what comes. */
export function trick(d: Duel, t: Trick): Round | null {
  d.tr = d.tr?.filter(x => x !== t); if (t === 'dare') { d.hint = d.next; d.sure = 1; return null; }
  const b = d.next, dmgB = Math.round(blow(d.a, d.b) * 1.5), dmgA = b === 'strike' ? Math.round(blow(d.b, d.a) * 0.5) : 0; d.a.hp = Math.max(0, d.a.hp - dmgA); d.b.hp = Math.max(0, d.b.hp - dmgB); d.lastA = 'strike'; d.turn++; const end = d.b.hp <= 0 ? 1 : d.a.hp <= 0 ? -1 : 0; if (!end) plan(d); return { a: 'strike', b, dmgA, dmgB, note: dmgA ? 'Two blows for their one' : 'Two quick blows, and they stop neither', end };
}
export const autoDuel = (d: Duel): boolean => { for (let i = 0; i < 60; i++) { if (d.tr?.includes('flurry') && i > 0) { const r = trick(d, 'flurry')!; if (r.end) return r.end > 0; continue; } if (d.tr?.includes('dare') && !d.hint) trick(d, 'dare'); const m = d.hint ? MV.find(q => BEATS[q] === d.hint)! : pick(MV), r = duelMove(d, m); if (r.end) return r.end > 0; } return d.a.hp > d.b.hp; };
// ── the lists. aim is 0..1, how close to the centre you struck
export interface Joust { /** One bad aim may be taken back. */ again?: 1; me: Fighter; foe: Fighter; pass: number; a: number; b: number }
export function tilt(j: Joust, aim: number): { a: number; b: number; note: string; down: 0 | 1 | -1 } {
  const q = (f: Fighter, x: number) => x * (0.45 + f.sk / 130) * rf(0.85, 1.12) + f.str / 160, x = q(j.me, aim), y = q(j.foe, rf(0.35, 0.98)), s = (v: number) => (v > 0.95 ? 3 : v > 0.68 ? 2 : v > 0.42 ? 1 : 0); let a = s(x), b = s(y), down: 0 | 1 | -1 = 0;
  if (a === 3 && x > y + 0.12) { down = 1; } else if (b === 3 && y > x + 0.2) down = -1; j.pass++; j.a += a; j.b += b; return { a, b, down, note: down > 0 ? 'Unhorsed! The crowd roars' : down < 0 ? 'You are thrown from the saddle' : a > b ? ['', 'A clean touch', 'Your lance shatters', 'A perfect strike'][a] : a === b ? (a ? 'Both lances break' : 'Both miss') : 'They strike the better blow' };
}
export const joustOver = (j: Joust, down: number) => down !== 0 || (j.pass >= 3 && j.a !== j.b) || j.pass >= 5;
// ── the field
export type Plan = 'wall' | 'charge' | 'flank' | 'volley';
export const PLAN: Record<Plan, { n: string; d: string; good: string }> = { wall: { n: 'Shield wall', d: 'Hold and let them break', good: 'Stops a charge' }, charge: { n: 'Charge', d: 'Everything, straight ahead', good: 'Rides down archers' }, flank: { n: 'Flank', d: 'Round the side, quietly', good: 'Turns a shield wall' }, volley: { n: 'Volley', d: 'Arrows until dusk', good: 'Thins a flanking force' } };
const PB: Record<Plan, Plan> = { wall: 'charge', charge: 'volley', volley: 'flank', flank: 'wall' }, PL = Object.keys(PLAN) as Plan[];
export interface Battle { a: number; b: number; a0: number; b0: number; ca: number; cb: number; qa: number; qb: number; ph: number; next: Plan; hint: Plan | null; ground: Plan; na: string; nb: string; /** What you brought most of, how you spent the night, who rides beside you, and whether you turned back. */ kit?: Plan; night?: string; /** A marshal who knows the trade: your scouts are wrong more often, and he answers a plan you use twice. */ sly?: 1; last?: Plan; /** A second thing done in the night, whether they can be called back, and whether the ground is yours to choose. */ night2?: string; rally?: 1; pickG?: 1; two?: 1; cap?: number; fled?: boolean }
export function newBattle(a: number, b: number, ca: number, cb: number, na: string, nb: string, qa = 1, qb = 1): Battle { const f: Battle = { a: Math.round(a), b: Math.round(b), a0: Math.round(a), b0: Math.round(b), ca, cb, qa, qb, ph: 0, next: 'wall', hint: null, ground: pick(PL), na, nb }; scout(f); return f; }
export function scout(f: Battle) { f.next = f.sly && f.last && rnd() < 0.45 ? counter(f.last) : pick(PL); const r = rnd(), s = clamp((f.sly ? 0.12 : 0.3) + f.ca / (f.sly ? 260 : 120) + (f.night === 'scout' || f.night2 === 'scout' ? 0.3 : 0), 0.3, 0.95); f.hint = r < s ? f.next : r < s + 0.25 ? null : pick(PL); }
export const GROUND: Record<Plan, string> = { wall: 'A narrow ford: good for a wall', charge: 'Open meadow: good for a charge', flank: 'Woods on the left: good for flanking', volley: 'High ground: good for archers' };
export function battlePhase(f: Battle, m: Plan): { a: Plan; b: Plan; la: number; lb: number; note: string; end: 0 | 1 | -1 } {
  const e = f.next, k = (x: Plan, y: Plan) => (PB[x] === y ? 1.5 : PB[y] === x ? 0.68 : 1), x = f.a * f.qa * (0.55 + f.ca / 90) * k(m, e) * (f.ground === m ? 1.2 : 1) * (f.kit ? (f.kit === m ? 1.18 : 0.98) : 1) * rf(0.88, 1.14), y = f.b * f.qb * (0.55 + f.cb / 90) * k(e, m) * (f.ground === e ? 1.2 : 1) * rf(0.88, 1.14);
  const la = Math.min(f.a, Math.round(f.a * clamp(0.24 * (y / x), 0.05, 0.62) * (f.night === 'dig' || f.night2 === 'dig' ? 0.78 : 1))), lb = Math.min(f.b, Math.round(f.b * clamp(0.24 * (x / y), 0.05, 0.62))); f.a -= la; f.b -= lb; f.ph++; f.last = m;
  const ra = f.a / f.a0, rb = f.b / f.b0, end = f.b < 1 || (rb < 0.34 && ra > rb) || (f.ph >= 3 && f.a * f.qa * ra >= f.b * f.qb * rb) ? 1 : f.a < 1 || ra < 0.3 || f.ph >= 3 ? -1 : 0; const note = PB[m] === e ? `${PLAN[m].n} beats ${PLAN[e].n.toLowerCase()}` : PB[e] === m ? `${PLAN[e].n} beats ${PLAN[m].n.toLowerCase()}` : 'The lines grind together'; if (!end) scout(f); return { a: m, b: e, la, lb, note, end };
}
export const NIGHTS: Record<string, { n: string; d: string; i: string }> = { feed: { n: 'A hot meal for all', d: 'They fight harder', i: 'dining' }, scout: { n: 'Send out scouts', d: 'You read their plans better', i: 'eye' }, dig: { n: 'Dig and carry stakes', d: 'You lose a fifth fewer', i: 'wall' }, talk: { n: 'Walk among the fires', d: 'As good as your command', i: 'talk' } };
export const feedCost = (f: Battle) => Math.max(4, Math.round(f.a0 * 0.25));
/** The evening before: what to bring, how to spend the night, and who rides beside you. */
export function prepare(f: Battle, kit: Plan, night: string, cap?: { id: number; cmd: number }, night2?: string) { f.kit = kit; f.night = night; f.night2 = night2; const has = (n: string) => night === n || night2 === n; if (has('feed')) f.qa *= 1.08; if (has('talk')) f.qa *= 1 + f.ca / 900; if (cap) { f.cap = cap.id; f.ca = clamp(f.ca + cap.cmd / 7); } scout(f); }
/** Call them back, once: a third of the fallen were only lying down. */
export const rally = (f: Battle) => { f.rally = undefined; const n = Math.round((f.a0 - f.a) * 0.34); f.a += n; return n; };
/** Turn round while there is still something to turn round with. */
export const retreat = (f: Battle) => { f.fled = true; f.a = Math.max(1, Math.round(f.a * 0.94)); };
export const pull = (p: Parley, l: Lever) => { l.used = true; l.run(); p.got += Math.round(l.gain); return p.got >= p.goal; };
export const autoBattle = (f: Battle): boolean => { for (let i = 0; i < 6; i++) { const m = f.hint ? PL.find(p => PB[p] === f.hint)! : f.ground, r = battlePhase(f, m); if (r.end) return r.end > 0; } return false; };
export const counter = (p: Plan) => PL.find(q => PB[q] === p)!;
// ── words
export interface Lever { n: string; sub: string; ic: string; gain: number; run: () => void; no?: string; used?: boolean }
export interface Parley { /** Sworn by the Lantern. */ oath?: 1; lev?: Lever[]; id: number; n: string; tmp: number; goal: number; got: number; left: number; used: number[]; sk: Record<string, number>; charm: number; about: string }
export const newParley = (id: number, n: string, tmp: number, goal: number, sk: (s: Skill) => number, charm: number, about: string): Parley => ({ id, n, tmp, goal: Math.round(clamp(goal, 35, 400)), got: 0, left: 5, used: [0, 0, 0, 0], sk: Object.fromEntries(TALK.map(t => [t.id, sk(t.s)])), charm, about });
export const expectTalk = (p: Parley, i: number) => 22 * TASTE[p.tmp][i] * (0.55 + p.sk[TALK[i].id] / 80) * (0.8 + 1.7 * p.charm / (p.charm + 60)) * [1, 0.62, 0.38, 0.25, 0.2][p.used[i]];
const LINES: string[][][] = [[['smile', 'You flatter well.'], ['frown', 'I have heard sweeter.']], [['smile', 'That is... sound.'], ['frown', 'Do not lecture me.']], [['smile', 'Now we are talking.'], ['frown', 'You think me for sale?']], [['smile', 'I see I have little choice.'], ['frown', 'Threats? Here?']]];
export function speak(p: Parley, i: number): { gain: number; good: boolean; say: string; end: 0 | 1 | -1 } { const g = Math.round(expectTalk(p, i) * rf(0.82, 1.2)), good = TASTE[p.tmp][i] >= 1; p.used[i]++; p.got += g; p.left--; if (TASTE[p.tmp][i] < 0.55) p.left--; return { gain: g, good, say: LINES[i][good ? 0 : 1][1], end: p.got >= p.goal ? 1 : p.left <= 0 ? -1 : 0 }; }
export const autoTalk = (p: Parley): boolean => { for (let i = 0; i < 6; i++) { let b = 0, v = -1; for (let k = 0; k < 4; k++) { const e = expectTalk(p, k); if (e > v) { v = e; b = k; } } const r = speak(p, b); if (r.end) return r.end > 0; } return false; };
export { MV, PL };
