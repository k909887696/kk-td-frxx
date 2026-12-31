import { UNIT_BY_ID, isSpiritBeast } from '../config/units';
import { caveDef, deriveBeastStats, deriveTowerStats } from './progression';
import { FACTIONS } from '../config/elements';
import { LEVEL_BY_ID } from '../config/levels';
import { TIER_DEFAULT_REALM, monsterTemplate } from '../config/monsters';
import { realmCoef } from '../config/realms';
import type {
  EnemyInstance,
  GameState,
  LevelDef,
  MetaState,
  SpawnEntry,
  Vec2,
} from './types';

let entitySeq = 0;
export function nextId(prefix: string): string {
  entitySeq += 1;
  return `${prefix}_${entitySeq}`;
}

export function pathLength(path: Vec2[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  return total;
}

export function pointAtDistance(path: Vec2[], distance: number): Vec2 {
  let remaining = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (remaining <= len || i === path.length - 1) {
      const t = len === 0 ? 0 : Math.min(1, remaining / len);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    remaining -= len;
  }
  return path[path.length - 1];
}

export function createGameState(meta: MetaState, levelId: number): GameState {
  const cave = caveDef(meta.caveLevel);
  return {
    levelId,
    waveIndex: 0,
    phase: 'prepare',
    caveHp: cave.hp,
    caveMaxHp: cave.hp,
    towers: [],
    enemies: [],
    projectiles: [],
    rings: [],
    floatTexts: [],
    spawnQueue: [],
    time: 0,
    speed: 1,
    paused: false,
    clearedWaves: 0,
    log: ['护洞大阵已开启，请布阵修士与灵兽后开波。'],
  };
}

export function recomputeTowerStats(state: GameState, meta: MetaState): void {
  const placed = state.towers
    .map((t) => UNIT_BY_ID[t.templateId])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  for (const tower of state.towers) {
    const template = UNIT_BY_ID[tower.templateId];
    if (!template) continue;
    tower.stats = isSpiritBeast(tower.templateId)
      ? deriveBeastStats(template, meta.beastProgress[tower.templateId]?.level ?? 1, placed)
      : deriveTowerStats(template, meta, placed);
  }
  const cave = caveDef(meta.caveLevel);
  state.caveMaxHp = cave.hp;
  state.caveHp = Math.min(state.caveHp, cave.hp);
}

export function deployTower(
  state: GameState,
  meta: MetaState,
  templateId: string,
  slotId: number,
): { ok: boolean; reason?: string } {
  const template = UNIT_BY_ID[templateId];
  const level = LEVEL_BY_ID[state.levelId];
  const beast = isSpiritBeast(templateId);
  if (!template || !level) return { ok: false, reason: beast ? '无效灵兽' : '无效修士' };
  if (beast) {
    if (!meta.ownedBeasts.includes(templateId)) return { ok: false, reason: '尚未契约此灵兽' };
  } else if (!meta.ownedCultivators.includes(templateId)) {
    return { ok: false, reason: '尚未结识此修士' };
  }
  if (state.towers.some((t) => t.slotId === slotId)) {
    return { ok: false, reason: beast ? '该灵脉位已有单位驻守' : '该灵脉位已有修士' };
  }
  if (state.towers.some((t) => t.templateId === templateId)) {
    return { ok: false, reason: beast ? '此灵兽已上阵' : '此修士已上阵' };
  }
  if (!level.slots.some((s) => s.id === slotId)) return { ok: false, reason: '无效灵脉位' };
  if (state.towers.length >= caveDef(meta.caveLevel).maxTowers) {
    return { ok: false, reason: '洞府等级限制上阵单位，请先升级洞府' };
  }
  if (meta.spiritStones < template.cost) return { ok: false, reason: '灵石不足' };

  meta.spiritStones -= template.cost;
  state.towers.push({
    templateId,
    slotId,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
    stats: beast
      ? deriveBeastStats(template, meta.beastProgress[templateId]?.level ?? 1, [])
      : deriveTowerStats(template, meta, []),
  });
  recomputeTowerStats(state, meta);
  return { ok: true };
}

export function withdrawTower(
  state: GameState,
  meta: MetaState,
  templateId: string,
): { ok: boolean; reason?: string } {
  const index = state.towers.findIndex((t) => t.templateId === templateId);
  if (index < 0) return { ok: false, reason: isSpiritBeast(templateId) ? '该灵兽未上阵' : '该修士未上阵' };
  const template = UNIT_BY_ID[templateId];
  state.towers.splice(index, 1);
  if (template) meta.spiritStones += Math.floor(template.cost * 0.7);
  recomputeTowerStats(state, meta);
  return { ok: true };
}

export function buildSpawnQueue(level: LevelDef, waveIndex: number, startTime: number): SpawnEntry[] {
  const wave = level.waves[waveIndex];
  if (!wave) return [];
  const entries: SpawnEntry[] = [];
  wave.groups.forEach((group, groupIndex) => {
    const pathIndex = group.pathIndex ?? (groupIndex % level.paths.length);
    const realm = group.realm ?? TIER_DEFAULT_REALM[group.tier] + level.realmShift;
    const templateId = group.monsterId ?? `${group.faction}_${group.tier}`;
    for (let i = 0; i < group.count; i++) {
      entries.push({
        time: startTime + (group.delay ?? 0) + i * group.interval,
        group,
        pathIndex: pathIndex % level.paths.length,
        realm,
        templateId,
      });
    }
  });
  entries.sort((a, b) => a.time - b.time);
  return entries;
}

export function createEnemy(entry: SpawnEntry, level: LevelDef, waveIndex: number): EnemyInstance {
  const base = monsterTemplate(entry.group.faction, entry.group.tier);
  const faction = FACTIONS[entry.group.faction];
  const waveScale = 1 + 0.08 * waveIndex;
  const maxHp = Math.round(base.hpBase * realmCoef(entry.realm) * faction.hpMul * waveScale);
  const atk = Math.round(base.atkBase * Math.pow(realmCoef(entry.realm), 0.65) * faction.atkMul);
  const path = level.paths[entry.pathIndex] ?? level.paths[0];
  const start = pointAtDistance(path, 0);
  return {
    id: nextId('enemy'),
    templateId: entry.templateId,
    name: base.name,
    faction: entry.group.faction,
    tier: entry.group.tier,
    element: entry.group.element ?? base.element,
    realm: entry.realm,
    pathIndex: entry.pathIndex,
    distance: 0,
    x: start.x,
    y: start.y,
    hp: maxHp,
    maxHp,
    atk,
    speed: base.speed,
    armor: base.armor,
    bounty: base.bounty,
    radius: base.radius,
    color: base.color,
    statuses: {},
    alive: true,
    reachedCave: false,
  };
}

export function startNextWave(state: GameState, meta: MetaState): { ok: boolean; reason?: string } {
  const level = LEVEL_BY_ID[state.levelId];
  if (!level) return { ok: false, reason: '无效关卡' };
  if (state.phase !== 'prepare') return { ok: false, reason: '当前无法开波' };
  if (state.waveIndex >= level.waves.length) return { ok: false, reason: '已无更多波次' };
  const wave = level.waves[state.waveIndex];
  state.spawnQueue = buildSpawnQueue(level, state.waveIndex, state.time);
  state.waveIndex += 1;
  state.phase = 'running';
  state.paused = false;
  pushLog(state, `第 ${state.waveIndex} 波来袭：${wave.groups.length} 路妖邪逼近洞府。`);
  recomputeTowerStats(state, meta);
  return { ok: true };
}

export function pushLog(state: GameState, text: string): void {
  state.log.unshift(text);
  if (state.log.length > 40) state.log.length = 40;
}
