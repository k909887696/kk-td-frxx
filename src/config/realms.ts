import type { RealmDef } from '../core/types';

export const REALMS: RealmDef[] = [
  { index: 0, name: '练气', coef: 1 },
  { index: 1, name: '筑基', coef: 2.5 },
  { index: 2, name: '金丹', coef: 6 },
  { index: 3, name: '元婴', coef: 14 },
  { index: 4, name: '化神', coef: 30 },
  { index: 5, name: '炼虚', coef: 60 },
  { index: 6, name: '合体', coef: 120 },
  { index: 7, name: '大乘', coef: 240 },
  { index: 8, name: '渡劫', coef: 480 },
];

export function realmName(index: number): string {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, index))].name;
}

export function realmCoef(index: number): number {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, index))].coef;
}
