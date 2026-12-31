export type Element = 'metal' | 'wood' | 'water' | 'fire' | 'earth';
export type Faction = 'beast' | 'ghost' | 'demon';
export type MonsterTier = 'minion' | 'elite' | 'miniBoss' | 'boss';
export type AttackKind = 'single' | 'slow' | 'aoe' | 'poison' | 'stun';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RealmDef {
  index: number;
  name: string;
  coef: number;
}

export interface FactionDef {
  id: Faction;
  name: string;
  hpMul: number;
  atkMul: number;
  dodge: number;
  physicalResist: number;
  spellResist: number;
  armorPen: number;
  caveDamageMul: number;
  color: string;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  faction: Faction;
  tier: MonsterTier;
  element: Element;
  hpBase: number;
  atkBase: number;
  speed: number;
  bounty: number;
  armor: number;
  radius: number;
  color: string;
}

export interface AttackEffects {
  slow?: { factor: number; duration: number };
  burn?: { dps: number; duration: number };
  poison?: { dps: number; duration: number };
  stun?: { chance: number; duration: number };
}

export interface TowerTemplate {
  id: string;
  name: string;
  title: string;
  roots: Element[];
  realm: number;
  gongfa: string;
  scrollId: string;
  atk: number;
  range: number;
  interval: number;
  kind: AttackKind;
  aoeRadius: number;
  armorPen: number;
  crit: number;
  effects: AttackEffects;
  cost: number;
  unlockLevel: number;
  color: string;
}

export interface TalentEffects {
  atkPct?: number;
  atkFlat?: number;
  attackSpeedPct?: number;
  range?: number;
  crit?: number;
  critDmg?: number;
  armorPen?: number;
  slow?: number;
  slowDuration?: number;
  aoeRadius?: number;
  burnPct?: number;
  poisonPct?: number;
  dotPct?: number;
  stunChance?: number;
  stunDuration?: number;
  caveDamageReduction?: number;
}

export interface TalentNode {
  id: string;
  branch: Element | 'cross';
  name: string;
  description: string;
  tier: number;
  cost: number;
  requires?: string;
  roots?: [Element, Element] | 'all';
  effects: TalentEffects;
}

export interface ScrollDef {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface BuildSlot {
  id: number;
  x: number;
  y: number;
}

export interface WaveGroup {
  faction: Faction;
  tier: MonsterTier;
  element?: Element;
  monsterId?: string;
  count: number;
  interval: number;
  delay?: number;
  realm?: number;
  pathIndex?: number;
}

export interface WaveDef {
  groups: WaveGroup[];
  scrollDrop?: string;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  realmShift: number;
  paths: Vec2[][];
  slots: BuildSlot[];
  waves: WaveDef[];
  rewardSpiritStones: number;
  rewardScrolls: string[];
  unlockCultivators: string[];
  unlockSpiritBeasts: string[];
}

export interface CaveLevelDef {
  level: number;
  hp: number;
  regen: number;
  incomePct: number;
  maxTowers: number;
  upgradeCost: number;
}

export interface CultivarProgress {
  level: number;
  gongfaLevel: number;
  talentPoints: number;
  unlockedTalents: string[];
}

export interface BeastProgress {
  level: number;
}

export interface MetaState {
  spiritStones: number;
  caveLevel: number;
  ownedCultivators: string[];
  progress: Record<string, CultivarProgress>;
  ownedBeasts: string[];
  beastProgress: Record<string, BeastProgress>;
  scrolls: Record<string, number>;
  unlockedLevels: number[];
  clearedLevels: number[];
  currentLevelId: number;
}

export interface DerivedTowerStats {
  atk: number;
  interval: number;
  range: number;
  aoeRadius: number;
  armorPen: number;
  crit: number;
  critDmg: number;
  effects: AttackEffects;
  caveDamageReduction: number;
  synergyBonus: number;
}

export interface StatusEffects {
  poison?: { dps: number; remaining: number };
  burn?: { dps: number; remaining: number };
  slow?: { factor: number; remaining: number };
  stun?: { remaining: number };
}

export interface EnemyInstance {
  id: string;
  templateId: string;
  name: string;
  faction: Faction;
  tier: MonsterTier;
  element: Element;
  realm: number;
  pathIndex: number;
  distance: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  armor: number;
  bounty: number;
  radius: number;
  color: string;
  statuses: StatusEffects;
  alive: boolean;
  reachedCave: boolean;
}

export interface TowerInstance {
  templateId: string;
  slotId: number;
  cooldown: number;
  totalDamage: number;
  kills: number;
  stats: DerivedTowerStats;
}

export interface Projectile {
  id: string;
  towerId: string;
  targetId: string;
  x: number;
  y: number;
  speed: number;
  color: string;
  aoeRadius: number;
  effects: AttackEffects;
  kind: AttackKind;
}

export interface EffectRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SpawnEntry {
  time: number;
  group: WaveGroup;
  pathIndex: number;
  realm: number;
  templateId: string;
}

export type GamePhase = 'prepare' | 'running' | 'victory' | 'defeat';

export interface GameState {
  levelId: number;
  waveIndex: number;
  phase: GamePhase;
  caveHp: number;
  caveMaxHp: number;
  towers: TowerInstance[];
  enemies: EnemyInstance[];
  projectiles: Projectile[];
  rings: EffectRing[];
  floatTexts: FloatingText[];
  spawnQueue: SpawnEntry[];
  time: number;
  speed: 1 | 2;
  paused: boolean;
  clearedWaves: number;
  log: string[];
}
