/** How long a family takes to reach each title, and what people think of it on the way. node scripts/rise.ts [years] [seeds]  (S0 = first seed, AIM=1 = a schemer who wants the crown and nothing else) */
import * as G from '../src/sim/game.ts';
import { season, settle, drain } from './bot.ts';
const years = +(process.argv[2] ?? 100), seeds = +(process.argv[3] ?? 1), S0 = +(process.env.S0 ?? 0);
for (let s = S0; s < S0 + seeds; s++) {
  const bg = G.BACK[s % 6]; G.begin({ n: 'Test', f: s % 2 === 1, k: s % 3, look: G.face(s % 3, s % 2 === 1), house: 'Tester', c1: 0x335577, c2: 0xffffff, ch: 'c_star', bg: bg.id, seed: 200 + s }); G.D().tut = undefined;
  /** Tries every door to the throne that is open, every season. */
  const scheme = () => { const o = G.S.O.find(o => o.kind === 'king' && o.k === G.me().k)!; if (G.S.over || o.who === G.S.me || G.age(G.me()) < 18) return; const c = G.claims(G.me()).find(c => c.o === o.id); const G_ = G as any, fee = G_.forgeCost?.(o) ?? 250;
    if (!c) { if (G.can(fee + 100) && !G_.forgeNo?.(o)) settle(G.forge(o)); } else if (!G_.lawNo?.(o) && G.D().inf > 165) settle(G.claimLaw(c)); else if (!G_.armsNo?.(o, G.legit()) && (G_.warOdds ? G_.warOdds(o).f > 0.8 : G.myArmy() > G.theirArmy(o) * 0.95)) { if (process.env.SAY) console.log(`  WAR by g${G.D().gen}, age ${Math.round(G.age(G.me()))}`, JSON.stringify(G_.warOdds?.(o)), G.myArmy(), G.theirArmy(o)); const before = o.who; settle(G.claimArms(c)); if (process.env.SAY) console.log(o.who === G.S.me && before !== o.who ? '    won' : '    lost'); } drain(); };
  const first: Record<string, string> = {}, leg: number[] = [], host: string[] = [];
  for (let y = 0; y < years && !G.S.over; y++) { for (let q = 0; q < 4 && !G.S.over; q++) { season(); if (process.env.AIM) scheme(); } for (const o of G.S.O) if (o.who >= 0 && G.S.P[o.who]?.h === G.D().h && ['baron', 'count', 'duke', 'king'].includes(o.kind)) first[o.kind] ??= `${y + 1}(g${G.D().gen}${o.who === G.S.me ? '' : ' kin'})`; if (y % 10 === 9) { leg.push(G.legit()); if (process.env.SAY && y % 20 === 19) host.push(`${G.hostOf(G.S.O.find(o => o.kind === 'king' && o.k === G.me().k)!).a}/${G.theirArmy(G.S.O.find(o => o.kind === 'king' && o.k === G.me().k)!)}`); } }
  console.log(`${bg.id.padEnd(7)} baron ${first.baron ?? '-'}  count ${first.count ?? '-'}  duke ${first.duke ?? '-'}  king ${first.king ?? '-'}  | legitimacy each 10y ${leg.join(' ')}${host.length ? ` | men each 20y ${host.join(' ')}` : ''}`);
}
