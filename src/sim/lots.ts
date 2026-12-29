/** Land of your own. Every place has a few lots; a lot holds two or three areas; an area holds a house or a yard you work, or hire somebody to work. */
import { festDay } from './calendar.ts';
import { stocked } from './craft.ts';
import { rule, tk, tless } from './tech.ts';
import { FAMS, JOB, PLACES, PLOTS, RANKS, RM, ROOMS, SK, rankOf, type Bld, type Job, type PType } from './defs.ts';
import { clamp } from './rng.ts';
import { gave } from './loops.ts';
import { S, age, base, bldsOf, bump, can, earn, fame, fit, fmt, here, homeHere, jobPay, jobSkill, kin, learn, like, live, me, mine, nearBy, pay, people, postOf, residence, roadH, say, topOff, trust, work, type Act, type Area, type Home, type Lot, type Person, type Place, type R } from './game.ts';
// ── what there is to build
/** Timber, stone and iron. */
export type Mats = [number, number, number];
export const MATN = ['Timber', 'Stone', 'Iron fittings'] as const, MATI = ['planks', 'bricks', 'iron'] as const, MATP: Mats = [2, 3, 8];
export interface Work { id: string; n: string; /** The tools of the trade, sold in cities. */ kit: string; price: number; i: string; m: Mats; /** The jobs it stands for, level 1 to 4. */ j: [string, string, string, string]; at?: PType[]; not?: PType[]; act: string; tool?: string; d: string }
export const WORKS: Work[] = [
  { id: 'field', n: 'Crop field', kit: 'Plough and seed', price: 45, i: 'c_wheat', m: [8, 0, 1], j: ['field', 'miller', 'plough', 'reeve'], not: ['city'], act: 'dig', tool: 'w_fork', d: 'Rows of grain and a scarecrow' },
  { id: 'pen', n: 'Sheep pen', kit: 'Two ewes and a ram', price: 70, i: 'wool', m: [14, 0, 2], j: ['field', 'herd', 'plough', 'reeve'], not: ['city'], act: 'hold', tool: 'w_staff', d: 'Wool in spring, stubborn all year' },
  { id: 'stall', n: 'Shop', kit: 'Scales and shelves', price: 60, i: 'market', m: [16, 4, 2], j: ['porter', 'stall', 'broker', 'lender'], act: 'talk', d: 'Your name over the counter' },
  { id: 'saw', n: "Carpenter's shed", kit: 'Saws and a bench', price: 80, i: 'workshop', m: [18, 6, 3], j: ['sawyer', 'joiner', 'wright', 'builder'], act: 'chop', tool: 'w_axe', d: 'Planks, doors and carts' },
  { id: 'herbs', n: 'Healing garden', kit: 'Seedlings and jars', price: 85, i: 'herbgarden', m: [10, 6, 1], j: ['orderly', 'herbalist', 'healer', 'physician'], act: 'pray', d: 'Leaves that cure, mostly' },
  { id: 'loom', n: 'Weaving shed', kit: 'Loom and shears', price: 90, i: 'tailor', m: [16, 6, 2], j: ['needle', 'cutter', 'robes', 'couture'], act: 'write', d: 'From thread to Sunday best' },
  { id: 'smoke', n: 'Fish smokehouse', kit: 'Nets and barrels', price: 80, i: 'fish', m: [14, 8, 2], j: ['docker', 'tally', 'factor', 'skipper'], at: ['port'], act: 'carry', d: 'Buy at dawn, smoke by noon' },
  { id: 'pit', n: 'Quarry', kit: 'Picks and a winch', price: 100, i: 'mine', m: [14, 2, 5], j: ['digger', 'smelter', 'shorer', 'overseer'], at: ['mine', 'fortress', 'castle'], act: 'dig', tool: 'w_hammer', d: 'A hole that pays' },
  { id: 'scribe', n: "Scribe's office", kit: 'Desk, ink and vellum', price: 110, i: 'quill', m: [16, 10, 2], j: ['copyist', 'illum', 'lecturer', 'sage'], at: ['city', 'town', 'abbey', 'port'], act: 'write', tool: 'w_quill', d: 'Letters for those who cannot' },
  { id: 'ale', n: 'Alehouse', kit: 'Barrels and mugs', price: 110, i: 'tavern', m: [20, 10, 3], j: ['server', 'tales', 'ears', 'revels'], act: 'carry', tool: 'w_mug', d: 'Two benches and a good barrel' },
  { id: 'mews', n: 'Livery stable', kit: 'Stalls and harness', price: 130, i: 'stables', m: [24, 8, 4], j: ['groom', 'courier', 'breaker', 'horsemaster'], act: 'sweep', d: 'Other people\'s horses, your hay' },
  { id: 'forge', n: 'Forge', kit: 'Anvil and bellows', price: 140, i: 'smithy', m: [14, 20, 8], j: ['bellows', 'toolsmith', 'swordsmith', 'armourer'], act: 'hammer', tool: 'w_hammer', d: 'Your fire, your hammer, your price' },
];
export const WK = Object.fromEntries(WORKS.map(w => [w.id, w])) as Record<string, Work>;
export const LVN = ['', 'Small', 'Good', 'Fine', 'Grand'];
/** How much better a day pays when nobody else owns the walls, and what a hired hand keeps. */
export const OWN = 1.7, WAGE = 0.6, LEASE = 1.5, SHARE = 0.2;
/** Areas a house takes, and what it is built of. */
export const AREAS = [1, 2, 3, 3], HOUSEN = ['Cottage', 'Town house', 'Manor', 'Castle'];
const HOUSEM: Mats[] = [[12, 6, 1], [70, 50, 12], [200, 270, 48], [520, 1420, 140]];
// ── the land itself
const SIZES: Record<PType, number[]> = { city: [3, 2, 3, 2, 2], town: [3, 2, 2], port: [3, 2, 2], village: [3, 3, 2], castle: [3, 2, 2], abbey: [3, 2, 2], mine: [3, 2, 2], fortress: [3, 2, 2] };
export const sizesOf = (p: number) => { const s = SIZES[PLACES[p].t]; return PLACES[p].cap ? [...s, 2] : s; };
export const lots = () => (S.D.lots ??= []);
export const lotOf = (n: number, p = me().at) => lots().find(l => l.p === p && l.n === n);
/** Ground you own, not counting what you only rent. */
export const owned = () => lots().filter(l => !l.r);
export const leases = () => lots().filter(l => l.r);
export const lotsIn = (p: number) => lots().filter(l => l.p === p);
/** What a small lot costs, by the kind of place: about three years of a newcomer's savings there, once bed and board are paid. Bigger lots cost more, and each one you hold makes the next a little dearer. */
const GROUND: Record<PType, number> = { village: 1500, mine: 1500, port: 1500, town: 1650, castle: 2100, city: 2200, fortress: 2600, abbey: 3200 }, BIGGER = 1.5;
export const lotPrice = (n: number, pl: Place = here()) => Math.round((GROUND[pl.t] * (0.85 + pl.w / 400) * (sizesOf(pl.id)[n] === 3 ? BIGGER : 1) * (1 + 0.12 * owned().length)) / 10) * 10;
/** The cheapest free lot here. */
export const lotFrom = (pl: Place = here()) => Math.min(...sizesOf(pl.id).map((_, n) => (lotOf(n, pl.id) ? 1e9 : lotPrice(n, pl))));
/** Four fifths of what you paid. Land held since before prices rose is worth what it was then. */
export const lotSale = (l: Lot) => l.r ? 0 : Math.round((l.c ?? (sizesOf(l.p)[l.n] === 3 ? 95 : 60) * (S.L[l.p].t === 'city' ? 2 : 1)) * 0.8);
export const yards = (l: Lot) => l.a.map((a, i) => ({ a, i })).filter(x => x.a && x.a.k !== 'house') as { a: Area; i: number }[];
export const allYards = () => lots().flatMap(l => yards(l).map(y => ({ l, ...y })));
export const houseOn = (l: Lot) => S.D.homes.find(h => h.p === l.p && h.lot === l.n);
/** First of `k` free areas side by side, near `i` if it can be. A house being moved or grown may stand on its own ground. */
export function room(l: Lot, k: number, i = 0, self = -1): number { if (l.r) return -1; const ok = (s: number) => { for (let q = s; q < s + k; q++) if (q >= l.a.length || (l.a[q] && !(l.a[q]!.k === 'house' && l.a[q]!.lv === self))) return false; return true; }; const L = l.a.map((_, s) => s).filter(ok).sort((a, b) => Math.abs(a - i) - Math.abs(b - i)); return L.length ? L[0] : -1; }
export function buyLot(n: number): R { const pl = here(), c = lotPrice(n); if (lotOf(n)?.r) return buyOut(lotOf(n)!); if (lotOf(n)) return { t: 'Yours already', bad: 1 }; if (!can(c)) return { t: `Needs ${c} crowns`, bad: 1 }; pay(c); lots().push({ p: pl.id, n, a: Array.from({ length: sizesOf(pl.id)[n] }, () => null), c }); bump('lots'); fame(4); say(`You buy land at ${pl.n}.`, 'home', { me: 1 }); return { t: 'The land is yours', i: 'key', go: 'raise' }; }
export function sellLot(l: Lot): R { if (l.r) return leave(l); if (l.a.some(Boolean)) return { t: 'Clear the land first', bad: 1 }; const v = lotSale(l); earn(v); S.D.lots = lots().filter(x => x !== l); return { t: `Sold for ${v} crowns`, i: 'coin', go: 'raise' }; }
// ── a corner of somebody else's land
/** Rent for a season: a few shifts' pay. Tools for a small start come with it, second-hand. */
export const leaseRent = (k: string, pl: Place = here()) => Math.round(clamp(3 + WK[k].price * 0.05 + pl.w / 25, 6, 14));
export const leaseTools = (k: string) => Math.round(clamp(WK[k].price * 0.35, 20, 45));
export const leaseNo = (): string => (leases().some(l => l.p === me().at) ? 'You rent a corner here already' : leases().length > 1 ? 'Two rented corners is all one person can run' : age(me()) < 16 ? 'Too young' : '');
/** Friends who would go halves. */
export const mates = () => nearBy().filter(p => age(p) > 17 && age(p) < 65 && p.rel >= 25 && p.st < 2 && !topOff(p) && !postAt(p)).sort((a, b) => b.rel - a.rel);
export function lease(n: number, k: string, mate?: Person): R { const no = leaseNo() || noWork(WK[k], here().t), c = Math.round(leaseTools(k) * (mate ? 0.5 : 1)); if (no) return { t: no, bad: 1 }; if (lotOf(n)) return { t: 'Taken already', bad: 1 }; if (!can(c)) return { t: `Needs ${c} crowns`, bad: 1 }; pay(c); lots().push({ p: me().at, n, a: Array.from({ length: sizesOf(me().at)[n] }, (_, i) => (i ? null : { k, lv: 1, w: -1, last: 0 })), r: leaseRent(k), mate: mate?.id }); if (mate) { like(mate, 6); trust(mate, 8); } bump('lease'); say(`You rent a ${WK[k].n.toLowerCase()} at ${here().n}${mate ? `, going halves with ${mate.n}` : ''}.`, WK[k].i, { me: 1, big: 1 }); return { t: `Your ${WK[k].n.toLowerCase()} is ready to work`, i: WK[k].i, go: 'raise' }; }
export function leave(l: Lot): R { const p = workerOf(l.a[0]!); S.D.lots = lots().filter(x => x !== l); if (p && !kin(p)) like(p, -4); return { t: 'You hand back the key', i: 'key', go: 'raise' }; }
/** The rented corner becomes yours, with the whole lot round it. */
export function buyOut(l: Lot): R { const c = lotPrice(l.n, S.L[l.p]); if (!can(c)) return { t: `Needs ${fmt(c)} crowns`, bad: 1 }; pay(c); delete l.r; delete l.mate; l.c = c; bump('lots'); fame(5); say(`The ground you rented at ${S.L[l.p].n} is yours now.`, 'home', { me: 1, big: 1 }); return { t: 'The land is yours', i: 'key', go: 'raise' }; }
export const rents = () => leases().reduce((a, l) => a + l.r!, 0);
/** Changes when the ground looks different. */
export const landSig = (p: number) => lotsIn(p).map(l => l.n + (l.r ? 'r' : ':') + l.a.map(a => (!a ? '-' : a.k === 'house' ? 'h' + (houseOn(l)?.plot ?? 0) : a.k + (a.lv > 1 ? a.lv : ''))).join()).join('|') + (p === S.P[S.me]?.at && festDay() ? '!f' : '');
// ── materials: every place sells them, each cheaper where it comes from
const near1 = (t: PType): Mats => (({ village: [0.75, 1, 1.1], abbey: [0.85, 0.9, 1.1], mine: [1.1, 0.6, 0.6], castle: [1, 0.8, 1], fortress: [1.1, 0.75, 0.9], city: [1.25, 1.2, 1.1], port: [1, 1.1, 0.9], town: [1, 1, 1] }) as Record<PType, Mats>)[t];
export const matPrice = (i: number, pl: Place = here()) => Math.round(MATP[i] * near1(pl.t)[i] * tless('mats') * 10) / 10;
export const matSeller = (p = me().at): Bld => (['workshop', 'market', 'smithy', 'farm'] as Bld[]).find(b => bldsOf(p).includes(b)) ?? 'tavern';
export const stockM = (): Mats => (S.D.mat ??= [0, 0, 0]);
/** What is still missing. Some builders make do: two of anything for one of what they lack. */
const lack = (m: Mats): Mats => m.map((v, i) => Math.max(0, Math.ceil(v - stockM()[i]))) as Mats, spare = (m: Mats) => m.reduce((a, v, i) => a + Math.max(0, Math.floor(stockM()[i] - v)), 0);
export const short = (m: Mats): Mats => { const L = lack(m); if (!rule('stand')) return L; let n = Math.floor(spare(m) / 2); return L.map(v => { const k = Math.min(v, n); n -= k; return v - k; }) as Mats; };
export const matCost = (m: Mats, pl: Place = here()) => Math.ceil(m.reduce((a, v, i) => a + v * matPrice(i, pl), 0));
export const hasMats = (m: Mats) => short(m).every(v => !v);
export function buyMats(m: Mats): R { const c = matCost(m); if (!can(c)) return { t: `Needs ${fmt(c)} crowns`, bad: 1 }; pay(c); const s = stockM(); m.forEach((v, i) => (s[i] += v)); return { t: 'On your cart', i: 'planks' }; }
const use = (m: Mats) => { const s = stockM(); let x = rule('stand') ? 2 * lack(m).reduce((a, v) => a + v, 0) : 0; if (x) s.forEach((v, i) => { const k = Math.min(x, Math.max(0, Math.floor(v - m[i]))); s[i] -= k; x -= k; }); m.forEach((v, i) => (s[i] = Math.max(0, s[i] - v))); };
export const matText = (m: Mats) => m.map((v, i) => (v ? `${v} ${MATN[i].toLowerCase()}` : '')).filter(Boolean).join(', ');
// ── sets: tools of a trade and furniture for a room, sold only in cities
export const kits = () => (S.D.kits ??= {});
export const hasKit = (k: string) => kits()[k] ?? 0;
export const putKit = (k: string, n: number) => { const K = kits(); K[k] = (K[k] ?? 0) + n; if (K[k] <= 0) delete K[k]; };
export const kitOf = (k: string) => (k[0] === 'r' ? { n: RM[k.slice(2)].n, price: RM[k.slice(2)].price, i: k.slice(2), d: RM[k.slice(2)].fx } : { n: WK[k.slice(2)].kit, price: WK[k.slice(2)].price, i: WK[k.slice(2)].i, d: `For a ${WK[k.slice(2)].n.toLowerCase()}` });
export function buyKit(k: string): R { const q = kitOf(k); if (!bldsOf(me().at).includes(k[0] === 'r' ? 'furnisher' : 'outfitter') && !gave('hall')) return { t: 'Only sold in cities', bad: 1 }; if (!can(q.price)) return { t: `Needs ${q.price} crowns`, bad: 1 }; pay(q.price); putKit(k, 1); bump('kits'); return { t: k[0] === 'r' ? `${q.n}: the carter will bring it to your house` : `${q.n}, loaded on your cart`, i: q.i }; }
export const roomSets = () => ROOMS.filter(r => r.price);
/** The city you would reach soonest. */
export const cityNear = () => { const L = S.L.filter(l => l.t === 'city'); return L.reduce((a, b) => (roadH(b.id) < roadH(a.id) ? b : a), L[0]); };
export const inCity = () => here().t === 'city';
export const soldIn = () => (inCity() ? 'Sold here in the city' : gave('hall') ? 'Sold here, in your covered market' : `Only sold in cities. ${cityNear().n} is nearest`);
// ── houses
/** What a house costs from nothing: land, if you have none that fits, and everything it is built of. */
export const houseMats = (plot: number, from = -1): Mats => HOUSEM[plot].map((v, i) => Math.max(0, v - (from < 0 ? 0 : Math.round(HOUSEM[from][i] * 0.8)))) as Mats;
export const plotPrice = (i: number, pl: Place = here()) => { const own = lotsIn(pl.id).some(l => room(l, AREAS[i]) >= 0), L = sizesOf(pl.id).map((s, n) => ({ s, n })).filter(x => x.s >= AREAS[i] && !lotOf(x.n, pl.id)).map(x => lotPrice(x.n, pl)); return (own ? 0 : L.length ? Math.min(...L) : 1e6) + matCost(short(HOUSEM[i]), pl); };
const stand = (l: Lot, s: number, h: Home) => { l.a = l.a.map((a, q) => (a?.k === 'house' && a.lv === h.id ? null : a)); for (let q = s; q < s + AREAS[h.plot]; q++) l.a[q] = { k: 'house', lv: h.id, w: -1, last: 0 }; h.p = l.p; h.lot = l.n; };
export const noHouse = (l: Lot, plot: number, i = 0) => (homeHere() ? 'You have a house here already' : room(l, AREAS[plot], i) < 0 ? `Needs ${AREAS[plot] === 1 ? 'a free area' : `${AREAS[plot]} free areas side by side`}` : '');
export function buildHouse(l: Lot, i: number, plot: number): R {
  const no = noHouse(l, plot, i); if (no) return { t: no, bad: 1 }; const m = HOUSEM[plot]; if (!hasMats(m)) return { t: `Needs ${matText(short(m))}`, bad: 1 }; use(m); const q = PLOTS[plot], h: Home = { id: 1 + Math.max(0, ...S.D.homes.map(x => x.id)), p: l.p, plot, w: q.w, h: q.h, rooms: [{ t: 'hearth', x: (q.w / 2) | 0, y: 0, lv: 1 }] };
  S.D.rent = undefined; S.D.homes.push(h); if (!residence()) S.D.home = h.id; stand(l, room(l, AREAS[plot], i), h); if (!S.D.stat.house) say(`A roof of your own at ${here().n}.`, 'home', { me: 1, big: 1 }); bump('house'); fame([3, 10, 28, 80][plot]); return { t: `Your ${HOUSEN[plot].toLowerCase()} stands`, i: 'home', go: 'raise' };
}
export const noGrow = (h: Home) => { const l = lotOf(h.lot ?? -1, h.p); return h.plot > 2 ? 'As big as they come' : !l || room(l, AREAS[h.plot + 1], 0, h.id) < 0 ? (sizesOf(h.p)[h.lot ?? 0] < AREAS[h.plot + 1] ? `Needs a lot with ${AREAS[h.plot + 1]} areas` : `Needs ${AREAS[h.plot + 1]} areas side by side`) : ''; };
export function enlarge(h: Home): R { const no = noGrow(h); if (no) return { t: no, bad: 1 }; const i = h.plot + 1, m = houseMats(i, h.plot); if (!hasMats(m)) return { t: `Needs ${matText(short(m))}`, bad: 1 }; use(m); const l = lotOf(h.lot!, h.p)!, s = room(l, AREAS[i], 0, h.id); h.plot = i; h.w = PLOTS[i].w; h.h = PLOTS[i].h; stand(l, s, h); fame(12 * i); return { t: `Now a ${HOUSEN[i].toLowerCase()}`, i: 'up', go: 'raise' }; }
export const homeValue = (h: Home) => Math.round(PLOTS[h.plot].price * 0.6 + h.rooms.reduce((a, r) => a + RM[r.t].price * r.lv * 0.55, 0));
export const moveCost = (h: Home) => Math.max(40, Math.round(PLOTS[h.plot].price * 0.25 + h.rooms.reduce((a, r) => a + RM[r.t].price * r.lv * 0.25, 0)));
const leaveLand = (h: Home) => { const l = lotOf(h.lot ?? -1, h.p); if (l) l.a = l.a.map(a => (a?.k === 'house' && a.lv === h.id ? null : a)); };
/** Load the carts, and raise the same house on other ground of yours. */
export function moveHome(h: Home, l: Lot, i = 0): R { const no = noHouse(l, h.plot, i), c = moveCost(h); if (no) return { t: no, bad: 1 }; if (!can(c)) return { t: `Needs ${c} crowns`, bad: 1 }; pay(c); leaveLand(h); S.D.rent = undefined; stand(l, room(l, AREAS[h.plot], i), h); S.D.home = h.id; for (const p of people()) if (mine(p) && !p.off.length && p.id !== S.me && !p.tr && !postAt(p)) p.at = h.p; say(`The household moves to ${S.L[l.p].n}.`, 'travel', { me: 1 }); return { t: `Everything is carried to ${S.L[l.p].n}`, i: 'home', go: 'raise' }; }
export function sellHome(h: Home): R { const v = homeValue(h); earn(v); leaveLand(h); S.D.homes = S.D.homes.filter(x => x !== h); if (S.D.home === h.id) S.D.home = S.D.homes[0]?.id ?? 0; return { t: `Sold for ${v} crowns. The land is still yours`, i: 'coin', go: 'raise' }; }
/** Land, timber and all in one breath. For the tests and the robots; people do it a step at a time. */
export function settleIn(plot: number): R { let l = lotsIn(me().at).find(l => room(l, AREAS[plot]) >= 0); if (!l) { const n = sizesOf(me().at).findIndex((s, n) => s >= AREAS[plot] && !lotOf(n)); if (n < 0) return { t: 'No land left here', bad: 1 }; const r = buyLot(n); if (r.bad) return r; l = lotOf(n)!; } const r = buyMats(short(HOUSEM[plot])); return r.bad ? r : buildHouse(l, 0, plot); }
// ── yards
export const noWork = (w: Work, t: PType) => (w.not?.includes(t) ? 'No room for it inside city walls' : w.at && !w.at.includes(t) ? `Only in ${w.at.map(x => ({ city: 'cities', town: 'towns', abbey: 'abbeys', port: 'ports', mine: 'mining towns', fortress: 'fortresses', castle: 'castle towns', village: 'villages' })[x]).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '');
export function buildWork(l: Lot, i: number, k: string): R { const w = WK[k], no = noWork(w, S.L[l.p].t); if (no) return { t: no, bad: 1 }; if (l.r) return { t: 'This ground is only rented', bad: 1 }; if (l.a[i]) return { t: 'Something stands there', bad: 1 }; if (!hasKit('w:' + k)) return { t: `Needs ${w.kit.toLowerCase()}. ${soldIn()}`, bad: 1 }; if (!hasMats(w.m)) return { t: `Needs ${matText(short(w.m))}`, bad: 1 }; use(w.m); putKit('w:' + k, -1); l.a[i] = { k, lv: 1, w: -1, last: 0 }; if (!S.D.stat.yard) say(`Your first ${w.n.toLowerCase()} opens at ${S.L[l.p].n}.`, 'coin', { me: 1, big: 1 }); bump('yard'); fame(3); return { t: `Your ${w.n.toLowerCase()} is ready to work`, i: w.i, go: 'raise' }; }
export const growCost = (a: Area) => Math.round((WK[a.k].price * [0, 2, 6, 16][a.lv]) / 5) * 5, growMats = (a: Area): Mats => WK[a.k].m.map(v => v * (a.lv + 1)) as Mats;
export function grow(l: Lot, i: number): R { const a = l.a[i]!, c = growCost(a), m = growMats(a); if (l.r) return { t: 'Buy the land first', bad: 1 }; if (a.lv >= 4) return { t: 'As fine as it gets', bad: 1 }; if (!can(c)) return { t: `Needs ${c} crowns`, bad: 1 }; if (!hasMats(m)) return { t: `Needs ${matText(short(m))}`, bad: 1 }; pay(c); use(m); a.lv++; bump('grown'); fame(3 * a.lv); return { t: `A ${LVN[a.lv].toLowerCase()} ${WK[a.k].n.toLowerCase()} now`, i: 'up', go: 'raise' }; }
/** Take it down. The tools go back on the cart, and half the stone and timber with them. */
export function clearArea(l: Lot, i: number): R { if (l.r) return leave(l); const a = l.a[i]!, w = WK[a.k]; putKit('w:' + a.k, 1); const s = stockM(); w.m.forEach((v, q) => (s[q] += Math.round(v * a.lv * 0.5))); l.a[i] = null; return { t: `${w.n} taken down`, i: 'trash', go: 'raise' }; }
/** How much better than a day under somebody else's roof. */
export const gainOf = (l: Lot) => (l.r ? LEASE * (l.mate !== undefined && live(l.mate) ? 1 - SHARE : 1) : OWN);
/** The work a yard asks of whoever stands in it, at the pay of an owner. */
export const ownJob = (l: Lot, i: number, a = l.a[i]!, lv = a.lv): Job => { const w = WK[a.k], j = JOB[w.j[lv - 1]]; return { ...j, n: w.n, b: 'home', act: w.act, tool: w.tool, pay: j.pay * gainOf(l), own: `${l.n}:${i}` }; };
export const ownPay = (l: Lot, i: number, lv = l.a[i]!.lv, p = me()) => jobPay(ownJob(l, i, l.a[i]!, lv), p, S.L[l.p]);
/** What the same day would pay under somebody else's roof. */
export const plainPay = (l: Lot, i: number) => ownPay(l, i) / gainOf(l);
export const workNo = (a: Area) => (a.w >= 0 && live(a.w) ? `${live(a.w)!.n} works here now` : age(me()) < 16 ? 'Too young' : S.D.need[0] < 12 ? 'Too tired. Sleep first' : S.D.hr > 18 ? 'Work starts again in the morning' : '');
export const workOwn = (l: Lot, i: number, hits = 0) => { S.D.stat.ownwork = (S.D.stat.ownwork ?? 0) + 1; return work(l.a[i] ? ownJob(l, i).id : '', hits, false, ownJob(l, i)); };
/** A routine kept at your own yard. */
export const routineJob = (id: string): Job | null => { const [n, i] = id.split(':').map(Number), l = lotOf(n), a = l?.a[i]; return l && a && a.k !== 'house' && !(a.w >= 0 && live(a.w)) ? ownJob(l, i) : null; };
// ── hired hands
export const workerOf = (a: Area) => (a.w >= 0 ? live(a.w) : undefined);
export const postAt = (p: Person) => { for (const y of allYards()) if (y.a.w === p.id && y.l.p === p.at) return y; return undefined; };
/** What a season brings you once they have been paid. Family works for the family. */
export const handInc = (l: Lot, i: number, p = workerOf(l.a[i]!), foc = l.a[i]!.foc) => { if (!p) return 0; const q = handSum(l, i, p, foc); return q.net; };
/** Ways to run a yard that somebody else works. */
export const FOCUS = { '': { n: 'Steady', d: 'A fair day, every day', i: 'hourglass' }, push: { n: 'More, faster', d: 'A fifth more coin. They trust you a little less each season', i: 'up' }, fine: { n: 'Better work', d: 'A tenth less now, but customers come back and pay more', i: 'star' }, train: { n: 'Learn the trade', d: 'Less coin, but they get better three times as fast', i: 'scholarship' }, store: { n: 'Fill my store', d: 'No coin. You get the goods, to sell or work further', i: 'bag' } } as const;
export type Focus = keyof typeof FOCUS;
const FM: Record<string, number> = { push: 1.2, fine: 0.9, train: 0.82, store: 1 };
/** Where a season's money goes: what comes in, tools and repairs, wages, whoever runs it for you, and what is left. */
export function handSum(l: Lot, i: number, p: Person, foc = l.a[i]!.foc) { const a = l.a[i]!, inn = ownPay(l, i, a.lv, p) * 7 * (S.L[l.p].war > S.day / 7 ? 0.55 : 1) * (FM[foc ?? ''] ?? 1) * (1 + (a.cus ?? 0) / 400) * tk('hand'), keep = inn * 0.2, wage = mine(p) || p.id === me().sp ? 0 : (inn - keep) * WAGE, run = steward(l.p) ? (inn - keep - wage) * 0.1 : 0; return { inn, keep, wage, run, net: inn - keep - wage - run }; }
/** Somebody you trust, who runs everything you own in one place: finds new hands, keeps customers, settles trouble. */
export const steward = (at: number) => { const p = live(S.D.stew?.[at] ?? -1); return p && p.at === at ? p : undefined; };
export const stewNo = (p: Person) => ((p.tru ?? 0) < 35 && !kin(p) ? 'Needs more trust' : base(p, 'admin') < 12 && base(p, 'commerce') < 12 ? 'Cannot keep books' : '');
export const stewards = (at = me().at) => nearBy().filter(p => p.at === at && age(p) > 19 && age(p) < 70 && p.st < 2 && !topOff(p) && !postAt(p) && !p.tr && p.id !== S.me).map(p => ({ p, no: stewNo(p) })).sort((a, b) => +!!a.no - +!!b.no || (b.p.tru ?? 0) - (a.p.tru ?? 0));
export function setSteward(p: Person): R { (S.D.stew ??= {})[p.at] = p.id; p.hired = 1; trust(p, 8); like(p, 5); bump('steward'); return { t: `${p.n} takes the keys`, i: 'key', go: 'crew' }; }
export const endSteward = (at: number): R => { const p = steward(at); delete S.D.stew![at]; if (p && !kin(p)) like(p, -8); return { t: p ? `${p.n} hands back the keys` : 'Nobody runs it now', i: 'key', go: 'crew' }; };
export const hands = (l: Lot) => nearBy().filter(p => l.p === p.at && age(p) >= 16 && age(p) < 68 && !topOff(p) && p.st < 2 && !postAt(p) && !postOf(p) && !p.tr && !(p.id === me().sp && residence()?.p !== l.p) && !S.D.biz.some(b => b.m === p.id));
export const handNo = (p: Person) => (kin(p) || p.id === me().sp || rule('anyhand') || (p.tru ?? 0) >= 8 ? '' : 'Does not trust you yet. Talk business with them');
export function hire(l: Lot, i: number, p: Person): R { const no = handNo(p); if (no) return { t: no, bad: 1 }; const a = l.a[i]!; a.w = p.id; p.hired = 1; like(p, 6); trust(p, 6); bump('hands'); return { t: `${p.n} starts at once`, i: 'handshake', go: 'crew' }; }
export const letGo = (l: Lot, i: number): R => { const p = workerOf(l.a[i]!); l.a[i]!.w = -1; if (p && !kin(p)) like(p, -6); return { t: p ? `${p.n} packs up` : 'Nobody works here now', i: 'check', go: 'crew' }; };
export const yardInc = () => allYards().reduce((a, y) => a + (y.a.foc === 'store' ? 0 : handInc(y.l, y.i)), 0);
export const landWorth = () => lots().reduce((a, l) => a + lotSale(l) + yards(l).reduce((q, y) => q + (l.r ? 0.3 : 1) * WK[y.a.k].price * [0, 1, 2.4, 6, 16][y.a.lv], 0), 0);
/** Once a season: count what came in, let people learn, and see who has gone. */
export function landSeason() { for (const { l, i, a } of allYards()) { const p = live(a.w); if (a.w >= 0 && (!p || p.at !== l.p || topOff(p))) { if (p) say(`${p.n} leaves your ${WK[a.k].n.toLowerCase()} at ${S.L[l.p].n}.`, 'warning', { me: 1 }); a.w = -1; if (steward(l.p)) { const q = hands(l).filter(x => l.p === x.at).sort((x, y) => handInc(l, i, y) - handInc(l, i, x))[0]; if (q) { a.w = q.id; q.hired = 1; say(`${steward(l.p)!.n} finds ${q.n} to take over.`, 'handshake', { me: 1 }); } } } const c_ = handInc(l, i); if (a.foc === 'store' && live(a.w)) { stocked(l, i, c_); a.last = 0; } else a.last = Math.round(c_); a.cus = clamp((a.cus ?? 0) + (a.foc === 'fine' ? 12 : a.foc === 'push' ? -6 : 0) + (steward(l.p) ? 4 : 0) - (a.w < 0 ? 3 : 0)); if (p && a.w >= 0) { const j = ownJob(l, i); learn(p, j.s, base(p, j.s), a.foc === 'train' ? 36 : 12); if (!kin(p)) trust(p, a.foc === 'push' ? -3 : 1); if (a.foc === 'push' && (p.tru ?? 0) < -20 && !kin(p)) { a.w = -1; say(`${p.n} has had enough of your ${WK[a.k].n.toLowerCase()}, and leaves.`, 'warning', { me: 1 }); } } } }
/** Things that can have good and bad days: big holdings and your own yards. */
export const ventures = () => allYards().filter(y => y.a.w >= 0 && !steward(y.l.p)).map(y => ({ id: 1000 + y.l.p * 100 + y.l.n * 10 + y.i, n: WK[y.a.k].n.toLowerCase(), v: Math.max(4, Math.round(handInc(y.l, y.i) * 0.9)), p: y.l.p, lose: () => { y.l.a[y.i] = null; } }));
export const fitAt = (l: Lot, i: number, lv = l.a[i]!.lv) => fit(jobSkill(me(), ownJob(l, i, l.a[i]!, lv)), ownJob(l, i, l.a[i]!, lv).diff);
export const skillLine = (p: Person, k: string) => { const f = FAMS[JOB[WK[k].j[0]].fam]; return `${SK[f.s].n}: ${RANKS[rankOf(base(p, f.s))].toLowerCase()}`; };
/** Lives begun before land came in lots: the house, the fields and the shops they own find ground of their own. */
export function settleOld() {
  const D = S.D, take = (p: number, k: number) => { let l = lotsIn(p).find(l => room(l, k) >= 0); if (!l) { const n = sizesOf(p).map((s, n) => ({ s, n })).filter(x => x.s >= k && !lotOf(x.n, p)).sort((a, b) => a.s - b.s)[0]; if (n) lots().push((l = { p, n: n.n, a: Array.from({ length: n.s }, () => null) })); } return l; };
  D.lots = []; D.mat = [0, 0, 0]; D.kits = {}; for (const h of [...D.homes].sort((a, b) => b.plot - a.plot)) { const l = take(h.p, AREAS[h.plot]); if (l) stand(l, room(l, AREAS[h.plot]), h); }
  const TO: Record<string, [string, number]> = { land: ['field', 220], shop: ['stall', 380], forge: ['forge', 620], tavern: ['ale', 1200] }; for (const b of [...D.biz]) { const t = TO[b.k]; if (!t) continue; D.biz.splice(D.biz.indexOf(b), 1); const l = take(b.p, 1), k = t[0] === 'field' && S.L[b.p].t === 'city' ? 'stall' : t[0]; if (l) l.a[room(l, 1)] = { k, lv: clamp(b.lv + (b.k === 'tavern' ? 1 : 0), 1, 4), w: b.m, last: b.last }; else D.coin += Math.round(t[1] * (0.6 + 0.25 * b.lv)); }
}
export const matAct = (b: Bld): Act[] => (matSeller() === b ? [{ id: 'mats', n: 'Building materials', sub: 'Timber, stone and iron fittings', ic: 'planks', grp: 'Buy', run: () => ({ go: 'mats' }) }] : []);
export const kitAct = (b: Bld): Act[] => (b === 'furnisher' ? [{ id: 'kits', n: 'Furniture for a room', sub: 'Everything a room needs, brought to your house', ic: 'chair', grp: 'Buy', run: () => ({ go: 'kits:r' }) }] : b === 'outfitter' ? [{ id: 'kits', n: 'Tools to start a trade', sub: 'One set starts one yard on your own land', ic: 'tools', grp: 'Buy', run: () => ({ go: 'kits:w' }) }] : b === 'market' && gave('hall') ? [{ id: 'kitr', n: 'Furniture for a room', sub: 'From your covered market', ic: 'chair', grp: 'Buy', run: () => ({ go: 'kits:r' }) }, { id: 'kits', n: 'Tools to start a trade', sub: 'From your covered market', ic: 'tools', grp: 'Buy', run: () => ({ go: 'kits:w' }) }] : []);
