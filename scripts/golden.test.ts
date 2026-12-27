/** Real lives saved by older versions of the game must open, be playable for a season, and save again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as G from '../src/sim/game.ts';
import { nextCard } from '../src/sim/events.ts';
const dir = new URL('./golden/', import.meta.url);
for (const f of readdirSync(dir).filter(x => x.endsWith('.gz'))) test(`golden save ${f}`, () => {
  const s = JSON.parse(gunzipSync(readFileSync(new URL(f, dir))).toString()); G.load(s); const who = G.me().n, coin = G.D().coin; assert.ok(who); assert.ok(Number.isFinite(coin));
  for (let i = 0; i < 7; i++) { G.sleep('bed'); let c, n = 0; while ((c = nextCard()) && n++ < 40) c.card.ch[0].run(); if (G.S.over) break; }
  const d = JSON.parse(G.dump()); assert.equal(d.v, G.S.v); G.load(d); assert.ok(Number.isFinite(G.D().coin)); assert.ok(G.me().n);
});
