import './ui/styles.css';
import { SPIRIT_BEASTS } from './config/beasts';
import { CULTIVATOR_BY_ID } from './config/cultivators';
import { LEVEL_BY_ID } from './config/levels';
import { isSpiritBeast, unitName } from './config/units';
import {
  activateTalent,
  caveDef,
  createInitialMeta,
  upgradeBeast,
  upgradeCave,
  upgradeGongfa,
  upgradeTower,
} from './core/progression';
import {
  createGameState,
  deployTower,
  recomputeTowerStats,
  startNextWave,
  withdrawTower,
} from './core/GameState';
import { stepSimulation } from './core/Simulation';
import { applyInfiniteStones, debugState } from './core/debug';
import type { GameState, MetaState } from './core/types';
import { Renderer } from './render/Renderer';
import { renderHud, type LeftSection, type ModalKind, type RightSection, type UiContext } from './ui/Hud';
import {
  renderDrawer,
  renderLeftRail,
  renderModal,
  renderPlacementPopover,
  renderRightRail,
  renderTip,
  renderToast,
} from './ui/Panels';

const SAVE_KEY = 'fanren-xiuxian-td-save-v1';

function loadMeta(): MetaState {
  const base = createInitialMeta();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MetaState>;
    const baseBeastProgress = Object.fromEntries(SPIRIT_BEASTS.map((b) => [b.id, { level: 1 }]));
    return {
      ...base,
      ...parsed,
      progress: { ...base.progress, ...(parsed.progress ?? {}) },
      beastProgress: { ...baseBeastProgress, ...(parsed.beastProgress ?? {}) },
      scrolls: { ...base.scrolls, ...(parsed.scrolls ?? {}) },
      ownedCultivators: Array.isArray(parsed.ownedCultivators) ? parsed.ownedCultivators : base.ownedCultivators,
      ownedBeasts: Array.isArray(parsed.ownedBeasts) ? parsed.ownedBeasts : base.ownedBeasts,
      unlockedLevels: Array.isArray(parsed.unlockedLevels) ? parsed.unlockedLevels : base.unlockedLevels,
      clearedLevels: Array.isArray(parsed.clearedLevels) ? parsed.clearedLevels : base.clearedLevels,
      currentLevelId: parsed.currentLevelId && LEVEL_BY_ID[parsed.currentLevelId] ? parsed.currentLevelId : 1,
    };
  } catch {
    return base;
  }
}

function saveMeta(meta: MetaState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  } catch {
    // 浏览器禁用存储时忽略
  }
}

const app = document.getElementById('app');
if (!app) throw new Error('缺少 #app 容器');
app.innerHTML = `
  <div class="topbar" id="hud"></div>
  <div class="layout">
    <div class="rail" id="left-rail"></div>
    <div class="stage-wrap">
      <canvas id="game"></canvas>
      <div id="popover-root"></div>
      <div class="stage-caption" id="tip"></div>
    </div>
    <div class="rail" id="right-rail"></div>
  </div>
  <div id="drawer-root"></div>
  <div id="modal-root"></div>
  <div id="toast-root"></div>
`;

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
if (!canvas) throw new Error('缺少 #game 画布');
const gameCanvas = canvas;
const hudEl = document.getElementById('hud')!;
const leftRailEl = document.getElementById('left-rail')!;
const rightRailEl = document.getElementById('right-rail')!;
const popoverRoot = document.getElementById('popover-root')!;
const drawerRoot = document.getElementById('drawer-root')!;
const tipEl = document.getElementById('tip')!;
const modalRoot = document.getElementById('modal-root')!;
const toastRoot = document.getElementById('toast-root')!;

const renderer = new Renderer(canvas);
let meta = loadMeta();
applyInfiniteStones(meta);
let state: GameState = createGameState(meta, meta.currentLevelId);
let placingTemplateId: string | null = null;
let selectedTowerId: string | null = null;
let selectedSlotId: number | null = null;
let openLeft: LeftSection = 'none';
let openRight: RightSection = 'none';
let showMore = false;
let modal: ModalKind = 'none';
let toast = '';
let toastTimer: number | undefined;
let prevPhase = state.phase;

function showToast(message: string): void {
  toast = message;
  if (toastTimer !== undefined) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast = '';
    refreshUi(false);
  }, 2600);
  refreshUi();
}

function context(): UiContext {
  const raw = selectedSlotId !== null ? renderer.projectSlot(selectedSlotId) : null;
  const popoverPos = raw
    ? {
        x: Math.max(140, Math.min(gameCanvas.clientWidth - 140, raw.x)),
        y: Math.max(230, Math.min(gameCanvas.clientHeight - 16, raw.y)),
      }
    : null;
  return {
    meta, state, placingTemplateId, selectedTowerId, selectedSlotId,
    modal, toast, openLeft, openRight, showMore, popoverPos,
  };
}

const uiCache: Record<string, string> = {};

/** 仅当 HTML 变化且鼠标未悬停于该区域时重绘，避免按钮 :hover 闪烁 */
function setRegionHtml(el: HTMLElement, key: string, html: string, force: boolean): void {
  if (uiCache[key] === html) return;
  if (!force) {
    const hovered = document.querySelector(':hover');
    if (hovered && el.contains(hovered)) return;
  }
  uiCache[key] = html;
  el.innerHTML = html;
}

function refreshUi(force = true): void {
  applyInfiniteStones(meta);
  const ctx = context();
  setRegionHtml(hudEl, 'hud', renderHud(ctx), force);
  setRegionHtml(leftRailEl, 'leftRail', renderLeftRail(ctx), force);
  setRegionHtml(rightRailEl, 'rightRail', renderRightRail(ctx), force);
  setRegionHtml(drawerRoot, 'drawer', renderDrawer(ctx), force);
  setRegionHtml(popoverRoot, 'popover', renderPlacementPopover(ctx), force);
  setRegionHtml(tipEl, 'tip', renderTip(ctx), force);
  setRegionHtml(modalRoot, 'modal', renderModal(ctx), force);
  setRegionHtml(toastRoot, 'toast', renderToast(ctx), force);
  renderer.selection.placingTemplateId = placingTemplateId;
  renderer.selection.selectedTowerId = selectedTowerId;
  renderer.selection.selectedSlotId = selectedSlotId;
}

function afterMetaChange(): void {
  recomputeTowerStats(state, meta);
  saveMeta(meta);
  refreshUi();
}

function resetLevel(levelId: number): void {
  meta.currentLevelId = levelId;
  state = createGameState(meta, levelId);
  placingTemplateId = null;
  selectedTowerId = null;
  selectedSlotId = null;
  openLeft = 'none';
  openRight = 'none';
  showMore = false;
  modal = 'none';
  prevPhase = state.phase;
  saveMeta(meta);
  refreshUi();
}

function handleAction(action: string, el: HTMLElement): void {
  const id = el.dataset.id ?? '';
  switch (action) {
    case 'choose-place':
      placingTemplateId = id;
      selectedTowerId = null;
      selectedSlotId = null;
      openLeft = 'none';
      showToast(`点击地图灵脉阵位放置「${unitName(id)}」`);
      break;
    case 'cancel-place':
      placingTemplateId = null;
      refreshUi();
      break;
    case 'select-tower':
      placingTemplateId = null;
      selectedTowerId = id;
      selectedSlotId = null;
      openRight = 'detail';
      refreshUi();
      break;
    case 'place-in-slot': {
      const slotId = selectedSlotId;
      if (slotId === null) break;
      const res = deployTower(state, meta, id, slotId);
      if (res.ok) {
        selectedSlotId = null;
        selectedTowerId = id;
        openRight = 'detail';
        afterMetaChange();
        showToast(`${unitName(id)} 已就位`);
      } else showToast(res.reason ?? '无法放置');
      break;
    }
    case 'close-popover':
      selectedSlotId = null;
      refreshUi();
      break;
    case 'toggle-left': {
      const section = el.dataset.section as LeftSection;
      openLeft = openLeft === section ? 'none' : section;
      if (openLeft !== 'none') openRight = 'none';
      showMore = false;
      refreshUi();
      break;
    }
    case 'toggle-right': {
      const section = el.dataset.section as RightSection;
      openRight = openRight === section ? 'none' : section;
      if (openRight !== 'none') openLeft = 'none';
      showMore = false;
      refreshUi();
      break;
    }
    case 'close-drawer':
      openLeft = 'none';
      openRight = 'none';
      refreshUi();
      break;
    case 'toggle-more':
      showMore = !showMore;
      openLeft = 'none';
      openRight = 'none';
      refreshUi();
      break;
    case 'upgrade-cave': {
      const res = upgradeCave(meta);
      if (res.ok) {
        state.caveHp = caveDef(meta.caveLevel).hp;
        afterMetaChange();
        showToast(`护洞大阵升至 Lv.${meta.caveLevel}`);
      } else showToast(res.reason ?? '无法升级');
      break;
    }
    case 'upgrade-tower': {
      const res = upgradeTower(meta, id);
      if (res.ok) {
        afterMetaChange();
        showToast(`${CULTIVATOR_BY_ID[id]?.name} 境界提升至 ★${meta.progress[id].level}，获得 1 天赋点`);
      } else showToast(res.reason ?? '无法升级');
      break;
    }
    case 'upgrade-gongfa': {
      const res = upgradeGongfa(meta, id);
      if (res.ok) {
        afterMetaChange();
        showToast(`${CULTIVATOR_BY_ID[id]?.gongfa} 升至 Lv.${meta.progress[id].gongfaLevel}`);
      } else showToast(res.reason ?? '无法升级');
      break;
    }
    case 'upgrade-beast': {
      const res = upgradeBeast(meta, id);
      if (res.ok) {
        afterMetaChange();
        showToast(`${unitName(id)} 成长至 ★${meta.beastProgress[id].level}`);
      } else showToast(res.reason ?? '无法升级');
      break;
    }
    case 'open-talent':
      if (isSpiritBeast(id)) break;
      selectedTowerId = id;
      modal = 'talent';
      refreshUi();
      break;
    case 'activate-talent': {
      const res = activateTalent(meta, id, el.dataset.node ?? '');
      if (res.ok) {
        afterMetaChange();
        showToast('天赋已激活');
      } else showToast(res.reason ?? '无法激活');
      break;
    }
    case 'withdraw': {
      const res = withdrawTower(state, meta, id);
      if (res.ok) {
        selectedTowerId = null;
        openRight = 'none';
        afterMetaChange();
        showToast(`${unitName(id)} 已撤回，返还部分灵石`);
      }
      break;
    }
    case 'start-wave': {
      const res = startNextWave(state, meta);
      if (!res.ok) showToast(res.reason ?? '无法开波');
      else refreshUi();
      break;
    }
    case 'toggle-pause':
      state.paused = !state.paused;
      refreshUi();
      break;
    case 'toggle-speed':
      state.speed = state.speed === 1 ? 2 : 1;
      refreshUi();
      break;
    case 'reset-camera':
      renderer.resetCamera();
      refreshUi();
      break;
    case 'toggle-infinite':
      debugState.infiniteStones = !debugState.infiniteStones;
      meta.spiritStones = debugState.infiniteStones ? 999999 : 220;
      saveMeta(meta);
      refreshUi();
      showToast(debugState.infiniteStones ? '测试模式：无限灵石已开启' : '已关闭无限灵石');
      break;
    case 'restart':
      resetLevel(state.levelId);
      showToast('已重新布阵');
      break;
    case 'levels':
      modal = 'levels';
      showMore = false;
      refreshUi();
      break;
    case 'enter-level': {
      const levelId = Number(el.dataset.level);
      if (meta.unlockedLevels.includes(levelId)) {
        resetLevel(levelId);
        showToast(`进入「${LEVEL_BY_ID[levelId]?.name}」`);
      }
      break;
    }
    case 'close-modal':
      modal = 'none';
      refreshUi();
      break;
    case 'close-modal-backdrop':
      if (el.dataset.stop !== '1') {
        modal = 'none';
        refreshUi();
      }
      break;
  }
}

app.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  if (target.dataset.action === 'close-modal-backdrop' && target.dataset.stop === '1') return;
  const actionEl = target.closest<HTMLElement>('[data-action]');
  if (actionEl) handleAction(actionEl.dataset.action ?? '', actionEl);
});

canvas.addEventListener('mousemove', (e) => {
  renderer.selection.hover = renderer.hoverAt(e.clientX, e.clientY);
});
canvas.addEventListener('mouseleave', () => {
  renderer.selection.hover = null;
});
canvas.addEventListener('click', (e) => {
  const pos = renderer.hoverAt(e.clientX, e.clientY);
  const slotId = pos ? renderer.slotAt(pos.x, pos.y) : null;
  if (placingTemplateId) {
    if (slotId === null) {
      showToast('请点击亮起的灵脉阵位，或按 ESC 取消放置');
      return;
    }
    const id = placingTemplateId;
    const res = deployTower(state, meta, id, slotId);
    if (res.ok) {
      placingTemplateId = null;
      selectedTowerId = id;
      openRight = 'detail';
      afterMetaChange();
      showToast(`${unitName(id)} 已就位`);
    } else {
      showToast(res.reason ?? '请换一个空灵脉位');
    }
    return;
  }
  if (slotId !== null) {
    const tower = state.towers.find((t) => t.slotId === slotId);
    selectedSlotId = tower ? null : slotId;
    selectedTowerId = tower?.templateId ?? null;
    openLeft = 'none';
    openRight = tower ? 'detail' : 'none';
    showMore = false;
  } else {
    selectedSlotId = null;
    selectedTowerId = null;
    openLeft = 'none';
    openRight = 'none';
    showMore = false;
  }
  refreshUi();
});

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.key === 'Escape') {
    if (modal !== 'none') modal = 'none';
    else if (selectedSlotId !== null) selectedSlotId = null;
    else if (showMore) showMore = false;
    else if (openLeft !== 'none' || openRight !== 'none') { openLeft = 'none'; openRight = 'none'; }
    else if (placingTemplateId) placingTemplateId = null;
    else selectedTowerId = null;
    refreshUi();
    return;
  }
  if (e.key === ' ') {
    e.preventDefault();
    if (state.phase === 'prepare') startNextWave(state, meta);
    else if (state.phase === 'running') state.paused = !state.paused;
    refreshUi();
    return;
  }
  if (e.key.toLowerCase() === 'r') {
    renderer.resetCamera();
    return;
  }
  if (/^[1-5]$/.test(e.key) && (state.phase === 'prepare' || state.phase === 'running')) {
    const id = meta.ownedCultivators[Number(e.key) - 1];
    if (!id) return;
    placingTemplateId = placingTemplateId === id ? null : id;
    selectedTowerId = null;
    selectedSlotId = null;
    openLeft = 'none';
    refreshUi();
  }
});

refreshUi();

const FIXED_DT = 1 / 60;
let last = performance.now();
let accumulator = 0;
let uiClock = 0;
let saveClock = 0;

let rafId = 0;
function frame(now: number): void {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (state.phase === 'running' && !state.paused) {
    accumulator += elapsed * state.speed;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 12) {
      stepSimulation(state, meta, FIXED_DT);
      accumulator -= FIXED_DT;
      steps++;
      if (state.phase !== 'running') break;
    }
  } else {
    accumulator = 0;
  }

  if (state.phase !== prevPhase) {
    prevPhase = state.phase;
    saveMeta(meta);
    if (state.phase === 'victory' || state.phase === 'defeat') {
      placingTemplateId = null;
      selectedSlotId = null;
      openLeft = 'none';
      openRight = 'none';
      showMore = false;
      modal = 'result';
    }
    refreshUi();
  }

  renderer.render(state, meta);

  uiClock += elapsed;
  if (uiClock >= 0.2) {
    uiClock = 0;
    refreshUi(false);
  }
  saveClock += elapsed;
  if (saveClock >= 3) {
    saveClock = 0;
    saveMeta(meta);
  }
  rafId = requestAnimationFrame(frame);
}

rafId = requestAnimationFrame(frame);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(rafId);
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
  });
}
