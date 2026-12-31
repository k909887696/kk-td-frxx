import { CULTIVATORS, CULTIVATOR_BY_ID } from '../config/cultivators';
import { BEAST_BY_ID, SPIRIT_BEASTS } from '../config/beasts';
import { isSpiritBeast, unitName } from '../config/units';
import { caveDef } from '../core/progression';
import { GONGFA_MAX_LEVEL, TOWER_MAX_LEVEL, gongfaUpgradeCost, towerUpgradeCost } from '../config/economy';
import { ELEMENT_INFO, ROOT_QUALITY } from '../config/elements';
import { LEVELS, LEVEL_BY_ID } from '../config/levels';
import { TIER_LABEL } from '../config/monsters';
import { realmName } from '../config/realms';
import { SCROLLS } from '../config/scrolls';
import { TALENT_BY_ID } from '../config/talents';
import { availableTalents, canUnlockTalent } from '../core/talent';
import type { TalentNode } from '../core/types';
import type { UiContext } from './Hud';

function rootsHtml(roots: string[]): string {
  return roots
    .map((r) => {
      const info = ELEMENT_INFO[r as keyof typeof ELEMENT_INFO];
      return `<span class="tag" style="color:${info.color};border-color:${info.color}66">${info.glyph}</span>`;
    })
    .join('');
}

function drawerHead(title: string, extra = ''): string {
  return `<div class="drawer-head"><h3>${title} ${extra ? `<span>${extra}</span>` : ''}</h3><button class="mini" data-action="close-drawer" title="收起">✕</button></div>`;
}

function cultivatorsSection(ctx: UiContext): string {
  const { meta, state, placingTemplateId } = ctx;
  const cards = CULTIVATORS.map((c) => {
    const owned = meta.ownedCultivators.includes(c.id);
    const progress = meta.progress[c.id];
    const deployed = state.towers.some((t) => t.templateId === c.id);
    const isPlacing = placingTemplateId === c.id;
    const primary = ELEMENT_INFO[c.roots[0]];
    if (!owned) {
      return `
        <div class="cultivator-card locked">
          <div class="icon" style="color:${primary.color}">${primary.glyph}</div>
          <div class="card-body">
            <div class="card-title">${c.name} · ${c.title}</div>
            <div class="card-sub">${rootsHtml(c.roots)} ${realmName(c.realm)} · 通关第 ${c.unlockLevel} 关解锁</div>
          </div>
        </div>`;
    }
    const shortcut = meta.ownedCultivators.indexOf(c.id) + 1;
    const cardAction = deployed ? 'select-tower' : isPlacing ? 'cancel-place' : 'choose-place';
    const action = deployed
      ? `<button class="mini active">已上阵</button>`
      : isPlacing
        ? `<button class="mini active">放置中…</button>`
        : `<button class="mini">放置 ◆${c.cost}</button>`;
    return `
      <div class="cultivator-card clickable ${deployed ? 'deployed' : ''} ${isPlacing ? 'placing' : ''}" data-action="${cardAction}" data-id="${c.id}">
        <div class="icon" style="color:${primary.color}">${primary.glyph}</div>
        <div class="card-body">
          <div class="card-title"><span class="key">${shortcut}</span>${c.name} · ${c.title}</div>
          <div class="card-sub">${rootsHtml(c.roots)} ${realmName(c.realm)} · ${c.gongfa} Lv.${progress.gongfaLevel} · ★${progress.level}</div>
          <div class="card-sub">资质 +${Math.round((ROOT_QUALITY[c.roots.length] ?? 0) * 100)}% · 天赋点 ${progress.talentPoints}</div>
        </div>
        ${action}
      </div>`;
  }).join('');
  return `${drawerHead('我的修士', '点击卡片后点阵位')}${cards}`;
}

function beastsSection(ctx: UiContext): string {
  const { meta, state, placingTemplateId } = ctx;
  const cards = SPIRIT_BEASTS.map((b) => {
    const owned = meta.ownedBeasts.includes(b.id);
    const progress = meta.beastProgress[b.id] ?? { level: 1 };
    const deployed = state.towers.some((t) => t.templateId === b.id);
    const isPlacing = placingTemplateId === b.id;
    const info = ELEMENT_INFO[b.roots[0]];
    if (!owned) {
      return `
        <div class="cultivator-card locked">
          <div class="icon" style="color:${info.color}">兽</div>
          <div class="card-body">
            <div class="card-title">${b.name} · ${b.title}</div>
            <div class="card-sub">${rootsHtml(b.roots)} ${b.species} · 通关第 ${b.unlockLevel} 关后契约</div>
          </div>
        </div>`;
    }
    const cardAction = deployed ? 'select-tower' : isPlacing ? 'cancel-place' : 'choose-place';
    const action = deployed
      ? `<button class="mini active">已上阵</button>`
      : isPlacing
        ? `<button class="mini active">放置中…</button>`
        : `<button class="mini">放置 ◆${b.cost}</button>`;
    return `
      <div class="cultivator-card clickable ${deployed ? 'deployed' : ''} ${isPlacing ? 'placing' : ''}" data-action="${cardAction}" data-id="${b.id}">
        <div class="icon" style="color:${info.color}">兽</div>
        <div class="card-body">
          <div class="card-title">${b.name} · ${b.species}</div>
          <div class="card-sub">${rootsHtml(b.roots)} ${info.name}灵兽 · 成长 ★${progress.level}</div>
          <div class="card-sub">${b.trait}</div>
        </div>
        ${action}
      </div>`;
  }).join('');
  return `${drawerHead('契约灵兽', '与修士共享上阵位')}${cards}
    <div class="card-sub" style="margin-top:8px">灵兽与修士一样可布阵在灵脉位、按五行相克克制妖邪，并与同系修士触发五行相生（+10% 攻击）；成长仅消耗灵石。</div>`;
}

function caveSection(ctx: UiContext): string {
  const { meta } = ctx;
  const cave = caveDef(meta.caveLevel);
  const caveCost = cave.upgradeCost;
  const caveBtn = Number.isFinite(caveCost)
    ? `<button class="primary" data-action="upgrade-cave" ${meta.spiritStones < caveCost ? 'disabled' : ''}>升级洞府 ◆${caveCost}</button>`
    : `<button disabled>护洞大阵已圆满</button>`;
  return `
    ${drawerHead('洞府护阵', `Lv.${meta.caveLevel}`)}
    <div class="kv"><span>耐久 / 回复</span><b>${cave.hp} / ${cave.regen}/s</b></div>
    <div class="kv"><span>灵石产出</span><b>+${Math.round(cave.incomePct * 100)}%</b></div>
    <div class="kv"><span>上阵上限</span><b>${cave.maxTowers} 位（修士 + 灵兽）</b></div>
    <div class="btn-row">${caveBtn}</div>
  `;
}

function scrollsSection(ctx: UiContext): string {
  const chips = SCROLLS.map((s) => `<span class="scroll-chip" style="border-color:${s.color}66">${s.name} <b>×${ctx.meta.scrolls[s.id] ?? 0}</b></span>`).join('');
  return `${drawerHead('功法卷轴')}<div class="scroll-list">${chips}</div>`;
}

function beastDetailSection(ctx: UiContext, id: string): string {
  const { meta, state } = ctx;
  const tower = state.towers.find((t) => t.templateId === id);
  const b = BEAST_BY_ID[id];
  if (!tower || !b) return '';
  const progress = meta.beastProgress[id] ?? { level: 1 };
  const upCost = towerUpgradeCost(progress.level);
  const canUp = progress.level < TOWER_MAX_LEVEL && meta.spiritStones >= upCost;
  const primary = ELEMENT_INFO[b.roots[0]];
  return `
    ${drawerHead(`${b.name} · ${b.species}`, b.title)}
    <div class="card-sub" style="margin-bottom:8px">${rootsHtml(b.roots)} ${b.trait}</div>
    <div class="kv"><span>灵兽成长</span><b>★${progress.level} / ${TOWER_MAX_LEVEL}</b></div>
    <div class="kv"><span>攻击</span><b>${Math.round(tower.stats.atk)}</b></div>
    <div class="kv"><span>攻速</span><b>${(1 / tower.stats.interval).toFixed(2)} 次/秒</b></div>
    <div class="kv"><span>射程 / 范围</span><b>${Math.round(tower.stats.range)} / ${Math.round(tower.stats.aoeRadius)}</b></div>
    <div class="kv"><span>暴击 / 破甲</span><b>${Math.round(tower.stats.crit * 100)}% / ${Math.round(tower.stats.armorPen * 100)}%</b></div>
    <div class="kv"><span>五行相生</span><b style="color:${tower.stats.synergyBonus > 0 ? '#7fd19a' : '#9aa8ad'}">${tower.stats.synergyBonus > 0 ? '+10% 攻击' : '无'}</b></div>
    <div class="kv"><span>累计伤害 / 击杀</span><b>${Math.round(tower.totalDamage)} / ${tower.kills}</b></div>
    <div class="btn-row">
      <button data-action="upgrade-beast" data-id="${b.id}" ${canUp ? '' : 'disabled'}>
        ${progress.level >= TOWER_MAX_LEVEL ? '成长圆满' : `灵兽成长 ◆${upCost}`}
      </button>
      <button class="danger" data-action="withdraw" data-id="${b.id}">撤回 ◆${Math.floor(b.cost * 0.7)}</button>
    </div>
    <div class="card-sub" style="margin-top:8px;color:${primary.color}">${primary.name}灵兽与对应修士可触发五行相生（+10% 攻击）；灵兽成长仅消耗灵石，无需功法卷轴与天赋点。</div>
  `;
}

function detailSection(ctx: UiContext): string {
  const { meta, state, selectedTowerId } = ctx;
  const tower = state.towers.find((t) => t.templateId === selectedTowerId);
  if (!tower) {
    return `${drawerHead('单位详情')}<div class="card-sub">点击地图上已布阵的修士或灵兽，或从左侧列表选中，即可查看并升级。</div>`;
  }
  if (isSpiritBeast(tower.templateId)) return beastDetailSection(ctx, tower.templateId);
  const template = CULTIVATOR_BY_ID[tower.templateId];
  const progress = meta.progress[template.id];
  const upCost = towerUpgradeCost(progress.level);
  const gf = gongfaUpgradeCost(progress.gongfaLevel);
  const scrollOwned = meta.scrolls[template.scrollId] ?? 0;
  const canUpLevel = progress.level < TOWER_MAX_LEVEL && meta.spiritStones >= upCost;
  const canUpGongfa = progress.gongfaLevel < GONGFA_MAX_LEVEL && meta.spiritStones >= gf.stones && scrollOwned >= gf.scrolls;
  const primary = ELEMENT_INFO[template.roots[0]];
  return `
    ${drawerHead(`${template.name} · ${template.title}`, realmName(template.realm))}
    <div class="card-sub" style="margin-bottom:8px">${rootsHtml(template.roots)} 资质 +${Math.round((ROOT_QUALITY[template.roots.length] ?? 0) * 100)}% · ${template.gongfa} Lv.${progress.gongfaLevel}</div>
    <div class="kv"><span>修士境界</span><b>★${progress.level} / ${TOWER_MAX_LEVEL}</b></div>
    <div class="kv"><span>攻击</span><b>${Math.round(tower.stats.atk)}</b></div>
    <div class="kv"><span>攻速</span><b>${(1 / tower.stats.interval).toFixed(2)} 次/秒</b></div>
    <div class="kv"><span>射程 / 范围</span><b>${Math.round(tower.stats.range)} / ${Math.round(tower.stats.aoeRadius)}</b></div>
    <div class="kv"><span>暴击 / 破甲</span><b>${Math.round(tower.stats.crit * 100)}% / ${Math.round(tower.stats.armorPen * 100)}%</b></div>
    <div class="kv"><span>五行相生</span><b style="color:${tower.stats.synergyBonus > 0 ? '#7fd19a' : '#9aa8ad'}">${tower.stats.synergyBonus > 0 ? '+10% 攻击' : '无'}</b></div>
    <div class="kv"><span>累计伤害 / 击杀</span><b>${Math.round(tower.totalDamage)} / ${tower.kills}</b></div>
    <div class="kv"><span>可用天赋点</span><b style="color:var(--gold)">${progress.talentPoints}</b></div>
    <div class="btn-row">
      <button data-action="upgrade-tower" data-id="${template.id}" ${canUpLevel ? '' : 'disabled'}>
        ${progress.level >= TOWER_MAX_LEVEL ? '境界圆满' : `升境界 ◆${upCost}`}
      </button>
      <button data-action="upgrade-gongfa" data-id="${template.id}" ${canUpGongfa ? '' : 'disabled'}>
        ${progress.gongfaLevel >= GONGFA_MAX_LEVEL ? '功法圆满' : `升功法 ◆${gf.stones} + 卷轴${gf.scrolls}`}
      </button>
    </div>
    <div class="btn-row">
      <button class="primary" data-action="open-talent" data-id="${template.id}">五行灵根天赋图</button>
      <button class="danger" data-action="withdraw" data-id="${template.id}">撤回 ◆${Math.floor(template.cost * 0.7)}</button>
    </div>
    <div class="card-sub" style="margin-top:8px;color:${primary.color}">主灵根「${primary.name}」决定专属天赋分支，副灵根解锁相生交叉节点。</div>
  `;
}

function infoSection(ctx: UiContext): string {
  const { state } = ctx;
  const level = LEVEL_BY_ID[state.levelId];
  const logs = state.log.slice(0, 12).map((l) => `<div>${l}</div>`).join('');
  return `
    ${drawerHead('关卡情报', level?.name)}
    <div class="kv"><span>当前波次</span><b>${state.waveIndex} / ${level?.waves.length ?? 0}</b></div>
    <div class="kv"><span>灵脉阵位</span><b>${level?.slots.length ?? 0} 处</b></div>
    <div class="kv"><span>进攻路线</span><b>${level?.paths.length ?? 0} 条</b></div>
    <h4 class="sub-head">战报</h4>
    <div class="log">${logs}</div>
  `;
}

function helpSection(): string {
  return `
    ${drawerHead('守洞要诀')}
    <div class="card-sub">
      1. 点击地图空灵脉位，再选修士或契约灵兽放置；也可先点左侧卡片再点阵位。<br/>
      2. 点击「开波」迎敌；妖兽血厚、鬼修闪避、魔修攻高。<br/>
      3. 灵石可升修士境界、灵兽成长、洞府护阵与五行天赋；功法需卷轴。<br/>
      4. 灵兽成长仅消耗灵石，无天赋与功法，但可与修士同享五行相生与五行相克。<br/>
      5. 五行相克 1.3 倍，相生布阵同获 +10% 攻击；上阵位由修士与灵兽共享。<br/>
      6. 怪物抵达洞府会扣减耐久，耐久归零则失守。<br/>
      7. 快捷键：1-5 选修士 / 空格开波 / R 重置视角 / ESC 取消。
    </div>
  `;
}

function railButton(
  glyph: string,
  label: string,
  side: 'left' | 'right',
  section: string,
  active: boolean,
  badge: number | string = '',
): string {
  return `
    <button class="rail-btn ${active ? 'active' : ''}" data-action="toggle-${side}" data-section="${section}" title="${label}">
      <span class="rail-glyph">${glyph}</span>
      <span class="rail-label">${label}</span>
      ${badge !== '' ? `<span class="rail-badge">${badge}</span>` : ''}
    </button>`;
}

export function renderLeftRail(ctx: UiContext): string {
  const { meta, openLeft } = ctx;
  const scrollTotal = SCROLLS.reduce((sum, s) => sum + (meta.scrolls[s.id] ?? 0), 0);
  return `
    ${railButton('修', '修士', 'left', 'cultivators', openLeft === 'cultivators', meta.ownedCultivators.length)}
    ${railButton('兽', '灵兽', 'left', 'beasts', openLeft === 'beasts', meta.ownedBeasts.length)}
    ${railButton('洞', '洞府', 'left', 'cave', openLeft === 'cave', meta.caveLevel)}
    ${railButton('卷', '卷轴', 'left', 'scrolls', openLeft === 'scrolls', scrollTotal)}
  `;
}

export function renderRightRail(ctx: UiContext): string {
  const { openRight, selectedTowerId, state } = ctx;
  return `
    ${railButton('详', '详情', 'right', 'detail', openRight === 'detail' || Boolean(selectedTowerId), selectedTowerId ? '★' : '')}
    ${railButton('情', '情报', 'right', 'info', openRight === 'info', state.waveIndex)}
    ${railButton('?', '帮助', 'right', 'help', openRight === 'help')}
  `;
}

export function renderDrawer(ctx: UiContext): string {
  if (ctx.openLeft === 'cultivators') return `<div class="drawer drawer-left">${cultivatorsSection(ctx)}</div>`;
  if (ctx.openLeft === 'beasts') return `<div class="drawer drawer-left">${beastsSection(ctx)}</div>`;
  if (ctx.openLeft === 'cave') return `<div class="drawer drawer-left">${caveSection(ctx)}</div>`;
  if (ctx.openLeft === 'scrolls') return `<div class="drawer drawer-left">${scrollsSection(ctx)}</div>`;
  if (ctx.openRight === 'detail') return `<div class="drawer drawer-right">${detailSection(ctx)}</div>`;
  if (ctx.openRight === 'info') return `<div class="drawer drawer-right">${infoSection(ctx)}</div>`;
  if (ctx.openRight === 'help') return `<div class="drawer drawer-right">${helpSection()}</div>`;
  return '';
}

export function renderPlacementPopover(ctx: UiContext): string {
  if (ctx.selectedSlotId === null || !ctx.popoverPos) return '';
  const { meta, state } = ctx;
  const full = state.towers.length >= caveDef(meta.caveLevel).maxTowers;
  const availableCultivators = CULTIVATORS.filter(
    (c) => meta.ownedCultivators.includes(c.id) && !state.towers.some((t) => t.templateId === c.id),
  );
  const availableBeasts = SPIRIT_BEASTS.filter(
    (b) => meta.ownedBeasts.includes(b.id) && !state.towers.some((t) => t.templateId === b.id),
  );
  const cultivatorItems = availableCultivators.map((c) => {
    const primary = ELEMENT_INFO[c.roots[0]];
    return `
      <button class="popover-item" data-action="place-in-slot" data-id="${c.id}">
        <span class="icon" style="color:${primary.color}">${primary.glyph}</span>
        <span class="popover-body">
          <b>${c.name} · ${c.title}</b>
          <small>${rootsHtml(c.roots)} 射程 ${c.range} · ◆${c.cost}</small>
        </span>
      </button>`;
  }).join('');
  const beastItems = availableBeasts.map((b) => {
    const primary = ELEMENT_INFO[b.roots[0]];
    return `
      <button class="popover-item" data-action="place-in-slot" data-id="${b.id}">
        <span class="icon" style="color:${primary.color}">兽</span>
        <span class="popover-body">
          <b>${b.name} · ${b.species}</b>
          <small>${rootsHtml(b.roots)} 射程 ${b.range} · ◆${b.cost}</small>
        </span>
      </button>`;
  }).join('');
  const items = full
    ? '<div class="card-sub">上阵单位已满，请先升级洞府或撤回已布阵单位。</div>'
    : availableCultivators.length === 0 && availableBeasts.length === 0
      ? '<div class="card-sub">暂无可放置单位，点击「开波」获取灵石并推进关卡解锁同门与灵兽。</div>'
      : `${availableCultivators.length ? `<div class="sub-head">修士</div>${cultivatorItems}` : ''}${availableBeasts.length ? `<div class="sub-head">契约灵兽</div>${beastItems}` : ''}`;
  return `
    <div class="placement-popover" data-stop="1" style="left:${ctx.popoverPos.x.toFixed(1)}px;top:${ctx.popoverPos.y.toFixed(1)}px">
      <div class="popover-head">
        <span>灵脉阵位 #${ctx.selectedSlotId} · 选择修士或灵兽</span>
        <button class="mini" data-action="close-popover">✕</button>
      </div>
      <div class="popover-list">${items}</div>
    </div>`;
}

function talentNodeHtml(node: TalentNode, ctx: UiContext, id: string): string {
  const progress = ctx.meta.progress[id];
  const unlocked = progress.unlockedTalents.includes(node.id);
  const check = canUnlockTalent(node, progress, ctx.meta.spiritStones);
  const reqName = node.requires ? TALENT_BY_ID[node.requires]?.name : undefined;
  return `
    <div class="talent-node ${unlocked ? 'unlocked' : ''}">
      <div class="name">${node.name} ${unlocked ? '✓' : ''}</div>
      <div class="desc">${node.description}</div>
      <div class="cost">◆${node.cost} · 天赋点 1 ${reqName ? `· 前置「${reqName}」` : ''}</div>
      ${unlocked
        ? '<button class="mini" disabled>已激活</button>'
        : `<button class="mini" data-action="activate-talent" data-id="${id}" data-node="${node.id}" ${check.ok ? '' : `title="${check.reason ?? ''}" disabled`}>${check.ok ? '激活' : (check.reason ?? '不可激活')}</button>`}
    </div>
  `;
}

export function renderModal(ctx: UiContext): string {
  if (ctx.modal === 'none') return '';
  if (ctx.modal === 'talent' && ctx.selectedTowerId) {
    const template = CULTIVATOR_BY_ID[ctx.selectedTowerId];
    const nodes = availableTalents(template);
    const main = nodes.filter((n) => n.branch !== 'cross');
    const cross = nodes.filter((n) => n.branch === 'cross');
    const progress = ctx.meta.progress[template.id];
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal" data-stop="1">
          <h2>${template.name} · 五行灵根天赋图</h2>
          <div class="subtitle">灵根：${rootsHtml(template.roots)} 主灵根「${ELEMENT_INFO[template.roots[0]].name}」· 可用天赋点 ${progress.talentPoints} · 灵石 ◆${ctx.meta.spiritStones}</div>
          <div class="talent-group">
            <h4>主灵根分支（${ELEMENT_INFO[template.roots[0]].name}系 · 需逐层激活）</h4>
            <div class="talent-grid">${main.map((n) => talentNodeHtml(n, ctx, template.id)).join('')}</div>
          </div>
          <div class="talent-group">
            <h4>灵根相生交叉节点（${cross.length} 个）</h4>
            ${cross.length > 0
              ? `<div class="talent-grid">${cross.map((n) => talentNodeHtml(n, ctx, template.id)).join('')}</div>`
              : '<div class="card-sub">单灵根修士道心纯粹，无交叉节点，但资质加成更高。</div>'}
          </div>
          <div class="btn-row"><button data-action="close-modal">关闭</button></div>
        </div>
      </div>`;
  }

  if (ctx.modal === 'levels') {
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal" data-stop="1">
          <h2>选择关卡</h2>
          <div class="subtitle">随关卡推进，妖兽、鬼修、魔修境界逐步提升</div>
          ${LEVELS.map((l) => {
            const unlocked = ctx.meta.unlockedLevels.includes(l.id);
            const cleared = ctx.meta.clearedLevels.includes(l.id);
            const active = ctx.state.levelId === l.id;
            return `
              <div class="level-card ${unlocked ? '' : 'locked'} ${active ? 'active' : ''}">
                <div>
                  <div class="card-title">第 ${l.id} 关 · ${l.name} ${cleared ? '（已通关）' : ''}</div>
                  <div class="card-sub">${l.subtitle} · ${l.waves.length} 波 · ${l.paths.length} 条进攻路线</div>
                </div>
                <button class="${active ? '' : 'primary'}" data-action="enter-level" data-level="${l.id}" ${unlocked ? '' : 'disabled'}>
                  ${!unlocked ? '未解锁' : active ? '当前关卡' : '进入'}
                </button>
              </div>`;
          }).join('')}
          <div class="btn-row"><button data-action="close-modal">关闭</button></div>
        </div>
      </div>`;
  }

  if (ctx.modal === 'result') {
    const level = LEVEL_BY_ID[ctx.state.levelId];
    const win = ctx.state.phase === 'victory';
    const next = LEVEL_BY_ID[ctx.state.levelId + 1];
    return `
      <div class="modal-backdrop" data-action="close-modal-backdrop">
        <div class="modal" data-stop="1">
          <div class="result-banner">
            <h2 style="color:${win ? 'var(--gold)' : 'var(--danger)'}">${win ? '守洞成功 · 道行精进' : '护阵破碎 · 洞府失守'}</h2>
            <p>${win ? `击退「${level?.name}」全部 ${level?.waves.length} 波妖邪，获得 ${level?.rewardSpiritStones} 灵石与功法卷轴。` : '洞府耐久归零。可升级洞府、修士境界、灵兽成长与五行天赋后重新布阵。'}</p>
            ${win && level?.unlockCultivators.length
              ? `<p style="color:var(--jade)">新结识修士：${level.unlockCultivators.map((id) => CULTIVATOR_BY_ID[id]?.name).join('、')}</p>` : ''}
            ${win && (level?.unlockSpiritBeasts?.length ?? 0) > 0
              ? `<p style="color:var(--gold)">新契约灵兽：${(level?.unlockSpiritBeasts ?? []).map((id) => BEAST_BY_ID[id]?.name).join('、')}</p>` : ''}
            <div class="btn-row" style="justify-content:center;margin-top:16px">
              ${win && next ? `<button class="primary" data-action="enter-level" data-level="${next.id}">前往第 ${next.id} 关</button>` : ''}
              <button data-action="restart">重玩本关</button>
              <button data-action="close-modal">查看战场</button>
            </div>
          </div>
        </div>
      </div>`;
  }
  return '';
}

export function renderTip(ctx: UiContext): string {
  if (ctx.placingTemplateId) {
    return `放置「${unitName(ctx.placingTemplateId)}」：点击亮起阵位 · ESC 取消`;
  }
  if (ctx.selectedSlotId !== null) {
    return `选择修士或灵兽放入灵脉阵位 #${ctx.selectedSlotId} · 点击空地或 ESC 取消`;
  }
  const bosses = (LEVEL_BY_ID[ctx.state.levelId]?.waves ?? []).flatMap((w) => w.groups).filter((g) => g.tier === 'boss' || g.tier === 'miniBoss');
  const bossDesc = bosses.map((b) => `${TIER_LABEL[b.tier]}·${realmName(b.realm ?? 2)}`).join(' / ');
  return `点击空阵位放修士或灵兽，点击已布阵单位查看详情 · 关键敌手：${bossDesc || '练气妖兽'}`;
}

export function renderToast(ctx: UiContext): string {
  return ctx.toast ? `<div class="toast">${ctx.toast}</div>` : '';
}
