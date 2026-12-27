/** Clothes, hair and hats were sculpted on one standard figure. Here they are bent onto each of the eight bodies and eighteen heads. */
import type * as THREE from 'three';
import { BODY, FITS, HEAD, SIZES as Z, TRUNK, type BodyFit, type HeadFit } from './fit.gen.ts';

type V = THREE.Vector3; export type Warp = (v: V) => void;
let T: Uint16Array | null = null;
const tab = () => { if (T) return T; const s = atob(FITS), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return (T = new Uint16Array(b.buffer)); };
const TAU = Math.PI * 2, cl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), st = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Read a table by row (0..1) and direction. */
function ring(at: number, rows: number, n: number, u: number, th: number): number { const t = tab(), y = cl(u, 0, 1) * (rows - 1), i = Math.min(rows - 2, Math.floor(y)), f = y - i, a = (((th / TAU) * n) % n + n) % n, j = Math.floor(a) % n, g = a - Math.floor(a), k = (j + 1) % n, q = (r: number) => t[at + r * n + j] * (1 - g) + t[at + r * n + k] * g; return (q(i) * (1 - f) + q(i + 1) * f) / 40000; }
function line(at: number, n: number, u: number): number { const t = tab(), y = cl(u, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(y)), f = y - i; return (t[at + i] * (1 - f) + t[at + i + 1] * f) / 40000 - 0.5; }
/** Slide a value from one ladder of marks to another; beyond the ends it keeps its distance. */
function slide(x: number, a: number[], b: number[]): number { const n = a.length - 1; if (x <= a[0]) return b[0] + x - a[0]; if (x >= a[n]) return b[n] + x - a[n]; let i = 0; while (x > a[i + 1]) i++; return b[i] + ((x - a[i]) / (a[i + 1] - a[i])) * (b[i + 1] - b[i]); }
export const body = (i: number): BodyFit => BODY[i - 1];
// ── trunk
const SY = [0.8, 0.945, 1.1, 1.2, 1.295, 1.345];
export const heightOn = (b: BodyFit, y: number) => (y < 0.8 ? (y * b.y[0]) / 0.8 : slide(y, SY, b.y));
/** How far the skin stands from the middle line of a body. */
export const girth = (b: BodyFit, y: number, th: number) => ring(b.R, Z.TR, Z.TA, (y - b.Y[0]) / (b.Y[1] - b.Y[0]), th);
export const middle = (b: BodyFit, y: number) => line(b.C, Z.TR, (y - b.Y[0]) / (b.Y[1] - b.Y[0]));
export function trunk(b: BodyFit, f: boolean, wide = 0): Warp {
  const P = TRUNK[f ? 1 : 0], top = P[P.length - 1], curvy = b.n === 'woman_curvy', hip = b.y[0] + 0.04, waist = b.y[1] + 0.02;
  return v => {
    const y = cl(v.y, 0.8, top[1]); let i = 0; while (i < P.length - 2 && y > P[i + 1][1]) i++; const p = P[i], q = P[i + 1], u = cl((y - p[1]) / (q[1] - p[1]), 0, 1), hw = p[0] + (q[0] - p[0]) * u, hd = p[2] + (q[2] - p[2]) * u, zo = p[3] + (q[3] - p[3]) * u;
    const dz = v.z - zo, r = Math.hypot(v.x, dz), th = Math.atan2(dz, v.x), c = Math.abs(Math.cos(th)) / hw, s = Math.abs(Math.sin(th)) / hd, rs = (c ** 2.27 + s ** 2.27) ** (-1 / 2.27);
    const y2 = heightOn(b, v.y), rb = girth(b, y2, th) * (curvy ? 1 + 0.1 * Math.exp(-(((y2 - hip) / 0.12) ** 2)) - 0.05 * Math.exp(-(((y2 - waist) / 0.06) ** 2)) : 1), up = st(1.2, 1.29, v.y), k = r < rs ? (rb * r) / rs : rb + (r - rs) * (1 + 0.25 * up) + 0.004 + wide; v.set(Math.cos(th) * k, y2, middle(b, y2) + Math.sin(th) * k);
  };
}
// ── arms and legs
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
function axes(a: number[], b: number[]) { const d = sub(b, a), l = len(d), D = d.map(x => x / l), u = [1 - D[0] * D[0], -D[1] * D[0], -D[2] * D[0]], ul = len(u), U = u.map(x => x / ul); return { l, D, U, W: [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]] }; }
const STD = { sh: [0.195, 1.2, 0], el: [0.245, 0.98, -0.004], wr: [0.262, 0.8, 0.006], hip: [0.09, 0.8, 0], kn: [0.095, 0.43, 0], an: [0.097, 0.1, 0] };
const thick = { up: [0.058, 0.055, 0.047], lo: [0.046, 0.042, 0.035], th: [0.083, 0.072, 0.056], sh: [0.055, 0.056, 0.036] };
export function limb(b: BodyFit, k: 'up' | 'lo' | 'th' | 'sh', extra = 0): Warp {
  const [p, q] = ({ up: ['sh', 'el'], lo: ['el', 'wr'], th: ['hip', 'kn'], sh: ['kn', 'an'] } as const)[k], A = axes(STD[p], STD[q]), B = axes(b.J[p], b.J[q]), a = STD[p], c = b.J[p], arm = k === 'up' || k === 'lo', rows = arm ? Z.AR : Z.LR, n = arm ? Z.AA : Z.LA, S = thick[k];
  // both halves of an arm share one round elbow, the forearm just inside the sleeve, so neither cuts through the other
  let E = 0; if (arm) for (let i = 0; i < 8; i++) E += (ring(b.up, rows, n, 1, i * 0.7854) + ring(b.lo, rows, n, 0, i * 0.7854)) / 16;
  return v => {
    const x = v.x - a[0], y = v.y - a[1], z = v.z - a[2], t = (x * A.D[0] + y * A.D[1] + z * A.D[2]) / A.l, u = x * A.U[0] + y * A.U[1] + z * A.U[2], w = x * A.W[0] + y * A.W[1] + z * A.W[2], r = Math.hypot(u, w), th = Math.atan2(w, u), tc = cl(t, 0, 1);
    if (k === 'sh' && v.y < 0.1) { const j = b.J.an, s = cl(ring(b.sh, rows, n, 1, 0) / 0.036, 1, 1.35); v.set(j[0] + (v.x - 0.097) * s, v.y * 0.9, j[2] + v.z * (0.6 + 0.4 * s) + 0.004); return; }
    const rs = tc < 0.5 ? S[0] + (S[1] - S[0]) * tc * 2 : S[1] + (S[2] - S[1]) * (tc * 2 - 1), rb = ring(b[k], rows, n, tc, th), g = rb / rs, e = t < 0 ? t * A.l * g : t > 1 ? B.l + (t - 1) * A.l * g : t * B.l, R0 = t < 0 || t > 1 ? r * g : r < rs * 0.8 ? r * g : rb + (r - rs) + extra, m0 = k === 'up' ? st(0.6, 0.97, t) : k === 'lo' ? 1 - st(0, 0.34, t) : 0, R = m0 ? R0 + (r / rs * (E + extra) * (k === 'up' ? 1 : 0.87) - R0) * m0 : R0;
    const o = Math.cos(th) * R, m = Math.sin(th) * R; v.set(c[0] + B.D[0] * e + B.U[0] * o + B.W[0] * m, c[1] + B.D[1] * e + B.U[1] * o + B.W[1] * m, c[2] + B.D[2] * e + B.U[2] * o + B.W[2] * m);
  };
}
/** Where a thing held in the right hand, or a shield on the left arm, moves to. */
export const grip = (b: BodyFit) => sub(b.fist, [0.25, 0.752, 0.014]);
export const strap = (b: BodyFit) => { const m = [0, 1, 2].map(i => (b.J.el[i] + b.J.wr[i]) / 2); return [m[0] - 0.253 + ring(b.lo, Z.AR, Z.AA, 0.5, 0) - 0.03, m[1] - 0.89, m[2]]; };
// ── heads. All stand with the chin at the same height; the marks above it differ.
export const CHIN = 1.345, head = (n: string): HeadFit => HEAD[n];
const marks = (h: HeadFit) => [CHIN, h.mouth, h.nose, h.eye[1], h.brow, h.crown], ZC = -0.012;
export const skull = (h: HeadFit, y: number, th: number) => ring(h.R, Z.HR, Z.HA, (y - CHIN) / (h.crown - CHIN), th);
export function front(h: HeadFit, x: number, y: number): number { const t = tab(), u = cl(Math.abs(x) / 0.15, 0, 1) * (Z.DX - 1), w = cl((y - CHIN + 0.01) / (h.crown - 0.02 - CHIN + 0.01), 0, 1) * (Z.DY - 1), i = Math.min(Z.DX - 2, Math.floor(u)), j = Math.min(Z.DY - 2, Math.floor(w)), f = u - i, g = w - j, q = (a: number, b: number) => t[h.D + b * Z.DX + a]; return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 40000 - 0.5; }
/** Hair, beards and hats: follow the skull, and lie on the shoulders instead of in them. */
export function wear(h: HeadFit, made: string, on?: { b: BodyFit; dy: number; dz: number; f: boolean }, tight = false): Warp {
  const s = HEAD[made], a = marks(s), b = marks(h);
  return v => {
    const y0 = v.y, dz = v.z - ZC, r = Math.hypot(v.x, dz), th = Math.atan2(dz, v.x), y = y0 < CHIN ? y0 : slide(y0, a, b), k = st(CHIN - 0.3, CHIN, y0), ys = Math.min(Math.max(CHIN, y0), s.crown - 0.065), yn = Math.min(Math.max(CHIN, y), h.crown - 0.065), rs = skull(s, ys, th); let R = r + (skull(h, yn, th) - rs) * k * Math.min(1, r / (rs * 0.8)); if (R < 0) R = r * 0.5; if (!tight && r > rs * 0.94 && y0 > CHIN) R = Math.max(R, skull(h, Math.min(y, h.crown - 0.02), th) + 0.007);
    v.set(Math.cos(th) * R, y, ZC + Math.sin(th) * R);
    if (on && y < CHIN + 0.02) { const yb = y + on.dy, m = middle(on.b, yb), zz = v.z + on.dz - m, q = Math.hypot(v.x, zz), t = Math.atan2(zz, v.x), need = (girth(on.b, Math.min(yb, on.b.y[4]), t) + 0.03) * st(CHIN + 0.02, CHIN - 0.08, y); if (q < need) { v.x = Math.cos(t) * need; v.z = m + Math.sin(t) * need - on.dz; } }
  };
}
/** Brows and marks: laid on the skin of the face. */
export function paint(h: HeadFit, f: boolean, tilt = 0, lift = 0): Warp {
  const s = HEAD[f ? 'sf' : 'sm'], a = marks(s), b = marks(h), kx = h.eye[0] / 0.063;
  return v => { const off = v.z - front(s, v.x, v.y), x = v.x * kx, y = slide(v.y, a, b) + lift + (Math.abs(x) - h.eye[0]) * tilt; v.set(x, y, front(h, x, y) + cl(off, -0.004, 0.02)); };
}

