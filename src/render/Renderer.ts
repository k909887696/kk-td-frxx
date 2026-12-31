import * as THREE from 'three';
import { isSpiritBeast, UNIT_BY_ID } from '../config/units';
import { LEVEL_BY_ID } from '../config/levels';
import { caveDef } from '../core/progression';
import type { GameState, MetaState, Vec2 } from '../core/types';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createBeastModel,
  createCultivatorModel,
  createEnemyModel,
  createProjectileMesh,
  createRingEffect,
  createSkyTexture,
  createSlotMesh,
  createTerrain,
  getSpiritMoteTexture,
  logicalToWorld,
  setCultivatorLevel,
  setSlotHighlight,
  updateHealthBar,
} from './sprites';

export interface RenderSelection {
  placingTemplateId: string | null;
  selectedTowerId: string | null;
  selectedSlotId: number | null;
  hover: Vec2 | null;
}

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export class Renderer {
  selection: RenderSelection = {
    placingTemplateId: null,
    selectedTowerId: null,
    selectedSlotId: null,
    hover: null,
  };

  private three: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private floatLayer: HTMLDivElement;
  private levelGroup: THREE.Group | null = null;
  private caveGroup: THREE.Group | null = null;
  private slotMeshes = new Map<number, THREE.Group>();
  private towerMeshes = new Map<string, THREE.Group>();
  private enemyMeshes = new Map<string, THREE.Group>();
  private projectileMeshes = new Map<string, THREE.Mesh>();
  private ringPool: THREE.Mesh[] = [];
  private prevEnemyPos = new Map<string, { x: number; z: number }>();
  private prevProjectilePos = new Map<string, { x: number; z: number }>();
  private currentLevelId = 0;
  private distance = 760;
  private azimuth = 0;
  private dragging = false;
  private lastDragX = 0;
  private lastState: GameState | null = null;
  private rangeRing: THREE.Mesh;
  private selectionBeam: THREE.Mesh;
  private motes: THREE.Points;
  private moteBase: Float32Array;
  private motePhase: Float32Array;

  constructor(private canvas: HTMLCanvasElement) {
    this.three = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.three.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.three.shadowMap.enabled = true;
    this.three.shadowMap.type = THREE.PCFSoftShadowMap;
    this.three.outputColorSpace = THREE.SRGBColorSpace;
    this.three.toneMapping = THREE.ACESFilmicToneMapping;
    this.three.toneMappingExposure = 1.08;

    this.scene.background = createSkyTexture();
    this.scene.fog = new THREE.Fog(0xdedfd4, 1150, 1900);

    this.camera = new THREE.PerspectiveCamera(42, CANVAS_WIDTH / CANVAS_HEIGHT, 1, 3000);
    this.updateCamera();

    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x8ea39a, 0.98);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff6e4, 1.02);
    sun.position.set(240, 480, 220);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -620;
    sun.shadow.camera.right = 620;
    sun.shadow.camera.top = 420;
    sun.shadow.camera.bottom = -420;
    sun.shadow.camera.near = 50;
    sun.shadow.camera.far = 1400;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);
    const caveLight = new THREE.PointLight(0xf2c884, 0.75, 220);
    caveLight.position.set(420, 70, 0);
    this.scene.add(caveLight);

    this.floatLayer = document.createElement('div');
    this.floatLayer.className = 'float-layer';
    canvas.parentElement?.appendChild(this.floatLayer);

    this.rangeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 48),
      new THREE.MeshBasicMaterial({ color: 0xf0d27a, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.visible = false;
    this.scene.add(this.rangeRing);

    this.selectionBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 76, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf0d27a, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.selectionBeam.visible = false;
    this.scene.add(this.selectionBeam);

    // 仙气灵光微粒
    const moteCount = 92;
    const positions = new Float32Array(moteCount * 3);
    const colors = new Float32Array(moteCount * 3);
    this.moteBase = new Float32Array(moteCount * 3);
    this.motePhase = new Float32Array(moteCount);
    let seed = 20240611;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const motePalette: [number, number, number][] = [
      [1, 0.95, 0.86],
      [0.86, 0.93, 0.96],
      [0.74, 0.91, 0.9],
      [0.96, 0.86, 0.66],
    ];
    for (let i = 0; i < moteCount; i++) {
      const x = (rnd() - 0.5) * 1360;
      const y = 8 + rnd() * 120;
      const z = -400 + rnd() * 690;
      this.moteBase[i * 3] = x;
      this.moteBase[i * 3 + 1] = y;
      this.moteBase[i * 3 + 2] = z;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.motePhase[i] = rnd() * Math.PI * 2;
      const c = motePalette[Math.floor(rnd() * motePalette.length)];
      colors[i * 3] = c[0];
      colors[i * 3 + 1] = c[1];
      colors[i * 3 + 2] = c[2];
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    moteGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        size: 9,
        map: getSpiritMoteTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        opacity: 0.72,
        fog: false,
      }),
    );
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);

    this.setupCameraControls();
  }

  private updateMotes(time: number): void {
    const attr = this.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < this.motePhase.length; i++) {
      const ph = this.motePhase[i];
      const rise = ((time * (3 + (i % 5) * 0.6) + ph * 30) % 70) * 0.45;
      arr[i * 3] = this.moteBase[i * 3] + Math.sin(time * 0.35 + ph) * 14;
      arr[i * 3 + 1] = this.moteBase[i * 3 + 1] + rise + Math.sin(time * 0.6 + ph * 1.7) * 6;
      arr[i * 3 + 2] = this.moteBase[i * 3 + 2] + Math.cos(time * 0.28 + ph) * 10;
    }
    attr.needsUpdate = true;
    (this.motes.material as THREE.PointsMaterial).opacity = 0.52 + 0.16 * Math.sin(time * 1.3);
  }

  private setupCameraControls(): void {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.distance = Math.max(520, Math.min(1150, this.distance + e.deltaY * 0.6));
      this.updateCamera();
    }, { passive: false });
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) {
        this.dragging = true;
        this.lastDragX = e.clientX;
      }
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const delta = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.azimuth = Math.max(-0.55, Math.min(0.55, this.azimuth - delta * 0.004));
      this.updateCamera();
    });
  }

  private updateCamera(): void {
    const elev = 0.88; // 约 50° 斜俯视
    const horiz = this.distance * Math.cos(elev);
    this.camera.position.set(
      Math.sin(this.azimuth) * horiz,
      this.distance * Math.sin(elev),
      Math.cos(this.azimuth) * horiz,
    );
    this.camera.lookAt(0, 0, 0);
  }

  private groundPoint(clientX: number, clientY: number): Vec2 | null {
    if (!this.canvas.isConnected) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(GROUND, hit)) return null;
    return {
      x: hit.x + CANVAS_WIDTH / 2,
      y: hit.z + CANVAS_HEIGHT / 2,
    };
  }

  resetCamera(): void {
    this.distance = 760;
    this.azimuth = 0;
    this.updateCamera();
  }

  hoverAt(clientX: number, clientY: number): Vec2 | null {
    return this.groundPoint(clientX, clientY);
  }

  slotAt(x: number, y: number): number | null {
    const level = LEVEL_BY_ID[this.currentLevelId];
    if (!level) return null;
    for (const slot of level.slots) {
      if (Math.hypot(slot.x - x, slot.y - y) <= 32) return slot.id;
    }
    return null;
  }

  /** 返回阵位在画布内的 CSS 像素坐标，用于定位放置浮层 */
  projectSlot(slotId: number): { x: number; y: number } | null {
    const level = LEVEL_BY_ID[this.currentLevelId];
    const slot = level?.slots.find((s) => s.id === slotId);
    if (!slot || !this.canvas.isConnected) return null;
    const w = logicalToWorld(slot.x, slot.y);
    const v = new THREE.Vector3(w.x, 8, w.z).project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((v.x + 1) / 2) * rect.width,
      y: ((1 - v.y) / 2) * rect.height,
    };
  }

  private rebuildLevel(state: GameState): void {
    const level = LEVEL_BY_ID[state.levelId];
    if (!level) return;
    if (this.levelGroup) {
      this.scene.remove(this.levelGroup);
      this.levelGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    }
    this.levelGroup = createTerrain(level);
    this.scene.add(this.levelGroup);
    this.caveGroup = (this.levelGroup.children.find((c) => c instanceof THREE.Group && c.userData.hpBar) as THREE.Group | undefined) ?? null;

    this.slotMeshes.clear();
    for (const slot of level.slots) {
      const mesh = createSlotMesh(slot);
      this.slotMeshes.set(slot.id, mesh);
      this.levelGroup.add(mesh);
    }
    this.towerMeshes.clear();
    this.enemyMeshes.clear();
    this.projectileMeshes.clear();
    this.prevEnemyPos.clear();
    this.prevProjectilePos.clear();
    for (const mesh of this.ringPool) this.scene.remove(mesh);
    this.ringPool = [];
    this.currentLevelId = state.levelId;
  }

  private syncTowers(state: GameState, meta: MetaState, time: number): void {
    const level = LEVEL_BY_ID[state.levelId];
    if (!level) return;
    const active = new Set<string>();
    for (const tower of state.towers) {
      const slot = level.slots.find((s) => s.id === tower.slotId);
      if (!slot) continue;
      active.add(tower.templateId);
      let group = this.towerMeshes.get(tower.templateId);
      const template = UNIT_BY_ID[tower.templateId];
      if (!template) continue;
      const beast = isSpiritBeast(template.id);
      const templateLevel = beast ? meta.beastProgress[template.id]?.level ?? 1 : meta.progress[template.id]?.level ?? 1;
      if (!group) {
        group = beast ? createBeastModel(template, templateLevel) : createCultivatorModel(template, templateLevel);
        const p = logicalToWorld(slot.x, slot.y);
        group.position.set(p.x, 4, p.z);
        this.scene.add(group);
        this.towerMeshes.set(tower.templateId, group);
      }
      setCultivatorLevel(group, templateLevel);
      const spin = group.userData.spin as THREE.Group | undefined;
      if (spin) spin.rotation.y = time * 0.7;
      group.position.y = (beast ? 3.2 : 4) + Math.sin(time * 2 + tower.slotId) * (beast ? 0.9 : 0.5);
      const halo = group.userData.halo as THREE.Mesh | undefined;
      if (halo) {
        const selected = this.selection.selectedTowerId === tower.templateId;
        halo.scale.setScalar(selected ? 1.15 + 0.08 * Math.sin(time * 5) : 1);
      }
    }
    for (const [id, group] of this.towerMeshes) {
      if (!active.has(id)) {
        this.scene.remove(group);
        this.towerMeshes.delete(id);
      }
    }
  }

  private syncEnemies(state: GameState, time: number): void {
    const active = new Set<string>();
    for (const enemy of state.enemies) {
      active.add(enemy.id);
      let group = this.enemyMeshes.get(enemy.id);
      if (!group) {
        group = createEnemyModel(enemy);
        this.scene.add(group);
        this.enemyMeshes.set(enemy.id, group);
      }
      const p = logicalToWorld(enemy.x, enemy.y);
      const prev = this.prevEnemyPos.get(enemy.id);
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) > 0.05) {
        group.rotation.y = Math.atan2(p.x - prev.x, p.z - prev.z);
      }
      this.prevEnemyPos.set(enemy.id, { x: p.x, z: p.z });
      const body = group.userData.body as THREE.Group;
      const bob = enemy.faction === 'ghost' ? 5 + Math.sin(time * 4 + enemy.distance * 0.05) * 2 : Math.abs(Math.sin(time * 7 + enemy.distance * 0.08)) * (enemy.faction === 'beast' ? 2.2 : 1.4);
      group.position.set(p.x, bob, p.z);
      void body;

      const hpBar = group.userData.hpBar as THREE.Group;
      hpBar.quaternion.copy(this.camera.quaternion);
      const hpColor = enemy.tier === 'boss' ? 0xff7a5a : enemy.tier === 'miniBoss' ? 0xe8c96b : 0x7fd19a;
      updateHealthBar(hpBar, enemy.hp / enemy.maxHp, hpColor);

      const statusRing = group.userData.statusRing as THREE.Mesh | undefined;
      if (statusRing) {
        const s = enemy.statuses;
        const color = s.stun ? 0xf0d27a : s.burn ? 0xff8a3c : s.poison ? 0x78c879 : s.slow ? 0x70b8e8 : 0;
        statusRing.visible = color !== 0;
        if (color) (statusRing.material as THREE.MeshBasicMaterial).color.setHex(color);
      }
      const aura = group.userData.aura as THREE.Mesh | undefined;
      if (aura) aura.rotation.z = time * 1.2;
    }
    for (const [id, group] of this.enemyMeshes) {
      if (!active.has(id)) {
        this.scene.remove(group);
        this.prevEnemyPos.delete(id);
        this.enemyMeshes.delete(id);
      }
    }
  }

  private syncProjectiles(state: GameState): void {
    const active = new Set<string>();
    for (const p of state.projectiles) {
      active.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        mesh = createProjectileMesh(p.kind, p.color);
        this.scene.add(mesh);
        this.projectileMeshes.set(p.id, mesh);
      }
      const w = logicalToWorld(p.x, p.y);
      mesh.position.set(w.x, 26, w.z);
      const prev = this.prevProjectilePos.get(p.id);
      if (prev && Math.hypot(w.x - prev.x, w.z - prev.z) > 0.01) {
        mesh.rotation.y = Math.atan2(w.x - prev.x, w.z - prev.z);
      }
      this.prevProjectilePos.set(p.id, { x: w.x, z: w.z });
    }
    for (const [id, mesh] of this.projectileMeshes) {
      if (!active.has(id)) {
        this.scene.remove(mesh);
        this.prevProjectilePos.delete(id);
        this.projectileMeshes.delete(id);
      }
    }
  }

  private syncRings(state: GameState): void {
    while (this.ringPool.length < state.rings.length) {
      const mesh = createRingEffect('#e8c96b');
      this.scene.add(mesh);
      this.ringPool.push(mesh);
    }
    this.ringPool.forEach((mesh, i) => {
      const ring = state.rings[i];
      if (!ring) {
        mesh.visible = false;
        return;
      }
      const w = logicalToWorld(ring.x, ring.y);
      mesh.visible = true;
      mesh.position.set(w.x, 4, w.z);
      mesh.rotation.x = Math.PI / 2;
      mesh.scale.setScalar(Math.max(1, ring.radius));
      (mesh.material as THREE.MeshBasicMaterial).color.set(ring.color);
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, ring.life / ring.maxLife) * 0.8;
    });
  }

  private syncFloatTexts(state: GameState): void {
    if (!this.canvas.isConnected) return;
    const rect = this.canvas.getBoundingClientRect();
    const html = state.floatTexts.map((t) => {
      const w = logicalToWorld(t.x, t.y);
      const v = new THREE.Vector3(w.x, 34, w.z).project(this.camera);
      const sx = ((v.x + 1) / 2) * rect.width;
      const sy = ((1 - v.y) / 2) * rect.height;
      const alpha = Math.max(0, Math.min(1, t.life / t.maxLife));
      return `<span style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;color:${t.color};opacity:${alpha.toFixed(2)}">${t.text}</span>`;
    }).join('');
    if (this.floatLayer.innerHTML !== html) this.floatLayer.innerHTML = html;
  }

  render(state: GameState, meta: MetaState): void {
    this.lastState = state;
    if (this.currentLevelId !== state.levelId || !this.levelGroup) this.rebuildLevel(state);

    const time = state.time;

    // 仙气背景与传送门动效
    const backdrop = this.levelGroup?.userData.backdrop as THREE.Group | undefined;
    if (backdrop) {
      const clouds = backdrop.userData.clouds as THREE.Group[];
      clouds.forEach((c, i) => {
        c.position.x += 0.08 + (i % 3) * 0.03;
        if (c.position.x > 840) c.position.x = -840;
      });
      const strips = backdrop.userData.waterStrips as THREE.Mesh[];
      strips.forEach((s) => {
        s.position.x += 0.45;
        if (s.position.x > 480) s.position.x = -480;
      });
      const falls = backdrop.userData.fallStreaks as THREE.Mesh[];
      falls.forEach((f) => {
        f.position.y -= 0.45;
        if (f.position.y < 8) f.position.y = 90;
      });
      const cranes = backdrop.userData.cranes as {
        group: THREE.Group; wingL: THREE.Group; wingR: THREE.Group;
        cx: number; baseY: number; baseZ: number; radius: number; speed: number; phase: number;
      }[];
      cranes?.forEach((rig, i) => {
        const a = time * rig.speed + rig.phase;
        const x = rig.cx + Math.cos(a) * rig.radius;
        const z = rig.baseZ + Math.sin(a) * rig.radius * 0.16;
        const y = rig.baseY + Math.sin(a * 2 + i) * 5;
        rig.group.position.set(x, y, z);
        const vx = -Math.sin(a) * rig.radius;
        const vz = Math.cos(a) * rig.radius * 0.16;
        rig.group.rotation.y = Math.atan2(vx, vz);
        rig.group.rotation.z = -Math.sin(a) * 0.08;
        const flap = Math.sin(time * 2.2 + i * 1.3) * 0.42 + 0.12;
        rig.wingL.rotation.x = -flap;
        rig.wingR.rotation.x = flap;
      });
      const streams = backdrop.userData.streams as { mesh: THREE.Mesh; minY: number; maxY: number; speed: number }[];
      streams?.forEach((st) => {
        st.mesh.position.y -= st.speed * 0.016;
        if (st.mesh.position.y < st.minY) st.mesh.position.y = st.maxY;
      });
    }
    // 灵光微粒漂浮
    this.updateMotes(time);
    const portals = this.levelGroup?.userData.portals as THREE.Group[] | undefined;
    portals?.forEach((p, i) => {
      const { swirl, rim, sparks } = p.userData as {
        swirl: THREE.Mesh; rim: THREE.Mesh; sparks: THREE.Group;
      };
      swirl.rotation.z = time * 0.22;
      sparks.rotation.z = Math.sin(time * 0.8 + i) * 0.08;
      (rim.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.2 * Math.sin(time * 2.4 + i);
    });
    if (this.caveGroup) {
      const shield = this.caveGroup.userData.shield as THREE.Mesh | undefined;
      if (shield) {
        const ratio = state.caveMaxHp > 0 ? state.caveHp / state.caveMaxHp : 0;
        const mat = shield.material as THREE.MeshBasicMaterial;
        mat.color.setHex(ratio < 0.35 ? 0xd98a7a : 0xe2c47c);
        mat.opacity = 0.11 + 0.05 * Math.sin(time * 2.4) + (1 - ratio) * 0.04;
      }
      const runeRing = this.caveGroup.userData.runeRing as THREE.Mesh | undefined;
      if (runeRing) {
        runeRing.rotation.z = time * 0.22;
        const rm = runeRing.material as THREE.MeshBasicMaterial;
        rm.opacity = 0.52 + 0.16 * Math.sin(time * 1.8);
      }
      const hpBar = this.caveGroup.userData.hpBar as THREE.Group | undefined;
      if (hpBar) {
        hpBar.quaternion.copy(this.camera.quaternion);
        updateHealthBar(hpBar, state.caveHp / state.caveMaxHp, state.caveHp / state.caveMaxHp < 0.35 ? 0xe06b6b : 0x7fd19a);
      }
    }

    const level = LEVEL_BY_ID[state.levelId];
    const hoveredSlot = this.selection.hover ? this.slotAt(this.selection.hover.x, this.selection.hover.y) : null;
    const occupiedSlots = new Set(state.towers.map((t) => t.slotId));
    const placing = this.selection.placingTemplateId;
    const canPlace = placing
      ? meta.spiritStones >= (UNIT_BY_ID[placing]?.cost ?? Infinity) &&
        state.towers.length < caveDef(meta.caveLevel).maxTowers
      : false;

    for (const [slotId, mesh] of this.slotMeshes) {
      let slotState: 'idle' | 'hover' | 'valid' | 'invalid' | 'occupied' | 'selected' = 'idle';
      if (slotId === this.selection.selectedSlotId) {
        slotState = 'selected';
      } else if (placing) {
        slotState = occupiedSlots.has(slotId) || !canPlace ? 'invalid' : 'valid';
      } else if (occupiedSlots.has(slotId)) {
        slotState = 'occupied';
      } else if (hoveredSlot === slotId) {
        slotState = 'hover';
      }
      setSlotHighlight(mesh, slotState, time);
    }

    // 射程预览圈与选中光柱
    let previewSlot: { x: number; y: number } | null = null;
    let previewRadius = 0;
    let previewIsPlacing = Boolean(placing);
    if (placing && hoveredSlot !== null && !occupiedSlots.has(hoveredSlot)) {
      const slot = level?.slots.find((s) => s.id === hoveredSlot);
      const template = UNIT_BY_ID[placing];
      if (slot && template) {
        previewSlot = slot;
        previewRadius = template.range;
      }
    } else if (this.selection.selectedSlotId !== null && !occupiedSlots.has(this.selection.selectedSlotId)) {
      const slot = level?.slots.find((s) => s.id === this.selection.selectedSlotId);
      const fallback = [...meta.ownedCultivators, ...meta.ownedBeasts]
        .map((id) => UNIT_BY_ID[id])
        .find((t) => t && !state.towers.some((tw) => tw.templateId === t.id));
      if (slot && fallback) {
        previewSlot = slot;
        previewRadius = fallback.range;
      }
    } else if (this.selection.selectedTowerId) {
      const tower = state.towers.find((t) => t.templateId === this.selection.selectedTowerId);
      const slot = level?.slots.find((s) => s.id === tower?.slotId);
      if (tower && slot) {
        previewSlot = slot;
        previewRadius = tower.stats.range;
        previewIsPlacing = false;
      }
    }
    if (previewSlot) {
      const w = logicalToWorld(previewSlot.x, previewSlot.y);
      this.rangeRing.visible = true;
      this.rangeRing.position.set(w.x, 4.6, w.z);
      this.rangeRing.scale.setScalar(previewRadius);
      (this.rangeRing.material as THREE.MeshBasicMaterial).color.setHex(previewIsPlacing ? 0x7fd19a : 0xf0d27a);
    } else {
      this.rangeRing.visible = false;
    }

    const selectedTower = state.towers.find((t) => t.templateId === this.selection.selectedTowerId);
    const selectedSlot = level?.slots.find((s) => s.id === selectedTower?.slotId);
    if (selectedTower && selectedSlot) {
      const w = logicalToWorld(selectedSlot.x, selectedSlot.y);
      this.selectionBeam.visible = true;
      this.selectionBeam.position.set(w.x, 38, w.z);
      this.selectionBeam.scale.y = 1 + 0.04 * Math.sin(time * 4);
    } else {
      this.selectionBeam.visible = false;
    }

    this.syncTowers(state, meta, time);
    this.syncEnemies(state, time);
    this.syncProjectiles(state);
    this.syncRings(state);
    this.rendererResize();
    this.three.render(this.scene, this.camera);
    this.syncFloatTexts(state);
  }

  private rendererResize(): void {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    if (this.canvas.width !== Math.floor(width * this.three.getPixelRatio()) ||
        this.canvas.height !== Math.floor(height * this.three.getPixelRatio())) {
      this.three.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
  }

  getState(): GameState | null {
    return this.lastState;
  }
}
