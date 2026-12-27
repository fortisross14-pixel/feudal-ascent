/** People: a look (body, head, hair, clothes, arms) becomes one mesh on the shared rig. */
import * as THREE from 'three';
import { B, JOINTS, type Pose } from './mat.ts';
import { Build, hasPart, matNo, palette, type Paint } from './kit.ts';
import { BODY } from './fit.gen.ts';
import { CHIN, body, front, grip, head, limb, paint, strap, trunk, wear } from './fit.ts';
export interface Look {
  /** 0 is a child's frame; 1 to 4 are men, 5 to 8 women, as in BODY. */ body: number; /** m1 to m9, w1 to w9. */ head: string;
  f: boolean; skin: number; hair: string; hairC: number; beard?: string; iris: number; lip?: number; wrinkle?: boolean; scar?: boolean;
  /** Eye style 0 to 4, brows, marks on the skin, and GENES from 0 to 99. */ eyes?: number; brow?: string; marks?: string[]; g?: number[];
  outfit: string; c1: number; c2: number; trim: number; team: number; team2: number; hat?: string; hatC?: number; cloak?: string; weapon?: string; shield?: string; quiver?: boolean; metal?: number;
}
/** Which sleeves and legs go with which outfit. */
export const OUT: Record<string, [string, string]> = {
  rags: ['roll', 'wrap'], tunic: ['plain', 'hose'], apron: ['roll', 'hose'], doublet: ['puff', 'boots'], coat: ['fur', 'boots'], robe: ['wide', 'hose'], habit: ['wide', 'wrap'], vest: ['wide', 'hose'],
  gambeson: ['plain', 'boots'], mail: ['mail', 'boots'], plate: ['plate', 'plate'], royal: ['wide', 'boots'], dress: ['plain', 'hose'], gown: ['bell', 'hose'], noble: ['bell', 'hose'], nun: ['wide', 'hose'],
};
/** Hats that hide the hair, and what still shows under them. */
const UNDER: Record<string, 'none' | 'trim' | 'all'> = { h_hood: 'none', h_great: 'none', h_basc: 'none', h_coifmail: 'none', h_wimple: 'none', h_coif: 'none', h_nasal: 'trim', h_kettle: 'trim', h_mitre: 'trim', h_cap: 'trim', h_chap: 'trim', h_straw: 'trim', h_hennin: 'trim', h_veil: 'trim', h_circlet: 'all', h_coronet: 'all', h_crown: 'trim' };
const cache = new Map<string, THREE.BufferGeometry>();
export function figure(l: Look): THREE.BufferGeometry {
  const key = JSON.stringify(l); let g = cache.get(key); if (g) return g;
  g = buildFigure(l).geo(0.07); cache.set(key, g); if (cache.size > 260) { const k = cache.keys().next().value!; cache.get(k)!.dispose(); cache.delete(k); } return g;
}
export const GENES = ['jaw', 'chin', 'cheek', 'len', 'eye', 'gap', 'tilt', 'brow', 'nose', 'noseL', 'mouth', 'mouthY', 'ears', 'girth'] as const;
/** Where the head sits on each body: chin and neck. The first is the child. */
const SEAT = [{ y: CHIN, z: -0.012, r: 0.058, c: 1.295 }, ...BODY.map(b => ({ y: b.y[5], z: b.nz, r: b.nr, c: b.y[4] }))];
// the rig learns each body's joints once
BODY.forEach((b, i) => { const o = (i + 1) * 6, J = b.J, thigh = b.J.hip[1] - b.J.kn[1], set = (k: number, a: number[]) => JOINTS[o + k].set(a[0], a[1], a[2]); set(0, J.sh); set(1, J.el); set(2, J.hip); set(3, J.kn); set(4, [0, Math.min(b.y[4], b.y[5]) - 0.02, b.nz]); set(5, [(i === 2 ? 0.09 : i === 6 ? 0.075 : i === 7 ? 0.035 : i === 0 || i === 4 ? -0.02 : 0.02), b.J.hip[1] / 0.8, thigh]); });
const EYE = [{ i: 1, lid: 0.1 }, { i: 1, lid: 0.3 }, { i: 1.16, lid: 0 }, { i: 0.95, lid: 0.42 }, { i: 1.06, lid: 0.18 }];
/** Eyes that can be any colour, set into the sculpted lids. */
function eyes(b: Build, l: Look, hn: string, pal: Float32Array, P: Paint) {
  const h = head(hn), [R, cx, cy, cz] = h.ball, [ex, ey, ew, eh] = h.eye, E = EYE[(l.eyes ?? 0) % 5], ir = Math.asin(Math.min(0.9, (Math.min(ew * 0.6, eh * 1.2) * E.i) / R)), SEG = 14, C = new THREE.Color(), lin = (c: number, k = 1): number[] => { C.set(c); return [C.r * k, C.g * k, C.b * k]; }, white = lin(0xf6f1e8), iris = lin(P.iris!), rim = lin(P.iris!, 0.45), dark = lin(0x17131a), lidC = lin(l.skin, 0.8), lash = l.f ? lin(0x1d1518) : lin(P.hair!, 0.55);
  const add = (p: number[], n: number[], c: number[]) => b.vert(p, n, c);
  for (const s of [1, -1]) {
    // ring by ring from the pupil out, and never wider than the opening between the lids; the last ring turns back behind them
    const rows: [number, number[]][] = [[0, dark], [ir * 0.5, dark], [ir * 0.52, iris], [ir * 0.86, iris], [ir * 0.98, rim], [ir * 1.02, white], [2, white], [3, white]]; let prev: number[] = [];
    rows.forEach(([a, c], k) => { const row: number[] = []; for (let j = 0; j < SEG; j++) { const t = (j / SEG) * TAU, ct = Math.cos(t), sn = Math.sin(t), lim = 1 / Math.hypot(ct / (ew * 1.05), sn / (eh * 1.12)), r = a >= 2 ? lim : Math.min(R * Math.sin(a), lim), x = r * ct, y = r * sn, z = Math.sqrt(Math.max(0, R * R - r * r)), up = 1 - 0.45 * Math.max(0, Math.min(1, y / eh)) ** 2; row.push(add([s * (ex + 0.0005) + x * (a >= 3 ? 1.03 : 1), ey + y * (a >= 3 ? 1.05 : 1), cz + z + 0.0008 - (a >= 3 ? 0.02 : 0)], [x / R, y / R, z / R], [c[0] * up, c[1] * up, c[2] * up])); } if (k) for (let j = 0; j < SEG; j++) { const q = (j + 1) % SEG; b.idx.push(prev[j], row[j], row[q], prev[j], row[q], prev[q]); } prev = row; });
    { const a = ir * 0.62, x0 = Math.sin(a) * 0.62, y0 = Math.sin(a) * 0.7, r = ir * 0.2, z0 = Math.sqrt(1 - x0 * x0 - y0 * y0), o = add([s * (ex + 0.0005) + x0 * R, ey + y0 * R, cz + z0 * R + 0.0022], [0, 0, 1], [1.5, 1.5, 1.5]); let q = -1, f0 = -1; for (let j = 0; j <= 6; j++) { const t = (j / 6) * TAU, i = j === 6 ? f0 : add([s * (ex + 0.0005) + (x0 + Math.cos(t) * r) * R, ey + (y0 + Math.sin(t) * r) * R, cz + z0 * R + 0.0022], [0, 0, 1], [1.5, 1.5, 1.5]); if (j) b.idx.push(o, q, i); else f0 = i; q = i; } }
    // the upper lid, let down as far as this person lets it, with its lashes along the edge
    const N = 9, H = eh * (1 - 1.7 * E.lid), zAt = (x: number, y: number, o: number) => { const d = R * R - (x - cx) ** 2 - (y - cy) ** 2; return Math.max(cz + Math.sqrt(Math.max(0, d)), front(h, x, y) - 0.004) + o; }; let p: number[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), t = Math.PI * (0.03 + 0.94 * u), x = ex + Math.cos(t) * ew * 1.04, arc = Math.sin(t), y = ey + H * arc - eh * 0.06, top = ey + eh * (0.35 + 0.95 * arc), th = (l.f ? 0.0034 : 0.0018) * (0.45 + 0.55 * arc) * (l.f ? 1 + 0.5 * Math.max(0, Math.cos(t)) : 1), fl = l.f && i < 2 ? (2 - i) * 0.0022 : 0;
      const row = [add([s * (x + fl * 1.4), y + fl, zAt(x, y, 0.0035)], [0, 0.2, 1], lash), add([s * (x + fl * 1.4), y + th + fl, zAt(x, y + th, 0.0042)], [0, 0.5, 0.9], lash), add([s * x, y + th * 0.9, zAt(x, y + th, 0.003)], [0, 0.45, 0.9], lidC), add([s * x, Math.max(y + th, top), zAt(x, top, 0.0008)], [0, 0.6, 0.8], lidC)];
      if (i) for (const k of [0, 2]) { const [q, r] = s > 0 ? [row, p] : [p, row]; b.idx.push(q[k], r[k], r[k + 1], q[k], r[k + 1], q[k + 1]); } p = row;
    }
  }
}
const TAU = Math.PI * 2;
export function buildFigure(l: Look): Build {
  const b = new Build(), s = l.f ? '_f' : '_m', G = GENES.map((_, i) => ((l.g?.[i] ?? 50) - 49.5) / 49.5), dark = new THREE.Color(l.skin).multiplyScalar(0.8).lerp(new THREE.Color(0xa8483c), l.f ? 0.42 : 0.16).getHex();
  const p: Paint = { skin: l.skin, hair: l.hairC, iris: l.iris, lip: l.lip ?? dark, cloth: l.c1, cloth2: l.c2, trim: l.trim, team: l.team, team2: l.team2, metal: l.metal ?? 0x9fa9b4 }, pal = palette(p), hp = l.hatC !== undefined ? palette({ ...p, cloth: l.hatC }) : pal;
  const [sl, lg] = OUT[l.outfit] ?? OUT.tunic, own = hasPart(l.outfit + s), out = own ? l.outfit + s : l.outfit + (l.f ? '_m' : '_f'), F = l.body ? body(l.body) : null, Z = l.body * 32, seat = SEAT[l.body];
  b.bone = Z; if (F) { b.warp = trunk(F, own ? l.f : !l.f, G[13] * 0.009); b.add(out, pal); if (l.cloak) { b.warp = trunk(F, l.f, 0.012); b.add(l.cloak, pal); } if (l.quiver) b.add('quiver', pal); b.warp = null; }
  else { b.push(0, 0, 0, 0, [1.02, 1, 1.02]); b.add(out, pal); if (l.cloak) b.add(l.cloak, pal); b.pop(); }
  // the head: sculpt, neck, eyes, then everything worn on it
  const h = head(l.head), dy = seat.y - CHIN, dz = seat.z - h.nz, W = 1 + (G[0] + G[2]) * 0.022, H = 1 + G[3] * 0.03; b.bone = Z + B.head; b.push(0, dy + CHIN * (1 - H), dz, 0, [W, H, 1]);
  b.warp = v => { // each head once more its own: nose, ears, chin
    const n = Math.exp(-((v.x / 0.03) ** 2) - ((v.y - h.nose - 0.02) / 0.035) ** 2) * (v.z > h.lids[1] - 0.02 ? 1 : 0), e = Math.max(0, Math.min(1, (Math.abs(v.x) - 0.118) / 0.02)) * (v.y > h.nose - 0.08 && v.y < h.brow + 0.03 && Math.abs(v.z) < 0.085 ? 1 : 0); v.z += n * Math.max(0, v.z - h.lids[1]) * G[9] * 0.22; v.x *= 1 + n * G[8] * 0.2; v.x += Math.sign(v.x) * e * (Math.abs(v.x) - 0.118) * G[12] * 0.4; const c = Math.exp(-(((v.y - CHIN) / 0.03) ** 2)) * (v.z > 0.05 ? 1 : 0); v.z += c * G[1] * 0.008;
  };
  b.add('hd_' + l.head, pal); b.warp = null; eyes(b, l, l.head, pal, p);
  { const y1 = Math.min(CHIN - 0.03, seat.c - dy - 0.015); b.warp = v => { const zc = h.nz, x = v.x, z = v.z - zc, r = Math.hypot(x, z) || 1, k = Math.max(0, Math.min(1, (CHIN + 0.015 - v.y) / (CHIN + 0.015 - y1))), q = 1 + ((seat.r * 0.96) / h.nr - 1) * k * k * (3 - 2 * k); v.x = (x / r) * r * q; v.z = zc + (z / r) * r * q; }; b.add('nk_' + l.head, pal); }
  const lift = G[7] * 0.004; b.warp = paint(h, l.f, G[6] * 0.12 + G[7] * 0.1, lift); b.add(l.brow ?? (l.f ? 'brow_b' : 'brow_a'), pal); if (l.scar) b.add('scar', pal); for (const m of l.marks ?? []) b.add(m, pal);
  b.warp = wear(h, l.f, F ? { b: F, dy, dz, f: l.f } : undefined); if (l.beard) b.add(l.beard, pal);
  const u = l.hat ? UNDER[l.hat] ?? 'trim' : 'all';
  if (u === 'all') { if (l.hair !== 'hair_none') b.add(l.hair, pal); } else if (u === 'trim') b.add((l.f && !['hair_bob', 'hair_bun', 'hair_ftail', 'hair_curly'].includes(l.hair)) || l.hair === 'hair_long' ? 'hair_underf' : 'hair_under', pal);
  if (l.hat) b.add(l.hat, hp); b.warp = null; b.pop();
  const bare = sl === 'roll', glove = sl === 'plate' ? 'iron' : sl === 'mail' ? 'leather' : 'skin', hand = glove === 'skin' ? pal : palette({ ...p, skin: glove === 'iron' ? 0x6a7078 : 0x7b4d2d }), th = lg === 'plate' ? 'lu_plate' : 'lu_hose';
  for (const L of [false, true]) {
    const k = (n: string, w: Parameters<typeof limb>[1] | null, extra = 0, skip = -1, q = pal) => { b.warp = F && w ? limb(F, w, extra) : null; b.add(n, q, L, 0, F ? skip : -1); b.warp = null; };
    if (!F && l.f) b.push(L ? 0.026 : -0.026); b.bone = Z + (L ? B.armL : B.armR); k('au_' + sl, 'up', 0.004); b.bone = Z + (L ? B.foreL : B.foreR); k('af_' + sl, 'lo', 0.007, matNo(glove));
    if (F) { k(((L ? l.shield : l.weapon) ? 'fist_' : 'hand_') + F.n, null, 0, -1, hand); if (bare) k('fore_' + F.n, null); }
    const it = L ? l.shield : l.weapon; if (it) { const g = !F ? [0, 0, 0] : L ? strap(F) : grip(F); b.push(L ? -g[0] : g[0], g[1], g[2]); b.add(it, pal); b.pop(); } if (!F && l.f) b.pop();
    b.bone = Z + (L ? B.legL : B.legR); k(th, 'th', 0.002); b.bone = Z + (L ? B.shinL : B.shinR); k('ls_' + lg, 'sh', 0.002);
  }
  return b;
}
export const pose = (): Pose => { const p = new Float32Array(16); p[13] = 1; return p; };
export type Act = 'idle' | 'walk' | 'run' | 'hammer' | 'chop' | 'dig' | 'write' | 'talk' | 'wave' | 'carry' | 'pray' | 'sit' | 'ride' | 'lance' | 'guard' | 'strike' | 'block' | 'feint' | 'hurt' | 'fall' | 'cheer' | 'sweep' | 'drill' | 'kneel' | 'hold' | 'dance' | 'shackled';
const S = Math.sin, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Fill a pose for an action. t is seconds, k is 0..1 for one-off moves. Returns the vertical offset. */
export function act(o: Pose, a: Act, t: number, k = 0, seed = 0): number {
  const br = S(t * 1.7 + seed); o.fill(0); o[13] = 1; o[1] = 0.07; o[5] = 0.07; o[2] = 0.18; o[6] = 0.18; let y = 0;
  switch (a) {
    case 'idle': o[0] = 0.03 * br; o[4] = -0.03 * br; o[7] = 0.28 * S(t * 0.37 + seed * 3) * ss(0.2, 0.6, S(t * 0.21 + seed)); o[3] = 0.03 * br; o[12] = 0.012 * br; break;
    case 'walk': case 'run': { const r = a === 'run', w = S(t * (r ? 11 : 7.4)), c = Math.cos(t * (r ? 11 : 7.4)), g = r ? 0.95 : 0.55; o[8] = w * g; o[10] = -w * g; o[9] = Math.max(0, c) * g * 1.3 + 0.08; o[11] = Math.max(0, -c) * g * 1.3 + 0.08; o[0] = -w * g * 0.8; o[4] = w * g * 0.8; o[2] = 0.3 + (r ? 0.8 : 0.1); o[6] = o[2]; o[12] = r ? 0.2 : 0.05; y = Math.abs(c) * (r ? 0.05 : 0.025) - 0.02; break; }
    case 'hammer': { const h = (t * 1.25) % 1, u = h < 0.55 ? ss(0, 0.55, h) : 1 - ss(0.55, 0.68, h); o[0] = 0.55 + 1.7 * u; o[2] = 0.7 + 0.7 * u; o[4] = 0.75; o[6] = 0.75; o[5] = -0.1; o[12] = 0.24 - 0.14 * u; o[3] = 0.25; break; }
    case 'chop': case 'dig': { const h = (t * 0.95) % 1, u = h < 0.6 ? ss(0, 0.6, h) : 1 - ss(0.6, 0.74, h), d = a === 'dig'; o[0] = (d ? 0.5 : 0.7) + 1.9 * u; o[4] = (d ? 0.7 : 0.8) + 1.75 * u; o[2] = 0.5 + 0.5 * u; o[6] = 0.5 + 0.5 * u; o[1] = -0.2; o[5] = -0.3; o[12] = 0.42 - 0.42 * u; o[8] = 0.25; o[10] = -0.2; o[9] = 0.25; o[3] = 0.15; break; }
    case 'write': o[0] = 0.85 + 0.05 * S(t * 7); o[1] = -0.12 + 0.07 * S(t * 2.3); o[2] = 0.85; o[4] = 0.8; o[5] = -0.12; o[6] = 0.8; o[3] = 0.32; o[12] = 0.13; break;
    case 'talk': { const e = 0.5 + 0.5 * S(t * 2.6 + seed), q = 0.5 + 0.5 * S(t * 1.9 + seed * 2 + 1); o[0] = 0.35 + 0.35 * e; o[2] = 0.9 + 0.5 * e; o[1] = 0.12 + 0.12 * q; o[4] = 0.2 + 0.3 * q; o[6] = 0.6 + 0.6 * q; o[3] = 0.07 * S(t * 3.3 + seed); o[7] = 0.1 * S(t * 1.1 + seed); break; }
    case 'wave': o[0] = 2.7; o[1] = 0.25 + 0.28 * S(t * 9); o[2] = 0.35; o[3] = -0.08; break;
    case 'cheer': o[0] = 2.75 + 0.2 * S(t * 9 + seed); o[4] = 2.75 + 0.2 * S(t * 9 + seed + 1); o[1] = -0.35; o[5] = -0.35; o[2] = 0.4; o[6] = 0.4; y = Math.max(0, S(t * 9 + seed)) * 0.09; o[3] = -0.15; break;
    case 'carry': { const w = S(t * 6.4), c = Math.cos(t * 6.4); o[8] = w * 0.45; o[10] = -w * 0.45; o[9] = Math.max(0, c) * 0.6; o[11] = Math.max(0, -c) * 0.6; o[0] = o[4] = 0.95; o[2] = o[6] = 0.7; o[1] = o[5] = -0.15; o[12] = -0.08; y = -0.02; break; }
    case 'pray': o[0] = o[4] = 0.95; o[1] = o[5] = -0.3; o[2] = o[6] = 1.25; o[3] = 0.32 + 0.03 * br; o[12] = 0.05; break;
    case 'kneel': o[8] = 1.5; o[9] = 1.55; o[10] = 0.05; o[11] = 1.5; y = -0.4; o[0] = 0.7; o[2] = 0.8; o[4] = 0.5; o[6] = 0.7; o[3] = 0.4; o[12] = 0.12; break;
    case 'sit': o[14] = 1; o[8] = 1.45; o[10] = 1.45; o[9] = 1.4; o[11] = 1.4; y = -0.36; o[0] = 0.5 + 0.12 * br; o[4] = 0.45; o[2] = 0.75; o[6] = 0.8; o[7] = 0.3 * S(t * 0.5 + seed * 2); o[3] = 0.05 * br; break;
    case 'ride': case 'lance': o[14] = 1; o[8] = o[10] = 1.05; o[9] = o[11] = 1.15; o[4] = 0.5; o[6] = 0.9; o[5] = -0.05; if (a === 'lance') { o[0] = 0.12 + k * 0.2; o[2] = 0.55 - k * 0.2; o[1] = 0.12; o[12] = 0.16 + 0.12 * k; o[3] = -0.05; } else { o[0] = 0.5; o[2] = 0.9; o[12] = 0.04 * S(t * 7); } break;
    case 'guard': o[0] = 0.62 + 0.03 * br; o[2] = 1.05; o[1] = 0.12; o[4] = 0.75; o[6] = 0.85; o[5] = 0.02; o[8] = 0.32; o[9] = 0.35; o[10] = -0.32; o[11] = 0.25; o[12] = 0.1; o[7] = -0.12; y = -0.045 + 0.012 * br; break;
    case 'strike': { const u = ss(0, 0.38, k) - ss(0.42, 0.6, k) * 1.6 + ss(0.75, 1, k) * 0.6; act(o, 'guard', t, 0, seed); o[0] = 0.62 + 2.0 * u; o[2] = 0.75 - 0.35 * u + ss(0.4, 0.55, k) * -0.2; o[1] = 0.12 - 0.25 * ss(0.42, 0.6, k); o[12] = 0.1 - 0.22 * ss(0, 0.38, k) + 0.62 * ss(0.42, 0.58, k) - 0.35 * ss(0.75, 1, k); o[8] = 0.32 + 0.35 * ss(0.38, 0.55, k) * (1 - ss(0.8, 1, k)); y = -0.05; break; }
    case 'block': { const u = ss(0, 0.2, k) * (1 - ss(0.75, 1, k)); act(o, 'guard', t, 0, seed); o[4] = 0.75 + 0.55 * u; o[6] = 0.85 + 0.35 * u; o[5] = -0.22 * u; o[0] = 0.62 + 0.5 * u; o[12] = 0.1 - 0.05 * u; o[9] = 0.35 + 0.35 * u; o[11] = 0.25 + 0.35 * u; y = -0.045 - 0.07 * u; break; }
    case 'feint': { const u = ss(0, 0.25, k) - ss(0.25, 0.42, k), w = ss(0.45, 0.62, k) * (1 - ss(0.8, 1, k)); act(o, 'guard', t, 0, seed); o[0] = 0.62 + 0.9 * u + 0.75 * w; o[1] = 0.12 + 0.75 * u - 0.45 * w; o[2] = 1.05 - 0.7 * w; o[12] = 0.1 + 0.3 * w; o[7] = 0.35 * u - 0.12; y = -0.05; break; }
    case 'hurt': { const u = ss(0, 0.15, k) * (1 - ss(0.4, 1, k)); act(o, 'guard', t, 0, seed); o[12] = 0.1 - 0.5 * u; o[3] = -0.35 * u; o[0] = 0.62 - 0.5 * u; o[1] = 0.12 + 0.5 * u; o[5] = 0.5 * u; o[10] = -0.32 - 0.3 * u; break; }
    case 'fall': { const u = ss(0, 0.6, k); o[12] = 0.25 * u; o[0] = 0.5 * u; o[1] = 0.6 * u; o[5] = 0.7 * u; o[8] = 0.5 * u; o[9] = 0.9 * u; o[10] = 0.2 * u; o[11] = 0.5 * u; o[3] = -0.2 * u; break; }
    case 'sweep': o[0] = 0.7 + 0.12 * S(t * 3.2); o[1] = 0.18 * S(t * 3.2); o[2] = 0.6; o[4] = 0.85; o[5] = -0.25 - 0.15 * S(t * 3.2); o[6] = 0.65; o[12] = 0.16; o[3] = 0.25; break;
    case 'drill': return act(o, (t * 0.7 + seed) % 2 < 1 ? 'strike' : 'block', t, (t * 0.7 + seed) % 1, seed);
    case 'hold': o[0] = 0.72 + 0.02 * br; o[1] = 0.1; o[2] = 0.85; o[4] = 0.04 * br; break;
    case 'dance': { const w = S(t * 5.2 + seed); o[0] = 1.5 + 0.9 * w; o[4] = 1.5 - 0.9 * w; o[1] = o[5] = 0.5; o[2] = o[6] = 0.7; o[8] = Math.max(0, w) * 0.7; o[9] = Math.max(0, w) * 0.9; o[10] = Math.max(0, -w) * 0.7; o[11] = Math.max(0, -w) * 0.9; y = Math.abs(w) * 0.07; o[7] = 0.25 * w; break; }
    case 'shackled': o[0] = o[4] = 0.55; o[1] = o[5] = -0.25; o[2] = o[6] = 0.6; o[3] = 0.35 + 0.05 * br; o[12] = 0.12; break;
  }
  return y;
}
