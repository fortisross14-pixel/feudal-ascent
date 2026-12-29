/** Making things: raw goods in, better goods out, and somebody who wants them. Your own yards make; markets, shops and contracts buy. */
import { quickH } from './knack.ts';
import { GOODS, GP, JOB, type Bld, type Good, type PType } from './defs.ts';
import { apart, chance, clamp, hash, pick, ri } from './rng.ts';
import { SHIFT } from './day.ts';
import { recall } from './memory.ts';
import { WK, fitAt, lotsIn, ownPay, workNo, yards } from './lots.ts';
import { S, SE, age, bldsOf, bump, earn, fame, fmt, here, learn, like, live, margin, me, mine, people, roadH, spend, trust, type Area, type Lot, type R } from './game.ts';
import { tk, tless } from './tech.ts';
export interface Made { id: string; n: string; i: string; p: number; f?: 'food'; to?: string; at: PType[] }
/** Things no market stocks: they only exist because somebody made them. */
export const MADE: Made[] = [
  { id: 'flour', n: 'Flour', i: 'mill', p: 6, f: 'food', at: ['town', 'castle', 'mine'] }, { id: 'loaves', n: 'Bread', i: 'i_bread', p: 3, f: 'food', to: 'bread', at: ['city', 'mine', 'fortress', 'port'] }, { id: 'greens', n: 'Vegetables', i: 'i_apple', p: 3, f: 'food', at: ['city', 'castle', 'abbey'] },
  { id: 'garment', n: 'Garments', i: 'body', p: 34, at: ['city', 'castle', 'town'] }, { id: 'remedy', n: 'Remedies', i: 'i_tonic', p: 24, at: ['fortress', 'mine', 'city', 'village'] }, { id: 'boards', n: 'Boards', i: 'planks', p: 8, at: ['port', 'town', 'fortress'] }, { id: 'furniture', n: 'Furniture', i: 'chair', p: 42, at: ['city', 'castle', 'town', 'abbey'] },
  { id: 'smoked', n: 'Smoked fish', i: 'i_fish', p: 7, f: 'food', to: 'fish', at: ['mine', 'castle', 'abbey', 'fortress', 'city'] }, { id: 'ale', n: 'Ale', i: 'i_beer', p: 5, f: 'food', at: ['mine', 'port', 'fortress', 'town'] }, { id: 'blade', n: 'Blades', i: 'weapon', p: 46, at: ['fortress', 'castle', 'city'] }, { id: 'tack', n: 'Harness', i: 'horse', p: 30, at: ['village', 'castle', 'fortress', 'town'] },
];
export const MD = Object.fromEntries(MADE.map(m => [m.id, m])) as Record<string, Made>;
export interface Recipe { id: string; k: string; /** Lowest yard level. */ lv: number; n: string; in: [string, number][]; out: string; d: string }
const Q = (id: string, k: string, lv: number, n: string, i: string, out: string, d: string): Recipe => ({ id, k, lv, n, in: i ? i.split(' ').map(x => { const [a, b] = x.split(':'); return [a, +b] as [string, number]; }) : [], out, d });
export const RECIPES: Recipe[] = [
  Q('reap', 'field', 1, 'Grow grain', '', 'grain', 'Sells anywhere, or grinds into flour'), Q('greens', 'field', 1, 'Grow vegetables', '', 'greens', 'Cities pay well. It does not keep a trader waiting'), Q('grind', 'field', 2, 'Grind flour', 'grain:4', 'flour', 'Four sacks in, white hands out'),
  Q('shear', 'pen', 1, 'Shear the flock', '', 'wool', 'They forgive you by evening'), Q('bake', 'ale', 1, 'Bake bread', 'flour:3', 'loaves', 'Good for selling, and for the road'), Q('brew', 'ale', 1, 'Brew ale', 'grain:3', 'ale', 'Three days\' patience in one sentence'),
  Q('saw', 'saw', 1, 'Saw boards', 'timber:3', 'boards', 'Shipyards and forts want them'), Q('joinery', 'saw', 2, 'Build furniture', 'timber:4 cloth:1', 'furniture', 'Chairs for people with more chairs than friends'),
  Q('pick', 'herbs', 1, 'Pick herbs', '', 'herbs', 'Before the dew is off'), Q('brewr', 'herbs', 1, 'Prepare remedies', 'herbs:2', 'remedy', 'Bitter, so people believe in it'),
  Q('weave', 'loom', 1, 'Weave cloth', 'wool:3', 'cloth', 'Over, under, for five hours'), Q('sew', 'loom', 2, 'Sew garments', 'cloth:2', 'garment', 'What cities wear on feast days'),
  Q('smoke', 'smoke', 1, 'Smoke fish', 'fish:5 salt:1', 'smoked', 'Keeps for months. So does the smell'), Q('dig', 'pit', 1, 'Dig ore', '', 'iron', 'Heavy, and worth it'), Q('copy', 'scribe', 1, 'Copy a book', '', 'books', 'A long job, and a valuable one'),
  Q('tools', 'forge', 1, 'Forge tools', 'iron:1', 'tools', 'Every farm breaks one a week'), Q('blade', 'forge', 2, 'Forge blades', 'iron:2 timber:1', 'blade', 'For people who guard things'), Q('tack', 'mews', 1, 'Stitch harness', 'cloth:1 iron:1', 'tack', 'Buckles and patience'),
];
export const RC = Object.fromEntries(RECIPES.map(r => [r.id, r])) as Record<string, Recipe>;
const GI = (g: string) => GOODS.indexOf(g as Good);
export const isGood = (id: string) => GI(id) >= 0;
export const nameOf = (id: string) => MD[id]?.n ?? id[0].toUpperCase() + id.slice(1), iconOf = (id: string) => MD[id]?.i ?? id, valueOf = (id: string) => MD[id]?.p ?? GP[id as Good];
export const madeOf = (id: string): [number, number] => S.D.made?.[id] ?? [0, 0];
/** How many you have, plain and fine together. */
export const holds = (id: string, fine = false) => (isGood(id) ? S.D.goods[GI(id)] : madeOf(id)[fine ? 1 : 0] + (fine ? 0 : madeOf(id)[1]));
const put = (id: string, n: number, fine = false) => { if (isGood(id)) { const d = S.D, g = GI(id); d.paid[g] = d.goods[g] + n > 0 ? (d.paid[g] * d.goods[g]) / (d.goods[g] + n) : 0; d.goods[g] += n; return; } const M = (S.D.made ??= {}), q = (M[id] ??= [0, 0]); q[fine ? 1 : 0] += n; };
/** Take plain ones first, and fine ones only if there is nothing else. */
export function takeOut(id: string, n: number, fine = false) { if (isGood(id)) { const g = GI(id), d = S.D; d.goods[g] = Math.max(0, d.goods[g] - n); if (!d.goods[g]) d.paid[g] = 0; return; } const q = (S.D.made ??= {})[id]; if (!q) return; if (!fine) { const a = Math.min(q[0], n); q[0] -= a; n -= a; } q[1] = Math.max(0, q[1] - n); if (q[0] + q[1] <= 0) delete S.D.made![id]; }
export const inputs = (r: Recipe): [string, number][] => r.in.map(([k, n]) => [k, Math.max(1, Math.round(n * tless('save')))]);
export const recipesAt = (k: string) => RECIPES.filter(r => r.k === k);
/** How many come out of a shift, on average. A little better than plain work, if you can sell them. */
export function yieldOf(l: Lot, i: number, r: Recipe, p = me(), hits = 0, a = l.a[i]!): number { const pay = ownPay(l, i, a.lv, p), cost = r.in.reduce((s, [k, n]) => s + n * valueOf(k), 0); return ((pay * 1.18 * (1 + hits * 0.06) + cost) / valueOf(r.out)) * (tk('make') + tk('make:' + r.k) - 1); }
export const fineOdds = (l: Lot, i: number, hits = 2) => clamp(0.04 + (fitAt(l, i) - 0.55) * 0.35 + hits * 0.07 + (tk('fine') - 1) + (l.a[i]!.foc === 'fine' ? 0.12 : 0) + (l.a[i]!.lv - 1) * 0.05, 0.02, 0.85);
export const makeNo = (l: Lot, i: number, r: Recipe) => { const a = l.a[i]!, lack = inputs(r).find(([k, n]) => holds(k) < n); return a.lv < r.lv ? `Needs a ${['', 'small', 'good', 'fine', 'grand'][r.lv]} one` : lack ? `Needs ${lack[1]} ${nameOf(lack[0]).toLowerCase()}. You have ${holds(lack[0])}` : workNo(a); };
/** One shift at your own bench. What does not come out even is carried over to the next. */
export function make(l: Lot, i: number, r: Recipe, hits = 0): R {
  const no = makeNo(l, i, r); if (no) return { t: no, bad: 1 }; const a = l.a[i]!, w = yieldOf(l, i, r, me(), hits), P = (S.D.part ??= {}), tot = (P[r.id] ?? 0) + w, n = Math.floor(tot), fine = !isGood(r.out) && chance(fineOdds(l, i, hits)), j = JOB[WK[a.k].j[a.lv - 1]]; P[r.id] = tot - n;
  for (const [k, q] of inputs(r)) takeOut(k, q); if (n) put(r.out, n, fine); learn(me(), j.s, j.diff + 2, 5 * 0.8, 1 + hits * 0.12); (S.D.jobs ??= {})[j.id] = (S.D.jobs[j.id] ?? 0) + 1; bump('work'); bump('ownwork'); bump('made', n); S.D.routine = { t: 'own', id: `${l.n}:${i}` }; spend(quickH(SHIFT), j.str ? 14 : 9, 3);
  return { t: n ? `${n} ${fine ? 'fine ' : ''}${nameOf(r.out).toLowerCase()}, in your store` : `${nameOf(r.out)}: ${Math.round((tot - n) * 100)}% done`, i: iconOf(r.out), act: j.act, tool: j.tool, days: 1 };
}
// ── selling
const glutKey = (id: string, p: number) => `${p}:${id}`;
const glutN = (id: string, p: number) => { const g = S.D.glut?.[glutKey(id, p)]; return g ? Math.max(0, g[0] - (S.day - g[1]) * 2) : 0; };
/** What this place is short of, this season: some things by nature, one by chance. */
export const wanted = (p: number) => MADE.filter(m => hash(p * 31 + m.p * 7 + m.id.length, 60 + SE()) < (m.at.includes(S.L[p].t) ? 0.42 : 0.08));
export function madeP(id: string, fine = false, pl = here(), n = 1): number { const m = MD[id], x = glutN(id, pl.id) * 0.035 * (m.p < 10 ? 0.35 : 1) * tless('glut'), k = (m.at.includes(pl.t) ? 1.06 : 0.9) * (wanted(pl.id).includes(m) ? 1.32 : 1) * (0.85 + pl.w / 320) * (lotsIn(pl.id).some(l => yards(l).some(y => y.a.k === 'stall')) ? 1.12 : 1) * (tk('sell') + (m.f ? tk('sell:food') - 1 : 0) + tk('sell:' + id) - 1); let c = 0; for (let q = 0; q < n; q++) c += Math.max(0.5, 1 - x - q * 0.035 * (m.p < 10 ? 0.35 : 1) * tless('glut')); return Math.round(m.p * k * c * (fine ? 1.5 : 1) * (1 - margin() * 0.5) * 10) / 10; }
export const sellsMade = (b: string) => ['market', 'docks', 'guild'].includes(b);
export function sellMade(id: string, n: number, fine = false): R { const q = madeOf(id)[fine ? 1 : 0]; n = Math.min(n, q); if (n < 1) return { t: 'None to sell', bad: 1 }; const c = madeP(id, fine, here(), n), p = here().id; earn(c); (S.D.made![id])[fine ? 1 : 0] -= n; if (!madeOf(id)[0] && !madeOf(id)[1]) delete S.D.made![id]; (S.D.glut ??= {})[glutKey(id, p)] = [glutN(id, p) + n, S.day]; bump('sold', c); learn(me(), 'commerce', 24, Math.min(1.5, 0.2 + c / 60)); return { t: `Sold ${n} for ${fmt(c)} crowns`, i: 'coin' }; }
/** Bread and fish can go in the bag, for the road. */
export function pack(id: string): R { const m = MD[id]; if (!m.to || !holds(id)) return { t: 'None left', bad: 1 }; const n = Math.min(3, holds(id)); takeOut(id, n); const B = (S.D.bag ??= {}); B[m.to] = (B[m.to] ?? 0) + n; return { t: `${n} in your bag`, i: m.i }; }
// ── contracts: so many of a thing, to this place, by that day
export interface Deal { id: number; k: string; n: number; /** Where it is wanted, and by whom. */ p: number; by: number; from: number; coin: number; till: number; fine?: 1 }
export const deals = () => (S.D.deals ??= []);
export const MAXD = 3;
/** What is pinned up at the market here. The same all week, whoever looks. */
export function board(at = me().at): Deal[] {
  if (S.D.tut !== undefined || age(me()) < 16) return []; const w = Math.floor((S.day + at) / 5), own = [...new Set(lotsIn(at).flatMap(l => yards(l).flatMap(y => recipesAt(y.a.k).filter(r => r.lv <= y.a.lv).map(r => r.out))))], out: Deal[] = [];
  for (let i = 0; i < 3; i++) { const id = at * 10000 + w * 10 + i; if (S.D.did['d' + id] || deals().some(d => d.id === id) || (S.D.dealt ?? []).includes(id)) continue; const d = apart(id * 7 + S.D.h, (): Deal | null => {
    const L = people().filter(p => p.at === at && age(p) > 19 && !mine(p) && p.id !== S.me && p.st < 2); if (!L.length) return null; const big = 1 + Math.min(2, (S.D.stat.deals ?? 0) / 6);
    if (i < 2) { const k = i === 0 && own.length ? pick(own) : pick(MADE).id, v = valueOf(k), n = Math.max(1, Math.round((ri(30, 60) * big) / v)), fine = !isGood(k) && v > 20 && chance(0.3); return { id, k, n, p: at, by: pick(L).id, from: at, coin: Math.round(n * v * (fine ? 2 : 1.45)) + 3, till: S.day + 5 + ri(2, 6), ...(fine ? { fine: 1 as const } : {}) }; }
    const T = S.L.filter(l => l.id !== at && roadH(l.id) < 22 && !(l.war > SE())), t = T.length ? pick(T) : null; if (!t) return null; const G = GOODS.filter(g => GP[g] < 30), k = pick(G), n = Math.max(2, Math.round((ri(35, 70) * big) / GP[k])), who = people().filter(p => p.at === t.id && age(p) > 19 && p.st < 2); if (!who.length) return null; return { id, k, n, p: t.id, by: pick(who).id, from: at, coin: Math.round(n * GP[k] * 1.42 + roadH(t.id) * 1.6), till: S.day + 6 + ri(3, 7) };
  }); if (d) out.push(d); }
  return out;
}
export const dealPay = (d: Deal) => Math.round(d.coin * tk('deal'));
export function takeDeal(d: Deal): R { if (deals().length >= MAXD) return { t: 'Three contracts is all you can carry', bad: 1 }; deals().push(d); return { t: `${d.n} ${nameOf(d.k).toLowerCase()} by day ${(d.till % 7) + 1}`, i: 'scroll' }; }
export const dealNo = (d: Deal) => (d.p !== me().at ? `Wanted in ${S.L[d.p].n}` : holds(d.k, !!d.fine) < d.n ? `You have ${holds(d.k, !!d.fine)} of ${d.n}` : '');
const over = (d: Deal) => { S.D.deals = deals().filter(x => x !== d); (S.D.dealt ??= []).push(d.id); if (S.D.dealt.length > 30) S.D.dealt.shift(); };
export function deliver(d: Deal): R { const no = dealNo(d), p = live(d.by), c = dealPay(d); if (no) return { t: no, bad: 1 }; takeOut(d.k, d.n, !!d.fine); earn(c); over(d); bump('deals'); fame(2); learn(me(), 'commerce', 34, 3); if (p) { trust(p, 8); like(p, 4); recall(p, 'made'); } for (const l of lotsIn(me().at)) for (const y of yards(l)) if (recipesAt(y.a.k).some(r => r.out === d.k)) y.a.cus = clamp((y.a.cus ?? 0) + 10); S.D.rep[me().at] = clamp(S.D.rep[me().at] + 2); return { t: `+${fmt(c)} crowns. ${p ? `${p.n} will ask for you again` : 'Paid in full'}`, i: 'coin' }; }
export function dropDeal(d: Deal): R { const p = live(d.by); over(d); if (p) { trust(p, -8); like(p, -3); } S.D.rep[d.p] = clamp(S.D.rep[d.p] - 2); return { t: 'You send word that you cannot', i: 'cross' }; }
/** Once a day: contracts that ran out. */
export function dealsDay() { for (const d of [...deals()]) if (S.day > d.till) { const p = live(d.by); over(d); if (p) { trust(p, -12); like(p, -5); recall(p, 'broke'); } S.D.rep[d.p] = clamp(S.D.rep[d.p] - 3); S.ev.push({ id: 'dealate', a: { n: `${d.n} ${nameOf(d.k).toLowerCase()}`, p: d.by } }); } }
/** Whoever works your yard fills your store instead of your purse. */
export function stocked(l: Lot, i: number, coin: number) { const a = l.a[i]!, r = [...recipesAt(a.k)].filter(r => r.lv <= a.lv && !r.in.length)[0] ?? recipesAt(a.k)[0]; if (!r) return false; const n = Math.floor((coin * 1.12) / Math.max(1, valueOf(r.out) - r.in.reduce((s, [k, q]) => s + (q * valueOf(k)) / 4, 0) * 0.3)); if (n) put(r.out, n); return n; }
export const storeOut = (a: Area) => ([...recipesAt(a.k)].filter(r => r.lv <= a.lv && !r.in.length)[0] ?? recipesAt(a.k)[0])?.out;
// ── a hard case: healers read the signs and choose
export interface Case { id: string; n: string; signs: [string, string, string]; right: number }
export const CURES = ['Willow bark and rest', 'Warm broth and blankets', 'Clean the wound and bind it', 'Bitter root, then nothing for a day'];
export const CASES: Case[] = [
  { id: 'fever', n: 'A baker who burns to the touch', signs: ['Hot forehead, cold hands', 'It began in the night', 'No wound anywhere'], right: 0 }, { id: 'chill', n: 'A ferryman who cannot stop shaking', signs: ['Lips a little blue', 'He fell in at dawn', 'His skin is cold all over'], right: 1 }, { id: 'cut', n: 'A child with a swollen hand', signs: ['Red, and warm in one place', 'She was playing by the forge', 'There is a splinter of iron'], right: 2 }, { id: 'gut', n: 'A guest doubled over at the table', signs: ['He holds his belly', 'He ate the oysters', 'Two others feel the same'], right: 3 },
  { id: 'faint', n: 'A mason who fell from nothing', signs: ['Pale, and slow to answer', 'She has not eaten since yesterday', 'No bones are broken'], right: 1 }, { id: 'head', n: 'A clerk who cannot bear the light', signs: ['He holds his temples', 'It comes after long days of writing', 'No fever'], right: 0 }, { id: 'bite', n: 'A shepherd with a torn leg', signs: ['Four small holes in a row', 'The dog ran off', 'It bleeds when he walks'], right: 2 }, { id: 'worm', n: 'A groom who eats and grows thin', signs: ['Always hungry', 'He drinks from the trough', 'His belly is hard'], right: 3 },
];
export const caseNow = (): Case | null => (S.D.did.case || S.D.tut !== undefined || age(me()) < 16 || hash(S.day * 3 + me().at, 71) < 0.35 ? null : CASES[Math.floor(hash(S.day + me().at * 5, 72) * CASES.length)]);
/** How many of the three signs you can read. */
export const reads = () => clamp(1 + Math.floor(me().sk[10] / 16) + Math.round(tk('case') - 1), 1, 3);
export function treat(c: Case, k: number): R { S.D.did.case = 1; const ok = k === c.right, used = holds('remedy') > 0 || holds('herbs') > 0; if (used) takeOut(holds('remedy') ? 'remedy' : 'herbs', 1); spend(1, 4, 6); learn(me(), 'medicine', 30, ok ? 3.5 : 2); if (!ok) { S.D.rep[me().at] = clamp(S.D.rep[me().at] - 1); return { t: 'It does not help. The healer steps in, kindly', i: 'cross', bad: 1 }; } const v = Math.round(7 + me().sk[10] * 0.35 + (used ? 9 : 0)); earn(v); fame(2); bump('cured'); S.D.rep[me().at] = clamp(S.D.rep[me().at] + 3); return { t: `They are better by evening. +${v} crowns`, i: 'health' }; }
export const benchBld = (b: string): b is Bld => bldsOf(me().at).includes(b as Bld);
