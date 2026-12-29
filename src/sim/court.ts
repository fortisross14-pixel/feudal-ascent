/** What an office asks of whoever holds it: two or three matters a season, each with a choice, and a town that remembers. */
import { deed } from './rise.ts';
import { OFF, type Skill } from './defs.ts';
import { apart, chance, clamp, hash } from './rng.ts';
import { S, SE, base, bump, earn, fame, learn, live, me, offName, pay, people, say, spend, sway, skill, trust, like, vacate, can, kin, age, type Office, type Person, type R } from './game.ts';
/** What a choice does: prosperity, safety, loyalty, coin (grows with the office), legitimacy, influence, fame. */
export interface Fx { w?: number; s?: number; l?: number; c?: number; g?: number; i?: number; f?: number }
interface Way { n: string; fx: Fx; /** A skill that may fail, and what then. */ sk?: Skill; lv?: number; bad?: Fx; end?: string }
interface Matter { id: string; of: string[]; t: string; d: string; i: string; ways: Way[] }
const GU = ['guildmaster'], MA = ['mayor'], CH = ['abbot', 'bishop'], CA = ['captain', 'marshal'], LO = ['baron', 'count'], HI = ['duke', 'king', 'chancellor'];
export const MATTERS: Matter[] = [
  { id: 'g1', of: GU, t: 'Tired apprentices', d: 'Two masters say a boy should work until dark. The boy fell asleep standing, and into the glue.', i: 'hammer', ways: [{ n: 'Shorter days for apprentices', fx: { l: 8, w: -1, f: 1 } }, { n: 'Leave it to the masters', fx: { w: 2, l: -5 } }, { n: 'Write a fair rule', sk: 'admin', lv: 35, fx: { l: 7, w: 2, i: 3 }, bad: { l: -3 } }] },
  { id: 'g2', of: GU, t: 'Two workshops', d: 'A large order has come in. Both workshops swear they were promised it, by you, on the same evening.', i: 'scroll', ways: [{ n: 'Split it down the middle', fx: { l: 5, c: 1 } }, { n: 'Give it to the better one', fx: { w: 3, f: 2, l: -4 } }, { n: 'Give it to the poorer one', fx: { l: 7, w: -1 } }] },
  { id: 'g3', of: GU, t: 'Short measures', d: 'Someone has been selling yards that are not quite a yard. His stall is popular. His cousin is on your council.', i: 'cloth', ways: [{ n: 'Break the false stick in public', fx: { f: 3, w: 2, l: 3, i: -3 } }, { n: 'A quiet fine', fx: { c: 3, l: -3 } }, { n: 'Catch him at it yourself', sk: 'intrigue', lv: 35, fx: { f: 4, w: 3, i: 4 }, bad: { l: -5, f: -2 } }] },
  { id: 'g4', of: GU, t: 'The widow\'s forge', d: 'Her husband was a member. She has run the forge alone for a year, and better. She asks for his seat.', i: 'handshake', ways: [{ n: 'The seat is hers', fx: { l: 8, w: 2, i: -4 } }, { n: 'A seat, but no vote', fx: { l: 1, i: 2 } }, { n: 'The rules are the rules', fx: { i: 5, l: -8 } }] },
  { id: 'm1', of: [...MA, ...LO], t: 'The market', d: 'There is money for one thing this year. Everybody agrees on that, and on nothing else.', i: 'market', ways: [{ n: 'A roof over the stalls', fx: { w: 5, c: -4 } }, { n: 'Lamps in the lanes', fx: { s: 8, c: -4 } }, { n: 'A longer fair', fx: { l: 6, w: 2, c: -3, f: 1 } }] },
  { id: 'm2', of: MA, t: 'Tolls at the gate', d: 'The merchants say the toll is robbery. The wall says it needs a mason.', i: 'gate', ways: [{ n: 'Lower the toll', fx: { w: 5, c: -4, s: -3 } }, { n: 'Raise it, and mend the wall', fx: { s: 7, c: 2, w: -3, l: -3 } }, { n: 'Talk them into paying', sk: 'diplomacy', lv: 38, fx: { s: 5, c: 3, l: 2 }, bad: { l: -5 } }] },
  { id: 'm3', of: [...MA, 'baron'], t: 'The goose case', d: 'One goose. Two owners. Nine witnesses. The goose has also come, and is not helping.', i: 'i_feather', ways: [{ n: 'Let the goose choose', fx: { l: 7, f: 2 } }, { n: 'Read every paper', sk: 'admin', lv: 30, fx: { l: 5, g: 0.5, i: 2 }, bad: { l: -2 } }, { n: 'Dinner for the council', fx: { l: -6, i: 5 } }] },
  { id: 'm4', of: [...MA, ...GU], t: 'A crop of rumours', d: 'Somebody is telling the whole square that you sleep on a bed of tax money.', i: 'talk', ways: [{ n: 'Open the books to anyone', fx: { l: 8, i: -3 } }, { n: 'Find out who, and why', sk: 'intrigue', lv: 40, fx: { i: 7, l: 3 }, bad: { l: -6, f: -2 } }, { n: 'Say nothing at all', fx: { l: -3 } }] },
  { id: 'c1', of: CH, t: 'Bread or books', d: 'The almoner wants flour for the poor. The librarian wants a roof that keeps the rain off nine hundred books.', i: 'faith', ways: [{ n: 'Flour', fx: { l: 9, c: -3 } }, { n: 'The roof', fx: { f: 4, i: 3, c: -3 } }, { n: 'A little of both', fx: { l: 3, f: 1, c: -4 } }] },
  { id: 'c2', of: CH, t: 'Beds for the sick', d: 'There is a dry barn. With forty beds in it, it would be a hospice. At present it has forty owls.', i: 'infirmary', ways: [{ n: 'Build the hospice', fx: { l: 7, s: 4, f: 3, c: -6 } }, { n: 'Ask the lords to pay', sk: 'diplomacy', lv: 42, fx: { l: 7, s: 4, i: 3 }, bad: { i: -5 } }, { n: 'Leave the owls be', fx: { l: -4 } }] },
  { id: 'c3', of: CH, t: 'Two families', d: 'They have not spoken for eleven years. Their children would like to marry. On Thursday.', i: 'ring', ways: [{ n: 'Bring both to one table', sk: 'faith', lv: 45, fx: { l: 9, f: 3, i: 3 }, bad: { l: -4 } }, { n: 'Marry them quietly', fx: { l: 4, i: -4, f: 2 } }, { n: 'Ask them to wait', fx: { i: 3, l: -4 } }] },
  { id: 'c4', of: CH, t: 'A gifted child', d: 'She can read three alphabets and is eight. Her father needs her for the pigs.', i: 'scholarship', ways: [{ n: 'Pay for the pigs and the girl', fx: { l: 5, f: 4, c: -3 } }, { n: 'Teach her in the evenings', sk: 'scholarship', lv: 38, fx: { l: 6, f: 3 }, bad: { l: 1 } }, { n: 'Pigs matter too', fx: { l: -2, w: 1 } }] },
  { id: 'p1', of: CA, t: 'Where the patrol goes', d: 'Twelve men, three roads, and it is raining on all of them.', i: 'guard', ways: [{ n: 'Guard the merchants', fx: { w: 4, s: 2, c: 2 } }, { n: 'Guard the farms', fx: { l: 6, s: 3 } }, { n: 'Hunt the camp in the woods', sk: 'command', lv: 45, fx: { s: 11, f: 4 }, bad: { s: -4, l: -3 } }] },
  { id: 'p2', of: CA, t: 'Recruits', d: 'Thirty have come. Ten can hold a spear. One brought his own chair.', i: 'army', ways: [{ n: 'Take the ten', fx: { s: 6, c: -2 } }, { n: 'Take them all, and drill', sk: 'command', lv: 50, fx: { s: 12, l: 3, c: -4 }, bad: { s: 1, c: -4, l: -3 } }, { n: 'Send them back to the fields', fx: { w: 3, s: -3 } }] },
  { id: 'p3', of: CA, t: 'A bribed guard', d: 'He let a cart through at night. He has four children, and he told you himself.', i: 'coin', ways: [{ n: 'Dismiss him', fx: { s: 4, l: -3 } }, { n: 'Extra watches, and a second chance', fx: { l: 6, s: -1 } }, { n: 'Use him to catch the carter', sk: 'intrigue', lv: 42, fx: { s: 9, f: 2, c: 3 }, bad: { s: -5 } }] },
  { id: 'p4', of: CA, t: 'Trouble at the tavern', d: 'Soldiers on one side, dockers on the other, and the furniture in the middle.', i: 'fist', ways: [{ n: 'Pay for the chairs', fx: { l: 6, c: -2 } }, { n: 'Lock up both sides', fx: { s: 5, l: -4 } }, { n: 'Stand on a table and shout', sk: 'command', lv: 40, fx: { l: 5, s: 4, f: 2 }, bad: { l: -2, f: -2 } }] },
  { id: 'l1', of: LO, t: 'A thin harvest', d: 'Two sacks where there should be three. The tax was set for three.', i: 'grain', ways: [{ n: 'Take a third less', fx: { l: 10, c: -5 } }, { n: 'Take what is owed', fx: { c: 6, l: -10 } }, { n: 'Buy grain and sell it cheap', fx: { l: 8, w: 3, c: -6, f: 2 } }] },
  { id: 'l2', of: LO, t: 'The taxes', d: 'Your steward has three numbers. He reads them out slowly, watching your face.', i: 'coin', ways: [{ n: 'The small one', fx: { l: 7, w: 3, c: -3 } }, { n: 'The middle one', fx: { c: 2 } }, { n: 'The large one', fx: { c: 8, l: -8, w: -3 } }] },
  { id: 'l3', of: LO, t: 'The moving stone', d: 'The boundary stone was by the oak. Now it is by your mill. Nobody saw anything. It weighs half a ton.', i: 'castle', ways: [{ n: 'Move it back, at night', fx: { l: 4, f: 1, i: -2 } }, { n: 'Take it to court', sk: 'admin', lv: 45, fx: { g: 1.5, i: 4, w: 2 }, bad: { c: -4, i: -4 } }, { n: 'Let him have the field', fx: { i: 6, w: -3, l: -4 } }] },
  { id: 'l4', of: LO, t: 'Land lying idle', d: 'The marsh could be drained. Your grandfather\'s generation said so, and so did theirs.', i: 'field', ways: [{ n: 'Drain it', fx: { w: 8, c: -7 } }, { n: 'Give it to whoever will', fx: { l: 7, w: 3 } }, { n: 'Hunt ducks on it', fx: { f: 2, i: 3, l: -3 } }] },
  { id: 'l5', of: [...LO, ...HI], t: 'Petition day', d: 'The line goes out of the door, round the well, and back to the door.', i: 'scroll', ways: [{ n: 'Hear every one of them', fx: { l: 10, i: -3 } }, { n: 'Hear the first ten', fx: { l: 3 } }, { n: 'Judge fast and fair', sk: 'admin', lv: 52, fx: { l: 9, g: 1, f: 2 }, bad: { l: -5 } }] },
  { id: 'h1', of: HI, t: 'Two houses, one seat', d: 'Both have served you well. Both have said what will happen if it is the other one.', i: 'influence', ways: [{ n: 'The loyal house', fx: { l: 6, i: -6 } }, { n: 'The powerful house', fx: { i: 10, l: -6 } }, { n: 'Make them share it', sk: 'diplomacy', lv: 58, fx: { i: 7, l: 6, g: 1 }, bad: { i: -8, l: -4 } }] },
  { id: 'h2', of: HI, t: 'A treaty of salt', d: 'The envoy offers cheap salt for a harbour. He has brought some of the salt, and a very good map of the harbour.', i: 'salt', ways: [{ n: 'Sign it', fx: { w: 6, c: 5, s: -6 } }, { n: 'Keep the harbour', fx: { s: 4, l: 4 } }, { n: 'Read the small letters', sk: 'commerce', lv: 52, fx: { w: 6, c: 7, i: 3 }, bad: { c: -4 } }] },
  { id: 'h3', of: HI, t: 'Old soldiers', d: 'They fought for your house before you were born. They would like to sit down now, somewhere warm.', i: 'shield', ways: [{ n: 'Land for each of them', fx: { l: 9, g: 1, c: -7 } }, { n: 'A pension', fx: { l: 5, c: -4 } }, { n: 'A speech', sk: 'diplomacy', lv: 55, fx: { l: 5, f: 3 }, bad: { l: -9, f: -3 } }] },
  { id: 'h4', of: HI, t: 'The whispering duke', d: 'A great lord has been having dinners. You have not been to any of them. That is what the dinners are about.', i: 'spy', ways: [{ n: 'Invite yourself', fx: { i: 5, f: 3, l: -1 } }, { n: 'Have somebody listen', sk: 'intrigue', lv: 55, fx: { i: 9, g: 1, s: 3 }, bad: { i: -6, l: -4 } }, { n: 'Send him far away, with honour', fx: { s: 5, i: -5 } }] },
  { id: 'h5', of: HI, t: 'Bridge or banner', d: 'Your builders can finish one before winter: the bridge at the ford, or the new tower with your arms on it.', i: 'tower', ways: [{ n: 'The bridge', fx: { w: 7, l: 5, c: -6 } }, { n: 'The tower', fx: { f: 6, g: 1.5, s: 3, l: -4, c: -6 } }] },
];
const M = Object.fromEntries(MATTERS.map(m => [m.id, m]));
export const matter = (id: string) => M[id];
/** Safety and loyalty where you rule, 0 to 100. Fifty is ordinary. */
export const mood_ = (p: number): [number, number] => ((S.D.gov ??= {})[p] ??= [50, 50]);
export const moodOf = (p: number): [number, number] => S.D.gov?.[p] ?? [50, 50];
/** Loyal people pay on time. */
export const govK = (o: Office) => (o.who === S.me ? 0.8 + moodOf(o.p)[1] / 250 : 1);
export interface Duty { k: string; o: Office; m: Matter }
const seats = () => me().off.map(i => S.O[i]).sort((a, b) => OFF[b.kind].w - OFF[a.kind].w).slice(0, 2);
/** The matters on the table this season. The same ones however often you look. */
export function duties(): Duty[] {
  const s = SE(), out: Duty[] = []; for (const o of seats()) { if (o.since >= s && S.day % 7 < 1) continue; const L = MATTERS.filter(m => m.of.includes(o.kind)), n = Math.min(L.length, OFF[o.kind].w > 50 ? 3 : 2), a = Math.floor(hash(o.id, 77) * L.length); for (let i = 0; i < n; i++) { const m = L[(a + s * n + i) % L.length]; if (!out.some(d => d.m === m)) out.push({ k: `${o.id}:${m.id}:${s}`, o, m }); } }
  return out.filter(d => !S.D.ruled?.includes(d.k));
}
/** Somebody of yours who sits in for you when you are busy. */
export const deputy = (): Person | undefined => { const p = live(S.D.depu ?? -1); return p && p.id !== S.me ? p : undefined; };
export const deputies = () => people().filter(p => p.id !== S.me && age(p) > 20 && (kin(p) || (p.tru ?? 0) > 45) && base(p, 'admin') > 14).sort((a, b) => base(b, 'admin') - base(a, 'admin')).slice(0, 8);
const scale = (o: Office) => clamp(OFF[o.kind].inc / 45, 1, 14);
export const coinOf = (o: Office, fx: Fx) => Math.round((fx.c ?? 0) * scale(o) * 2.4);
export const oddsOf = (w: Way) => (w.sk ? clamp(0.52 + (skill(me(), w.sk) - w.lv!) / 60, 0.08, 0.94) : 1);
export const oddsW = (v: number) => (v > 0.8 ? 'Very likely' : v > 0.6 ? 'Likely' : v > 0.4 ? 'Even chances' : v > 0.2 ? 'Unlikely' : 'A long shot');
/** Put a choice into words: what goes up, what goes down. */
export const fxOf = (o: Office, fx: Fx): { i: string; n: string; up: boolean }[] => { const c = coinOf(o, fx), q: [string, string, number | undefined][] = [['market', 'Prosperity', fx.w], ['shield', 'Safety', fx.s], ['heart', 'Loyalty', fx.l], ['legitimacy', 'Legitimacy', fx.g], ['influence', 'Influence', fx.i], ['prestige', 'Fame', fx.f]]; return [...(c ? [{ i: 'coin', n: String(Math.abs(c)), up: c > 0 }] : []), ...q.filter(x => x[2]).map(([i, n, v]) => ({ i, n, up: v! > 0 }))]; };
function apply(o: Office, fx: Fx) { const g = mood_(o.p), pl = S.L[o.p], c = coinOf(o, fx); if (fx.w) pl.w = clamp(pl.w + fx.w); g[0] = clamp(g[0] + (fx.s ?? 0)); g[1] = clamp(g[1] + (fx.l ?? 0)); if (c > 0) earn(c); else if (c) pay(-c); if (fx.g) deed(fx.g); if (fx.i) sway(fx.i); if (fx.f) fame(fx.f); if (fx.l) for (const p of people()) if (p.at === o.p && p.id !== S.me && p.off.length === 0 && Math.abs(fx.l) > 5) p.rel = clamp(p.rel + Math.sign(fx.l), -100, 100); }
export const ruleNo = (d: Duty, w: Way) => { const c = coinOf(d.o, w.fx); return c < 0 && !can(-c) ? `Needs ${-c} crowns` : S.D.hr > 24.5 ? 'Too late tonight' : ''; };
export function rule(d: Duty, i: number): R {
  const w = d.m.ways[i]; if (!w || ruleNo(d, w) || S.D.ruled?.includes(d.k)) return { t: 'Not now', bad: 1 }; (S.D.ruled ??= []).push(d.k); S.D.ruled = S.D.ruled.slice(-24); const ok = apart(d.o.id * 977 + SE() * 31 + i, () => chance(oddsOf(w)));
  apply(d.o, ok ? w.fx : w.bad ?? {}); learn(me(), w.sk ?? OFF[d.o.kind].s, (w.lv ?? 35) + 6, 3); if (OFF[d.o.kind].s !== 'admin') learn(me(), 'admin', 40, 1.5); bump('ruled'); spend(1, 2, 6);
  return { t: ok ? `It is settled: ${w.n[0].toLowerCase() + w.n.slice(1)}` : 'It does not go the way you hoped', i: d.m.i, bad: ok ? undefined : 1 };
}
export const depute = (p: Person): R => { S.D.depu = p.id; like(p, 4); trust(p, 6); return { t: `${p.n} will sit in for you`, i: 'handshake' }; };
/** The end of a season: what was left on the table, and what the town makes of you. */
export function courtSeason() {
  const dp = deputy();
  for (const o of seats()) { const g = mood_(o.p), pl = S.L[o.p], u = S.D.undone?.[o.id] ?? 0; if (u && !dp) g[1] = clamp(g[1] - Math.min(9, 3.5 * u)); else if (u && dp) g[1] = clamp(g[1] + (base(dp, 'admin') - 30) / 25); g[0] += (50 - g[0]) * 0.08; g[1] += (50 - g[1]) * 0.08; pl.w = clamp(pl.w + (g[0] - 50) / 45, 8, 100); if (g[1] > 72) deed(0.25); if (g[1] < 24 && SE() - (S.D.angry ?? -99) >= 8 && chance(0.5) && !S.ev.some(e => e.id === 'unrest')) { S.D.angry = SE(); S.ev.push({ id: 'unrest', a: { o: o.id } }); } }
}
/** Counted on the last evening, before the calendar turns. */
export const tally = () => { S.D.undone = {}; for (const d of duties()) S.D.undone[d.o.id] = (S.D.undone[d.o.id] ?? 0) + 1; };
export function unseated(o: Office) { vacate(o); fame(-8); S.D.leg = clamp(S.D.leg - 2, 0, 30); say(`The people of ${S.L[o.p].n} will not have you as ${offName(o, me().f)} any longer.`, 'warning', { me: 1, big: 1 }); }
export const wordOf = (v: number) => (v > 78 ? 'Splendid' : v > 60 ? 'Good' : v > 40 ? 'Ordinary' : v > 24 ? 'Poor' : 'Dangerous');
