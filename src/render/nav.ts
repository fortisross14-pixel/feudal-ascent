/** Where feet can go: a fine grid with path-finding, shared by streets, rooms and your own house. */
export type V2 = [number, number];
export interface Obb { x: number; z: number; w: number; d: number; r: number; /** 1: may be walked over. 2: a lot, walked over and left in the light. */ soft?: 1 | 2 }
export class Nav {
  b: Uint8Array; nx: number; nz: number; x0: number; z0: number; c: number; private g: Float64Array; private from: Int32Array; private seen: Uint32Array; private run = 0;
  constructor(x0: number, z0: number, x1: number, z1: number, c = 0.5) { this.x0 = x0; this.z0 = z0; this.c = c; this.nx = Math.ceil((x1 - x0) / c); this.nz = Math.ceil((z1 - z0) / c); const n = this.nx * this.nz; this.b = new Uint8Array(n); this.g = new Float64Array(n); this.from = new Int32Array(n); this.seen = new Uint32Array(n); }
  private i(x: number, z: number) { const a = Math.floor((x - this.x0) / this.c), b = Math.floor((z - this.z0) / this.c); return a < 0 || b < 0 || a >= this.nx || b >= this.nz ? -1 : b * this.nx + a; }
  private at(i: number): V2 { return [this.x0 + ((i % this.nx) + 0.5) * this.c, this.z0 + (Math.floor(i / this.nx) + 0.5) * this.c]; }
  /** Close every cell the test says yes to. */
  shut(f: (x: number, z: number) => boolean) { for (let i = 0; i < this.b.length; i++) { const [x, z] = this.at(i); if (f(x, z)) this.b[i] = 1; } }
  box(o: Obb, pad = 0.32, v = 1) { const R = Math.hypot(o.w, o.d) + pad + this.c, s = Math.sin(o.r), c = Math.cos(o.r); for (let z = o.z - R; z <= o.z + R; z += this.c) for (let x = o.x - R; x <= o.x + R; x += this.c) { const i = this.i(x, z); if (i < 0) continue; const [px, pz] = this.at(i), dx = px - o.x, dz = pz - o.z; if (Math.abs(dx * c - dz * s) < o.w + pad && Math.abs(dx * s + dz * c) < o.d + pad && this.b[i] !== 1) this.b[i] = v; } }
  /** Open a round patch again, for doorways. */
  clear(x: number, z: number, r: number) { for (let a = -r; a <= r; a += this.c) for (let b = -r; b <= r; b += this.c) { const i = this.i(x + a, z + b); if (i >= 0 && a * a + b * b <= r * r) this.b[i] = 0; } }
  /** Make sure every spot can be walked to: squeeze past furniture (2) where there is no other way, never through walls (1). Then close what is left over. */
  link(sx: number, sz: number, to: V2[]) {
    const N = this.b.length, nx = this.nx, s = this.i(...this.near(sx, sz)); if (s < 0) return; const step = [1, -1, nx, -nx];
    for (const [x, z] of to) {
      const e = this.i(x, z); if (e < 0 || this.b[e] === 1) continue; const g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), Q: number[][] = [[s]]; g[s] = 0;
      for (let k = 0; k < Q.length && g[e] >= k; k++) for (const i of Q[k] ?? []) { if (g[i] !== k) continue; for (const d of step) { const j = i + d; if (j < 0 || j >= N || (Math.abs(d) === 1 && Math.floor(j / nx) !== Math.floor(i / nx)) || this.b[j] === 1) continue; const c = k + (this.b[j] ? 9 : 1); if (c < g[j]) { g[j] = c; from[j] = i; (Q[c] ??= []).push(j); } } }
      if (g[e] < 1e9) for (let i = e; i >= 0; i = from[i]) this.b[i] = 0;
    }
    const seen = new Uint8Array(N), L = [s]; seen[s] = 1; while (L.length) { const i = L.pop()!; for (const d of step) { const j = i + d; if (j < 0 || j >= N || (Math.abs(d) === 1 && Math.floor(j / nx) !== Math.floor(i / nx)) || this.b[j] || seen[j]) continue; seen[j] = 1; L.push(j); } } for (let i = 0; i < N; i++) if (!seen[i] && !this.b[i]) this.b[i] = 1;
  }
  free(x: number, z: number) { const i = this.i(x, z); return i >= 0 && !this.b[i]; }
  /** The closest spot you can stand on. */
  near(x: number, z: number, max = 14): V2 { if (this.free(x, z)) return [x, z]; for (let r = this.c; r < max; r += this.c) { const n = Math.ceil((r * 6.3) / this.c); let best: V2 | null = null, v = 1e9; for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832, i = this.i(x + Math.sin(a) * r, z + Math.cos(a) * r); if (i < 0 || this.b[i]) continue; const q = this.at(i), d = Math.hypot(q[0] - x, q[1] - z); if (d < v) { v = d; best = q; } } if (best) return best; } return [Math.max(this.x0 + 1, Math.min(this.x0 + this.nx * this.c - 1, x)), Math.max(this.z0 + 1, Math.min(this.z0 + this.nz * this.c - 1, z))]; }
  sees(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.c * 0.45)); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (!this.free(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  /** Shortest way round. If the spot cannot be reached, goes as near as it can. */
  path(ax: number, az: number, bx: number, bz: number): V2[] {
    const A = this.near(ax, az), Z = this.near(bx, bz); if (this.sees(A[0], A[1], Z[0], Z[1])) return [Z]; const s = this.i(A[0], A[1]), e = this.i(Z[0], Z[1]), nx = this.nx, id = ++this.run, heap: number[] = [s], key: number[] = [0], ex = e % nx, ez = Math.floor(e / nx);
    const h = (i: number) => { const dx = Math.abs((i % nx) - ex), dz = Math.abs(Math.floor(i / nx) - ez); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); }, push = (i: number, k: number) => { let n = heap.length; heap.push(i); key.push(k); while (n) { const p = (n - 1) >> 1; if (key[p] <= key[n]) break; [heap[p], heap[n]] = [heap[n], heap[p]]; [key[p], key[n]] = [key[n], key[p]]; n = p; } };
    const pop = () => { const r = heap[0], li = heap.pop()!, lk = key.pop()!; if (heap.length) { heap[0] = li; key[0] = lk; let n = 0; for (;;) { let m = n; const l = 2 * n + 1; if (l < heap.length && key[l] < key[m]) m = l; if (l + 1 < heap.length && key[l + 1] < key[m]) m = l + 1; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; [key[m], key[n]] = [key[n], key[m]]; n = m; } } return r; };
    this.g[s] = 0; this.from[s] = -1; this.seen[s] = id; let best = s, bh = h(s), n = 0; while (heap.length && n++ < 60000) { const i = pop(); if (i === e) { best = e; break; } const hi = h(i); if (hi < bh) { bh = hi; best = i; } const x = i % nx, z = Math.floor(i / nx); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Zz = z + dz; if (X < 0 || Zz < 0 || X >= nx || Zz >= this.nz) continue; const j = Zz * nx + X; if (this.b[j] || (dx && dz && (this.b[z * nx + X] || this.b[Zz * nx + x]))) continue; const g = this.g[i] + (dx && dz ? 1.414 : 1); if (this.seen[j] === id && this.g[j] <= g + 1e-6) continue; this.seen[j] = id; this.g[j] = g; this.from[j] = i; push(j, g + h(j)); } }
    const o: V2[] = []; for (let i = best; i >= 0; i = this.from[i]) o.push(this.at(i)); o.reverse(); if (best === e) o[o.length - 1] = Z; const r: V2[] = []; let k = 0; while (k < o.length - 1) { let q = Math.min(o.length - 1, k + 40); while (q > k + 1 && !this.sees(o[k][0], o[k][1], o[q][0], o[q][1])) q--; r.push(o[q]); k = q; } return r.length ? r : [o[0]];
  }
}
