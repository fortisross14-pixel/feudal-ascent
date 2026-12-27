import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../src/sim/game.ts';
import { PLACES } from '../src/sim/defs.ts';

const start = (i: number, seed = 300 + i) => G.begin({ n: 'Test', f: i % 2 === 1, k: i % 3, look: G.face(i % 3, i % 2 === 1), house: 'Tester', c1: 0x335577, c2: 0xffffff, ch: 'c_star', bg: G.BACK[i % 6].id, seed });
const go = (t: string) => { G.me().at = PLACES.findIndex(p => p.t === t); };

test('towns have about three lots, cities five or six, each with room for two or three yards', () => { start(0); PLACES.forEach((p, i) => { const s = G.sizesOf(i); assert.ok(s.every(k => k === 2 || k === 3), p.n); assert.ok(p.t === 'city' ? s.length >= 5 && s.length <= 6 : s.length === 3, p.n); }); });

test('a yard needs land, a set of tools and materials, and pays more than the same job elsewhere', () => {
  start(0); go('town'); const d = G.D(); d.coin = 0; assert.ok(G.buyLot(0).bad); d.coin = 9999; const c = G.lotPrice(0); assert.ok(!G.buyLot(0).bad); assert.equal(d.coin, 9999 - c); assert.ok(G.buyLot(0).bad); const l = G.lotOf(0)!;
  assert.match(G.buildWork(l, 0, 'field').t!, /Needs/); assert.match(G.buyKit('w:field').t!, /cities/); const at = G.me().at; go('city'); assert.ok(!G.buyKit('w:field').bad); G.me().at = at; assert.match(G.buildWork(l, 0, 'field').t!, /Needs/);
  G.buyMats(G.WK.field.m); assert.ok(!G.buildWork(l, 0, 'field').bad); assert.equal(G.hasKit('w:field'), 0); assert.ok(G.buildWork(l, 0, 'field').bad); assert.ok(G.ownPay(l, 0) > G.plainPay(l, 0) * 1.5);
  d.hr = 8; d.need = [90, 90, 90]; const was = d.coin; G.workOwn(l, 0, 3); assert.ok(d.coin > was, 'a shift pays');
});

test('a better yard needs money and materials', () => { start(1); go('town'); const d = G.D(); d.coin = 99999; G.buyLot(0); const l = G.lotOf(0)!; G.putKit('w:stall', 1); d.mat = [999, 999, 999]; G.buildWork(l, 0, 'stall'); d.mat = [0, 0, 0]; assert.ok(G.grow(l, 0).bad); d.mat = [999, 999, 999]; for (let i = 0; i < 3; i++) assert.ok(!G.grow(l, 0).bad); assert.ok(G.grow(l, 0).bad); assert.equal(l.a[0]!.lv, 4); });

test('a hired hand earns for you, once they trust you', () => {
  start(2); go('town'); const d = G.D(); d.coin = 99999; d.mat = [999, 999, 999]; G.buyLot(0); const l = G.lotOf(0)!; G.putKit('w:field', 1); G.buildWork(l, 0, 'field'); assert.equal(G.yardInc(), 0);
  const p = G.hands(l).find(p => !G.kin(p))!; p.tru = 0; assert.ok(G.hire(l, 0, p).bad); p.tru = 20; assert.ok(!G.hire(l, 0, p).bad); assert.ok(G.yardInc() > 0); assert.ok(G.workNo(l.a[0]!)); assert.ok(!G.hands(l).includes(p), 'one yard each'); G.letGo(l, 0); assert.equal(G.yardInc(), 0); assert.equal(G.workNo(l.a[0]!), '');
});

test('a house stands on a lot, grows into free ground only, and furniture comes from cities', () => {
  start(3); go('town'); const d = G.D(); d.coin = 99999; d.mat = [999, 999, 999]; G.buyLot(0); const l = G.lotOf(0)!, k = l.a.length; assert.ok(!G.buildHouse(l, 0, 0).bad); const h = G.homeHere()!; assert.ok(G.buildHouse(l, 1, 0).bad, 'one house a place');
  assert.match(G.buyKit('r:kitchen').t!, /cities/); if (k > 2) { G.putKit('w:field', 1); G.buildWork(l, 1, 'field'); assert.ok(G.enlarge(h).bad || l.a[1]?.k === 'field'); } assert.ok(l.a.filter(a => a?.k === 'house').length >= 1); G.sellHome(h); assert.equal(l.a.filter(a => a?.k === 'house').length, 0); assert.ok(G.lotOf(0), 'the land is kept');
});

test('lives from before land came in lots keep what they owned', () => {
  start(4); const p = PLACES.findIndex(q => q.t === 'town'), s = JSON.parse(G.dump()); s.v = 3; const D = s.D ?? s.H?.D; assert.ok(D); D.homes = [{ id: 1, p, plot: 1, w: 7, h: 5, rooms: [{ t: 'hearth', x: 3, y: 0, lv: 1 }] }]; D.home = 1; D.biz = [{ id: 1, k: 'land', p, lv: 2, m: -1, last: 5 }, { id: 2, k: 'forge', p, lv: 1, m: -1, last: 5 }, { id: 3, k: 'mill', p, lv: 1, m: -1, last: 5 }]; delete D.lots; delete D.mat; delete D.kits; delete D.board;
  G.load(s); const d = G.D(); assert.equal(d.homes.length, 1); assert.ok(G.lotOf(d.homes[0].lot!, p)); assert.deepEqual(d.biz.map(b => b.k), ['mill']); assert.deepEqual(G.allYards().map(y => y.a.k).sort(), ['field', 'forge']);
});

test('people needing help are counted place by place', () => { start(5); G.D().tut = undefined; let n = 0; for (let i = 0; i < PLACES.length; i++) { const o = G.offers(i); assert.ok(o.length <= 3); n += o.length; assert.deepEqual(G.offers(i), o, 'stays put'); } assert.ok(n > 20); });

test('a small lot is a few years of a newcomer\'s savings, and sells for less than it cost', () => { start(0); for (let i = 0; i < PLACES.length; i++) { G.me().at = i; const c = G.lotPrice(G.sizesOf(i).indexOf(2)); assert.ok(c >= 1400 && c <= 3500, `${PLACES[i].n} ${c}`); } go('village'); const d = G.D(); d.coin = 9999; const c = G.lotPrice(2); G.buyLot(2); assert.equal(G.lotSale(G.lotOf(2)!), Math.round(c * 0.8)); const old = G.lotOf(2)!; delete old.c; assert.ok(G.lotSale(old) < 100, 'land from cheaper days is no gold mine'); });
