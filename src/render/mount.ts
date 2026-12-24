/** Horses, from the old nag to the barded destrier. */
import * as THREE from 'three';
import { Build, palette } from './kit.ts';
import { B } from './mat.ts';
const COAT: Record<string, [number, number, number]> = { nag: [0x9a7a5a, 0x5a4636, 0x8a6a4a], palfrey: [0xc9a878, 0xf0e4d0, 0xb8966a], charger: [0x6a3f28, 0x231815, 0x5a3422], destrier: [0x3a3238, 0x1a1618, 0x2e282e] };
const cache = new Map<string, THREE.BufferGeometry>();
export function mountParts(id: string, H: { c1: number; c2: number }, coat?: number): THREE.BufferGeometry {
  const key = id + H.c1 + H.c2 + (coat ?? ''); let g = cache.get(key); if (g) return g; const c = COAT[id] ?? COAT.palfrey, b = new Build(), p = palette({ c1: coat ?? c[0], c2: c[1], c3: coat ?? c[2], team: H.c1, team2: H.c2, cloth: H.c1, cloth2: H.c2 });
  b.bone = 0; b.push().add('horse', p).add('horse_saddle', p); if (id === 'charger' || id === 'destrier') b.add('horse_cloth', p); b.pop(); b.bone = B.neck; b.add('horse_neck', p); if (id === 'destrier') b.add('chanfron', p);
  for (const [bn, n, x, z] of [[B.hFR, 'horse_fore', 0.15, 0.5], [B.hFL, 'horse_fore', -0.15, 0.5], [B.hBR, 'horse_hind', 0.15, -0.53], [B.hBL, 'horse_hind', -0.15, -0.53]] as const) { b.bone = bn; b.put(n, p, x, 0, z); }
  g = b.geo(0.08); cache.set(key, g); (g as any).keep = 1; return g;
}
/** Legs and neck at a walk, a canter, or standing. */
export function gait(P: Float32Array, t: number, k: number, seed = 0) { P.fill(0); P[13] = 1; const w = t * (6 + k * 6) + seed, a = 0.12 + k * 0.62; if (k > 0.02) { P[8] = Math.sin(w) * a; P[9] = Math.sin(w + 0.7) * a; P[10] = Math.sin(w + 3.1) * a; P[11] = Math.sin(w + 3.8) * a; P[3] = 0.1 + Math.sin(w + 1) * 0.1 * k; } else P[3] = 0.06 + Math.sin(t * 0.8 + seed) * 0.08; return Math.abs(Math.sin(w * 0.5)) * 0.1 * k; }
