/** Shared pieces for building places out of the kit. */
import * as THREE from 'three';
import { Build, palette, part, shade, type Paint } from './kit.ts';
import { U, WORLD, WORLDDEP } from './mat.ts';
import { NOISE } from './stage.ts';
import { KINGDOMS } from '../sim/defs.ts';
export const paintOf = (k: number, o: Paint = {}): Paint => { const q = KINGDOMS[k]; return { roof: q.roof, roofD: q.roofD, wall: q.wall, wallD: shade(q.wall, -0.1), stone: q.stone, stoneL: q.stoneL, stoneD: q.stoneD, team: q.c, team2: q.c2, ...o }; };
export const kpal = (k: number, o: Paint = {}) => palette(paintOf(k, o));
/** Static scenery, merged into tiles so what is off screen costs nothing. */
export class Tiles {
  m = new Map<string, Build>(); size: number; constructor(size = 26) { this.size = size; }
  at(x: number, z: number) { const k = Math.floor(x / this.size) + ',' + Math.floor(z / this.size); let b = this.m.get(k); if (!b) this.m.set(k, (b = new Build())); return b; }
  put(n: string, pal: Float32Array, x: number, y: number, z: number, ry = 0, s: number | [number, number, number] = 1, jit = 0) { this.at(x, z).put(n, pal, x, y, z, ry, s, jit); }
  done(root: THREE.Object3D) { let t = 0; for (const b of this.m.values()) { if (!b.tris) continue; const g = b.geo(), m = new THREE.Mesh(g, WORLD); m.customDepthMaterial = WORLDDEP; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); t += b.tris; } this.m.clear(); return t; }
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
/** Smooth land noise in 0..1. */
const N = NOISE.image.data as Uint8Array;
export const noise = (x: number, y: number, ch = 0) => { x = ((x % 128) + 128) % 128; y = ((y % 128) + 128) % 128; const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, g = (i: number, j: number) => N[((j & 127) * 128 + (i & 127)) * 4 + ch] / 255; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
export const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A heightfield with painted colours. */
export function land(x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, h: (x: number, z: number) => number, col: (x: number, z: number, y: number, o: THREE.Color) => void): THREE.Mesh {
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), c = new Float32Array(pos.length), dat = new Float32Array((nx + 1) * (nz + 1) * 2).map((_, i) => (i & 1 ? 0 : 23)), idx: number[] = [], o = new THREE.Color(); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = (j * (nx + 1) + i) * 3, x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, y = h(x, z); pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col(x, z, y, o); c[k] = o.r; c[k + 1] = o.g; c[k + 2] = o.b; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if ((i + j) & 1) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aData', new THREE.BufferAttribute(dat, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, WORLD); m.receiveShadow = true; return m;
}
export const freeTree = (o: THREE.Object3D) => o.traverse(m => { const q = m as THREE.Mesh; if (q.geometry && !(q as any).keep) q.geometry.dispose(); });
