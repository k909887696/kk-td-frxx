import { CULTIVATOR_BY_ID } from '../config/cultivators';
import { TALENT_BY_ID } from '../config/talents';
import { activateTalent, createInitialMeta, upgradeTower } from '../core/progression';
import { availableTalents, canUnlockTalent, sumTalentEffects } from '../core/talent';

describe('五行灵根天赋图', () => {
  it('单灵根修士只有主分支，双灵根解锁相生交叉节点，伪灵根解锁全部交叉节点', () => {
    const mochen = availableTalents(CULTIVATOR_BY_ID.mochen);
    expect(mochen).toHaveLength(4);
    expect(mochen.every((n) => n.branch === 'metal')).toBe(true);

    const suning = availableTalents(CULTIVATOR_BY_ID.suning);
    expect(suning.map((n) => n.id)).toContain('cross_metal_water');
    expect(suning.map((n) => n.id)).not.toContain('cross_wood_fire');

    const panshi = availableTalents(CULTIVATOR_BY_ID.panshi);
    expect(panshi.filter((n) => n.branch === 'cross')).toHaveLength(5);
    expect(panshi.filter((n) => n.branch === 'earth')).toHaveLength(4);
  });

  it('需按层前置解锁且消耗天赋点与灵石', () => {
    const meta = createInitialMeta();
    const node2 = TALENT_BY_ID.metal_2;
    expect(canUnlockTalent(node2, meta.progress.mochen, meta.spiritStones).ok).toBe(false);
    expect(activateTalent(meta, 'mochen', 'metal_2').ok).toBe(false);

    expect(activateTalent(meta, 'mochen', 'metal_1').ok).toBe(true);
    expect(meta.progress.mochen.talentPoints).toBe(0);
    expect(meta.spiritStones).toBe(220 - 40);
    expect(canUnlockTalent(node2, meta.progress.mochen, meta.spiritStones).ok).toBe(false);

    expect(upgradeTower(meta, 'mochen').ok).toBe(true);
    expect(meta.progress.mochen.talentPoints).toBe(1);
    expect(activateTalent(meta, 'mochen', 'metal_2').ok).toBe(true);
    expect(sumTalentEffects(meta.progress.mochen.unlockedTalents).armorPen).toBe(0.15);
  });

  it('交叉节点需先激活主灵根分支节点', () => {
    const meta = createInitialMeta();
    expect(activateTalent(meta, 'suning', 'cross_metal_water').ok).toBe(false);
    expect(activateTalent(meta, 'suning', 'water_1').ok).toBe(true);
    expect(upgradeTower(meta, 'suning').ok).toBe(true);
    expect(activateTalent(meta, 'suning', 'cross_metal_water').ok).toBe(true);
  });
});
