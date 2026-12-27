/** The frame around the world: status, dock, labels, sheets, cards and short messages. */
import { backdrop } from './scenes.ts';
import { Color, SRGBColorSpace as RGB, Vector3 } from 'three';
import { SEASONS } from '../sim/defs.ts';
import { goalOf } from '../sim/plans.ts';
import { D, S, SE, age, fmt, here, me, mine, standing, NEED, clock, dayOf, jobNow, type Bed, yearOf, type R } from '../sim/game.ts';
import type { Card, Pick } from '../sim/events.ts';
import type { Stage, View } from '../render/stage.ts';
import type { Town } from '../render/town.ts';
import type { WorldMap } from '../render/map.ts';
import type { HomeView } from '../render/home.ts';
import type { RoomView } from '../render/room.ts';
import type { MirrorView } from '../render/arena.ts';
import { snd } from '../audio.ts';
import { lesson, now } from './guide.ts';
import { bar, crest, ease, h, hex, ic, type Kid } from './dom.ts';
import { face } from './portrait.ts';
export type Mode = 'title' | 'town' | 'map' | 'home' | 'room' | 'mirror' | 'scene';
export const app = { stage: null as unknown as Stage, ui: null as unknown as HTMLElement, mode: 'title' as Mode, busy: false, run: false, town: null as Town | null, map: null as WorldMap | null, home: null as HomeView | null, room: null as RoomView | null, lodge: { tavern: false, let: false }, mirror: null as MirrorView | null, season: -1, hot: new Set<string>() };
/** Filled by flow.ts, so the frame can call the game without knowing it. */
export const on = { dock: (_: string) => {}, live: () => {}, tag: (_: string) => {}, place: () => {}, menu: () => {}, goal: () => {}, who: () => {}, closed: () => {} };
export function theme(c1: number, c2: number) {
  const s = document.documentElement.style, hs = { h: 0, s: 0, l: 0 }; new Color(c1).getHSL(hs, RGB); const C = (l: number, k: number) => '#' + new Color().setHSL(hs.h, Math.min(0.4, hs.s * k), l, RGB).getHexString(); s.setProperty('--p', C(0.135, 0.62)); s.setProperty('--p2', C(0.2, 0.52)); s.setProperty('--p3', C(0.29, 0.48)); new Color(c2).getHSL(hs, RGB); const gold = hs.l < 0.6 && hs.s > 0.35 ? c2 : 0xe6c060; s.setProperty('--a', hex(gold)); document.querySelector('meta[name=theme-color]')?.setAttribute('content', C(0.135, 0.62));
}
let el: Record<string, HTMLElement> = {};
export function frame() {
  const ui = app.ui; ui.replaceChildren(); el = {}; const add = (id: string, tag = 'div', a: any = {}) => (ui.append((el[id] = h(`${tag}#${id}`, a))), el[id]); add('tags'); add('top'); add('date', 'button', { tap: () => on.place() }); add('sums'); add('goal', 'button', { tap: () => on.goal() }); add('dock', 'nav'); add('gain'); add('go', 'button', { tap: () => on.live(), quiet: 1 }); add('eye', 'button', { tap: () => { app.stage.centre(); el.eye.classList.remove('see'); }, 'aria-label': 'Bring the view back to you' }); el.eye.append(ic('search')); add('lens', 'nav', { 'aria-label': 'What to show on the map' }); add('tick'); add('play'); add('toast'); add('fade'); el.toast.setAttribute('role', 'status');
}
export function lensBar(l: { k: string; n: string; i: string; on: boolean }[], pick: (k: string) => void) { el.lens.replaceChildren(...l.map(x => h('button' + (x.on ? '.on' : ''), { 'data-l': x.k, 'aria-pressed': String(x.on), tap: () => pick(x.k) }, ic(x.i), h('span', x.n)))); }
export const idle = () => !jobNow() && D().coin < 60 && !me().off.length; let rects: [number, number, number, number][] = []; const measure = () => { rects = ['top', 'date', 'sums', 'goal', 'dock', 'go'].map(k => el[k].getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]); };
const DOCK: [string, string, string, number][] = [['today', 'Today', 'star', 4], ['world', 'Map', 'map', 8], ['self', 'Me', 'person', 4], ['people', 'People', 'family', 5], ['home', 'Home', 'home', 6], ['realm', 'Realm', 'realm', 99]]; let coinWas = 0; 
const tone = (v: number) => (v < 10 ? 'bad' : v < 28 ? 'mid' : 'good');
/** The parts that change by themselves: the hour, and how you feel. Cheap enough to call often. */
let shown = ''; export function clockUi(force = false) { if (!el.top || app.mode === 'title') return; const d = D(), s = SE(), t = clock(), k = [t, S.day, ...d.need.map(v => v | 0), me().hp | 0, here().id, app.run].join(); if (k === shown && !force) return; shown = k; const p = me(), late = d.hr >= 20 || d.hr < 6;
  el.date.replaceChildren(ic(late ? 'hourglass' : SEASONS[s % 4].toLowerCase()), h('span', h('b', `Day ${dayOf()}, ${SEASONS[s % 4]}`), h('small', h('span.num', t), ` · ${here().n}`), h('span.week', Array.from({ length: 7 }, (_, i) => h('i' + (i + 1 < dayOf() ? '.off' : i + 1 === dayOf() ? '.on' : ''))))));
  const n = el.top.querySelector('.needs'); n?.replaceChildren(...NEED.map((q, i) => h('span.' + tone(d.need[i]), { 'aria-label': `${q.n} ${Math.round(d.need[i])} of 100` }, ic(q.i), bar(d.need[i] / 100, tone(d.need[i])))), ...(p.hp < 60 ? [h('span.' + (p.hp < 30 ? 'bad' : 'mid'), { 'aria-label': `Health ${Math.round(p.hp)} of 100` }, ic('health'), bar(p.hp / 100, p.hp < 30 ? 'bad' : 'mid'))] : []));
  const ls = lesson(), bed = d.hr >= 19 || d.need[0] < 20; el.go.style.display = app.run || (app.mode !== 'map' && (ls === 8 || (bed && (ls < 0 || ls > 4)))) ? '' : 'none'; el.go.className = app.run ? 'run' : ''; const g = app.run ? 'Stop' : 'Go to bed'; if (el.go.dataset.k !== g + late) { el.go.dataset.k = g + late; el.go.replaceChildren(ic(app.run ? 'pause' : 'bed'), h('span', h('b', g), h('small', app.run ? 'Days are passing' : d.hr >= 24 ? 'It is past midnight' : late ? 'It is late' : 'Tomorrow is another day'))); } }
export function hud() {
  if (!el.top || app.mode === 'title') return; const p = me(), d = D(), H = S.H[d.h], s = SE(), g = goalOf(), st = now(), ls = lesson(), debt = d.debt.reduce((a, x) => a + x.a, 0);
  el.top.replaceChildren(h('button#who', { tap: () => on.who(), 'aria-label': 'Your character' }, face(p), h('div', h('b', p.n), h('small', `${standing(p)}, ${age(p)}`), h('span.needs'))));
  clockUi(true); void s;
  el.sums.replaceChildren(...[h('button', { tap: () => on.dock('money'), 'aria-label': 'Coin' }, ic('coin'), h('span.num' + (d.coin < 5 || debt > d.coin ? '.down' : ''), fmt(d.coin))), d.pre < 20 && d.inf < 20 ? null : h('button', { tap: () => on.dock('six'), 'aria-label': 'Prestige' }, ic('prestige'), h('span.num', fmt(Math.round(d.pre)))), d.pre < 20 && d.inf < 20 ? null : h('button', { tap: () => on.dock('six'), 'aria-label': 'Influence' }, ic('influence'), h('span.num', fmt(Math.round(d.inf)))), h('button.sq', { tap: () => on.menu(), 'aria-label': 'Settings' }, ic('menu'))].filter(x => !!x) as HTMLElement[]);
  const G_ = st ? [ic(st.i), h('span', h('b', st.n), ls >= 0 ? h('small', st.d) : null, bar(st.f))] : g ? [ic(g.i), h('span', h('b', g.n), bar(g.f()))] : null, gk = st ? st.key + st.n : g?.n ?? ''; el.goal.style.display = G_ ? '' : 'none'; if (G_) el.goal.replaceChildren(...G_); el.goal.className = ls >= 0 ? 'teach' : ''; if (el.goal.dataset.k !== gk) { el.goal.dataset.k = gk; el.goal.classList.add('new'); setTimeout(() => el.goal.classList.remove('new'), 700); }
  const vac = S.O.some(o => o.who < 0 && o.k === p.k && ['mayor', 'captain', 'guildmaster'].includes(o.kind) && app.hot.has('realm')), kids = Object.values(S.P).some(x => x.d === undefined && mine(x) && x.id !== p.id && x.id !== p.sp && age(x) >= 18 && age(x) < 34 && x.sp < 0); el.dock.style.display = ls >= 0 && ls < 4 && app.mode !== 'map' ? 'none' : ''; el.dock.replaceChildren(...DOCK.filter(x => ls < 0 || ls >= x[3] || (app.mode === 'map' && x[0] === 'world')).map(([k, n, i]) => h('button' + ((k === 'world' && app.mode === 'map') || (k === 'home' && app.mode === 'home') ? '.on' : ''), { tap: () => on.dock(k) }, ic(k === 'world' && app.mode === 'map' ? here().t : i), h('span', k === 'world' && app.mode === 'map' ? 'Return' : n), (k === 'realm' && vac) || (k === 'people' && kids) ? h('span.dot') : null)));
  if (d.coin > coinWas + 3) snd.play('coin'); coinWas = d.coin;
}
// ── labels that follow buildings and towns
const AIM = new Vector3(); interface Tag { id: string; e: HTMLElement; p: Vector3; pr: number; x: number; y: number; w: number; pin?: boolean; near?: number; far?: boolean; big?: boolean; up: number; on?: boolean } let tags: Tag[] = [], cull = 0, fresh = 1;
export function setTags(l: { id: string; n: string; ic: string; p: Vector3; pr: number; cls?: string; far?: boolean; col?: number; near?: number; mark?: string; b?: string[]; /** Small signs above the name: icon, how many, and a class. */ up?: [string, number, string][] }[]) { el.tags.replaceChildren(); tags = l.map(t => { const e = h('button' + (t.cls ? '.' + t.cls.trim().split(/\s+/).join('.') : ''), { tap: () => on.tag(t.id), 'aria-label': t.n || t.id }, t.col !== undefined ? h('i.k', { css: `background:${hex(t.col)}` }) : null, t.mark ? h('i.q', t.mark) : null, t.ic ? ic(t.ic) : null, t.n && !t.cls?.includes('mini') ? h('span', t.n) : null, (t.b ?? []).map(x => h('i.bd', ic(x))), t.up?.length ? h('span.ups', t.up.map(([i, n, c]) => h('i.' + c, ic(i), n > 1 ? h('b.num', String(n)) : null))) : null); el.tags.append(e); return { id: t.id, e, p: t.p, pr: t.pr, x: 0, y: 0, w: 0, up: t.up?.length ? 31 : 0, far: t.far, near: t.near, pin: t.cls === 'pin' || t.n === 'Leave' }; }).sort((a, b) => b.pr - a.pr); for (const t of tags) t.w = t.e.offsetWidth; cull = 0; fresh = 1; }
export function moveTags() {
  if (!tags.length || app.mode === 'scene') return; const st = app.stage, R = st.w - st.inset.cr, B = st.h - st.inset.cb, T = (app.town ?? app.room)?.you?.to, stoop = app.town?.stoop; for (const t of tags) { const s = st.screen(t.p); if (t.pin && s.ok) { s.x = Math.max(t.w / 2 + 12, Math.min(R - t.w / 2 - 12, s.x)); const lo = Math.min(150, st.h * 0.2), hi = Math.min(150, st.h * 0.24); s.y = Math.max(lo, Math.min(B - hi, s.y)); } if (s.ok && T && (T.who !== undefined || T.door) && t.id !== T.door && t.id !== 'p' + T.who) { const q = st.screen(AIM.set(T.x, T.door ? 0.2 : 0.9, T.z)); if (Math.abs(q.x - s.x) < t.w / 2 + 22 && Math.abs(q.y - (s.y - 22)) < 46) s.ok = false; } if (stoop && t.id === stoop) s.ok = false; t.x = s.x; t.y = s.ok ? s.y : -999; t.e.style.transform = `translate(${Math.round(s.x - t.w / 2)}px,${Math.round(s.y - 40)}px)`; }
  if (cull-- > 0) return; cull = 6; el.eye.classList.toggle('see', st.astray()); if (!--fresh) { fresh = 8; measure(); } const box: [number, number, number, number][] = [...rects]; for (const t of tags) { const a: [number, number, number, number] = [t.x - t.w / 2 - 3, t.y - 42 - t.up, t.x + t.w / 2 + 3, t.y]; const me_ = st.view?.you, ok = t.y > 20 && !(t.near && me_ && Math.hypot(t.p.x - me_.x, t.p.z - me_.z) > t.near) && a[3] < B + 10 && a[0] > -30 && a[2] < R + 20 && !(t.far && st.dist > 74) && !box.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]); if (t.on !== ok) { t.on = ok; t.e.classList.toggle('see', ok); t.e.tabIndex = ok ? 0 : -1; if (ok) t.e.removeAttribute('aria-hidden'); else t.e.setAttribute('aria-hidden', 'true'); } if (ok) box.push(a); }
}
// ── sheets
export interface Sheet { t: Kid; sub?: Kid; i?: Kid; tabs?: [string, string][]; tab?: string; onTab?: (t: string) => void; body: Kid; foot?: Kid; wide?: boolean }
let stack: { key: string; f: () => Sheet; keep?: () => void }[] = [], box: HTMLElement | null = null;
export const sheetKey = () => stack.at(-1)?.key ?? '';
export function open(key: string, f: () => Sheet, o: { root?: boolean; keep?: () => void } = {}) { if (o.root) stack = []; if (sheetKey() === key) stack.pop(); stack.push({ key, f, keep: o.keep }); snd.play('page'); draw(false, true); }
export function back() { stack.pop(); if (stack.length) draw(false, true); else close(); }
export function close(quiet = false) { const had = !!box; stack = []; box?.remove(); box = null; app.ui.classList.remove('open', 'wide'); app.stage.inset.r = app.stage.inset.b = 0; if (had && !quiet) on.closed(); }
export const refresh = () => { if (box && stack.length) draw(true, false); };
export const isOpen = () => !!box;
function draw(still: boolean, top: boolean) {
  const s = stack.at(-1)!.f(), was = box?.querySelector('.body')?.scrollTop ?? 0, first = !box; box?.remove(); box = h('aside#sheet' + (s.wide ? '.wide' : '') + (still || !first ? '.still' : ''), h('header', stack.length > 1 ? h('button.x', { tap: back, 'aria-label': 'Back' }, ic('back')) : null, s.i, h('div', h('h2', s.t), s.sub ? h('small', s.sub) : null), h('button.x', { tap: () => close(), 'aria-label': 'Close' }, ic('close'))), s.tabs ? h('div.tabs', s.tabs.map(([k, n]) => h('button' + (k === s.tab ? '.on' : ''), { tap: () => { s.onTab!(k); draw(true, true); } }, n))) : null, h('div.body', s.body), s.foot ? h('footer', s.foot) : null);
  app.ui.insertBefore(box, el.play); if (!top) box.querySelector('.body')!.scrollTop = was; app.ui.classList.add('open'); app.ui.classList.toggle('wide', !!s.wide); const r = box.getBoundingClientRect(), port = innerHeight > innerWidth; app.stage.inset.r = port ? 0 : r.width + 12; app.stage.inset.b = port ? r.height + 8 : 0;
}
// ── messages
export function toast(r: { t?: string; i?: string; bad?: 1 }) { if (!r.t) return; const e = h('div' + (r.bad ? '.bad' : ''), ic(r.i ?? (r.bad ? 'cross' : 'check')), h('span', r.t)); el.toast.append(e); while (el.toast.children.length > 3) el.toast.firstChild!.remove(); setTimeout(() => e.remove(), 2800); }
/** What you got out of it, shown as it lands: coin, and each skill with its bar moving. */
export function gain(coin: number, l: { s: string; n: string; a: number; b: number; r?: string }[]) {
  const e = h('div', coin ? h('div.g', ic('coin'), h('b' + (coin < 0 ? '.bad' : ''), `${coin > 0 ? '+' : '−'}${fmt(Math.abs(coin))} crowns`)) : null, l.map(x => { const b = bar(x.a / 100), i = b.firstChild as HTMLElement; setTimeout(() => (i.style.width = `${x.b}%`), 260); return h('div.g', ic(x.s), h('div', h('b', x.n, h('span.good', ` +${(x.b - x.a).toFixed(1)}`)), b, x.r ? h('small', x.r) : null)); })); el.gain.replaceChildren(e); if (coin > 0) purse(coin); setTimeout(() => e.remove(), 3600);
}
/** Coins leap from your hands to your purse. */
function purse(n: number) { const to = el.sums.querySelector('.ic')?.getBoundingClientRect(); if (!to?.width || ease.still) return; const x0 = innerWidth / 2, y0 = innerHeight * 0.52, k = Math.min(9, 3 + Math.round(Math.sqrt(n))); for (let i = 0; i < k; i++) { const c = h('i.fly', ic('coin')), sx = (Math.random() - 0.5) * 150, sy = -40 - Math.random() * 70; Object.assign(c.style, { left: `${x0}px`, top: `${y0}px` }); app.ui.append(c); const a = c.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: `translate(${sx}px,${sy}px) scale(1.15)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translate(${to.left + to.width / 2 - x0 - 14}px,${to.top + to.height / 2 - y0 - 14}px) scale(.8)`, opacity: 1 }], { duration: 760, delay: i * 65, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }); a.onfinish = () => { c.remove(); if (i === 0 || i === k - 1) el.sums.firstElementChild?.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], 260); }; } }
export function tick(t: string) { const e = h('span', t); el.tick.append(e); while (el.tick.children.length > 3) el.tick.firstChild!.remove(); setTimeout(() => e.remove(), 2100); }
let fades = 0; const dark = () => el.fade.classList.toggle('on', fades > 0);
/** Taps are blocked for as long as any fade is running, so nothing can be opened twice. */
export async function fade(f: () => void | Promise<void>) { fades++; dark(); try { await new Promise(r => setTimeout(r, 230)); await f(); dark(); await new Promise(r => setTimeout(r, 60)); } finally { fades--; dark(); } }
let cardEl: HTMLElement | null = null; export const cardOpen = () => !!cardEl;
export function dropCard() { cardEl?.remove(); cardEl = null; }
export function card(c: Card, pick: (p: Pick) => void, mid = false) {
  dropCard(); snd.play(c.mood === 'grand' ? 'grand' : c.mood === 'grave' ? 'bell' : c.mood === 'bad' ? 'bad' : c.mood === 'good' ? 'good' : 'page'); const m = c.mood === 'bad' || c.mood === 'grave' ? '.' + c.mood : '';
  cardEl = h('div#card' + (mid ? '.mid' : ''), h('div.cd' + m, { role: 'dialog', 'aria-label': c.t }, c.plain ? null : backdrop(c.i, '', c.t), h('div.hd', c.who ? face(c.who, 'lg') : ic(c.i), h('div', h('h2', c.t), h('p', c.d))), h('div.pk', c.ch.map((p, i) => h('button.row' + (c.ch.length === 1 || (i === 0 && !p.no && p.ic) ? '.a' : ''), { no: p.no, tap: () => { dropCard(); pick(p); } }, p.ic ? ic(p.ic) : null, h('div', h('b', p.n), p.no || p.sub ? h('small', p.no ?? p.sub) : null)))))); app.ui.append(cardEl);
}
/** Night, and then what yesterday came to. */
export async function nightfall(q: Bed, rows: [string, string, string, string?][], place: () => void, more?: { n: string; f: () => void }) {
  let up = false, done: () => void = () => {}; await fade(() => { place(); dropCard(); const s = SE(); let go = () => {}; cardEl = h('div#night', h('div', h('h1', `Day ${dayOf()}`), h('p', `${SEASONS[s % 4]}, ${yearOf(s)}. ${{ bed: 'You slept well.', rough: 'You wake with straw in your hair and a stiff neck.', camp: 'You wake beside the road.', faint: 'You fell asleep where you stood. Somebody carried you in, and helped themselves to a few coins.' }[q]}`), rows.length ? h('div.sum', rows.map(([i, n, v, c]) => h('div', ic(i), h('span', n), h('b' + (c ? '.' + c : ''), v)))) : null, h('button.btn.a', { tap: () => go() }, 'Get up'), more ? h('button.btn.more', { 'data-a': 'straight', tap: () => { go(); setTimeout(more.f, 520); } }, more.n) : null)); app.ui.append(cardEl); go = () => { const e = cardEl; if (!e) return; e.classList.add('off'); up = true; done(); setTimeout(() => { if (cardEl === e) cardEl = null; e.remove(); }, 380); }; });
  snd.play('season'); if (!up) await new Promise<void>(r => (done = r));
}
export const playBox = () => el.play;
export const note = (t: string, d: string, i: string, ok = 'Good', mood?: Card['mood']) => new Promise<void>(r => card({ t, d, i, mood, ch: [{ n: ok, run: () => {} }] }, () => r(), true));
export const viewIs = (v: View) => app.stage.view === v; export { crest }; export type { R };
