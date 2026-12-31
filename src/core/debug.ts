import type { MetaState } from './types';

/** 测试版调试开关：默认开启无限灵石，便于快速验证全部养成与关卡 */
export const debugState = {
  infiniteStones: true,
};

export const DEBUG_STONES = 999999;

export function applyInfiniteStones(meta: MetaState): void {
  if (debugState.infiniteStones) {
    meta.spiritStones = DEBUG_STONES;
  }
}
