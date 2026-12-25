/** The day, the body and what lies between people. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../src/sim/game.ts';
const start = (seed = 3) => G.begin({ n: 'Test', f: false, k: 0, look: G.face(0, false), house: 'Tester', c1: 1, c2: 2, ch: 'c_star', bg: 'farm', seed });
const someone = () => G.nearBy().find(p => p.f && G.maySpouse(G.me(), p) && p.st < 2)!;
test('a night ends the day, and seven days end the season', () => { start(); const c = G.D().coin; for (let i = 0; i < 6; i++) { G.sleep('bed'); assert.equal(G.SE(), 0); assert.equal(G.hour(), 6); } G.sleep('bed'); assert.equal(G.SE(), 1); assert.equal(G.dayOf(), 1); assert.ok(G.woke.v!.turn); void c; });
test('two shifts fit in a day and a third does not', () => { start(); const f = () => G.acts('farm').find(a => a.id.startsWith('job:'))!; assert.ok(!f().no); f().run(); assert.equal(G.hour(), 12); f().run(); assert.equal(G.hour(), 17); f().run(); assert.ok(f().no); });
test('hunger and weariness cut the wages, a meal and a bed mend them', () => { start(); const v = G.vigour(); G.D().need = [5, 5, 50]; assert.ok(G.vigour() < 0.4 * v + 0.1); const e = G.meals('tavern')[0]; e.run(); assert.ok(G.D().need[1] > 50); G.sleep('bed'); assert.ok(G.D().need[0] > 90); });
test('starving hurts', () => { start(); G.D().need = [90, 0, 50]; const h = G.me().hp; G.spend(10); assert.ok(G.me().hp < h); });
test('staying up past two drops you where you stand', () => { start(); G.D().hr = 25; G.spend(3); assert.equal(G.S.day, 1); assert.equal(G.woke.v!.q, 'faint'); assert.ok(G.D().need[0] < 60); });
test('one talk a day with each person', () => { start(); const p = someone(), t = () => G.personActs(p).find(a => a.id === 'talk')!; const r = p.rel; t().run(); assert.ok(p.rel > r); assert.ok(t().no); G.sleep('bed'); assert.ok(!t().no); });
test('friendship comes before courting; talk feeds both', () => { start(); const p = someone(), c = () => G.personActs(p).find(a => a.id === 'court')!; p.rel = 0; assert.ok(c().no); for (let i = 0; i < 8; i++) { G.personActs(p).find(a => a.id === 'talk')!.run(); G.sleep('bed'); } assert.ok(p.rel > 25 && p.love > 0, `${p.rel} ${p.love}`); assert.ok(!c().no); });
test('business builds trust, and trust moves prices and pay', () => { start(); const k = G.keeperOf('farm')!, j = G.acts('farm').find(a => a.id.startsWith('job:'))!, a = j.cost!; G.trust(k, 80); assert.ok(G.acts('farm').find(x => x.id === j.id)!.cost! < a); const p = someone(), q = p.tru ?? 0; G.personActs(p).find(x => x.id === 'deal')!.run(); assert.ok(p.tru! > q); });
test('a wedding keeps the love that led to it', () => { start(); const p = someone(); G.wed(G.me(), p); assert.ok(p.love >= 50); });
test('a long road has a camp in it', () => { start(); const far = G.S.L.map(l => l.id).sort((a, b) => G.roadH(b) - G.roadH(a))[0]; G.travel(far); assert.ok(G.S.day >= 1); assert.ok(G.hour() < 23 && G.D().need[1] > 0); });
test('a skipped season costs and earns like a season', () => { start(); G.acts('farm').find(a => a.id.startsWith('job:'))!.run(); for (let i = 0; i < 7; i++) { G.autoDay(); G.S.ev = []; } assert.equal(G.SE(), 1); assert.ok(G.me().hp > 60 && G.D().need.every(v => v > 30)); });
const olds = (process.env.OLD ?? '').split(',').filter(Boolean); for (const f of olds) test(`an old life still loads: ${f.split('/').at(-1)}`, () => { const s = JSON.parse(readFileSync(f, 'utf8')), q = Math.floor(s.day / 30), id = s.me, b = s.P[id].b; G.load(s); assert.equal(G.S.v, 2); assert.equal(G.SE(), q); assert.equal(G.age(G.me()), Math.floor((q - b) / 4)); assert.equal(G.D().need.length, 3); for (let i = 0; i < 10 && !G.S.over; i++) { G.autoDay(); G.S.ev = []; } G.load(JSON.parse(G.dump())); assert.equal(G.S.v, 2); });
