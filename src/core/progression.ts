import { CULTIVATORS, CULTIVATOR_BY_ID } from '../config/cultivators';
import { INITIAL_BEAST_IDS, SPIRIT_BEASTS } from '../config/beasts';
import {
  CAVE_LEVELS,
  GONGFA_MAX_LEVEL,
  STARTING_SPIRIT_STONES,
  TOWER_MAX_LEVEL,
  gongfaUpgradeCost,
  towerUpgradeCost,
} from '../config/economy';
import { isGeneratingPair, ROOT_QUALITY } from '../config/elements';
import { ALL_SCROLL_IDS } from '../config/scrolls';
import { TALENT_BY_ID } from '../config/talents';
import { availableTalents, canUnlockTalent, sumTalentEffects } from './talent';
import type {
  AttackEffects,
  CaveLevelDef,
  DerivedTowerStats,
  MetaState,
  TalentEffects,
  TowerTemplate,
} from './types';

export function createInitialMeta(): MetaState {
  return {
    spiritStones: STARTING_SPIRIT_STONES,
    caveLevel: 1,
    ownedCultivators: CULTIVATORS.filter((c) => c.unlockLevel === 1).map((c) => c.id),
    progress: Object.fromEntries(
      CULTIVATORS.map((c) => [
        c.id,
        { level: 1, gongfaLevel: 1, talentPoints: 1, unlockedTalents: [] },
      ]),
    ),
    ownedBeasts: [...INITIAL_BEAST_IDS],
    beastProgress: Object.fromEntries(SPIRIT_BEASTS.map((b) => [b.id, { level: 1 }])),
    scrolls: Object.fromEntries(ALL_SCROLL_IDS.map((id) => [id, 0])),
    unlockedLevels: [1],
    clearedLevels: [],
    currentLevelId: 1,
  };
}

export function caveDef(level: number): CaveLevelDef {
  return CAVE_LEVELS[Math.max(0, Math.min(CAVE_LEVELS.length - 1, level - 1))];
}

export function deriveTowerStats(
  template: TowerTemplate,
  meta: MetaState,
  placedTemplates: TowerTemplate[] = [],
): DerivedTowerStats {
  const progress = meta.progress[template.id] ?? {
    level: 1, gongfaLevel: 1, talentPoints: 0, unlockedTalents: [],
  };
  const talent = sumTalentEffects(progress.unlockedTalents);
  const quality = ROOT_QUALITY[template.roots.length] ?? 0;
  const levelMul = 1 + 0.25 * (progress.level - 1);
  const gongfaMul = 1 + 0.15 * (progress.gongfaLevel - 1);
  const potency = 1 + 0.1 * (progress.gongfaLevel - 1);
  const synergyCount = placedTemplates.filter(
    (other) => other.id !== template.id && isGeneratingPair(template.roots[0], other.roots[0]),
  ).length;
  const synergyBonus = synergyCount > 0 ? 0.1 : 0;

  const atk =
    (template.atk * (1 + quality) * levelMul * gongfaMul * (1 + (talent.atkPct ?? 0)) +
      (talent.atkFlat ?? 0)) *
    (1 + synergyBonus);
  const interval =
    template.interval /
    ((1 + 0.06 * (progress.level - 1)) * (1 + (talent.attackSpeedPct ?? 0)));
  const range = template.range + 8 * (progress.level - 1) + (talent.range ?? 0);
  const aoeRadius = template.aoeRadius + (talent.aoeRadius ?? 0);
  const armorPen = Math.min(0.9, template.armorPen + (talent.armorPen ?? 0));
  const crit = Math.min(0.8, template.crit + (talent.crit ?? 0));
  const critDmg = talent.critDmg ?? 0;

  const dotMul = potency * (1 + (talent.dotPct ?? 0));
  const effects = buildEffects(template, dotMul, talent);

  return {
    atk,
    interval,
    range,
    aoeRadius,
    armorPen,
    crit,
    critDmg,
    effects,
    caveDamageReduction: talent.caveDamageReduction ?? 0,
    synergyBonus,
  };
}

function buildEffects(template: TowerTemplate, dotMul: number, talent: TalentEffects): AttackEffects {
  const effects: AttackEffects = {};
  if (template.effects.slow) {
    effects.slow = {
      factor: Math.min(0.75, template.effects.slow.factor + (talent.slow ?? 0)),
      duration: template.effects.slow.duration + (talent.slowDuration ?? 0),
    };
  }
  if (template.effects.burn) {
    effects.burn = {
      dps: template.effects.burn.dps * dotMul * (1 + (talent.burnPct ?? 0)),
      duration: template.effects.burn.duration,
    };
  }
  if (template.effects.poison) {
    effects.poison = {
      dps: template.effects.poison.dps * dotMul * (1 + (talent.poisonPct ?? 0)),
      duration: template.effects.poison.duration,
    };
  }
  if (template.effects.stun) {
    effects.stun = {
      chance: Math.min(0.85, template.effects.stun.chance + (talent.stunChance ?? 0)),
      duration: template.effects.stun.duration + (talent.stunDuration ?? 0),
    };
  }
  return effects;
}

/** 灵兽成长属性：无灵根资质/功法/天赋加成，仅随成长等级与五行相生提升 */
export function deriveBeastStats(
  template: TowerTemplate,
  level: number,
  placedTemplates: TowerTemplate[] = [],
): DerivedTowerStats {
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, level));
  const levelMul = 1 + 0.25 * (lv - 1);
  const synergyCount = placedTemplates.filter(
    (other) => other.id !== template.id && isGeneratingPair(template.roots[0], other.roots[0]),
  ).length;
  const synergyBonus = synergyCount > 0 ? 0.1 : 0;
  const atk = template.atk * levelMul * (1 + synergyBonus);
  const interval = template.interval / (1 + 0.06 * (lv - 1));
  const range = template.range + 8 * (lv - 1);
  const potency = 1 + 0.1 * (lv - 1);
  return {
    atk,
    interval,
    range,
    aoeRadius: template.aoeRadius,
    armorPen: Math.min(0.9, template.armorPen),
    crit: Math.min(0.8, template.crit),
    critDmg: 0,
    effects: buildEffects(template, potency, {}),
    caveDamageReduction: 0,
    synergyBonus,
  };
}

/** 灵兽成长：仅消耗灵石 */
export function upgradeBeast(meta: MetaState, id: string): { ok: boolean; reason?: string } {
  const progress = meta.beastProgress[id];
  if (!progress || !meta.ownedBeasts.includes(id)) return { ok: false, reason: '尚未契约该灵兽' };
  if (progress.level >= TOWER_MAX_LEVEL) return { ok: false, reason: '灵兽已至成长上限' };
  const cost = towerUpgradeCost(progress.level);
  if (meta.spiritStones < cost) return { ok: false, reason: '灵石不足' };
  meta.spiritStones -= cost;
  progress.level += 1;
  return { ok: true };
}

export function upgradeTower(meta: MetaState, id: string): { ok: boolean; reason?: string } {
  const progress = meta.progress[id];
  if (!progress || !meta.ownedCultivators.includes(id)) return { ok: false, reason: '未拥有该修士' };
  if (progress.level >= TOWER_MAX_LEVEL) return { ok: false, reason: '已达最高境界' };
  const cost = towerUpgradeCost(progress.level);
  if (meta.spiritStones < cost) return { ok: false, reason: '灵石不足' };
  meta.spiritStones -= cost;
  progress.level += 1;
  progress.talentPoints += 1;
  return { ok: true };
}

export function upgradeGongfa(meta: MetaState, id: string): { ok: boolean; reason?: string } {
  const template = CULTIVATOR_BY_ID[id];
  const progress = meta.progress[id];
  if (!template || !progress) return { ok: false, reason: '未拥有该修士' };
  if (progress.gongfaLevel >= GONGFA_MAX_LEVEL) return { ok: false, reason: '功法已至圆满' };
  const cost = gongfaUpgradeCost(progress.gongfaLevel);
  if (meta.spiritStones < cost.stones) return { ok: false, reason: '灵石不足' };
  if ((meta.scrolls[template.scrollId] ?? 0) < cost.scrolls) return { ok: false, reason: '功法卷轴不足' };
  meta.spiritStones -= cost.stones;
  meta.scrolls[template.scrollId] -= cost.scrolls;
  progress.gongfaLevel += 1;
  return { ok: true };
}

export function activateTalent(
  meta: MetaState,
  id: string,
  nodeId: string,
): { ok: boolean; reason?: string } {
  const template = CULTIVATOR_BY_ID[id];
  const progress = meta.progress[id];
  const node = TALENT_BY_ID[nodeId];
  if (!template || !progress || !node) return { ok: false, reason: '无效天赋' };
  if (!availableTalents(template).some((n) => n.id === nodeId)) {
    return { ok: false, reason: '该灵根无法解锁此天赋' };
  }
  const check = canUnlockTalent(node, progress, meta.spiritStones);
  if (!check.ok) return check;
  meta.spiritStones -= node.cost;
  progress.talentPoints -= 1;
  progress.unlockedTalents.push(nodeId);
  return { ok: true };
}

export function upgradeCave(meta: MetaState): { ok: boolean; reason?: string } {
  if (meta.caveLevel >= CAVE_LEVELS.length) return { ok: false, reason: '护洞大阵已达圆满' };
  const cost = caveDef(meta.caveLevel).upgradeCost;
  if (meta.spiritStones < cost) return { ok: false, reason: '灵石不足' };
  meta.spiritStones -= cost;
  meta.caveLevel += 1;
  return { ok: true };
}
