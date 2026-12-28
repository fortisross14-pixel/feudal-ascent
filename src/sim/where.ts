/** Where everybody is. One person, one place, at every hour: the street and the rooms both read it from here. */
import type { Bld } from './defs.ts';
import { hash } from './rng.ts';
import { postAt } from './lots.ts';
import { KEEP, S, SE, age, bldsOf, homeHere, lodging, lordOf, me, mine, people, topOff, type Person } from './game.ts';
/** When a house shuts its door. The rest never quite close. */
const SHUT: Partial<Record<Bld, number>> = { market: 21, tailor: 21, smithy: 21, workshop: 21, guild: 21, bank: 21, hall: 21, library: 21, farm: 21, mill: 21, docks: 21, mine: 21, smelter: 21, furnisher: 21, outfitter: 21, stables: 21, court: 21, chapel: 21, cathedral: 21, yard: 21 };
export const shutAt = (b: string) => SHUT[b as Bld] ?? 99;
export const isOpen = (b: string, t = S.D.hr) => t < shutAt(b);
/** The day in five parts. People stay put within one. */
export const part = (t = S.D.hr) => (t < 11 ? 0 : t < 16 ? 1 : t < 21 ? 2 : t < 24 ? 3 : 4);
const memo = new Map<number, { k: string; m: Map<Bld, number> }>(); let from: object | null = null;
/** Who runs each house here. Nobody runs two. */
export function posts(at = me().at): Map<Bld, number> {
  if (from !== S.P) { from = S.P; memo.clear(); } const k = `${S.day}|${S.me}|${me().sp}|${S.D?.caps.length}`, old = memo.get(at); if (old?.k === k) { let ok = true; for (const id of old.m.values()) { const p = S.P[id]; if (!p || p.d !== undefined || p.at !== at) ok = false; } if (ok) return old.m; }
  const L: Person[] = []; for (const id in S.P) { const p = S.P[id]; if (p.d === undefined && p.at === at) L.push(p); } const m = new Map<Bld, number>(), used = new Set<number>(), B = bldsOf(at), l = S.L[at];
  const F = L.filter(p => p.id !== S.me && !postAt(p) && !mine(p) && p.sp !== S.me && age(p) > 15 && !S.D.caps.some(c => c.id === p.id)).sort((a, b) => (topOff(a) ? 1 : 0) - (topOff(b) ? 1 : 0) || a.id - b.id), take = (b: Bld, p?: Person) => { if (p && !m.has(b) && !used.has(p.id)) { m.set(b, p.id); used.add(p.id); } };
  if (B.includes('court')) { const o = lordOf(l); if (o && o.at === at && F.includes(o)) take('court', o); }
  for (let i = 0; i < 3; i++) for (const b of B) { const r = KEEP[b]?.[i]; if (r && !m.has(b)) take(b, F.find(p => p.role === r && !used.has(p.id))); }
  for (const b of B) if (!m.has(b) && KEEP[b]) take(b, F.filter(p => !used.has(p.id) && !topOff(p) && p.st < 2 && age(p) < 75).sort((a, c) => hash(a.id, b.length) - hash(c.id, b.length))[0]);
  memo.set(at, { k, m }); return m;
}
export const forget = () => memo.clear();
/** The house somebody runs here, if any. */
export const postOf = (p: Person): Bld | undefined => { for (const [b, id] of posts(p.at)) if (id === p.id) return b; return undefined; };
/** Somebody an errand depends on waits outside, unless they have a counter to mind. Set by the interface. */
export const waiting = { v: new Set<number>() };
/** A building, 'home' (your own house), 'h:' and a family, or 'street'. */
export function whereIs(p: Person): string {
  const t = S.D.hr, B = bldsOf(p.at), post = postOf(p), q = part(t), r = hash(p.id, S.day * 5 + q), r2 = hash(p.id, S.day * 7 + q + 3), wife = p.id === me().sp && S.D.nest !== -1, let_ = p.at === me().at ? lodging() : undefined, own = (mine(p) || wife) && homeHere() && homeHere()!.p === p.at ? 'home' : wife && let_ ? (let_.k ? 'let' : 'room') : '', home = own || (mine(p) || wife ? 'street' : 'h:' + p.h), inn = B.includes('tavern') ? 'tavern' : 'street';
  if (t >= 7 && t < 19 && postAt(p)) return 'street'; if (post && isOpen(post, t)) return post; if (waiting.v.has(p.id) && !own) return 'street'; if (q === 4) return r < 0.07 && age(p) > 20 ? inn : home;
  if (age(p) < 14) return q < 3 && age(p) > 4 && r < 0.62 ? 'street' : home; if (q === 3) return r < 0.34 && age(p) > 16 ? inn : r < 0.5 ? 'street' : home;
  const work = B.filter(b => (KEEP[b] ?? []).includes(p.role) && isOpen(b, t)), noble = p.st === 2 && B.includes('court'); if (own) return r < 0.5 ? own : 'street'; if (noble) return r < 0.55 ? 'court' : r < 0.85 ? 'street' : home;
  if (work.length && r < 0.36) return work[Math.floor(r2 * work.length)]; if (r < 0.8) return 'street'; if (r < 0.89) return q > 0 || r < 0.84 ? inn : home; if (r < 0.93) { const c = B.find(b => b === 'chapel' || b === 'cathedral'); if (c) return c; } return r < 0.96 && B.includes('market') ? 'market' : home;
}
/** Everybody in one house or in the street, right now. */
export const inside = (id: string, at = me().at) => people().filter(p => p.at === at && p.id !== S.me && !S.D.caps.some(c => c.id === p.id) && whereIs(p) === id);
