/** You: the one figure the player steers, and the marks that keep you easy to find. */
import * as THREE from 'three';
import { act, pose, type Act } from './figure.ts';
import { Batch, CUT, U } from './mat.ts';
import { Flecks } from './scene.ts';
import { part } from './kit.ts';
import { figure } from './figure.ts';
import { crownUp, headOf, lookOf, sizeOf } from './looks.ts';
import type { Nav, Obb, V2 } from './nav.ts';
import { S, D, type Person } from '../sim/game.ts';
const flat = (color: number, op = 1, top = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, depthTest: !top, side: THREE.DoubleSide, fog: false, toneMapped: false });
const RING = new THREE.RingGeometry(0.52, 0.68, 40).rotateX(-Math.PI / 2), DISC = new THREE.CircleGeometry(0.52, 32).rotateX(-Math.PI / 2), DOT = new THREE.CircleGeometry(0.13, 12).rotateX(-Math.PI / 2), GEM = new THREE.OctahedronGeometry(0.17).scale(1, 1.35, 1);
const ARROW = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.55, 0.62); s.lineTo(0.22, 0.62); s.lineTo(0.22, 1.25); s.lineTo(-0.22, 1.25); s.lineTo(-0.22, 0.62); s.lineTo(-0.55, 0.62); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); g.translate(0, 0, -0.1); return g; })();
for (const g of [RING, DISC, DOT, GEM, ARROW]) (g as any).keep = 1;
export class Hero {
  p: Person; x: number; z: number; ry = 0; path: V2[] = []; b: Batch; a: Act = 'idle'; armed = false; tip = new THREE.Vector3(); walked = 0; private then: (() => void) | null = null; private P = pose(); private root: THREE.Object3D; nav: Nav; private look = ''; private seat = 0;
  private ring: THREE.Mesh; private disc: THREE.Mesh; private gem: THREE.Mesh; private goal: THREE.Mesh; private gt = 9; private arrow: THREE.Mesh; private dots: THREE.InstancedMesh; to: { x: number; z: number; y: number; who?: number; door?: string } | null = null; private tt = 0; onStep: () => void = () => {}; private foot = 0;
  constructor(root: THREE.Object3D, nav: Nav, p: Person, x: number, z: number) {
    this.root = root; this.nav = nav; this.p = p; [this.x, this.z] = nav.near(x, z); this.b = new Batch(root, figure(lookOf(p)), 1); this.look = JSON.stringify(lookOf(p)); const H = S.H[D().h], bright = (c: number) => { const k = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; k.getHSL(h); return k.setHSL(h.h, Math.max(h.s, 0.35), Math.max(h.l, 0.55)).getHex(); };
    this.ring = new THREE.Mesh(RING, flat(0xffe08a, 0.95)); this.disc = new THREE.Mesh(DISC, flat(bright(H.c1), 0.4)); this.gem = new THREE.Mesh(GEM, flat(0xffe08a, 1, true)); this.gem.renderOrder = 9; this.goal = new THREE.Mesh(RING, flat(0xfff4d0, 0.9)); this.goal.visible = false; this.arrow = new THREE.Mesh(ARROW, flat(0xffd24a, 1, true)); this.arrow.renderOrder = 10; this.arrow.visible = false;
    this.dots = new THREE.InstancedMesh(DOT, flat(0xffe9a8, 0.9), 40); this.dots.frustumCulled = false; this.dots.count = 0; this.fx = new Flecks(root, 64); root.add(this.ring, this.disc, this.gem, this.goal, this.arrow, this.dots);
  }
  fx: Flecks; /** Set while working by hand: 0 to 1 through one swing, struck at about two thirds. */ swing: number | null = null; private land = 0; dusty = true;
  /** The blow lands: sparks, chips, clods or dust, by trade. */
  strike(a: string, ok: boolean, n = 0) { this.land = 0.55; const x = this.x + Math.sin(this.ry) * 0.62, z = this.z + Math.cos(this.ry) * 0.62, f = this.fx, m = ok ? 1 + n * 0.35 : 0.35, c = (k: number) => Math.round(k * m);
    if (a === 'hammer') { f.burst(x, 0.95, z, c(16), 3.6, 0xffb43c, 0.75, 8, 1.2); if (ok) f.burst(x, 0.95, z, c(6), 2, 0xfff0c0, 1, 6, 1.5); } else if (a === 'chop') f.burst(x, 0.7, z, c(12), 2.8, 0xd9a55c, 1.3, 9, 1.2); else if (a === 'dig') f.burst(x, 0.15, z, c(12), 2.3, 0x6b4a30, 1.5, 9, 1.4); else if (a === 'write') f.burst(x, 1.1, z, c(7), 0.9, 0xf6ecd2, 0.9, 2, 1); else if (a === 'pray') f.burst(x, 1.1, z, c(8), 0.8, 0xffe08a, 0.8, 1, 1.6); else f.burst(x, 0.15, z, c(9), 1.7, a === 'drill' ? 0xe0c27a : 0xc9b48c, 1.3, 5, 1); }
  get moving() { return this.path.length > 0; }
  /** Walk there; then do something. A new order cancels the last. */
  go(x: number, z: number, then: (() => void) | null = null, mark = true) { const q = this.nav.path(this.x, this.z, x, z); this.path = q; this.then = then; if (!q.length && then) { this.then = null; queueMicrotask(then); } this.a = 'idle'; if (mark && q.length) { const e = q[q.length - 1]; this.goal.position.set(e[0], 0.07, e[1]); this.gt = 0; } }
  /** Follow a held finger. */
  lead(x: number, z: number) { if (Math.hypot(x - this.x, z - this.z) < 0.5) return; this.go(x, z, null, false); }
  stop() { this.path = []; this.then = null; }
  face(x: number, z: number) { this.ry = Math.atan2(x - this.x, z - this.z); }
  /** Stand in one place and be busy. Seats may be inside furniture, so this skips the grid. */
  pose(a: Act | null, at?: { x: number; z: number; ry: number }) { this.a = a ?? 'idle'; if (at) { this.stop(); this.x = at.x; this.z = at.z; this.ry = at.ry; } this.seat = a ? 1 : 0; }
  /** Point the way: a bouncing arrow over the place, and a trail on the ground. */
  guide(t: { x: number; z: number; y?: number; who?: number; door?: string } | null) { if (!t) { this.to = null; this.arrow.visible = false; this.dots.count = 0; return; } const n = { ...t, y: t.y ?? 2.3 }; if (!this.to || Math.hypot(this.to.x - n.x, this.to.z - n.z) > 0.6) this.tt = 0; this.to = n; this.arrow.visible = true; }
  /** A finger on the arrow means "take me there"; one on the dots means "along here", whatever roof is in the way. */
  hint(r: THREE.Ray, g: THREE.Vector3 | null): { x: number; z: number; end: boolean } | null { const T = this.to; if (!T) return null; if (r.distanceToPoint(new THREE.Vector3(T.x, this.arrow.position.y + 0.6, T.z)) < 0.95) return { x: T.x, z: T.z, end: true }; if (!g) return null; if (Math.hypot(T.x - g.x, T.z - g.z) < 0.8) return { x: T.x, z: T.z, end: true }; const a = this.dots.instanceMatrix.array; for (let i = 0; i < this.dots.count; i++) if (Math.hypot(a[i * 16 + 12] - g.x, a[i * 16 + 14] - g.z) < 0.75) return { x: a[i * 16 + 12], z: a[i * 16 + 14], end: false }; return null; }
  private trail() { const o = new THREE.Object3D(), T = this.to!, L: V2[] = [[this.x, this.z], ...this.nav.path(this.x, this.z, T.x, T.z)]; let n = 0, left = 1.3; for (let i = 0; i < L.length - 1 && n < 40; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], d = Math.hypot(bx - ax, bz - az); let s = left; while (s < d && n < 40) { o.position.set(ax + ((bx - ax) * s) / d, 0.08, az + ((bz - az) * s) / d); o.updateMatrix(); this.dots.setMatrixAt(n++, o.matrix); s += 1.05; } left = s - d; } this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true; }
  dress() { const l = lookOf(this.p, { armed: this.armed }), k = JSON.stringify(l); if (k === this.look) return; this.look = k; this.b.dispose(); this.b = new Batch(this.root, figure(l), 1); }
  /** Put a tool in the hand while working. */
  hold(tool?: string) { const l = lookOf(this.p); if (tool) l.weapon = tool; const k = JSON.stringify(l); if (k === this.look) return; this.look = k; this.b.dispose(); this.b = new Batch(this.root, figure(l), 1); }
  private beat(a: Act, t: number, dt: number) { this.fx.update(dt); if (this.land > 0) { this.land += dt * 1.6; if (this.land >= 1) this.land = this.swing = 0; else this.swing = this.land; } const h = this.swing; if (h === null) return act(this.P, a, t, 0, 1); if (a === 'hammer') return act(this.P, a, h / 1.25, 0, 1); if (a === 'chop' || a === 'dig') return act(this.P, a, h / 0.95, 0, 1); if (a === 'drill') return act(this.P, 'strike', t, h < 0.55 ? (h / 0.55) * 0.38 : 0.38 + ((h - 0.55) / 0.45) * 0.62, 1); return act(this.P, a, t, 0, 1); }
  /** Raise the arm in time with the ring. */
  wind(k: number) { if (!this.land) this.swing = 0.55 * k; }
  rest() { this.swing = null; this.land = 0; }
  update(t: number, dt: number, base = 0) {
    let a = this.a, v = 0; if (this.path.length) { const far = this.path.reduce((s, q, i) => s + Math.hypot(q[0] - (i ? this.path[i - 1][0] : this.x), q[1] - (i ? this.path[i - 1][1] : this.z)), 0); v = far > 3.2 ? 6 : 3.1; a = far > 3.2 ? 'run' : 'walk'; let go = v * dt; this.walked += go; while (go > 0 && this.path.length) { const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d <= go) { this.x = tx; this.z = tz; go -= d; this.path.shift(); } else { this.x += (dx / d) * go; this.z += (dz / d) * go; const g = Math.atan2(dx, dz); let q = g - this.ry; q = ((((q + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI; this.ry += q * Math.min(1, dt * 13); go = 0; } }
      this.foot -= dt; if (this.foot < 0) { this.foot = a === 'run' ? 0.29 : 0.42; this.onStep(); if (this.dusty && a === 'run') this.fx.burst(this.x - Math.sin(this.ry) * 0.2, base + 0.08, this.z - Math.cos(this.ry) * 0.2, 3, 0.7, U.uSnow.value > 0.5 ? 0xeef4ff : 0xcdb68c, 1.5, 2.6, 0.7); } if (!this.path.length) { a = 'idle'; const f = this.then; this.then = null; if (f) queueMicrotask(f); } }
    const s = sizeOf(this.p), y = this.beat(a, t, dt); this.P[13] *= headOf(this.p); this.b.begin(); this.b.put(this.x, base + y * s, this.z, this.ry, s, 1, this.P); this.b.end(); this.tip.set(this.x, base + crownUp(this.p) + 0.2, this.z);
    this.ring.position.set(this.x, base + 0.05, this.z); this.disc.position.set(this.x, base + 0.045, this.z); const q = 1 + Math.sin(t * 3) * 0.05; this.ring.scale.set(q, 1, q); this.gem.position.set(this.x, base + crownUp(this.p) + 0.4 + Math.sin(t * 3) * 0.07, this.z); this.gem.rotation.y = t * 1.6;
    this.ring.visible = this.disc.visible = this.gem.visible = this.swing === null; this.gt += dt; this.goal.visible = this.gt < 0.6 || (this.path.length > 0 && this.gt < 30); const e = Math.min(1, this.gt / 0.35), k = 1.5 - 0.7 * e; this.goal.scale.set(k, 1, k); (this.goal.material as THREE.MeshBasicMaterial).opacity = this.path.length ? 0.85 : Math.max(0, 0.9 - this.gt * 1.6);
    if (this.to) { this.arrow.position.set(this.to.x, this.to.y + Math.abs(Math.sin(t * 3.4)) * 0.45, this.to.z); this.arrow.rotation.y = Math.sin(t * 1.5) * 0.18; this.tt -= dt; if (this.tt <= 0) { this.tt = 0.45; this.trail(); } } CUT.on = true; CUT.p.set(this.x, base + 0.95, this.z); void this.seat;
  }
}
const feet = new Map<string, { w: number; d: number; x: number; z: number; ok: boolean }>();
/** How much floor a piece of furniture takes. */
export function footOf(n: string) { let f = feet.get(n); if (f) return f; const p = part(n), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.n; i++) for (let j = 0; j < 3; j++) { const v = p.pos[i * 3 + j]; if (v < a[j]) a[j] = v; if (v > b[j]) b[j] = v; } f = { w: (b[0] - a[0]) / 2, d: (b[2] - a[2]) / 2, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, ok: a[1] < 0.9 && b[1] > 0.25 }; feet.set(n, f); return f; }
export function blockOf(n: string, x: number, z: number, ry: number, s = 1): Obb | null { const f = footOf(n); if (!f.ok) return null; const c = Math.cos(ry), q = Math.sin(ry); return { x: x + (f.x * c + f.z * q) * s, z: z + (-f.x * q + f.z * c) * s, w: f.w * s, d: f.d * s, r: ry }; }
/** Slab test against an upright box, for tapping buildings. */
export function hitBox(r: THREE.Ray, o: Obb, h: number): number { const c = Math.cos(o.r), s = Math.sin(o.r), ox = r.origin.x - o.x, oz = r.origin.z - o.z, O = [ox * c - oz * s, r.origin.y, ox * s + oz * c], V = [r.direction.x * c - r.direction.z * s, r.direction.y, r.direction.x * s + r.direction.z * c], lo = [-o.w, 0, -o.d], hi = [o.w, h, o.d]; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(V[i]) < 1e-6) { if (O[i] < lo[i] || O[i] > hi[i]) return Infinity; continue; } let p = (lo[i] - O[i]) / V[i], q = (hi[i] - O[i]) / V[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } return a <= b ? a : Infinity; }
