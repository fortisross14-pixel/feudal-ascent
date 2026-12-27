/** Small jobs people in the street need doing. You find them by walking about and looking for the mark. */
import { GOODS, GP, PLACES, SI, SK, type Skill } from './defs.ts';
import { apart, chance, clamp, pick, ri } from './rng.ts';
import { spend, trust, D, S, SE, age, asFighter, base, can, duelWith, earn, fame, full, heal, here, learn, like, live, me, mine, people, roadLen, say, skill, sway, talkScene, titled, topOff, type Errand, type Person, type R } from './game.ts';
import { fighter, newDuel } from './fights.ts';
const RUFF = -1; void RUFF;
export const EK: Record<Errand['k'], { n: string; i: string; s: Skill }> = { letter: { n: 'Carry a letter', i: 'scroll', s: 'diplomacy' }, bring: { n: 'Fetch some goods', i: 'bag', s: 'commerce' }, lost: { n: 'Find what was lost', i: 'search', s: 'intrigue' }, hens: { n: 'Catch the hens', i: 'farm', s: 'farming' }, talk: { n: 'Talk somebody round', i: 'talk', s: 'diplomacy' }, afar: { n: 'A parcel for far away', i: 'travel', s: 'riding' }, brawl: { n: 'See off a bully', i: 'sword', s: 'sword' } };
export const mineE = () => (D().errs ??= []);
/** Who wants something in a place. Each place keeps its own list for some days, so what the map shows is still there when you arrive. */
export function offers(p = me().at): Errand[] {
  const d = D(), B = (d.board ??= {}), o = B[p], ok = (e: Errand) => live(e.by)?.at === p && !(e.to && ['letter', 'talk'].includes(e.k) && live(e.to)?.at !== p);
  if (o && S.day - o.d < (o.l.length ? 6 : 2)) { if (!o.l.every(ok)) o.l = o.l.filter(ok); return o.l; } return apart(p * 7919 + S.day * 104729 + S.D.h, () => post(p, ok));
}
function post(p: number, ok: (e: Errand) => boolean): Errand[] {
  const d = D(), B = (d.board ??= {}), T = S.L[p].t, L: Errand[] = []; void ok;
  const folk = people().filter(x => x.at === p && x.id !== S.me && !d.caps.some(c => c.id === x.id) && age(x) > 15 && age(x) < 80 && !mine(x) && x.id !== me().sp && !mineE().some(e => e.by === x.id)), hens = !['fortress'].includes(T), id = () => 1 + Math.max(0, ...L.map(e => e.id), ...mineE().map(e => e.id), ...Object.values(B).flatMap(q => q.l.map(e => e.id))), used = new Set<Errand['k']>(mineE().map(e => e.k)), w = 0.8 + S.L[p].w / 250, n = d.tut !== undefined && p === me().at ? 3 : [0, 1, 1, 2, 2, 3][ri(0, 5)];
  for (const x of [...folk].sort((a, b) => b.rel - a.rel + (hashy(b) - hashy(a)) * 40).slice(0, n)) { const others = folk.filter(q => q !== x), near = S.L.filter(l => l.id !== p && roadLen(p, l.id) < 32), ks = (['letter', 'bring', 'lost', 'hens', 'talk', 'afar', 'brawl'] as Errand['k'][]).filter(k => !used.has(k) && !(k === 'hens' && !hens) && !(['letter', 'talk'].includes(k) && !others.length) && !(k === 'afar' && !near.length) && !(k === 'bring' && !['city', 'town', 'village', 'port'].includes(T))); if (!ks.length) break;
    const k = !d.stat.errand && !L.length ? (['lost', 'letter', 'hens'] as Errand['k'][]).find(q => ks.includes(q)) ?? ks[0] : pick(ks), e: Errand = { id: id(), k, by: x.id, p, coin: 0, till: SE() + 2 }; used.add(k); const m = (x.st ? 1.7 : 1) * w;
    if (k === 'letter') { e.to = pick(others).id; e.coin = 5 * m; } else if (k === 'bring') { e.g = pick([0, 1, 2, 8, 11, 4].filter(g => GP[GOODS[g]] < 16)); e.n = ri(1, 3); e.coin = e.n * GP[GOODS[e.g]] * 1.7 + 4; } else if (k === 'lost') { e.to = ri(1, 9999); e.coin = 6 * m; } else if (k === 'hens') { e.n = 3; e.got = 0; e.coin = 6 * m; } else if (k === 'talk') { e.to = pick(others).id; e.coin = 11 * m; } else if (k === 'afar') { const l = pick(near); e.tp = l.id; e.coin = 8 + roadLen(p, l.id) * 0.7 * m; } else e.coin = 14 * m; e.coin = Math.round(e.coin); L.push(e); }
  B[p] = { d: S.day, l: L }; return L;
}
const hashy = (p: Person) => ((p.id * 9301 + S.day * 49297) % 233280) / 233280;
const N = (i?: number) => { const p = live(i ?? -1); return p ? p.n : 'nobody'; };
/** What they say when they ask. */
export const ask = (e: Errand): string => ({ letter: `This needs to reach ${N(e.to)}, here in town. Unopened, please.`, bring: `I need ${e.n} ${GOODS[e.g ?? 0]}, and I have no time for the market.`, lost: 'I dropped my mother\'s brooch somewhere in the streets. Would you look?', hens: 'My hens are out again. Catch three before the dog does.', talk: `${N(e.to)} will not listen to me. They might listen to you.`, afar: `Take this parcel to ${PLACES[e.tp ?? 0].n}. Anyone at the first door will do.`, brawl: 'A bully keeps shaking me down. Could you change his mind?' })[e.k];
/** What to do next, for the corner of the screen. */
export const todo = (e: Errand): string => (e.ready ? `Tell ${N(e.by)}${e.p !== me().at ? ` in ${PLACES[e.p].n}` : ''}` : { letter: `Give the letter to ${N(e.to)}`, bring: `Bring ${N(e.by)} ${e.n} ${GOODS[e.g ?? 0]} (${Math.min(e.n!, D().goods[e.g ?? 0])}/${e.n})`, lost: 'Look for something shiny', hens: `Run down the hens (${e.got}/${e.n})`, talk: `Win ${N(e.to)} over`, afar: `Carry the parcel to ${PLACES[e.tp ?? 0].n}`, brawl: `Face the bully troubling ${N(e.by)}` }[e.k]);
export function accept(e: Errand): R { const d = D(); if (mineE().length >= 3) return { t: 'Finish something first', bad: 1 }; for (const q of Object.values(d.board ?? {})) q.l = q.l.filter(x => x !== e); mineE().push(e); const p = live(e.by); if (p) like(p, 3); return { t: EK[e.k].n, i: EK[e.k].i, go: 'away' }; }
/** Go back on your word. */
export const quit = (e: Errand) => { const p = live(e.by); if (p) { trust(p, -14); like(p, -5); } drop(e); };
export const drop = (e: Errand) => { D().errs = mineE().filter(x => x !== e); };
export const forBy = (p: Person) => offers().find(e => e.by === p.id);
/** Is this errand waiting on this person? */
export const stepAt = (p: Person) => mineE().find(e => (e.ready && e.by === p.id) || (!e.ready && ((['letter', 'talk'].includes(e.k) && e.to === p.id) || (e.k === 'bring' && e.by === p.id && D().goods[e.g!] >= e.n!) || (e.k === 'brawl' && e.by === p.id))));
export function finish(e: Errand): R { const s = EK[e.k].s, p = live(e.by); earn(e.coin); D().stat.errand = (D().stat.errand ?? 0) + 1; if (p) { like(p, 14); trust(p, 16); } D().rep[e.p] = clamp(D().rep[e.p] + 3); fame(1); sway(p && p.st ? 2 : 0.6); learn(me(), s, base(me(), s) + 2, 5, 1.4); drop(e); if (D().stat.errand === 1) say(`You do your first good turn, for ${p ? full(p) : 'a stranger'}.`, 'handshake', { me: 1 }); return { t: `+${e.coin} crowns. ${p ? p.n + ' will remember it' : 'Done'}`, i: 'handshake' }; }
/** Do whatever this errand needs doing with the person in front of you. */
export function step(e: Errand, p: Person): R {
  if (e.ready || e.k === 'letter') { if (e.k === 'letter') like(p, 6); return finish(e); } if (e.k === 'bring') { D().goods[e.g!] -= e.n!; return finish(e); }
  if (e.k === 'talk') return { scene: talkScene(p, 64 - p.rel * 0.2 - (p.tru ?? 0) * 0.15 + p.st * 18, `what ${N(e.by)} asked`, `Talking round ${p.n}`, w => { learn(me(), 'diplomacy', base(me(), 'diplomacy'), w ? 6 : 4); if (w) e.ready = 1; else { drop(e); like(p, -3); } return w ? { t: `${p.n} gives way. Tell ${N(e.by)}`, i: 'check' } : { t: `${p.n} will not be moved`, bad: 1 }; }) };
  if (e.k === 'brawl') { const v = clamp(base(me(), 'sword') * 0.8 + ri(-4, 4), 4, 60); return { scene: { t: 'duel', d: newDuel(asFighter(me()), fighter('The bully', v, 11 + v / 12, 2, 62, -1)), foe: null, title: 'The bully', yard: true, done: w => { learn(me(), 'sword', v, 4); spend(1, 10); if (w) { fame(2); return finish(e); } heal(-6); drop(e); return { t: 'He laughs, and walks off with your hat', bad: 1, i: 'wound' }; } } }; }
  return {};
}
/** Something happened out in the world: a hen caught, a shine picked up, a gate reached. */
export function got(k: Errand['k']): Errand | null { const e = mineE().find(x => x.k === k && !x.ready && (k === 'afar' ? x.tp === me().at : x.p === me().at)); if (!e) return null; if (k === 'hens') { e.got = (e.got ?? 0) + 1; if (e.got >= e.n!) e.ready = 1; } else e.ready = 1; return e; }
export function stale() { for (const e of [...mineE()]) if (e.till < SE() && live(e.by)) quit(e); else if (!live(e.by) || (e.to && ['letter', 'talk'].includes(e.k) && !live(e.to))) { drop(e); } }
/** A line of speech, so people are not just a list of choices. */
export function line(p: Person): string {
  const m = me(), h = (p.id + S.day) % 4, o = topOff(p), L: string[] = age(p) < 14 ? ['Are you a knight? You do not look like a knight.', 'I can count to forty.', 'Mother says not to talk to you.', 'Race you to the well!'] : p.id === m.sp ? ['There you are. Sit a while.', 'You smell of the road.', 'I was just thinking of you.', 'Tell me something good.'] : mine(p) ? ['The name is in good hands, I hope.', 'Any news from home?', 'I will make you proud. Watch me.', 'We should eat together more.'] : p.rel < -25 ? ['You have a nerve, coming here.', 'Walk on.', 'I have nothing to say to you.', 'Make it quick.'] : p.rel > 55 ? [`${m.n}! Of all people.`, 'My door is always open to you.', 'You look well. Mostly.', 'If you ever need anything, ask.'] : o ? ['You may speak.', 'Is this about taxes?', 'I am told you are making a name.', 'Briefly, please. I am expected.'] : (p.tru ?? 0) < -20 ? ['Count your change twice with that one, they say.', 'Coin first. Then we talk.', 'I remember what you did.', 'My purse stays shut, friend.'] : p.id !== m.sp && p.love > 45 ? ['I hoped it would be you.', 'Walk with me a little?', 'I wore this for no reason at all.', 'You are staring. Good.'] : p.rel > 18 ? [`Good to see you, ${m.n}.`, 'Busy day. They all are.', 'Heard anything worth hearing?', 'Mind the mud by the well.'] : [['Do I know you? Then admire me anyway.', 'New face. I notice new faces.', 'Buying, or just looking?', 'Oh! You startled me.', 'Welcome, stranger. Hungry?', 'State your business.'][p.tmp], 'New in town, are you?', 'Fine weather, for once.', 'Looking for work? Try the hammer signs.'];
  void SK; void SI; void can; void chance; void titled; void skill; return L[h];
}
