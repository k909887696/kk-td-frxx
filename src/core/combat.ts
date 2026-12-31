import { FACTIONS, elementMultiplier } from '../config/elements';
import type { DerivedTowerStats, EnemyInstance, StatusEffects, TowerTemplate } from './types';

export interface DamageResult {
  damage: number;
  crit: boolean;
  dodged: boolean;
}

export function computeDamage(
  template: TowerTemplate,
  stats: DerivedTowerStats,
  enemy: EnemyInstance,
  rng: () => number = Math.random,
): DamageResult {
  const faction = FACTIONS[enemy.faction];
  if (faction.dodge > 0 && rng() < faction.dodge) {
    return { damage: 0, crit: false, dodged: true };
  }

  const elementMul = elementMultiplier(template.roots[0], enemy.element);
  const realmDiff = template.realm - enemy.realm;
  const realmMul = Math.max(0.55, Math.min(1.45, 1 + 0.15 * realmDiff));
  const isPhysical = template.roots[0] === 'metal' || template.roots[0] === 'earth';
  const resist = isPhysical ? faction.physicalResist : faction.spellResist;
  const armor = Math.max(0, enemy.armor * (1 - stats.armorPen));
  const crit = rng() < stats.crit;
  const critMul = crit ? 1.6 + stats.critDmg : 1;

  const damage = Math.max(
    1,
    Math.round(stats.atk * elementMul * realmMul * (1 - resist) * (1 - armor) * critMul),
  );
  return { damage, crit, dodged: false };
}

export function applyEffects(
  enemy: EnemyInstance,
  effects: DerivedTowerStats['effects'],
): void {
  const s: StatusEffects = enemy.statuses;
  if (effects.slow) {
    const factor = Math.min(0.75, effects.slow.factor);
    if (!s.slow || factor >= s.slow.factor) {
      s.slow = { factor, remaining: effects.slow.duration };
    } else {
      s.slow.remaining = Math.max(s.slow.remaining, effects.slow.duration);
    }
  }
  if (effects.poison) {
    s.poison = { dps: effects.poison.dps, remaining: effects.poison.duration };
  }
  if (effects.burn) {
    s.burn = { dps: effects.burn.dps, remaining: effects.burn.duration };
  }
  if (effects.stun && Math.random() < effects.stun.chance) {
    s.stun = { remaining: Math.max(s.stun?.remaining ?? 0, effects.stun.duration) };
  }
}

/** 推进中毒/灼烧，返回本帧持续伤害与移速系数 */
export function tickStatuses(
  enemy: EnemyInstance,
  dt: number,
): { dotDamage: number; speedMul: number; stunned: boolean } {
  const s = enemy.statuses;
  let dotDamage = 0;

  if (s.poison) {
    dotDamage += s.poison.dps * Math.min(dt, s.poison.remaining);
    s.poison.remaining -= dt;
    if (s.poison.remaining <= 0) delete s.poison;
  }
  if (s.burn) {
    dotDamage += s.burn.dps * Math.min(dt, s.burn.remaining);
    s.burn.remaining -= dt;
    if (s.burn.remaining <= 0) delete s.burn;
  }
  let speedMul = 1;
  if (s.slow) {
    speedMul = 1 - s.slow.factor;
    s.slow.remaining -= dt;
    if (s.slow.remaining <= 0) delete s.slow;
  }
  let stunned = false;
  if (s.stun) {
    stunned = s.stun.remaining > 0;
    s.stun.remaining -= dt;
    if (s.stun.remaining <= 0) delete s.stun;
  }
  return { dotDamage, speedMul, stunned };
}
