/** Special orders: one good piece, for one person, by a certain day. Better paid than a shift, and the work itself has to be good enough. */
import { FAMS, JOB, JOBS, type Bld, type Fam } from './defs.ts';
import { apart, clamp, hash, pick, ri } from './rng.ts';
import { recall } from './memory.ts';
import { S, SE, age, bump, can, earn, fame, fit, fmt, heal, isOpen, jobPay, jobSkill, keeperOf, learn, like, live, me, mine, pay, people, spend, trust, type R } from './game.ts';
import { SHIFT } from './day.ts';
import { open, served } from './jobs.ts';
export interface Order { id: number; b: Bld; p: number; j: string; what: string; by: number; /** How good it must be, 1 to 3, and how many sittings it takes. */ q: 1 | 2 | 3; n: number; done: number; till: number; coin: number; /** Better material bought. */ fine?: 1; on?: 1 }
const WHAT: Record<Fam, string[]> = { farm: ['the last of the barley', 'a seed bed for spring', 'a prize pumpkin'], wood: ['a cradle', 'a bread chest', 'a carved door'], smith: ['a set of hinges', 'a good kitchen knife', 'a gate lock'], tailor: ['a christening gown', 'a travelling cloak', 'a wedding dress'], trade: ['a crate of glass, sold quickly', 'a muddled account', 'a winter stock'], tavern: ['a wake for forty', 'a harvest supper', 'a birthday barrel'], letters: ['a letter to a proud uncle', 'a copied psalm', 'a family tree'], hall: ['a boundary to settle', 'a tax roll', 'a will to read out'], faith: ['a blessing for a new house', 'a night vigil', 'a naming day'], heal: ['a stubborn fever', 'a broken wrist', 'a winter tonic'], arms: ['an escort to the bridge', 'a lost patrol', 'a watch on the wall'], horse: ['a nervous colt', 'a fast message', 'a lame mare'], dock: ['a cargo before the tide', 'a torn sail', 'a count of barrels'], mine: ['a flooded gallery', 'a load of good ore', 'a new prop'], court: ['a speech for a shy guest', 'a guest list', 'an evening\'s music'] };
export const orders = () => (S.D.orders ??= []);
export const QN = ['', 'Good', 'Fine', 'Perfect'];
/** The order pinned up in this building just now, if any. It stays three days. */
export function orderAt(b: Bld): Order | null {
  const at = me().at, t = Math.floor(S.day / 3), key = at * 1000 + t * 7 + b.charCodeAt(0) * 31 + b.length; if (S.D.tut !== undefined || age(me()) < 16 || hash(key, 5) < 0.42 || S.D.did['o' + key] || orders().some(o => o.id === key) || S.D.ordn === key) return null;
  return apart(key * 13 + S.D.h, () => { const J = JOBS.filter(j => j.b === b && open(j) && served(j.fam, 1) > 0).sort((x, y) => y.lv - x.lv)[0]; if (!J) return null; const L = people().filter(x => x.at === at && x.id !== me().id && !mine(x) && age(x) > 19); if (!L.length) return null; const q = clamp(ri(1, 2) + (J.lv > 2 ? 1 : 0), 1, 3) as 1 | 2 | 3, n = ri(1, 2) + (J.lv > 2 ? 1 : 0), by = pick(L); return { id: key, b, p: at, j: J.id, what: pick(WHAT[J.fam]), by: by.id, q, n, done: 0, till: S.day + n + ri(3, 5), coin: Math.round(jobPay(J) * n * (1.45 + q * 0.3)) + 2 }; });
}
export const takeOrder = (o: Order): R => { if (orders().length >= 2) return { t: 'Two orders at once is plenty', bad: 1 }; o.on = 1; orders().push(o); return { t: `${QN[o.q]} work, in ${o.till - S.day} days`, i: FAMS[JOB[o.j].fam].i }; };
export const fineCost = (o: Order) => Math.max(2, Math.round(o.coin * 0.18));
export const buyFine = (o: Order): R => { pay(fineCost(o)); o.fine = 1; return { t: 'The best they had', i: 'check' }; };
/** How good the piece will come out, 0 to 4, for a number of good strokes. */
export const grade = (o: Order, hits: number) => { const j = JOB[o.j]; return hits * 0.75 + clamp((fit(jobSkill(me(), j), j.diff) - 0.5) * 2, -0.6, 1.3) + (o.fine ? 0.8 : 0); };
export const orderNo = (o: Order) => (o.p !== me().at ? `Waits for you in ${S.L[o.p].n}` : !isOpen(o.b) ? 'Closed for the night' : S.D.hr > 18 ? 'Work starts again in the morning' : S.D.need[0] < 12 ? 'Too tired. Sleep first' : undefined);
export function workOrder(o: Order, hits: number): R {
  const j = JOB[o.j], g = grade(o, hits), ok = g >= o.q * 0.8, p = live(o.by), K = keeperOf(o.b); learn(me(), j.s, j.diff + 4, 5, 0.8 + hits * 0.15); (S.D.jobs ??= {})[j.id] = (S.D.jobs[j.id] ?? 0) + 1; if (j.str) heal(-0.3); spend(SHIFT, j.str ? 15 : 9, 3); if (!ok) return { t: 'Not good enough. You start that part again', bad: 1, i: 'cross', act: j.act, tool: j.tool };
  o.done++; if (o.done < o.n) return { t: `That part is right. ${o.n - o.done} to go`, i: 'check', act: j.act, tool: j.tool, days: 1 };
  S.D.orders = orders().filter(x => x !== o); S.D.ordn = o.id; const tip = g >= o.q * 0.8 + 0.9 ? Math.round(o.coin * 0.2) : 0; earn(o.coin + tip); bump('orders'); fame(1 + o.q); if (K) { trust(K, 5); like(K, 2); } if (p) { like(p, 8); trust(p, 8); recall(p, 'made'); } return { t: `+${fmt(o.coin + tip)} crowns${tip ? ', with a little extra' : ''}. ${p ? p.n + ' is delighted' : 'Done'}`, i: 'coin', act: j.act, tool: j.tool, days: 1 };
}
/** Once a day: orders that were not ready in time. */
export function ordersDay() { for (const o of [...orders()]) if (S.day > o.till) { S.D.orders = orders().filter(x => x !== o); const p = live(o.by), K = keeperOf(o.b, o.p); if (p) { trust(p, -10); like(p, -5); recall(p, 'broke'); } if (K) trust(K, -5); S.ev.push({ id: 'orderlate', a: { w: o.what, p: o.by } }); } void SE; void can; }
