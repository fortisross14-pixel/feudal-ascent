export type Terrain = 'river' | 'mountain' | 'desert' | 'sea' | 'plains' | 'forest';
export type TownType = 'village' | 'city' | 'abbey' | 'castle';
export type StatName = 'strength' | 'intelligence' | 'craftsmanship' | 'combat' | 'leadership';
export type TradeTier = 'regional' | 'national' | 'international';
export type Gender = 'male' | 'female';
export type WomanRank = 'peasant' | 'merchant' | 'minor_noble' | 'noble';

export interface Stats {
  strength: number;
  intelligence: number;
  craftsmanship: number;
  combat: number;
  leadership: number;
}

export interface Good {
  name: string;
  category: 'food' | 'luxury' | 'base';
  basePrice: number;
  priceByTerrain: Record<Terrain, number>;
}

export interface BuildingLevel {
  level: number;
  buildCost?: number;
  expandCost?: number;
  expandTurns?: number;
  maxHires: number;
  outputPerWorker: number;
  upkeepPerTurn: number;
}

export interface BuildingDef {
  name: string;
  produces: string;
  requiredSkill: StatName;
  requiredExpertJob?: string;
  buildTurns: number;
  townTypes: TownType[];
  terrains: Terrain[];
  levels: BuildingLevel[];
}

export interface JobDef {
  name: string;
  description: string;
  primaryStat: StatName;
  requiredTerrains: Terrain[];
  requiredTownTypes: TownType[];
  expertThreshold?: number;
  deathRiskPercent?: number;
}

export interface Town {
  id: string;
  name: string;
  type: TownType;
  terrain: Terrain;
  duchyId: string;
  kingdomId: string;
  population: number;
  availableGoods: string[];
}

export interface OwnedBuilding {
  id: string;
  buildingType: string;
  level: number;
  workers: number;
  underConstruction?: { turnsLeft: number; targetLevel: number };
}

export interface Inventory {
  [goodId: string]: number;
}

export interface Trader {
  id: string;
  name: string;
  busy: boolean;
}

export interface TradeCompany {
  tier: TradeTier;
  traders: Trader[];
}

export interface PendingTask {
  id: string;
  kind: 'build' | 'expand' | 'open_company' | 'self_trip' | 'trader_trip';
  description: string;
  turnsLeft: number;
  buildingType?: string;
  buildingId?: string;
  targetLevel?: number;
  tier?: TradeTier;
  tripData?: {
    traderId?: string;
    destinationTownId: string;
    goodId: string;
    quantity: number;
    pricePerUnit: number;
    transportFeePercent: number;
    returnTurns: number;
    phase: 'outbound' | 'returning';
  };
}

export interface CourtedWoman {
  id: string;
  name: string;
  rank: WomanRank;
  dowry: number;
  stats: Stats;
  relationship: number;
  interactions: number;
}

export interface Child {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  stats: Stats;
  educationCount: number;
}

export interface Spouse {
  name: string;
  rank: WomanRank;
  stats: Stats;
  alive: boolean;
}

export interface JobExperience {
  [jobId: string]: number;
}

export interface Character {
  name: string;
  gender: Gender;
  age: number;
  money: number;
  stats: Stats;
  inventory: Inventory;
  buildings: OwnedBuilding[];
  tradeCompanies: TradeCompany[];
  jobExperience: JobExperience;
  spouse: Spouse | null;
  courtingPool: CourtedWoman[];
  children: Child[];
  inRegency: boolean;
  generation: number;
}

export interface GameState {
  year: number;
  actionsRemaining: number;
  character: Character;
  currentTownId: string;
  pendingTasks: PendingTask[];
  log: string[];
  gameOver: boolean;
  gameOverReason?: string;
}
