/** Unpacks the parts sculpted in Blender (tools/kit) and assembles them into single coloured meshes. */
import * as THREE from 'three';
import { DATA, INDEX, MATS } from './kit.gen.ts';
export type Mat = (typeof MATS)[number];
export type Paint = Partial<Record<Mat, number>>;
interface Part { n: number; pos: Float32Array; nor: Float32Array; mat: Uint8Array; ao: Uint8Array; idx: Uint16Array }
let buf: Uint8Array | null = null; const cache = new Map<string, Part>(), at = new Map<string, number>();
export const hasPart = (n: string) => n in INDEX;
/** Unzip the kit. Must finish before the first part is asked for. */
export async function loadKit(): Promise<void> {
  if (buf) return; const s = atob(DATA), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  buf = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  let o = 0; for (const k in INDEX) { at.set(k, o); o += INDEX[k][0] * 12 + INDEX[k][1] * 2; }
}
export function part(name: string): Part {
  let p = cache.get(name); if (p) return p; const e = INDEX[name]; if (!e || !buf) throw new Error('no part ' + name);
  const o = at.get(name)!, [n, ni, sc] = e, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mat = buf.slice(o + n * 9, o + n * 10), ao = buf.slice(o + n * 10, o + n * 11), idx = new Uint16Array(ni);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = o + n * 2 * k + i; pos[i * 3 + k] = (((buf[q] | (buf[q + n] << 8)) << 16) >> 16) * sc; nor[i * 3 + k] = ((buf[o + n * (6 + k) + i] << 24) >> 24) / 127; }
  let v = 0; const io = o + n * 12; for (let i = 0; i < ni; i++) { v = (v + (buf[io + i] | (buf[io + ni + i] << 8))) & 65535; idx[i] = v; }
  p = { n, pos, nor, mat, ao, idx }; cache.set(name, p); return p;
}
const BASE: Record<Mat, number> = {
  skin: 0xe8b48c, hair: 0x4a2f20, white: 0xf6f1e6, dark: 0x231d22, iris: 0x4f7a5a, lip: 0xb8645a, cloth: 0x8c6b45, cloth2: 0x5b4a3a, trim: 0xb89a62, leather: 0x7b4d2d, metal: 0xc3ccd4, gold: 0xe6b03c,
  wood: 0x9a6a40, woodD: 0x6b4529, wall: 0xf0e2c6, wallD: 0xd9c4a0, beam: 0x5a3a26, roof: 0xb8452f, roofD: 0x8c3226, stone: 0xb9ae9c, stoneD: 0x8b8175, stoneL: 0xd8cfbe, win: 0xffc870, fire: 0xff8a33,
  leaf: 0x6f9a3e, leafD: 0x4c7434, leafL: 0x96b84f, trunk: 0x6e4a31, earth: 0x8a6544, hay: 0xe0b95a, team: 0xa83232, team2: 0xf0e0b8, red: 0xc23b2e, paper: 0xeadfc4, water: 0x4d9cb0, iron: 0x6a7078, bone: 0xe9dfca, c1: 0xb07a4a, c2: 0x5a3b26, c3: 0xffffff,
};
const C = new THREE.Color();
export function palette(p: Paint): Float32Array { const o = new Float32Array(MATS.length * 3); MATS.forEach((m, i) => { C.set(p[m] ?? BASE[m]); o[i * 3] = C.r; o[i * 3 + 1] = C.g; o[i * 3 + 2] = C.b; }); return o; }
const GLOW = new Map<number, number>([[MATS.indexOf('win'), 1], [MATS.indexOf('fire'), 2]]);
export const mixC = (a: number, b: number, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
export const shade = (a: number, k: number) => { const c = new THREE.Color(a); c.offsetHSL(0, 0, k); return c.getHex(); };

const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Vector3();
const n1 = new THREE.Vector3(), ta = new THREE.Vector3(), tb = new THREE.Vector3(), pa = new THREE.Vector3(), pc = new THREE.Vector3(), pd = new THREE.Vector3(), pb = new THREE.Vector3();
/** Bend a point, and lean its normal the way the surface around it went. */
function turn(W: (v: THREE.Vector3) => void, p: THREE.Vector3, n: THREE.Vector3) {
  // measured from both sides and over a hand's breadth, so creases in the measures do not show as dark folds
  if (n.lengthSq() < 0.01) { W(p); return; } const e = 0.016; ta.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); tb.crossVectors(n, ta); pa.copy(p).addScaledVector(ta, e); pb.copy(p).addScaledVector(tb, e); pc.copy(p).addScaledVector(ta, -e); pd.copy(p).addScaledVector(tb, -e); W(p); W(pa); W(pb); W(pc); W(pd); pa.sub(pc); pb.sub(pd); ta.crossVectors(pa, pb); const l = ta.length(); if (l > 1e-9) { ta.divideScalar(l); if (ta.dot(n) > -0.2) n.copy(ta); }
}
export const matNo = (m: Mat) => MATS.indexOf(m);
/** Fewer triangles, same outline: points close together become one. Parts on different joints stay apart. */
function thin(pos: number[], dat: number[], idx: number[], c: number): number[] {
  const n = pos.length / 3, rep = new Uint32Array(n), m = new Map<number, number>(), o: number[] = [], done = new Set<number>();
  for (let i = 0; i < n; i++) { const k = ((Math.round(pos[i * 3] / c) + 4096) * 8192 + Math.round(pos[i * 3 + 2] / c) + 4096) * 65536 + ((Math.round(pos[i * 3 + 1] / c) + 1024) & 2047) * 32 + (dat[i * 2] & 31), r = m.get(k); if (r === undefined) { m.set(k, i); rep[i] = i; } else rep[i] = r; }
  for (let i = 0; i < idx.length; i += 3) { const a = rep[idx[i]], b = rep[idx[i + 1]], d = rep[idx[i + 2]]; if (a === b || b === d || a === d) continue; const lo = Math.min(a, b, d), hi = Math.max(a, b, d), k = lo * 4e10 + hi * 2e5 + (a + b + d - lo - hi); if (done.has(k)) continue; done.add(k); o.push(a, b, d); }
  return o;
}
/** Swap in the stand-in while shadows are drawn. */
export function shades(m: THREE.Mesh) { const s = m.geometry.userData.shade as [number, number] | undefined; if (!s) return; m.onBeforeShadow = (_r, _o, _c, _s, g) => (g as THREE.BufferGeometry).setDrawRange(s[0], s[1]); m.onAfterShadow = (_r, _o, _c, _s, g) => (g as THREE.BufferGeometry).setDrawRange(0, s[0]); }
export class Build {
  pos: number[] = []; nor: number[] = []; col: number[] = []; dat: number[] = []; idx: number[] = []; bone = 0; /** The darkest that baked shade may get. */ lit = 0; /** Bends points on their way in, so one garment fits every body. */ warp: ((v: THREE.Vector3) => void) | null = null;
  private m = new THREE.Matrix4(); private st: THREE.Matrix4[] = [];
  push(x = 0, y = 0, z = 0, ry = 0, s: number | [number, number, number] = 1, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(M.compose(T.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? S.set(s, s, s) : S.set(...s))); return this; }
  pop() { this.m = this.st.pop()!; return this; }
  add(name: string, pal: Float32Array, flip = false, jit = 0, skip = -1) {
    const p = part(name), base = this.pos.length / 3, f = flip ? -1 : 1, W = this.warp; nm.getNormalMatrix(this.m);
    const inv = (this.m.determinant() < 0) !== flip, j = jit ? 1 + jit : 1;
    for (let i = 0; i < p.n; i++) {
      v.set(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); n1.set(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); if (W) turn(W, v, n1); v.x *= f; n1.x *= f; v.applyMatrix4(this.m); this.pos.push(v.x, v.y, v.z);
      n1.applyMatrix3(nm).normalize(); this.nor.push(n1.x, n1.y, n1.z);
      const k = p.mat[i] * 3, a = Math.max(this.lit, 0.24 + 0.76 * (p.ao[i] / 255)); // shade leans warm, never grey
      this.col.push(pal[k] * a * j, pal[k + 1] * a * (0.93 + 0.07 * a) * j, pal[k + 2] * a * (0.88 + 0.12 * a) * j); this.dat.push(this.bone, GLOW.get(p.mat[i]) ?? 0);
    }
    for (let i = 0; i < p.idx.length; i += 3) if (skip < 0 || p.mat[p.idx[i]] !== skip) this.idx.push(base + p.idx[i], base + p.idx[i + (inv ? 2 : 1)], base + p.idx[i + (inv ? 1 : 2)]);
    return this;
  }
  put(name: string, pal: Float32Array, x: number, y: number, z: number, ry = 0, s: number | [number, number, number] = 1, jit = 0) { return this.push(x, y, z, ry, s).add(name, pal, false, jit).pop(); }
  /** One loose point, placed like everything else. */
  vert(p: number[], n: number[], c: number[]) { v.set(p[0], p[1], p[2]).applyMatrix4(this.m); this.pos.push(v.x, v.y, v.z); this.nor.push(n[0], n[1], n[2]); this.col.push(c[0], c[1], c[2]); this.dat.push(this.bone, 0); return this.pos.length / 3 - 1; }
  /** Flat coloured triangles, for ground and roads. */
  tri(a: number[], b: number[], c: number[], hex: number, k = 1) {
    const i = this.pos.length / 3, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; if (y < 0) { [b, c] = [c, b]; x = -x; y = -y; z = -z; }
    C.set(hex); for (const q of [a, b, c]) { this.pos.push(q[0], q[1], q[2]); this.nor.push(x, y, z); this.col.push(C.r * k, C.g * k, C.b * k); this.dat.push(0, 0); } this.idx.push(i, i + 1, i + 2); return this;
  }
  get tris() { return this.idx.length / 3; }
  /** shade: how coarse a stand-in may cast its shadow. The stand-in shares the same points, tacked on after the real triangles. */
  geo(shade = 0): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), A = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    A('position', this.pos, 3); A('normal', this.nor, 3); A('color', this.col, 3); A('aData', this.dat, 2);
    const full = this.idx.length, all = shade ? this.idx.concat(thin(this.pos, this.dat, this.idx, shade)) : this.idx; if (all.length > full) { g.userData.shade = [full, all.length - full]; g.setDrawRange(0, full); }
    g.setIndex(new THREE.BufferAttribute(this.pos.length / 3 > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
