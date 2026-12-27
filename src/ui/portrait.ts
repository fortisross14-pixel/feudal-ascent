/** Faces of everyone you meet, drawn once with the same models the streets use. */
import * as THREE from 'three';
import { act, pose } from '../render/figure.ts';
import { Batch, U } from '../render/mat.ts';
import { mixC } from '../render/kit.ts';
import { chinUp, geoOf, headOf, lookOf, sizeOf, type LookOpt } from '../render/looks.ts';
import type { Stage } from '../render/stage.ts';
import { S, age, type Person } from '../sim/game.ts';
import { h } from './dom.ts';
const PX = 176, done = new Map<string, string>(), q = new Map<string, { p: Person; g: THREE.BufferGeometry; s: number; y: number; hd: number; bg: number; el: HTMLImageElement[] }>();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, 0.1, 20), key = new THREE.DirectionalLight(0xffe6c0, 3), fill = new THREE.HemisphereLight(0xdfe8f4, 0x8a7a60, 1.7), cv = document.createElement('canvas'), P = pose(); cv.width = cv.height = PX; key.position.set(1.4, 2.4, 2.4); scene.add(key, fill);
export function face(p: Person, cls = '', o: LookOpt = {}): HTMLElement {
  const H = S.H[p.h], k = JSON.stringify(lookOf(p, o)) + Math.min(17, age(p)), img = document.createElement('img'), el = h('span.face' + (cls ? '.' + cls : ''), { css: `--h:#${(H?.c1 ?? 0x555555).toString(16).padStart(6, '0')}` }, img); img.alt = ''; img.draggable = false; if (p.d !== undefined) el.classList.add('dead'); const c = done.get(k); if (c) img.src = c; else { const e = q.get(k); if (e) e.el.push(img); else q.set(k, { p, g: geoOf(p, o), s: sizeOf(p), y: chinUp(p), hd: headOf(p), bg: mixC(H?.c1 ?? 0x555555, 0x2a2e30, 0.42), el: [img] }); } return el;
}
/** Draw a few waiting faces. Must run just before the main picture is drawn, in the same frame. */
export function drawFaces(st: Stage) {
  if (!q.size) return; const r = st.r, el = r.domElement; if (el.width < PX || el.height < PX) return; const pr = r.getPixelRatio(), n0 = U.uNight.value, s0 = U.uSnow.value, au = r.shadowMap.autoUpdate; U.uNight.value = 0; U.uSnow.value = 0; r.shadowMap.autoUpdate = false; let i = 0;
  for (const [k, e] of q) { if (i++ >= 2) break; q.delete(k); const b = new Batch(scene, e.g, 1, false); act(P, 'idle', 0.4); P[13] = e.hd; P[7] = 0; b.begin(); b.put(0, 0, 0, 0.32, e.s, 1, P); b.end(); const top = e.y + 0.165 * e.hd * e.s, z = 1.75 * e.s * (0.35 + 0.65 * e.hd); cam.position.set(0, top + 0.05, z); cam.lookAt(0, top - 0.015, 0); scene.background = new THREE.Color(e.bg);
    r.setViewport(0, 0, PX / pr, PX / pr); r.setScissor(0, 0, PX / pr, PX / pr); r.setScissorTest(true); r.render(scene, cam); const c = cv.getContext('2d')!; c.drawImage(el, 0, el.height - PX, PX, PX, 0, 0, PX, PX); const u = cv.toDataURL('image/webp', 0.9); done.set(k, u); for (const im of e.el) im.src = u; b.dispose(); }
  r.setScissorTest(false); r.setViewport(0, 0, st.w, st.h); U.uNight.value = n0; U.uSnow.value = s0; r.shadowMap.autoUpdate = au;
}
