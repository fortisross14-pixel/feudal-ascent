/** Small scenes that open up as people come to like you, trust you, love you, or cannot stand you. Each happens once with each person. */
import { DAYS } from './defs.ts';
import { castAnchors } from './anchors.ts';
import { apart, chance, hash } from './rng.ts';
import { D, S, age, base, kin, live, maySpouse, me, mine, nearBy, people, topOff, type Person } from './game.ts';
export const MOM: { id: string; bit: number; ok: (p: Person) => boolean }[] = [
  { id: 'm_peace', bit: 16, ok: p => !!((p.vg ?? 0) & 8) && p.rel > 0 },
  { id: 'm_love', bit: 4, ok: p => p.love >= 60 && age(me()) >= 18 && age(p) >= 18 && maySpouse(me(), p) },
  { id: 'm_foe', bit: 8, ok: p => p.rel <= -40 && !topOff(p) && age(p) >= 18 },
  { id: 'm_part', bit: 2, ok: p => (p.tru ?? 0) >= 50 && p.rel > 15 && p.st < 2 && !topOff(p) && age(p) > 20 && age(p) < 60 && (D().shares ?? []).length < 5 },
  { id: 'm_pupil', bit: 32, ok: p => age(p) >= 12 && age(p) < 22 && p.rel >= 25 && Math.max(...me().sk) >= 55 && !D().pupil },
  { id: 'm_supper', bit: 1, ok: p => p.rel >= 45 && age(p) > 20 && p.st < 2 },
];
/** Once a night at most, and never two in the same few days. */
export function moments() { const d = D(); if (S.day % DAYS === 1 && !people().some(p => p.anc !== undefined)) castAnchors(); if (d.tut !== undefined || S.day - (d.lastMom ?? -9) < 3 || S.day % DAYS === 0 || age(me()) < 16) return; const L = nearBy().filter(p => !mine(p) && !kin(p) && p.id !== me().sp && live(p.id) && !d.caps.some(c => c.id === p.id)); apart(S.day * 3301 + S.me, () => { for (const m of MOM) { const p = L.filter(p => !((p.vg ?? 0) & m.bit) && m.ok(p)).sort((a, b) => hash(b.id, S.day) - hash(a.id, S.day))[0]; if (p && chance(0.6)) { p.vg = (p.vg ?? 0) | m.bit; d.lastMom = S.day; S.ev.push({ id: m.id, a: { p: p.id } }); return; } } }); }
/** Money that people you lent to bring back. */
export function owed() { const d = D(); for (const o of [...(d.owed ?? [])]) if (S.day >= o.d) { d.owed = d.owed!.filter(x => x !== o); const p = live(o.p); if (p) S.ev.push({ id: 'repaid', a: { p: p.id, c: o.c, ok: o.ok, skip: !o.ok && ((p.tru ?? 0) < 12 || hash(p.id, S.day) < 0.5) ? 1 : 0 } }); } }
export const bestOf = (p: Person) => { const m = me().sk; let b = 0; m.forEach((v, i) => { if (v > m[b]) b = i; }); void p; void base; return b; };
