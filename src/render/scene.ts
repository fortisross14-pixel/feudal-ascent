/** Shared pieces for building places out of the kit. */
import * as THREE from 'three';
import { Build, palette, part, shade, shades, type Paint } from './kit.ts';
import { GROUND, U, WORLD, WORLDDEP } from './mat.ts';
import { NOISE } from './stage.ts';
import { KINGDOMS } from '../sim/defs.ts';
export const paintOf = (k: number, o: Paint = {}): Paint => { const q = KINGDOMS[k]; return { roof: q.roof, roofD: q.roofD, wall: q.wall, wallD: shade(q.wall, -0.1), stone: q.stone, stoneL: q.stoneL, stoneD: q.stoneD, team: q.c, team2: q.c2, ...o }; };
export const kpal = (k: number, o: Paint = {}) => palette(paintOf(k, o));
/** Static scenery, merged into tiles so what is off screen costs nothing. */
export class Tiles {
  m = new Map<string, Build>(); size: number; constructor(size = 26) { this.size = size; }
  at(x: number, z: number) { const k = Math.floor(x / this.size) + ',' + Math.floor(z / this.size); let b = this.m.get(k); if (!b) this.m.set(k, (b = new Build())); return b; }
  put(n: string, pal: Float32Array, x: number, y: number, z: number, ry = 0, s: number | [number, number, number] = 1, jit = 0) { this.at(x, z).put(n, pal, x, y, z, ry, s, jit); }
  done(root: THREE.Object3D) { let t = 0; for (const b of this.m.values()) { if (!b.tris) continue; const g = b.geo(0.16), m = new THREE.Mesh(g, WORLD); shades(m); m.customDepthMaterial = WORLDDEP; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); t += b.tris; } this.m.clear(); return t; }
}
const C = new THREE.Color();
/** A two-coloured cloth that moves in the wind. Hangs down from (x,y,z), or flies sideways. */
export function flag(b: Build, x: number, y: number, z: number, w: number, h: number, c1: number, c2: number, ry = 0, tail = 0.25) {
  const nx = 4, ny = 5, i0 = b.pos.length / 3, s = Math.sin(ry), c = Math.cos(ry); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, dx = (u - 0.5) * w, dy = -v * h - (j === ny ? Math.abs(u - 0.5) * -2 * h * tail + h * tail * 0 : 0); b.pos.push(x + dx * c, y + dy, z - dx * s); b.nor.push(s, 0.15, c); C.set(u > 0.24 && u < 0.76 && v > 0.12 && v < 0.75 ? c2 : c1); const k = 1 - 0.12 * v; b.col.push(C.r * k, C.g * k, C.b * k); b.dat.push(v > 0.05 ? 20 : 0, 0); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i0 + j * (nx + 1) + i; b.idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
}
const tops = new Map<string, [number, number, number]>();
export const topOf = (n: string): [number, number, number] => { let t = tops.get(n); if (t) return t; const p = part(n); let y = -1; t = [0, 0, 0]; for (let i = 0; i < p.n; i++) if (p.pos[i * 3 + 1] > y) { y = p.pos[i * 3 + 1]; t = [p.pos[i * 3], y, p.pos[i * 3 + 2]]; } tops.set(n, t); return t; };
/** Chimney smoke, dust and sparks: soft round points that rise and fade. */
export class Smoke {
  pts: THREE.Points; constructor(at: THREE.Vector3[], col = 0xe8e4dc, size = 1.5, rise = 5, per = 6) {
    const n = at.length * per, p = new Float32Array(n * 3), q = new Float32Array(n); at.forEach((a, i) => { for (let j = 0; j < per; j++) { p.set([a.x, a.y, a.z], (i * per + j) * 3); q[i * per + j] = j / per + i * 0.37; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uC: { value: C.clone().set(col) }, uS: { value: size }, uR: { value: rise }, uH: { value: innerHeight }, uNight: U.uNight }, vertexShader: 'attribute float q; uniform float uT,uS,uR,uH; varying float vA; void main(){ float k = fract(q+uT*.11); vec3 p = position; p.y += k*uR; p.x += k*k*uR*.45 + sin(q*30.+uT)*.12*k; vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = uS*(.4+k*1.3)*uH*1.8/-v.z; vA = smoothstep(0.,.12,k)*(1.-k); }', fragmentShader: 'uniform vec3 uC; uniform float uNight; varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(uC*(1.-.6*uNight), smoothstep(.5,.05,d)*vA*.32);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.pts.frustumCulled = false;
  }
}
/** Dust, sparks and petals: quick flecks thrown from a point. */
export class Flecks { m: THREE.InstancedMesh; p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; l: number; s: number; g: number }[] = []; private o = new THREE.Object3D(); private c = new THREE.Color(); constructor(root: THREE.Object3D, n = 90) { this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.m.frustumCulled = false; root.add(this.m); for (let i = 0; i < n; i++) this.p.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 0, s: 1, g: 9 }); } private i = 0;
  burst(x: number, y: number, z: number, n: number, v: number, col: number, s = 1, g = 9, up = 1) { this.live = 1; for (let q = 0; q < n; q++) { const i = this.i++ % this.p.length, a = Math.random() * 6.28, e = Math.random(); Object.assign(this.p[i], { x, y, z, vx: Math.cos(a) * v * e, vz: Math.sin(a) * v * e, vy: (0.4 + Math.random()) * v * 0.7 * up, l: 0.5 + Math.random() * 0.7 + (g < 3 ? 2 : 0), s: s * (0.6 + Math.random()), g }); this.m.setColorAt(i, this.c.set(col).multiplyScalar(0.8 + Math.random() * 0.5)); } this.m.instanceColor!.needsUpdate = true; }
  private live = 1; update(dt: number) { if (this.live <= 0) return; this.live = 0; for (const p of this.p) if (p.l > 0) this.live = 1; this.p.forEach((p, i) => { p.l -= dt; if (p.l > 0) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(0.03, p.y + p.vy * dt); p.z += p.vz * dt; if (p.g < 3) { p.vx *= 0.98; p.vz *= 0.98; p.vy = Math.max(p.vy, -0.9); } } this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(p.l * 5, p.l * 7, 0); this.o.scale.setScalar(p.l > 0 ? p.s * Math.min(1, p.l * 3) : 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.instanceMatrix.needsUpdate = true; } }
/** Smooth land noise in 0..1. */
const N = NOISE.image.data as Uint8Array;
export const noise = (x: number, y: number, ch = 0) => { x = ((x % 128) + 128) % 128; y = ((y % 128) + 128) % 128; const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, g = (i: number, j: number) => N[((j & 127) * 128 + (i & 127)) * 4 + ch] / 255; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
export const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What the ground is made of at the point being painted: paving, grass, bare earth. */
export const GR: [number, number, number] = [0, 0, 0];
/** A heightfield with painted colours. */
export function land(x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, h: (x: number, z: number) => number, col: (x: number, z: number, y: number, o: THREE.Color) => void, core = 0): THREE.Mesh {
  // core: how much of the grid is kept fine around the middle; the far hills need fewer points
  const warp = (a: number, b: number, t: number) => { if (!core) return a + (b - a) * t; const u = t * 2 - 1, s = Math.abs(u) < 0.7 ? (u / 0.7) * core : Math.sign(u) * (core + (1 - core) * Math.pow((Math.abs(u) - 0.7) / 0.3, 1.5)), m = Math.max(-a, b); return Math.max(a, Math.min(b, s * m)); };
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), c = new Float32Array(pos.length), gr = new Float32Array(pos.length), dat = new Float32Array((nx + 1) * (nz + 1) * 2).map((_, i) => (i & 1 ? 0 : 23)), idx: number[] = [], o = new THREE.Color(); let soil = false; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = (j * (nx + 1) + i) * 3, x = warp(x0, x1, i / nx), z = warp(z0, z1, j / nz), y = h(x, z); pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; GR[0] = GR[1] = GR[2] = 0; col(x, z, y, o); gr.set(GR, k); if (GR[0] + GR[1] + GR[2]) soil = true; c[k] = o.r; c[k + 1] = o.g; c[k + 2] = o.b; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if ((i + j) & 1) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aData', new THREE.BufferAttribute(dat, 2)); g.setIndex(idx); g.computeVertexNormals(); if (soil) g.setAttribute('aG', new THREE.BufferAttribute(gr, 3)); const m = new THREE.Mesh(g, soil ? GROUND : WORLD); m.receiveShadow = true; return m;
}
export const freeTree = (o: THREE.Object3D) => o.traverse(m => { const q = m as THREE.Mesh; if (q.geometry && !(q as any).keep) q.geometry.dispose(); });
