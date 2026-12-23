/** What happens when: views, deeds, days going by, travel, events, saving. */
import { Vector3 } from 'three';
import { JOB, KINGDOMS, PLACES, RM, type Bld } from '../sim/defs.ts';
import * as G from '../sim/game.ts';
import { D, S, SE, age, here, live, me, type R } from '../sim/game.ts';
import { answer, nextCard } from '../sim/events.ts';
import { Town } from '../render/town.ts';
import { WorldMap } from '../render/map.ts';
import { HomeView } from '../render/home.ts';
import { FuneralView, MirrorView } from '../render/arena.ts';
import { snd } from '../audio.ts';
import { app, card, cardOpen, close, fade, hud, idle, isOpen, on, open, refresh, setTags, sheetKey, theme, tick, toast, type Mode } from './shell.ts';
import { play } from './contests.ts';
import * as P from './pages.ts';
import { install, installable } from './install.ts';
import { h, ic, wait } from './dom.ts';
export const SLOTS = [1, 2, 3]; const key = (n = cfg.slot) => `blood-crown-${n}`, old = (n = cfg.slot) => `${key(n)}-old`;
/** Settings, and which of the three lives was played last. */
export const cfg: { music: boolean; fx: boolean; q: number; slot: number } = { music: true, fx: true, q: -1, slot: 1, ...(() => { try { return JSON.parse(localStorage.getItem('blood-crown-cfg') ?? '{}'); } catch { return {}; } })() };
export const saveCfg = () => { try { localStorage.setItem('blood-crown-cfg', JSON.stringify(cfg)); } catch { /* private mode */ } snd.volumes(cfg.music ? 0.7 : 0, cfg.fx ? 0.9 : 0); };
/** True only while a real life is being played: the title and the creator use throwaway worlds that must never be saved. */
export const game = { on: false };
export function save() { if (!game.on || !S || S.over) return; const s = G.dump(); try { localStorage.setItem(key(), s); } catch { try { for (const n of SLOTS) localStorage.removeItem(old(n)); localStorage.setItem(key(), s); } catch { if (!warned) { warned = true; toast({ t: 'This browser has no room left to save', bad: 1, i: 'warning' }); } } } }
let warned = false;
export function saved(n = cfg.slot): G.State | null { for (const k of [key(n), old(n)]) try { const s = JSON.parse(localStorage.getItem(k) ?? 'null'); if (s && s.P && s.D && s.P[s.me] && !s.over) return s; } catch { /* try the older copy */ } return null; }
export const wipe = (n = cfg.slot) => { try { localStorage.removeItem(key(n)); localStorage.removeItem(old(n)); } catch { /* nothing kept, nothing to clear */ } };
// ── where we are looking
const drop = () => { app.town = app.map = app.home = app.mirror = null; };
export function setView(m: 'town' | 'map' | 'home' | 'mirror', snap = true) {
  if (!game.on) return; const st = app.stage; if (m === 'home') { const hm = G.homeHere() ?? G.residence(); if (!hm) return setView('town'); drop(); app.home = new HomeView(hm); app.home.onRoom = i => { if (!app.busy) P.homeSheet(i); }; app.home.onCell = cell; st.show(app.home, snap); if (snap) st.goal.dist = Math.min(app.home.lim.max, app.home.cam.dist * (innerHeight > innerWidth ? 1.32 : 1.14)); }
  else if (m === 'map') { drop(); app.map = new WorldMap(); app.map.onPlace = i => { if (!app.busy && !app.map!.moving) pickPlace(i); }; st.show(app.map, snap); }
  else if (m === 'mirror') { if (app.mode === 'mirror' && app.mirror) return; drop(); app.mirror = new MirrorView(me()); st.show(app.mirror, snap); }
  else { drop(); app.town = new Town(me().at); app.town.onBuilding = b => { if (!app.busy && !app.run) enter(b); else if (app.run) stop(); }; app.town.onPerson = p => { if (!app.busy && !app.run) { app.town!.goPerson(p); P.person(p.id, true); snd.play('tap'); } else if (app.run) stop(); }; st.show(app.town, snap); }
  app.mode = m as Mode; app.season = SE() % 4; st.season = app.season; app.ui.classList.remove('quiet'); st.todRate = 1.1; snd.mode(m === 'map' ? 'road' : 'town'); tagView(); hud();
}
/** Which buildings deserve a second look right now. */
function hot() {
  app.hot.clear(); let bj = '', bv = 0; for (const b of G.bldsOf(me().at)) for (const a of G.acts(b)) { if (a.no) continue; if (a.id.startsWith('job:')) { const j = JOB[a.id.slice(4)], v = G.jobPay(j); if (v > bv) { bv = v; bj = b; } } else if (a.hot && !['trade', 'shop'].includes(a.id) && (a.id !== 'plots' || (!G.residence() && D().coin >= G.plotPrice(0)))) { app.hot.add(b); if (a.id === 'offices') app.hot.add('realm'); } } if (D().coin < 60 && !D().homes.length && bj && !app.run) app.hot.add(bj);
}
export function tagView() {
  if (app.town) { hot(); const t = app.town, hm = t.spotOf('home'), L = t.anchors.map(a => ({ ...a, pr: (app.hot.has(a.id) ? 50 : 0) + (a.id === 'homes' ? -9 : a.p.z / 10), cls: app.hot.has(a.id) ? 'hot' : '' })); void hm; setTags(L); }
  else if (app.map) setTags(app.map.anchors.map(a => { const l = S.L[+a.id], w = S.wars.some(q => q.tgt === l.id), tr = S.tour.some(q => q.p === l.id && q.s === SE()), hm = D().homes.some(q => q.p === l.id), big = a.kind === 'cap' || l.t === 'city'; return { id: a.id, n: a.n, ic: w ? 'battle' : tr ? 'joust' : hm ? 'home' : a.ic, p: a.p, col: KINGDOMS[l.k].c, pr: l.id === me().at ? 99 : w || tr ? 60 : a.kind === 'cap' ? 50 : l.t === 'city' ? 40 : ['port', 'castle'].includes(l.t) ? 20 : 10 - l.id / 100, cls: `${big ? 'big' : ''} ${w || tr ? 'hot' : ''} ${l.id === me().at ? 'here' : ''}`.trim() }; }));
  else if (app.home) setTags(app.home.anchors.map(a => ({ ...a, pr: 1, cls: 'mini' }))); else setTags([]);
}
function enter(b: Bld) { const t = app.town; if (!t) return; if (b === 'home') { setView('home'); P.homeSheet(); return; } t.goTo(b); const s = t.spotOf(b); if (s) app.stage.focus(s.x * 0.85, s.z * 0.8 + 3, Math.min(app.stage.goal.dist, 52)); P.building(b); }
function pickPlace(i: number) { const l = S.L[i]; app.map!.route(i === me().at ? null : i); app.stage.focus(l.x, l.y + 2); P.place(i); snd.play('tap'); }
function cell(x: number, y: number) {
  const v = app.home!, g = v.ghost; if (!g) { if (!v.h.rooms.some(r => r.y === y && x >= r.x && x < r.x + RM[r.t].w) && x >= 0 && y >= 0 && x < v.h.w && y < v.h.h) { P.homeSheet(); P.rooms(); } return; }
  const w = RM[g.t].w; let fx = -1; for (let q = 0; q < w; q++) if (G.free(v.h, x - q, y, w, g.i)) { fx = x - q; break; } if (fx < 0) { v.ghost = null; v.showCells(); toast({ t: 'Never mind', i: 'cross' }); return; }
  v.ghost = null; if (g.i >= 0) { Object.assign(v.h.rooms[g.i], { x: fx, y }); v.rebuild(); tagView(); snd.play('build'); save(); return; } act(() => { const r = G.build(v.h, g.t, fx, y); snd.play(r.bad ? 'no' : 'build'); return r; });
}
// ── doing things
export async function act(f: () => R | void) { if (app.busy) return; stop(); app.busy = true; app.ui.classList.add('busy'); try { await handle(f() ?? {}); } catch (e) { console.error(e); toast({ t: 'Something went wrong there', bad: 1 }); if (app.mode === 'scene') setView('town'); } app.busy = false; app.ui.classList.remove('busy'); settle(); }
async function handle(r: R): Promise<void> {
  if (r.scene) { const from = app.mode, key = sheetKey(); close(true); const w = await play(r.scene), n = r.scene.done(w); if (n.scene) return handle(n); await fade(() => setView(from === 'home' || from === 'map' ? from : 'town')); void key; return handle(n); }
  if (r.act && (app.town || app.home)) { const s = r.days ? 1 : 0; if (app.town) app.town.doing(r.act); if (s) app.stage.todGo = Math.floor(app.stage.tod) + 1; const n = r.act === 'hammer' ? 'anvil' : 'work'; for (let i = 0; i < 3; i++) { snd.play(n); await wait(s ? 330 : 260); } app.town?.doing(null); }
  if (r.t) { toast(r); if (r.bad) snd.play('bad'); else if (r.i === 'ring' || r.i === 'heart') snd.play('heart'); else if (r.i === 'victory') snd.play('grand'); else snd.play('page'); } if (r.go) await go(r.go);
}
async function go(c: string) {
  const [k, a] = c.split(':'); if (k === 'arrive') { close(true); await fade(() => setView('town')); arrive(); } else if (k === 'home') { await fade(() => { close(true); setView('home'); P.homeSheet(); }); snd.play('build'); } else if (k === 'office') { snd.play('grand'); hud(); } else if (k === 'trade') P.trade(); else if (k === 'stock') P.trade(false); else if (k === 'plots') P.plots(); else if (k === 'realm') P.realm('offices', false); else if (k === 'shop') P.shop(a as Bld); else if (k === 'match') P.matchPage(+a); else if (k === 'place') P.pathPage(+a); else if (k === 'person') P.person(+a); else if (k === 'heir') await rise(); else if (k === 'over') await over();
}
function arrive() { const l = here(); const t = G.tourHere(); if (l.ev && l.ev.until >= SE()) toast({ t: G.evText(l), i: 'news' }); else if (t) toast({ t: `A tournament is being held at ${l.n}`, i: 'joust' }); }
/** Bring everything on screen into line with the world after time has passed. */
export function settle() {
  if (S.over || !game.on) return; const s = SE() % 4; if (app.town && (app.town.id !== me().at || app.season !== s)) { const g = { ...app.stage.goal }, same = app.town.id === me().at, L = app.stage.look.clone(), ds = app.stage.dist; setView('town'); if (same) { Object.assign(app.stage.goal, g); app.stage.look.copy(L); app.stage.dist = ds; } } else if (app.home) { if (app.season !== s) { app.season = s; app.stage.season = s; } app.home.rebuild(); tagView(); } else if (app.town) { hot(); tagView(); } hud(); refresh(); save(); pump();
}
export async function pump() {
  if (!game.on || cardOpen() || app.busy || app.mode === 'scene' || app.mode === 'title') return; const n = nextCard(); if (!n) return; stop(); if (n.ev.id === 'death') { close(true); await fade(() => { app.ui.classList.add('quiet'); setTags([]); app.stage.show(new FuneralView(me())); drop(); app.mode = 'scene'; }); snd.mode('grave'); }
  card(n.card, p => { void act(() => answer(n.ev, p)); });
}
/** The heir takes the family's place at the table. */
async function rise() { const p = me(), H = S.H[D().h]; theme(H.c1, H.c2); await fade(() => setView('town')); save(); const o = p.off.length ? G.offName(S.O[p.off[0]], p.f) : ''; await new Promise<void>(r => card({ t: `${p.n} ${H.n}`, d: `Generation ${D().gen}. ${age(p)} years old, with ${G.fmt(D().coin)} crowns${D().biz.length ? `, ${D().biz.length} ${D().biz.length === 1 ? 'business' : 'businesses'}` : ''}${o ? ` and the title of ${o}` : ''}. The name goes on.`, i: 'crown', who: p, mood: 'grand', ch: [{ n: 'Begin', sub: G.claims(p).length ? 'You were born with claims. See Realm' : 'Make them remember you', ic: 'crown', run: () => {} }] }, () => r(), true)); }
async function over() { const H = S.H[D().h], g = D().gen; game.on = false; wipe(); await new Promise<void>(r => card({ t: `The end of House ${H.n}`, d: `${g === 1 ? 'One life' : `${g} generations`}, ${G.yearOf(SE()) - G.YEAR0} years, ${D().done.length} of ${G.GOALS.length} ambitions. No child was left to carry the name.`, i: 'tomb', mood: 'grave', ch: [{ n: 'So be it', ic: 'star', run: () => {} }] }, () => r(), true)); P.to.title(); }
// ── letting the days run
export const stop = () => { if (app.run) { app.run = false; hud(); } };
export async function liveOn() {
  if (app.run) { stop(); return; } if (app.busy || cardOpen() || app.mode === 'scene') return; if (nextCard()) { void pump(); return; } close(true); if (idle()) { if (!app.town) setView('town'); hot(); const b = [...app.hot].find(x => G.acts(x as Bld).some(a => a.grp === 'Work')) ?? G.bldsOf(me().at).find(x => G.acts(x).some(a => a.grp === 'Work')); if (b) { toast({ t: 'Pick some work, then live on', i: 'hourglass' }); enter(b as Bld); return; } } if (!app.town) setView('town'); app.busy = true; app.run = true; hud(); snd.play('page'); let n = 0; const st = app.stage; st.todRate = 0.14; st.tod = 0;
  while (app.run && game.on) {
    const s0 = SE(), g0 = D().routine?.id, r = G.live1(); app.town!.doing(r.act ?? 'idle'); st.todGo = n % 6 < 3 ? 0.17 : 0; if (r.t && (n % 2 === 0 || r.bad)) tick(r.t); snd.play(r.act === 'hammer' ? 'anvil' : 'work'); hud(); n++; await wait(430);
    if (SE() !== s0) { st.season = SE() % 4; const q = G.lastSeason(); tick(`Season: +${q.inc} income, −${q.out} costs`); snd.play('season'); save(); if (game.on && SE() % 4 === 0) try { localStorage.setItem(old(), G.dump()); } catch { /* no room for a second copy */ } } if (S.over || nextCard() || r.bad) break; void g0; if (n > 400) break;
  }
  app.run = false; app.busy = false; st.todRate = 1.1; st.todGo = 0; if (!game.on) return; app.town?.doing(null); if (SE() % 4 === app.season) app.town?.people(); settle();
}
// ── wiring
export function wire() {
  P.to.act = f => void act(f); P.to.view = m => { if (m === 'home') { setView('home'); P.homeSheet(); } else setView(m); }; P.to.save = () => { hud(); save(); }; P.to.goPerson = p => app.town?.goPerson(p);
  P.to.travel = (i, sea) => { if (app.busy) return; if (!app.map) { setView('map'); } close(true); app.busy = true; app.map!.route(i, sea); app.stage.focus((S.L[i].x + here().x) / 2, (S.L[i].y + here().y) / 2 + 2, 44); const foot = setInterval(() => snd.play('hoof'), 190); app.map!.go(i, sea, () => { clearInterval(foot); app.busy = false; void act(() => G.travel(i, sea)); }); };
  on.live = () => void liveOn(); on.menu = () => { if (app.busy && !app.run) return; stop(); menu(); }; on.goal = () => { stop(); P.story('goals'); }; on.who = () => { stop(); P.self('skills'); }; on.place = () => { stop(); P.place(me().at); };
  on.dock = k => { if (app.busy && !app.run) return; const was = app.run; stop(); setTimeout(() => { if (app.busy) { if (was) setTimeout(() => on.dock(k), 300); return; } if (app.home?.ghost) app.home.ghost = null; if (k === 'world') { close(true); setView(app.mode === 'map' ? 'town' : 'map'); } else if (k === 'home') { if (!G.residence()) { toast({ t: 'You own no house yet. Buy land at the town hall or a farm', i: 'home' }); if (app.mode !== 'town') { close(true); setView('town'); } return; } if (app.mode === 'home') { close(true); setView('town'); } else { close(true); setView('home'); P.homeSheet(); } } else { if (app.mode === 'home') setView('town'); if (k === 'self') P.self('skills'); if (k === 'six') P.self('six'); if (k === 'money') P.self('money'); if (k === 'family') P.family(); if (k === 'realm') P.realm(); if (k === 'story') P.story(); } }, was ? 460 : 0); };
  on.tag = id => { if (app.run) { stop(); return; } if (app.busy) return; if (app.town) enter(id as Bld); else if (app.map) pickPlace(+id); else if (app.home && !app.home.ghost) P.homeSheet(+id); };
  on.closed = () => { app.map?.route(null); if (app.mode === 'mirror') setView('town'); else if (app.home) app.home.select(-1); };
  addEventListener('keydown', e => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'Escape' && isOpen()) close(); if (e.key === ' ' && app.mode !== 'title' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); void liveOn(); } }); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (app.mode !== 'title') save(); } }); void Vector3; void live;
}
export const menu = () => open('menu', () => { const sw = (n: string, i: string, k: 'music' | 'fx') => h('button.row', { tap: () => { cfg[k] = !cfg[k]; saveCfg(); refresh(); } }, ic(i), h('div', h('b', n)), h('span.r' + (cfg[k] ? '.good' : '.m'), cfg[k] ? 'On' : 'Off')); return { t: 'Settings', i: ic('menu'), sub: 'Your life is saved as you go', body: [sw('Music', 'music', 'music'), sw('Sounds', 'sound', 'fx'), h('h3', 'Picture'), h('div.seg', [['Automatic', -1], ['Fast', 0], ['Good', 1], ['Best', 2]].map(([n, q]) => h('button' + (cfg.q === q ? '.on' : ''), { tap: () => { cfg.q = q as number; saveCfg(); app.stage.lockQ = cfg.q >= 0; app.stage.setQuality(cfg.q < 0 ? 2 : cfg.q); refresh(); } }, n as string))), installable() ? h('button.row', { tap: () => { close(true); void install(); } }, ic('install'), h('div', h('b', 'Install the game'), h('small', 'Full screen, and works offline'))) : null, h('h3', 'This life'), h('button.row', { tap: () => { save(); close(true); P.to.title(); } }, ic('back'), h('div', h('b', 'Save and leave'), h('small', 'Back to your three lives'))), h('button.row', { tap: () => P.sure('End this family?', 'This life and everything it built will be gone for good.', 'End it', () => { game.on = false; wipe(); app.mode = 'title'; close(true); setTimeout(P.to.title); }) }, ic('trash'), h('div', h('b', 'Delete this life'), h('small', 'The other lives stay'))), h('p', { css: 'margin-top:20px' }, 'Icons from game-icons.net, CC BY 3.0.')] }; }, { root: true });
export { PLACES };
