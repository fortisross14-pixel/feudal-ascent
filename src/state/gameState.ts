import { useState, useEffect, useCallback } from 'react';
import type {
  GameState,
  OwnedBuilding,
  PendingTask,
  TradeCompany,
  TradeTier,
  Trader,
  Stats,
  StatName,
  CourtedWoman,
  WomanRank,
  Child,
  Gender,
  Character,
} from '../types/game';
import buildingsData from '../data/buildings.json';
import townsData from '../data/towns.json';
import tradeData from '../data/trade.json';
import goodsData from '../data/goods.json';
import jobsData from '../data/jobs.json';
import familyData from '../data/family.json';
import config from '../data/config.json';
import { loadGame, saveGame } from './save';

const buildings = buildingsData as Record<string, any>;
const towns = townsData as Record<string, any>;
const goods = goodsData as Record<string, any>;
const jobs = jobsData as Record<string, any>;
const tiers = tradeData.tiers as Record<string, any>;
const family = familyData as any;

const STAT_NAMES: StatName[] = ['strength', 'intelligence', 'craftsmanship', 'combat', 'leadership'];

function emptyStats(): Stats {
  return { strength: 0, intelligence: 0, craftsmanship: 0, combat: 0, leadership: 0 };
}

function pickName(gender: Gender): string {
  const list = gender === 'female' ? family.names.female : family.names.male;
  return list[Math.floor(Math.random() * list.length)];
}

function rollInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function rollChance(percent: number): boolean {
  return Math.random() * 100 < percent;
}

function makeInitialState(): GameState {
  return {
    year: 1,
    actionsRemaining: config.actionsPerYear,
    character: {
      name: pickName('male'),
      gender: 'male',
      age: config.startingAge,
      money: config.startingMoney,
      stats: { ...config.startingStats },
      inventory: {},
      buildings: [],
      tradeCompanies: [],
      jobExperience: {},
      spouse: null,
      courtingPool: [],
      children: [],
      inRegency: false,
      generation: 1,
    },
    currentTownId: config.startingTownId,
    pendingTasks: [],
    log: ['Year 1 begins. You are an 18-year-old peasant in Millbrook.'],
    gameOver: false,
  };
}

export function isLockingTask(t: PendingTask): boolean {
  return t.kind === 'build' || t.kind === 'expand' || t.kind === 'open_company' || t.kind === 'self_trip';
}

export function hasOngoingPersonalTask(state: GameState): boolean {
  return state.pendingTasks.some(isLockingTask);
}

// Death chance based on current age. Returns percent (0-100).
export function deathChanceForAge(age: number): number {
  if (age >= family.death.guaranteedDeathAge) return 100;
  if (age < family.death.ageOfRiskStart) return 0;
  const yearsOver = age - family.death.ageOfRiskStart;
  const fiveYearBlocks = Math.floor(yearsOver / 5);
  return Math.min(100, family.death.basePercentAtStart + fiveYearBlocks * family.death.addPercentPer5Years);
}

// Determine the popularity tier for courting. For Phase 3, popularity isn't implemented yet;
// always 'peasant'. Hook is ready for Phase 5.
function getCourtingTier(_state: GameState): 'peasant' | 'merchant' | 'noble' {
  return 'peasant';
}

function rollCourtedWoman(state: GameState): CourtedWoman {
  const tier = getCourtingTier(state);
  const weights = family.courting.rankProbabilities[tier] as { rank: WomanRank; weight: number }[];
  const total = weights.reduce((s, w) => s + w.weight, 0);
  let roll = Math.random() * total;
  let rank: WomanRank = 'peasant';
  for (const w of weights) {
    roll -= w.weight;
    if (roll <= 0) {
      rank = w.rank;
      break;
    }
  }
  const profile = family.courting.rankProfiles[rank];
  const stats: Stats = {
    strength: rollInt(profile.statMin, profile.statMax),
    intelligence: rollInt(profile.statMin, profile.statMax),
    craftsmanship: rollInt(profile.statMin, profile.statMax),
    combat: rollInt(profile.statMin, profile.statMax),
    leadership: rollInt(profile.statMin, profile.statMax),
  };
  return {
    id: `woman_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: pickName('female'),
    rank,
    dowry: rollInt(profile.dowryMin, profile.dowryMax),
    stats,
    relationship: rollInt(10, 30),
    interactions: 0,
  };
}

function addStats(a: Stats, b: Stats): Stats {
  return {
    strength: a.strength + b.strength,
    intelligence: a.intelligence + b.intelligence,
    craftsmanship: a.craftsmanship + b.craftsmanship,
    combat: a.combat + b.combat,
    leadership: a.leadership + b.leadership,
  };
}

// Find the next valid heir from the children list.
// Rule: oldest male child age 16+ inherits. If only under-16 male exists, regency.
// If only daughters: oldest daughter inherits (full). If none: game over.
function findHeirAndRegencyStatus(children: Child[]): { heir: Child | null; inRegency: boolean } {
  const males = children.filter(c => c.gender === 'male').sort((a, b) => b.age - a.age);
  const females = children.filter(c => c.gender === 'female').sort((a, b) => b.age - a.age);

  const adultMale = males.find(c => c.age >= family.children.comeOfAge);
  if (adultMale) return { heir: adultMale, inRegency: false };

  // Only under-16 male exists → regency
  if (males.length > 0) return { heir: males[0], inRegency: true };

  // No males at all → daughter fallback
  const adultFemale = females.find(c => c.age >= family.children.comeOfAge);
  if (adultFemale) return { heir: adultFemale, inRegency: false };
  if (females.length > 0) return { heir: females[0], inRegency: true };

  return { heir: null, inRegency: false };
}

// Build a new Character for an heir who is taking over.
function makeHeirCharacter(heir: Child, oldChar: Character): Character {
  // Heir inherits material wealth; siblings (other children) stay as the new character's siblings, NOT children.
  // For Phase 3 simplicity: other children become "children" of the new character (heirs of the heir).
  // This is a simplification — in reality they'd be siblings — but it keeps the heir line moving.
  // Better: drop the siblings (they go off to their own lives). Cleaner. We'll do that.

  // Spouse: if alive, becomes the widow (dowager). For Phase 3, simplify: old spouse stays alive as widow flavor.
  // The new heir is unmarried.

  return {
    name: heir.name,
    gender: heir.gender,
    age: heir.age,
    money: oldChar.money,
    stats: { ...heir.stats }, // heir keeps their own grown-up stats
    inventory: { ...oldChar.inventory },
    buildings: oldChar.buildings.map(b => ({ ...b })),
    tradeCompanies: oldChar.tradeCompanies.map(tc => ({
      ...tc,
      traders: tc.traders.map(t => ({ ...t })),
    })),
    jobExperience: {}, // heir doesn't inherit job experience
    spouse: null, // heir is unmarried
    courtingPool: [],
    children: [],
    inRegency: heir.age < family.children.comeOfAge,
    generation: oldChar.generation + 1,
  };
}

export function useGame() {
  const [state, setState] = useState<GameState>(() => loadGame() ?? makeInitialState());

  useEffect(() => {
    saveGame(state);
  }, [state]);

  // ----- Earning / spending -----
  const earnMoney = useCallback((amount: number) => {
    setState(s => ({ ...s, character: { ...s.character, money: s.character.money + amount } }));
  }, []);

  // Spend a personal action with optional death-risk check from a job/training.
  // If death rolls, the character dies immediately (succession handled by handleDeath).
  const spendActionWithRisk = useCallback(
    (logMsg: string | undefined, deathRiskPercent: number, jobId?: string) => {
      setState(s => {
        if (s.gameOver || s.character.inRegency) return s;
        let next: GameState = {
          ...s,
          actionsRemaining: Math.max(0, s.actionsRemaining - 1),
          log: logMsg ? [logMsg, ...s.log].slice(0, 200) : s.log,
        };

        // Track job experience if applicable
        if (jobId) {
          const prev = next.character.jobExperience[jobId] || 0;
          const nowExp = prev + 1;
          const expert = jobs[jobId]?.expertThreshold ?? 4;
          const newLog = [...next.log];
          if (prev < expert && nowExp >= expert) {
            newLog.unshift(`You are now an Expert ${jobs[jobId].name}! You may build the matching trade.`);
          }
          next = {
            ...next,
            character: {
              ...next.character,
              jobExperience: { ...next.character.jobExperience, [jobId]: nowExp },
            },
            log: newLog.slice(0, 200),
          };
        }

        // Roll for death risk
        if (deathRiskPercent > 0 && rollChance(deathRiskPercent)) {
          return handleDeath(next, `accident while working (${jobId ?? 'task'})`);
        }
        return next;
      });
    },
    []
  );

  // Plain action without death risk
  const spendAction = useCallback((logMsg?: string) => {
    spendActionWithRisk(logMsg, 0, undefined);
  }, [spendActionWithRisk]);

  // ----- End year: production, upkeep, wages, task ticks, aging, death rolls -----
  const endYear = useCallback(() => {
    setState(s => {
      if (s.gameOver) return s;

      let money = s.character.money;
      const inventory: Record<string, number> = { ...s.character.inventory };
      const buildingsList: OwnedBuilding[] = s.character.buildings.map(b => ({ ...b }));
      const newLog: string[] = [];
      let companies: TradeCompany[] = s.character.tradeCompanies.map(c => ({
        ...c,
        traders: c.traders.map(t => ({ ...t })),
      }));

      // 1) Building production + upkeep
      for (const b of buildingsList) {
        if (b.underConstruction) continue;
        const def = buildings[b.buildingType];
        const lvl = def.levels.find((l: any) => l.level === b.level);
        const produced = b.workers * lvl.outputPerWorker;
        if (produced > 0) {
          inventory[def.produces] = (inventory[def.produces] || 0) + produced;
          newLog.push(`${def.name} produced ${produced} ${def.produces}.`);
        }
        if (lvl.upkeepPerTurn > 0) {
          money -= lvl.upkeepPerTurn;
          newLog.push(`${def.name} upkeep: -$${lvl.upkeepPerTurn}.`);
        }
      }

      // 2) Trader wages
      const totalTraders = companies.reduce((sum, c) => sum + c.traders.length, 0);
      if (totalTraders > 0) {
        const wages = totalTraders * tradeData.traderWagePerTurn;
        money -= wages;
        newLog.push(`Trader wages: -$${wages}.`);
      }

      // 3) Tick pending tasks
      const nextPending: PendingTask[] = [];

      for (const task of s.pendingTasks) {
        const remaining = task.turnsLeft - 1;

        if (remaining > 0) {
          nextPending.push({ ...task, turnsLeft: remaining });
          continue;
        }

        switch (task.kind) {
          case 'build': {
            if (!task.buildingType) break;
            const def = buildings[task.buildingType];
            const newBuilding: OwnedBuilding = {
              id: `${task.buildingType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              buildingType: task.buildingType,
              level: 1,
              workers: 0,
            };
            buildingsList.push(newBuilding);
            newLog.push(`${def.name} construction complete!`);
            break;
          }
          case 'expand': {
            if (!task.buildingId || !task.targetLevel) break;
            const idx = buildingsList.findIndex(b => b.id === task.buildingId);
            if (idx >= 0) {
              buildingsList[idx] = {
                ...buildingsList[idx],
                level: task.targetLevel,
                underConstruction: undefined,
              };
              newLog.push(`${buildings[buildingsList[idx].buildingType].name} expanded to level ${task.targetLevel}!`);
            }
            break;
          }
          case 'open_company': {
            if (!task.tier) break;
            if (!companies.some(c => c.tier === task.tier)) {
              companies = [...companies, { tier: task.tier, traders: [] }];
              newLog.push(`${tiers[task.tier].name} is now open for business!`);
            }
            break;
          }
          case 'self_trip': {
            if (!task.tripData) break;
            const td = task.tripData;
            const grossSale = td.quantity * td.pricePerUnit;
            const net = grossSale;
            money += net;
            const destName = towns[td.destinationTownId]?.name ?? td.destinationTownId;
            newLog.push(`You returned from ${destName}: sold ${td.quantity} ${td.goodId} for $${net}.`);
            break;
          }
          case 'trader_trip': {
            if (!task.tripData) break;
            const td = task.tripData;
            if (td.phase === 'outbound') {
              const grossSale = td.quantity * td.pricePerUnit;
              const net = Math.floor(grossSale * (1 - td.transportFeePercent / 100));
              money += net;
              const destName = towns[td.destinationTownId]?.name ?? td.destinationTownId;
              const traderName = findTraderName(companies, td.traderId);
              newLog.push(`${traderName} sold ${td.quantity} ${td.goodId} in ${destName} for $${net}. Returning home.`);
              nextPending.push({
                ...task,
                turnsLeft: td.returnTurns,
                tripData: { ...td, phase: 'returning' },
                description: `${traderName} returning from ${destName}`,
              });
            } else {
              const traderId = td.traderId;
              if (traderId) {
                companies = companies.map(c => ({
                  ...c,
                  traders: c.traders.map(t => (t.id === traderId ? { ...t, busy: false } : t)),
                }));
              }
              const traderName = findTraderName(companies, traderId);
              newLog.push(`${traderName} returned home and is available.`);
            }
            break;
          }
        }
      }

      // 4) Age character and children
      const newAge = s.character.age + 1;
      const newChildren = s.character.children.map(c => ({ ...c, age: c.age + 1 }));

      // Coming of age messages
      for (const c of newChildren) {
        if (c.age === family.children.comeOfAge) {
          newLog.push(`${c.name} (${c.gender}) has come of age (${c.age}).`);
        }
      }

      // Check if regent character has come of age
      const regencyEnded = s.character.inRegency && newAge >= family.children.comeOfAge;
      if (regencyEnded) {
        newLog.push(`${s.character.name} has come of age. Regency ends, full rule begins.`);
      }

      let updated: GameState = {
        ...s,
        year: s.year + 1,
        actionsRemaining: config.actionsPerYear,
        character: {
          ...s.character,
          age: newAge,
          money,
          inventory,
          buildings: buildingsList,
          tradeCompanies: companies,
          children: newChildren,
          inRegency: regencyEnded ? false : s.character.inRegency,
        },
        pendingTasks: nextPending,
        log: [`--- Year ${s.year + 1} ---`, ...newLog, ...s.log].slice(0, 200),
      };

      // 5) Age-based death roll (skip if in regency — regents are children, they don't die of old age yet)
      if (!updated.character.inRegency) {
        const deathPct = deathChanceForAge(updated.character.age);
        if (deathPct > 0 && rollChance(deathPct)) {
          updated = handleDeath(updated, `old age (${updated.character.age})`);
        }
      }

      return updated;
    });
  }, []);

  // ----- Building -----
  const startBuild = useCallback((buildingType: string) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const def = buildings[buildingType];
      const cost = def.levels[0].buildCost;
      if (s.character.money < cost) return s;

      // Expert gate
      if (def.requiredExpertJob) {
        const exp = s.character.jobExperience[def.requiredExpertJob] || 0;
        const threshold = jobs[def.requiredExpertJob]?.expertThreshold ?? 4;
        if (exp < threshold) return s;
      }

      const task: PendingTask = {
        id: `build_${Date.now()}`,
        kind: 'build',
        description: `Building ${def.name}`,
        turnsLeft: def.buildTurns,
        buildingType,
      };
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: { ...s.character, money: s.character.money - cost },
        pendingTasks: [...s.pendingTasks, task],
        log: [`Started building ${def.name} (${def.buildTurns} turns).`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const startExpand = useCallback((buildingId: string) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const b = s.character.buildings.find(x => x.id === buildingId);
      if (!b || b.underConstruction) return s;
      const def = buildings[b.buildingType];
      const nextLvl = def.levels.find((l: any) => l.level === b.level + 1);
      if (!nextLvl) return s;
      if (s.character.money < nextLvl.expandCost) return s;
      const turns = nextLvl.expandTurns ?? 2;
      const task: PendingTask = {
        id: `expand_${Date.now()}`,
        kind: 'expand',
        description: `Expanding ${def.name} to Lv ${nextLvl.level}`,
        turnsLeft: turns,
        buildingId,
        targetLevel: nextLvl.level,
      };
      const updatedBuildings = s.character.buildings.map(x =>
        x.id === buildingId
          ? { ...x, underConstruction: { turnsLeft: turns, targetLevel: nextLvl.level } }
          : x
      );
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          money: s.character.money - nextLvl.expandCost,
          buildings: updatedBuildings,
        },
        pendingTasks: [...s.pendingTasks, task],
        log: [`Started expanding ${def.name} to Lv ${nextLvl.level}.`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  // Hire/fire workers are NOT personal actions; allowed during regency too.
  const hireWorker = useCallback((buildingId: string) => {
    setState(s => {
      if (s.gameOver) return s;
      const b = s.character.buildings.find(x => x.id === buildingId);
      if (!b || b.underConstruction) return s;
      const def = buildings[b.buildingType];
      const lvl = def.levels.find((l: any) => l.level === b.level);
      if (b.workers >= lvl.maxHires) return s;
      return {
        ...s,
        character: {
          ...s.character,
          buildings: s.character.buildings.map(x =>
            x.id === buildingId ? { ...x, workers: x.workers + 1 } : x
          ),
        },
      };
    });
  }, []);

  const fireWorker = useCallback((buildingId: string) => {
    setState(s => {
      if (s.gameOver) return s;
      return {
        ...s,
        character: {
          ...s.character,
          buildings: s.character.buildings.map(x =>
            x.id === buildingId && x.workers > 0 ? { ...x, workers: x.workers - 1 } : x
          ),
        },
      };
    });
  }, []);

  // ----- Trade companies -----
  const openTradeCompany = useCallback((tier: TradeTier) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const tierDef = tiers[tier];
      if (s.character.money < tierDef.openCost) return s;
      if (tierDef.requires && !s.character.tradeCompanies.some(c => c.tier === tierDef.requires)) return s;
      if (s.character.tradeCompanies.some(c => c.tier === tier)) return s;

      const task: PendingTask = {
        id: `open_${tier}_${Date.now()}`,
        kind: 'open_company',
        description: `Opening ${tierDef.name}`,
        turnsLeft: tierDef.openTurns,
        tier,
      };
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: { ...s.character, money: s.character.money - tierDef.openCost },
        pendingTasks: [...s.pendingTasks, task],
        log: [`Founding ${tierDef.name} (${tierDef.openTurns} turn${tierDef.openTurns > 1 ? 's' : ''}).`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const hireTrader = useCallback((tier: TradeTier) => {
    setState(s => {
      if (s.gameOver) return s;
      if (s.character.money < tradeData.traderHireCost) return s;
      const idx = s.character.tradeCompanies.findIndex(c => c.tier === tier);
      if (idx < 0) return s;
      const newTrader: Trader = {
        id: `trader_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: pickTraderName(),
        busy: false,
      };
      const updated = s.character.tradeCompanies.map((c, i) =>
        i === idx ? { ...c, traders: [...c.traders, newTrader] } : c
      );
      return {
        ...s,
        character: {
          ...s.character,
          money: s.character.money - tradeData.traderHireCost,
          tradeCompanies: updated,
        },
        log: [`Hired ${newTrader.name} as a trader.`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const fireTrader = useCallback((tier: TradeTier, traderId: string) => {
    setState(s => {
      if (s.gameOver) return s;
      const updated = s.character.tradeCompanies.map(c =>
        c.tier === tier ? { ...c, traders: c.traders.filter(t => t.id !== traderId) } : c
      );
      return { ...s, character: { ...s.character, tradeCompanies: updated } };
    });
  }, []);

  const sendTraderTrip = useCallback(
    (args: {
      tier: TradeTier;
      traderId: string;
      destinationTownId: string;
      goodId: string;
      quantity: number;
    }) => {
      setState(s => {
        if (s.gameOver) return s;
        const tierDef = tiers[args.tier];
        const company = s.character.tradeCompanies.find(c => c.tier === args.tier);
        if (!company) return s;
        const trader = company.traders.find(t => t.id === args.traderId);
        if (!trader || trader.busy) return s;
        const have = s.character.inventory[args.goodId] || 0;
        if (have < args.quantity || args.quantity <= 0) return s;
        const destTown = towns[args.destinationTownId];
        if (!destTown) return s;
        const good = goods[args.goodId];
        if (!good) return s;
        const pricePerUnit = good.priceByTerrain[destTown.terrain] ?? good.basePrice;

        const updatedInventory = { ...s.character.inventory, [args.goodId]: have - args.quantity };
        const updatedCompanies = s.character.tradeCompanies.map(c =>
          c.tier === args.tier
            ? { ...c, traders: c.traders.map(t => (t.id === args.traderId ? { ...t, busy: true } : t)) }
            : c
        );

        const task: PendingTask = {
          id: `tradertrip_${Date.now()}`,
          kind: 'trader_trip',
          description: `${trader.name} traveling to ${destTown.name}`,
          turnsLeft: tierDef.tripTurns,
          tripData: {
            traderId: args.traderId,
            destinationTownId: args.destinationTownId,
            goodId: args.goodId,
            quantity: args.quantity,
            pricePerUnit,
            transportFeePercent: tierDef.transportFeePercent,
            returnTurns: tierDef.tripTurns,
            phase: 'outbound',
          },
        };

        return {
          ...s,
          character: { ...s.character, inventory: updatedInventory, tradeCompanies: updatedCompanies },
          pendingTasks: [...s.pendingTasks, task],
          log: [`${trader.name} departed for ${destTown.name} with ${args.quantity} ${args.goodId}.`, ...s.log].slice(0, 200),
        };
      });
    },
    []
  );

  const sendSelfTrip = useCallback(
    (args: { tier: TradeTier; destinationTownId: string; goodId: string; quantity: number }) => {
      setState(s => {
        if (s.gameOver || s.character.inRegency) return s;
        if (hasOngoingPersonalTask(s)) return s;
        if (s.actionsRemaining < 1) return s;
        const tierDef = tiers[args.tier];
        const have = s.character.inventory[args.goodId] || 0;
        if (have < args.quantity || args.quantity <= 0) return s;
        const destTown = towns[args.destinationTownId];
        if (!destTown) return s;
        const good = goods[args.goodId];
        if (!good) return s;
        const pricePerUnit = good.priceByTerrain[destTown.terrain] ?? good.basePrice;

        const updatedInventory = { ...s.character.inventory, [args.goodId]: have - args.quantity };
        const totalTurns = tierDef.tripTurns * 2;

        const task: PendingTask = {
          id: `selftrip_${Date.now()}`,
          kind: 'self_trip',
          description: `Traveling to ${destTown.name} with goods`,
          turnsLeft: totalTurns,
          tripData: {
            destinationTownId: args.destinationTownId,
            goodId: args.goodId,
            quantity: args.quantity,
            pricePerUnit,
            transportFeePercent: 0,
            returnTurns: 0,
            phase: 'outbound',
          },
        };
        return {
          ...s,
          actionsRemaining: s.actionsRemaining - 1,
          character: { ...s.character, inventory: updatedInventory },
          pendingTasks: [...s.pendingTasks, task],
          log: [
            `You set off for ${destTown.name} with ${args.quantity} ${args.goodId}. (${totalTurns} turns round trip)`,
            ...s.log,
          ].slice(0, 200),
        };
      });
    },
    []
  );

  const sellLocal = useCallback((goodId: string, quantity: number) => {
    setState(s => {
      if (s.gameOver) return s;
      const have = s.character.inventory[goodId] || 0;
      if (have < quantity || quantity <= 0) return s;
      const town = towns[s.currentTownId];
      const good = goods[goodId];
      if (!good) return s;
      const price = good.priceByTerrain[town.terrain] ?? good.basePrice;
      const earned = price * quantity;
      return {
        ...s,
        character: {
          ...s.character,
          money: s.character.money + earned,
          inventory: { ...s.character.inventory, [goodId]: have - quantity },
        },
        log: [`Sold ${quantity} ${goodId} locally for $${earned}.`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  // ----- Phase 3: Training -----

  // Cost to hire a tutor scales with current stat: baseCost + costPerStatLevel * stat
  function tutorCost(currentStat: number): number {
    return family.training.tutor.baseCost + family.training.tutor.costPerStatLevel * currentStat;
  }

  const trainStat = useCallback((stat: StatName, useTutor: boolean) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const current = s.character.stats[stat];
      if (current >= family.training.maxStat) return s;

      let money = s.character.money;
      let successPct = family.training.self.successChancePercent;
      let logMsg = `Trained ${stat} on your own.`;
      if (useTutor) {
        const cost = tutorCost(current);
        if (money < cost) return s;
        money -= cost;
        successPct = family.training.tutor.successChancePercent;
        const tutorLabel = (family.training.tutor.tutorNames as any)[stat] ?? 'Tutor';
        logMsg = `Hired a ${tutorLabel} ($${cost}) and trained ${stat}.`;
      }

      const success = rollChance(successPct);
      const newStats = { ...s.character.stats };
      const additionalLog: string[] = [logMsg];
      if (success) {
        newStats[stat] = current + 1;
        additionalLog.unshift(`${stat} increased to ${newStats[stat]}!`);
      } else {
        additionalLog.unshift(`No progress this time.`);
      }

      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: { ...s.character, money, stats: newStats },
        log: [...additionalLog, ...s.log].slice(0, 200),
      };
    });
  }, []);

  // ----- Phase 3: Courting & marriage -----

  const courtLocal = useCallback(() => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      if (s.character.spouse) return s; // already married
      if (s.character.courtingPool.length >= family.courting.poolMax) return s;

      const woman = rollCourtedWoman(s);
      const profile = family.courting.rankProfiles[woman.rank];
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          courtingPool: [...s.character.courtingPool, woman],
        },
        log: [
          `You met ${woman.name}, a ${profile.label}. Dowry: $${woman.dowry}.`,
          ...s.log,
        ].slice(0, 200),
      };
    });
  }, []);

  const giftWoman = useCallback((womanId: string) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const w = s.character.courtingPool.find(x => x.id === womanId);
      if (!w) return s;
      const profile = family.courting.rankProfiles[w.rank];
      if (s.character.money < profile.giftCost) return s;
      const updated = s.character.courtingPool.map(x =>
        x.id === womanId
          ? { ...x, relationship: Math.min(100, x.relationship + profile.relationshipPerGift), interactions: x.interactions + 1 }
          : x
      );
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          money: s.character.money - profile.giftCost,
          courtingPool: updated,
        },
        log: [`Gave ${w.name} a gift ($${profile.giftCost}). Relationship rises.`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const dinnerWoman = useCallback((womanId: string) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const w = s.character.courtingPool.find(x => x.id === womanId);
      if (!w) return s;
      const profile = family.courting.rankProfiles[w.rank];
      if (s.character.money < profile.dinnerCost) return s;
      const updated = s.character.courtingPool.map(x =>
        x.id === womanId
          ? { ...x, relationship: Math.min(100, x.relationship + profile.relationshipPerDinner), interactions: x.interactions + 1 }
          : x
      );
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          money: s.character.money - profile.dinnerCost,
          courtingPool: updated,
        },
        log: [`Took ${w.name} to dinner ($${profile.dinnerCost}).`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const proposeMarriage = useCallback((womanId: string) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      if (s.character.spouse) return s;
      const w = s.character.courtingPool.find(x => x.id === womanId);
      if (!w) return s;
      if (w.interactions < family.courting.marriageInteractionThreshold) return s;
      if (w.relationship < family.courting.marriageRelationshipThreshold) return s;

      // Auto-accept (per user spec). Stats add, dowry adds, pool clears.
      const newStats = addStats(s.character.stats, w.stats);
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          money: s.character.money + w.dowry,
          stats: newStats,
          spouse: { name: w.name, rank: w.rank, stats: w.stats, alive: true },
          courtingPool: [],
        },
        log: [
          `You married ${w.name}! Dowry +$${w.dowry}. Her stats added to yours.`,
          ...s.log,
        ].slice(0, 200),
      };
    });
  }, []);

  // ----- Phase 3: Children -----

  const tryForChild = useCallback(() => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      if (!s.character.spouse || !s.character.spouse.alive) return s;

      const success = rollChance(family.children.tryForChildSuccessPercent);
      if (!success) {
        return {
          ...s,
          actionsRemaining: s.actionsRemaining - 1,
          log: [`No child this year.`, ...s.log].slice(0, 200),
        };
      }
      const gender: Gender = Math.random() < 0.5 ? 'male' : 'female';
      const child: Child = {
        id: `child_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: pickName(gender),
        gender,
        age: 0,
        stats: emptyStats(),
        educationCount: 0,
      };
      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: {
          ...s.character,
          children: [...s.character.children, child],
        },
        log: [`A child was born! ${child.name} (${gender}).`, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const educateChild = useCallback((childId: string, stat: StatName, useTutor: boolean) => {
    setState(s => {
      if (s.gameOver || s.character.inRegency) return s;
      if (hasOngoingPersonalTask(s)) return s;
      if (s.actionsRemaining < 1) return s;
      const child = s.character.children.find(c => c.id === childId);
      if (!child) return s;
      if (child.age >= family.children.comeOfAge) return s; // can't educate adult children
      const current = child.stats[stat];
      if (current >= family.children.maxChildStat) return s;

      let money = s.character.money;
      let successPct = family.children.childEducationSelfSuccessPercent;
      let logMsg = `You educated ${child.name} in ${stat}.`;
      if (useTutor) {
        const cost = family.children.childEducationTutorBaseCost + family.children.childEducationTutorCostPerStatLevel * current;
        if (money < cost) return s;
        money -= cost;
        successPct = family.children.childEducationTutorSuccessPercent;
        logMsg = `Hired a tutor ($${cost}) for ${child.name} in ${stat}.`;
      }

      const success = rollChance(successPct);
      const newChildren = s.character.children.map(c => {
        if (c.id !== childId) return c;
        return {
          ...c,
          stats: success ? { ...c.stats, [stat]: current + 1 } : c.stats,
          educationCount: c.educationCount + 1,
        };
      });
      const extra = success ? `${child.name}'s ${stat} rose to ${current + 1}.` : `No progress.`;

      return {
        ...s,
        actionsRemaining: s.actionsRemaining - 1,
        character: { ...s.character, money, children: newChildren },
        log: [extra, logMsg, ...s.log].slice(0, 200),
      };
    });
  }, []);

  const resetGame = useCallback(() => setState(makeInitialState()), []);

  // Exposed helpers for UI
  const helpers = {
    deathChanceForAge,
    tutorCost,
    childTutorCost: (currentStat: number) =>
      family.children.childEducationTutorBaseCost + family.children.childEducationTutorCostPerStatLevel * currentStat,
  };

  return {
    state,
    earnMoney,
    spendAction,
    spendActionWithRisk,
    endYear,
    startBuild,
    startExpand,
    hireWorker,
    fireWorker,
    openTradeCompany,
    hireTrader,
    fireTrader,
    sendTraderTrip,
    sendSelfTrip,
    sellLocal,
    trainStat,
    courtLocal,
    giftWoman,
    dinnerWoman,
    proposeMarriage,
    tryForChild,
    educateChild,
    resetGame,
    helpers,
  };
}

// ----- Death & succession -----

function handleDeath(state: GameState, reason: string): GameState {
  const log = [`${state.character.name} died of ${reason}.`, ...state.log].slice(0, 200);

  const { heir, inRegency } = findHeirAndRegencyStatus(state.character.children);

  if (!heir) {
    return {
      ...state,
      gameOver: true,
      gameOverReason: `${state.character.name} died with no heir. The dynasty ends.`,
      log: [`The dynasty ends.`, ...log].slice(0, 200),
    };
  }

  const newChar = makeHeirCharacter(heir, state.character);
  const accession = inRegency
    ? `${heir.name} (age ${heir.age}) becomes the new head of the family. A regent will rule until they come of age.`
    : `${heir.name} (age ${heir.age}) inherits.`;

  return {
    ...state,
    character: newChar,
    actionsRemaining: config.actionsPerYear,
    pendingTasks: state.pendingTasks.filter(
      // Cancel personal-locking tasks; keep trader trips
      t => t.kind === 'trader_trip'
    ),
    log: [accession, ...log].slice(0, 200),
  };
}

const TRADER_NAMES = [
  'Aldric', 'Bram', 'Cedric', 'Doran', 'Edric', 'Finn', 'Gareth', 'Hale',
  'Ivor', 'Joren', 'Kael', 'Lior', 'Marek', 'Niall', 'Oren', 'Perrin',
];
function pickTraderName(): string {
  return TRADER_NAMES[Math.floor(Math.random() * TRADER_NAMES.length)];
}

function findTraderName(companies: TradeCompany[], traderId: string | undefined): string {
  if (!traderId) return 'Trader';
  for (const c of companies) {
    const t = c.traders.find(tr => tr.id === traderId);
    if (t) return t.name;
  }
  return 'Trader';
}
