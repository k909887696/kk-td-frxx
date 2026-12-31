import type { MonsterTemplate, MonsterTier } from '../core/types';

export const TIER_DEFAULT_REALM: Record<MonsterTier, number> = {
  minion: 0,
  elite: 1,
  miniBoss: 2,
  boss: 3,
};

export const TIER_LABEL: Record<MonsterTier, string> = {
  minion: '小怪',
  elite: '精英',
  miniBoss: '小Boss',
  boss: '大Boss',
};

export const TIER_BASE: Record<MonsterTier, { hp: number; atk: number; speed: number; bounty: number; armor: number }> = {
  minion: { hp: 55, atk: 6, speed: 62, bounty: 7, armor: 0.02 },
  elite: { hp: 150, atk: 14, speed: 54, bounty: 20, armor: 0.08 },
  miniBoss: { hp: 360, atk: 30, speed: 44, bounty: 75, armor: 0.16 },
  boss: { hp: 900, atk: 65, speed: 38, bounty: 220, armor: 0.24 },
};

export const MONSTERS: MonsterTemplate[] = [
  { id: 'beast_minion', name: '铁脊妖狼', faction: 'beast', tier: 'minion', element: 'wood', hpBase: 55, atkBase: 6, speed: 62, bounty: 7, armor: 0.02, radius: 11, color: '#8fbf6a' },
  { id: 'ghost_minion', name: '阴魂', faction: 'ghost', tier: 'minion', element: 'water', hpBase: 55, atkBase: 6, speed: 68, bounty: 7, armor: 0.02, radius: 10, color: '#9c8fd6' },
  { id: 'demon_minion', name: '血魔修', faction: 'demon', tier: 'minion', element: 'fire', hpBase: 55, atkBase: 6, speed: 60, bounty: 7, armor: 0.02, radius: 10, color: '#d95c6a' },
  { id: 'beast_elite', name: '赤炎蛤蟆', faction: 'beast', tier: 'elite', element: 'earth', hpBase: 150, atkBase: 14, speed: 54, bounty: 20, armor: 0.08, radius: 15, color: '#a8c055' },
  { id: 'ghost_elite', name: '白骨鬼修', faction: 'ghost', tier: 'elite', element: 'water', hpBase: 150, atkBase: 14, speed: 58, bounty: 20, armor: 0.08, radius: 14, color: '#b6a8e8' },
  { id: 'demon_elite', name: '噬灵魔修', faction: 'demon', tier: 'elite', element: 'metal', hpBase: 150, atkBase: 14, speed: 56, bounty: 20, armor: 0.08, radius: 14, color: '#e06a72' },
  { id: 'beast_miniBoss', name: '金丹妖王', faction: 'beast', tier: 'miniBoss', element: 'earth', hpBase: 360, atkBase: 30, speed: 44, bounty: 75, armor: 0.16, radius: 20, color: '#6ea848' },
  { id: 'ghost_miniBoss', name: '元婴阴君', faction: 'ghost', tier: 'miniBoss', element: 'water', hpBase: 360, atkBase: 30, speed: 46, bounty: 75, armor: 0.16, radius: 20, color: '#7f6ec8' },
  { id: 'demon_miniBoss', name: '元婴魔将', faction: 'demon', tier: 'miniBoss', element: 'fire', hpBase: 360, atkBase: 30, speed: 45, bounty: 75, armor: 0.16, radius: 20, color: '#c84256' },
  { id: 'beast_boss', name: '化神妖尊', faction: 'beast', tier: 'boss', element: 'wood', hpBase: 900, atkBase: 65, speed: 38, bounty: 220, armor: 0.24, radius: 26, color: '#4f9c4c' },
  { id: 'ghost_boss', name: '元婴鬼祖', faction: 'ghost', tier: 'boss', element: 'water', hpBase: 900, atkBase: 65, speed: 40, bounty: 220, armor: 0.24, radius: 26, color: '#6a58b8' },
  { id: 'demon_boss', name: '元婴老魔', faction: 'demon', tier: 'boss', element: 'fire', hpBase: 900, atkBase: 65, speed: 39, bounty: 220, armor: 0.24, radius: 26, color: '#b82c44' },
];

export const MONSTER_BY_ID: Record<string, MonsterTemplate> = Object.fromEntries(
  MONSTERS.map((m) => [m.id, m]),
);

export function monsterTemplate(faction: MonsterTemplate['faction'], tier: MonsterTier): MonsterTemplate {
  return MONSTER_BY_ID[`${faction}_${tier}`];
}
