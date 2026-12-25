/** People: a look (body, hair, clothes, arms) becomes one mesh on the shared rig. */
import * as THREE from 'three';
import { B, type Pose } from './mat.ts';
import { Build, hasPart, palette, type Paint } from './kit.ts';
export interface Look {
  f: boolean; skin: number; hair: string; hairC: number; beard?: string; iris: number; nose: string; lip?: number; wrinkle?: boolean; scar?: boolean; face?: number;
  /** What sets one face apart: which eyes, brows and mouth, marks on the skin, and GENES from 0 to 99. */ eyes?: string; brow?: string; mouth?: string; marks?: string[]; g?: number[];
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
const HY = 1.53, st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Bends for one face. k says which feature is being placed; every part then follows the shape of the skull, hats and beards too. */
function bend(l: Look, k: 'skull' | 'eye' | 'brow' | 'nose' | 'mouth'): (v: THREE.Vector3) => void {
  const G = GENES.map((_, i) => ((l.g?.[i] ?? 50) - 49.5) / 49.5), [jaw, chin, cheek, len, eye, gap, tilt, brow, nose, noseL, mouth, mouthY, ears] = G, jk = l.f ? 0.13 : 0.2;
  return v => {
    let h = v.y - HY; const s = v.x < 0 ? -1 : 1;
    if (k === 'eye' || k === 'brow') { const q = k === 'eye' ? 1 + eye * 0.17 : 1 + eye * 0.06, cy = k === 'eye' ? 0.008 : 0.075, dx = v.x - s * 0.063, dy = h - cy; v.x = s * 0.063 + dx * q + s * gap * 0.0085; h = cy + dy * q + dx * s * (k === 'eye' ? tilt * 0.2 : tilt * 0.13 + brow * 0.16) + (k === 'brow' ? brow * 0.011 + eye * 0.004 : 0); v.z -= Math.abs(gap * 0.0085) * 0.5; if (k === 'eye') v.z -= Math.max(0, eye) * 0.002; }
    else if (k === 'nose') { v.x *= 1 + nose * 0.3; h = -0.01 + (h + 0.01) * (1 + noseL * 0.24); v.z = 0.15 + (v.z - 0.15) * (1 + nose * 0.22 + noseL * 0.16); } else if (k === 'mouth') { v.x *= 1 + mouth * 0.24; h += mouthY * 0.01; }
    const neck = st(-0.15, -0.2, h) * st(0.09, 0.02, v.z) * (Math.abs(v.x) < 0.09 && Math.abs(v.z) < 0.09 ? 1 : 0); let w = 1 + cheek * 0.075 * Math.exp(-(((h + 0.045) / 0.06) ** 2)) + jaw * jk * st(-0.045, -0.13, h) * (1 - neck); if (k === 'skull' && Math.abs(v.x) > 0.158 && h < 0.03 && h > -0.06 && Math.abs(v.z) < 0.05) w += ears * 0.05;
    v.x *= w; const c = st(-0.09, -0.17, h) * (1 - neck); h -= chin * 0.02 * c; v.z += chin * 0.012 * c * st(0, 0.1, v.z); v.y = HY + h * (1 + len * 0.055 * (1 - neck));
  };
}
export function buildFigure(l: Look): Build {
  const b = new Build(), s = l.f ? '_f' : '_m', dark = new THREE.Color(l.skin).multiplyScalar(0.8).lerp(new THREE.Color(0xa8483c), 0.35).getHex();
  const p: Paint = { skin: l.skin, hair: l.hairC, iris: l.iris, lip: l.lip ?? dark, cloth: l.c1, cloth2: l.c2, trim: l.trim, team: l.team, team2: l.team2, metal: l.metal ?? 0x9fa9b4 }, pal = palette(p), hp = l.hatC !== undefined ? palette({ ...p, cloth: l.hatC }) : pal;
  const [sl, lg] = OUT[l.outfit] ?? OUT.tunic, out = hasPart(l.outfit + s) ? l.outfit + s : l.outfit + (l.f ? '_m' : '_f');
  b.bone = 0; const gw = 1.02 + ((l.g?.[13] ?? 50) - 45) / 50 * 0.1; b.push(0, 0, 0, 0, [gw, 1, gw]); b.add(out, pal); if (l.cloak) b.add(l.cloak, pal); if (l.quiver) b.add('quiver', pal); b.pop();
  b.bone = B.head; const fw = l.face ?? 1; if (fw !== 1) b.push(0, 0, 0, 0, [fw, 1, 1]);
  const E = (l.eyes ?? 'a').slice(-1); b.warp = bend(l, 'eye'); b.add((l.f ? 'eyf_' : 'eye_') + E, pal); b.warp = bend(l, 'brow'); b.add(l.brow ?? (l.f ? 'brow_b' : 'brow_a'), pal); b.warp = bend(l, 'nose'); b.add(l.nose, pal); b.warp = bend(l, 'mouth'); b.add(l.mouth ?? (l.f ? 'mouth_b' : 'mouth_a'), pal);
  b.warp = bend(l, 'skull'); b.add('head' + s, pal); if (l.wrinkle) b.add('wrinkle', pal); if (l.scar) b.add('scar', pal); for (const m of l.marks ?? []) b.add(m, pal); if (l.beard) b.add(l.beard, pal);
  const u = l.hat ? UNDER[l.hat] ?? 'trim' : 'all';
  if (u === 'all') b.add(l.hair, pal); else if (u === 'trim') { b.add((l.f && !['hair_bob', 'hair_bun', 'hair_ftail', 'hair_curly'].includes(l.hair)) || l.hair === 'hair_long' ? 'hair_underf' : 'hair_under', pal); }
  if (l.hat) b.add(l.hat, hp); b.warp = null; if (fw !== 1) b.pop();
  const ax = l.f ? -0.026 : 0; b.push(ax);
  b.bone = B.armR; b.add('au_' + sl, pal); b.bone = B.foreR; b.add('af_' + sl, pal); if (l.weapon) b.add(l.weapon, pal); b.pop(); b.push(-ax);
  b.bone = B.armL; b.add('au_' + sl, pal, true); b.bone = B.foreL; b.add('af_' + sl, pal, true); if (l.shield) b.add(l.shield, pal); b.pop();
  const th = lg === 'plate' ? 'lu_plate' : 'lu_hose'; b.bone = B.legR; b.add(th, pal); b.bone = B.shinR; b.add('ls_' + lg, pal); b.bone = B.legL; b.add(th, pal, true); b.bone = B.shinL; b.add('ls_' + lg, pal, true);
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
    case 'sit': o[8] = 1.45; o[10] = 1.45; o[9] = 1.4; o[11] = 1.4; y = -0.36; o[0] = 0.5 + 0.12 * br; o[4] = 0.45; o[2] = 0.75; o[6] = 0.8; o[7] = 0.3 * S(t * 0.5 + seed * 2); o[3] = 0.05 * br; break;
    case 'ride': case 'lance': o[8] = o[10] = 1.05; o[9] = o[11] = 1.15; o[4] = 0.5; o[6] = 0.9; o[5] = -0.05; if (a === 'lance') { o[0] = 0.12 + k * 0.2; o[2] = 0.55 - k * 0.2; o[1] = 0.12; o[12] = 0.16 + 0.12 * k; o[3] = -0.05; } else { o[0] = 0.5; o[2] = 0.9; o[12] = 0.04 * S(t * 7); } break;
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
