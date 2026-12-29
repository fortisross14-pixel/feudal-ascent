/** The ladder of each trade: what a job asks, what you have done, and which guild you belong to. */
import { BN, FAMS, JOBS, LVSK, LVT, RANKS, SI, SK, rankOf, type Bld, type Fam, type Job, type Need } from './defs.ts';
import { S, base, bldsOf, can, charm, keeperOf, like, lordOf, me, pay, say, strOf, trust, type Act, type Person, type R } from './game.ts';
/** One line of what a job asks. f: how far along, 0 to 1. */
export interface Ask { t: string; ok: boolean; f: number; how?: string }
export const shifts = (id: string) => S.D.jobs?.[id] ?? 0;
/** Shifts worked in a trade at a level or above. */
export const served = (fam: Fam, lv: number) => JOBS.reduce((a, j) => a + (j.fam === fam && j.lv >= lv ? shifts(j.id) : 0), 0);
export const inGuild = (fam: Fam) => !!S.D.guilds?.includes(fam);
export const GUILDB: Partial<Record<Fam, Bld[]>> = { smith: ['smithy'], wood: ['workshop'], tailor: ['tailor'], trade: ['guild', 'market'], dock: ['docks'] };
const of = (a: number, b: number) => Math.max(0, Math.min(1, a / b));
/** A letter of introduction stands in for being known. */
const known = (j: Job) => !!S.D.intro?.includes(j.id) || !!S.D.trained?.includes(j.fam);
function need(q: Need, j: Job, K: Person | undefined): Ask | null {
  const at = BN[j.b].toLowerCase(), who = K ? K.n : `the head of the ${at}`;
  switch (q.k) {
    case 'know': return K ? { t: `Be on good terms with ${who}`, ok: K.rel >= q.v || known(j), f: known(j) ? 1 : of(K.rel, q.v), how: `Friendship ${Math.round(K.rel)} of ${q.v}. Talk to them at the ${at}` } : null;
    case 'trust': return K ? { t: `Have ${who}'s trust`, ok: (K.tru ?? 0) >= q.v || known(j), f: known(j) ? 1 : of(K.tru ?? 0, q.v), how: `Trust ${Math.round(K.tru ?? 0)} of ${q.v}. Work here and talk business` } : null;
    case 'charm': { const c = charm(me()); return { t: `Charm ${q.v}`, ok: c >= q.v, f: of(c, q.v), how: `Yours is ${c}. Better clothes help` }; }
    case 'str': { const c = strOf(me()); return { t: `Strength ${q.v}`, ok: c >= q.v, f: of(c, q.v), how: `Yours is ${c}. A weapon or belt helps` }; }
    case 'pre': return { t: `Prestige ${q.v}`, ok: S.D.pre >= q.v, f: of(S.D.pre, q.v), how: `Yours is ${Math.round(S.D.pre)}. Win fights, do favours, hold feasts` };
    case 'sk': { const v = base(me(), q.s); return { t: `${SK[q.s].n} ${q.v}`, ok: v >= q.v, f: of(v, q.v), how: `Yours is ${Math.floor(v)}. Take a lesson` }; }
    case 'own': { const ok = q.id.some(i => S.D.inv.includes(i)) || (q.id.includes('psalter') && Object.keys(S.D.bag ?? {}).some(i => i.startsWith('b_'))); return { t: `Own ${q.n}`, ok, f: ok ? 1 : 0, how: 'Look in the shops' }; }
    case 'horse': return { t: 'Own a horse', ok: !!S.D.eq.horse, f: S.D.eq.horse ? 1 : 0, how: 'Stables sell them' };
    case 'lord': { const L = lordOf(S.L[me().at]); return L && L.id !== S.me ? { t: `Be known to ${L.n}, who rules here`, ok: L.rel >= q.v || known(j), f: known(j) ? 1 : of(L.rel, q.v), how: `Friendship ${Math.round(L.rel)} of ${q.v}` } : null; }
    case 'guild': return { t: `Belong to the ${FAMS[j.fam].guild}`, ok: inGuild(j.fam), f: inGuild(j.fam) ? 1 : 0, how: `Ask at the ${GUILDB[j.fam]!.map(b => BN[b].toLowerCase()).join(' or ')}` };
  }
}
/** Everything a job asks of you, in the order it is worth doing. */
export function asks(j: Job): Ask[] {
  const o: Ask[] = [], K = keeperOf(j.b), v = base(me(), j.s);
  if (j.lv > 1) { const n = served(j.fam, j.lv - 1), w = LVT[j.lv], names = JOBS.filter(x => x.fam === j.fam && x.lv === j.lv - 1).map(x => x.n.toLowerCase()); o.push({ t: `${w} shifts as ${names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names.at(-1) : names[0]}`, ok: n >= w, f: of(n, w), how: `${Math.min(n, w)} of ${w} done` }, { t: `${SK[j.s].n}: ${RANKS[rankOf(LVSK[j.lv])]}`, ok: v >= LVSK[j.lv], f: of(v, LVSK[j.lv]), how: `${Math.floor(v)} of ${LVSK[j.lv]}. Work and lessons both help` }); }
  for (const q of j.need) { const a = need(q, j, K); if (a) o.push(a); } return o;
}
/** Once somebody has let you do a job, it stays open to you. */
export const open = (j: Job) => shifts(j.id) > 0 || asks(j).every(a => a.ok);
export const missing = (j: Job): string => { if (open(j)) return ''; const l = asks(j).filter(a => !a.ok); return `${l[0].t}${l.length > 1 ? `, and ${l.length - 1} more` : ''}`; };
/** The next rung of a trade, wherever it is. */
export const nextIn = (fam: Fam) => JOBS.filter(j => j.fam === fam && !open(j)).sort((a, b) => a.lv - b.lv)[0];
export const myLevel = (fam: Fam) => JOBS.reduce((a, j) => (j.fam === fam && shifts(j.id) ? Math.max(a, j.lv) : a), 0);
/** Give somebody the years they must already have put in, judging by their skill. Never enough for the fifth level: that one is always earned. */
export function credit() { const c: Record<string, number> = {}, m = me(), r = S.D.routine?.t === 'job' ? S.D.routine.id : undefined; for (const j of JOBS) if (j.lv < 4 && m.sk[SI[j.s]] >= LVSK[j.lv + 1]) c[j.id] = LVT[j.lv + 1]; if (r) c[r] = Math.max(1, c[r] ?? 0); S.D.jobs = c; }
/** Guilds take you in where their people work. */
export function guildActs(b: Bld): Act[] {
  const o: Act[] = []; for (const f of Object.keys(GUILDB) as Fam[]) { if (!GUILDB[f]!.includes(b) || inGuild(f) || (f === 'trade' && b === 'market' && bldsOf(me().at).includes('guild'))) continue; const F = FAMS[f], K = keeperOf(b), n = served(f, 1), c = F.fee!;
    o.push({ id: 'guild:' + f, n: `Join the ${F.guild}`, sub: 'Opens the master\'s work, and better company', ic: 'guild', cost: c, grp: 'Work', no: n < 5 ? `Work ${5 - n} more ${5 - n === 1 ? 'shift' : 'shifts'} in ${F.n.toLowerCase()} first` : K && K.rel < 20 ? `${K.n} must vouch for you: friendship ${Math.round(K.rel)} of 20` : can(c) ? undefined : `Needs ${c} crowns`, run: (): R => { pay(c); (S.D.guilds ??= []).push(f); if (K) { like(K, 6); trust(K, 8); } S.D.pre += 3; say(`You are sworn into the ${F.guild}.`, 'guildmaster', { me: 1, big: 1 }); return { t: `Welcome to the ${F.guild}`, i: 'guildmaster' }; } }); }
  return o;
}
