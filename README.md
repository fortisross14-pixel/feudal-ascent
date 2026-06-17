# Feudal Ascent

A narrative clicker / life-sim set in a feudal fantasy world. Phase 1 + 2 + 3 MVP.

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite shows (usually http://localhost:5173).

## What's playable

### Core loop (Phase 1)
- Take a job, click for 30s, earn money based on your stat.
- 6 personal actions per year, then end the year manually.
- localStorage save — auto-saves on every change. Reset button on Personal screen.

### Buildings & trade (Phase 2)
- Build buildings (gated by terrain + town type, multi-turn construction, and now expert status).
- Hire workers — they produce goods into your inventory each turn.
- Trade companies: Regional / National / International tiers. Hire traders or go yourself to other towns to sell at better prices.
- Local Market sale at home — usually a bad price for goods native to your terrain.

### Stats, expertise, family (Phase 3)
- **Training:** train any stat. Pick self-train (free, 25% success) or hire a tutor (paid, 60% success). Tutor cost scales with current stat level.
- **Expert progression:** working the same job 4× makes you an Expert. Each building requires Expert in the matching trade to construct.
- **Courting & marriage:** "Court a Local" adds a woman to your pool. Give gifts and dinners to raise her relationship. After 2 interactions and ≥60 relationship, propose. Marriage adds her stats to yours and brings a dowry.
- **Children:** try for a child with a living spouse. Educate each child in any of 5 stats (self or hired tutor). They come of age at 16.
- **Death by age:** starting at 50, you have a chance of dying each year-end (5% rising by 5% every 5 years, 100% at 80).
- **Death by action:** some jobs carry per-action death risk (fishing 1%, lumber/stonecutting 2%, mining 3%, guard 2%).
- **Succession:** on death, your oldest male child 16+ inherits everything material (money, buildings, traders, inventory) but starts with their own stats. If your only male heir is under 16, they inherit but rule under regency (no personal actions until 16). If no males exist, oldest daughter inherits (with same regency rule if under 16). No heir = dynasty ends.

## Tuning the game

All numbers live in `/src/data/`. Edit a JSON file, refresh the browser:

- `goods.json` — prices per terrain type
- `buildings.json` — produces, costs, levels, output, expert requirement (`requiredExpertJob`)
- `jobs.json` — primary stat, terrain restrictions, expert threshold, death risk
- `towns.json` — the world map (currently 6 towns in one kingdom)
- `trade.json` — trade tier costs, transport fees, trader wages
- `family.json` — training success rates and costs, courting rank profiles, marriage thresholds, child education, death curve, name lists
- `config.json` — global settings (actions per year, click window, starting stats)

## Action model

- **Personal actions** consume action slots (6/year).
- **Multi-turn personal tasks** (build, expand, open trade company, self-trip) lock you out of *other* personal actions until done. Delegation and worker management still work.
- **Delegated actions** (hire workers, dispatch traders, hire/fire traders) don't consume slots.
- **Regency:** an under-16 heir can't take any personal actions, but their buildings, traders, and inventory keep operating in the background.
- **End the year manually** — useful so you can delegate after exhausting personal slots.

## File structure

```
src/
  data/         JSON tuning files (edit freely)
  types/        TypeScript types
  state/        Game state hook + save/load
  components/   UI screens
  App.tsx       Top-level layout
  main.tsx      Entry point
  styles.css    All styling
```

## A quick first run

1. You start as an 18-year-old in Millbrook (river village), $50, low stats.
2. Take **Field Hand** 4 times to become an Expert Field Hand (you might die fishing instead — Field Hand has 0% risk, Fisherman 1%). You're earning ~$2-4 per session at strength 2.
3. Save up ~$180 and build a Farm (2 turns locked into construction).
4. Hire a worker. Now your farm produces 5 cereals/turn.
5. Cereals sell for $3 in Millbrook (river). You want them in Stoneford (mountain, $9).
6. Save up $500 + 1 action and open a Regional Trade Company.
7. Hire a trader for $50. Send them to Stoneford with your cereals.
8. Meanwhile, court a local. Give gifts and dinners. Marry, get a dowry, gain stats.
9. Have children. Educate them. Don't die before they turn 16.
