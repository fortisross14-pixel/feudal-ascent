/** Plays whole dynasties without a screen, to find dead ends and money pits. node scripts/bot.ts [years] [seeds] */
import * as G from '../src/sim/game.ts';
import { answer, nextCard } from '../src/sim/events.ts';
import { autoBattle, autoDuel, autoTalk, joustOver, tilt } from '../src/sim/fights.ts';
import { BIZ, BZ, GR, JOBS, LESSONS, OFF, ROOMS, SI, SKILLS, TRACKS, type Skill } from '../src/sim/defs.ts';
import { guildActs, open } from '../src/sim/jobs.ts';
import * as Q from '../src/sim/loops.ts';
import * as X from '../src/sim/reach.ts';
import { choices, learnTech, ripe } from '../src/sim/tech.ts';
import { chance, pick, rf, rnd } from '../src/sim/rng.ts';
export const tally: Record<string, number> = {}; const T = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);
export function settle(r: G.R | void, depth = 0): void {
  if (!r || depth > 12) return; if (!r.scene) return; const s = r.scene; G.arm(s); T('scene ' + s.t); let w = true;
  if (s.t === 'duel') w = autoDuel(s.d); else if (s.t === 'battle') w = autoBattle(s.b); else if (s.t === 'ambush') w = pick(s.opts.filter(o => !o.no)).run() ? autoDuel(s.d) : true; else if (s.t === 'talk') w = autoTalk(s.p); else if (s.t === 'joust') { let d = 0; while (!joustOver(s.j, d)) d = tilt(s.j, rf(0.55, 0.95)).down; w = d > 0 || (d === 0 && s.j.a >= s.j.b); }
  T(`${s.t} ${w ? 'won' : 'lost'}`); settle(s.done(w), depth + 1);
}
export function drain() { let c, n = 0; while (!G.S.over && (c = nextCard()) && n++ < 30) { T('ev ' + c.ev.id); const o = c.card.ch.filter(x => !x.no); if (!o.length) throw new Error('no way out of ' + c.ev.id); settle(answer(c.ev, chance(0.65) ? o[0] : pick(o))); } }
const go = (a: G.Act[] , id: string) => { const x = a.find(q => q.id === id && !q.no); if (!x) return false; T('act ' + id.split(':')[0]); settle(x.run()); drain(); return true; };
/** Buy ground, put up yards, work them, and take people on. The tools are paid for as if somebody had been to the city. */
/** One undertaking a season, a move, a gift, and somebody in the way. */
export function loop() {
  const d = G.D(); if (d.tut !== undefined) return; if (Q.doneNow()) T('season done'); if (d.due) { const q = d.due; T(`${q.k} ${q.win ? 'won' : 'lost'}`); T(`tier ${q.t} ${q.win ? 'won' : 'lost'}${q.late ? ' late' : ''}`); const h = !Q.rideNo() && chance(0.3) ? 'carry' : d.coin > 300 && chance(0.5) ? 'share' : 'keep'; T('settle ' + h); settle(Q.settle(h)); }
  if (!d.season && G.dayOf() < 4) { const l = Q.season3(); if (!l.length) T('NOTHING ON OFFER'); else { const o = pick(l), bet = chance(0.4) && d.pre >= Q.stakeOf(o); T(`take ${o.k}${bet ? ' staked' : ''}`); if (chance(0.15) && d.pre >= Q.TERMS && Q.others().length) { settle(Q.begin_u(pick(Q.others()), false, true)); T('own terms'); } else settle(Q.begin_u(o, bet)); } }
  const s = d.season; if (s?.riv && s.riv.v / s.need > Q.progress() / s.need && chance(0.3)) { const a = Q.rivalActs().filter(a => !a.no); if (a.length) { const x = pick(a); T(x.id); settle(x.run()); drain(); } }
  if (chance(0.12)) { const a = Q.moveActs().filter(a => !a.no); if (a.length) { const x = pick(a); T(x.id); settle(x.run()); } }
  if (chance(0.15)) { const g = (Object.keys(Q.GIFTS) as Q.Gift[]).filter(g => !Q.gave(g) && !Q.giftNo(g) && Q.GIFTS[g].ok?.(G.here()) !== false); if (g.length && d.coin > Q.giftCost().c * 1.4) { const x = pick(g); settle(Q.give(x)); T('gift ' + x); } }
  for (const s of ripe()) { const c = choices(s).filter(c => !c.no); if (c.length && learnTech(pick(c).t.id)) T('technique'); }
  if (chance(0.2) && X.apprs().length < X.apprMax()) { const j = X.teachable()[0], p = X.pupils()[0]; if (j && p) { settle(X.takeOn(p, j)); T('took apprentice'); } }
  if (chance(0.05) && !X.lendNo() && X.danger() < 0.36) { settle(X.lend(pick(X.sums()))); T('lent'); }
  if (chance(0.15) && d.coin > Q.workCost().c * 1.3) { const g = Q.gifts().filter(g => !Q.spread(g) && !Q.workNo(g)); if (g.length) { settle(Q.carryOut(pick(g))); T('kingdom work'); } }
  if (chance(0.1)) for (const j of JOBS) { const a = Q.introAct(j); if (a && !a.no && G.bldsOf(G.me().at).includes(j.b)) { settle(a.run()); T('intro'); break; } }
}
/** What this one is meant to be doing this season, if it is something other than work. */
function towards(): boolean {
  const d = G.D(), s = d.season; if (!s || chance(0.35)) return false; const B = G.bldsOf(G.me().at);
  if (s.k === 'learn') { for (const b of B) for (const a of G.acts(b)) if (a.id === 'les:' + s.a && !a.no) return go([a], a.id); } if (s.k === 'folk') { const p = G.nearBy().filter(p => G.age(p) > 16 && !d.did['talk' + p.id]); if (p.length) return go(G.personActs(pick(p)), 'talk'); }
  if (s.k === 'fight') for (const b of B) for (const a of G.acts(b)) if (['fists', 'bounty'].includes(a.id) && !a.no) return go([a], a.id); if (s.k === 'work') { const j = JOBS.filter(j => (j.fam === s.a || X.rushNow() === j.fam) && B.includes(j.b) && open(j) && G.isOpen(j.b)).sort((a, b) => G.jobPay(b) - G.jobPay(a))[0]; if (j && d.hr <= 18) { press(); settle(G.work(j.id, 2)); drain(); return true; } }
  if (s.k === 'home' && G.homeHere() && !d.did.table) { const e = G.meals('hearth').find(x => !x.no); if (e) { settle(e.run()); return true; } } return false;
}
/** A steady hand presses on once or twice, and slips now and then. */
/** Now and then, whatever only this one can do. */
function own_() { const B = G.bldsOf(G.me().at), p = G.nearBy(), L: G.Act[] = [...G.gate(G.knackMe(), 'me'), ...B.flatMap(b => G.acts(b)), ...(p.length ? G.personActs(pick(p)) : []), ...G.allYards().flatMap(y => G.gate(G.knackL(y.l, y.i), y.l.n + ':' + y.i))].filter(a => a.id.startsWith('k_') && !a.no); if (!L.length) return; const a = pick(L); T('own ' + a.id.split(':')[0].replace(/\d+$/, '')); settle(a.run()); drain(); }
const press = () => { const p = G.D().need[0] > 45 ? pick([0, 1, 1, 2, 3]) : 0; Q.flow.p = p; Q.flow.bust = p && chance(0.12 + p * 0.1) ? 1 : 0; if (p) G.D().need[0] = Math.max(0, G.D().need[0] - Q.TIRE * p); T(p ? (Q.flow.bust ? 'pressed, slipped' : 'pressed ' + p) : 'stopped'); };
function land() {
  const d = G.D(), pl = G.here(); if (!chance(0.25)) return; const mine = G.lotsIn(pl.id), spare = mine.find(l => l.a.some(a => !a));
  if (!spare && (d.homes.length || chance(0.3))) { const n = G.sizesOf(pl.id).findIndex((_, n) => !G.lotOf(n)); if (n >= 0 && d.coin > G.lotPrice(n) * 1.8 + 60) { settle(G.buyLot(n)); T('lot'); } }
  else if (spare) { const c = G.WORKS.filter(w => !G.noWork(w, pl.t) && d.coin > (w.price + G.matCost(G.short(w.m))) * 1.3 + 10); if (c.length) { const w = pick(c); G.pay(w.price); G.putKit('w:' + w.id, 1); settle(G.buyMats(G.short(w.m))); settle(G.buildWork(spare, spare.a.indexOf(null), w.id)); T('yard ' + w.id); } }
  for (const { l, i, a } of G.allYards()) { if (l.p !== pl.id) continue; if (a.lv < 4 && d.coin > (G.growCost(a) + G.matCost(G.short(G.growMats(a)))) * 1.6) { settle(G.buyMats(G.short(G.growMats(a)))); settle(G.grow(l, i)); T('grow'); } if (a.w < 0 && chance(0.4)) { const h = G.hands(l).filter(p => !G.handNo(p)); if (h.length) { settle(G.hire(l, i, pick(h))); T('hired'); } } }
}
/** How much of life is skipped rather than lived by hand. */
const AUTO = +(process.env.AUTO ?? 0.3);
export function season() {
  const s0 = G.SE(), m = () => G.me(), d = () => G.D(); let guard = 0;
  while (G.SE() === s0 && !G.S.over && guard++ < 60) {
    if (d().hr >= 18) { settle(G.sleep(G.myBed() ? 'bed' : d().coin > 3 ? (G.pay(1), 'bed') : 'rough')); drain(); continue; } if (d().need[1] < 45) for (const b of ['hearth', 'let', 'tavern', 'market', 'farm'] as const) { if (b === 'hearth' ? !G.homeHere() : b === 'let' ? !G.lodging() : !G.bldsOf(m().at).includes(b)) continue; const e = G.meals(b).find(x => !x.no); if (e) { settle(e.run()); T('ate'); break; } }
    if (!d().rent && !G.homeHere() && d().coin > G.rentCost(0) + 6) settle(G.takeRoom(0)); if (chance(AUTO)) { d().fill = m().hp < 45 ? 'rest' : 'job'; settle(G.autoDay()); drain(); continue; }
    drain(); if (G.S.over) return; const pl = G.here(), B = [...G.bldsOf(pl.id), 'homes' as const];
    if (chance(0.06)) for (const b of B) if (G.tourHere() && (b === 'yard' || b === 'barracks')) { go(G.acts(b), d().eq.horse ? 'tj' : 'tm'); break; }
    if (!d().homes.length && d().coin > G.plotPrice(0) + 25 ) settle(G.settleIn(0));
    const h = G.homeHere(); if (h && chance(0.12)) { if (h.rooms.length >= h.w * h.h - 1 && h.plot < 3 && !G.noGrow(h) && d().coin > G.matCost(G.houseMats(h.plot + 1, h.plot)) * 1.6) { G.buyMats(G.short(G.houseMats(h.plot + 1, h.plot))); G.enlarge(h); T('enlarge'); } const r = ROOMS.filter(r => { if (!r.price || d().coin < r.price * 2 + 30) return false; G.putKit('r:' + r.id, 1); const ok = !G.canBuild(h, r.id); G.putKit('r:' + r.id, -1); return ok; }); if (r.length) { const q = pick(r); G.pay(q.price); G.putKit('r:' + q.id, 1); out: for (let y = 0; y < h.h; y++) for (let x = 0; x < h.w; x++) if (G.free(h, x, y, q.w)) { settle(G.build(h, q.id, x, y)); T('room ' + q.id); break out; } } const i = Math.floor(rnd() * h.rooms.length); if (d().coin > G.upCost(h.rooms[i]) * 4) G.upgrade(h, i); go(G.roomActs(h, i), 'feast'); }
    if (chance(0.1)) { const g = B.flatMap(b => (b === 'homes' ? [] : G.stock(b).gear)).filter(g => G.usable(g) && !G.barred(g) && d().coin > g.price * 2.2 && (g.slot === 'tool' || !d().eq[g.slot] || GR[d().eq[g.slot]!].tier < g.tier) && !d().inv.includes(g.id)); if (g.length) { const x = pick(g); G.buyGear(x.id); T('gear ' + x.id); } }
    for (const b of B) for (const id of G.holdings(b)) if (BZ[id].at.includes(pl.t) && d().coin > G.bizPrice(id) * 1.25 && chance(0.4)) go(G.acts(b), 'biz:' + id); for (const b of d().biz) if (d().coin > 3 * BZ[b.k].price * (0.55 + b.lv * 0.3)) settle(G.ownBiz(b.id)[0].no ? undefined : G.ownBiz(b.id)[0].run());
    land(); loop(); if (chance(0.35)) own_(); if (d().hr <= 18 && d().need[0] >= 12 && towards()) continue;
    if (m().sp < 0 && chance(0.5)) { const c = G.nearBy().filter(p => p.f !== m().f && G.maySpouse(m(), p) && G.age(p) < 42).sort((a, b) => b.love - a.love || b.st - a.st)[0]; if (c) { if (c.love > 62) { T('propose'); go(G.personActs(c), 'propose'); } else { const A = G.personActs(c); if (!go(A, 'talk') && !go(A, 'court') && !go(A, 'gift')) settle(G.sleep('bed')); if (chance(0.5)) go(G.personActs(c), 'court'); } continue; } }
    if (chance(0.15)) { const k = G.people().filter(p => G.mine(p) && p.id !== m().id && p.sp < 0 && G.age(p) >= 18 && p.role !== 'monk'); if (k.length) { const c = pick(k), l = G.suitors(c).filter(x => x.goal < 160); if (l.length) { T('match'); settle(G.matchScene(c, l[0].p, 0)); drain(); } } }
    if (chance(0.3)) for (const o of G.S.O) if (o.who < 0 && o.k === m().k) for (const p of [m(), ...G.people().filter(x => G.mine(x) && x.id !== m().id)]) if (!G.seekBlock(o, p)) { T('seek ' + o.kind); settle(G.seek(o, p)); drain(); break; }
    if (chance(0.1)) for (const c of G.claims(m())) { const o = G.S.O[c.o]; if (!G.armsNo(o, G.legit()) && (o.kind === 'king' ? G.warOdds(o).f > 0.8 : G.myArmy() > G.theirArmy(o) * 0.9)) { T('claim arms ' + o.kind); settle(G.claimArms(c)); drain(); break; } }
    if (G.D().men < G.capMen() - 5 && d().coin > 600 && B.includes('barracks')) go(G.acts('barracks'), 'men');
    if (chance(0.1) && d().coin < 400 || (chance(0.03))) { const t = G.S.L.filter(l => l.k === m().k && l.id !== pl.id && G.daysTo(l.id) < 6); if (t.length && !G.homeHere()) { settle(G.travel(pick(t).id)); drain(); continue; } }
    if (chance(0.15)) for (const b of B) if (b !== 'homes') for (const a of guildActs(b)) if (!a.no) go([a], a.id); if (chance(0.06)) for (const b of ['tavern', 'barracks', 'hall'] as const) if (B.includes(b)) for (const a of G.acts(b)) if (['fists', 'bout', 'bounty'].includes(a.id) && !a.no && chance(0.5)) { go([a], a.id); break; } if (chance(0.1) && d().coin > 20) { const L = B.flatMap(b => (b === 'homes' ? [] : G.stock(b).items)); if (L.length) { const x = pick(L); if (!G.buyItem(x.id).bad) { T('item'); if (x.k !== 'gift' && x.k !== 'toy') G.useItem(x.id); } } }
    const mineY = G.lotsIn(pl.id).flatMap(l => G.yards(l).filter(y => !G.workNo(y.a)).map(y => ({ l, i: y.i, v: G.ownPay(l, y.i) }))).sort((a, b) => b.v - a.v)[0];
    const js = JOBS.filter(j => B.includes(j.b) && open(j) && G.isOpen(j.b)).map(j => ({ j, v: G.jobPay(j) + G.learnRate(m(), j.s, j.diff) * 1.6 + (j.tr && G.rk(m(), j.tr) >= 0 ? 3 : 0) })).sort((a, b) => b.v - a.v);
    if (chance(0.18) && d().coin > 40) { const l = B.flatMap(b => LESSONS[b] ?? []).filter(l => l[0] === js[0]?.j.s || l[0] === 'diplomacy'); if (l.length) { const q = pick(l); settle(G.lesson(q[0], q[1], q[2])); drain(); continue; } }
    if (m().hp < 45 && chance(0.4)) settle(G.sleep('bed')); else if (mineY && d().hr <= 18 && d().need[0] >= 12 && mineY.v > (js[0] ? G.jobPay(js[0].j) : 0)) { press(), settle(G.workOwn(mineY.l, mineY.i, 2)); T('own work'); } else if (js.length && d().hr <= 18 && d().need[0] >= 12) press(), settle(G.work(js[0].j.id, 2)); else settle(G.sleep('bed')); drain();
  }
}
if (process.argv[1]?.endsWith('bot.ts')) {
  const years = +(process.argv[2] ?? 60), seeds = +(process.argv[3] ?? 6); const t0 = Date.now();
  for (let s = 0; s < seeds; s++) {
    const bg = G.BACK[(s + +(process.env.S0 ?? 0)) % 6]; G.begin({ n: 'Test', f: s % 2 === 1, k: s % 3, look: G.face(s % 3, s % 2 === 1), house: 'Tester', c1: 0x335577, c2: 0xffffff, ch: 'c_star', bg: bg.id, seed: 100 + s + +(process.env.S0 ?? 0) }); G.D().tut = undefined; const line: string[] = [];
    for (let y = 0; y < years && !G.S.over; y++) { for (let q = 0; q < 4 && !G.S.over; q++) season(); if (y % 10 === 9 || G.S.over) { const m = G.me(), b = G.bestSkill(m); line.push(`y${y + 1} g${G.D().gen} age ${G.age(m)} hp${Math.round(m.hp)} coin ${G.fmt(G.D().coin)} worth ${G.fmt(G.worth())} ${b}:${Math.round(m.sk[SI[b]])} pre ${Math.round(G.D().pre)} inf ${Math.round(G.D().inf)} leg ${G.legit()} ${G.standing(m)} | kids ${m.kids.filter(k => G.live(k)).length} biz ${G.D().biz.map(b => b.k + b.lv).join(',')} yards ${G.allYards().map(y => y.a.k + y.a.lv + (y.a.w >= 0 ? '*' : '')).join(',')} (${Math.round(G.yardInc())}) rooms ${G.D().homes.map(h => h.rooms.length).join('+')} rank ${G.houseRank().i} men ${G.D().men} goals ${G.D().done.length}`); } }
    console.log(`\n## ${bg.id} ${G.S.over ? 'LINE ENDED' : ''}\n` + line.join('\n'));
    console.log('jobs', JSON.stringify(G.D().jobs), 'guilds', G.D().guilds?.join()); const off = G.S.O.filter(o => o.who >= 0 && G.S.P[o.who]?.h === G.D().h).map(o => o.kind); console.log('house holds', off.join(','), 'ppl', G.people().length, 'save kb', G.dump().length >> 10);
  }
  console.log(Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join('  ')); console.log(Date.now() - t0, 'ms');
}
