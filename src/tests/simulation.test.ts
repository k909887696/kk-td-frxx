import { CULTIVATORS } from '../config/cultivators';
import { caveDef, createInitialMeta, upgradeCave, upgradeGongfa, upgradeTower, activateTalent } from '../core/progression';
import { createGameState, deployTower, startNextWave, withdrawTower } from '../core/GameState';
import { stepSimulation } from '../core/Simulation';
import type { GameState, MetaState } from '../core/types';

const originalRandom = Math.random;

beforeEach(() => {
  let seed = 20261231;
  Math.random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
});

afterEach(() => {
  Math.random = originalRandom;
});

function runUntilPhase(state: GameState, meta: MetaState, maxSeconds = 180): void {
  const dt = 1 / 60;
  for (let i = 0; i < maxSeconds * 60; i++) {
    stepSimulation(state, meta, dt);
    if (state.phase !== 'running') return;
  }
}

describe('布阵与经济', () => {
  it('放置扣灵石并检查上阵上限，撤回返还 70%', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    expect(deployTower(state, meta, 'mochen', 3).ok).toBe(true);
    expect(meta.spiritStones).toBe(220 - CULTIVATORS[0].cost);
    expect(deployTower(state, meta, 'mochen', 5).ok).toBe(false);
    expect(deployTower(state, meta, 'suning', 3).ok).toBe(false);

    expect(withdrawTower(state, meta, 'mochen').ok).toBe(true);
    expect(meta.spiritStones).toBe(220 - CULTIVATORS[0].cost + Math.floor(CULTIVATORS[0].cost * 0.7));
  });

  it('洞府升级提升耐久、上阵上限并扣灵石', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    expect(upgradeCave(meta).ok).toBe(true);
    expect(meta.caveLevel).toBe(2);
    expect(caveDef(meta.caveLevel).maxTowers).toBe(4);
    expect(state.caveMaxHp).toBe(120);
  });
});

describe('波次与胜负结算', () => {
  it('开波后按时间刷怪，击杀获得灵石并推进波次', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    deployTower(state, meta, 'mochen', 3);
    deployTower(state, meta, 'suning', 5);
    const stonesBefore = meta.spiritStones;
    expect(startNextWave(state, meta).ok).toBe(true);
    expect(state.phase).toBe('running');
    runUntilPhase(state, meta);
    expect(state.phase).toBe('prepare');
    expect(state.clearedWaves).toBe(1);
    expect(meta.spiritStones).toBeGreaterThan(stonesBefore);
  });

  it('无修士布阵时怪物抵达洞府造成扣血并最终失守', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    startNextWave(state, meta);
    runUntilPhase(state, meta);
    expect(state.caveHp).toBeLessThan(state.caveMaxHp);
    for (let w = 1; w < 10 && state.phase === 'prepare'; w++) {
      startNextWave(state, meta);
      runUntilPhase(state, meta);
    }
    expect(state.phase).toBe('defeat');
    expect(state.caveHp).toBe(0);
  });

  it('合理布阵与养成可通关第 1 关并解锁新修士与第 2 关', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    deployTower(state, meta, 'mochen', 2);
    deployTower(state, meta, 'suning', 5);
    deployTower(state, meta, 'liyan', 7);

    for (let wave = 0; wave < 10 && state.phase !== 'victory' && state.phase !== 'defeat'; wave++) {
      upgradeCave(meta);
      for (const id of ['mochen', 'suning', 'liyan']) {
        upgradeTower(meta, id);
        upgradeGongfa(meta, id);
        activateTalent(meta, id, id === 'mochen' ? 'metal_1' : id === 'suning' ? 'water_1' : 'fire_1');
      }
      expect(startNextWave(state, meta).ok).toBe(true);
      runUntilPhase(state, meta);
    }
    expect(state.phase).toBe('victory');
    expect(meta.clearedLevels).toContain(1);
    expect(meta.unlockedLevels).toContain(2);
    expect(meta.ownedCultivators).toContain('qingwu');
    expect(meta.ownedCultivators).toContain('panshi');
    expect(meta.ownedBeasts).toContain('xuanjia');
    expect(meta.ownedBeasts).toContain('qingluan');
    expect(meta.beastProgress.qingluan.level).toBe(1);
  });
});
