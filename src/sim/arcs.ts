/** Stories in several steps. A tale is only data: who is in it, and what each step asks. This file casts it, moves it along, and closes it kindly when somebody dies or time runs out. */
import { apart, chance, clamp, hash, ri } from './rng.ts';
import { S, age, like, live, me, mine, people, say, topOff, trust, type Person, type R } from './game.ts';
import type { Skill } from './defs.ts';
import { recall } from './memory.ts';
import { TALES } from './tales.ts';
/** A tale being lived. st: the step, c: who plays whom, p: where it happens, d0/d: the day it began and the day this step began, b: a count when the step began, ok: you said yes. */
export interface Arc { id: string; st: string; c: Record<string, number>; p: number; d0: number; d: number; b: number; ok?: 1; f?: Record<string, number> }
export class Ctx {
  a: Arc; constructor(a: Arc) { this.a = a; }
  p(r: string): Person { return S.P[this.a.c[r]]; }
  n(r: string) { return this.p(r)?.n ?? 'nobody'; }
  /** Good or bad feeling: friendship, then trust. */
  feel(r: string, l: number, t = 0) { const p = this.p(r); if (p) { like(p, l); if (t) trust(p, t); } }
  /** They will remember this. */
  mem(r: string, k: string) { const p = this.p(r); if (p) recall(p, k); }
  flag(k: string, v = 1) { (this.a.f ??= {})[k] = v; }
  has(k: string) { return this.a.f?.[k] ?? 0; }
}
export interface Opt { n: string; s?: string | ((x: Ctx) => string); ic?: string; no?: (x: Ctx) => string | undefined; f?: (x: Ctx) => R | void; to: string; /** When it can go wrong: how likely it is to go right, which skill it leans on, and what happens if not. The story then goes to `to!` if there is such a step. */ odds?: () => number; skill?: Skill; miss?: (x: Ctx) => R | void }
export interface Where { b?: string; spot?: string; p?: number; out?: 1 }
export interface See { k: 'see'; who: string; n: (x: Ctx) => string; say: (x: Ctx) => string; o: Opt[]; days?: number; late?: string }
export interface Do { k: 'do'; n: (x: Ctx) => string; d: (x: Ctx) => string; /** Counts up from where it stood when the step began; or, with `abs`, from nothing. */ c: (x: Ctx) => number; need: number; abs?: 1; aim?: (x: Ctx) => Where; then?: (x: Ctx) => void; to: string; days?: number; late?: string }
export interface Rest { k: 'wait'; n: (x: Ctx) => string; days: number; to: string }
export type Stage = See | Do | Rest;
export interface Tale { id: string; n: string; i: string; /** What it is about, for the journal. */ d: string; who: Record<string, (x: Ctx) => Person | undefined>; when?: () => boolean; w: number; /** Only by hand, never by chance. */ hand?: 1; /** Days before it may be told again; missing, once in a family. */ again?: number; at: Record<string, Stage>; /** What is written in the chronicle, by the name of the ending. */ ends: Record<string, (x: Ctx) => string> }
export const TALE = () => Object.fromEntries(TALES.map(t => [t.id, t])) as Record<string, Tale>;
let index: Record<string, Tale> | null = null; const tale = (id: string) => (index ??= TALE())[id];
export const arcs = () => (S.D.arcs ??= []);
export const taleOf = (a: Arc) => tale(a.id);
export const stageOf = (a: Arc): Stage | undefined => tale(a.id)?.at[a.st];
export const ctx = (a: Arc) => new Ctx(a);
/** How likely it looks, in words. */
export const oddsOf = (o: Opt) => { if (!o.odds) return ''; const v = o.odds(); return v > 0.85 ? 'almost certain' : v > 0.65 ? 'a good chance' : v > 0.45 ? 'an even chance' : v > 0.25 ? 'a long shot' : 'very unlikely'; };
/** People who could carry a part: grown, near, not family, nobody's lord. */
export const folkAt = (p: number, ok: (q: Person) => boolean = () => true) => people().filter(q => q.at === p && q.id !== S.me && !mine(q) && q.id !== me().sp && age(q) > 17 && age(q) < 72 && !S.D.caps.some(c => c.id === q.id) && ok(q)).sort((a, b) => b.rel * 0.3 + hash(b.id, S.day) * 40 - a.rel * 0.3 - hash(a.id, S.day) * 40);
/** Find people for every part. Nobody plays two. */
export function castOf(t: Tale, p: number, c: Record<string, number> = {}): Record<string, number> | null { const a: Arc = { id: t.id, st: 'a', c: { ...c }, p, d0: S.day, d: S.day, b: 0 }, x = new Ctx(a); for (const r in t.who) { if (live(a.c[r] ?? -1)) continue; const q = t.who[r](x); if (!q) return null; a.c[r] = q.id; } return a.c; }
const enter = (a: Arc, st: string) => { a.st = st; a.d = S.day; const s = stageOf(a); a.b = s?.k === 'do' && !s.abs ? s.c(new Ctx(a)) : 0; };
/** Set a tale going here. */
export function begin_(id: string, c: Record<string, number> = {}, p = me().at): Arc | null { const t = tale(id), k = castOf(t, p, c); if (!k) return null; const a: Arc = { id, st: 'a', c: k, p, d0: S.day, d: S.day, b: 0 }; arcs().push(a); enter(a, 'a'); return a; }
export function close_(a: Arc, end = '') { const hm = a.f?.hm, mv = live(a.c.m ?? -1); if (hm !== undefined && mv && !topOff(mv)) mv.at = hm; S.D.arcs = arcs().filter(x => x !== a); if (S.D.track === 'arc:' + a.id) S.D.track = undefined; (S.D.told ??= {})[a.id] = S.day; const t = tale(a.id), w = t?.ends[end]; if (w) say(w(new Ctx(a)), t.i, { me: 1, big: 1 }); }
/** Go to a step, or to an ending. */
function move(a: Arc, to: string) { if (tale(a.id).at[to]) enter(a, to); else close_(a, to); }
export const accepted = () => arcs().filter(a => a.ok || tale(a.id)?.hand);
/** What is waiting to be said, by this person. */
export const seeing = (p: Person) => arcs().find(a => { const s = stageOf(a); return s?.k === 'see' && a.c[s.who] === p.id; });
export function choose(a: Arc, i: number): R { const s = stageOf(a); if (s?.k !== 'see') return {}; const o = s.o[i], x = new Ctx(a), who = x.p(s.who); if (o.no?.(x)) return { t: o.no(x), bad: 1 }; S.D.stat.talk = (S.D.stat.talk ?? 0) + 1; if (who) who.met = 1; if (o.to !== 'no') a.ok = 1; const down = tale(a.id).at[o.to + '!'] || tale(a.id).ends[o.to + '!'] ? o.to + '!' : o.to; if (o.odds && !chance(o.odds())) { const r = o.miss?.(x) ?? {}; move(a, down); return { ...r, bad: 1 }; } const r = o.f?.(x) ?? {}; if (r.scene) { const d = r.scene.done; r.scene.done = w => { const q = d(w); move(a, w ? o.to : down); return q; }; return r; } move(a, o.to); return r.t ? r : { t: undefined, i: 'talk' }; }
export const progress = (a: Arc): number => { const s = stageOf(a); return s?.k === 'do' ? clamp((s.c(new Ctx(a)) - a.b) / s.need, 0, 1) : s?.k === 'wait' ? clamp((S.day - a.d) / s.days, 0, 1) : 0.5; };
export const countOf = (a: Arc) => { const s = stageOf(a); return s?.k === 'do' && s.need > 1 ? `${Math.max(0, Math.min(s.need, Math.floor(s.c(new Ctx(a)) - a.b)))} of ${s.need}` : ''; };
/** Days left before this step lapses, or −1. */
export const leftOf = (a: Arc) => { const s = stageOf(a); return s && s.k !== 'wait' && s.days ? Math.max(0, s.days - (S.day - a.d)) : -1; };
/** Notice what has been done. Returns the tales that moved. */
export function stir(): Arc[] { const o: Arc[] = []; for (const a of [...arcs()]) { const s = stageOf(a); if (!s) { close_(a); continue; } if (s.k === 'do' && progress(a) >= 1) { s.then?.(new Ctx(a)); move(a, s.to); o.push(a); } } return o; }
/** Once a day: deadlines, waits, deaths, and sometimes a new story at your door. */
export function arcsDay() {
  for (const a of [...arcs()]) { const t = tale(a.id), s = stageOf(a); if (!t || !s) { close_(a); continue; } const gone = Object.keys(a.c).filter(r => !live(a.c[r])); if (gone.length) { const x = new Ctx(a), names = gone.map(r => x.n(r)); for (const r of gone) { const q = t.who[r]?.(x); if (q) a.c[r] = q.id; } if (gone.some(r => !live(a.c[r]))) { if (a.ok) say(`${names[0]} is dead, and the matter of ${t.n.replace(/^The /, 'the ').replace(/^A /, 'a ')} dies too.`, 'tomb', { me: 1 }); close_(a); continue; } if (a.ok) say(`${names[0]} is dead. ${x.n(gone[0])} takes up the matter.`, 'tomb', { me: 1 }); }
    if (s.k === 'see') { const w = S.P[a.c[s.who]]; if (w.at !== a.p && !topOff(w) && a.ok && !w.tr) w.at = a.p; else a.p = w.at; if (!a.ok && S.day - a.d0 > (t.hand ? 60 : 12)) { close_(a); delete S.D.told![a.id]; continue; } }
    if (s.k === 'wait' && S.day - a.d >= s.days) move(a, s.to); else if (s.k !== 'wait' && s.days && a.ok && S.day - a.d >= s.days) move(a, s.late ?? 'late'); }
  if (S.D.tut === undefined && age(me()) >= 16 && arcs().length < 3 && S.day - (S.D.lastTale ?? -9) >= 2) apart(S.day * 7001 + S.me, () => { if (!chance(0.4)) return; const L = TALES.filter(t => !t.hand && !arcs().some(a => a.id === t.id) && (S.D.told?.[t.id] === undefined || (t.again && S.day - S.D.told[t.id] > t.again)) && (!t.when || t.when())).map(t => ({ t, c: castOf(t, me().at) })).filter(x => x.c); if (!L.length) return; let k = ri(1, L.reduce((q, x) => q + x.t.w, 0)); const g = L.find(x => (k -= x.t.w) <= 0) ?? L[0]; if (begin_(g.t.id, g.c!)) S.D.lastTale = S.day; });
}
