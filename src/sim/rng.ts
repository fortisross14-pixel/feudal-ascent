/** One seeded stream of chance, so a save resumes exactly where it stopped. */
let s = 1;
export const seed = (n: number) => { s = n >>> 0 || 1; };
export const seedNow = () => s;
/** Roll some dice that belong to one thing only: the same number always gives the same rolls, and the story's own stream does not move. */
export function apart<T>(n: number, f: () => T): T { const was = s; seed(Math.imul(n ^ 0x5bd1e995, 0x9e3779b1)); rnd(); try { return f(); } finally { s = was; } }
export function rnd(): number { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const rf = (a: number, b: number) => a + rnd() * (b - a);
export const ri = (a: number, b: number) => Math.floor(rf(a, b + 1));
export const chance = (p: number) => rnd() < p;
export const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
export const bell = (m: number, d: number) => m + d * (rnd() + rnd() + rnd() - 1.5) * 1.6;
export function best<T>(a: readonly T[], f: (x: T) => number): T | undefined { let b: T | undefined, v = -Infinity; for (const x of a) { const q = f(x); if (q > v) { v = q; b = x; } } return b; }
export const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
/** Chance that belongs to looks and layouts, not to the story. */
export const hash = (n: number, k = 0) => { let t = (n * 374761393 + k * 668265263) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
