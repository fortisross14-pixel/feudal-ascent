/** The slow road up: why people believe a family belongs where it stands, and what a crown asks before it will sit on a new head. */
import { KINGDOMS, OFF } from './defs.ts';
import { clamp } from './rng.ts';
import { S, SE, armyOf, base, claims, live, me, mettle, mine, myArmy, skill, warOf, type Office, type Person } from './game.ts';
/** Seasons until a new title is worth its full weight, seasons a great seat must have been in the family, the most that good deeds alone can do, and what the law, the great council and an army each ask before a crown. */
export const RIPE = 24, SEAT = 60, DEEDS = 25, CROWN = 70, COUNCIL = 50, WAR = 50, WARSEAT = 40, TRUCE = 24, GUARD = 240, FIELD = 1.7, WALLS = 2.4;
/** Seasons the family must have held any title before the next rung is within reach. */
export const RUNG: Record<string, number> = { count: 20, duke: 40 };
/** What people must think of you before a title can be yours. */
export const NEEDL: Record<string, number> = { baron: 8, count: 20, duke: 36, king: CROWN };
export const needL = (o: Office) => NEEDL[o.kind] ?? 0;
const ours = (o: Office) => { const p = live(o.who); return !!p && (p.id === S.me || mine(p)); }, great = (o: Office) => ['count', 'duke', 'king'].includes(o.kind);
const heldS = (o: Office) => S.D.held?.[o.id] ?? o.since;
/** A new lord is a stranger in a good coat. It passes, in about six years. */
export const ripe_ = (o: Office) => clamp(0.3 + (0.7 * (SE() - heldS(o))) / RIPE, 0.3, 1);
/** Every deed counts, and each one a little less than the last. */
export const deed = (n: number) => { const v = S.D.leg; S.D.leg = n < 0 ? Math.max(0, v + n) : Math.max(v, Math.min(DEEDS, v + n * Math.max(0.12, 1 - v / DEEDS))); };
export interface Part { k: string; n: string; v: number; d: string }
/** Where it all comes from, line by line. */
export function parts(p: Person = me()): Part[] {
  const o: Part[] = [], T = p.off.map(i => S.O[i]), L = T.filter(x => OFF[x.kind].her), add = (k: string, n: string, v: number, d: string) => { if (v > 0.4) o.push({ k, n, v, d }); };
  const top = [...L].sort((a, b) => OFF[b.kind].w - OFF[a.kind].w || heldS(a) - heldS(b))[0]; for (const x of L) { if (x !== top) continue; const r = ripe_(x), y = Math.max(1, Math.ceil(((1 - r) / 0.7) * RIPE / 4)); add(x.kind, `${OFF[x.kind].n[p.f ? 1 : 0]} of ${S.L[x.p].n}`, OFF[x.kind].leg * r, r >= 1 ? 'Nobody remembers it otherwise' : `Still new. Worth more every season, for ${y} more ${y === 1 ? 'year' : 'years'}`); }
  add('scroll', 'Other titles', Math.min(10, L.filter(x => x !== top).reduce((a, x) => a + OFF[x.kind].leg * 0.2 * ripe_(x), 0)), 'Only the greatest one counts in full');
  add('scroll', 'Offices', Math.min(12, T.filter(x => !OFF[x.kind].her).reduce((a, x) => a + OFF[x.kind].leg, 0)) + (p.sir ? 6 : 0), p.sir ? 'And a knight\'s spurs' : 'You serve, and people see it');
  add('family', 'Old family', Math.min(18, (S.D.gen - 1) * 4), 'Four for every generation before you'); const s = live(p.sp); add('ring', 'A noble marriage', s?.st === 2 ? 7 : 0, 'Your children will have it in their blood'); add('crown', 'A noble house', S.H[S.D.h].st === 2 ? 8 : 0, 'Your name is in the great book');
  add('heart', 'Good deeds', Math.min(DEEDS, S.D.leg), `Gifts, loans to a king, and just rule. ${DEEDS} at most`); add('claim', 'Royal and noble kin', Math.min(20, claims(p).filter(c => c.by === 'blood' || c.by === 'marriage').reduce((a, c) => a + c.s * 0.12, 0)), 'Claims by blood or marriage. Forged ones count for nothing'); return o;
}
/** Whether the family sits in a great seat now, and for how many seasons it has. */
export const seated = () => S.O.some(o => great(o) && ours(o)), seatS = () => (seated() ? Math.max(0, SE() - (S.D.seat ?? Math.min(...S.O.filter(o => great(o) && ours(o)).map(o => o.since)))) : 0);
/** Seasons the family has held any title at all. */
export const titledS = () => { const L = S.O.filter(o => OFF[o.kind].her && ours(o)); return L.length ? Math.max(0, SE() - (S.D.nob ?? Math.min(...L.map(o => o.since)))) : 0; };
const yr = (s: number) => { const n = Math.max(1, Math.ceil(s / 4)); return `${n} ${n === 1 ? 'year' : 'years'}`; };
/** One rung at a time: a count's family was a baron's first, and for a while. */
export const rungNo = (o: Office) => { const n = RUNG[o.kind], t = titledS(); return !n || t >= n ? '' : !t ? 'Your family needs a smaller title first' : `Hold your title ${yr(n - t)} more`; };
export interface Step { n: string; d: string; f: number; ok: boolean }
/** Everything a crown asks for, and how far along you are. */
export function crownRoad(g: number, c?: { by: string }): Step[] {
  const y = Math.floor(seatS() / 4); return [
    { n: 'A great seat in the family for fifteen years', d: seated() ? `A count or a duke. ${y} ${y === 1 ? 'year' : 'years'} so far, whoever of you holds it` : 'Somebody of yours must be a count or a duke', f: Math.min(1, seatS() / SEAT), ok: seatS() >= SEAT },
    { n: `Legitimacy ${CROWN}`, d: `You have ${g}. Titles, marriage and good deeds, given time`, f: Math.min(1, g / CROWN), ok: g >= CROWN },
    { n: 'A claim to this throne', d: c ? { blood: 'By blood', marriage: 'By marriage', forged: 'On paper. Do not hold it up to the light', promise: 'By promise' }[c.by]! : 'By blood or marriage. Counts and dukes can also have one written', f: c ? 1 : 0, ok: !!c }];
}
/** What stands behind a crown: a royal guard that never leaves, the men of every place in the realm, except those your family runs, and every lord you have not won over. A foreign war takes a third of them away. It is the same with nobody on the throne: the realm does not go home. */
export interface Host { realm: number; lords: number; yours: number; allies: number; held: number; free: number; war: string; cmd: number; first: number; second: number; b: number; a: number }
const lordsOf = (o: Office) => S.O.filter(x => x.k === o.k && ['count', 'duke'].includes(x.kind) && x.who >= 0 && x.who !== o.who && !ours(x));
export const allies = (o: Office) => (o.kind !== 'king' ? [] : lordsOf(o).filter(x => (live(x.who)?.rel ?? 0) >= 50));
export function hostOf(o: Office): Host {
  const held = new Set(S.O.filter(x => x.k === o.k && ours(x)).map(x => x.p)), W = warOf(o.k), men = (x: Office) => OFF[x.kind].men, w = W ? KINGDOMS[W.a === o.k ? W.d : W.a].n : '', cut = W ? 0.67 : 1;
  const all = armyOf(o.k), realm = Math.round(Math.max(armyOf(o.k, held), all / 2) * cut), lords = Math.round(loyal(o).reduce((a, x) => a + men(x), 0) * cut), al = Math.round(allies(o).reduce((a, x) => a + men(x) * 0.6, 0)), mar = S.O.find(x => x.kind === 'marshal' && x.k === o.k), cs = [o, mar].map(x => (x && live(x.who) && !ours(x) ? base(live(x.who)!, 'command') : 0)), b = realm + lords + GUARD, yours = myArmy();
  return { realm, lords, yours, allies: al, held: held.size, free: loyal(o).length, war: w, cmd: Math.max(55, ...cs), first: Math.round(b * 0.75), second: Math.round(b * 0.25), b, a: yours + al };
}
/** How the war looks from here, counting how well each side is led. The words are measured: see scripts/war.ts. */
export function warOdds(o: Office): { t: string; c: 'bad' | 'mid' | 'good'; f: number } { const h = hostOf(o), f = (h.a * mettle() * (0.55 + skill(me(), 'command') / 90)) / (h.b * (0.55 + h.cmd / 90)); return f < 0.6 ? { t: 'Hopeless', c: 'bad', f } : f < 0.8 ? { t: 'Very hard', c: 'bad', f } : f < 1.05 ? { t: 'Could go either way', c: 'mid', f } : { t: 'Within reach', c: 'good', f }; }
/** Why the law will not hear you yet. */
export const lawNo = (o: Office, g: number) => (o.kind === 'king' ? (seatS() < SEAT ? 'Your family has not sat high for fifteen years' : g < CROWN ? `Needs legitimacy ${CROWN}. You have ${g}` : '') : rungNo(o) || (g < needL(o) ? `Needs legitimacy ${needL(o)}. You have ${g}` : ''));
/** What would make the king weaker, or you stronger, in the order that helps most. */
export const warTips = (o: Office): [string, string, string][] => { const h = hostOf(o), L: [string, string, string][] = [['castle', h.held ? `${h.held} ${h.held === 1 ? 'place stays' : 'places stay'} at home` : 'Run more of his towns', h.held ? 'Your family runs them. Every other one sends him men' : 'A place your family runs sends him nobody. Half the realm always answers him']]; L.push(h.free ? ['handshake', `${h.free} ${h.free === 1 ? 'lord rides' : 'lords ride'} for the crown`, 'Become friends, and they stay home. Good friends ride with you'] : ['handshake', 'No lord rides for the crown', h.allies ? `Your friends bring you ${h.allies} men` : 'Make them good friends, and they ride with you']); L.push(h.war ? ['army', `At war with ${h.war}`, 'A third of his men are far away. Now is the time'] : ['army', 'His men are all at home', 'A war with a neighbour would take a third of them away']); return L; };
export const armsNo = (o: Office, g: number) => (o.kind !== 'king' ? rungNo(o) : SE() < (S.D.reb ?? -99) ? `The realm is watching you. ${yr(S.D.reb! - SE())} more` : !seated() ? 'Nobody follows a commoner against a king' : seatS() < WARSEAT ? `Your lords hardly know you. ${yr(WARSEAT - seatS())} more in your seat` : g < WAR ? `Too few would follow you. Needs legitimacy ${WAR}, you have ${g}` : '');
export const forgeCost = (o: Office) => ({ baron: 400, count: 1200, duke: 3500, king: 8000 })[o.kind as 'king'] ?? 400;
export const forgeNo = (o: Office) => (o.kind === 'king' ? (seated() ? '' : 'Only believed from a count or a duke') : rungNo(o));
/** Lords who would ride out for their king: all those you have not made friends of. */
export const loyal = (o: Office) => (o.kind !== 'king' ? [] : S.O.filter(x => x.k === o.k && ['count', 'duke'].includes(x.kind) && x.who >= 0 && x.who !== o.who && !ours(x) && (live(x.who)?.rel ?? 0) < 25));
export const councilNo = (o: Office, g: number) => (me().k !== o.k ? 'Not your kingdom' : !seated() ? 'Only a count\'s or a duke\'s family' : g < COUNCIL ? `Needs legitimacy ${COUNCIL}. You have ${g}` : '');
/** Once a season: remember since when. A life from before this rule keeps every title at its full weight. */
export function riseSeason() { const old = !S.D.held, H = (S.D.held ??= {}); for (const o of S.O) if (OFF[o.kind].her) { if (ours(o)) H[o.id] ??= old ? o.since - RIPE : o.since; else delete H[o.id]; } const G = S.O.filter(o => great(o) && ours(o)); if (G.length) S.D.seat ??= Math.min(...G.map(o => o.since)); else S.D.seat = undefined; const N = S.O.filter(o => OFF[o.kind].her && ours(o)); if (N.length) S.D.nob ??= Math.min(...N.map(o => o.since)) - (old ? RIPE : 0); else S.D.nob = undefined; }
export const realmN = (o: Office) => KINGDOMS[o.k].n;
