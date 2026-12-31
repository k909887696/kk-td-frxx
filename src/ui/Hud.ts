import { LEVEL_BY_ID } from '../config/levels';
import { debugState } from '../core/debug';
import { caveDef } from '../core/progression';
import type { GameState, MetaState } from '../core/types';

export type ModalKind = 'none' | 'talent' | 'levels' | 'result';
export type LeftSection = 'none' | 'cultivators' | 'beasts' | 'cave' | 'scrolls';
export type RightSection = 'none' | 'detail' | 'info' | 'help';

export interface UiContext {
  meta: MetaState;
  state: GameState;
  placingTemplateId: string | null;
  selectedTowerId: string | null;
  selectedSlotId: number | null;
  modal: ModalKind;
  toast: string;
  openLeft: LeftSection;
  openRight: RightSection;
  showMore: boolean;
  popoverPos: { x: number; y: number } | null;
}

export function renderHud(ctx: UiContext): string {
  const { meta, state, showMore } = ctx;
  const level = LEVEL_BY_ID[state.levelId];
  const totalWaves = level?.waves.length ?? 0;
  const hpRatio = state.caveMaxHp > 0 ? state.caveHp / state.caveMaxHp : 0;
  const maxTowers = caveDef(meta.caveLevel).maxTowers;

  return `
    <div class="brand">凡人修仙传 · 护洞录<small>${level?.name ?? ''}</small></div>
    <div class="stats">
      <div class="stat"><span class="label">灵石</span><b>◆ ${debugState.infiniteStones ? '∞' : meta.spiritStones}</b></div>
      <div class="stat">
        <span class="label">洞府耐久</span>
        <div class="hp-track"><div class="hp-fill ${hpRatio < 0.35 ? 'low' : ''}" style="width:${Math.round(hpRatio * 100)}%"></div></div>
        <b>${Math.ceil(state.caveHp)}/${state.caveMaxHp}</b>
      </div>
      <div class="stat"><span class="label">波次</span><b>${state.waveIndex}/${totalWaves}</b></div>
    </div>
    <div class="controls">
      ${state.phase === 'prepare' && state.waveIndex < totalWaves
        ? `<button class="primary" data-action="start-wave">▶ 开波 ${state.waveIndex + 1}</button>`
        : ''}
      ${state.phase === 'running'
        ? `<button data-action="toggle-pause">${state.paused ? '▶ 继续' : '⏸ 暂停'}</button>`
        : ''}
      <button class="${state.speed === 2 ? 'active' : ''}" data-action="toggle-speed">${state.speed}x</button>
      <button class="${showMore ? 'active' : ''}" data-action="toggle-more">更多 ▾</button>
    </div>
    ${showMore ? `
      <div class="more-menu" data-stop="1">
        <div class="kv"><span>上阵</span><b>${state.towers.length}/${maxTowers}</b></div>
        <div class="kv"><span>洞府等级</span><b>Lv.${meta.caveLevel}</b></div>
        <button data-action="levels">关卡选择</button>
        <button data-action="reset-camera">重置视角 (R)</button>
        <button class="${debugState.infiniteStones ? 'active' : ''}" data-action="toggle-infinite">无限灵石 ${debugState.infiniteStones ? '开' : '关'}</button>
        <button class="danger" data-action="restart">重开本关</button>
      </div>` : ''}
  `;
}
