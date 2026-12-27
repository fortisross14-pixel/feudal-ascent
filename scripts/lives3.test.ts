/** Whole lives, played by the robot. Split in three so they run side by side. */
import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../src/sim/game.ts';
import { drain, season } from './bot.ts';
const start = (i: number, seed = 100 + i) => G.begin({ n: 'Test', f: i % 2 === 1, k: i % 3, look: G.face(i % 3, i % 2 === 1), house: 'Tester', c1: 0x335577, c2: 0xffffff, ch: 'c_star', bg: G.BACK[i % 6].id, seed });
const sane = () => { const j = JSON.stringify(G.S); assert.ok(!/NaN|null,null,null,null/.test(j.replace(/"kids":\[[^\]]*\]/g, '')), 'no NaN'); for (const k of ['coin', 'pre', 'inf', 'leg', 'men'] as const) assert.ok(Number.isFinite(G.D()[k]), k); for (const o of G.S.O) if (o.who >= 0) { assert.ok(G.live(o.who), `${o.kind} held by the dead`); assert.ok(G.S.P[o.who].off.includes(o.id)); } for (const p of G.people()) { if (p.sp >= 0) assert.equal(G.S.P[p.sp]?.sp, p.id, 'marriages are mutual'); assert.ok(p.sk.every(v => v >= 0 && v <= 100)); } };
for (const i of [2, 5]) test(`sixty years as a ${G.BACK[i].n.toLowerCase()}`, () => { start(i, 700 + i); for (let q = 0; q < 240 && !G.S.over; q++) { season(); if (q % 20 === 0) sane(); } drain(); if (!G.S.over) { assert.ok(G.D().done.length >= 6, 'goals ' + G.D().done.length); } });
