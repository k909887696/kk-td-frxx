import type { CaveLevelDef } from '../core/types';

export const STARTING_SPIRIT_STONES = 220;

export const TOWER_MAX_LEVEL = 5;
export const GONGFA_MAX_LEVEL = 5;
export const TOWER_UPGRADE_COSTS = [0, 60, 110, 170, 240];
export const TALENT_POINT_COST_PER_TIER = 40;

export function towerUpgradeCost(level: number): number {
  return TOWER_UPGRADE_COSTS[level] ?? Infinity;
}

export function gongfaUpgradeCost(level: number): { stones: number; scrolls: number } {
  return { stones: 60 * level, scrolls: level };
}

export const CAVE_LEVELS: CaveLevelDef[] = [
  { level: 1, hp: 120, regen: 0, incomePct: 0, maxTowers: 3, upgradeCost: 120 },
  { level: 2, hp: 200, regen: 1, incomePct: 0.1, maxTowers: 4, upgradeCost: 260 },
  { level: 3, hp: 300, regen: 2, incomePct: 0.2, maxTowers: 5, upgradeCost: 480 },
  { level: 4, hp: 420, regen: 3, incomePct: 0.3, maxTowers: 6, upgradeCost: 800 },
  { level: 5, hp: 560, regen: 5, incomePct: 0.4, maxTowers: 7, upgradeCost: Infinity },
];

export const WAVE_CLEAR_STONES_BASE = 25;
export const WAVE_CLEAR_STONES_PER_WAVE = 8;
