import { BEAST_BY_ID } from '../config/beasts';
import { UNIT_BY_ID, unitName } from '../config/units';
import { WAVE_CLEAR_STONES_BASE, WAVE_CLEAR_STONES_PER_WAVE } from '../config/economy';
import { FACTIONS } from '../config/elements';
import { LEVEL_BY_ID } from '../config/levels';
import { ALL_SCROLL_IDS } from '../config/scrolls';
import { applyEffects, computeDamage, tickStatuses } from './combat';
import { createEnemy, nextId, pathLength, pointAtDistance, pushLog, recomputeTowerStats } from './GameState';
import { caveDef } from './progression';
import type { EnemyInstance, GameState, MetaState, Projectile, TowerInstance } from './types';

const PROJECTILE_SPEED = 460;

function grantScroll(meta: MetaState, scrollId: string): void {
  meta.scrolls[scrollId] = (meta.scrolls[scrollId] ?? 0) + 1;
}

function killEnemy(
  state: GameState,
  meta: MetaState,
  enemy: EnemyInstance,
  killerTemplateId?: string,
): void {
  if (!enemy.alive) return;
  enemy.alive = false;
  const bonus = 1 + caveDef(meta.caveLevel).incomePct;
  const reward = Math.round(enemy.bounty * (1 + 0.15 * enemy.realm) * bonus);
  meta.spiritStones += reward;
  state.floatTexts.push({
    x: enemy.x,
    y: enemy.y - enemy.radius - 6,
    text: `+${reward}灵石`,
    color: '#f0d27a',
    life: 0.9,
    maxLife: 0.9,
  });

  const tower = killerTemplateId
    ? state.towers.find((t) => t.templateId === killerTemplateId)
    : undefined;
  if (tower) tower.kills += 1;

  if (enemy.tier === 'miniBoss' || enemy.tier === 'boss') {
    if (tower && meta.progress[tower.templateId]) {
      meta.progress[tower.templateId].talentPoints += 1;
      pushLog(state, `${unitName(tower.templateId)} 斩杀 ${enemy.name}，获得 1 点天赋点。`);
    }
    const scrollPool = ALL_SCROLL_IDS;
    const count = enemy.tier === 'boss' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const scrollId = scrollPool[Math.floor(Math.random() * scrollPool.length)];
      grantScroll(meta, scrollId);
    }
  }
}

function caveDamageReduction(state: GameState): number {
  return Math.min(0.5, state.towers.reduce((sum, t) => sum + t.stats.caveDamageReduction, 0));
}

function hitEnemy(
  state: GameState,
  meta: MetaState,
  enemy: EnemyInstance,
  damage: number,
  crit: boolean,
  tower: TowerInstance,
  aoeRadius: number,
): void {
  if (!enemy.alive) return;
  enemy.hp -= damage;
  tower.totalDamage += damage;
  state.floatTexts.push({
    x: enemy.x + (Math.random() - 0.5) * 10,
    y: enemy.y - enemy.radius - 4,
    text: crit ? `暴击 ${damage}` : `${damage}`,
    color: crit ? '#ff9b54' : '#f3ecdc',
    life: 0.7,
    maxLife: 0.7,
  });
  if (enemy.hp <= 0) {
    killEnemy(state, meta, enemy, tower.templateId);
    return;
  }
  if (aoeRadius > 0) {
    applyEffects(enemy, tower.stats.effects);
  }
}

function fireProjectile(state: GameState, tower: TowerInstance, target: EnemyInstance, slot: { x: number; y: number }): void {
  const template = UNIT_BY_ID[tower.templateId];
  if (!template) return;
  const projectile: Projectile = {
    id: nextId('proj'),
    towerId: tower.templateId,
    targetId: target.id,
    x: slot.x,
    y: slot.y,
    speed: PROJECTILE_SPEED,
    color: template.color,
    aoeRadius: tower.stats.aoeRadius,
    effects: tower.stats.effects,
    kind: template.kind,
  };
  state.projectiles.push(projectile);
}

function finishWave(state: GameState, meta: MetaState): void {
  const level = LEVEL_BY_ID[state.levelId];
  if (!level) return;
  const clearedIndex = state.waveIndex - 1;
  state.clearedWaves = state.waveIndex;
  const bonus = 1 + caveDef(meta.caveLevel).incomePct;
  const reward = Math.round(
    (WAVE_CLEAR_STONES_BASE + (clearedIndex + 1) * WAVE_CLEAR_STONES_PER_WAVE) * bonus,
  );
  meta.spiritStones += reward;

  const wave = level.waves[clearedIndex];
  if (wave?.scrollDrop) {
    grantScroll(meta, wave.scrollDrop);
    pushLog(state, `掉落功法卷轴：${wave.scrollDrop}`);
  }
  if ((clearedIndex + 1) % 3 === 0) {
    for (const tower of state.towers) {
      if (meta.progress[tower.templateId]) meta.progress[tower.templateId].talentPoints += 1;
    }
  }

  if (state.waveIndex >= level.waves.length) {
    state.phase = 'victory';
    meta.spiritStones += level.rewardSpiritStones;
    for (const scrollId of level.rewardScrolls) grantScroll(meta, scrollId);
    for (const id of level.unlockCultivators) {
      if (!meta.ownedCultivators.includes(id)) meta.ownedCultivators.push(id);
    }
    const newBeasts: string[] = [];
    for (const id of level.unlockSpiritBeasts ?? []) {
      if (!meta.ownedBeasts.includes(id)) {
        meta.ownedBeasts.push(id);
        newBeasts.push(BEAST_BY_ID[id]?.name ?? id);
      }
      if (!meta.beastProgress[id]) meta.beastProgress[id] = { level: 1 };
    }
    if (!meta.clearedLevels.includes(level.id)) meta.clearedLevels.push(level.id);
    const next = level.id + 1;
    if (LEVEL_BY_ID[next] && !meta.unlockedLevels.includes(next)) meta.unlockedLevels.push(next);
    pushLog(
      state,
      newBeasts.length > 0
        ? `守洞成功！获得 ${level.rewardSpiritStones} 灵石与卷轴，并新契约灵兽：${newBeasts.join('、')}。`
        : `守洞成功！获得 ${level.rewardSpiritStones} 灵石与通关卷轴。`,
    );
  } else {
    state.phase = 'prepare';
    pushLog(state, `第 ${state.waveIndex} 波已击退，结算 ${reward} 灵石。`);
  }
  recomputeTowerStats(state, meta);
}

export function stepSimulation(state: GameState, meta: MetaState, dt: number): void {
  if (state.paused || state.phase !== 'running') return;
  const level = LEVEL_BY_ID[state.levelId];
  if (!level) return;
  state.time += dt;

  const cave = caveDef(meta.caveLevel);
  if (cave.regen > 0) {
    state.caveHp = Math.min(state.caveMaxHp, state.caveHp + cave.regen * dt);
  }

  while (state.spawnQueue.length > 0 && state.spawnQueue[0].time <= state.time) {
    const entry = state.spawnQueue.shift()!;
    state.enemies.push(createEnemy(entry, level, state.waveIndex - 1));
  }

  const reduction = caveDamageReduction(state);

  // 持续伤害、减速与眩晕
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const { dotDamage, speedMul, stunned } = tickStatuses(enemy, dt);
    if (dotDamage > 0) {
      enemy.hp -= dotDamage;
      if (enemy.hp <= 0) {
        killEnemy(state, meta, enemy);
        continue;
      }
    }
    if (stunned) continue;
    enemy.distance += enemy.speed * speedMul * dt;
    const path = level.paths[enemy.pathIndex] ?? level.paths[0];
    const pos = pointAtDistance(path, enemy.distance);
    enemy.x = pos.x;
    enemy.y = pos.y;
    if (enemy.distance >= pathLength(path)) {
      enemy.alive = false;
      enemy.reachedCave = true;
      const dmg = Math.max(1, Math.round(enemy.atk * FACTIONS[enemy.faction].caveDamageMul * (1 - reduction)));
      state.caveHp = Math.max(0, state.caveHp - dmg);
      state.floatTexts.push({
        x: enemy.x - 30,
        y: enemy.y - 20,
        text: `-${dmg}`,
        color: '#ff6b6b',
        life: 1,
        maxLife: 1,
      });
      pushLog(state, `${enemy.name} 冲击洞府，护阵 -${dmg}。`);
    }
  }

  // 修士索敌与施法
  for (const tower of state.towers) {
    const slot = level.slots.find((s) => s.id === tower.slotId);
    if (!slot) continue;
    tower.cooldown = Math.max(0, tower.cooldown - dt);
    if (tower.cooldown > 0) continue;
    let target: EnemyInstance | undefined;
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      const dist = Math.hypot(enemy.x - slot.x, enemy.y - slot.y);
      if (dist <= tower.stats.range) {
        if (!target || enemy.distance > target.distance) target = enemy;
      }
    }
    if (target) {
      fireProjectile(state, tower, target, slot);
      tower.cooldown = tower.stats.interval;
    }
  }

  // 弹道推进与命中
  const remainingProjectiles: Projectile[] = [];
  for (const p of state.projectiles) {
    const target = state.enemies.find((e) => e.id === p.targetId && e.alive);
    if (!target) continue;
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = p.speed * dt;
    if (dist > step + target.radius * 0.6) {
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      remainingProjectiles.push(p);
      continue;
    }
    const tower = state.towers.find((t) => t.templateId === p.towerId);
    const template = UNIT_BY_ID[p.towerId];
    if (!tower || !template) continue;
    const { damage, crit, dodged } = computeDamage(template, tower.stats, target);
    if (dodged) {
      state.floatTexts.push({
        x: target.x,
        y: target.y - target.radius - 4,
        text: '闪避',
        color: '#b9aee8',
        life: 0.6,
        maxLife: 0.6,
      });
      if (p.aoeRadius > 0) {
        state.rings.push({
          x: target.x, y: target.y, radius: 8, maxRadius: p.aoeRadius,
          color: p.color, life: 0.35, maxLife: 0.35,
        });
      }
      continue;
    }
    hitEnemy(state, meta, target, damage, crit, tower, 0);
    if (p.effects.slow || p.effects.stun) {
      applyEffects(target, p.effects);
    }
    if (p.aoeRadius > 0) {
      state.rings.push({
        x: target.x,
        y: target.y,
        radius: 8,
        maxRadius: p.aoeRadius,
        color: p.color,
        life: 0.35,
        maxLife: 0.35,
      });
      for (const other of state.enemies) {
        if (!other.alive || other.id === target.id) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= p.aoeRadius) {
          hitEnemy(state, meta, other, Math.max(1, Math.round(damage * 0.7)), false, tower, p.aoeRadius);
        }
      }
    }
  }
  state.projectiles = remainingProjectiles;

  // 特效与飘字寿命
  for (const ring of state.rings) {
    ring.life -= dt;
    ring.radius = ring.maxRadius * (1 - Math.max(0, ring.life) / ring.maxLife);
  }
  state.rings = state.rings.filter((r) => r.life > 0);
  for (const text of state.floatTexts) {
    text.life -= dt;
    text.y -= 22 * dt;
  }
  state.floatTexts = state.floatTexts.filter((t) => t.life > 0);

  state.enemies = state.enemies.filter((e) => e.alive);

  if (state.caveHp <= 0) {
    state.phase = 'defeat';
    state.caveHp = 0;
    pushLog(state, '护洞大阵破碎，洞府失守！');
    return;
  }

  if (
    state.spawnQueue.length === 0 &&
    state.enemies.length === 0 &&
    state.projectiles.length === 0
  ) {
    finishWave(state, meta);
  }
}
