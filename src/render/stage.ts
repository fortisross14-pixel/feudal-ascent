/** Renderer, camera, weather and time of day. One view is on stage at a time. */
import * as THREE from 'three';
import { CUT, EYE, U, look } from './mat.ts';
import type { Hero } from './hero.ts';
export interface Anchor { id: string; p: THREE.Vector3; n: string; ic: string; hot?: boolean; kind?: string }
export interface View {
  root: THREE.Group; cam: { x: number; z: number; y?: number; yaw: number; pitch: number; dist: number }; lim: { x: number; z: number; x0?: number; z0?: number; min: number; max: number; pmin?: number; pmax?: number }; sh: number; free?: boolean; anchors?: Anchor[]; indoor?: boolean; snow?: number; fog?: [number, number];
  /** When there is somebody to steer, the camera goes with them and a finger means "walk here". */
  you?: Hero | null; /** Look a little past them. */ lift?: number; lead?(ray: THREE.Ray): void; /** Kept in memory while a room is being visited. */ hold?: boolean;
  update(t: number, dt: number): void; tap?(ray: THREE.Ray): void; dispose?(): void;
}
const C = (h: number) => new THREE.Color(h);
interface Mood { top: THREE.Color; mid: THREE.Color; hor: THREE.Color; sun: THREE.Color; hs: THREE.Color; hg: THREE.Color; si: number; hi: number }
const mood = (top: number, mid: number, hor: number, sun: number, hs: number, hg: number, si: number, hi: number): Mood => ({ top: C(top), mid: C(mid), hor: C(hor), sun: C(sun), hs: C(hs), hg: C(hg), si, hi });
const DAY = [mood(0x3f86c8, 0x9cc8e2, 0xf6ead0, 0xffe0ae, 0xdfeaf6, 0x8f9468, 3.1, 1.25), mood(0x2f7cc9, 0x8cc4e6, 0xfdeec4, 0xffd998, 0xe4ecf2, 0x99925c, 3.4, 1.2), mood(0x5a83ae, 0xc0c4bc, 0xf9cf96, 0xffbe78, 0xf0e2d0, 0x94744c, 3.0, 1.2), mood(0x7894b4, 0xbccad8, 0xeef0f2, 0xffe6cc, 0xdce8f6, 0x9aa0b0, 2.3, 1.45)];
const DUSK = mood(0x46588e, 0xdc9c84, 0xffbe84, 0xffd9bd, 0xc9bede, 0x6a6266, 1.9, 1.0), NIGHT = mood(0x0b1230, 0x1c2a56, 0x38477a, 0x8fb0ff, 0x6a80c0, 0x323a5c, 1.25, 1.05);
const now = mood(0, 0, 0, 0, 0, 0, 1, 1), mix = (o: Mood, a: Mood, b: Mood, t: number) => { for (const k of ['top', 'mid', 'hor', 'sun', 'hs', 'hg'] as const) o[k].copy(a[k]).lerp(b[k], t); o.si = a.si + (b.si - a.si) * t; o.hi = a.hi + (b.hi - a.hi) * t; };
export const NOISE = (() => {
  const n = 128, d = new Uint8Array(n * n * 4), L = (cells: number, s: number) => { const v = Array.from({ length: cells * cells }, (_, i) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); }); return (x: number, y: number) => { const fx = (x / n) * cells, fy = (y / n) * cells, a = Math.floor(fx), b = Math.floor(fy), m = (t: number) => t * t * (3 - 2 * t), u = m(fx - a), w = m(fy - b), g = (i: number, j: number) => v[(j % cells) * cells + (i % cells)]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - w) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * w; }; };
  const a = [L(4, 1), L(8, 2), L(16, 3), L(32, 4)], b = [L(6, 5), L(12, 6), L(24, 7), L(48, 8)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (a[0](x, y) * 0.5 + a[1](x, y) * 0.27 + a[2](x, y) * 0.15 + a[3](x, y) * 0.08); d[i + 1] = 255 * (b[0](x, y) * 0.5 + b[1](x, y) * 0.27 + b[2](x, y) * 0.15 + b[3](x, y) * 0.08); d[i + 2] = 255 * a[3](x, y); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
/** Water. The mesh carries aShore: 1 against the land, 0 in the deep. */
export const WATER = new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: U.uT, uN: { value: NOISE }, uNight: U.uNight, uA: { value: C(0x1d5f7c) }, uB: { value: C(0x58b4b4) }, uH: { value: now.hor }, uFog: { value: new THREE.Vector2(200, 400) }, uK: { value: 1 } },
  vertexShader: 'attribute float aShore; varying vec3 vP; varying float vS, vD; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vS = aShore; vec4 v = viewMatrix*w; vD = -v.z; gl_Position = projectionMatrix*v; }',
  fragmentShader: `uniform float uT,uNight,uK; uniform sampler2D uN; uniform vec3 uA,uB,uH; uniform vec2 uFog; varying vec3 vP; varying float vS,vD;
  void main(){ vec2 p = vP.xz*uK; vec2 w = texture2D(uN,p*.02+uT*.004).rg-.5; float n = texture2D(uN,p*.04+w*.4+vec2(uT*.008,-uT*.005)).r;
    vec3 c = mix(uA,uB,clamp(vS*1.05+(n-.5)*.5,0.,1.)); float wv = texture2D(uN,p*.11+vec2(uT*.017,-uT*.012)+w*.5).g; float wl = smoothstep(.60,.65,wv)*(1.-smoothstep(.65,.74,wv)); c += vec3(.8,.95,1.)*wl*.16;
    float fo = sin(vS*22.-uT*1.2+n*8.); c = mix(c,vec3(.95,.98,.96),smoothstep(.7,1.,fo)*smoothstep(.55,.8,vS)*.6); float gl = texture2D(uN,p*.23+vec2(uT*.03,uT*.02)).b*texture2D(uN,p*.19-vec2(uT*.025,0.)).b; c += vec3(1.,.93,.75)*smoothstep(.56,.68,gl)*.4;
    c = mix(c, uH, .10); c *= mix(vec3(1.), vec3(.30,.40,.68), uNight); c = mix(c,uH,smoothstep(uFog.x,uFog.y,vD)); gl_FragColor = vec4(c, mix(.97,.72,smoothstep(.75,1.,vS)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
export class Stage {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, 0.5, 900); sun = new THREE.DirectionalLight(0xffffff, 3); hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2); sky: THREE.Mesh; view: View | null = null;
  w = 1; h = 1; season = 0; tod = 0; todGo = 0; todRate = 0.35; quality = 2; t = 0; lockQ = false; shake = 0; still = false; inset = { r: 0, b: 0, cr: 0, cb: 0 };
  look = new THREE.Vector3(); yaw = 0; pitch = 0.8; dist = 40; goal = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.8, dist: 40, rate: 5 }; vel = { x: 0, z: 0 }; private ft: number[] = []; private grace = 3; private frame = 0; private snow = 0; private flakes: THREE.Points; locked = () => false; onTap: () => void = () => {}; onQuality: (q: number) => void = () => {};
  constructor(canvas: HTMLCanvasElement) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const sh = this.sun.shadow; this.sun.castShadow = true; sh.mapSize.set(2048, 2048); sh.bias = -0.0006; sh.normalBias = 0.04; sh.radius = 2; sh.intensity = 0.82; this.scene.add(this.sun, this.sun.target, this.hemi); this.scene.fog = new THREE.Fog(0xffffff, 90, 260);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: U.uT, uN: { value: NOISE }, uTop: { value: now.top }, uMid: { value: now.mid }, uHor: { value: now.hor }, uSun: { value: now.sun }, uNight: U.uNight, uDir: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 uTop,uMid,uHor,uSun,uDir; uniform float uNight,uT; uniform sampler2D uN; varying vec3 vD; void main(){ vec3 d = normalize(vD); float h = max(d.y,0.); vec3 c = mix(uHor,uMid,smoothstep(0.,.2,h)); c = mix(c,uTop,smoothstep(.15,.7,h)); float s = max(dot(d,uDir),0.); c += uSun*(pow(s,700.)*2.+pow(s,24.)*.18); float a = atan(d.x,-d.z); float b = texture2D(uN,vec2(a*.5+uT*.002,d.y*.8)).r; c = mix(c,mix(uHor,vec3(1.),.35),smoothstep(.52,.75,b)*smoothstep(.02,.12,h)*smoothstep(.8,.2,h)*(1.-uNight*.8)*.8); float st = texture2D(uN,vec2(a*3.,d.y*6.)).b*texture2D(uN,vec2(a*2.3+.4,d.y*7.)).b; c += vec3(.8,.9,1.)*smoothstep(.62,.72,st)*uNight; gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.sky.frustumCulled = false; this.sky.renderOrder = -5; this.scene.add(this.sky);
    const n = 700, fp = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) fp[i] = Math.random(); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    this.flakes = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uL: { value: new THREE.Vector3() }, uR: { value: 40 }, uA: { value: 0 }, uP: { value: 1 }, uC: { value: C(0xffffff) } }, vertexShader: 'uniform float uT,uR,uP; uniform vec3 uL; varying float vA; void main(){ vec3 p = position; float k = fract(p.x*17.3); p.y = fract(p.y - uT*(.05+k*.04)); p.x = fract(p.x + sin(uT*.4+k*20.)*.01 + uT*.008); vec3 w = uL + (p-vec3(.5,0.,.5))*vec3(uR*2.,uR,uR*2.); vec4 v = viewMatrix*vec4(w,1.); gl_Position = projectionMatrix*v; gl_PointSize = uP*(110.+k*120.)/-v.z; vA = smoothstep(0.,.1,p.y)*smoothstep(1.,.8,p.y); }', fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(uC, smoothstep(.5,.1,d)*uA*vA); }' })); this.flakes.frustumCulled = false; this.flakes.visible = false; this.scene.add(this.flakes);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onLost(); }); canvas.addEventListener('webglcontextrestored', () => location.reload()); this.setQuality(2); this.input(canvas);
  }
  setQuality(q: number) { this.quality = q; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][q])); const z = [1024, 1536, 2048][q]; if (this.sun.shadow.mapSize.x !== z) { this.sun.shadow.mapSize.set(z, z); this.sun.shadow.map?.dispose(); (this.sun.shadow as any).map = null; } this.ft = []; this.grace = 2.5; this.resize(); this.onQuality(q); }
  resize() { this.w = innerWidth; this.h = innerHeight; this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); }
  show(v: View, snap = true) {
    if (this.view && this.view !== v) { this.scene.remove(this.view.root); if (!this.view.hold) this.view.dispose?.(); } this.view = v; this.near = null; CUT.on = false; this.lead = null; this.scene.add(v.root); if (v.you) { v.cam.x = v.you.x; v.cam.z = v.you.z; } const c = v.cam, port = this.h > this.w ? 1.28 : 1; Object.assign(this.goal, { x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw, pitch: c.pitch, dist: Math.min(v.lim.max, c.dist * port) }); this.vel.x = this.vel.z = 0;
    if (snap) { this.look.set(c.x, c.y ?? 0, c.z); this.yaw = c.yaw; this.pitch = c.pitch; this.dist = this.goal.dist; } const f = this.scene.fog as THREE.Fog; [f.near, f.far] = v.fog ?? [90, 260]; (WATER.uniforms.uFog.value as THREE.Vector2).set(f.near, f.far); this.sky.visible = !v.indoor; this.grace = 2.5; this.ft = [];
  }
  /** Lean in on your own hands at work. Holds the distance; null lets the camera go back where the player had it. */
  near: number | null = null;
  /** Move the camera's subject; the player can always pull it back. */
  focus(x: number, z: number, dist?: number, y = 0) { this.goal.x = x; this.goal.z = z; this.goal.y = y; if (dist) this.goal.dist = dist; this.vel.x = this.vel.z = 0; }
  /** Put the view back behind you, as it was when you walked in. */
  centre() { const v = this.view; if (!v) return; const d = Math.PI * 2; this.yaw = v.cam.yaw + ((((this.yaw - v.cam.yaw + Math.PI) % d) + d) % d) - Math.PI; Object.assign(this.goal, { yaw: v.cam.yaw, pitch: v.cam.pitch, dist: Math.min(v.lim.max, v.cam.dist * (this.h > this.w ? 1.28 : 1)), rate: 5 }); }
  /** True once the player has turned or zoomed far from there. */
  astray() { const v = this.view; if (!v?.you || v.free === false || this.near) return false; const c = v.cam, a = Math.abs(Math.sin((this.goal.yaw - c.yaw) / 2)) * 2, q = this.goal.dist / c.dist; return a > 0.5 || q > 1.75 || q < 0.5; }
  onLost: () => void = () => {};
  private applyMood(dt: number) {
    if (this.tod !== this.todGo) { const s = Math.sign(this.todGo - this.tod); this.tod += s * dt * this.todRate; if (s > 0 ? this.tod >= this.todGo : this.tod <= this.todGo) this.tod = this.todGo; } const f = ((this.tod % 1) + 1) % 1, day = DAY[this.season], k = [day, DUSK, NIGHT, NIGHT, DUSK, day], q = f * 5, i = Math.min(4, Math.floor(q)), ss = (x: number) => x * x * (3 - 2 * x); mix(now, k[i], k[i + 1], ss(q - i));
    const nt = Math.max(0, Math.min(1, 1 - Math.abs(f - 0.5) * 4.2 + 0.6)); U.uNight.value = f === 0 ? 0 : nt; const sn = this.season === 3 ? 0.9 : 0; this.snow += (sn - this.snow) * Math.min(1, dt * 2); U.uSnow.value = this.view?.indoor ? 0 : this.snow * (this.view?.snow ?? 1);
    this.sun.color.copy(now.sun); this.sun.intensity = now.si; this.hemi.color.copy(now.hs); this.hemi.groundColor.copy(now.hg); this.hemi.intensity = now.hi; (this.scene.fog as THREE.Fog).color.copy(now.hor); U.uRim.value.copy(now.sun); if (this.view?.indoor) { this.scene.background = C(0x17120f); (this.scene.fog as THREE.Fog).color.set(0x17120f); this.hemi.intensity *= 0.9; } else this.scene.background = null;
    const a = -0.75 + Math.sin(f * Math.PI * 2) * 0.55, e = this.season === 3 ? 0.62 : 0.82; const d = new THREE.Vector3(Math.sin(a) * 0.8, e, Math.cos(a) * 0.72).normalize(); ((this.sky.material as THREE.ShaderMaterial).uniforms.uDir.value as THREE.Vector3).set(d.x, 0.22, -Math.abs(d.z)).normalize();
    const R = (this.view?.sh ?? 30) * Math.min(1.35, Math.max(0.55, this.dist / (this.view?.cam.dist ?? 40))), c = this.sun.shadow.camera, tx = (R * 2) / this.sun.shadow.mapSize.x, lx = Math.round(this.look.x / tx) * tx, lz = Math.round(this.look.z / tx) * tx; this.sun.target.position.set(lx, 0, lz); this.sun.position.set(lx + d.x * R * 2.4, d.y * R * 2.4, lz + d.z * R * 2.4); if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = R * 5.5; c.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.015 + R * 0.0009; }
    this.flakes.visible = this.season === 3 && !this.view?.indoor && !!this.view && this.view.sh < 80; if (this.flakes.visible) { const u = (this.flakes.material as THREE.ShaderMaterial).uniforms; u.uA.value = this.snow * 0.8; u.uL.value.copy(this.look); u.uR.value = this.dist * 0.7; u.uP.value = this.r.getPixelRatio(); }
  }
  step(dt: number) {
    this.t += dt; U.uT.value = this.t; const g = this.goal, v = this.view, k = this.still ? 1 : 1 - Math.exp(-dt * g.rate); if (!v) return; if (this.still) this.shake = 0;
    if (this.vel.x || this.vel.z) { g.x += this.vel.x * dt; g.z += this.vel.z * dt; const q = Math.exp(-dt * 5); this.vel.x *= q; this.vel.z *= q; if (Math.hypot(this.vel.x, this.vel.z) < 0.05) this.vel.x = this.vel.z = 0; }
    if (this.lead && v.you) { this.leadT -= dt; if (this.leadT <= 0) { this.leadT = 0.09; v.lead?.(this.ray(this.lead.x, this.lead.y)); } }
    const L = v.lim; if (v.you) { g.x = v.you.x; g.z = v.you.z; g.y = v.cam.y ?? 0; } g.x = Math.max(L.x0 ?? -L.x, Math.min(L.x, g.x)); if (v.you) { const e = g.dist * Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect * 0.55; g.x = Math.max(v.you.x - e, Math.min(v.you.x + e, g.x)); } g.z = Math.max(L.z0 ?? -L.z, Math.min(L.z, g.z)); if (v.you) g.z += this.cam.aspect > 1 ? (v.lift ?? 0) : v.lift ? (this.w < 600 ? -2 : -0.6) : 0; g.dist = Math.max(L.min, Math.min(L.max, g.dist)); const gd = this.near && v.you ? this.near : g.dist; if (this.near && v.you) { g.x = v.you.x; g.z = v.you.z + this.near * 0.07; g.y = 0.5; } g.pitch = Math.max(L.pmin ?? 0.35, Math.min(L.pmax ?? 1.25, g.pitch));
    this.look.x += (g.x - this.look.x) * k; this.look.y += (g.y - this.look.y) * k; this.look.z += (g.z - this.look.z) * k; this.yaw += (g.yaw - this.yaw) * k; this.pitch += (g.pitch - this.pitch) * k; this.dist += (gd - this.dist) * k;
    const c = this.cam, cp = Math.cos(this.pitch); c.position.set(this.look.x + Math.sin(this.yaw) * cp * this.dist, this.look.y + Math.sin(this.pitch) * this.dist, this.look.z + Math.cos(this.yaw) * cp * this.dist); if (this.shake > 0.001) { const s = this.shake * this.shake * this.dist * 0.018; c.position.x += Math.sin(this.t * 47) * s; c.position.y += Math.sin(this.t * 61) * s; this.shake = Math.max(0, this.shake - dt * 1.8); } c.lookAt(this.look);
    const I = this.inset, ik = 1 - Math.exp(-dt * 7); I.cr += (I.r - I.cr) * ik; I.cb += (I.b - I.cb) * ik; if (I.cr > 0.5 || I.cb > 0.5) c.setViewOffset(this.w, this.h, I.cr / 2, I.cb / 2, this.w, this.h); else if (c.view?.enabled) c.clearViewOffset();
    this.applyMood(dt); look(c); EYE.on = true; v.update(this.t, dt); EYE.on = false; const q = U.uCut.value; if (CUT.on && !v.indoor) { c.updateMatrixWorld(); const e = CUT.p.clone().applyMatrix4(c.matrixWorldInverse); q.set(e.x, e.y, e.z, 2.7); } else q.w = 0;
  }
  render(ms: number) {
    this.frame++; this.r.shadowMap.autoUpdate = this.quality > 0 || this.frame % 3 === 0; if (!this.r.shadowMap.autoUpdate) this.r.shadowMap.needsUpdate = false; this.r.render(this.scene, this.cam);
    if (this.lockQ || document.hidden) return; if (this.grace > 0) { this.grace -= ms / 1000; return; } if (ms < 200) this.ft.push(ms); if (this.ft.length >= 90) { const s = [...this.ft].sort((a, b) => a - b)[45]; this.ft = []; if (s > 25 && this.quality > 0) this.setQuality(this.quality - 1); }
  }
  screen(p: THREE.Vector3): { x: number; y: number; ok: boolean } { const v = p.clone().project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, ok: v.z < 1 }; }
  ray(x: number, y: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.cam); return r.ray; }
  lead: { x: number; y: number } | null = null; private leadT = 0;
  /** With somebody to steer: tap to walk, hold to keep walking, two fingers zoom and turn. On the map: one finger pans. Mouse: wheel zooms, right-drag turns. */
  private input(el: HTMLElement) {
    let hold = 0;
    const P = new Map<number, { x: number; y: number }>(); let moved = 0, pd = 0, pa = 0, last = 0, rb = false;
    const pan = (dx: number, dy: number) => { const g = this.goal, s = (2 * Math.tan((this.cam.fov * Math.PI) / 360) * this.dist) / this.h, sy = s / Math.max(0.35, Math.sin(this.pitch)), c = Math.cos(this.yaw), n = Math.sin(this.yaw); g.x += -dx * s * c - dy * sy * n; g.z += dx * s * n - dy * sy * c; return s; };
    for (const n of ['touchstart', 'touchend']) el.addEventListener(n, e => e.preventDefault(), { passive: false }); // or the browser also clicks whichever button is nearest
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); rb = e.button === 2; if (P.size === 1) moved = 0; this.vel.x = this.vel.z = 0; pd = 0; last = performance.now(); clearTimeout(hold); this.lead = null; if (P.size === 1 && !rb && this.view?.you) { const id = e.pointerId; hold = window.setTimeout(() => { const p = P.get(id); if (p && P.size === 1 && this.view?.you && !this.locked()) { this.lead = { ...p }; this.leadT = 0; moved = 99; this.onTap(); } }, 260); } });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); const v = this.view; if (!v || moved < 7) return; this.goal.rate = 18;
      if (P.size === 1) { if (rb && v.free !== false && v.you) { this.goal.yaw -= dx * 0.006; this.goal.pitch += dy * 0.004; return; } if (v.you) { if (moved > 16 && !this.lead && !this.locked()) { this.lead = { x: p.x, y: p.y }; this.leadT = 0; this.onTap(); } if (this.lead) { this.lead.x = p.x; this.lead.y = p.y; } return; } if (v.free === false) return; if (rb) { this.goal.yaw -= dx * 0.006; this.goal.pitch += dy * 0.004; return; } const s = pan(dx, dy), n = performance.now(), q = Math.max(8, n - last) / 1000; last = n; this.vel.x = (-dx * s) / q * 0.35; this.vel.z = (-dy * s) / q * 0.35; if (this.yaw) { this.vel.x = this.vel.z = 0; } }
      else if (P.size === 2) { this.lead = null; clearTimeout(hold); const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x); if (pd) { this.goal.dist *= pd / d; let k = an - pa; if (k > Math.PI) k -= Math.PI * 2; if (k < -Math.PI) k += Math.PI * 2; if (v.free !== false) this.goal.yaw += k; } pd = d; pa = an; if (!v.you) pan(dx / 2, dy / 2); }
    });
    const up = (e: PointerEvent) => { if (!P.delete(e.pointerId)) return; pd = 0; clearTimeout(hold); if (this.lead) { this.lead = null; this.view?.you?.stop(); } this.goal.rate = 6; if (P.size === 0 && moved < 9 && e.type === 'pointerup') { this.vel.x = this.vel.z = 0; this.onTap(); if (!this.view?.you || !this.locked()) this.view?.tap?.(this.ray(e.clientX, e.clientY)); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { e.preventDefault(); this.goal.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false }); addEventListener('resize', () => this.resize());
  }
}
/** Distance along a ray to an upright pillar, for finger-sized tapping of people and buildings. */
export function hitPillar(r: THREE.Ray, x: number, z: number, rad: number, h: number): number { for (let i = 0; i <= 6; i++) { const y = (h * i) / 6, ox = r.origin.x - x, oy = r.origin.y - y, oz = r.origin.z - z, b = ox * r.direction.x + oy * r.direction.y + oz * r.direction.z, c = ox * ox + oy * oy + oz * oz - rad * rad, d = b * b - c; if (d > 0 && -b > 0) return -b - Math.sqrt(d); } return Infinity; }
export const ground = (r: THREE.Ray, y = 0) => { const t = (y - r.origin.y) / r.direction.y; return t > 0 ? new THREE.Vector3().copy(r.origin).addScaledVector(r.direction, t) : null; };
