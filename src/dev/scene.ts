// Any scene on its own, for looking at while building it. Not part of the game.
import { loadKit } from '../render/kit.ts';
import { Stage } from '../render/stage.ts';
import * as G from '../sim/game.ts';
import { make } from './make.ts';
await loadKit(); const q = new URLSearchParams(location.search), n = (k: string, d: number) => +(q.get(k) ?? d);
G.begin({ n: 'Test', f: q.has('f'), k: n('k', 0), look: G.face(n('k', 0), q.has('f')), house: 'Tester', c1: 0x2f5f78, c2: 0xf0e0b8, ch: 'c_star', bg: G.BACK[n('bg', 0)].id, seed: n('seed', 5) });
if (q.has('at')) G.me().at = n('at', 0); if (q.has('season')) G.pass(30 * n('season', 0)); G.S.ev = [];
const s = new Stage(document.getElementById('c') as HTMLCanvasElement); s.lockQ = true; s.season = G.SE() % 4; const v = make(q.get('m') ?? 'town', q); if (q.has('dist')) v.cam.dist = n('dist', 40); if (q.has('pitch')) v.cam.pitch = n('pitch', 0.6); if (q.has('x')) v.cam.x = n('x', 0); if (q.has('z')) v.cam.z = n('z', 0); if (q.has('yaw')) v.cam.yaw = n('yaw', 0); s.show(v); s.tod = s.todGo = n('tod', 0); for (let i = 0; i < n('t', 40); i++) s.step(0.05); s.render(16); document.title = `tris ${s.r.info.render.triangles} calls ${s.r.info.render.calls}`; (window as any).ready = 1;
