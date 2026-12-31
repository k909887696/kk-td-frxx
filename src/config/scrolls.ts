import type { ScrollDef } from '../core/types';

export const SCROLLS: ScrollDef[] = [
  { id: 'scroll_sword', name: '青元剑诀卷轴', description: '提升墨尘的功法层数', color: '#e8c96b' },
  { id: 'scroll_ice', name: '玄冰诀卷轴', description: '提升苏凝的功法层数', color: '#70b8e8' },
  { id: 'scroll_fire', name: '聚火诀卷轴', description: '提升厉炎的功法层数', color: '#f07a5a' },
  { id: 'scroll_wood', name: '长春功卷轴', description: '提升青芜的功法层数', color: '#78c879' },
  { id: 'scroll_earth', name: '厚土阵卷轴', description: '提升磐石的功法层数', color: '#cfa06e' },
];

export const SCROLL_BY_ID: Record<string, ScrollDef> = Object.fromEntries(
  SCROLLS.map((s) => [s.id, s]),
);

export const ALL_SCROLL_IDS = SCROLLS.map((s) => s.id);
