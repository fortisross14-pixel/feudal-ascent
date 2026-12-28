/** What friends will do for you, and what people who trust you will do with their money. Friendship opens company and help; trust opens purses. */
import { BN, JOBS, RANKS, SI, SK, SKILLS, rankOf, type Bld, type Skill } from './defs.ts';
import { chance, clamp, hash, pick, ri } from './rng.ts';
import { recall } from './memory.ts';
import { D, S, age, bldsOf, bump, can, charm, earn, fmt, kin, keeperOf, learn, like, live, maySpouse, me, mine, nearBy, pay, skill, spend, topOff, trust, type Act, type Person, type R } from './game.ts';
import { asks } from './jobs.ts';
/** How close you are, and where the next step lies. */
export const TIER: [number, string][] = [[-100, 'Stranger'], [15, 'Acquaintance'], [25, 'Friend'], [45, 'Good friend'], [55, 'Close friend'], [70, 'As good as family']];
/** Days until you can ask the same thing of the same person again. */
const wait = (k: string, p: Person, n: number) => { const l = D().asked?.[k + p.id]; return l === undefined ? 0 : Math.max(0, l + n - S.day); }, asked = (k: string, p: Person) => { (D().asked ??= {})[k + p.id] = S.day; }, days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
/** The house somebody is head of here. */
export const headOf = (p: Person): Bld | undefined => (p.at === me().at ? bldsOf(p.at).find(b => keeperOf(b)?.id === p.id) : undefined);
const SELLS: Bld[] = ['market', 'tailor', 'smithy', 'outfitter', 'furnisher', 'stables', 'farm', 'mill', 'chapel', 'library', 'infirmary', 'guild', 'tavern', 'workshop', 'docks', 'cathedral'];
/** What a raise has brought you at one house: a tenth more for every one you were given. */
export const raiseOf = (b: Bld, at = me().at) => D().raise?.[`${at}:${b}`] ?? 0;
export const raiseK = (b: Bld, at = me().at) => 1 + raiseOf(b, at) * 0.1;
/** The share of the price a friendly shopkeeper leaves off. */
export const cutOf = (p?: Person) => { const c = p && D().cut?.[p.id]; return c && c[0] > S.day ? c[1] : 0; };
export const mateK = () => (D().did.mate ? 1.25 : 1);
/** Somebody rides with you on your next road. */
export const palOf = () => { const q = D().pal; return q && q.d >= S.day ? live(q.p) : undefined; };
export const sworn = () => live(D().sworn ?? -1);
export const oweTo = (p: Person) => D().owe?.find(o => o.p === p.id);
/** How much somebody would lend you: more with trust, and more if they have it. */
export const lendMax = (p: Person) => Math.round((12 + Math.max(0, (p.tru ?? 0) - 25) * 0.9) * (p.st === 2 ? 6 : p.st ? 2.4 : 1) * (sworn() === p ? 1.5 : 1) / 5) * 5;
const worked = (b: Bld) => JOBS.reduce((a, j) => a + (j.b === b ? D().jobs?.[j.id] ?? 0 : 0), 0);
const best = (p: Person): Skill => SKILLS.reduce((a, s) => (p.sk[SI[s]] - me().sk[SI[s]] > p.sk[SI[a]] - me().sk[SI[a]] ? s : a), SKILLS[0]);
/** Whose good word would open a door for you here: the head of a house whose work is still shut. */
const doorTo = (p: Person): Person | undefined => { for (const j of JOBS) { if (j.lv < 2 || !bldsOf(me().at).includes(j.b)) continue; const K = keeperOf(j.b); if (!K || K === p || K.rel > 40) continue; if (asks(j).some(a => !a.ok && /good terms|trust/.test(a.t))) return K; } return undefined; };
/** Somebody worth knowing whom they know and you do not. */
const known = (p: Person) => nearBy().filter(q => q !== p && age(q) >= 18 && q.rel < 12 && !kin(q)).sort((a, b) => +maySpouse(me(), b) - +maySpouse(me(), a) || Math.abs(age(a) - age(me())) - Math.abs(age(b) - age(me())) || hash(a.id, S.day) - hash(b.id, S.day))[0];
const sour = (p: Person) => nearBy().filter(q => q !== p && q.rel < -8 && !topOff(q) && age(q) > 15).sort((a, b) => a.rel - b.rel)[0];
/** Everything you may ask of somebody. `far` says how many points of friendship or trust are still missing. */
export function favours(p: Person): Act[] {
  const m = me(), d = D(), o: Act[] = [], a = age(p), rel = p.rel, tru = p.tru ?? 0, b = headOf(p), child = mine(p) && a < 18; if (a < 16 || age(m) < 14 || p.id === m.sp || child || p.d !== undefined) return o;
  const add = (id: string, n: string, sub: string, ic: string, need: [f: number, t: number], run: () => R, x: Partial<Act> = {}) => { const df = Math.max(0, need[0] - rel), dt = Math.max(0, need[1] - tru), far = Math.ceil(Math.max(df, dt)); o.push({ id, n, sub, ic, run, grp: 'Ask', ...x, far: far || undefined, no: far ? (df >= dt ? `Friendship ${need[0]} first. You have ${Math.round(rel)}` : `Trust ${need[1]} first. You have ${Math.round(tru)}`) : x.no }); }, again = (k: string, n: number) => { const w = wait(k, p, n); return w ? `You asked not long ago. Again in ${days(w)}` : undefined; };
  const debt = oweTo(p); if (debt) o.push({ id: 'payback', n: 'Pay back what you owe', sub: `${fmt(debt.c)} crowns, due in ${days(Math.max(0, debt.d - S.day))}`, ic: 'coin', cost: debt.c, hot: 1, grp: 'Ask', no: can(debt.c) ? undefined : `Needs ${debt.c} crowns`, run: () => settle(p) });
  add('drink', 'Go for a drink together', 'An evening, and a real talk', 'i_beer', [12, -100], () => { pay(4); spend(2, 0, 26); d.need[1] = clamp(d.need[1] + 14); S.ev.unshift({ id: 'chat', a: { p: p.id, k: 'drink', n: 0, s: ri(0, 5) } }); return { t: `You find a quiet table`, i: 'i_beer', act: 'sit' }; }, { cost: 4, h: 2, once: 'One evening at a time', no: !bldsOf(m.at).includes('tavern') ? 'No tavern here' : d.hr < 15 ? 'After three, when the day is done' : can(4) ? undefined : 'Needs 4 crowns' });
  if (b && worked(b) > 0) { const lv = raiseOf(b), nx = lv + 1, need = [18, 40, 62][lv]; if (lv < 3) add('raise', `Ask for a raise at the ${BN[b].toLowerCase()}`, lv ? `You get ${lv * 10}% more already. This would make it ${nx * 10}%` : 'Ten percent more on every shift here', 'coin', [0, need], () => { asked('raise', p); spend(0.5, 0, 4); const w = chance(clamp(0.5 + (tru - need) / 60 + skill(m, 'diplomacy') / 220 + charm(m) / 260, 0.35, 0.95)); learn(m, 'diplomacy', 24, 1.2); if (!w) { trust(p, -3); return { t: `"Ask me again when the roof is paid for," says ${p.n}`, bad: 1, i: 'coin' }; } (d.raise ??= {})[`${m.at}:${b}`] = nx; bump('raises'); like(p, 1); return { t: `Agreed. Your work here now pays ${nx * 10}% more`, i: 'coin' }; }, { no: again('raise', 7) ?? (worked(b) < nx * 5 ? `Work ${nx * 5 - worked(b)} more ${nx * 5 - worked(b) === 1 ? 'shift' : 'shifts'} here first` : undefined) }); }
  if (b && SELLS.includes(b) && !cutOf(p)) { const c = tru >= 55 ? 0.25 : 0.15; add('cut', 'Ask for a better price', `${Math.round(c * 100)}% off everything at the ${BN[b].toLowerCase()}, for a week`, 'bag', [0, 15], () => { asked('cut', p); (d.cut ??= {})[p.id] = [S.day + 7, c]; trust(p, -2); return { t: `"For you, and for a week. Do not tell the others"`, i: 'bag' }; }, { no: again('cut', 14) }); }
  if (!debt) { const n = lendMax(p); add('borrow', 'Borrow money', `${n} crowns, back within two weeks, no interest`, 'debt', [0, 30], () => { asked('borrow', p); (d.owe ??= []).push({ p: p.id, c: n, d: S.day + 14 }); d.coin += n; return { t: `${p.n} counts out ${n} crowns. Twice`, i: 'debt' }; }, { no: again('borrow', 14) ?? ((d.owe?.length ?? 0) > 1 ? 'You owe two people already' : undefined) }); }
  { const s = best(p), gap = p.sk[SI[s]] - m.sk[SI[s]]; if (gap > 4) add('teach', `Ask them to teach you ${SK[s].n.toLowerCase()}`, `${RANKS[rankOf(p.sk[SI[s]])]}, and free of charge`, s, [25, -100], () => { spend(3, 6, 14); learn(m, s, p.sk[SI[s]], 3.4); like(p, 1); bump('taught'); return { t: `${p.n} shows you twice, then lets you try`, i: s, act: 'talk' }; }, { h: 3, once: 'They have work of their own. Tomorrow' }); }
  { const q = known(p); if (q) add('meet', 'Ask who you should meet', maySpouse(m, q) ? 'They know somebody your age, and unmarried' : 'A good word before the first word', 'family', [25, -100], () => { asked('meet', p); spend(1, 0, 14); like(q, 16); trust(q, 6); if (maySpouse(m, q)) q.love = clamp(q.love + 5); return { t: `${p.n} brings you to ${q.n}, ${age(q)}, and says kind things`, i: 'family', go: 'person:' + q.id }; }, { h: 1, no: again('meet', 4) }); }
  add('mate', 'Ask for a hand with work', 'Your next shifts today pay a quarter more', 'c_hammer', [35, -100], () => { d.did.mate = 1; like(p, -1); return { t: `${p.n} rolls up both sleeves`, i: 'c_hammer' }; }, { once: 'Once a day is plenty', no: d.did.mate ? 'You have help already today' : d.hr > 17 ? 'Too late to start today' : undefined });
  { const K = doorTo(p); if (K) add('vouch', `Ask them to speak for you to ${K.n}`, `Opens better work at the ${BN[headOf(K)!]?.toLowerCase() ?? 'hall'} sooner`, 'scroll', [20, 35], () => { asked('vouch', p); like(K, 14); trust(K, 12); trust(p, -3); return { t: `${K.n} has heard good things about you`, i: 'scroll' }; }, { no: again('vouch', 7) }); }
  { const q = sour(p); if (q) add('peace', `Ask them to calm ${q.n} down`, 'Somebody has to talk first', 'handshake', [40, -100], () => { asked('peace', p); like(q, 22); return { t: `${q.n} nods at you across the street. Barely`, i: 'handshake' }; }, { no: again('peace', 7) }); }
  add('alms', 'Ask for a little money', 'A gift, not a loan. It costs some friendship', 'i_purse', [45, -100], () => { asked('alms', p); const n = ri(6, 14) * (p.st === 2 ? 6 : p.st ? 2 : 1); like(p, -9); earn(n); return { t: `+${n} crowns, and a long look`, i: 'coin' }; }, { no: again('alms', 14) });
  if (a < 62) add('ride', 'Ask them to travel with you', 'Far safer on your next road', 'travel', [55, 10], () => { d.pal = { p: p.id, d: S.day + 3 }; return { t: `${p.n} will ride with you, any time in three days`, i: 'travel' }; }, { no: palOf() ? `${palOf()!.n} is coming already` : undefined });
  if (!mine(p) && d.sworn !== p.id) add('swear', 'Swear friendship for life', sworn() ? `Takes the place of ${sworn()!.n}` : 'They lend more, and stand by you in trouble', 'handshake', [70, 45], () => { const old = sworn(); if (old) { like(old, -30); recall(old, 'broke'); } d.sworn = p.id; recall(p, 'sworn'); like(p, 12); trust(p, 12); bump('sworn'); return { t: `You cut one coin in two. ${p.n} keeps the other half`, i: 'handshake' }; });
  return o;
}
/** Money back, on time. */
export function settle(p: Person): R { const o = oweTo(p); if (!o) return {}; const late = S.day > o.d; pay(o.c); D().owe = D().owe!.filter(x => x !== o); trust(p, late ? 4 : 12); like(p, late ? 1 : 5); if (!late) recall(p, 'paid'); return { t: late ? `${p.n} takes it without a word` : `${p.n} did not even count it`, i: 'coin' }; }
/** Debts to friends fall due in the night. */
export function duesDay() { const d = D(); for (const o of [...(d.owe ?? [])]) { const p = live(o.p); if (!p) d.owe = d.owe!.filter(x => x !== o); else if (S.day >= o.d && (S.day - o.d) % 4 === 0) S.ev.push({ id: 'due', a: { p: p.id } }); } if (d.pal && d.pal.d < S.day) d.pal = undefined; const w = sworn(); if (w && w.at === me().at && S.day % 9 === 4) S.ev.push({ id: 'oath', a: { p: w.id, k: ri(0, 2) } }); }
// ── a real talk
/** What each sort of person likes to hear. Vain, Clever, Greedy, Timid, Warm, Proud. */
export interface Topic { q: string; o: [t: string, who: number[]][] }
export const TOPICS: Record<'drink' | 'date', Topic[]> = {
  drink: [
    { q: 'If you found a fat purse in the road, what would you do?', o: [['Give it back', [3, 4]], ['Count it first, then decide', [1, 2]], ['Hold it up in the square and ask whose it is', [0, 5]]] },
    { q: 'What do people say about me? The truth, now.', o: [['That the room is dull without you', [0, 4]], ['That you think before you speak', [1, 3]], ['That it is wise to step aside for you', [2, 5]]] },
    { q: 'One whole free day. What do you do with it?', o: [['Lie in the grass until supper', [3, 4]], ['Win an argument', [1, 5]], ['Buy something foolish, and wear it', [0, 2]]] },
    { q: 'My brother wants to borrow my cart again.', o: [['Lend it. He is your brother', [3, 4]], ['Ask him for a fee', [1, 2]], ['Make him ask twice, in front of people', [0, 5]]] },
    { q: 'Do you ever wish you were somebody else?', o: [['Somebody richer', [0, 2]], ['No. Never', [1, 5]], ['Every morning, until breakfast', [3, 4]]] },
    { q: 'They say the miller cheats at dice.', o: [['Everybody does. Tell me more', [0, 1]], ['Then somebody should tell him so', [4, 5]], ['How much did he win?', [2, 3]]] },
  ],
  date: [
    { q: 'What did you see in me, that first day?', o: [['Your face. I am a simple soul', [0, 2]], ['The way you listened', [3, 4]], ['Somebody who would not put up with me', [1, 5]]] },
    { q: 'Do you dance?', o: [['Badly. With you, worse', [1, 4]], ['Better than anybody here', [0, 5]], ['Only when nobody is looking', [2, 3]]] },
    { q: 'If we could go anywhere, where would we go?', o: [['Wherever there is a crowd', [0, 5]], ['Nowhere. I like it here, with you', [3, 4]], ['The coast. Things are cheaper by the sea', [1, 2]]] },
    { q: 'What should our house smell of?', o: [['Fresh bread', [3, 4]], ['Money, one day', [2, 5]], ['Old books and good soap', [0, 1]]] },
    { q: 'You are staring.', o: [['I am. I will not stop', [0, 5]], ['Sorry. I forgot what I was saying', [3, 4]], ['I was wondering what you are thinking', [1, 2]]] },
    { q: 'What frightens you?', o: [['That you will find somebody cleverer', [1, 0]], ['Owing people things', [2, 5]], ['Geese. And losing you', [3, 4]]] },
  ],
};
export const ANSWERY = ['laughs until the candle shakes', 'looks at you differently', 'says that is exactly it', 'touches your sleeve, briefly'], ANSWERN = ['nods, politely', 'changes the subject', 'looks into the cup'];
/** What an answer does. Two in a row make an evening somebody remembers. */
export function reply(p: Person, kind: 'drink' | 'date', i: number, k: number, n: number, good: number): R {
  const hit = TOPICS[kind][i].o[k][1].includes(p.tmp), g = good + +hit; if (hit) { like(p, kind === 'date' ? 4 : 7); trust(p, 3); if (kind === 'date') p.love = clamp(p.love + 7 + charm(me()) / 14); } else { like(p, 1); if (kind === 'date') p.love = clamp(p.love - 1); } learn(me(), 'diplomacy', 26, 0.9);
  if (n < 2) S.ev.unshift({ id: 'chat', a: { p: p.id, k: kind, n: n + 1, s: (i + 1 + ri(0, 1)) % 6, g } }); else if (g >= 2) { like(p, 5); recall(p, kind === 'date' ? 'loved' : 'drank'); if (kind === 'drink' && !D().sides['s' + p.id] && g === 3) D().sides['s' + p.id] = 1; }
  return { t: n >= 2 && g === 3 ? (kind === 'date' ? `${p.n} does not want to go home` : `${p.n} tells you something nobody else knows`) : `${p.n} ${pick(hit ? ANSWERY : ANSWERN)}`, i: hit ? (kind === 'date' ? 'heart' : 'talk') : 'talk', bad: hit ? undefined : 1 };
}
