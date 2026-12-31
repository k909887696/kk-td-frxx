import type { Faction, LevelDef, MonsterTier, WaveGroup } from '../core/types';

const g = (
  faction: Faction,
  tier: MonsterTier,
  count: number,
  interval: number,
  extra: Partial<WaveGroup> = {},
): WaveGroup => ({ faction, tier, count, interval, ...extra });

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: '七玄门 · 山门小径',
    subtitle: '练气妖兽试探山门，末波金丹妖王压境',
    realmShift: 0,
    paths: [[
      { x: -20, y: 130 },
      { x: 180, y: 130 },
      { x: 180, y: 410 },
      { x: 380, y: 410 },
      { x: 380, y: 130 },
      { x: 580, y: 130 },
      { x: 580, y: 410 },
      { x: 780, y: 410 },
      { x: 780, y: 230 },
      { x: 900, y: 230 },
    ]],
    slots: [
      { id: 1, x: 90, y: 210 }, { id: 2, x: 250, y: 210 },
      { id: 3, x: 250, y: 330 }, { id: 4, x: 310, y: 70 },
      { id: 5, x: 470, y: 210 }, { id: 6, x: 470, y: 330 },
      { id: 7, x: 660, y: 210 }, { id: 8, x: 660, y: 330 },
      { id: 9, x: 840, y: 330 }, { id: 10, x: 840, y: 140 },
    ],
    waves: [
      { groups: [g('beast', 'minion', 5, 1.0)], scrollDrop: 'scroll_sword' },
      { groups: [g('ghost', 'minion', 6, 0.95)] },
      { groups: [g('demon', 'minion', 5, 0.9), g('beast', 'elite', 1, 1, { delay: 2 })], scrollDrop: 'scroll_ice' },
      { groups: [g('beast', 'minion', 4, 0.8), g('ghost', 'minion', 4, 0.85, { delay: 1 }), g('demon', 'minion', 3, 0.8, { delay: 2 })] },
      { groups: [g('ghost', 'elite', 2, 1.6), g('demon', 'minion', 6, 0.8, { delay: 1 })] },
      { groups: [g('beast', 'minion', 5, 0.7), g('ghost', 'minion', 5, 0.7, { delay: 1 }), g('beast', 'elite', 2, 1.8, { delay: 3 })], scrollDrop: 'scroll_fire' },
      { groups: [g('demon', 'elite', 3, 1.4), g('ghost', 'minion', 6, 0.75, { delay: 1 })] },
      { groups: [g('beast', 'minion', 6, 0.65), g('demon', 'minion', 6, 0.65, { delay: 1 }), g('ghost', 'elite', 2, 1.6, { delay: 3 }), g('demon', 'elite', 1, 1.6, { delay: 6 })] },
      { groups: [g('beast', 'elite', 2, 1.5), g('ghost', 'elite', 1, 1.5, { delay: 1 }), g('demon', 'elite', 1, 1.5, { delay: 2 }), g('ghost', 'minion', 8, 0.6, { delay: 1 })], scrollDrop: 'scroll_sword' },
      { groups: [g('beast', 'miniBoss', 1, 1, { realm: 2 }), g('demon', 'elite', 2, 1.6, { delay: 2 }), g('beast', 'minion', 6, 0.7, { delay: 4 })], scrollDrop: 'scroll_ice' },
    ],
    rewardSpiritStones: 120,
    rewardScrolls: ['scroll_wood', 'scroll_earth'],
    unlockCultivators: ['qingwu', 'panshi'],
    unlockSpiritBeasts: ['xuanjia', 'qingluan'],
  },
  {
    id: 2,
    name: '黄枫谷 · 灵脉阵地',
    subtitle: '双路灵脉夹击，筑基成群，元婴老魔现身',
    realmShift: 0,
    paths: [
      [
        { x: -20, y: 100 }, { x: 170, y: 100 }, { x: 170, y: 270 },
        { x: 350, y: 270 }, { x: 350, y: 100 }, { x: 520, y: 100 },
        { x: 520, y: 270 }, { x: 620, y: 270 }, { x: 780, y: 270 }, { x: 900, y: 270 },
      ],
      [
        { x: -20, y: 440 }, { x: 200, y: 440 }, { x: 200, y: 330 },
        { x: 400, y: 330 }, { x: 400, y: 440 }, { x: 570, y: 440 },
        { x: 570, y: 330 }, { x: 620, y: 330 }, { x: 620, y: 270 },
        { x: 780, y: 270 }, { x: 900, y: 270 },
      ],
    ],
    slots: [
      { id: 1, x: 90, y: 190 }, { id: 2, x: 90, y: 350 },
      { id: 3, x: 270, y: 180 }, { id: 4, x: 270, y: 380 },
      { id: 5, x: 450, y: 180 }, { id: 6, x: 460, y: 385 },
      { id: 7, x: 590, y: 180 }, { id: 8, x: 670, y: 180 },
      { id: 9, x: 670, y: 370 }, { id: 10, x: 520, y: 380 },
      { id: 11, x: 840, y: 200 }, { id: 12, x: 840, y: 340 },
    ],
    waves: [
      { groups: [g('beast', 'minion', 6, 0.9), g('ghost', 'minion', 4, 0.9, { delay: 1, pathIndex: 1 })] },
      { groups: [g('demon', 'minion', 6, 0.8), g('demon', 'elite', 2, 1.6, { delay: 2 })] },
      { groups: [g('ghost', 'elite', 3, 1.5), g('beast', 'minion', 8, 0.7, { delay: 1 })], scrollDrop: 'scroll_wood' },
      { groups: [g('beast', 'minion', 6, 0.7, { realm: 1 }), g('ghost', 'minion', 6, 0.7, { realm: 1, pathIndex: 1 })] },
      { groups: [g('beast', 'elite', 3, 1.4), g('demon', 'elite', 2, 1.4, { delay: 1 }), g('demon', 'minion', 6, 0.65, { delay: 2 })], scrollDrop: 'scroll_earth' },
      { groups: [g('ghost', 'miniBoss', 1, 1, { realm: 2 }), g('ghost', 'minion', 8, 0.65, { delay: 1 })] },
      { groups: [g('demon', 'minion', 6, 0.6, { realm: 1 }), g('beast', 'minion', 6, 0.6, { realm: 1, pathIndex: 1 }), g('demon', 'elite', 3, 1.4, { delay: 2 })] },
      { groups: [g('demon', 'elite', 3, 1.3, { realm: 2 }), g('ghost', 'minion', 8, 0.6, { realm: 1, delay: 1 })], scrollDrop: 'scroll_fire' },
      { groups: [g('ghost', 'elite', 3, 1.3, { realm: 2 }), g('beast', 'elite', 2, 1.3, { realm: 2, pathIndex: 1 }), g('beast', 'minion', 10, 0.55, { realm: 1, delay: 1 })] },
      { groups: [g('demon', 'miniBoss', 1, 1, { realm: 3 }), g('demon', 'elite', 3, 1.4, { realm: 2, delay: 2 })], scrollDrop: 'scroll_sword' },
      { groups: [g('beast', 'elite', 2, 1.3, { realm: 2 }), g('ghost', 'elite', 2, 1.3, { realm: 2, pathIndex: 1 }), g('demon', 'elite', 1, 1.3, { realm: 2, delay: 1 }), g('ghost', 'minion', 12, 0.5, { realm: 1, delay: 2 })] },
      { groups: [g('demon', 'boss', 1, 1, { realm: 3 }), g('beast', 'miniBoss', 1, 1, { realm: 2, delay: 3, pathIndex: 1 }), g('demon', 'elite', 3, 1.5, { realm: 2, delay: 2 })], scrollDrop: 'scroll_ice' },
    ],
    rewardSpiritStones: 260,
    rewardScrolls: ['scroll_sword', 'scroll_fire'],
    unlockCultivators: [],
    unlockSpiritBeasts: ['jinchi'],
  },
];

export const LEVEL_BY_ID: Record<number, LevelDef> = Object.fromEntries(
  LEVELS.map((l) => [l.id, l]),
);
