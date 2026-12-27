/** One shared look: warm lambert, baked shade, lamplight at night, and a jointed rig in the vertex shader. */
import * as THREE from 'three';
import { shades } from './kit.ts';
/** Anything standing between the camera and the player turns to a fine mesh, so you never lose yourself behind a roof. */
export const CUT = { on: false, p: new THREE.Vector3() };
/** Six points for each of nine skeletons: shoulder, elbow, hip, knee, neck, and (seat, leg length). The first is the standard one, for children and horses. */
export const JOINTS = Array.from({ length: 54 }, (_, i) => new THREE.Vector3(...([[0.19, 1.2, 0], [0.245, 0.98, 0], [0.09, 0.8, 0], [0.095, 0.43, 0], [0, 1.32, 0], [0, 1, 0]] as const)[i % 6]));
export const U = { uJ: { value: JOINTS }, uCut: { value: new THREE.Vector4() }, uT: { value: 0 }, uNight: { value: 0 }, uSnow: { value: 0 }, uWind: { value: 1 }, uRim: { value: new THREE.Color(0xffd9a8) } };
/** Bones. People: 0 torso, 1 head, 2/3 right upper and fore arm, 4/5 left, 6/7 right thigh and shin, 8/9 left. Horse: 11-14 legs, 15 neck. World: 20 flag, 21 wheel, 22 foliage. */
export const B = { torso: 0, head: 1, armR: 2, foreR: 3, armL: 4, foreL: 5, legR: 6, shinR: 7, legL: 8, shinL: 9, hFR: 11, hFL: 12, hBR: 13, hBL: 14, neck: 15, flag: 20, spin: 21, leaf: 22 } as const;
const RIG = /* glsl */`
attribute vec2 aData; uniform float uT, uWind; varying float vGlow; varying float vUp; varying float vWall;
#ifdef RIG
attribute vec4 iA, iB, iC, iD; varying float vFlash; uniform vec3 uJ[54];
void rx(inout vec3 p, inout vec3 n, vec3 o, float a){ float s = sin(a), c = cos(a); p -= o; p.yz = vec2(p.y*c + p.z*s, p.z*c - p.y*s); p += o; n.yz = vec2(n.y*c + n.z*s, n.z*c - n.y*s); }
void rz(inout vec3 p, inout vec3 n, vec3 o, float a){ float s = sin(a), c = cos(a); p -= o; p.xy = vec2(p.x*c - p.y*s, p.x*s + p.y*c); p += o; n.xy = vec2(n.x*c - n.y*s, n.x*s + n.y*c); }
void ry(inout vec3 p, inout vec3 n, vec3 o, float a){ float s = sin(a), c = cos(a); p -= o; p.xz = vec2(p.x*c + p.z*s, p.z*c - p.x*s); p += o; n.xz = vec2(n.x*c + n.z*s, n.z*c - n.x*s); }
void rig(inout vec3 p, inout vec3 n){
  float id = floor(aData.x + .5), b = mod(id, 32.); int J = int(id/32.)*6; vFlash = iD.w;
  if (b < 10.) {
    bool top = true; vec3 S = uJ[J], E = uJ[J+1], H = uJ[J+2], K = uJ[J+3], N = uJ[J+4], X = uJ[J+5], F = vec3(-1.,1.,1.);
    if (b < .5) { top = p.y > H.y + .06; if (!top) { float k = smoothstep(-.09,.09,p.x), a = mix(iC.z, iC.x, k), w = 1. - smoothstep(H.y - .18*X.y, H.y + .08*X.y, p.y); a = p.z > 0. ? max(a, -.1) : min(a, max(.1, a*.75)); rx(p, n, vec3(0., H.y + .04, H.z), a*w*.82); } }
    else if (b < 1.5) { vec3 o = N; p = o + (p - o)*iD.y; rx(p, n, o, -iA.w); ry(p, n, o, iB.w); }
    else if (b < 3.5) { if (b > 2.5) rx(p, n, E, iA.z); rx(p, n, S, iA.x); rz(p, n, S, iA.y); }
    else if (b < 5.5) { if (b > 4.5) rx(p, n, E*F, iB.z); rx(p, n, S*F, iB.x); rz(p, n, S*F, -iB.y); }
    else if (b < 7.5) { if (b > 6.5) rx(p, n, K, -iC.y); rx(p, n, H, iC.x); top = false; }
    else { if (b > 8.5) rx(p, n, K*F, -iC.w); rx(p, n, H*F, iC.z); top = false; }
    if (top) rx(p, n, vec3(0., H.y + .06, H.z), -iD.x);
    // poses are written for the standard legs: shorter or longer ones still end on the floor, and everyone sits on top of the seat
    if (J > 0) { vec2 c = cos(iC.xz), d = cos(iC.xz - iC.yw), r = (H.y - K.y)*c + K.y*d, q = .37*c + .43*d; p.y += iD.z > .5 ? .8 - H.y + X.x : max(r.x, r.y) - H.y - max(q.x, q.y) + .8; }
  } else if (b < 14.5) { float a = b < 11.5 ? iC.x : b < 12.5 ? iC.y : b < 13.5 ? iC.z : iC.w; rx(p, n, vec3(0., .92, b < 12.5 ? .5 : -.52), a); }
  else if (b < 15.5) { rx(p, n, vec3(0., 1.15, .42), iA.w); }
}
#endif
void sway(inout vec3 p){
  float b = floor(aData.x + .5);
  #ifdef WORLD
  if (b == 20.) { float w = sin(p.x*2.3 + p.z*2.3 - uT*4.6)*.12 + sin(p.x*4.1 - uT*7.)*.04; p.z += w*uWind; p.x += w*.4*uWind; }
  else if (b == 22.) { float h = max(p.y - .6, 0.); p.x += sin(uT*1.1 + p.x*.6 + p.z*.4)*.018*h*uWind; p.z += cos(uT*.9 + p.z*.5)*.012*h*uWind; }
  #endif
}`;
/** Drawn into the ground itself: worn setts, tufts and pebbles. vG = paving, grass, bare earth. Fades out where it would only shimmer. */
const SOIL = /* glsl */`
varying vec3 vG; varying vec3 vW;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*7.13 + p.y); }
vec3 soil(vec3 c){
  vec2 w = vW.xz; float px = max(length(dFdx(w)), length(dFdy(w))), near = 1. - smoothstep(.09, .2, px); if (near < .01) return c;
  vec2 b = w + .09*vec2(sin(w.y*1.7 + w.x*.4), sin(w.x*1.3 - w.y*.6));
  if (vG.x > .12) {
    float r = floor(b.y*1.75), f = h1(vec2(r, 7.)); vec2 q = vec2(b.x*(1.05 + .35*f) + f*9., b.y*1.75), i = vec2(floor(q.x), r), u = fract(q) - .5; float k = h1(i), s = step(.2 + .5*k, vG.x);
    vec2 e = abs(u) - vec2(.36, .33) + .05*k; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .07, a = max(px*1.8, .02), m = 1. - smoothstep(-a, a, d);
    vec3 st = c*(.93 + .2*k)*(1. + .16*smoothstep(.12, 0., abs(d + .07))*(-u.y*1.5 - u.x*.6)); c = mix(c, mix(c*.72, st, m), s*near);
  }
  if (vG.y > .25) {
    vec2 q = b*vec2(2.6, 1.9); float r = floor(q.y); q.x += h1(vec2(r, 3.))*5.; vec2 i = vec2(floor(q.x), r), u = fract(q) - .5; float k = h1(i + 17.), t = u.y + .32;
    float bl = 0.; for (float j = -1.; j < 1.5; j++) { float x = u.x - (k - .5)*.35 - j*(.05 + .16*max(t, 0.)); bl = max(bl, smoothstep(.055 + px*.6, .02, abs(x) + .05*max(t, 0.))*step(0., t)*smoothstep(.62 - .12*abs(j), .5 - .12*abs(j), t)); }
    float on = step(.52, k)*smoothstep(.35, .8, vG.y)*near; c = mix(c, c*(k > .77 ? vec3(1.3, 1.26, 1.05) : vec3(.74, .8, .72)), bl*on);
  }
  if (vG.z > .25) {
    vec2 q = b*1.5, i = floor(q), u = fract(q) - .5; float k = h1(i + 41.), g = h1(i.yx + 5.); u -= (vec2(k, g) - .5)*.5; float z = .06 + .1*g, d = length(u*vec2(1., 1.35)) - z, a = max(px, .02);
    float on = step(.68, k)*smoothstep(.3, .8, vG.z)*near; c = mix(c, c*.72, on*(1. - smoothstep(-a, a + .05, length((u + vec2(-.03, .04))*vec2(1., 1.35)) - z))*.8); c = mix(c, c*(1.12 + .2*g) + .02, on*(1. - smoothstep(-a, a, d)));
  }
  return c;
}`;
export interface MatOpt { ground?: boolean; rig?: boolean; map?: THREE.Texture; transparent?: boolean; opacity?: number; rim?: number; side?: THREE.Side }
export function lit(o: MatOpt = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side ?? THREE.DoubleSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  m.defines = o.rig ? { RIG: 1 } : { WORLD: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader  .replace('#include <common>', '#include <common>\n' + RIG + (o.ground ? 'attribute vec3 aG; varying vec3 vG; varying vec3 vW;' : ''))
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal); vec3 P0 = vec3(position); ${o.rig ? 'rig(P0, objectNormal);' : ''}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = P0; sway(transformed); vGlow = aData.y; vUp = objectNormal.y; vWall = aData.x > 22.5 ? 0. : smoothstep(.3,.6,(modelMatrix*vec4(transformed,1.)).y);' + (o.ground ? 'vG = aG; vW = (modelMatrix*vec4(transformed,1.)).xyz;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNight, uSnow, uT; uniform vec3 uRim; varying float vGlow, vUp, vWall; uniform vec4 uCut;${o.rig ? 'varying float vFlash;' : ''}${o.ground ? SOIL : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.ground ? 'diffuseColor.rgb = soil(diffuseColor.rgb);' : ''}${o.rig ? '' : 'if (uCut.w > .01 && vWall > .5) { vec3 q = -vViewPosition; float k = dot(q,uCut.xyz)/dot(uCut.xyz,uCut.xyz); if (k > 0. && k < .965) { float e = length(q - uCut.xyz*k)/(uCut.w*(.35+.65*k)); float n = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if (n > smoothstep(.62,1.,e)*1.02 + .06) discard; } }'}\n${o.rig ? '' : `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9,.94,1.), smoothstep(.45,.8,vUp)*uSnow*step(vGlow,.1)${o.ground ? '*(.96 - .26*smoothstep(.3,.9,vG.x))' : ''});`}`)
      .replace('#include <opaque_fragment>', `
      if (vGlow > 1.5) outgoingLight = diffuseColor.rgb*(1.5 + .35*sin(uT*9.)*sin(uT*5.3)); else if (vGlow > .5) outgoingLight = mix(outgoingLight*.55, diffuseColor.rgb*1.7, uNight);
      { float f = 1. - abs(dot(normalize(vViewPosition), normalize(normal))); outgoingLight += uRim*diffuseColor.rgb*pow(f, 3.)*${(o.rim ?? (o.rig ? 0.5 : 0.12)).toFixed(2)}*(1. - .6*uNight); }
      ${o.rig ? 'outgoingLight = mix(outgoingLight, vec3(1.,.93,.85), clamp(vFlash,0.,1.)*.8);' : ''}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lit' + (o.rig ? 1 : o.ground ? 2 : 0) + (o.rim ?? ''); return m;
}
export function depth(rig: boolean): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.defines = { ...(rig ? { RIG: 1 } : { WORLD: 1 }), DEPTH_PACKING: 3201 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RIG).replace('#include <begin_vertex>', `vec3 transformed = vec3(position); vec3 nn = vec3(0.,1.,0.); ${rig ? 'rig(transformed, nn);' : ''} sway(transformed); vGlow = 0.; vUp = 0.; vWall = 0.;`); };
  m.customProgramCacheKey = () => 'dep' + (rig ? 1 : 0); return m;
}
export const RIGMAT = lit({ rig: true }), RIGDEP = depth(true), WORLD = lit(), GROUND = lit({ ground: true }), WORLDDEP = depth(false);
/** Pose: [armR fwd, armR out, elbowR, headPitch, armL fwd, armL out, elbowL, headYaw, legR, kneeR, legL, kneeL, lean, headScale, seated, flash] */
export type Pose = Float32Array;
const D = new THREE.Object3D();
/** What the camera can see. People outside it are not drawn at all. */
export const EYE = { on: false, f: new THREE.Frustum(), b: new THREE.Sphere(), sees(x: number, y: number, z: number, s: number) { this.b.center.set(x, y + s, z); this.b.radius = 3.2 * s; return this.f.intersectsSphere(this.b); } };
const PV = new THREE.Matrix4(); export const look = (c: THREE.Camera) => { c.updateMatrixWorld(); EYE.f.setFromProjectionMatrix(PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); };
/** A crowd sharing one model. */
export class Batch {
  mesh: THREE.InstancedMesh; n = 0; cap: number; private a: THREE.InstancedBufferAttribute[] = [];
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry, cap: number, shadow = true) {
    this.cap = cap; const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.userData.shade = geo.userData.shade; g.setDrawRange(geo.drawRange.start, geo.drawRange.count);
    for (const k of ['iA', 'iB', 'iC', 'iD']) { const q = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); this.a.push(q); }
    this.mesh = new THREE.InstancedMesh(g, RIGMAT, cap); shades(this.mesh); this.mesh.customDepthMaterial = RIGDEP; this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = true; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  put(x: number, y: number, z: number, ry: number, s: number, w: number, p: Pose, rx = 0, rz = 0) {
    if (this.n >= this.cap || (EYE.on && !EYE.sees(x, y, z, s))) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz, 'YXZ'); D.scale.set(s * w, s, s * w); D.updateMatrix(); this.mesh.setMatrixAt(this.n, D.matrix);
    for (let k = 0; k < 4; k++) (this.a[k].array as Float32Array).set(p.subarray(k * 4, k * 4 + 4), this.n * 4); this.n++;
  }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; for (const q of [this.mesh.instanceMatrix, ...this.a]) q.needsUpdate = true; }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); }
}
