import { BEAST_BY_ID, SPIRIT_BEASTS } from '../config/beasts';
import { CULTIVATOR_BY_ID } from '../config/cultivators';
import { TOWER_MAX_LEVEL, towerUpgradeCost } from '../config/economy';
import { createInitialMeta, deriveBeastStats, upgradeBeast, upgradeCave } from '../core/progression';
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

describe('灵兽系统', () => {
  it('初始契约赤焰狐，未契约灵兽不可上阵，与修士共用阵位与上阵上限', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    expect(meta.ownedBeasts).toEqual(['chiyan']);
    expect(meta.beastProgress.chiyan.level).toBe(1);

    expect(deployTower(state, meta, 'qingluan', 3).reason).toBe('尚未契约此灵兽');
    meta.spiritStones = 1000;

    // 初始洞府仅容 3 位单位：修士占满后灵兽不可上阵
    expect(deployTower(state, meta, 'mochen', 2).ok).toBe(true);
    expect(deployTower(state, meta, 'suning', 5).ok).toBe(true);
    expect(deployTower(state, meta, 'liyan', 7).ok).toBe(true);
    expect(deployTower(state, meta, 'chiyan', 3).reason).toBe('洞府等级限制上阵单位，请先升级洞府');

    // 升级洞府后灵兽可共用同一灵脉位体系上阵
    expect(upgradeCave(meta).ok).toBe(true);
    const stonesBefore = meta.spiritStones;
    expect(deployTower(state, meta, 'chiyan', 3).ok).toBe(true);
    expect(meta.spiritStones).toBe(stonesBefore - BEAST_BY_ID.chiyan.cost);
    expect(deployTower(state, meta, 'chiyan', 4).reason).toBe('此灵兽已上阵');
    expect(deployTower(state, meta, 'suning', 4).reason).toBe('此修士已上阵');

    const beforeWithdraw = meta.spiritStones;
    expect(withdrawTower(state, meta, 'chiyan').ok).toBe(true);
    expect(meta.spiritStones).toBe(beforeWithdraw + Math.floor(BEAST_BY_ID.chiyan.cost * 0.7));
    expect(withdrawTower(state, meta, 'qingluan').reason).toBe('该灵兽未上阵');
  });

  it('灵兽仅消耗灵石成长，不获得天赋点', () => {
    const meta = createInitialMeta();
    meta.spiritStones = 5000;
    expect(upgradeBeast(meta, 'xuanjia').reason).toBe('尚未契约该灵兽');
    expect(meta.beastProgress.xuanjia.level).toBe(1);

    let expectedStone = meta.spiritStones;
    for (let lv = 1; lv < TOWER_MAX_LEVEL; lv++) {
      expectedStone -= towerUpgradeCost(lv);
      expect(upgradeBeast(meta, 'chiyan').ok).toBe(true);
      expect(meta.beastProgress.chiyan.level).toBe(lv + 1);
      expect(meta.spiritStones).toBe(expectedStone);
    }
    expect(upgradeBeast(meta, 'chiyan').reason).toBe('灵兽已至成长上限');
    // 灵兽不写入修士进度，也不产生天赋点
    expect(meta.progress.chiyan).toBeUndefined();
  });

  it('灵兽成长提升属性，并与修士主属性触发五行相生', () => {
    const fox = BEAST_BY_ID.chiyan;
    const lv1 = deriveBeastStats(fox, 1, []);
    const lv3 = deriveBeastStats(fox, 3, []);
    expect(lv3.atk).toBeCloseTo(lv1.atk * 1.5, 5);
    expect(lv3.range).toBeGreaterThan(lv1.range);
    expect(lv3.interval).toBeLessThan(lv1.interval);

    // 木生火：上阵青芜（木）后赤焰狐攻击 +10%
    const withWood = deriveBeastStats(fox, 1, [CULTIVATOR_BY_ID.qingwu]);
    expect(withWood.synergyBonus).toBe(0.1);
    expect(withWood.atk).toBeCloseTo(lv1.atk * 1.1, 5);
    expect(deriveBeastStats(fox, 1, [BEAST_BY_ID.chiyan]).synergyBonus).toBe(0);

    // 水生木：上阵苏凝（水）后青鸾攻击 +10%
    const luan = BEAST_BY_ID.qingluan;
    expect(deriveBeastStats(luan, 1, [CULTIVATOR_BY_ID.suning]).atk).toBeCloseTo(luan.atk * 1.1, 5);

    // 所有灵兽均为对应单主属性
    for (const beast of SPIRIT_BEASTS) {
      expect(beast.roots).toHaveLength(1);
    }
  });

  it('上阵灵兽可参与战斗并造成伤害', () => {
    const meta = createInitialMeta();
    const state = createGameState(meta, 1);
    expect(deployTower(state, meta, 'chiyan', 3).ok).toBe(true);
    const stonesBefore = meta.spiritStones;
    expect(startNextWave(state, meta).ok).toBe(true);
    runUntilPhase(state, meta);
    const beast = state.towers.find((t) => t.templateId === 'chiyan');
    expect(beast).toBeDefined();
    expect(beast!.totalDamage).toBeGreaterThan(0);
    expect(meta.spiritStones).toBeGreaterThan(stonesBefore);
  });
});
