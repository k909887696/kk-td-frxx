import { CULTIVATOR_BY_ID } from '../config/cultivators';
import { createInitialMeta, deriveTowerStats } from '../core/progression';
import { computeDamage, tickStatuses } from '../core/combat';
import { createEnemy } from '../core/GameState';
import type { EnemyInstance, SpawnEntry } from '../core/types';
import { LEVELS } from '../config/levels';

function makeEnemy(faction: EnemyInstance['faction'], element: EnemyInstance['element'], realm = 0): EnemyInstance {
  const entry: SpawnEntry = {
    time: 0,
    pathIndex: 0,
    realm,
    templateId: `${faction}_minion`,
    group: { faction, tier: 'minion', count: 1, interval: 1, element },
  };
  return createEnemy(entry, LEVELS[0], 0);
}

describe('五行克制与境界压制', () => {
  const meta = createInitialMeta();
  const mochen = CULTIVATOR_BY_ID.mochen; // 金灵根
  const stats = deriveTowerStats(mochen, meta);

  it('金克木造成 1.3 倍伤害，被火克造成 0.8 倍伤害', () => {
    const againstWood = computeDamage(mochen, stats, makeEnemy('beast', 'wood'), () => 0.99);
    const againstNeutral = computeDamage(mochen, stats, makeEnemy('beast', 'earth'), () => 0.99);
    const againstFire = computeDamage(mochen, stats, makeEnemy('demon', 'fire'), () => 0.99);
    expect(againstWood.damage).toBeGreaterThan(againstNeutral.damage);
    expect(againstFire.damage).toBeLessThan(againstNeutral.damage);
    expect(againstWood.damage / againstNeutral.damage).toBeCloseTo(1.3, 0);
    expect(againstFire.damage / againstNeutral.damage).toBeCloseTo(0.8, 0);
  });

  it('攻方境界高于守方时伤害更高', () => {
    const high = computeDamage(mochen, stats, makeEnemy('beast', 'earth', 0), () => 0.99);
    const low = computeDamage(mochen, stats, makeEnemy('beast', 'earth', 3), () => 0.99);
    expect(high.damage).toBeGreaterThan(low.damage * 1.5);
  });

  it('鬼修闪避与妖兽物理抗性生效', () => {
    const dodged = computeDamage(mochen, stats, makeEnemy('ghost', 'water'), () => 0.01);
    expect(dodged.dodged).toBe(true);
    expect(dodged.damage).toBe(0);
    const beast = computeDamage(mochen, stats, makeEnemy('beast', 'earth'), () => 0.99);
    const demon = computeDamage(mochen, stats, makeEnemy('demon', 'earth'), () => 0.99);
    expect(beast.damage).toBeLessThan(demon.damage);
  });

  it('持续伤害与减速状态按时间衰减', () => {
    const enemy = makeEnemy('beast', 'wood');
    enemy.statuses.poison = { dps: 10, remaining: 0.5 };
    enemy.statuses.slow = { factor: 0.4, remaining: 0.2 };
    const t1 = tickStatuses(enemy, 0.2);
    expect(t1.dotDamage).toBeCloseTo(2);
    expect(t1.speedMul).toBeCloseTo(0.6);
    expect(enemy.statuses.slow).toBeUndefined();
  });
});
