/** The place you are in, drawn on paper: streets, doors, the people you know, and a way to walk to any of them. */
import { BN, FAMS, JOB, KINGDOMS, type Bld } from '../sim/defs.ts';
import { D, acts, age, here, isOpen, kin, live, maySpouse, me, nearBy, whereIs, type Person } from '../sim/game.ts';
import { offers } from '../sim/errands.ts';
import { chart, type Chart } from '../render/town.ts';
import { h, ic, type Kid } from './dom.ts';
import { now } from './guide.ts';
import { callers } from './missions.ts';
import { rowB, to, whereW } from './pages.ts';
import { face } from './portrait.ts';
import { app, close, open, refresh } from './shell.ts';
import { snd } from '../audio.ts';
type Tab = 'all' | 'work' | 'buy' | 'rest' | 'people';
let tab: Tab = 'all', pick = '';
const badge = (b: string, g: string) => { try { return acts(b as Bld).some(a => a.grp === g); } catch { return false; } }, plain = (b: string) => !b.startsWith('h:') && !b.startsWith('lot:') && !b.startsWith('exit') && b !== 'let' && b !== 'home' && b !== 'fair';
/** What a door is good for. */
const does = (b: string): Tab[] => { const o: Tab[] = []; if (b === 'home' || b === 'let' || b === 'tavern' || b === 'infirmary') o.push('rest'); if (plain(b)) { if (badge(b, 'Work')) o.push('work'); if (badge(b, 'Buy') || b === 'market' || b === 'docks') o.push('buy'); } if (b.startsWith('lot:') && b.split(':').length > 2) o.push('work'); return o; };
const you = (c: Chart): { x: number; z: number; r: number } => { const t = app.town, y = t?.you; if (y) return { x: y.x, z: y.z, r: y.ry }; const id = app.home ? 'home' : app.room?.id === 'room' ? 'tavern' : app.room?.id, s = c.spots.find(s => s.id === id) ?? c.spots[0]; return { x: s?.dx ?? 0, z: s?.dz ?? 0, r: 0 }; };
/** Where somebody stands, on paper. */
const spotFor = (p: Person, c: Chart): [number, number] | null => { const w = app.town?.where(p); if (w) return [w.x, w.z]; const s = c.spots.find(s => s.id === whereIs(p)); return s ? [s.dx, s.dz] : null; };
const P = (l: [number, number][]) => 'M' + l.map(([x, z]) => `${x.toFixed(1)} ${z.toFixed(1)}`).join('L');
/** The paper itself: ground, water, walls, streets and roofs. Shared by the big map and the small one. */
const paper = (c: Chart, small = false) => {
  const roofs = small ? '' : c.box.map(b => { const k = c.spots.find(s => s.o === b), land = b.soft === 2 || k?.id.startsWith('lot:'); return `<rect x="${-b.w}" y="${-b.d}" width="${b.w * 2}" height="${b.d * 2}" rx=".7" transform="translate(${b.x.toFixed(1)} ${b.z.toFixed(1)}) rotate(${((-b.r * 180) / Math.PI).toFixed(0)})" class="${land ? 'lt' : k ? (k.id === 'home' ? 'rf me' : k.id.startsWith('h:') ? 'rf ho' : 'rf') : 'rf no'}"/>`; }).join('');
  return `${c.wat < 100 ? `<rect x="-70" y="${c.wat}" width="140" height="80" class="wa"/>` : ''}${c.back > -100 ? `<rect x="-70" y="-90" width="140" height="${90 + c.back}" class="hl"/>` : ''}${c.wr ? `<circle r="${c.wr}" class="wl"/>` : ''}<g class="ro">${c.st.map(s => `<path d="${P(s.p)}" stroke-width="${s.w * 2 + (small ? 2.4 : 0)}"/>`).join('')}<circle cx="${c.sq[0]}" cy="${c.sq[1]}" r="${c.sq[2]}"/></g>${roofs}`;
};
const nameOf = (b: string) => chart()?.names[b] ?? BN[b as Bld] ?? 'House';
/** One pin: an icon you can tap, and a name when there is room. */
const pin = (c: Chart, V: number[], x: number, z: number, cls: string, kid: Kid, name: string, tap: () => void, id: string) => h('button.pn' + cls, { css: `left:${((x - V[0]) / V[2]) * 100}%;top:${((z - V[1]) / V[3]) * 100}%`, tap, 'data-b': id, 'aria-label': name }, kid, h('span', name));
/** Push pins apart a little, so that no two sit on top of each other. */
const spread = (l: { x: number; z: number; m: number }[], gap: number) => { for (let n = 0; n < 40; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x || 0.01, dz = b.z - a.z || 0.01, d = Math.hypot(dx, dz); if (d >= gap) continue; const k = (gap - d) / d / 2; a.x -= dx * k * a.m; a.z -= dz * k * a.m; b.x += dx * k * b.m; b.z += dz * k * b.m; } };
const go = (b: string) => { close(true); to.walk(b); };
const seen = (p: Person) => { const Q = new Set([...offers().map(e => e.by), ...callers().map(q => q.id)]); return Q.has(p.id) ? 'quest' : p.id === me().sp || kin(p) ? 'love' : p.love > 34 ? 'love' : p.rel < -25 ? 'foe' : p.rel > 25 ? 'pal' : ''; };
export const townMap = (t?: Tab) => { if (t) tab = t; pick = ''; const s = now(), a = s?.aim; if (!t && a?.b && chart()?.spots.some(q => q.id === a.b)) pick = a.b; page(); };
const page = () => open('town', () => {
  const c = chart(); if (!c) return { t: here().n, body: h('p', 'You are not in a town.') };
  const Y = you(c), xs = [...c.spots.map(s => s.x), Y.x], zs = [...c.spots.map(s => s.z), Y.z], x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, z0 = Math.min(...zs) - 8, z1 = Math.max(...zs) + 9, V = [x0, z0, x1 - x0, z1 - z0], aim = now()?.aim;
  const folks = nearBy().filter(p => age(p) > 4 && seen(p)), show = tab === 'people' ? nearBy().filter(p => age(p) > 13) : folks, hit = (b: string) => tab === 'all' || (tab !== 'people' && does(b).includes(tab));
  const tight = innerWidth < 700, L = c.spots.filter(s => tab !== 'people' && (s.id.startsWith('h:') ? pick === s.id : hit(s.id))).map(s => ({ s, x: s.x, z: s.z, m: 1 })); spread(L, V[2] / (tight ? 9 : 11.5));
  const F = (tab === 'all' || tab === 'people' ? show : []).flatMap(p => { const q = spotFor(p, c); return q ? [{ p, x: q[0], z: q[1] + 2.5, m: 1 }] : []; }).sort((a, b) => +(seen(b.p) === 'quest') - +(seen(a.p) === 'quest') || Math.abs(b.p.rel) + b.p.love - Math.abs(a.p.rel) - a.p.love).slice(0, tab === 'people' ? 24 : 9); spread([...F, ...L.map(l => ({ x: l.x, z: l.z, m: 0 }))], V[2] / (tight ? 8.5 : 11.5));
  const sel = pick.startsWith('p:') ? live(+pick.slice(2)) : undefined, sp = !sel && pick ? c.spots.find(s => s.id === pick) : undefined, set = (k: string) => () => { snd.play('tap'); if (pick === k) { if (k.startsWith('p:')) { close(true); to.goPerson(live(+k.slice(2))!); } else go(k); return; } pick = k; refresh(); };
  const lot = (b: string) => b.startsWith('lot:'), mineL = (b: string) => lot(b) && b.split(':').length > 2, shut = sp && plain(sp.id) && !isOpen(sp.id as Bld), who = sp ? nearBy().filter(p => whereIs(p) === sp.id).slice(0, 5) : [];
  const jobs = sp && plain(sp.id) ? [...new Set(acts(sp.id as Bld).filter(a => a.id.startsWith('job:')).map(a => FAMS[JOB[a.id.slice(4)].fam].n))] : [], good = sp ? [does(sp.id).includes('work') && jobs.length ? `Work: ${jobs.join(', ').toLowerCase()}` : '', does(sp.id).includes('buy') ? 'Things to buy' : '', sp.id === 'tavern' ? 'Food, drink and beds' : '', sp.id === 'let' ? 'A cottage for rent' : ''].filter(Boolean) : [];
  const info: Kid = sel ? h('div.mi', face(sel, 'sm'), h('div', h('b', sel.n), h('small', `${whereW(sel)}${maySpouse(me(), sel) ? '. Unmarried' : ''}`)), h('button.btn.a', { 'data-a': 'walk', tap: () => { close(true); to.goPerson(sel); } }, ic('forward'), 'Go to them')) : sp ? h('div.mi', ic(lot(sp.id) ? 'lot' : c.ic(sp.id)), h('div', h('b', nameOf(sp.id)), h('small', shut ? 'Closed until six in the morning' : good.length ? good.join('. ') : lot(sp.id) ? (mineL(sp.id) ? 'Yours' : 'Land you can buy') : 'Knock and see')), who.length ? h('div.wh', who.map(p => face(p, 'sm'))) : null, h('button.btn.a', { 'data-a': 'walk', tap: () => go(sp.id) }, ic('forward'), 'Walk there')) : h('div.mi.none', ic('i_compass'), h('div', h('b', 'Tap a building or a face'), h('small', 'Then walk straight there')));
  return { t: here().n, i: ic(here().t), wide: true, sub: `${KINGDOMS[here().k].n}. ${folks.length ? `${folks.length} ${folks.length === 1 ? 'person' : 'people'} you know or should meet` : 'Nobody you know yet'}`, tabs: [['all', 'All'], ['work', 'Work'], ['buy', 'Shops'], ['rest', tight ? 'Rest' : 'Food and bed'], ['people', 'People']], tab, onTab: (k: string) => { tab = k as Tab; pick = ''; refresh(); },
    body: h('div.tm' + (tab === 'all' ? '.busy' : ''), h('div.pp', { css: `aspect-ratio:${V[2].toFixed(1)}/${V[3].toFixed(1)};--r:${(V[2] / V[3]).toFixed(3)}` }, h('div.svg', { html: `<svg viewBox="${V.map(v => v.toFixed(1)).join(' ')}">${paper(c)}${L.map(l => (Math.hypot(l.x - l.s.x, l.z - l.s.z) > 1.5 ? `<path class="ln" d="M${l.x.toFixed(1)} ${l.z.toFixed(1)}L${l.s.x.toFixed(1)} ${l.s.z.toFixed(1)}"/>` : '')).join('')}<g transform="translate(${Y.x.toFixed(1)} ${Y.z.toFixed(1)}) rotate(${((-Y.r * 180) / Math.PI).toFixed(0)}) scale(${(V[2] / (tight ? 85 : 125)).toFixed(2)})"><circle r="4.2" class="yo"/><path d="M0 7.4L-2.7 3.4H2.7Z" class="yo"/></g></svg>` }),
      ...L.map(l => { const b = l.s.id; return pin(c, V, l.x, l.z, (b === 'home' || mineL(b) || (b === 'let' && D().rent?.p === me().at && D().rent!.k === 1) ? '.my' : lot(b) ? '.dim' : '') + (plain(b) && !isOpen(b as Bld) ? '.sh' : '') + (aim?.b === b ? '.aim' : '') + (pick === b ? '.on' : ''), ic(lot(b) ? 'lot' : c.ic(b)), nameOf(b), set(b), b); }),
      ...F.map(f => { const k = 'p:' + f.p.id, w = seen(f.p); return pin(c, V, f.x, f.z, '.fc' + (w ? '.' + w : '') + (aim?.p === f.p.id ? '.aim' : '') + (pick === k ? '.on' : ''), w === 'quest' ? h('b', '!') : face(f.p, 'sm'), f.p.n, set(k), k); }))),
    foot: [info, h('button.btn.wm', { 'data-a': 'world', tap: () => { close(true); to.view('map'); } }, ic('map'), h('span', 'World map'))] };
}, { root: true });
/** The small round one in the corner. Redrawn only when the town changes; the dot moves by itself. */
let drawn = ''; export function mini(e: HTMLElement) {
  const c = chart(); if (!c || !(app.town || app.room)) return; const k = `${c.id}|${c.sig}`, Y = you(c); if (k !== drawn || !e.firstChild) { drawn = k; e.innerHTML = `<svg viewBox="-26 -26 52 52"><g class="mv">${paper(c, true)}${c.spots.filter(s => !s.id.startsWith('h:') && !s.id.startsWith('lot:')).map(s => `<circle cx="${s.x.toFixed(1)}" cy="${s.z.toFixed(1)}" r="2.6" class="dt${s.id === 'home' ? ' me' : ''}"/>`).join('')}</g><circle r="3.6" class="yo"/><path class="yo ar" d="M0 8L-3.2 3H3.2Z"/></svg>`; }
  e.querySelector('.mv')!.setAttribute('transform', `translate(${(-Y.x).toFixed(1)} ${(-Y.z).toFixed(1)})`); e.querySelector('.ar')!.setAttribute('transform', `rotate(${((-Y.r * 180) / Math.PI).toFixed(0)})`);
}
