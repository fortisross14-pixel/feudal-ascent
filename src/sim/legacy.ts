/** What is left when a life is over: names people remember, things that are handed down, and who gets them. */
import { OFF, SI, SK, SKILLS, type Skill } from './defs.ts';
import { clamp, ri } from './rng.ts';
import { S, SE, age, allYards, base, bestSkill, fame, face, given, heir, houseRank, me, mine, offName, pay, people, person, say, succeed, topOff, worth, type Person, type R } from './game.ts';
export interface Legacy { id: string; n: string; as: string; d: string; i: string; end: string; steps: { t: string; f: () => number }[] }
const F = (a: number, b: number) => clamp(a / b, 0, 1), sk = (s: Skill, v: number) => ({ t: `${SK[s].n} ${v}`, f: () => F(base(me(), s), v) }), st = (k: string) => S.D.stat[k] ?? 0, friends = (v: number) => people().filter(p => p.id !== S.me && p.rel >= v).length;
export const LEGS: Legacy[] = [
  { id: 'artisan', n: 'Master artisan', as: 'the Maker', d: 'Things you made will outlive you', i: 'c_hammer', end: 'There is a mark, scratched small, under half the good chairs in the kingdom. It is yours.', steps: [sk('crafting', 76), { t: 'A yard of your own, made splendid', f: () => F(Math.max(0, ...allYards().map(y => (y.l.r ? 0 : y.a.lv))), 3) }, { t: 'Make 40 batches of goods', f: () => F(st('made'), 40) }, { t: 'Deliver 5 contracts', f: () => F(st('deals'), 5) }] },
  { id: 'healer', n: 'Beloved healer', as: 'the Kind', d: 'Half the town is alive because of you', i: 'medicine', end: 'Children you have never met are named after you. Some of them are quite loud.', steps: [sk('medicine', 70), { t: 'Cure 12 hard cases', f: () => F(st('cured'), 12) }, { t: '10 people who call you a friend', f: () => F(friends(30), 10) }] },
  { id: 'merchant', n: 'Great merchant', as: 'the Rich', d: 'Your name is as good as coin', i: 'commerce', end: 'They say your word is worth more than most men\'s gold. They have weighed both.', steps: [sk('commerce', 70), { t: 'Be worth 8,000 crowns', f: () => F(worth(), 8000) }, { t: 'Four yards or businesses at work', f: () => F(allYards().filter(y => y.a.w >= 0).length + S.D.biz.length, 4) }, { t: 'Deliver 8 contracts', f: () => F(st('deals'), 8) }] },
  { id: 'knight', n: 'Legendary knight', as: 'the Bold', d: 'They sing about it, and get it mostly right', i: 'knight', end: 'A bard sings of you two valleys away. In the song you are taller.', steps: [sk('sword', 70), { t: 'Be knighted', f: () => (me().sir ? 1 : 0) }, { t: 'Win 4 battles', f: () => F(st('won'), 4) }, { t: 'Ride in 4 tournaments', f: () => F(st('tourneys'), 4) }] },
  { id: 'patron', n: 'Patron of the town', as: 'the Good', d: 'One place is better because you lived there', i: 'heart', end: 'They have put your name on the well. Everybody drinks from it, and everybody reads it.', steps: [{ t: 'Reputation 70 in one place', f: () => F(Math.max(...S.D.rep), 70) }, { t: 'Do 15 favours', f: () => F(st('errand'), 15) }, { t: 'Own two lots in one place', f: () => F(Math.max(0, ...(S.D.lots ?? []).filter(l => !l.r).map(l => S.D.lots!.filter(x => x.p === l.p && !x.r).length)), 2) }, { t: '12 people who trust you', f: () => F(people().filter(p => (p.tru ?? 0) >= 30).length, 12) }] },
  { id: 'crown', n: 'House of the crown', as: 'the Great', d: 'A throne, and somebody to leave it to', i: 'crown', end: 'Your face is on the coins. It is not a good likeness, but there are a great many of them.', steps: [{ t: 'Hold a throne', f: () => (me().off.some(i => S.O[i].kind === 'king') ? 1 : F(Math.max(0, ...me().off.map(i => OFF[S.O[i].kind].w)), 100) * 0.9) }, { t: 'Settle 10 matters of office', f: () => F(st('ruled'), 10) }, { t: 'An heir of eighteen or more', f: () => { const h = heir(); return h && mine(h) ? F(age(h), 18) : 0; } }] },
];
export const legOf = (id: string) => LEGS.find(l => l.id === id)!;
export const legP = (l: Legacy) => l.steps.reduce((a, s) => a + s.f(), 0) / l.steps.length;
export const legs = () => S.D.legs ?? [];
/** One name to a life, though a family may collect them all. */
export function legacyDay() { if (S.D.tut !== undefined || age(me()) < 24) return; for (const l of LEGS) if (!legs().some(x => x.id === l.id || x.p === S.me) && l.steps.every(s => s.f() >= 1)) { (S.D.legs ??= []).push({ id: l.id, p: S.me, s: SE(), g: S.D.gen }); fame(30); say(`${me().n} will be remembered as ${me().n} ${l.as}.`, l.i, { me: 1, big: 1 }); addLoom(me(), LEGSK[l.id]); S.ev.push({ id: 'legacy', a: { l: l.id } }); } }
const LEGSK: Record<string, Skill> = { artisan: 'crafting', healer: 'medicine', merchant: 'commerce', knight: 'sword', patron: 'diplomacy', crown: 'admin' };
export const epithet = (p: Person) => { const l = legs().find(x => x.p === p.id); return l ? `${p.n} ${legOf(l.id).as}` : ''; };
// ── heirlooms
/** Things handed down. Each makes everybody who inherits it a little better at what its owner was best at. */
const LOOM: Record<Skill, [string, string]> = { sword: ['sword', 'sword'], riding: ['spurs', 'riding'], command: ['horn', 'i_horn'], crafting: ['hammer', 'i_hammer'], farming: ['sickle', 'i_scythe'], commerce: ['scales', 'c_scales'], diplomacy: ['ring', 'i_ring'], admin: ['ledger', 'i_ledger'], intrigue: ['mask', 'i_mask'], scholarship: ['book', 'i_book'], medicine: ['mortar', 'i_mortar'], faith: ['lantern', 'i_candle'] };
export const LOOMV = 5, MAXL = 6;
export const looms = () => S.D.looms ?? [];
export const loomSk = (s: Skill) => (S.D?.looms?.some(l => l.s === s) ? LOOMV : 0);
export function addLoom(p: Person, s: Skill) { if (looms().some(l => l.s === s) || looms().length >= MAXL) return; (S.D.looms ??= []).push({ n: `${p.n}'s ${LOOM[s][0]}`, i: LOOM[s][1], s, y: SE() }); }
export const loomPicks = (p: Person): { s: Skill; n: string; i: string }[] => SKILLS.map(s => s).filter(s => !looms().some(l => l.s === s)).sort((a, b) => p.sk[SI[b]] - p.sk[SI[a]]).slice(0, 3).map(s => ({ s, n: `${p.n}'s ${LOOM[s][0]}`, i: LOOM[s][1] }));
// ── the will
export const WILL = 25;
export const makeWill = (): R => { pay(WILL); S.D.will = 1; return { t: 'Signed, sealed, and put somewhere dry', i: 'scroll' }; };
/** What goes to whoever comes next. */
export function estate(h = heir()) { const w = !!S.D.will, off = me().off.map(i => S.O[i]); return { coin: S.D.coin, debt: S.D.debt.reduce((a, d) => a + d.a, 0), homes: S.D.homes.length, yards: allYards().length + S.D.biz.length, lots: (S.D.lots ?? []).filter(l => !l.r).length, keep: off.filter(o => OFF[o.kind].her), lose: off.filter(o => !OFF[o.kind].her), pre: Math.round(S.D.pre * (w ? 0.88 : 0.72)), friends: w ? 72 : 55, wait: h ? Math.max(0, 16 - age(h)) : 0 }; }
/** Step aside while you can still enjoy it. */
export const retireNo = () => { const h = heir(); return !h || !mine(h) ? 'Nobody of your name to follow you' : age(h) < 18 ? `${h.n} is only ${age(h)}` : age(me()) < 40 ? 'You are too young to sit down' : ''; };
export const retire = (): R => { if (retireNo()) return { t: retireNo(), bad: 1 }; succeed('', true); return { go: 'heir' }; };
/** Far away, somebody has the same nose. */
export function cousin(): Person { const m = me(), f = ri(0, 1) === 1, p = person({ k: m.k, at: m.at, h: S.D.h, f, n: given(m.k, f), st: m.st, look: face(m.k, f, m, m) }, ri(19, 26)); p.role = 'maker'; const s = bestSkill(m); p.sk = p.sk.map((v, i) => Math.max(v, m.sk[i] * 0.25)); p.sk[SI[s as Skill] ?? 0] += 8; S.D.heir = p.id; S.D.coin = S.D.coin * 0.6; S.D.pre *= 0.6; return p; }
/** A line for the family chronicle, written once a life is handed over. */
export function closeLife(p: Person, how: string) { const b = SKILLS.map((s, i) => [s, p.sk[i]] as [Skill, number]).sort((x, y) => y[1] - x[1])[0], o = topOff(p); (S.D.lives ??= []).push({ p: p.id, n: p.n, b: p.b, d: SE(), how, s: b[0], v: Math.round(b[1]), o: o ? offName(o, p.f) : p.sir ? (p.f ? 'Dame' : 'Knight') : '', k: p.kids.length, w: Math.round(worth()), r: houseRank().i }); if (S.D.lives.length > 24) S.D.lives.splice(1, 1); }
