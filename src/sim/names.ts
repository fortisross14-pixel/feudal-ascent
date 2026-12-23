import { pick } from './rng.ts';
const J = (a: string, b: string) => { const o: string[] = []; for (const x of a.split(' ')) for (const y of b.split(' ')) o.push(x + y); return o; };
/** Sounds that people from the real world already answer to. */
const REAL = new Set('Belora Marella Selora Tamora Marissa Callan Merrel Halsen Torben Orlan Kelda Dagny Dagra Randa Valaro Marisca Solara Talora Beletta Amessa Osber Kalva Sylva Skaran Marinde Celora Livora'.split(' '));
const L = (a: string[]) => a.filter(x => !REAL.has(x));
/** Given names by kingdom: [men, women]. */
export const GIVEN: [string[], string[]][] = [
  [L(J('Hal Tor Or Fen Jor Kes Dun Wen Os Gar Bre Cal Per Tam Ul Mer', 'brec vane lec war rim stel dan low sen trick rel moth')), L(J('Mir Sel Wen Bris Tis Lor Cer Dal Fa Hes Im Jes Nel Ros', 'eth unne isel ova ylla adra ewyn uvia amar orrel'))],
  [L(J('Skar Vorg Drun Hak Krel Thrum Brok Ulv Rost Varn Hrol Keld Morg Tyrk', 'ven ik ar og eth und an orn usk ald')), L(J('Syl Vey Hrun Ysk Kal Dag Ran Tov Ilk Sva Mor Eld', 'va ny ka ra ja lind ume rit ske enn'))],
  [L(J('Cas Ver Li Dor Mar Ser Tel Val Aur Bel Fi Or Pel Rin Zan', 'avio imar orel ustio ezar ilio onte aro eno isco ando')), L(J('Cel Vi Liv Ser Mar Or Bel Dam Fiar Nev Sol Tal Zel Am', 'anza etta isca ora enne avia inde essa omi ulla'))],
];
export const FAMILY: string[][] = [
  J('Thorn Ash Bracken Hollow Oaken Fair Long Marsh Wren Stag Mill Amber Hazel Elder Rook Barley', 'mark well mere hurl den acre wold ley'),
  J('Varn Skold Hroth Kald Drak Ysmer Jarn Stor Vind Frost Grim Ulfen Rask Holm', 'gard reth vik mar stad holt brand sund'),
  J('Val Monte Cor Bella Sar Ver Al Tor Mira Cal Ser Or', 'corsa brusa vante zano dessa rento mora lucca vesta tiri'),
];
export const given = (k: number, f: boolean) => pick(GIVEN[k][f ? 1 : 0]);
