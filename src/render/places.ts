/** What each of the 36 places looks like: its streets, its colours, its houses, and the thing you remember it by. */
export interface Face { /** street plan, 0 to 2 */ lay: number; wall: number[]; roof: number[]; hs: string; /** what stands on the square, and how big */ mark: string; k?: number; /** odds and ends by the road */ bits: string; /** what grows in the fields */ crop?: string; /** trees nearby; the land decides if empty */ wood?: string; pave?: number; beast?: string }
const F = (lay: number, wall: number[], roof: number[], hs: string, mark: string, bits: string, o: Partial<Face> = {}): Face => ({ lay, wall, roof, hs, mark, bits, ...o });
/** In map order, the same as PLACES. */
export const FACES: Face[] = [
  // ── Orrendal: timber, tile and old oaks
  F(0, [0xf4e4c4, 0xf0d8b0, 0xe8dcc8], [0xa8503a, 0xb8603e, 0x98483a], 'house2 house6 house1 house3', 'statue', 'p_stores b_cart p_pot p_bench', { k: 1.15 }), // Aldermere
  F(1, [0xeee0b0, 0xdcd8c0, 0xf2e8d0], [0x55708a, 0x486078, 0x66788a], 'house6 house6 house2', 'belfry', 'p_bench p_pot p_stores b_shrine', { pave: 0xa8acb0 }), // Harrowick
  F(0, [0xf4f0e8, 0xcfe0e4, 0xe8e4d4], [0x5f8a98, 0x7898a0, 0x4f7484], 'house2 house3 house1', 'light', 'b_boat b_icerack p_stores b_boat'), // Port Linnow
  F(1, [0xe0b878, 0xd8a868, 0xeac890], [0x7a4a2c, 0x8a5a34, 0x6a4028], 'house3 house1 cottage', 'maypole', 'b_hay b_cart p_stores b_timberpile', { beast: 'cow' }), // Oxbarrow
  F(2, [0xd8dcc0, 0xc8d0b0, 0xe4e0c8], [0x5a7a48, 0x6a8650, 0x4a6a44], 'house3 house2 house2', 'shrine', 'b_icerack n_reed n_reed b_boat', { wood: 'n_birch n_oak1 n_birch n_bush', k: 1.5 }), // Fennbridge
  F(0, [0xf2e6cc, 0xeadcc0], [0x8a3a48, 0x7a3440], 'house2 house1', 'belfry', 'p_stores b_banner p_bench'), // Castle Merrow
  F(1, [0xd8c4a0, 0xc8b490], [0x6a4a34, 0x5c4030], 'house1 cottage', 'timberpile', 'b_hay p_bench b_timberpile n_log', { wood: 'n_oak0 n_pine1 n_oak2 n_pine0' }), // Hartsfell
  F(0, [0xeee8dc, 0xe4dccc], [0x6a7a58, 0x788864], 'house1 cottage', 'arbour', 'b_hives b_shrine p_bench', { crop: 'fieldg fieldg vines', wood: 'n_fruit n_oak1 n_birch n_fruit' }), // Quietwater Abbey
  F(0, [0xf0dcb0, 0xe8cc98], [0xc89a48, 0xb8883c], 'cottage house3', 'maypole', 'b_hay b_cart p_stores', { crop: 'field field field' }), // Barleyhythe
  F(1, [0xe8e4d8, 0xdcd4c4], [0x8a8468, 0x787458], 'cottage house1', 'stones', 'b_hay b_stump p_pot', { crop: 'field fieldg', beast: 'sheep' }), // Wrenfold
  F(0, [0xb8a898, 0xa89888], [0x5a4a44, 0x4c4040], 'cottage house3', 'kiln', 'b_timberpile b_cart n_rock b_timberpile'), // Coldpick
  F(0, [0xc8bca8, 0xb8ac98], [0x5a5a5c, 0x4e4e54], 'house2 cottage', 'stocks', 'p_stores b_timberpile b_hay', { k: 1.2 }), // Greywarden
  // ── Vhalmoor: turf, dark slate and black pines
  F(2, [0xd4d0c8, 0xc4c4c4, 0xb8bcc4], [0x34485e, 0x40566c, 0x2c3c50], 'house6 house4 house2', 'totem', 'b_shrine b_timberpile p_stores p_bench', { k: 1.7, pave: 0x7e828c }), // Kaldrun
  F(0, [0xd8d0e0, 0xc8c0d4, 0xe0dcd8], [0x5a4a78, 0x6a5a88, 0x4a3e66], 'house6 house2 house6', 'stones', 'b_shrine p_bench p_pot', { pave: 0x8a86a0 }), // Ysgarn
  F(1, [0xa8483c, 0xc8a050, 0xe8e4dc, 0x4f7088], [0x3e4650, 0x4a525c], 'house3 house4 house1', 'light', 'b_icerack b_boat b_icerack b_boat'), // Rimehaven
  F(0, [0xb85a40, 0xd0a058, 0xa84c3c], [0x3c4450, 0x4c5258], 'house3 house4 house1', 'totem', 'b_timberpile b_hay p_stores', { beast: 'sheep', k: 1.3 }), // Stennick
  F(2, [0xe8c0b8, 0xf0dcc8, 0xd8b0b0], [0x6e4458, 0x7e5064], 'house2 house3 house6', 'maypole', 'p_pot p_bench p_stores b_shrine'), // Dunhollow
  F(1, [0xb0aca8, 0xa09c9c], [0x2c343e, 0x363e4a], 'house4 cottage', 'totem', 'b_timberpile p_stores b_shrine', { k: 1.6 }), // Vargrim Keep
  F(0, [0x9a98a0, 0x8a8892], [0x24262e, 0x30323c], 'house4 house2', 'stones', 'n_rock n_log b_stump b_timberpile'), // Ravensholt
  F(1, [0xf0f0f4, 0xe4e8f0], [0x6a88b0, 0x5a78a0], 'house1 house4', 'shrine', 'b_shrine b_hives b_shrine', { crop: 'fieldg fieldg', k: 1.7 }), // Whitecandle Abbey
  F(2, [0x8a6a50, 0x9a7858], [0x4a6a40, 0x567848], 'house4 house4 cottage', 'icerack', 'b_icerack b_timberpile n_log b_boat', { crop: 'fieldg field', k: 1.3 }), // Tarnby
  F(1, [0x7a5a44, 0x8c6a4c], [0x4c5a3c, 0x5a6a44], 'house4 cottage', 'totem', 'b_timberpile b_stump n_log', { crop: 'field fieldg' }), // Elkstead
  F(1, [0x8898a8, 0x788898], [0x3c4c60, 0x465a70], 'house4 cottage', 'kiln', 'n_rock b_cart n_rock b_timberpile', { k: 0.9 }), // Deepvein
  F(1, [0x8a8080, 0x7a7074], [0x5a2e2a, 0x4c2826], 'house4 house2', 'stocks', 'b_timberpile p_stores n_rock', { k: 1.2 }), // Ironmaw
  // ── Tessarine: plaster, palms and awnings
  F(1, [0xfcf6ea, 0xf4e4d0, 0xf0ece4], [0x2f8a86, 0x3a9a94, 0x267874], 'house5 house5 house2', 'arbour', 'p_pot p_pot b_shrine p_bench', { wood: 'n_palm n_cypress n_fruit n_palm', pave: 0xe2d2b0, k: 1.15 }), // Serravane
  F(2, [0xe8a890, 0xf0c0a4, 0xe09a84], [0xb0583c, 0xc06a48], 'house5 house6 house5', 'belfry', 'p_pot p_bench p_pot p_stores', { wood: 'n_cypress n_cypress n_fruit n_palm', pave: 0xd8b890 }), // Corvessa
  F(0, [0xfaf4e4, 0xf4dca8, 0xa8d0d0], [0x2c7ea0, 0x3a8cae], 'house5 house5 house3', 'light', 'b_boat p_stores p_pot b_icerack', { wood: 'n_palm n_palm n_palm n_bush' }), // Maristel
  F(1, [0xf0e8c8, 0xe4dcb0, 0xf8f0dc], [0x9a8a3c, 0x8a7c34], 'house5 house3 house5', 'arbour', 'p_pot b_kiln p_stores p_pot', { wood: 'n_fruit n_cypress n_fruit n_fruit' }), // Olivane
  F(2, [0xc4e0e4, 0xf4f0e8, 0xa8c8d8], [0x3a6aa0, 0x4a7ab0], 'house5 house2 house5', 'kiln', 'b_kiln p_pot p_pot p_stores', { wood: 'n_cypress n_palm n_fruit n_cypress', k: 1.15 }), // Pellaro
  F(0, [0xf8ecc8, 0xf0dca8], [0xc89228, 0xb8821c], 'house5 house2', 'statue', 'p_pot p_bench p_pot', { wood: 'n_cypress n_cypress n_palm n_fruit' }), // Castel Auric
  F(1, [0xf8c878, 0xf4b868], [0xd06a28, 0xc05a20], 'house5 cottage', 'arbour', 'p_pot p_stores p_pot', { wood: 'n_fruit n_fruit n_palm n_fruit' }), // Sunspire
  F(0, [0xfaf4e8, 0xf0e8d8], [0x2f8a86, 0x43988e], 'house5 house1', 'belfry', 'b_hives p_pot b_shrine', { crop: 'vines fieldg', k: 1.25, wood: 'n_cypress n_cypress n_fruit n_cypress' }), // Abbey of the Long Bell
  F(2, [0xf0d8c0, 0xe4c4a8], [0x8a3448, 0x9a4054], 'house5 cottage house5', 'arbour', 'p_stores b_cart p_pot', { crop: 'vines vines vines', wood: 'n_cypress n_fruit n_cypress n_fruit' }), // Vinora
  F(1, [0xfaf8f4, 0xf0ece4], [0x9ab0b8, 0x88a0ac], 'cottage house5', 'cote', 'b_hay p_pot b_hives', { crop: 'field vines', wood: 'n_fruit n_oak2 n_palm n_cypress' }), // Dovecote
  F(0, [0xf4d8d0, 0xe8c4bc], [0xc07a78, 0xb06a6a], 'house5 cottage', 'salt', 'b_salt p_stores b_cart', { wood: 'n_palm n_bush n_palm n_palm', k: 0.8 }), // Saltrake
  F(1, [0xb8503c, 0xc86048], [0x7a2c24, 0x6a2620], 'house5 house2', 'stocks', 'p_stores p_pot b_timberpile', { wood: 'n_palm n_cypress n_palm n_pine1', k: 1.2 }), // Redgate
];
