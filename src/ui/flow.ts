/** What happens when: views, deeds, days going by, travel, events, saving. */
import { Vector3 } from 'three';
import { BN, JOB, KINGDOMS, LESSONS, PLACES, RANKS, RM, SK, SKILLS, rankOf, type Bld, type Skill } from '../sim/defs.ts';
import * as G from '../sim/game.ts';
import { D, S, SE, age, here, live, me, type Person, type R } from '../sim/game.ts';
import { answer, nextCard } from '../sim/events.ts';
import { Town } from '../render/town.ts';
import { RoomView } from '../render/room.ts';
import { finish, got, lostThing, mineE, offers, stale, stepAt, worked } from '../sim/errands.ts';
import { aimAt, bestJob, check, forget, now, seen, skipAll, tracked } from './guide.ts';
import { shift } from './games.ts';
import { served } from '../sim/jobs.ts';
import { KNOWN } from '../sim/wares.ts';
import { WorldMap } from '../render/map.ts';
import { HomeView } from '../render/home.ts';
import { FuneralView, MirrorView } from '../render/arena.ts';
import { snd } from '../audio.ts';
import { app, card, cardOpen, clockUi, close, fade, hud, gain, nightfall, isOpen, on, open, refresh, setTags, sheetKey, theme, tick, toast, type Mode } from './shell.ts';
import { play } from './contests.ts';
import * as P from './pages.ts';
import { area, kits, lot, mats } from './land.ts';
import * as J from './journal.ts';
import * as A from '../sim/arcs.ts';
import * as O from '../sim/orders.ts';
import { reckon } from '../sim/plans.ts';
import * as store from './store.ts';
import { install, installable } from './install.ts';
import { BUILT, VERSION, update } from './version.ts';
import { ease, h, ic, wait } from './dom.ts';
export const SLOTS = [1, 2, 3]; const key = (n = cfg.slot) => `blood-crown-${n}`, old = (n = cfg.slot) => `${key(n)}-old`;
/** Settings, and which of the three lives was played last. Volumes run from 0 to 10. */
export interface Cfg { mus: number; amb: number; sfx: number; q: number; slot: number; /** How big the words are, stronger contrast, less movement, and work without a clock. */ txt: 0 | 1 | 2; hc: boolean; still: boolean; easy: boolean; /** 1: work is one tap, 0: by hand. */ quick: 0 | 1 }
export const cfg: Cfg = (() => { let o: any = {}; try { o = JSON.parse(localStorage.getItem('blood-crown-cfg') ?? '{}') ?? {}; } catch { /* first time */ } if (o.music === false) o.mus ??= 0; if (o.fx === false) { o.sfx ??= 0; o.amb ??= 0; } return { mus: 7, amb: 6, sfx: 8, q: -1, slot: 1, txt: 0, hc: false, still: matchMedia('(prefers-reduced-motion:reduce)').matches, easy: false, quick: 0, ...o }; })();
export const saveCfg = () => { try { localStorage.setItem('blood-crown-cfg', JSON.stringify(cfg)); } catch { /* private mode */ } snd.volumes(cfg.mus / 10, cfg.sfx / 9, cfg.amb / 10); const c = document.documentElement.classList; c.toggle('t1', cfg.txt === 1); c.toggle('t2', cfg.txt === 2); c.toggle('hc', cfg.hc); c.toggle('still', cfg.still); Object.assign(ease, { still: cfg.still, easy: cfg.easy }); if (app.stage) app.stage.still = cfg.still; };
/** True only while a real life is being played: the title and the creator use throwaway worlds that must never be saved. */
export const game = { on: false };
export function save() { if (game.on && S && !S.over) store.put(key(), G.dump()); }
store.kept.clash = () => { if (behind_) return; behind_ = true; game.on = false; app.run = false; close(true); card({ t: 'This life went on without you', d: 'It was played further in another window or on the installed game. This window is behind, so it will not save over it.', i: 'hourglass', mood: 'bad', ch: [{ n: 'Open the newest', run: () => {} }] }, () => location.reload(), true); }; let behind_ = false;
store.kept.tell = bad => toast(bad ? { t: 'Your life is not being saved. Free some space on this device', bad: 1, i: 'warning' } : { t: 'Saving works again' });
/** A whole, playable life, or null. */
export const parse = (j: string | null): G.State | null => { try { const s = JSON.parse(j ?? 'null'); return s && s.P && s.D && s.L && s.P[s.me] && !s.over ? s : null; } catch { return null; } };
/** The life in a slot; if the newest save is damaged, this morning's copy of it. */
export const saved = (n = cfg.slot): G.State | null => parse(store.get(key(n))) ?? (store.broken(key(n)) || store.get(key(n)) ? parse(store.get(old(n))) : null);
export const mended = (n = cfg.slot) => store.broken(key(n)) && !!parse(store.get(old(n)));
export const savedAt = (n = cfg.slot) => store.when(key(n));
// ── families that have ended
export interface Hall { n: string; c1: number; c2: number; ch: string; gen: number; y0: number; y1: number; first: string; last: string; best: string; goals: number; rich: number }
const HALLS = 'blood-crown-halls';
export const halls = (): Hall[] => { try { return JSON.parse(store.get(HALLS) ?? '{"l":[]}').l ?? []; } catch { return []; } };
const remember = () => { const H = S.H[D().h], L = S.past.map(i => S.P[i]).filter(Boolean), O = ['king', 'duke', 'count', 'baron', 'chancellor', 'bishop', 'marshal', 'abbot', 'guildmaster', 'captain', 'mayor'], top = O.find(o => D().stat['was' + o]); store.put(HALLS, JSON.stringify({ l: [{ n: H.n, c1: H.c1, c2: H.c2, ch: H.ch, gen: D().gen, y0: G.YEAR0, y1: G.yearOf(SE()), first: L[0]?.n ?? me().n, last: L.at(-1)?.n ?? me().n, best: top ?? '', goals: D().done.length, rich: Math.round(Math.max(...S.hist.map(x => x.w), 0)) }, ...halls()].slice(0, 12) })); };
export const wipe = (n = cfg.slot) => { store.put(key(n), null); store.put(old(n), null); };
/** Every name something may be kept under. */
export const KEYS = [...SLOTS.flatMap(n => [key(n), old(n)]), HALLS];
// ── where we are looking
/** The street stays as it was while you are indoors, so you come out where you went in. */
let kept: Town | null = null, was: { id: string; x: number; z: number; ry: number } | null = null, talking = -1;
const drop = () => { if (app.room) was = { id: app.room.id, x: app.room.you.x, z: app.room.you.z, ry: app.room.you.ry }; app.town = app.map = app.home = app.mirror = app.room = null; };
const scrap = () => { if (kept) { kept.hold = false; if (app.stage.view !== kept) kept.dispose(); } kept = null; };
export const dropAll = () => { drop(); scrap(); was = null; };
/** People somebody needs to find must be out in the street. */
/** People with something to say in a story, here. */
const told = () => A.arcs().flatMap(a => { const q = A.stageOf(a); return q?.k === 'see' && live(a.c[q.who])?.at === me().at ? [a.c[q.who]] : []; });
const wanted = () => (G.waiting.v = new Set([...offers().map(e => e.by), ...mineE().flatMap(e => [e.by, ['letter', 'talk'].includes(e.k) ? e.to! : -1]), ...told()]));
/** Somebody who ought to be in the street and is not drawn there yet. */
const missing = (t: Town) => [...t.want].some(q => q >= 0 && live(q)?.at === t.id && !t.where(S.P[q]) && G.whereIs(S.P[q]) === 'street');
const free = () => !app.busy && !app.run && !cardOpen();
const walkOff = () => { if (app.run) stop(); if (isOpen()) close(); };
const meet = (id: number) => { if (app.run) { stop(); return; } if (!free()) return; const p = live(id); if (!p) return; close(true); snd.play('tap'); const v = app.town ?? app.room; talking = id; if (v) v.goPerson(p, () => { if (free() && (app.town ?? app.room) === v) P.person(id, true); }); else P.person(id, true); };
export function setView(m: 'town' | 'map' | 'home' | 'mirror' | 'room', snap = true, id = '') {
  if (!game.on) return; const st = app.stage, port = innerHeight > innerWidth;
  if (m === 'home') { const hm = G.homeHere() ?? G.residence(); if (!hm) return setView('town'); drop(); const v = (app.home = new HomeView(hm)); v.onRoom = i => { if (!app.busy) P.homeSheet(i); }; v.onCell = cell; v.onExit = () => { if (free()) { close(true); void fade(() => setView('town')); } }; if (v.you) v.you.onStep = step; st.show(v, snap); if (snap) st.goal.dist = Math.min(v.lim.max, v.cam.dist * (port ? 1.32 : 1.14)); }
  else if (m === 'map') { drop(); app.map = new WorldMap(); app.map.onPlace = i => { if (!app.busy && !app.map!.moving) pickPlace(i); }; st.show(app.map, snap); }
  else if (m === 'mirror') { if (app.mode === 'mirror' && app.mirror) return; const r = app.room; drop(); if (!r) was = null; app.mirror = new MirrorView(me()); st.show(app.mirror, snap); }
  else if (m === 'room') { drop(); const w = was, v = (app.room = new RoomView(id)); if (w?.id === id) { Object.assign(v.you, { x: w.x, z: w.z, ry: w.ry }); v.cam.x = w.x; v.cam.z = w.z; } was = null; v.onPerson = p => (p.id < 0 ? passing(p) : meet(p.id)); v.onExit = () => void leave(); v.onWalk = walkOff; v.onSpot = k => spot(k); v.you.onStep = step; st.show(v, snap); if (snap && port) st.goal.dist = Math.min(v.lim.max, v.cam.dist * 1.2); }
  else { drop(); was = null; const s = SE() % 4, w = wanted(); if (kept && (kept.id !== me().at || kept.season % 4 !== s || kept.sig !== G.landSig(me().at))) { const o = kept.id === me().at ? kept.you : null; scrap(); street(w); if (o && kept!.you) { const [ox, oz] = kept!.nav.near(o.x, o.z); Object.assign(kept!.you, { x: ox, z: oz, ry: o.ry, walked: o.walked }); } } else if (!kept) street(w); else { kept.want = w; kept.hush(); if (kept.stale || missing(kept)) kept.people(); kept.you?.dress(); } app.town = kept; if (kept!.you) { kept!.cam.x = kept!.you.x; kept!.cam.z = kept!.you.z; } st.show(kept!, snap); }
  app.mode = m as Mode; app.season = SE() % 4; st.season = app.season; app.ui.classList.remove('quiet'); sky(snap); snd.mode(m === 'map' ? 'road' : 'town'); listen(); chores(); tagView(); hud();
}
const calm = () => cfg.still;
const step = () => snd.play('step');
function street(w: Set<number>) { const t = (kept = new Town(me().at, true, w)); t.hold = true; app.lodge.tavern = !!t.spotOf('tavern'); app.lodge.let = !!t.spotOf('let'); t.onBuilding = b => { if (app.run) stop(); else if (free()) enter(b); }; t.onPerson = p => (p.id < 0 ? passing(p) : meet(p.id)); t.onCrowd = tagView; t.onWalk = walkOff; t.onExit = () => { if (free()) { close(true); void fade(() => setView('map')); } }; if (t.you) t.you.onStep = step; t.onHen = () => { const e = got('hens'); if (e) { snd.play(e.ready ? 'good' : 'coin'); toast({ t: e.ready ? `That is all of them. Tell ${live(e.by)?.n}` : `Caught ${e.got} of ${e.n}`, i: 'farm' }); chores(); tagView(); hud(); save(); } }; }
/** Put out whatever today's errands need: a brooch in the mud, a hen worth chasing. */
function chores() { const t = app.town; if (!t) return; const L = mineE().filter(e => e.p === t.id && !e.ready), l = L.find(e => e.k === 'lost'), hen = L.find(e => e.k === 'hens'); t.shine(l ? t.corner(l.to!) : null); t.chase = !!hen; if (hen && !t.hens.length) while (!hen.ready) got('hens'); }
/** Things that happen because of where you are standing. */
function near() { const t = app.town, y = t?.you; if (!t || !y || !free()) return; const e = mineE().find(q => q.k === 'lost' && !q.ready && q.p === t.id); if (e) { const c = t.corner(e.to!); if (Math.hypot(c.x - y.x, c.z - y.z) < 1.5) { got('lost'); snd.play('good'); toast({ t: `There it is: the ${lostThing(e)}. Take it to ${live(e.by)?.n}`, i: 'ring' }); chores(); tagView(); hud(); save(); } } }
export async function inside(id: string) { close(true); await fade(() => setView('room', true, id)); snd.play('door'); }
export async function leave() { if (!app.room || !free()) return; const id = app.room.id; close(true); snd.play('door'); await fade(() => setView('town')); const t = app.town, s = t?.spotOf(id === 'room' ? 'tavern' : id); if (t?.you && s) { [t.you.x, t.you.z] = t.nav.near(s.dx, s.dz); t.you.ry = s.r; t.left = s.id; } }
/** Signs worth a second look. */
function hot() {
  app.hot.clear(); const j = bestJob(); for (const b of G.bldsOf(me().at)) for (const a of G.acts(b)) if (!a.no && a.hot && !['trade', 'shop'].includes(a.id) && a.id !== 'plots') { app.hot.add(b); if (a.id === 'offices') app.hot.add('realm'); } if (D().coin < 60 && !D().homes.length && j && !app.run) app.hot.add(j.b);
}
/** What a place holds for you, seen from the map: people who need help, your house, your land. */
const holdsFor = (id: number): [string, number, string][] => { const q = offers(id).length + A.accepted().filter(a => { const z = A.stageOf(a); return z?.k === 'see' && live(a.c[z.who])?.at === id; }).length, l = G.lotsIn(id).length, o: [string, number, string][] = []; if (D().homes.some(x => x.p === id)) o.push(['home', 0, 'mine']); if (l) o.push(['lot', l, 'mine']); if (q) o.push(['scroll', q, 'ask']); return o; };
const badges = (id: string) => { if (id.startsWith('lot:')) { const [, n, i] = id.split(':'), a = i ? G.lotOf(+n)?.a[+i] : null; return !i ? ['coin'] : !a ? ['plus'] : a.w >= 0 && live(a.w) ? ['handshake'] : ['c_hammer']; } if (id === 'let') return ['key']; if (id.startsWith('h:') || id.startsWith('exit') || id === 'home') return []; const l = G.acts(id as Bld).map(a => a.grp), o: string[] = []; if (l.includes('Work')) o.push('c_hammer'); if (l.includes('Learn')) o.push('scholarship'); if (l.includes('Buy') || id === 'market' || id === 'docks') o.push('bag'); if (id === 'tavern') o.push('key'); if (!G.isOpen(id)) return ['lock']; if (offers().some(e => live(e.by) && G.whereIs(S.P[e.by]) === id)) o.unshift('scroll'); if (O.orders().some(x => x.p === me().at && x.b === id) || O.orderAt(id as Bld)) o.push('quill'); return o; };
const SPI: Record<string, [string, string]> = { work: ['Work', 'c_hammer'], learn: ['Learn', 'scholarship'], buy: ['Buy', 'bag'], rent: ['Room', 'key'] };
type T = Parameters<typeof setTags>[0][number];
/** Marks over people's heads: somebody to help, somebody waiting on you, somebody you love. */
const how = (p: Person) => (p.love > 34 ? ' love' : p.rel < -25 ? ' foe' : p.rel > 25 ? ' pal' : ''), wed_ = (p: Person) => p.sp < 0 && me().sp < 0 && p.f !== me().f && age(p) > 17 && age(p) < 41 && age(me()) > 17 && !G.kin(p) && !['priest', 'monk'].includes(p.role), mk_ = (p: Person) => (p.love > 34 ? 'heart' : p.rel >= -25 && wed_(p) ? 'ring' : p.rel < -25 ? 'fist' : p.rel > 25 ? 'talk' : '');
const folk = (v: Town | RoomView): T[] => { const Q = new Set([...offers().map(e => e.by), ...told()]); return ('walkers' in v ? v.walkers : v.folk).flatMap(w => { const p = w.p; if (p.id < 0) return []; const s = stepAt(p); return s ? [{ id: 'p:' + p.id, n: p.n, ic: '', mark: '✓', p: w.tip, pr: 95, cls: 'quest done' }] : Q.has(p.id) ? [{ id: 'p:' + p.id, n: '', ic: '', mark: '!', p: w.tip, pr: 90, cls: 'quest' }] : p.id === me().sp || G.kin(p) ? [{ id: 'p:' + p.id, n: p.n, ic: 'heart', p: w.tip, pr: 60, cls: 'who' }] : 'host' in w && w.host ? [{ id: 'p:' + p.id, n: p.n, ic: mk_(p) || 'talk', p: w.tip, pr: 80, cls: 'who' + how(p) }] : [{ id: 'p:' + p.id, n: p.n, ic: mk_(p), p: w.tip, pr: how(p) ? 6 : 1, cls: 'who mute' + how(p), near: how(p) || wed_(p) ? 11 : 4.2 }]; }); };
export function tagView() {
  if (app.town) { hot(); const t = app.town; setTags([...t.anchors.map((a): T => { const q = app.hot.has(a.id), hs = a.id.startsWith('h:'), lt = a.id.startsWith('lot:'), own = lt && a.id.split(':').length > 2; return { id: a.id, n: a.n, ic: a.id === 'fair' ? 'flag' : a.id.startsWith('exit') ? 'travel' : a.id === 'home' ? 'home' : lt ? 'lot' : '', p: a.p, pr: (a.id === 'fair' ? 60 : 0) + (q ? 50 : 0) + (hs ? 0 : own ? 40 : lt ? 15 : 20), cls: q || a.id === 'fair' ? 'hot' : hs ? 'who' : own ? 'mine' : '', b: badges(a.id), near: hs ? 8 : undefined }; }), ...folk(t)]); }
  else if (app.room) { const v = app.room, L: T[] = []; for (const k in v.spots) { const l = P.spotActs(v.id, k); if (!l.length) continue; const s = v.spots[k]; L.push({ id: 's:' + k, n: k === 'rent' && v.id === 'room' ? 'Bed' : SPI[k][0], ic: k === 'rent' && v.id === 'room' ? 'bed' : SPI[k][1], p: new Vector3(s[0] + Math.sin(s[2]) * 0.6, 2.5, s[1] + Math.cos(s[2]) * 0.6), pr: 85, cls: 'pin' }); } if (!v.host && !['room', 'let'].includes(v.id) && !v.id.startsWith('h:') && P.spotActs(v.id, 'host').length) L.push({ id: 's:host', n: 'Ask', ic: 'talk', p: new Vector3(v.plan.host[0], 1.8, v.plan.host[1]), pr: 80, cls: 'pin' }); L.push({ id: 'out', n: 'Leave', ic: 'back', p: new Vector3(v.door.x, 0.9, v.door.z + 0.4), pr: 99, cls: 'who' }); setTags([...L, ...folk(v)]); }
  else if (app.map) setTags(app.map.anchors.map(a => { const l = S.L[+a.id], w = S.wars.some(q => q.tgt === l.id), tr = S.tour.some(q => q.p === l.id && q.s === SE()), up = holdsFor(l.id), own = up.some(u => u[2] === 'mine'), er = mineE().some(e => (e.ready ? e.p : e.k === 'afar' ? e.tp : e.p) === l.id && l.id !== me().at), big = a.kind === 'cap' || l.t === 'city'; return { id: a.id, n: a.n, ic: er ? 'handshake' : w ? 'battle' : tr ? 'joust' : a.ic, p: a.p, up, col: KINGDOMS[l.k].c, pr: l.id === me().at ? 99 : er ? 97 : own ? 80 : w || tr ? 60 : a.kind === 'cap' ? 50 : l.t === 'city' ? 40 : ['port', 'castle'].includes(l.t) ? 20 : 10 - l.id / 100, cls: `${big ? 'big' : ''} ${w || tr || er ? 'hot' : ''} ${l.id === me().at ? 'here' : ''}`.trim() }; }));
  else if (app.home) setTags(app.home.anchors.map(a => ({ ...a, pr: 1, cls: 'mini' }))); else setTags([]);
}
/** Why a door will not open, if it will not. */
const shut = (b: string) => (b.startsWith('h:') ? (D().hr >= 23.5 ? 'No answer. They are asleep' : G.inside(b).length ? '' : 'Nobody is at home') : !G.isOpen(b) ? `Closed for the night. ${BN[b as Bld] ? `The ${BN[b as Bld].toLowerCase()} opens` : 'It opens'} at six` : '');
/** Closing time, with you still inside. */
async function locked() { const n = BN[app.room!.id as Bld]?.toLowerCase(); await wait(50); if (!app.room || !free()) return; toast({ t: `Closing time at the ${n}`, i: 'lock' }); await leave(); }
/** Go and find somebody, wherever they are. */
function seek(p: Person) {
  const w = G.whereIs(p), v = app.town ?? app.room; if (v?.where(p)) return meet(p.id); if (app.room && app.room.id !== w) { void leave().then(() => { if (app.town) seek(p); }); return; }
  if (w === 'home') { void fade(() => setView('home')).then(() => P.person(p.id, true)); return; } if (!app.town) { P.person(p.id, true); return; } if (w === 'street') { app.town.call(p); tagView(); meet(p.id); return; } if (app.town.spotOf(w) && !shut(w)) { toast({ t: `${p.n} is ${P.whereW(p).replace(/^./, c => c.toLowerCase())}`, i: 'person' }); enter(w, () => meet(p.id)); return; } toast({ t: `${p.n} is at home. Try again later`, i: 'home' });
}
/** A word with somebody you will never see again. They know things. */
let heard = 0;
function passing(p: Person) {
  const v = app.town ?? app.room; if (!v || !free()) return; close(true); snd.play('tap'); v.goPerson(p, () => { if (!free()) return; snd.play('page'); toast({ t: `"${hearsay(heard++)}"`, i: 'talk' }); setTimeout(() => v.free_(p), 2600); });
}
function hearsay(n: number): string {
  const at = me().at, L = G.nearBy().filter(q => age(q) > 17 && !G.mine(q)), o: string[] = [], W = (q: Person) => P.whereW(q).replace(/^./, c => c.toLowerCase());
  for (const e of offers()) { const q = live(e.by); if (q) o.push(`${q.n} could use a hand. Look ${W(q)}`); }
  for (const q of L.filter(q => q.sp < 0 && q.f !== me().f && age(q) < 32).slice(0, 2)) o.push(`${q.n} is ${age(q)} and still unmarried. Try ${W(q)}`);
  o.push(`This place is known for ${KNOWN[at]}`, 'Robbers on the roads again. Go armed', 'The shops shut at nine. The tavern never does'); const j = bestJob(); if (j) o.push(`They want a ${JOB[j.id.slice(4)].n.toLowerCase()} at the ${BN[j.b as Bld].toLowerCase()}`); if (S.wars.some(w => w.a === me().k || w.d === me().k)) o.push('War again. Bread will go up'); return o[n % o.length];
}
function enter(b: string, then?: () => void) { const t = app.town; if (!t) return; close(true); snd.play('tap'); t.goTo(b, () => { if (!free() || app.town !== t) return; if (b === 'fair') { J.fair(); return; } if (b.startsWith('lot:')) { const q = b.split(':'); if (q[2]) area(+q[1], +q[2], true); else lot(+q[1]); return; } const no = shut(b); if (no) { snd.play('no'); toast({ t: no, i: 'lock' }); return; } if (b === 'home') void fade(() => setView('home')); else if (b === 'homes') P.plots(); else void inside(b).then(then); }); }
/** Walk to a spot in the room and see what it offers. */
function spot(k: string) { const v = app.room; if (!v || !free()) return; close(true); snd.play('tap'); const f = () => { if (free() && app.room === v) P.station(v.id, k); }; if (k === 'host') { const [x, z] = v.plan.host; v.you.go(x, z + 1.6, f); } else v.goSpot(k, f); }
// ── the hour, and what it does to the light and to you
const LIGHT: [number, number][] = [[6, -0.13], [7.5, 0], [17, 0], [19, 0.14], [20.5, 0.25], [22, 0.4], [26, 0.5]];
const lightAt = (t: number) => { for (let i = 1; i < LIGHT.length; i++) if (t <= LIGHT[i][0]) { const [a, x] = LIGHT[i - 1], [b, y] = LIGHT[i]; return x + ((y - x) * Math.max(0, t - a)) / (b - a); } return 0.5; };
/** What can be heard from here. */
function listen() { const l = here(), v = app.room, H = D().hr, busy: Record<string, number> = { city: 1, port: 0.8, town: 0.7, castle: 0.5, fortress: 0.4, village: 0.3, mine: 0.4, abbey: 0.1 }; snd.around({ in: !!v || !!app.home, town: app.map ? 0 : v ? (v.id === 'tavern' ? 1 : v.id === 'market' ? 0.6 : 0.15) : app.home ? 0 : busy[l.t] ?? 0.3, night: H > 20.5 || H < 6, cold: SE() % 4 === 3, sea: l.t === 'port', fire: !!app.home || ['tavern', 'smithy', 'let', 'room'].includes(v?.id ?? '') }); }
export function sky(snap = false) { const st = app.stage, g = S.day + lightAt(D().hr); st.todGo = g; st.todRate = 0.16; if (snap || Math.abs(g - st.tod) > 0.7) st.tod = g; }
let walkT = -1e9, band = [0, 0, 0];
/** The clock runs while you are out and about, and waits while you read, choose or put the tablet down. */
function live_(dt: number) {
  const v = app.town ?? app.room ?? app.home, T = performance.now(); if (v?.you?.moving) walkT = T; const l = D().tut; if (app.busy || app.run || isOpen() || cardOpen() || app.mode === 'map' || (l !== undefined && l < 2) || T - walkT > 15000) return;
  G.drift(dt / 42); if (D().hr >= G.DROP) { void act(() => G.sleep('faint')); return; } sky(); clockUi(); if (app.town?.stale) { app.town.people(true); tagView(); } else if (app.room?.stale) { if (!G.isOpen(app.room.id)) void locked(); else { app.room.fill(); tagView(); } }
}
/** Say so once when a need runs low, and once more when it runs out. */
function nag() { if (app.busy || app.run || cardOpen() || D().tut !== undefined) return; D().need.forEach((v, i) => { const b = v < 10 ? 2 : v < 28 ? 1 : 0; if (b > band[i]) toast({ t: b === 2 ? `${G.NEED[i].no}. ${G.NEED[i].lo.split('. ')[1]}` : G.NEED[i].lo, i: G.NEED[i].i, bad: b === 2 ? 1 : undefined }); band[i] = b; }); }
let day0 = { me: -1, sk: [] as number[], rel: {} as Record<string, number> };
const mark = () => { day0 = { me: S.me, sk: [...me().sk], rel: Object.fromEntries(G.people().filter(p => p.rel).map(p => [p.id, p.rel])) }; };
/** Wake up: where you slept, and what yesterday came to. */
async function morning(w: NonNullable<typeof G.woke.v>) {
  const rows: [string, string, string, string?][] = [], M = (n: number) => `${n < 0 ? '−' : '+'}${G.fmt(Math.abs(n))}`; seen.lived = true; if (w.coin) rows.push(['coin', 'Yesterday\'s coin', M(w.coin), w.coin < 0 ? 'bad' : 'good']);
  if (day0.me === S.me) { me().sk.map((v, i) => ({ s: SKILLS[i], d: v - day0.sk[i] })).filter(x => x.d >= 0.1).sort((a, b) => b.d - a.d).slice(0, 2).forEach(x => rows.push([x.s, SK[x.s].n, `+${x.d.toFixed(1)}`, 'good'])); const p = G.people().filter(p => p.id !== S.me && p.met).map(p => ({ p, d: p.rel - (day0.rel[p.id] ?? 0) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0]; if (p && Math.abs(p.d) >= 3) rows.push([p.d > 0 ? 'talk' : 'fist', p.p.n, p.d > 0 ? 'Closer to you' : 'Further from you', p.d > 0 ? 'good' : 'bad']); }
  const ag = J.again();
  if (w.turn) { rows.push(['calendar', 'A new season brings', M(w.turn.inc), 'good']); if (w.turn.out) rows.push(['bag', 'And it costs', M(-w.turn.out), 'bad']); } store.put(old(), G.dump());
  close(true); await nightfall(w.q, rows, () => { const b = G.myBed(), id = app.room?.id ?? ''; if (w.q !== 'rough' && b) { if (b === 'home') setView('home'); else setView('room', true, b); } else if (w.q === 'bed' && id) setView('room', true, id); else setView('town'); sky(true); hud(); }, ag && !ag.no ? { n: `Straight to work: ${ag.j.n.toLowerCase()}`, f: () => void again_() } : undefined); mark(); band = [0, 0, 0];
}
/** Work with your own hands. */
async function labour(id: string, run = (n: number) => G.work(id, n)) { const j = JOB[id], v = app.room; if (!free()) return; if (cfg.quick || !v || v.id !== j.b) { close(true); await act(() => run(1)); return; } close(true); app.busy = true; let n = 0; try { await new Promise<void>(r => { const t = setTimeout(r, 4000); v.goSpot('work', () => { clearTimeout(t); r(); }); }); v.doing(j.act, j.tool); app.stage.near = innerHeight > innerWidth ? 10 : 8; n = await shift(j.fam, j.lv, j.n, served(j.fam, 1) < 1, { wind: k => v.you.wind(k), hit: (ok, q) => { v.you.strike(j.act, ok, q); if (ok && !calm()) app.stage.shake = Math.max(app.stage.shake, 0.35 + q * 0.12); } }); } finally { v.you.rest(); app.stage.near = null; app.busy = false; } await act(() => run(n)); }
/** Be at the bench where a job is done. */
async function to_(b: string) { if (app.room?.id === b) return true; const no = shut(b); if (no) { toast({ t: no, i: 'lock' }); return false; } await inside(b); return true; }
/** Yesterday's work once more, wherever you are in town. */
async function again_() { const g = J.again(); if (!g || g.no || !free()) return; if (g.j.own) { const [n, i] = g.j.own.split(':').map(Number); await ownLabour(n, i); return; } if (await to_(g.j.b)) await labour(g.j.id); }
async function orderWork(o: O.Order) { const no = O.orderNo(o); if (no || !free()) { if (no) toast({ t: no, bad: 1 }); return; } if (await to_(o.b)) await labour(o.j, n => O.workOrder(o, n)); }
/** Follow the arrow to a door, a person or a sign. */
function aimTo(w: A.Where) { close(true); if (w.p !== undefined) { const p = live(w.p); if (p) seek(p); return; } if (w.b) { const go_ = () => { if (app.room?.id === w.b) { if (w.spot && w.spot !== 'host') spot(w.spot); return; } enter(w.b!, () => { if (w.spot && w.spot !== 'host') spot(w.spot); }); }; if (app.town) go_(); else if (app.room?.id === w.b) go_(); else void fade(() => setView('town')).then(go_); return; } if (w.out) setView('map'); }
/** The same, on your own ground, out in the open. */
async function ownLabour(n: number, i: number) {
  const l = G.lotOf(n), a = l?.a[i]; if (!l || !a || !free()) return; const j = G.ownJob(l, i), no = G.workNo(a); if (no) { toast({ t: no, bad: 1 }); return; } close(true); if (!app.town) await fade(() => setView('town')); const t = app.town!, y = t.you!, s = t.spotOf(`lot:${n}:${i}`); if (!s || cfg.quick) { if (s) { app.busy = true; await new Promise<void>(r => { const q = setTimeout(r, 4000); t.goTo(s.id, () => { clearTimeout(q); r(); }); }); app.busy = false; } await act(() => G.workOwn(l, i, 1)); return; } app.busy = true; let k = 0;
  try { await new Promise<void>(r => { const q = setTimeout(r, 5000); t.goTo(s.id, () => { clearTimeout(q); r(); }); }); y.face(s.x, s.z); t.doing(j.act, j.tool); app.stage.near = innerHeight > innerWidth ? 11 : 9; k = await shift(j.fam, j.lv, j.n, served(j.fam, 1) < 1, { wind: q => y.wind(q), hit: (ok, q) => { y.strike(j.act, ok, q); if (ok && !calm()) app.stage.shake = Math.max(app.stage.shake, 0.35 + q * 0.12); } }); } finally { t.doing(null); y.rest?.(); app.stage.near = null; app.busy = false; } await act(() => G.workOwn(l, i, k));
}
function pickPlace(i: number) { const l = S.L[i]; app.map!.route(i === me().at ? null : i); app.stage.focus(l.x, l.y + 2); P.place(i); snd.play('tap'); }
function cell(x: number, y: number) {
  const v = app.home!, g = v.ghost; if (!g) { if (!v.h.rooms.some(r => r.y === y && x >= r.x && x < r.x + RM[r.t].w) && x >= 0 && y >= 0 && x < v.h.w && y < v.h.h) { P.homeSheet(); P.rooms(); } return; }
  const w = RM[g.t].w; let fx = -1; for (let q = 0; q < w; q++) if (G.free(v.h, x - q, y, w, g.i)) { fx = x - q; break; } if (fx < 0) { v.ghost = null; v.showCells(); v.plan(false); toast({ t: 'Never mind', i: 'cross' }); return; }
  v.ghost = null; v.plan(false); if (g.i >= 0) { Object.assign(v.h.rooms[g.i], { x: fx, y }); v.rebuild(); tagView(); snd.play('build'); save(); return; } act(() => { const r = G.build(v.h, g.t, fx, y); snd.play(r.bad ? 'no' : 'build'); return r; });
}
// ── doing things
export async function act(f: () => R | void) { if (app.busy) return; stop(); const who = S.me, sk0 = [...me().sk], c0 = D().coin; won = null; app.busy = true; app.ui.classList.add('busy'); try { await handle(f() ?? {}); const w = G.woke.v; G.woke.v = null; if (w && w.q !== 'camp' && !S.over && me().d === undefined && game.on) await morning(w); else if (w) { mark(); sky(); } } catch (e) { console.error(e); toast({ t: 'Something went wrong there', bad: 1 }); if (app.mode === 'scene') setView('town'); } app.busy = false; app.ui.classList.remove('busy'); if (S.me === who && game.on && !S.over) reap(sk0, c0); settle(); }
let won: R | null = null;
/** Show what a deed taught you. */
function reap(sk0: number[], c0: number) { const L = me().sk.map((v, i) => ({ s: SKILLS[i] as string, n: SK[SKILLS[i]].n, a: sk0[i], b: v, r: rankOf(v) > rankOf(sk0[i]) ? `Now ${RANKS[rankOf(v)]}` : undefined })).filter(x => x.b - x.a >= 0.05).sort((a, b) => b.b - b.a - (a.b - a.a)).slice(0, 2), r = won as R | null; if (!L.length) return; if (L.some(x => x.r)) snd.play('good'); gain(r?.days && r.act ? Math.round((D().coin - c0) * 10) / 10 : 0, L); }
async function handle(r: R): Promise<void> {
  if (r.scene) { const from = app.mode, key = sheetKey(); close(true); const w = await play(r.scene), n = r.scene.done(w); if (n.scene) return handle(n); const rid = app.room?.id ?? ''; await fade(() => (from === 'room' && rid ? setView('room', true, rid) : setView(from === 'home' || from === 'map' ? from : 'town'))); void key; return handle(n); }
  won = r; const v = app.town ?? app.room ?? app.home; if (r.act && v) { const s = r.days ? 1 : 0; v.doing(r.act, r.tool); if (s) sky(); const n = r.act === 'hammer' ? 'anvil' : 'work'; for (let i = 0; i < 3; i++) { snd.play(n); await wait(s ? 330 : 260); } v.doing(null); }
  if (r.t) { if (!(r.days && r.act && !r.bad)) toast(r); if (r.bad) snd.play('bad'); else if (r.i === 'ring' || r.i === 'heart') snd.play('heart'); else if (r.i === 'victory') snd.play('grand'); else snd.play('page'); } if (r.go) await go(r.go);
}
async function go(c: string) {
  const [k, a] = c.split(':'); if (k === 'arrive') { close(true); await fade(() => setView('town')); arrive(); } else if (k === 'in') await inside(a); else if (k === 'away') close(); else if (k === 'home') { await fade(() => { close(true); setView('home'); P.homeSheet(); }); snd.play('build'); } else if (k === 'office') { snd.play('grand'); hud(); } else if (k === 'trade') P.trade(); else if (k === 'stock') P.trade(false); else if (k === 'plots') P.plots(); else if (k === 'mats') mats(); else if (k === 'kits') kits(a as 'r' | 'w'); else if (k === 'crew') { app.town?.people(); tagView(); } else if (k === 'raise') { const from = app.home; snd.play('build'); await fade(() => { if (from && D().homes.includes(from.h)) setView('home'); else if (app.town || from) setView('town', !app.town); }); } else if (k === 'realm') P.realm('offices', false); else if (k === 'shop') P.shop(a as Bld); else if (k === 'match') P.matchPage(+a); else if (k === 'place') P.pathPage(+a); else if (k === 'person') P.person(+a); else if (k === 'heir') await rise(); else if (k === 'skip') P.skip(); else if (k === 'over') await over();
}
function arrive() { const l = here(), e = got('afar'); if (e) { const r = finish(e); toast({ t: `Parcel delivered. ${r.t}`, i: 'handshake' }); snd.play('good'); } const t = G.tourHere(); if (l.ev && l.ev.until >= SE()) toast({ t: G.evText(l), i: 'news' }); else if (t) toast({ t: `A tournament is being held at ${l.n}`, i: 'joust' }); }
/** Tell of stories that have moved on, and projects that are done. */
function moved() { for (const e of worked()) { snd.play('good'); toast({ t: `That shift was for ${live(e.by)?.n}. Tell them`, i: 'handshake' }); } for (const a of A.stir()) { const q = A.stageOf(a); if (q) { snd.play('good'); toast({ t: q.n(A.ctx(a)), i: A.taleOf(a).i }); } } for (const q of reckon()) { snd.play('grand'); toast({ t: `Done: ${q.n}. Prestige +2`, i: q.i }); } }
/** Bring everything on screen into line with the world after time has passed. */
export function settle() {
  if (S.over || !game.on) return; moved(); const s = SE() % 4; stale(); sky(); if (app.town && (app.town.id !== me().at || app.season !== s || app.town.sig !== G.landSig(me().at))) setView('town', app.town.id !== me().at); else if (app.room && (kept?.id !== me().at || app.season !== s)) { if (kept?.id !== me().at) setView('town'); else setView('room', false, app.room.id); } else if (app.home) { if (app.season !== s) { app.season = s; app.stage.season = s; } app.home.rebuild(); tagView(); } else { chores(); tagView(); } if (app.town) { const w = wanted(), t = app.town; t.want = w; if (t.stale || missing(t)) { t.people(!t.stale || D().hr > 7); tagView(); } } else if (app.room) { const r = app.room; if (!G.isOpen(r.id)) { void locked(); } else if (r.stale) { r.fill(); tagView(); } } hud(); refresh(); save(); pump();
}
export async function pump() {
  if (!game.on || cardOpen() || app.busy || app.mode === 'scene' || app.mode === 'title' || (D().tut !== undefined && D().tut! < 2)) return; const n = nextCard(); if (!n) return; stop(); if (n.ev.id === 'death') { close(true); await fade(() => { app.ui.classList.add('quiet'); setTags([]); app.stage.show(new FuneralView(me())); drop(); app.mode = 'scene'; }); snd.mode('grave'); }
  card(n.card, p => { void act(() => answer(n.ev, p)); });
}
/** The heir takes the family's place at the table. */
async function rise() { const p = me(), H = S.H[D().h]; theme(H.c1, H.c2); await fade(() => setView('town')); save(); const o = p.off.length ? G.offName(S.O[p.off[0]], p.f) : ''; await new Promise<void>(r => card({ t: `${p.n} ${H.n}`, d: `Generation ${D().gen}. ${age(p)} years old, with ${G.fmt(D().coin)} crowns${D().biz.length ? `, ${D().biz.length} ${D().biz.length === 1 ? 'business' : 'businesses'}` : ''}${o ? ` and the title of ${o}` : ''}. The name goes on.`, i: 'crown', who: p, mood: 'grand', ch: [{ n: 'Begin', sub: G.claims(p).length ? 'You were born with claims. See Realm' : 'Make them remember you', ic: 'crown', run: () => {} }] }, () => r(), true)); }
async function over() { const H = S.H[D().h], g = D().gen; game.on = false; remember(); wipe(); await new Promise<void>(r => card({ t: `The end of House ${H.n}`, d: `${g === 1 ? 'One life' : `${g} generations`}, ${G.yearOf(SE()) - G.YEAR0} years, ${D().done.length} of ${G.GOALS.length} ambitions. No child was left to carry the name. They will be remembered on the first page.`, i: 'tomb', mood: 'grave', ch: [{ n: 'So be it', ic: 'star', run: () => {} }] }, () => r(), true)); P.to.title(); }
// ── letting the days run
export const stop = () => { if (app.run) { app.run = false; hud(); } };
/** Be where the days will be spent: the forge, the desk, or your own bed. */
async function post(): Promise<void> {
  const f = D().fill, j = G.jobNow(), l = G.studyNow(); let b = '', k = 'rent'; if (f === 'job' && j?.own) { if (!app.town) await fade(() => setView('town')); await new Promise<void>(z => { const t = setTimeout(z, 4000); app.town!.goTo('lot:' + j.own, () => { clearTimeout(t); z(); }); }); return; } if (f === 'job' && j) { b = j.b; k = 'work'; } else if (f === 'study' && l && !l.home) { b = G.bldsOf(me().at).find(x => LESSONS[x]?.some(q => q[0] === l.s)) ?? ''; k = 'learn'; } else { const q = G.myBed(); if (q === 'home') { if (!app.home) await fade(() => setView('home')); return; } b = q; }
  if (!b) { if (!app.town) await fade(() => setView('town')); return; } if (app.room?.id !== b) await inside(b); const v = app.room; if (v?.spots[k]) await new Promise<void>(z => { const t = setTimeout(z, 3500); v.goSpot(k, () => { clearTimeout(t); z(); }); });
}
/** Let up to n days go by. Anything that needs an answer ends it. */
export async function liveOn(n: number) {
  if (app.busy || cardOpen() || app.mode === 'scene') return; close(true); if (nextCard()) { void pump(); return; } app.busy = true; aimAt(null); await post(); if (!game.on) { app.busy = false; return; } app.run = true; hud(); snd.play('page'); const st = app.stage, day1 = S.day, coin1 = D().coin, sk1 = [...me().sk], me1 = S.me; let bad = '', turn = 0, cost = 0;
  for (let i = 0; i < n && app.run && game.on; i++) {
    const s0 = SE(), r = G.autoDay(), v = app.town ?? app.room ?? app.home; v?.doing(r.act ?? 'idle', r.tool); st.todRate = 2.2; st.todGo = Math.floor(st.tod) + 1; if (r.t && (i % 2 === 0 || r.bad)) tick(r.t); snd.play(r.act === 'hammer' ? 'anvil' : 'work'); hud(); const w = G.woke.v; G.woke.v = null; await wait(Math.max(150, 470 - i * 12));
    if (SE() !== s0) { st.season = SE() % 4; if (w?.turn) { turn += w.turn.inc; cost += w.turn.out; } if (w?.turn) tick(`${['Spring', 'Summer', 'Autumn', 'Winter'][SE() % 4]}: +${G.fmt(w.turn.inc)}, −${G.fmt(w.turn.out)}`); snd.play('season'); save(); if (game.on) store.put(old(), G.dump()); } if (S.over || nextCard()) break; if (r.bad) { bad = r.t ?? ''; break; }
  }
  app.run = false; app.busy = false; sky(true); if (!game.on) return; mark(); if (bad) toast({ t: bad, bad: 1 }); (app.town ?? app.room ?? app.home)?.doing(null); if (S.day > day1 && S.me === me1 && !S.over) { const k = S.day - day1, M = (n: number) => `${n < 0 ? '−' : '+'}${G.fmt(Math.abs(n))}`, food = G.homeHere() ? 0 : Math.min(k * G.BOARD, k * 2), all = D().coin - coin1, r: [string, string, string, string?][] = [['coin', 'Work, less lessons and small costs', M(all + food - turn + cost), all + food - turn + cost < 0 ? 'bad' : 'good']]; if (food) r.push(['dining', 'Meals at the inn', M(-food), 'bad']); if (turn) r.push(['calendar', 'Seasons brought', M(turn), 'good']); if (cost) r.push(['bag', 'Rent, food and wages', M(-cost), 'bad']); me().sk.map((v, i) => ({ s: SKILLS[i], d: v - sk1[i] })).filter(x => x.d >= 0.1).sort((a, b) => b.d - a.d).slice(0, 2).forEach(x => r.push([x.s, SK[x.s].n, `+${x.d.toFixed(1)}`, 'good'])); J.gone(k, r); } settle();
}
/** The first look at yourself. */
export function hello() { const p = me(), st = app.stage; st.goal.dist = st.dist = 9; st.goal.pitch = st.pitch = 0.42; st.inset.b = innerHeight * 0.34; app.ui.classList.add('quiet'); setTimeout(() => card({ t: `This is you, ${p.n}`, d: `Eighteen years old, new in ${here().n}, with ${G.fmt(D().coin)} crowns to your name. The gold ring is always you.`, i: 'star', ch: [{ n: 'Stand up straight', run: () => {} }] }, () => { app.ui.classList.remove('quiet'); st.inset.b = 0; st.goal.dist = 23; st.goal.pitch = 0.8; hud(); }), 700); }
const ready = () => card({ t: 'You know enough', d: 'Work, learn, eat, see people, sleep. When you want years to pass, let time go by from your bed. The map leads to thirty-six towns.', i: 'crown', mood: 'grand', ch: [{ n: 'Off I go', run: () => {} }] }, () => { hud(); tagView(); }, true);
// ── wiring
export function wire() {
  P.to.act = f => void act(f); P.to.view = m => { if (m === 'home') { setView('home'); P.homeSheet(); } else if (m === 'mirror' && app.mode === 'mirror') return; else setView(m); }; P.to.save = () => { hud(); save(); }; P.to.goPerson = seek; P.to.job = id => void labour(id); P.to.own = (n, i) => void ownLabour(n, i); P.to.go = b => enter(b); P.to.hud = hud; P.to.run = n => void liveOn(n); P.to.order = o => void orderWork(o); P.to.aim = aimTo; P.to.bed = P.bed; P.to.again = () => { close(true); void again_(); }; P.to.story = () => P.story('you'); P.to.family = () => P.family(); P.to.biz = i => P.biz(i); P.to.skip = P.skip; P.to.lodge = () => { const l = G.lodging(); if (l) { close(true); void inside(l.k ? 'let' : 'room'); } }; app.stage.locked = () => app.busy || cardOpen(); app.stage.onLost = () => { save(); store.parting(); setTimeout(() => { if (app.stage.r.getContext().isContextLost()) card({ t: 'The picture went away', d: 'Your tablet needed the memory. Your life is saved.', i: 'eye', ch: [{ n: 'Bring it back', run: () => {} }] }, () => location.reload(), true); }, 2500); }; setInterval(() => { if (!document.hidden && game.on && app.mode !== 'scene') listen(); }, 9000); setInterval(() => { if (!game.on || document.hidden || app.mode === 'scene' || app.mode === 'title') { return; } near(); live_(0.25); nag(); check(ready); const s = now(); aimAt(s); }, 250); void tracked; void forget;
  P.to.travel = (i, sea) => { if (app.busy) return; if (!app.map) { setView('map'); } close(true); app.busy = true; app.map!.route(i, sea); app.stage.focus((S.L[i].x + here().x) / 2, (S.L[i].y + here().y) / 2 + 2, 44); const foot = setInterval(() => snd.play('hoof'), 190); app.map!.go(i, sea, () => { clearInterval(foot); app.busy = false; void act(() => G.travel(i, sea)); }); };
  on.live = () => { if (app.run) stop(); else if (!app.busy && !cardOpen()) P.bed(); }; on.menu = () => { if (app.busy && !app.run) return; stop(); menu(); }; on.goal = () => { stop(); J.today(); }; on.who = () => { stop(); P.self('skills'); }; on.place = () => { stop(); P.place(me().at); };
  on.dock = k => { if (app.busy && !app.run) return; const was = app.run; stop(); setTimeout(() => { if (app.busy) { if (was) setTimeout(() => on.dock(k), 300); return; } if (app.home?.ghost) { app.home.ghost = null; app.home.plan(false); app.home.showCells(); } if (k === 'world') { close(true); setView(app.mode === 'map' ? 'town' : 'map'); } else if (k === 'home') { if (!G.residence() || !G.homeHere()) { if (app.mode === 'home') setView('town'); J.holdings(); return; } if (app.mode === 'home') { close(true); setView('town'); } else { close(true); setView('home'); P.homeSheet(); } } else { if (app.mode === 'home') setView('town'); if (k === 'self') P.self('skills'); if (k === 'six') P.self('six'); if (k === 'money') P.self('money'); if (k === 'family') P.family(); if (k === 'people') J.people(); if (k === 'today') J.today(true); if (k === 'realm') P.realm(); if (k === 'story') P.story(); } }, was ? 460 : 0); };
  on.tag = id => { if (app.run) { stop(); return; } if (app.busy) return; if (id.startsWith('p:')) meet(+id.slice(2)); else if (id.startsWith('s:')) spot(id.slice(2)); else if (id === 'out') app.room?.leave(() => void leave()); else if (app.town && id.startsWith('exit')) { const e = app.town.exits[+id.slice(4)]; close(true); app.town.you?.go(e.x, e.z, () => app.town?.onExit()); } else if (app.town) enter(id); else if (app.map) pickPlace(+id); else if (app.home && !app.home.ghost) { app.home.goRoom(+id); P.homeSheet(+id); } };
  on.closed = () => { app.map?.route(null); const w = was; if (app.mode === 'mirror') { if (w) setView('room', true, w.id); else setView('town'); } else if (talking >= 0) { (app.town ?? app.room)?.free_(S.P[talking]); talking = -1; } if (app.home) app.home.select(-1); };
  addEventListener('keydown', e => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'Escape' && isOpen()) close(); if (e.key === ' ' && app.mode !== 'title' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); on.live(); } }); addEventListener('pagehide', () => { save(); store.parting(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (app.mode !== 'title') save(); store.parting(); } else if (game.on) void store.behind(key()).then(b => { if (b && game.on) store.kept.clash(key()); }); }); void Vector3; void live;
}
let asking = false, watch = 0;
const ago = (t: number) => { const s = (Date.now() - t) / 1000; return !t ? 'Not saved yet' : s < 20 ? 'Saved just now' : s < 90 ? 'Saved a minute ago' : s < 3600 ? `Saved ${Math.round(s / 60)} minutes ago` : `Last saved at ${new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; };
const saveSay = () => (store.kept.bad ? 'Not being saved. Free some space on this device' : ago(Math.max(store.kept.at, savedAt())));
/** A life as a file: to keep, to send, or to carry into the installed game, which keeps its own saves. */
export async function toFile(n = cfg.slot) {
  const j = store.get(key(n)), s = parse(j); if (!j || !s) { toast({ t: 'There is no life here to save', bad: 1 }); return; } const p = s.P[s.me], f = new File([store.seal(j)], `Blood and Crown - ${p.n} ${s.H[s.D.h].n}.json`.replace(/[^\w .-]/g, ''), { type: 'application/json' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); toast({ t: 'Keep that file somewhere safe' }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const u = URL.createObjectURL(f), a = h('a', { href: u, download: f.name }) as HTMLAnchorElement; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); toast({ t: 'Saved as a file, in your downloads' });
}
/** Bring a life in from a file, into a slot. The life that was there is only replaced if you say so. */
export function fromFile(n: number, done: () => void) {
  const e = h('input', { type: 'file', accept: '.json,application/json' }) as HTMLInputElement; e.addEventListener('change', async () => { const f = e.files?.[0]; if (!f) return; const u = store.unseal(f.size < 3e7 ? await f.text() : ''), s = u.ok ? parse(u.json) : null; if (!s) { toast({ t: 'That file is not a life from this game, or it is damaged', bad: 1 }); return; } try { G.load(JSON.parse(u.json)); } catch { toast({ t: 'That life could not be read', bad: 1 }); return; } store.put(key(n), u.json); store.put(old(n), null); const ok = await store.verify(key(n)); toast(ok ? { t: `Welcome back, ${s.P[s.me].n}`, i: 'crown' } : { t: 'It could not be kept. Free some space first', bad: 1 }); done(); }); e.click();
}
const LEVEL = (v: number) => (v ? String(v) : 'Off');
export const menu = () => { clearInterval(watch); watch = window.setInterval(() => { const e = document.querySelector('#savesay'); if (!e) { clearInterval(watch); return; } e.textContent = saveSay(); }, 5000); open('menu', () => {
  const vol = (n: string, i: string, k: 'mus' | 'amb' | 'sfx', say: string) => { const b = h('b.num', LEVEL(cfg[k])), e = h('input', { type: 'range', min: 0, max: 10, value: cfg[k], 'aria-label': n }) as HTMLInputElement; e.addEventListener('input', () => { cfg[k] = +e.value; b.textContent = LEVEL(cfg[k]); saveCfg(); }); if (k === 'sfx') e.addEventListener('change', () => snd.play(say)); return h('label.vol', ic(i), h('span', n), e, b); };
  const sw = (n: string, d: string, i: string, k: 'hc' | 'still' | 'easy') => h('button.row', { role: 'switch', 'aria-checked': String(cfg[k]), tap: () => { cfg[k] = !cfg[k]; saveCfg(); refresh(); } }, ic(i), h('div', h('b', n), h('small', d)), h('span.r' + (cfg[k] ? '.good' : '.m'), cfg[k] ? 'On' : 'Off')), seg = (l: [string, number][], v: number, f: (n: number) => void) => h('div.seg', l.map(([n, q]) => h('button' + (v === q ? '.on' : ''), { 'aria-pressed': String(v === q), tap: () => { f(q); saveCfg(); refresh(); } }, n)));
  return { t: 'Settings', i: ic('menu'), sub: h('span#savesay', saveSay()), body: [
    h('div.btns', h('button.btn.a', { tap: async () => { if (asking) return; asking = true; try { save(); const ok = await store.verify(key()); toast(ok ? { t: 'Saved, and read back to be sure' } : { t: 'It could not be saved. Free some space on this device', bad: 1 }); refresh(); } finally { asking = false; } } }, ic('check'), 'Save now'), h('button.btn', { tap: () => { save(); close(true); P.to.title(); } }, ic('back'), 'Save and leave')),
    h('h3', 'Sound'), vol('Music', 'music', 'mus', ''), vol('World', 'farm', 'amb', ''), vol('Effects', 'sound', 'sfx', 'coin'),
    h('h3', 'Reading and playing'), seg([['Normal text', 0], ['Bigger', 1], ['Biggest', 2]], cfg.txt, n => (cfg.txt = n as 0 | 1 | 2)), h('div', { css: 'height:8px' }), sw('Work without a clock', 'The work games go slowly, and end when you say so', 'hourglass', 'easy'), sw('Less movement', 'No shaking, no swooping camera', 'travel', 'still'), sw('Stronger contrast', 'Darker panels, brighter words', 'star', 'hc'),
    h('h3', 'Picture'), seg([['Automatic', -1], ['Fast', 0], ['Good', 1], ['Best', 2]], cfg.q, q => { cfg.q = q; app.stage.lockQ = q >= 0; app.stage.setQuality(q < 0 ? 2 : q); }), installable() ? h('button.row', { css: 'margin-top:10px', tap: () => { close(true); void install(); } }, ic('install'), h('div', h('b', 'Install the game'), h('small', 'Full screen, and works offline'))) : null,
    h('h3', 'This life'), h('button.row', { tap: () => { save(); void toFile(); } }, ic('scroll'), h('div', h('b', 'Keep a copy as a file'), h('small', 'For safety, or to carry it to another device'))), D().tut !== undefined ? h('button.row', { tap: () => { skipAll(); close(); toast({ t: 'You are on your own now', i: 'travel' }); } }, ic('forward'), h('div', h('b', 'Skip the first lessons'))) : null, h('button.row', { tap: () => P.sure('End this family?', 'This life and everything it built will be gone for good.', 'End it', () => { game.on = false; wipe(); app.mode = 'title'; close(true); setTimeout(P.to.title); }) }, ic('trash'), h('div', h('b', 'Delete this life'), h('small', 'The other lives stay'))),
    h('h3', 'This game'), h('button.row', { 'aria-label': 'Check for a new version', tap: async () => { if (asking) return; asking = true; toast({ t: 'Looking for a new version', i: 'update' }); try { toast({ t: await update(save), i: 'update' }); } finally { asking = false; } } }, ic('update'), h('div', h('b', `Version ${VERSION}`), h('small', `${BUILT}. Tap to check for a newer one`))), h('p', { css: 'margin-top:20px' }, 'Icons from game-icons.net, CC BY 3.0.')] }; }, { root: true }); };
export { PLACES };
