import { BEAST_BY_ID, SPIRIT_BEASTS } from './beasts';
import { CULTIVATORS, CULTIVATOR_BY_ID } from './cultivators';
import type { TowerTemplate } from '../core/types';

/** 全部可上阵单位（修士 + 契约灵兽）的统一注册表 */
export const ALL_UNITS: TowerTemplate[] = [...CULTIVATORS, ...SPIRIT_BEASTS];

export const UNIT_BY_ID: Record<string, TowerTemplate> = {
  ...CULTIVATOR_BY_ID,
  ...BEAST_BY_ID,
};

export function isSpiritBeast(id: string): boolean {
  return Boolean(BEAST_BY_ID[id]);
}

export function unitName(id: string): string {
  return UNIT_BY_ID[id]?.name ?? id;
}
