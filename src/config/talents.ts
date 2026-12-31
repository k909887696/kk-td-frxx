import type { Element, TalentNode } from '../core/types';

const branch = (
  element: Element,
  nodes: Array<{ name: string; description: string; effects: TalentNode['effects'] }>,
): TalentNode[] =>
  nodes.map((n, i) => ({
    id: `${element}_${i + 1}`,
    branch: element,
    name: n.name,
    description: n.description,
    tier: i + 1,
    cost: 40 * (i + 1),
    requires: i > 0 ? `${element}_${i}` : undefined,
    effects: n.effects,
  }));

export const TALENT_NODES: TalentNode[] = [
  ...branch('metal', [
    { name: '锐金', description: '攻击 +12%', effects: { atkPct: 0.12 } },
    { name: '锋芒', description: '破甲 +15%', effects: { armorPen: 0.15 } },
    { name: '剑意', description: '暴击率 +10%', effects: { crit: 0.1 } },
    { name: '金丹剑心', description: '攻击 +25%，射程 +15', effects: { atkPct: 0.25, range: 15 } },
  ]),
  ...branch('wood', [
    { name: '生木', description: '攻速 +10%', effects: { attackSpeedPct: 0.1 } },
    { name: '缠绕', description: '减速效果 +15%', effects: { slow: 0.15 } },
    { name: '毒蔓', description: '中毒伤害 +30%', effects: { poisonPct: 0.3 } },
    { name: '长春之意', description: '持续伤害 +40%，攻速 +10%', effects: { dotPct: 0.4, attackSpeedPct: 0.1 } },
  ]),
  ...branch('water', [
    { name: '凝水', description: '减速效果 +10%', effects: { slow: 0.1 } },
    { name: '寒阵', description: '减速时长 +0.5 秒', effects: { slowDuration: 0.5 } },
    { name: '冰封', description: '范围 +15', effects: { aoeRadius: 15 } },
    { name: '玄冰灵心', description: '减速效果 +20%，攻速 +12%', effects: { slow: 0.2, attackSpeedPct: 0.12 } },
  ]),
  ...branch('fire', [
    { name: '燎原', description: '范围 +12', effects: { aoeRadius: 12 } },
    { name: '炽焰', description: '灼烧伤害 +25%', effects: { burnPct: 0.25 } },
    { name: '爆炎', description: '暴击伤害 +25%', effects: { critDmg: 0.25 } },
    { name: '焚天火意', description: '攻击 +20%，灼烧伤害 +35%', effects: { atkPct: 0.2, burnPct: 0.35 } },
  ]),
  ...branch('earth', [
    { name: '厚土', description: '射程 +10', effects: { range: 10 } },
    { name: '磐石', description: '眩晕几率 +10%', effects: { stunChance: 0.1 } },
    { name: '镇岳', description: '眩晕时长 +0.3 秒', effects: { stunDuration: 0.3 } },
    { name: '地脉护洞', description: '洞府受到的伤害 -8%', effects: { caveDamageReduction: 0.08 } },
  ]),
  {
    id: 'cross_metal_water',
    branch: 'cross',
    name: '金水相生',
    description: '金水双灵根：攻速 +12%，减速 +10%',
    tier: 2,
    cost: 80,
    roots: ['metal', 'water'],
    effects: { attackSpeedPct: 0.12, slow: 0.1 },
  },
  {
    id: 'cross_water_wood',
    branch: 'cross',
    name: '水生木',
    description: '水木双灵根：中毒伤害 +25%，攻速 +8%',
    tier: 2,
    cost: 80,
    roots: ['water', 'wood'],
    effects: { poisonPct: 0.25, attackSpeedPct: 0.08 },
  },
  {
    id: 'cross_wood_fire',
    branch: 'cross',
    name: '木火通明',
    description: '木火双灵根：灼烧伤害 +30%，攻击 +10%',
    tier: 2,
    cost: 80,
    roots: ['wood', 'fire'],
    effects: { burnPct: 0.3, atkPct: 0.1 },
  },
  {
    id: 'cross_fire_earth',
    branch: 'cross',
    name: '火土熔金',
    description: '火土双灵根：范围 +15，眩晕几率 +8%',
    tier: 2,
    cost: 80,
    roots: ['fire', 'earth'],
    effects: { aoeRadius: 15, stunChance: 0.08 },
  },
  {
    id: 'cross_earth_metal',
    branch: 'cross',
    name: '土生金',
    description: '土金双灵根：破甲 +20%，射程 +15',
    tier: 2,
    cost: 80,
    roots: ['earth', 'metal'],
    effects: { armorPen: 0.2, range: 15 },
  },
];

export const TALENT_BY_ID: Record<string, TalentNode> = Object.fromEntries(
  TALENT_NODES.map((n) => [n.id, n]),
);
