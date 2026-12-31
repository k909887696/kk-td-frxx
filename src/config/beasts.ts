import type { TowerTemplate } from '../core/types';

export interface SpiritBeastTemplate extends TowerTemplate {
  /** 灵兽种类称谓，如「赤焰灵狐」 */
  species: string;
  /** 血脉特性说明 */
  trait: string;
}

/**
 * 契约灵兽：与修士共用灵脉阵位与上阵上限，无灵根天赋/功法，成长仅消耗灵石，
 * 但可与修士按主属性触发五行相生（+10% 攻击），并按五行相克克制妖邪。
 */
export const SPIRIT_BEASTS: SpiritBeastTemplate[] = [
  {
    id: 'chiyan',
    name: '赤焰狐',
    title: '火灵兽',
    species: '赤焰灵狐',
    trait: '狐火：攻击灼烧妖邪并溅射周围敌群。',
    roots: ['fire'],
    realm: 1,
    gongfa: '狐火血脉',
    scrollId: '',
    atk: 20,
    range: 108,
    interval: 1.0,
    kind: 'aoe',
    aoeRadius: 40,
    armorPen: 0,
    crit: 0.06,
    effects: { burn: { dps: 5, duration: 2.5 } },
    cost: 55,
    unlockLevel: 1,
    color: '#f28a5c',
  },
  {
    id: 'xuanjia',
    name: '玄甲龟',
    title: '土灵兽',
    species: '玄甲灵龟',
    trait: '震地：重踏震晕范围内妖邪，破甲较高。',
    roots: ['earth'],
    realm: 1,
    gongfa: '玄甲血脉',
    scrollId: '',
    atk: 22,
    range: 98,
    interval: 1.6,
    kind: 'stun',
    aoeRadius: 48,
    armorPen: 0.15,
    crit: 0.05,
    effects: { stun: { chance: 0.22, duration: 0.7 } },
    cost: 60,
    unlockLevel: 1,
    color: '#b89b6a',
  },
  {
    id: 'qingluan',
    name: '青鸾',
    title: '木灵兽',
    species: '青鸾灵鸟',
    trait: '青鸾风羽：风刃染毒并迟滞敌群。',
    roots: ['wood'],
    realm: 1,
    gongfa: '青鸾血脉',
    scrollId: '',
    atk: 15,
    range: 132,
    interval: 0.95,
    kind: 'poison',
    aoeRadius: 56,
    armorPen: 0,
    crit: 0.05,
    effects: { poison: { dps: 6, duration: 3 }, slow: { factor: 0.22, duration: 1.5 } },
    cost: 80,
    unlockLevel: 1,
    color: '#7fc7a7',
  },
  {
    id: 'jinchi',
    name: '金羽鹰',
    title: '金灵兽',
    species: '金翅灵鹰',
    trait: '裂空：金羽贯甲，高暴击单体狙杀。',
    roots: ['metal'],
    realm: 1,
    gongfa: '金羽血脉',
    scrollId: '',
    atk: 30,
    range: 122,
    interval: 1.15,
    kind: 'single',
    aoeRadius: 0,
    armorPen: 0.35,
    crit: 0.12,
    effects: {},
    cost: 70,
    unlockLevel: 2,
    color: '#e6cf8c',
  },
];

export const BEAST_BY_ID: Record<string, SpiritBeastTemplate> = Object.fromEntries(
  SPIRIT_BEASTS.map((b) => [b.id, b]),
);

/** 初始契约灵兽 */
export const INITIAL_BEAST_IDS = ['chiyan'];
