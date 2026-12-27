/** Townsfolk: the many who live here and have no name in your story. They fill the street and know the gossip. */
import { S, SE, type Person } from '../sim/game.ts';
import { face } from '../sim/world.ts';
import { hash, seed, seedNow } from '../sim/rng.ts';
const ROLES: Record<string, string[]> = { city: ['merchant', 'maker', 'clerk', 'tailor', 'keeper', 'farmer', 'monk', 'guard', 'lady'], town: ['farmer', 'maker', 'merchant', 'tailor', 'keeper', 'smith', 'groom'], port: ['sailor', 'sailor', 'merchant', 'maker', 'keeper'], village: ['farmer', 'farmer', 'maker', 'keeper'], castle: ['guard', 'groom', 'clerk', 'maker', 'farmer'], fortress: ['guard', 'guard', 'smith', 'groom'], abbey: ['monk', 'monk', 'farmer', 'healer'], mine: ['miner', 'miner', 'smith', 'keeper'] };
/** How many people a street of each kind should feel like it holds, by part of the day. */
export const bustle = (t: string, q: number) => Math.round(({ city: 19, town: 15, port: 15, village: 9, castle: 11, fortress: 8, abbey: 7, mine: 9 }[t] ?? 9) * [0.9, 1, 0.9, 0.35, 0.1][q]);
const kept = new Map<string, Person>();
export const isPasser = (p: Person) => p.id < 0;
/** The same stranger every time for the same place, season and number. */
export function passer(i: number, at: number, role?: string): Person {
  const k = `${at}|${SE()}|${i}|${role ?? ''}`, old = kept.get(k); if (old) return old; if (kept.size > 160) kept.clear();
  const L = S.L[at], R = ROLES[L.t] ?? ROLES.town, s = at * 97 + i + SE() * 13, f = hash(s, 1) < 0.5, r = role ?? R[Math.floor(hash(s, 2) * R.length)], fm = f && ['guard', 'miner', 'sailor', 'smith', 'groom'].includes(r) ? 'maker' : !f && r === 'lady' ? 'merchant' : r, kid = !role && hash(s, 3) < 0.14, hs = Object.keys(S.H);
  const was = seedNow(); seed(s * 7919 + 11); // strangers must not stir the dice the world rolls
  const p: Person = { id: -1000 - s, n: 'Passer-by', h: +hs[s % hs.length], f, b: SE() - Math.round((kid ? 5 + hash(s, 4) * 7 : 19 + hash(s, 4) * 46) * 4), at, k: L.k0, sk: [], tal: [], str: 10, cha: 10, hp: 90, pre: 0, mo: -1, fa: -1, sp: -1, kids: [], role: fm, off: [], rel: 0, love: 0, tmp: 0, st: 0, look: face(L.k0, f) };
  seed(was); kept.set(k, p); return p;
}
