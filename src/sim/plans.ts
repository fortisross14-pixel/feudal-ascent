/** What you mean to do with yourself: a few projects of your own choosing, broken into steps, and what would be sensible today. */
import { deputy, duties } from './court.ts';
import { ripe } from './tech.ts';
import { dealNo, dealPay, deals, nameOf } from './craft.ts';
import { brought, festNow, inDays, nextFest } from './calendar.ts';
import { BN, FAMS, GOODS, GR, JOB, JOBS, LVSK, RANKS, SI, SK, SKILLS, rankOf, type Bld, type Fam, type Skill } from './defs.ts';
import type { Where } from './arcs.ts';
import { asks, inGuild, GUILDB, nextIn, open, served, shifts } from './jobs.ts';
import { GOALS, S, SE, age, allYards, base, bldsOf, fame, fmt, here, homeHere, jobPay, keeperOf, kin, leaseTools, live, lotFrom, lotOf, me, meals, nearBy, noWork, owned, rentCost, say, sizesOf, tourHere, type Goal } from './game.ts';
import { cityNear, lots, WORKS } from './lots.ts';
import { best, clamp, hash } from './rng.ts';
/** k: the kind, a: what or who it is about, s: the day you took it on, p: set aside for now. */
export interface Proj { k: string; a?: string; s: number; p?: 1 }
export interface Step { t: string; ok: boolean; f: number; how?: string; aim?: Where }
export interface Plan { id: string; n: string; d: string; i: string; steps: Step[] }
const F = (a: number, b: number) => clamp(a / b, 0, 1), st = (t: string, f: number, how?: string, aim?: Where): Step => ({ t, ok: f >= 1, f: Math.min(1, f), how, aim }), has = (b: Bld) => bldsOf(me().at).includes(b), go = (b: Bld, spot = 'work'): Where => (has(b) ? { b, spot } : { out: 1 });
const save = (c: number, w: string): Step => st(`Save ${fmt(c)} crowns`, F(S.D.coin, c), `${fmt(Math.max(0, S.D.coin))} so far, for ${w}`);
export const idOf = (p: Proj) => p.k + (p.a ? ':' + p.a : '');
const who = (a?: string) => live(+(a ?? -1));
/** Where to stand to do more of a trade. */
export const workAim = (fam: Fam): Where => { const j = JOBS.filter(j => j.fam === fam && open(j) && has(j.b)).sort((a, b) => b.lv - a.lv)[0]; return j ? { b: j.b, spot: 'work' } : { out: 1 }; };
export const lotAim = (): Where => { const n = sizesOf(me().at).findIndex((_, n) => !lotOf(n)); return n < 0 ? { out: 1 } : { b: 'lot:' + n }; };
const MAKE: Record<string, (a?: string) => Omit<Plan, 'id'> | null> = {
  job: a => { const j = JOB[a!]; if (!j) return null; const A = asks(j), K = keeperOf(j.b); return { n: `Become ${/^[aeiou]/i.test(j.n) ? 'an' : 'a'} ${j.n.toLowerCase()}`, d: `${FAMS[j.fam].n}, pays about ${fmt(jobPay(j, me(), here(), LVSK[j.lv]))} a shift`, i: FAMS[j.fam].i, steps: [...A.map((x, i) => ({ t: x.t, ok: x.ok, f: x.ok ? 1 : x.f, how: x.how, aim: i < 2 && j.lv > 1 ? workAim(j.fam) : K && /terms|trust/.test(x.t) ? { p: K.id } : undefined })), st('Work your first shift', shifts(j.id) ? 1 : 0, `At the ${BN[j.b].toLowerCase()}`, go(j.b))] }; },
  room: () => ({ n: 'A bed of your own', d: 'Sleep well, work well', i: 'key', steps: [save(rentCost(0), 'a room at the tavern'), st('Rent a room', S.D.rent || S.D.homes.length ? 1 : 0, 'Look for the key sign', has('tavern') ? { b: 'tavern', spot: 'rent' } : { b: 'let', spot: 'rent' })] }),
  lease: () => { const c = Math.min(...WORKS.filter(w => !noWork(w, here().t)).map(w => leaseTools(w.id))); return { n: 'Work for yourself', d: 'Rent a corner of a lot: a patch, a stall, a bench', i: 'lot', steps: [lots().length ? st('Have the coin for tools', 1) : save(c, 'second-hand tools'), st('Rent a corner', lots().length ? 1 : 0, 'Tap a Lot for sale sign in the street', lotAim()), st('Work three shifts there', F(S.D.stat.ownwork ?? 0, 3), 'It pays half as much again as the same day elsewhere')] }; },
  lot: () => ({ n: 'Buy your first land', d: 'Most people need a few years for this', i: 'lot', steps: [owned().length ? st('Save for it', 1) : save(lotFrom(), 'the cheapest lot here'), st('Buy a lot', owned().length ? 1 : 0, 'Tap a Lot for sale sign', lotAim())] }),
  yard: () => { const y = owned().length, k = Object.keys(S.D.kits ?? {}).some(x => x[0] === 'w'), b = allYards().some(y => !y.l.r); return { n: 'Build a business of your own', d: 'On your own land it pays best of all', i: 'commerce', steps: [st('Own a lot', y ? 1 : 0, 'See the signs in the street', lotAim()), st('Buy the tools of a trade', k || b ? 1 : 0, `Only sold in cities. ${cityNear().n} is nearest`, has('outfitter' as Bld) ? { b: 'outfitter', spot: 'buy' } : { out: 1 }), st('Build it', b ? 1 : 0, 'Tap your land', { b: 'lot:' + (owned().find(l => l.p === me().at)?.n ?? 0) })] }; },
  house: () => ({ n: 'A house of your own', d: 'Rooms you choose, and somewhere to raise a family', i: 'home', steps: [st('Own a lot', owned().length ? 1 : 0, 'See the signs in the street', lotAim()), st('Build a cottage', S.D.homes.length ? 1 : 0, 'Timber, stone and a little iron', { b: 'lot:' + (owned().find(l => l.p === me().at)?.n ?? 0) })] }),
  friend: a => { const p = who(a); return p ? { n: `Make a friend of ${p.n}`, d: 'Talk, bring small presents, keep promises', i: 'talk', steps: [st('Friendship 10', F(p.rel, 10), `Now ${Math.round(p.rel)}`, { p: p.id }), st('Friendship 30', F(p.rel, 30), `Now ${Math.round(p.rel)}. One talk and one present a day`, { p: p.id })] } : null; },
  wed: a => { const p = who(a); return p && (p.sp < 0 || p.id === me().sp) ? { n: `Win ${p.n}'s heart`, d: 'Friendship first, then a walk, then a question', i: 'heart', steps: [st('Become friends', p.id === me().sp ? 1 : F(p.rel, 15), `Friendship ${Math.round(p.rel)} of 15`, { p: p.id }), st('Win their love', p.id === me().sp ? 1 : F(p.love, 35), `Love ${Math.round(p.love)} of 35. Court them once a day`, { p: p.id }), st('Marry', p.id === me().sp ? 1 : 0, 'Propose when they are smitten', { p: p.id })] } : null; },
  guild: a => { const f = a as Fam, G = FAMS[f], b = GUILDB[f]?.find(has), K = b ? keeperOf(b) : undefined, ok = inGuild(f); return G?.guild ? { n: `Join the ${G.guild}`, d: 'It opens the master\'s work', i: 'guild', steps: [st('Work five shifts in the trade', ok ? 1 : F(served(f, 1), 5), `${Math.min(5, served(f, 1))} of 5 done`, workAim(f)), ...(K ? [st(`Have ${K.n} vouch for you`, ok ? 1 : F(K.rel, 20), `Friendship ${Math.round(K.rel)} of 20`, { p: K.id })] : []), st('Pay the fee and swear', ok ? 1 : F(S.D.coin, G.fee!) * 0.99, `${G.fee} crowns`, b ? { b, spot: 'work' } : { out: 1 })] } : null; },
  skill: a => { const [s, v] = a!.split('/') as [Skill, string], n = +v, x = base(me(), s); return SK[s] ? { n: `${RANKS[rankOf(n)]} at ${SK[s].n.toLowerCase()}`, d: 'Work near your level, and take lessons', i: s, steps: [st(`${SK[s].n} ${n}`, F(x, n), `Now ${Math.floor(x)}`, { ...workAim((Object.keys(FAMS) as Fam[]).find(f => FAMS[f].s === s) ?? 'farm') })] } : null; },
  horse: () => ({ n: 'A horse of your own', d: 'Half the road time, and a place in the joust', i: 'horse', steps: [S.D.eq.horse ? st('Save for it', 1) : save(Math.min(...Object.values(GR).filter(g => g.slot === 'horse').map(g => g.price)), 'something with four legs'), st('Buy a horse', S.D.eq.horse ? 1 : 0, 'Stables sell them', go('stables', 'buy'))] }),
  good: a => { const [p, v] = (a ?? '0/0').split('/').map(Number), l = S.L[p]; return l ? { n: `A good name in ${l.n}`, d: 'Work there, do favours, keep your word', i: 'handshake', steps: [st(`Reputation ${v}`, F(S.D.rep[p], v), `Now ${Math.round(S.D.rep[p])}`, me().at === p ? undefined : { out: 1 })] } : null; },
};
export const projs = () => (S.D.proj ??= []);
export const planOf = (p: Proj): Plan | null => { const q = MAKE[p.k]?.(p.a); return q ? { id: idOf(p), ...q } : null; };
export const progressOf = (q: Plan) => q.steps.reduce((a, s) => a + (s.ok ? 1 : s.f * 0.9), 0) / q.steps.length;
export const stepOf = (q: Plan) => q.steps.find(s => !s.ok);
export const MAXP = 3;
export function adopt(k: string, a?: string): boolean { if (projs().length >= MAXP || projs().some(p => p.k === k && p.a === a)) return false; const p: Proj = { k, a, s: S.day }; projs().push(p); S.D.track = 'p:' + idOf(p); return true; }
export const drop = (id: string) => { S.D.proj = projs().filter(p => idOf(p) !== id); if (S.D.track === 'p:' + id) S.D.track = undefined; };
export const hold = (id: string) => { const p = projs().find(p => idOf(p) === id); if (p) { if (p.p) delete p.p; else p.p = 1; if (S.D.track === 'p:' + id) S.D.track = undefined; } };
/** Projects that are done, or can no longer be. Called whenever something has changed. */
export function reckon(): Plan[] { const o: Plan[] = []; for (const p of [...projs()]) { const q = planOf(p); if (!q) { drop(idOf(p)); continue; } if (q.steps.every(s => s.ok)) { drop(idOf(p)); fame(2); S.D.stat.plans = (S.D.stat.plans ?? 0) + 1; say(`Done: ${q.n.replace(/^./, c => c.toLowerCase())}.`, q.i, { me: 1 }); o.push(q); } } return o; }
/** What would make sense next for somebody standing where you are. */
export function suggest(): Plan[] {
  const o: [string, string | undefined, number][] = [], m = me(), d = S.D, F_ = (Object.keys(FAMS) as Fam[]).map(f => ({ f, n: served(f, 1) + base(m, FAMS[f].s) * 0.2 })).sort((a, b) => b.n - a.n), top = F_[0].f, add = (k: string, a: string | undefined, w: number) => { if (!projs().some(p => p.k === k && p.a === a)) o.push([k, a, w]); };
  if (!d.rent && !d.homes.length) add('room', undefined, 90); for (const { f } of F_.slice(0, 2)) { const j = nextIn(f); if (j) add('job', j.id, 70 + (f === top ? 8 : 0)); } if (!lots().length) add('lease', undefined, 66); else if (!owned().length) add('lot', undefined, 60); if (owned().length && !allYards().some(y => !y.l.r)) add('yard', undefined, 72); if (owned().length && !d.homes.length) add('house', undefined, 71);
  if (m.sp < 0 && age(m) < 50) { const p = best(nearBy().filter(p => p.f !== m.f && p.sp < 0 && age(p) > 17 && Math.abs(age(p) - age(m)) < 14 && !kin(p) && p.role !== 'monk'), p => p.love * 2 + p.rel + hash(p.id, S.me) * 20); if (p) add('wed', String(p.id), 50 + p.love); }
  { const K = nearBy().filter(p => !kin(p) && p.rel < 28 && p.rel > -5 && age(p) > 17 && (p.role === 'keeper' || p.tmp !== 5)).sort((a, b) => b.rel - a.rel)[0]; if (K) add('friend', String(K.id), 42); } if (GUILDB[top] && !inGuild(top)) add('guild', top, 55); { const s = best(SKILLS.map(s => s), s => base(m, s) * m.tal[SI[s]])!, n = [25, 42, 60, 76, 92].find(n => base(m, s) < n); if (n) add('skill', `${s}/${n}`, 45); }
  if (!d.eq.horse) add('horse', undefined, 30 + Math.min(20, d.coin / 20)); { const v = [20, 40, 70].find(v => d.rep[m.at] < v); if (v) add('good', `${m.at}/${v}`, 34); }
  return o.sort((a, b) => b[2] - a[2]).map(([k, a]) => planOf({ k, a, s: 0 })).filter((x): x is Plan => !!x && !x.steps.every(s => s.ok)).slice(0, 6);
}
/** One sensible thing to do now. `go`: what the button does. */
export interface Tip { n: string; d: string; i: string; go: string; aim?: Where; hot?: 1 }
export function today(): Tip[] {
  const d = S.D, o: Tip[] = [], [r, f, c] = d.need, meal = (['tavern', 'market', 'farm'] as Bld[]).find(b => has(b) && meals(b).some(a => !a.no));
  if (f < 40) { if (homeHere()) o.push({ n: 'Eat at home', d: 'Your food is running low', i: 'dining', go: 'home', hot: 1 }); else if (meal) o.push({ n: 'Get something to eat', d: `At the ${BN[meal].toLowerCase()}`, i: 'dining', go: 'aim', aim: { b: meal, spot: 'host' }, hot: 1 }); }
  if (d.hr >= 20 || r < 25) o.push({ n: 'Go to bed', d: r < 25 ? 'You are worn out' : 'It is late, and everything is shut', i: 'bed', go: 'bed', hot: 1 });
  { const n = nextFest(), f = n.f; if (n.days === 0 && festNow()) o.push({ n: f.n, d: 'Today, in the square, until late', i: f.i, go: 'aim', aim: { b: 'fair' }, hot: 1 }); else if (n.days > 0 && n.days < 4 && !brought() && f.q === SE() % 4) { const h = d.goods[GOODS.indexOf(f.g)]; o.push({ n: `${f.n}: ${inDays(n.days).toLowerCase()}`, d: h >= f.k ? `You have the ${f.k} ${f.g} they need` : f.prep, i: f.i, go: 'aim', aim: { b: 'market', spot: 'buy' } }); } }
  { const L = ripe(); if (L.length) o.push({ n: `Choose a technique in ${SK[L[0]].n.toLowerCase()}`, d: 'You are good enough now to have your own way of doing it', i: L[0], go: 'tech' }); for (const q of deals()) if (q.p === S.P[S.me].at && !dealNo(q)) o.push({ n: `Deliver ${q.n} ${nameOf(q.k).toLowerCase()}`, d: `${dealPay(q)} crowns are waiting for you`, i: 'scroll', go: 'deals', hot: 1 }); }
  { const n = duties().length; if (n) o.push({ n: n === 1 ? 'A matter of office is waiting' : `${n} matters of office are waiting`, d: deputy() ? `${deputy()!.n} will settle them if you do not` : 'People grow restless if nobody answers', i: 'scroll', go: 'duty' }); }
  const t = tourHere(); if (t) o.push({ n: 'A tournament is on', d: d.eq.horse ? 'Joust or fight on foot, once this season' : 'You can fight on foot, or come and watch', i: 'joust', go: 'aim', aim: { b: has('yard') ? 'yard' : 'barracks' } });
  if (c < 30) { const p = best(nearBy().filter(p => age(p) > 16 && !d.did['talk' + p.id]), p => p.rel + p.love); if (p) o.push({ n: `See ${p.n}`, d: 'You could use some company', i: 'talk', go: 'aim', aim: { p: p.id } }); }
  return o;
}
export const goalOf = (): Goal | undefined => GOALS.find(g => g.id === S.D.amb && !S.D.done.includes(g.id)) ?? GOALS.find(g => !S.D.done.includes(g.id));
