import type { Element, Faction, FactionDef } from '../core/types';

export const ELEMENTS: Element[] = ['metal', 'wood', 'water', 'fire', 'earth'];

export const ELEMENT_INFO: Record<Element, { name: string; color: string; glyph: string }> = {
  metal: { name: '金', color: '#e8c96b', glyph: '金' },
  wood: { name: '木', color: '#78c879', glyph: '木' },
  water: { name: '水', color: '#70b8e8', glyph: '水' },
  fire: { name: '火', color: '#f07a5a', glyph: '火' },
  earth: { name: '土', color: '#cfa06e', glyph: '土' },
};

/** 相克：金克木、木克土、土克水、水克火、火克金 */
export const COUNTERS: Record<Element, Element> = {
  metal: 'wood',
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
};

/** 相生：金生水、水生木、木生火、火生土、土生金 */
export const GENERATES: Record<Element, Element> = {
  metal: 'water',
  water: 'wood',
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
};

export const FACTIONS: Record<Faction, FactionDef> = {
  beast: {
    id: 'beast',
    name: '妖兽',
    hpMul: 1.2,
    atkMul: 0.95,
    dodge: 0,
    physicalResist: 0.15,
    spellResist: 0,
    armorPen: 0,
    caveDamageMul: 1,
    color: '#8fbf6a',
  },
  ghost: {
    id: 'ghost',
    name: '鬼修',
    hpMul: 0.9,
    atkMul: 1.0,
    dodge: 0.08,
    physicalResist: 0,
    spellResist: 0.15,
    armorPen: 0,
    caveDamageMul: 1.25,
    color: '#9c8fd6',
  },
  demon: {
    id: 'demon',
    name: '魔修',
    hpMul: 0.85,
    atkMul: 1.3,
    dodge: 0,
    physicalResist: 0,
    spellResist: 0,
    armorPen: 0.25,
    caveDamageMul: 1.2,
    color: '#d95c6a',
  },
};

export const ROOT_QUALITY: Record<number, number> = {
  1: 0.2,
  2: 0.12,
  3: 0.06,
  5: 0,
};

export function elementMultiplier(attack: Element, defend: Element): number {
  if (COUNTERS[attack] === defend) return 1.3;
  if (COUNTERS[defend] === attack) return 0.8;
  return 1;
}

export function isGeneratingPair(a: Element, b: Element): boolean {
  return GENERATES[a] === b || GENERATES[b] === a;
}
