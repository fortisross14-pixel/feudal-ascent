/** Small helpers for building the interface. */
import { icon, ICONS } from './icons.gen.ts';
import { snd } from '../audio.ts';
export type Kid = Node | string | number | null | undefined | false | Kid[];
type Attrs = { tap?: (e: Event) => void; html?: string; css?: string; no?: string | boolean; quiet?: 1; [k: string]: any };
const isA = (x: any): x is Attrs => !!x && typeof x === 'object' && !(x instanceof Node) && !Array.isArray(x);
const put = (e: Node, k: Kid) => { if (k === null || k === undefined || k === false) return; if (Array.isArray(k)) k.forEach(x => put(e, x)); else e.appendChild(k instanceof Node ? k : document.createTextNode(String(k))); };
/** h('button.big', {tap}, 'text', child) */
export function h(sel: string, a?: Attrs | Kid, ...kids: Kid[]): HTMLElement {
  const [tag, ...cls] = sel.split('.'), [t, id] = tag.split('#'), e = document.createElement(t || 'div'); if (id) e.id = id; if (cls.length) e.className = cls.join(' ').trim(); if (t === 'button') (e as HTMLButtonElement).type = 'button';
  if (isA(a)) { for (const [k, v] of Object.entries(a)) { if (v === undefined || v === false) continue; if (k === 'tap') e.addEventListener('click', ev => { if ((e as HTMLButtonElement).getAttribute('aria-disabled') === 'true') { snd.play('no'); return; } if (!a.quiet) snd.play('tap'); v(ev); }); else if (k === 'html') e.innerHTML = v; else if (k === 'css') e.style.cssText = v; else if (k === 'no') { if (v) e.setAttribute('aria-disabled', 'true'); } else if (k !== 'quiet') e.setAttribute(k, v === true ? '' : String(v)); } } else put(e, a); put(e, kids); return e;
}
export const ic = (n: string, cls = '') => { const s = h('span.ic' + (cls ? '.' + cls : '')); s.innerHTML = icon(n); return s; };
export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
export const crest = (H: { c1: number; c2: number; ch: string }, cls = '') => h('span.crest' + (cls ? '.' + cls : ''), { html: `<svg viewBox="0 0 100 116"><path d="M5 5h90v52c0 29-22 43-45 54C27 100 5 86 5 57z" fill="${hex(H.c1)}" stroke="${hex(H.c2)}" stroke-width="5"/><svg x="21" y="17" width="58" height="58" viewBox="0 0 512 512" fill="${hex(H.c2)}">${ICONS[H.ch]?.startsWith('<') ? ICONS[H.ch] : `<path d="${ICONS[H.ch] ?? ''}"/>`}</svg></svg>` });
export const bar = (f: number, cls = '') => h('span.bar' + (cls ? '.' + cls : ''), h('i', { css: `width:${Math.max(0, Math.min(1, f)) * 100}%` }));
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
