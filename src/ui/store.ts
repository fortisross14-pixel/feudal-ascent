/**
 * Where lives are kept. Every game on this web address shares one small box (localStorage, about 5 MB), and it fills up.
 * So lives go in the browser's database, which has room to spare. The small box is only a fallback, and is emptied of our things once the database has them.
 * Every save carries a number of its own, the time and a checksum, so a damaged one is noticed, and a window left open since yesterday cannot write over a newer life.
 */
const DB = 'blood-crown', KV = 'kv', SPARE = 'bc-lives', mem = new Map<string, string>(), pending = new Map<string, string | null>(), own = new Map<string, Set<string>>(), WAIT = 5000; let db: IDBDatabase | null = null, count = 0;
const me = Math.random().toString(36).slice(2, 8);
/** What the interface needs to know: tell(true) when nothing at all can be written, false when it works again; clash when this window is behind. */
export const kept = { bad: false, slow: false, at: 0, tell: (_bad: boolean) => {}, clash: (_k: string) => {} };
const box = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, del: (k: string) => { try { localStorage.removeItem(k); } catch { /* closed box */ } }, put: (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
// ── the wrapping
const sum = (s: string) => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return ((a >>> 0) * 1048576 + (b >>> 12)).toString(36); };
const HEAD = /^\{"_m":\["([^"]*)",(\d+),"([^"]*)"\](,|\})/;
export const seal = (json: string, at = Date.now()) => { const rest = json.slice(1), id = `${at.toString(36)}.${me}.${count++}`; return `{"_m":["${id}",${at},"${sum(rest)}"]${rest === '}' ? '}' : ',' + rest}`; };
export interface Kept { json: string; rev: string; at: number; ok: boolean; gone: boolean }
/** Take a save out of its wrapping. Saves from before version 3 have none. */
export function unseal(s: string): Kept {
  const m = HEAD.exec(s); if (!m) { let ok = false; try { ok = !!JSON.parse(s); } catch { /* damaged */ } return { json: s, rev: 'old' + sum(s), at: 0, ok, gone: false }; }
  const rest = m[4] === '}' ? '}' : s.slice(m[0].length); return { json: '{' + rest, rev: m[1], at: +m[2], ok: sum(rest) === m[3], gone: rest.startsWith('"gone":1}') };
}
const GONE = '{"gone":1}', known = (k: string) => { let s = own.get(k); if (!s) own.set(k, (s = new Set())); return s; };
/** Nothing may hang for ever: after a tablet has slept, a database can stop answering without saying so. */
const timed = <T>(f: (ok: (v: T) => void) => void, late: T, ms = WAIT) => new Promise<T>(ok => { const t = setTimeout(() => ok(late), ms); f(v => { clearTimeout(t); ok(v); }); });
const LATE = Symbol('late');
const open = () => { let late = false; return timed<IDBDatabase | null | typeof LATE>(ok => {
  try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(KV); r.onerror = () => ok(null); r.onsuccess = () => { const d = r.result; if (late) { d.close(); return; } d.onversionchange = () => { d.close(); if (db === d) db = null; }; d.onclose = () => { if (db === d) db = null; }; ok(d); }; } catch { ok(null); }
}, LATE).then(v => { if (v === LATE) { late = true; kept.slow = true; return null; } if (v) kept.slow = false; return v as IDBDatabase | null; }); };
const drop = (d: IDBDatabase) => { try { d.close(); } catch { /* gone already */ } if (db === d) db = null; };
const readAll = (d: IDBDatabase) => timed<Map<string, string> | null>(ok => { try { const m = new Map<string, string>(), r = d.transaction(KV).objectStore(KV).openCursor(); r.onerror = () => ok(null); r.onsuccess = () => { const c = r.result; if (!c) return ok(m); m.set(String(c.key), c.value); c.continue(); }; } catch { ok(null); } }, null);
const readOne = (d: IDBDatabase, k: string) => timed<string | null | undefined>(ok => { try { const r = d.transaction(KV).objectStore(KV).get(k); r.onerror = () => ok(undefined); r.onsuccess = () => ok(r.result ?? null); } catch { ok(undefined); } }, undefined);
/** All or nothing, and 'ok' only once it is really written. The look at what is there and the writing are one step, so no other window can slip in between. */
async function commit(set: Map<string, string>): Promise<'ok' | 'bad' | 'clash'> {
  for (let i = 0; i < 2; i++) {
    if (!db) db = await open(); const d = db; if (!d) continue; let clash = false;
    const ok = await timed<boolean>(ok => { try { const t = d.transaction(KV, 'readwrite'), s = t.objectStore(KV); t.oncomplete = () => ok(true); t.onabort = t.onerror = () => ok(false); for (const [k, v] of set) { const r = s.get(k); r.onsuccess = () => { const was = r.result as string | undefined; if (was !== undefined && !known(k).has(unseal(was).rev)) { clash = true; try { t.abort(); } catch { /* aborted already */ } return; } if (!clash) s.put(v, k); }; } } catch { ok(false); } }, false);
    if (ok) return 'ok'; if (clash) return 'clash'; drop(d);
  }
  return 'bad';
}
let spared = new Map<string, number>();
/** A second copy, somewhere else in the browser, in case the database is ever emptied. */
async function spare(k: string, v: string, now = false) { if (k.endsWith('-old') || typeof caches === 'undefined' || (!now && Date.now() - (spared.get(k) ?? 0) < 60000)) return; spared.set(k, Date.now()); try { await (await caches.open(SPARE)).put(new Request(`./kept/${k}`), new Response(v)); } catch { /* only a second copy */ } }
const spares = async (keys: string[]) => { const m = new Map<string, string>(); if (typeof caches === 'undefined') return m; try { const c = await caches.open(SPARE); for (const k of keys) { const r = await c.match(new Request(`./kept/${k}`)); if (r) m.set(k, await r.text()); } } catch { /* none */ } return m; };
/** The newest word on each thing that is not safely written yet. */
async function write(k: string, v: string) {
  const r = await commit(new Map([[k, v]])); if (r === 'clash') { pending.delete(k); kept.clash(k); return; } if (r === 'ok') { kept.at = Date.now(); void spare(k, v); } if (pending.get(k) !== v) return; let bad = false;
  if (r === 'ok') { box.del(k); pending.delete(k); } else if (box.put(k, v)) { pending.delete(k); kept.at = Date.now(); } else bad = true;
  if (bad !== kept.bad) { kept.bad = bad; kept.tell(bad); }
}
export const get = (k: string) => { const v = mem.get(k); if (v === undefined) return null; const u = unseal(v); return u.gone || !u.ok ? null : u.json; };
/** True when something is there but cannot be trusted. */
export const broken = (k: string) => { const v = mem.get(k); return v !== undefined && !unseal(v).ok; };
export const when = (k: string) => { const v = mem.get(k); return v === undefined ? 0 : unseal(v).at; };
/** Keep something, or null to throw it away. A thing thrown away leaves a mark, so an old window cannot bring it back. */
export function put(k: string, json: string | null) { const v = seal(json ?? GONE); known(k).add(unseal(v).rev); mem.set(k, v); pending.set(k, v); if (json === null) { spared.delete(k); } void write(k, v); if (json === null) void spare(k, v, true); }
/** Wait for every save on its way. True when all of it is safely kept. */
export async function settled(ms = 12000): Promise<boolean> { for (const t = Date.now(); pending.size && !kept.bad && Date.now() - t < ms; ) await new Promise(ok => setTimeout(ok, 40)); return !pending.size && !kept.bad; }
/** Read a save back from where it is kept, and see that it is the one we wrote. */
export async function verify(k: string): Promise<boolean> { if (!(await settled())) return false; db ??= await open(); const v = db ? await readOne(db, k) : box.get(k); return !!v && v === mem.get(k) && unseal(v).ok; }
/** Has another window gone on with this life since we last looked? */
export async function behind(k: string): Promise<boolean> { if (pending.size) return false; db ??= await open(); const d = db; if (!d) return false; const v = await readOne(d, k); if (v === undefined) { drop(d); return false; } return v !== null && !known(k).has(unseal(v).rev); }
/** Leaving: the page may be gone before the database answers, so whatever is still on its way is also noted in the small box, which is instant. */
export function parting() { for (const [k, v] of pending) box.put(k, v!); for (const [k, v] of mem) if (!pending.has(k) && Date.now() - (spared.get(k) ?? Infinity) > 5000) void spare(k, v, true); }
/** Read everything once at the start, and move in whatever an earlier version, or a hurried goodbye, left in the small box. False while the database has not answered. */
export async function ready(keys: string[]): Promise<boolean> {
  let all: Map<string, string> | null = null; for (let i = 0; i < 2 && !all; i++) { db ??= await open(); if (db) { all = await readAll(db); if (!all) { drop(db); kept.slow = true; } } } if (!all && kept.slow) { if (keys.some(k => box.get(k))) kept.slow = false; else return false; } kept.slow = false;
  for (const [k, v] of all ?? []) { mem.set(k, v); known(k).add(unseal(v).rev); }
  const move = new Map<string, string>(); if (!all?.size) for (const [k, v] of await spares(keys)) if (unseal(v).ok) move.set(k, v);
  for (const k of keys) { const v = box.get(k); if (!v) continue; const u = unseal(v), w = move.get(k) ?? mem.get(k), was = w === undefined ? null : unseal(w); if (!u.ok || (was && was.ok && u.at < was.at) || was?.rev === u.rev) { if (all && was?.ok) box.del(k); continue; } if (was && was.ok && !was.gone && !k.endsWith('-old') && !box.get(`${k}-old`) && keys.includes(`${k}-old`)) move.set(`${k}-old`, w!); move.set(k, v); }
  for (const [k, v] of move) { mem.set(k, v); known(k).add(unseal(v).rev); } if (move.size && all && (await commit(move)) === 'ok') for (const k of move.keys()) box.del(k); kept.at = Math.max(0, ...[...mem.values()].map(v => unseal(v).at)); return true;
}
