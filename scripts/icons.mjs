// Generates src/ui/icons.gen.ts from @iconify-json/game-icons.
// Icons by game-icons.net (CC BY 3.0). Run: node scripts/icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const set = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@iconify-json/game-icons/icons.json'), 'utf8'));

// ourName:game-icons-name, grouped by use. A trailing @deg rotates the icon.
const MAP = `
# skills
sword:broadsword riding:cavalry command:rally-the-troops crafting:anvil-impact farming:plow commerce:trade diplomacy:shaking-hands admin:stamper intrigue:cloak-dagger scholarship:graduate-cap medicine:caduceus faith:prayer
# attributes
wealth:cash prestige:laurel-crown influence:puppet skills:skills legitimacy:wax-seal authority:gavel strength:biceps charm:charm defence:checked-shield health:heart-plus
# nav/ui
map:treasure-map person:character family:family-tree home:house realm:globe chronicle:book-cover menu:hamburger-menu sound:speaker soundoff:speaker-off music:musical-notes save:save install:cloud-download close:health-normal@45 back:previous-button forward:next-button play:play-button pause:pause-button calendar:calendar travel:walking-boot news:newspaper star:round-star check:check-mark cross:cancel lock:padlock gift:present talk:conversation fist:fist heart:hearts ring:big-diamond-ring baby:baby-face skull:death-skull tomb:tombstone dice:rolling-dices plus:health-normal move:move trash:trash-can update:cycle up:up-card search:magnifying-glass flag:flying-flag crown:crown coin:two-coins bag:swap-bag scroll:scroll-unfurled quill:quill-ink bell:ringing-bell warning:hazard-sign hourglass:hourglass key:key chain:crossed-chains eye:eyeball handshake:shaking-hands spy:spy debt:receive-money
# seasons
spring:sprout summer:sun autumn:maple-leaf winter:snowflake-1
# places
city:elven-castle town:village castle:castle abbey:church village:huts-village port:harbor-dock mine:gold-mine fortress:military-fort
# buildings
market:shop tavern:beer-stein smithy:anvil workshop:hammer-nails tailor:sewing-needle hall:viking-longhouse bank:coins-pile guild:vertical-banner chapel:holy-symbol cathedral:viking-church library:bookshelf infirmary:hospital-cross barracks:barracks yard:wooden-fence stables:stable keep:stone-tower palace:indian-palace farm:barn mill:windmill docks:wooden-pier warehouse:wooden-crate adit:mine-wagon smelter:furnace manor:family-house lists:knight-banner house:house garden:fruit-tree well:well gate:medieval-gate
# goods
grain:grain-bundle wool:wool timber:log iron:metal-bar bricks:brick-pile planks:planks chair:wooden-chair lot:wooden-sign field:field shed:barn cloth:rolled-cloth tools:toolbox wine:grapes salt:salt-shaker fish:salmon books:book-pile spice:powder-bag herbs:herbs-bundle
# rooms
hearth:fireplace bed:bed nursery:baby-bottle kitchen:cauldron dining:knife-fork study:desk bench:park-bench shrine:shinto-shrine stable:horse-head training:target-dummy guard:guards jail:prisoner store:barrel herbgarden:sprout vault:locked-chest greathall:round-table guest:person-in-bed servants:broom tower:watchtower
# gear slots
head:closed-barbute body:breastplate cloak:cape weapon:sword-brandish shield:shield horse:horse-head
# offices
king:throne-king duke:crenel-crown count:jewel-crown baron:queen-crown mayor:medal abbot:hood bishop:pope-crown marshal:baton captain:captain-hat-profile chancellor:scroll-quill guildmaster:hammer-drop knight:mounted-knight priest:pope-crown
# battle
strike:sword-slice guard:guards feint:domino-mask joust:mounted-knight charge:charging-bull wall:stone-wall flank:divert volley:arrow-cluster wound:bleeding-wound victory:trophy army:pikeman battle:crossed-swords hammer:flat-hammer chest:locked-chest rain:raining build:hammer-nails
# house charges
c_tower:stone-tower c_stag:stag-head c_wolf:wolf-head c_bear:bear-head c_raven:raven c_lion:lion c_boar:boar c_fish:flying-trout c_oak:oak c_wheat:wheat c_sun:sun c_moon:moon c_star:polar-star c_rose:rose c_key:key c_anchor:anchor c_hammer:claw-hammer c_swords:crossed-swords c_horse:horse-head c_serpent:snake
# objects
i_straw:skimmer-hat i_hood:hood i_cap:phrygian-cap i_dress:large-dress i_robe:robe i_cape:cape i_scythe:scythe i_hammer:warhammer i_saw:hand-saw i_shears:shears i_pick:war-pick i_ledger:notebook i_mortar:pestle-mortar i_book:book-cover c_scales:scales i_lute:harp i_brush:comb i_compass:compass i_lockpick:lockpicks i_whet:stone-block i_horn:hunting-horn i_beads:prayer-beads i_neck1:primitive-necklace i_neck2:feather-necklace i_neck3:pearl-necklace i_neck4:emerald-necklace i_belt:belt-buckles i_gloves:gloves i_ribbon:ribbon i_medal:medal i_fang:fangs i_ring:ring i_pend:gem-pendant i_crystal:crystal-cluster
i_apple:shiny-apple i_bread:bread i_cheese:cheese-wedge i_eggs:big-egg i_sausage:sausage i_pie:pie-slice i_fish:fish-cooked i_berries:berries-bowl i_honey:honeypot i_cake:cake-slice i_jibe:lightning-shout i_map:medieval-village-01 i_beer:beer-bottle i_wine:wine-bottle i_tea:teapot i_bandage:bandage-roll i_tonic:standing-potion i_soap:soap i_flowers:flowers i_rose:rose i_comb:comb i_candle:candle-light i_mirror:mirror-mirror i_perfume:perfume-bottle i_spoon:spoon i_purse:swap-bag i_box:cardboard-box-closed i_chess:chess-knight i_doll:matryoshka-dolls i_top:spinning-top i_flute:flute i_pearl:oyster-pearl i_bird:dove i_amber:amber-mosquito i_scroll:tied-scroll i_tusk:ivory-tusks i_oil:olive i_orange:orange i_feather:feather
i_pour:beer-stein i_ore:ore i_herb1:mushroom i_herb2:vanilla-flower i_herb3:sprout i_herb4:cotton-flower i_herb5:maple-leaf i_herb6:daisy i_rat:rat i_cow:cow i_crow:raven i_mask:domino-mask
# fallback
unknown:perspective-dice-six-faces-random
`;

const FALLBACK = 'unknown';
const entries = new Map();
const missing = [];
for (const line of MAP.split('\n')) {
  if (!line || line.startsWith('#')) continue;
  for (const pair of line.split(/\s+/)) {
    const [name, ref] = pair.split(':');
    const [src, turn] = ref.split('@');
    const data = set.icons[src] ?? set.icons[set.aliases?.[src]?.parent];
    if (!data) { missing.push(pair); continue; }
    const body = data.body.replace(/ fill="currentColor"/g, '');
    // Single-path bodies are stored as the bare d string; anything else keeps its markup.
    const single = body.match(/^<path d="([^"]+)"\s*\/>$/);
    entries.set(name, turn ? `<g transform="rotate(${turn} 256 256)">${body}</g>` : single ? single[1] : body);
  }
}
if (missing.length) throw new Error(`Unknown game-icons names: ${missing.join(', ')}`);

const rows = [...entries].map(([n, v]) => `  ${n}: ${JSON.stringify(v)},`).join('\n');
writeFileSync(fileURLToPath(new URL('../src/ui/icons.gen.ts', import.meta.url)), `// Generated by scripts/icons.mjs. Do not edit.
// CREDITS: icons from game-icons.net, licensed CC BY 3.0.
export const ICONS: Record<string, string> = {
${rows}
};

export const icon = (n: string, cls = ''): string => {
  const v = Object.hasOwn(ICONS, n) ? ICONS[n] : ICONS.${FALLBACK};
  const body = v.startsWith('<') ? v : \`<path d="\${v}"/>\`;
  return \`<svg class="\${cls ? \`i \${cls}\` : 'i'}" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">\${body}</svg>\`;
};
`);
console.log(entries.size, 'icons');
