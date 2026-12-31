import { TALENT_BY_ID, TALENT_NODES } from '../config/talents';
import type { CultivarProgress, TalentEffects, TalentNode, TowerTemplate } from './types';

/** 天赋图由修士灵根决定：主灵根 4 层分支 + 副灵根组合解锁的交叉节点 */
export function availableTalents(template: TowerTemplate): TalentNode[] {
  const primary = template.roots[0];
  const isPseudoRoot = template.roots.length === 5;
  return TALENT_NODES.filter((node) => {
    if (node.branch === primary) return true;
    if (node.branch !== 'cross') return false;
    if (isPseudoRoot || node.roots === 'all') return true;
    return node.roots !== undefined && node.roots.every((root) => template.roots.includes(root));
  });
}

export function canUnlockTalent(
  node: TalentNode,
  progress: CultivarProgress,
  spiritStones: number,
): { ok: boolean; reason?: string } {
  if (progress.unlockedTalents.includes(node.id)) {
    return { ok: false, reason: '已激活' };
  }
  if (progress.talentPoints < 1) {
    return { ok: false, reason: '天赋点不足' };
  }
  if (spiritStones < node.cost) {
    return { ok: false, reason: '灵石不足' };
  }
  if (node.requires && !progress.unlockedTalents.includes(node.requires)) {
    return { ok: false, reason: `需先激活「${TALENT_BY_ID[node.requires].name}」` };
  }
  if (node.branch === 'cross') {
    const hasMain = progress.unlockedTalents.some((id) => TALENT_BY_ID[id]?.branch !== 'cross');
    if (!hasMain) return { ok: false, reason: '需先激活主灵根分支节点' };
  }
  return { ok: true };
}

const EFFECT_KEYS: Array<keyof TalentEffects> = [
  'atkPct', 'atkFlat', 'attackSpeedPct', 'range', 'crit', 'critDmg', 'armorPen',
  'slow', 'slowDuration', 'aoeRadius', 'burnPct', 'poisonPct', 'dotPct',
  'stunChance', 'stunDuration', 'caveDamageReduction',
];

export function sumTalentEffects(unlockedTalents: string[]): TalentEffects {
  const total: TalentEffects = {};
  for (const id of unlockedTalents) {
    const node = TALENT_BY_ID[id];
    if (!node) continue;
    for (const key of EFFECT_KEYS) {
      const value = node.effects[key];
      if (typeof value === 'number') {
        total[key] = (total[key] ?? 0) + value;
      }
    }
  }
  return total;
}
