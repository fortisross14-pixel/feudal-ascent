/**
 * Where lives are kept. Every game on this web address shares one small box (localStorage, about 5 MB), and it fills up.
 * So lives go in the browser's database, which has room to spare. The small box is only a fallback, and is emptied of our things once the database has them.
 */
const DB = 'blood-crown', KV = 'kv', mem = new Map<string, string>(), pending = new Map<string, string | null>(); let db: IDBDatabase | null = null;
/** Told true when nothing at all can be written, false when it works again. */
export const kept = { bad: false, tell: (_bad: boolean) => {} };
const box = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, del: (k: string) => { try { localStorage.removeItem(k); } catch { /* closed box */ } }, put: (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const open = () => new Promise<IDBDatabase | null>(ok => {
  let late = false; const t = setTimeout(() => { late = true; ok(null); }, 4000), no = () => { clearTimeout(t); ok(null); };
  try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(KV); r.onerror = no; r.onsuccess = () => { const d = r.result; if (late) { d.close(); return; } clearTimeout(t); d.onversionchange = () => { d.close(); if (db === d) db = null; }; d.onclose = () => { if (db === d) db = null; }; ok(d); }; } catch { no(); }
});
const readAll = (d: IDBDatabase) => new Promise<Map<string, string> | null>(ok => { try { const m = new Map<string, string>(), r = d.transaction(KV).objectStore(KV).openCursor(); r.onerror = () => ok(null); r.onsuccess = () => { const c = r.result; if (!c) return ok(m); m.set(String(c.key), c.value); c.continue(); }; } catch { ok(null); } });
/** All or nothing, and true only once it is really written. */
async function commit(set: Map<string, string | null>): Promise<boolean> {
  for (let i = 0; i < 2; i++) {
    if (!db) db = await open(); const d = db; if (!d) continue;
    if (await new Promise<boolean>(ok => { try { const t = d.transaction(KV, 'readwrite'), s = t.objectStore(KV); t.oncomplete = () => ok(true); t.onabort = t.onerror = () => ok(false); for (const [k, v] of set) v === null ? s.delete(k) : s.put(v, k); } catch { ok(false); } })) return true;
    d.close(); if (db === d) db = null;
  }
  return false;
}
/** The newest word on each thing that is not safely written yet. */
async function write(k: string, v: string | null) {
  const ok = await commit(new Map([[k, v]])); if (pending.get(k) !== v) return; let bad = false;
  if (ok) { box.del(k); pending.delete(k); } else if (v === null) { box.del(k); pending.delete(k); } else if (box.put(k, v)) pending.delete(k); else bad = true;
  if (bad !== kept.bad) { kept.bad = bad; kept.tell(bad); }
}
export const get = (k: string) => mem.get(k) ?? null;
/** Keep something, or null to throw it away. The database keeps writes in order, so nothing waits its turn. */
export function put(k: string, v: string | null) { if (v === null) mem.delete(k); else mem.set(k, v); pending.set(k, v); void write(k, v); }
/** Wait for every save on its way. True when all of it is safely kept. */
export async function settled(ms = 6000): Promise<boolean> { for (const t = Date.now(); pending.size && !kept.bad && Date.now() - t < ms; ) await new Promise(ok => setTimeout(ok, 40)); return !pending.size && !kept.bad; }
/** Leaving: the page may be gone before the database answers, so whatever is still on its way is also noted in the small box, which is instant. */
export function parting() { for (const [k, v] of pending) if (v === null) box.del(k); else box.put(k, v); }
const whole = (s: string) => { try { return !!JSON.parse(s); } catch { return false; } };
/** Read everything once at the start, and move in whatever an earlier version left in the small box. */
export async function ready(keys: string[]): Promise<void> {
  let all: Map<string, string> | null = null; for (let i = 0; i < 2 && !all; i++) { db ??= await open(); if (db) all = await readAll(db); }
  for (const [k, v] of all ?? []) mem.set(k, v);
  // Anything in the small box is newer: it is cleared each time the database takes a save.
  const move = new Map<string, string>(); for (const k of keys) { const v = box.get(k); if (v && whole(v)) { const was = mem.get(k); if (was && was !== v && !k.endsWith('-old') && !box.get(`${k}-old`)) move.set(`${k}-old`, was); move.set(k, v); } }
  for (const [k, v] of move) mem.set(k, v); if (move.size && all && (await commit(move))) for (const k of move.keys()) box.del(k);
}
