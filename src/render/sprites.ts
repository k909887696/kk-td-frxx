import * as THREE from 'three';
import { CULTIVATOR_BY_ID } from '../config/cultivators';
import { TIER_LABEL } from '../config/monsters';
import { realmName } from '../config/realms';
import type { AttackKind, EnemyInstance, LevelDef, TowerTemplate, Vec2 } from '../core/types';

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

export function logicalToWorld(x: number, y: number): { x: number; z: number } {
  return { x: x - CANVAS_WIDTH / 2, z: y - CANVAS_HEIGHT / 2 };
}

export function worldToLogical(x: number, z: number): Vec2 {
  return { x: x + CANVAS_WIDTH / 2, y: z + CANVAS_HEIGHT / 2 };
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

const mat = (color: number | string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.82, metalness: 0.05, ...opts });

const PALETTE = {
  earth: mat(0x5f6059),
  grass: [mat(0x9fbaa2), mat(0xaac4aa), mat(0x92b09c), mat(0xb3cab1)],
  stone: [mat(0xa9b3b0), mat(0x9aa6a4), mat(0xb6bfba)],
  stoneDark: mat(0x74827f),
  wood: mat(0x7a6a58),
  roof: mat(0xb0513c),
  roofJade: mat(0x5f8078),
  gold: mat(0xd9b664, { metalness: 0.35, roughness: 0.4 }),
  skin: mat(0xf0d6b8),
  hair: mat(0x2b2830),
  dark: mat(0x2f3a3f),
};

/** 水墨淡彩调色板 */
const INK = {
  paper: mat(0xe6e1d3),
  paperLight: mat(0xf0ece2),
  paperDark: mat(0xcfc9b9),
  ink: mat(0x4c5a60),
  inkDark: mat(0x384449),
  inkSoft: mat(0x7d8f92),
  stoneBlue: mat(0x97a5a6),
  stoneBlueDark: mat(0x74858a),
  moss: mat(0x6f8c76),
  pine: mat(0x55705f),
  pineDark: mat(0x445e52),
  bamboo: mat(0x6b8970),
  blossom: mat(0xe9d6d2),
  blossomDeep: mat(0xdcb9b6),
  cinnabar: mat(0xb0513c),
  cinnabarDark: mat(0x8b3e30),
  roofSlate: mat(0x4e6268, { roughness: 0.62 }),
  roofJade: mat(0x5e7f76, { roughness: 0.62 }),
  gold: mat(0xd9b664, { metalness: 0.35, roughness: 0.4 }),
  goldSoft: mat(0xe6cd8c, { metalness: 0.22, roughness: 0.5 }),
  cliff: mat(0x8b9390),
  cliffDark: mat(0x6e7776),
};

const PAPER_MIST = 0xf2efe6;
const CIPHER_CYAN = 0xa9cfd0;
const CIPHER_GOLD = 0xe2c47c;

let glowTexture: THREE.CanvasTexture | null = null;
/** 柔和径向光晕（灯笼、符文、灵光、护罩共用） */
export function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.72)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.26)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTexture = tex;
  return tex;
}

let softCloudTexture: THREE.CanvasTexture | null = null;
/** 水墨柔边云团（横向云片 / 雾带） */
export function getSoftCloudTexture(): THREE.CanvasTexture {
  if (softCloudTexture) return softCloudTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const rng = seeded(777);
  for (let i = 0; i < 16; i++) {
    const cx = 28 + rng() * 200;
    const cy = 44 + rng() * 44;
    const rx = 26 + rng() * 42;
    const ry = 12 + rng() * 18;
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
    grad.addColorStop(0, `rgba(255,253,246,${0.42 + rng() * 0.3})`);
    grad.addColorStop(0.55, `rgba(250,247,238,${0.16 + rng() * 0.16})`);
    grad.addColorStop(1, 'rgba(250,247,238,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  softCloudTexture = tex;
  return tex;
}

let moteTexture: THREE.CanvasTexture | null = null;
/** 灵光微粒小光点 */
export function getSpiritMoteTexture(): THREE.CanvasTexture {
  if (moteTexture) return moteTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,250,235,0.75)');
  grad.addColorStop(0.65, 'rgba(255,245,225,0.2)');
  grad.addColorStop(1, 'rgba(255,245,225,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  moteTexture = tex;
  return tex;
}

let waterfallTexture: THREE.CanvasTexture | null = null;
/** 柔边垂瀑贴图（两侧与底部渐隐入雾） */
function getWaterfallTexture(): THREE.CanvasTexture {
  if (waterfallTexture) return waterfallTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const across = ctx.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, 'rgba(244, 248, 244, 0)');
  across.addColorStop(0.28, 'rgba(244, 248, 244, 0.5)');
  across.addColorStop(0.5, 'rgba(252, 254, 250, 0.95)');
  across.addColorStop(0.72, 'rgba(244, 248, 244, 0.5)');
  across.addColorStop(1, 'rgba(244, 248, 244, 0)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 64, 128);
  ctx.globalCompositeOperation = 'destination-in';
  const down = ctx.createLinearGradient(0, 0, 0, 128);
  down.addColorStop(0, 'rgba(0,0,0,0)');
  down.addColorStop(0.1, 'rgba(0,0,0,0.95)');
  down.addColorStop(0.55, 'rgba(0,0,0,0.8)');
  down.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, 64, 128);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  waterfallTexture = tex;
  return tex;
}

/** 加色柔光晕（灯笼、阵纹、传送门） */
function addGlowSprite(parent: THREE.Object3D, x: number, y: number, z: number, size: number, color: number, opacity = 0.75): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}

function shadowDisc(radius: number, opacity = 0.22): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 14),
    new THREE.MeshBasicMaterial({ color: 0x101a12, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.12;
  return m;
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0, y = 0, z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTree(parent: THREE.Object3D, x: number, z: number, scale: number, rng: () => number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(shadowDisc(15, 0.16));
  const kind = rng();
  if (kind > 0.82) {
    // 淡粉花树
    addMesh(g, new THREE.CylinderGeometry(2, 3.4, 12, 5), mat(0x6c5e4e), 0, 6, 0).rotation.z = (rng() - 0.5) * 0.25;
    addMesh(g, new THREE.DodecahedronGeometry(9.5, 0), INK.blossom, -2.5, 15, 1).scale.set(1.25, 0.72, 1.1);
    addMesh(g, new THREE.DodecahedronGeometry(7, 0), INK.blossomDeep, 3.5, 12.5, -1.4).scale.set(1.15, 0.68, 1.0);
    addMesh(g, new THREE.DodecahedronGeometry(6, 0), INK.blossom, 0.4, 20, 0.6).scale.set(1.2, 0.7, 1.0);
  } else if (kind > 0.62) {
    // 墨竹丛
    for (let i = 0; i < 3; i++) {
      const bx = (i - 1) * 5.5;
      addMesh(g, new THREE.CylinderGeometry(0.9, 1.3, 26 + i * 5, 5), INK.bamboo, bx, 13 + i * 2.5, i * 2 - 2).rotation.z = (i - 1) * 0.09;
      for (let k = 0; k < 3; k++) {
        addMesh(g, new THREE.DodecahedronGeometry(3.6, 0), k % 2 === 0 ? INK.bamboo : INK.pine, bx + (k - 1) * 2.2, 20 + i * 3 - k * 3, 2).scale.set(1.2, 0.4, 0.8);
      }
    }
  } else {
    // 墨松（层叠扁平树冠）
    addMesh(g, new THREE.CylinderGeometry(2.4, 4, 15, 5), mat(0x6c5e4e), 0, 7.5, 0).rotation.z = (rng() - 0.5) * 0.16;
    const light = rng() > 0.5 ? 0x7d9c88 : 0x6e8e7b;
    addMesh(g, new THREE.DodecahedronGeometry(11, 0), mat(light), 0, 19, 0).scale.set(2.0, 0.42, 1.35);
    addMesh(g, new THREE.DodecahedronGeometry(8.5, 0), INK.pine, -4, 15, 2).scale.set(1.5, 0.4, 1.05);
    addMesh(g, new THREE.DodecahedronGeometry(7.5, 0), INK.pineDark, 4.5, 24, -1.5).scale.set(1.35, 0.38, 0.95);
    addMesh(g, new THREE.DodecahedronGeometry(5.5, 0), mat(light), 0.5, 29, 0.6).scale.set(1.2, 0.36, 0.85);
  }
  parent.add(g);
}

function addRock(parent: THREE.Object3D, x: number, z: number, scale: number, rng: () => number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.rotation.y = rng() * Math.PI;
  g.add(shadowDisc(9, 0.14));
  addMesh(g, new THREE.DodecahedronGeometry(7.4, 0), mat(0x8d9791), 0, 4.2, 0).scale.set(1.2, 0.85, 1.0);
  if (rng() > 0.4) {
    addMesh(g, new THREE.DodecahedronGeometry(4.2, 0), mat(0x9da6a0), 6.5, 2.8, 3).scale.set(1.1, 0.8, 1);
  }
  // 苔色点缀
  addMesh(g, new THREE.DodecahedronGeometry(3.2, 0), INK.moss, -1.5, 8.2, 0.8).scale.set(1.2, 0.3, 1);
  parent.add(g);
}

function addCrystal(parent: THREE.Object3D, x: number, z: number, color: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(shadowDisc(8, 0.12));
  addMesh(g, new THREE.CylinderGeometry(4, 6, 3, 6), INK.stoneBlueDark, 0, 1.5, 0);
  const crystal = addMesh(
    g,
    new THREE.OctahedronGeometry(6, 0),
    mat(0xa9d6d2, { emissive: color, emissiveIntensity: 0.45, roughness: 0.3 }),
    0, 9, 0,
  );
  crystal.scale.set(0.72, 1.5, 0.72);
  crystal.rotation.z = 0.14;
  addGlowSprite(g, 0, 10, 0, 22, 0xa9e0dc, 0.35);
  parent.add(g);
}

function distanceToPaths(x: number, z: number, paths: Vec2[][]): number {
  let min = Infinity;
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = logicalToWorld(path[i - 1].x, path[i - 1].y);
      const b = logicalToWorld(path[i].x, path[i].y);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
      const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
      if (d < min) min = d;
    }
  }
  return min;
}

export function createHealthBar(width = 22): THREE.Group {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 4.8),
    new THREE.MeshBasicMaterial({ color: 0x101820, side: THREE.DoubleSide, depthTest: false }),
  );
  bg.renderOrder = 10;
  group.add(bg);
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 1.4, 3.4),
    new THREE.MeshBasicMaterial({ color: 0x7fd19a, side: THREE.DoubleSide, depthTest: false }),
  );
  fill.position.z = 0.1;
  fill.renderOrder = 11;
  group.add(fill);
  group.userData.fill = fill;
  group.userData.width = width - 1.2;
  return group;
}

export function updateHealthBar(bar: THREE.Group, ratio: number, color?: number): void {
  const fill = bar.userData.fill as THREE.Mesh;
  const width = bar.userData.width as number;
  const r = Math.max(0, Math.min(1, ratio));
  fill.scale.x = Math.max(0.001, r);
  fill.position.x = -(width * (1 - r)) / 2;
  if (color !== undefined) (fill.material as THREE.MeshBasicMaterial).color.setHex(color);
}

/** 水墨淡彩天空贴图（淡青灰天际晕染到宣纸暖白） */
export function createSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#a7bbbd');
  grad.addColorStop(0.3, '#c8d2cf');
  grad.addColorStop(0.58, '#e2e1d6');
  grad.addColorStop(0.82, '#eeeadc');
  grad.addColorStop(1, '#f2ecde');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 低多边形四坡飞檐屋顶（檐角起翘，可带金色脊饰） */
function addHipRoof(
  parent: THREE.Object3D,
  x: number,
  yBase: number,
  z: number,
  halfW: number,
  halfD: number,
  height: number,
  material: THREE.Material,
  tipMaterial: THREE.Material | null = null,
): THREE.Mesh {
  const roof = addMesh(parent, new THREE.ConeGeometry(0.72, 1, 4), material, x, yBase + height / 2, z);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(halfW / 0.509, height, halfD / 0.509);
  roof.castShadow = false;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tip = addMesh(
        parent,
        new THREE.ConeGeometry(1.7, 6, 4),
        tipMaterial ?? material,
        x + sx * halfW * 0.99,
        yBase + height * 0.1,
        z + sz * halfD * 0.99,
      );
      tip.rotation.z = -sx * 0.9;
      tip.rotation.x = sz * 0.9;
      tip.castShadow = false;
    }
  }
  return roof;
}

/** 水墨松树（层叠墨绿树冠） */
function addPine(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  s: number,
  tone: 'pine' | 'light' | 'bamboo' = 'pine',
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  const trunkMat = tone === 'bamboo' ? INK.bamboo : mat(0x6c5e4e);
  const trunk = addMesh(g, new THREE.CylinderGeometry(tone === 'bamboo' ? 0.8 : 1.3, 2, tone === 'bamboo' ? 14 : 8, 5), trunkMat, 0, tone === 'bamboo' ? 7 : 4, 0);
  trunk.rotation.z = tone === 'bamboo' ? 0.04 : 0.12;
  trunk.castShadow = false;
  if (tone === 'bamboo') {
    for (let i = 0; i < 5; i++) {
      const leaf = addMesh(
        g,
        new THREE.DodecahedronGeometry(3.2, 0),
        i % 2 === 0 ? INK.bamboo : INK.pine,
        (i - 2) * 2.6,
        10 + (i % 3) * 4,
        (i % 2 === 0 ? 1 : -1) * 1.6,
      );
      leaf.scale.set(1.1, 0.42, 0.8);
      leaf.castShadow = false;
    }
  } else {
    const light = tone === 'light' ? 0x7a9a86 : 0x6a8774;
    addMesh(g, new THREE.DodecahedronGeometry(8.2, 0), mat(light), 0, 11, 0).scale.set(1.9, 0.42, 1.3);
    addMesh(g, new THREE.DodecahedronGeometry(6.2, 0), INK.pine, -3.2, 8.6, 1.2).scale.set(1.4, 0.4, 1.05);
    addMesh(g, new THREE.DodecahedronGeometry(5.4, 0), INK.pineDark, 3.6, 14.2, -0.8).scale.set(1.3, 0.38, 0.95);
    addMesh(g, new THREE.DodecahedronGeometry(4, 0), mat(light), 0.6, 17.4, 0.4).scale.set(1.2, 0.36, 0.9);
  }
  parent.add(g);
}

/** 仙山楼阁宝塔（朱砂柱、墨青飞檐、淡金顶） */
function addPagoda(parent: THREE.Object3D, x: number, y: number, z: number, s: number): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  const body = INK.cinnabar;
  const bodyDark = INK.cinnabarDark;
  const roofBlue = INK.roofSlate;
  const roofBlue2 = INK.roofJade;
  const gold = INK.gold;
  const platform = addMesh(g, new THREE.CylinderGeometry(17, 19, 5, 8), INK.paperDark, 0, 2.5, 0);
  platform.castShadow = false;

  let y0 = 5;
  for (let i = 0; i < 3; i++) {
    const r = 15 - i * 3.1;
    const bh = 9.5 - i * 1.2;
    const hall = addMesh(g, new THREE.BoxGeometry(r * 1.55, bh, r * 1.55), i === 0 ? body : bodyDark, 0, y0 + bh / 2, 0);
    hall.castShadow = false;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = addMesh(
          g,
          new THREE.BoxGeometry(1.7, bh, 1.7),
          bodyDark,
          sx * r * 0.74,
          y0 + bh / 2,
          sz * r * 0.74,
        );
        col.castShadow = false;
      }
    }
    // 平座栏杆
    const rail = addMesh(g, new THREE.BoxGeometry(r * 1.95, 1.3, r * 1.95), mat(0x5a4a3c), 0, y0 + bh, 0);
    rail.castShadow = false;
    addHipRoof(g, 0, y0 + bh, 0, r * 1.5, r * 1.5, 6.6, i % 2 === 0 ? roofBlue : roofBlue2, gold);
    y0 += bh + 5.8;
  }
  // 塔刹金顶
  const spire = addMesh(g, new THREE.CylinderGeometry(1, 1.4, 7, 6), gold, 0, y0 + 3.2, 0);
  spire.castShadow = false;
  const orb = addMesh(g, new THREE.SphereGeometry(2.3, 7, 6), gold, 0, y0 + 7, 0);
  orb.castShadow = false;
  parent.add(g);
}

interface FallStream {
  mesh: THREE.Mesh;
  minY: number;
  maxY: number;
  speed: number;
}
interface CraneRig {
  group: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  cx: number;
  baseY: number;
  baseZ: number;
  radius: number;
  speed: number;
  phase: number;
}

/** 云海浮空仙山（青苔顶、淡墨倒锥岩体、松树、楼阁与垂瀑） */
function addFloatingPeak(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  s: number,
  withPagoda: boolean,
  rng: () => number,
  streams: FallStream[],
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);

  // 倒锥形悬空岩体（淡墨分层）
  const under = addMesh(g, new THREE.ConeGeometry(27, 44, 7), INK.cliffDark, 0, -23, 0);
  under.rotation.x = Math.PI;
  under.rotation.y = rng() * Math.PI;
  under.castShadow = false;
  const under2 = addMesh(g, new THREE.ConeGeometry(13, 30, 6), INK.cliff, 7, -40, 4);
  under2.rotation.x = Math.PI;
  under2.castShadow = false;
  // 崖壁
  const wall = addMesh(g, new THREE.CylinderGeometry(24, 18, 13, 7), INK.cliff, 0, -6, 0);
  wall.rotation.y = rng() * Math.PI;
  wall.castShadow = false;
  // 青苔草顶
  const top = addMesh(g, new THREE.CylinderGeometry(23, 26, 3.4, 7), mat(0x8fac95), 0, 3.5, 0);
  top.castShadow = false;
  const rim = addMesh(g, new THREE.DodecahedronGeometry(9, 0), mat(0x7c9c86), 15, 2.4, 5);
  rim.scale.set(1.3, 0.5, 1.2);
  rim.castShadow = false;

  // 石阶小径
  const steps = addMesh(g, new THREE.BoxGeometry(2.6, 1.4, 12), INK.paper, -12, 5.4, 13);
  steps.rotation.y = 0.5;
  steps.castShadow = false;

  if (withPagoda) {
    addPagoda(g, 0, 5, -2, 0.86);
  } else {
    const pav = addMesh(g, new THREE.CylinderGeometry(9, 10, 6, 4), INK.cinnabar, -2, 8, -2);
    pav.castShadow = false;
    addHipRoof(g, -2, 11, -2, 11, 11, 6, INK.roofSlate, INK.gold);
  }
  // 岛顶松树
  const treeCount = 3 + Math.floor(rng() * 2);
  for (let i = 0; i < treeCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = 10 + rng() * 9;
    addPine(g, Math.cos(a) * r, 5.2, Math.sin(a) * r * 0.8, 0.6 + rng() * 0.45, rng() > 0.5 ? 'light' : 'pine');
  }

  // 崖边垂瀑落入云海
  const fallX = 11 + (rng() - 0.5) * 6;
  const fallZ = 12 + rng() * 5;
  const ribbon = addMesh(
    g,
    new THREE.PlaneGeometry(13, 68),
    new THREE.MeshBasicMaterial({
      map: getWaterfallTexture(),
      color: 0xf2f6f2,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
    fallX, -26, fallZ,
  );
  ribbon.castShadow = false;
  for (let i = 0; i < 4; i++) {
    const h = 12;
    const streak = addMesh(
      g,
      new THREE.PlaneGeometry(1.2, h),
      new THREE.MeshBasicMaterial({ color: 0xfbfcf8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
      fallX + (rng() - 0.5) * 1.6, 0, fallZ + 0.5,
    );
    streak.castShadow = false;
    const minY = -50;
    const maxY = -2;
    // 以本地坐标随机起步，向下流动
    streak.position.y = minY + rng() * (maxY - minY);
    streams.push({ mesh: streak, minY, maxY, speed: 28 + rng() * 18 });
  }
  parent.add(g);
}

/** 水墨远山长卷贴图（多层渐隐山形 + 山脊墨线 + 留白雾带 + 隐约塔影与远鸟） */
function createInkRangeTexture(seed: number, tier: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = seeded(seed);
  const tone = tier === 0 ? [122, 142, 148] : tier === 1 ? [92, 110, 116] : [64, 82, 88];
  const ranges = tier === 0 ? 2 : 3;
  for (let r = 0; r < ranges; r++) {
    const depth = 1 - r / ranges;
    const alpha = (tier === 0 ? 0.52 : tier === 1 ? 0.7 : 0.84) * (0.62 + depth * 0.38);
    const peakH = (tier === 0 ? 110 : tier === 1 ? 132 : 148) * (0.62 + depth * 0.38);
    const pts: [number, number][] = [];
    const step = 16;
    let y = H * 0.6;
    for (let px = -step; px <= W + step; px += step) {
      const spike = Math.pow(rng(), 2.1) * peakH;
      const rolling = Math.sin(px * 0.011 + r * 1.7 + seed) * 7 + Math.sin(px * 0.026 + r * 0.6) * 3;
      y = y * 0.5 + (H * 0.66 - spike + rolling) * 0.5;
      pts.push([px, y]);
    }
    const grad = ctx.createLinearGradient(0, H * 0.12, 0, H);
    grad.addColorStop(0, `rgba(${tone[0]},${tone[1]},${tone[2]},${alpha})`);
    grad.addColorStop(0.62, `rgba(${tone[0]},${tone[1]},${tone[2]},${alpha * 0.52})`);
    grad.addColorStop(1, `rgba(${tone[0]},${tone[1]},${tone[2]},0.02)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-step, H);
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.lineTo(W + step, H);
    ctx.closePath();
    ctx.fill();
    // 山脊墨线
    ctx.strokeStyle = `rgba(${tone[0] - 26},${tone[1] - 26},${tone[2] - 26},${alpha * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    // 山腰留白雾带（横向晕染）
    for (let k = 0; k < 3; k++) {
      const mx = 90 + rng() * (W - 180);
      const my = H * (0.52 + rng() * 0.26);
      const mr = 90 + rng() * 130;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
      mg.addColorStop(0, 'rgba(243,240,231,0.34)');
      mg.addColorStop(1, 'rgba(243,240,231,0)');
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, 0.32);
      ctx.translate(-mx, -my);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // 峰顶小塔剪影
  if (tier >= 1) {
    for (let i = 0; i < 2; i++) {
      const px = 150 + rng() * (W - 300);
      const py = H * (0.3 + rng() * 0.12);
      ctx.fillStyle = `rgba(${tone[0] - 34},${tone[1] - 34},${tone[2] - 34},0.5)`;
      for (let t = 0; t < 3; t++) {
        const w = 12 - t * 3;
        ctx.fillRect(px - w / 2, py - t * 8 - 5, w, 5);
        ctx.beginPath();
        ctx.moveTo(px - w / 2 - 3, py - t * 8 - 5);
        ctx.lineTo(px, py - t * 8 - 10);
        ctx.lineTo(px + w / 2 + 3, py - t * 8 - 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(px - 0.7, py - 27, 1.4, 7);
    }
  }
  // 远鸟笔触
  if (tier === 0) {
    ctx.strokeStyle = 'rgba(70,88,94,0.48)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const bx = 80 + rng() * (W - 160);
      const by = H * (0.12 + rng() * 0.22);
      ctx.beginPath();
      ctx.moveTo(bx - 6, by);
      ctx.quadraticCurveTo(bx - 2, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 4, bx + 6, by);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 低模仙鹤（白身墨翅，可扇翅巡游） */
function addCrane(
  parent: THREE.Object3D,
  cx: number,
  baseY: number,
  baseZ: number,
  scale: number,
  phase: number,
  radius: number,
  speed: number,
): CraneRig {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const feather = mat(0xf1eee4);
  const inkFeather = mat(0x4c5a60);
  // 身躯与颈
  addMesh(g, new THREE.BoxGeometry(8.5, 2.2, 2.6), feather, 0, 0, 0).castShadow = false;
  const neck = addMesh(g, new THREE.CylinderGeometry(0.55, 0.8, 6.5, 5), feather, 4.8, 1.4, 0);
  neck.rotation.z = -1.0;
  neck.castShadow = false;
  addMesh(g, new THREE.SphereGeometry(1.1, 6, 5), feather, 7.2, 3.1, 0).castShadow = false;
  addMesh(g, new THREE.SphereGeometry(0.55, 5, 4), INK.cinnabar, 7.6, 3.6, 0).castShadow = false;
  const tail = addMesh(g, new THREE.ConeGeometry(1.1, 4.2, 4), inkFeather, -5.4, 0.4, 0);
  tail.rotation.z = Math.PI / 2;
  tail.castShadow = false;
  // 双翼（可绕 x 轴扇动）
  const wingL = new THREE.Group();
  wingL.position.set(0.2, 1.1, 1.2);
  const wingR = new THREE.Group();
  wingR.position.set(0.2, 1.1, -1.2);
  for (const [wing, dir] of [[wingL, 1], [wingR, -1]] as [THREE.Group, number][]) {
    const inner = addMesh(wing, new THREE.BoxGeometry(4.6, 0.5, 9.5), feather, 0, 0, dir * 5.2);
    inner.castShadow = false;
    const tip = addMesh(wing, new THREE.BoxGeometry(3.2, 0.45, 5), inkFeather, -0.4, 0, dir * 12.4);
    tip.castShadow = false;
  }
  g.add(wingL, wingR);
  g.position.set(cx, baseY, baseZ);
  parent.add(g);
  return { group: g, wingL, wingR, cx, baseY, baseZ, radius, speed, phase };
}

function createMountainBackdrop(rng: () => number): THREE.Group {
  const g = new THREE.Group();
  const streams: FallStream[] = [];
  const cranes: CraneRig[] = [];

  // 三层水墨远山长卷（半透明平面，越远越淡）
  const rangeSpecs = [
    { tier: 0, z: -420, w: 1780, h: 152, top: 72, seed: 311 },
    { tier: 1, z: -372, w: 1640, h: 140, top: 98, seed: 733 },
    { tier: 2, z: -338, w: 1520, h: 130, top: 110, seed: 1021 },
  ];
  for (const spec of rangeSpecs) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.w, spec.h),
      new THREE.MeshBasicMaterial({
        map: createInkRangeTexture(spec.seed, spec.tier),
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: spec.tier === 0 ? 0.9 : 1,
      }),
    );
    plane.position.set(0, spec.top - spec.h / 2, spec.z);
    plane.renderOrder = -3 + spec.tier;
    g.add(plane);
  }

  // 3D 中景：少量错落浮空仙山（左右呼应、中间留白）
  addFloatingPeak(g, -262, 52, -328, 1.14, true, rng, streams);
  addFloatingPeak(g, 262, 40, -332, 0.92, true, rng, streams);
  addFloatingPeak(g, -548, 62, -336, 0.62, false, rng, streams);
  addFloatingPeak(g, 48, 72, -338, 0.66, false, rng, streams);

  // 柔边云海（水墨云片，前后错落缓慢漂移）
  const clouds: THREE.Group[] = [];
  const cloudTex = getSoftCloudTexture();
  const cloudSpecs = [
    { x: -680, y: 22, z: -352, w: 520, h: 110, o: 0.42 },
    { x: -430, y: 12, z: -318, w: 420, h: 92, o: 0.52 },
    { x: -210, y: 30, z: -322, w: 380, h: 88, o: 0.46 },
    { x: -10, y: 8, z: -314, w: 440, h: 96, o: 0.55 },
    { x: 180, y: 30, z: -322, w: 420, h: 96, o: 0.5 },
    { x: 390, y: 10, z: -316, w: 430, h: 94, o: 0.55 },
    { x: 620, y: 26, z: -344, w: 520, h: 108, o: 0.44 },
    { x: -560, y: 44, z: -326, w: 320, h: 76, o: 0.38 },
    { x: 520, y: 48, z: -328, w: 300, h: 74, o: 0.36 },
  ];
  for (const spec of cloudSpecs) {
    const cloud = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.w, spec.h),
      new THREE.MeshBasicMaterial({
        map: cloudTex,
        color: PAPER_MIST,
        transparent: true,
        opacity: spec.o,
        depthWrite: false,
        fog: false,
      }),
    );
    mesh.renderOrder = 2;
    cloud.add(mesh);
    cloud.position.set(spec.x, spec.y, spec.z);
    g.add(cloud);
    clouds.push(cloud);
  }

  // 仙鹤结伴横掠远空
  cranes.push(addCrane(g, 0, 88, -320, 1.0, 0.4, 420, 0.16));
  cranes.push(addCrane(g, 0, 80, -326, 0.85, 0.95, 380, 0.15));
  cranes.push(addCrane(g, 0, 94, -332, 0.78, 2.0, 460, 0.13));
  cranes.push(addCrane(g, 0, 72, -316, 0.92, 3.4, 360, 0.17));

  // 岛后灵溪（淡青留白）
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(980, 30),
    new THREE.MeshBasicMaterial({ color: 0xb7d2d0, transparent: true, opacity: 0.6, side: THREE.DoubleSide, fog: false }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 1.9, -252);
  g.add(water);

  const waterStrips: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(30 + rng() * 42, 2.6),
      new THREE.MeshBasicMaterial({ color: 0xf3f6f0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, fog: false }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(-470 + i * 82, 2.2, -252 + (rng() - 0.5) * 8);
    g.add(strip);
    waterStrips.push(strip);
  }

  // 山间飞瀑（淡墨留白瀑布）
  const cascade = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 136),
    new THREE.MeshBasicMaterial({
      map: getWaterfallTexture(),
      color: 0xedf3ee,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  );
  cascade.position.set(-400, 52, -305);
  cascade.rotation.x = -0.75;
  g.add(cascade);
  const fallStreaks: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const streak = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 28),
      new THREE.MeshBasicMaterial({ color: 0xfbfcf8, transparent: true, opacity: 0.62, side: THREE.DoubleSide, fog: false }),
    );
    streak.rotation.x = -0.75;
    streak.position.set(-410 + i * 4.5, 20 + rng() * 70, -305 + (rng() - 0.5) * 6);
    g.add(streak);
    fallStreaks.push(streak);
  }

  g.userData = { clouds, waterStrips, fallStreaks, cranes, streams };
  return g;
}

let portalInteriorTexture: THREE.CanvasTexture | null = null;
let portalSwirlTexture: THREE.CanvasTexture | null = null;

/** 传送门内景：环内宣纸色云海天空 + 底部淡金霞光 */
function getPortalInteriorTexture(): THREE.CanvasTexture {
  if (portalInteriorTexture) return portalInteriorTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#8ba8ad');
  sky.addColorStop(0.42, '#bfd0cf');
  sky.addColorStop(0.68, '#e9e0cd');
  sky.addColorStop(1, '#f3d7a4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);

  const rng = seeded(99);
  for (let i = 0; i < 42; i++) {
    const cx = rng() * 256;
    const cy = 20 + rng() * 150;
    const r = 14 + rng() * 34;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grad.addColorStop(0, `rgba(250, 247, 238, ${0.34 + rng() * 0.26})`);
    grad.addColorStop(1, 'rgba(250, 247, 238, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(128, 250, 10, 128, 250, 150);
  glow.addColorStop(0, 'rgba(232, 204, 138, 0.66)');
  glow.addColorStop(0.55, 'rgba(232, 204, 138, 0.24)');
  glow.addColorStop(1, 'rgba(232, 204, 138, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const vignette = ctx.createRadialGradient(128, 128, 78, 128, 128, 132);
  vignette.addColorStop(0, 'rgba(44, 54, 58, 0)');
  vignette.addColorStop(1, 'rgba(44, 54, 58, 0.66)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  portalInteriorTexture = tex;
  return tex;
}

/** 环内缓慢流动的云气层 */
function getPortalSwirlTexture(): THREE.CanvasTexture {
  if (portalSwirlTexture) return portalSwirlTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rng = seeded(1234);
  for (let i = 0; i < 20; i++) {
    const a = rng() * Math.PI * 2;
    const r = 30 + rng() * 78;
    const cx = 128 + Math.cos(a) * r;
    const cy = 128 + Math.sin(a) * r * 0.85;
    const rad = 16 + rng() * 28;
    const cyan = i % 3 === 0;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    grad.addColorStop(0, cyan ? `rgba(190, 224, 222, ${0.26 + rng() * 0.2})` : `rgba(253, 250, 240, ${0.3 + rng() * 0.22})`);
    grad.addColorStop(1, cyan ? 'rgba(190, 224, 222, 0)' : 'rgba(253, 250, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  portalSwirlTexture = tex;
  return tex;
}

/** 地图外出怪点：云海石环传送门（淡墨青石符文巨环 + 淡金内缘 + 环内宣纸云海 + 石阶云台） */
export function createPortal(_index: number): THREE.Group {
  const g = new THREE.Group();
  const stone = mat(0x8b9390, { metalness: 0.08, roughness: 0.86 });
  const stoneDark = mat(0x687173, { metalness: 0.08, roughness: 0.9 });

  // 石阶云台（青石台 + 宣纸白石阶）
  addMesh(g, new THREE.BoxGeometry(74, 6, 34), INK.stoneBlueDark, 0, 3, 2);
  addMesh(g, new THREE.BoxGeometry(52, 5, 16), INK.paperDark, 0, 2.5, 20);
  addMesh(g, new THREE.BoxGeometry(38, 4, 12), INK.paper, 0, 1.6, 30);
  for (const sx of [-30, 30]) {
    addMesh(g, new THREE.CylinderGeometry(2.4, 2.8, 16, 6), INK.stoneBlueDark, sx, 12, 2);
    addMesh(g, new THREE.SphereGeometry(3, 6, 5), INK.gold, sx, 21, 2);
  }
  // 柔边云团托底
  const cloudTex = getSoftCloudTexture();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 56),
      new THREE.MeshBasicMaterial({ map: cloudTex, color: PAPER_MIST, transparent: true, opacity: 0.72, depthWrite: false, fog: false }),
    );
    p.position.set(Math.cos(a) * 40, -8 + (i % 2) * 5, Math.sin(a) * 18 + 4);
    p.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.35;
    g.add(p);
  }

  // 巨型符文石环
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 48;
  ringGroup.rotation.x = -0.1;
  g.add(ringGroup);

  const outerRing = addMesh(ringGroup, new THREE.TorusGeometry(30, 6, 8, 30), stone, 0, 0, 0);
  outerRing.castShadow = false;
  const innerRing = addMesh(ringGroup, new THREE.TorusGeometry(23.8, 1.7, 6, 30), stoneDark, 0, 0, 1.8);
  innerRing.castShadow = false;

  // 环上符文石块 + 淡金发光符文刻痕
  const runeGlow = new THREE.MeshBasicMaterial({ color: 0xe9cc8a });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const block = addMesh(
      ringGroup,
      new THREE.BoxGeometry(5.8, 5.6, 4.4),
      i % 3 === 0 ? stoneDark : stone,
      Math.cos(a) * 35.2,
      Math.sin(a) * 35.2,
      1.9,
    );
    block.rotation.z = a + Math.PI / 2;
    block.castShadow = false;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.8), runeGlow);
    rune.position.set(Math.cos(a) * 35.4, Math.sin(a) * 35.4, 4.3);
    rune.rotation.z = a + Math.PI / 2;
    ringGroup.add(rune);
    // 相邻符文之间的横向刻线
    const midA = a + Math.PI / 12;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 0.8), runeGlow);
    notch.position.set(Math.cos(midA) * 34.2, Math.sin(midA) * 34.2, 4.4);
    notch.rotation.z = midA + Math.PI / 2;
    ringGroup.add(notch);
  }
  // 环内柔光晕
  addGlowSprite(ringGroup, 0, 0, 3, 74, CIPHER_GOLD, 0.32);

  // 环内云海内景
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(22.4, 36),
    new THREE.MeshBasicMaterial({ map: getPortalInteriorTexture(), fog: false }),
  );
  disc.position.z = 1.2;
  ringGroup.add(disc);
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(21.8, 32),
    new THREE.MeshBasicMaterial({ map: getPortalSwirlTexture(), transparent: true, opacity: 0.78, depthWrite: false, fog: false }),
  );
  swirl.position.z = 2;
  ringGroup.add(swirl);

  // 淡金内缘光带
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(22.9, 0.9, 6, 34),
    new THREE.MeshBasicMaterial({ color: 0xe9cc8a, transparent: true, opacity: 0.9 }),
  );
  rim.position.z = 2.2;
  ringGroup.add(rim);

  // 环底金色灵尘
  const sparks = new THREE.Group();
  sparks.position.z = 2.4;
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i / 9) * Math.PI;
    const r = 12 + (i % 3) * 5;
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3 + (i % 2) * 0.6, 0),
      new THREE.MeshBasicMaterial({ color: 0xf0d79a, transparent: true, opacity: 0.9 }),
    );
    spark.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.82 - 4, 0);
    sparks.add(spark);
  }
  ringGroup.add(sparks);

  g.userData = { swirl, rim, sparks, disc, ringGroup };
  return g;
}

/** 右侧云海宗门建筑群（水墨淡彩：多层大殿、墨青飞檐、朱砂柱、宣纸白石台基、山门牌楼、演武场与红旗） */
function createSectGate(): THREE.Group {
  const g = new THREE.Group();
  const cliff = INK.cliff;
  const cliffDark = INK.cliffDark;
  const stoneWhite = INK.paperLight;
  const stonePale = INK.paperDark;
  const plaza = mat(0xd9cfb8);
  const wallCream = INK.paper;
  const red = INK.cinnabar;
  const redDark = INK.cinnabarDark;
  const roofSlate = INK.roofSlate;
  const roofSlate2 = INK.roofJade;
  const gold = INK.gold;

  // 悬空峭壁基座
  const crag = addMesh(g, new THREE.ConeGeometry(72, 48, 8), cliffDark, 0, -16, 0);
  crag.rotation.x = Math.PI;
  crag.castShadow = false;
  const crag2 = addMesh(g, new THREE.CylinderGeometry(38, 20, 26, 6), cliff, -26, -24, 10);
  crag2.castShadow = false;
  addMesh(g, new THREE.CylinderGeometry(65, 61, 14, 8), cliff, 0, 6, 0).castShadow = false;
  // 白石台基
  addMesh(g, new THREE.CylinderGeometry(63, 65, 5, 8), stonePale, 0, 15.5, 0).castShadow = false;
  addMesh(g, new THREE.CylinderGeometry(45, 47, 2, 8), plaza, 0, 18.6, 2).castShadow = false;

  // 主大殿（白石高台 + 三层青瓦飞檐）
  addMesh(g, new THREE.BoxGeometry(60, 8, 36), stoneWhite, 0, 23, -13);
  addMesh(g, new THREE.BoxGeometry(52, 4, 28), stonePale, 0, 28.4, -13).castShadow = false;
  // 台阶
  for (let i = 0; i < 4; i++) {
    addMesh(g, new THREE.BoxGeometry(26, 2.6, 5), stoneWhite, 0, 26.6 - i * 2.6, 8 + i * 4.4).castShadow = false;
  }
  // 殿身
  addMesh(g, new THREE.BoxGeometry(44, 22, 20), red, 0, 41, -13);
  addMesh(g, new THREE.BoxGeometry(38, 8, 2.4), mat(0x2d3138), 0, 43, -2.6).castShadow = false;
  for (const cx of [-20, -7, 7, 20]) {
    addMesh(g, new THREE.BoxGeometry(2.6, 22, 2.6), redDark, cx, 41, -2.4);
  }
  // 一层大檐
  addHipRoof(g, 0, 51, -13, 28, 16, 10.5, roofSlate, gold);
  // 二层殿身与檐
  addMesh(g, new THREE.BoxGeometry(28, 9, 14), redDark, 0, 65, -13);
  addMesh(g, new THREE.BoxGeometry(32, 1.6, 16.4), mat(0x5f3b2e), 0, 60.5, -13).castShadow = false;
  addHipRoof(g, 0, 69, -13, 21, 12, 9, roofSlate2, gold);
  // 三层小殿身与檐
  addMesh(g, new THREE.BoxGeometry(15, 6, 9), red, 0, 80, -13);
  addHipRoof(g, 0, 81, -13, 14, 8, 8, roofSlate, gold);
  // 金顶鸱吻
  addMesh(g, new THREE.CylinderGeometry(1.1, 1.4, 8, 6), gold, 0, 91, -13).castShadow = false;
  addMesh(g, new THREE.SphereGeometry(2.4, 7, 6), gold, 0, 96, -13).castShadow = false;
  for (const sx of [-1, 1]) {
    const horn = addMesh(g, new THREE.ConeGeometry(1.8, 7, 4), gold, sx * 12, 88.5, -13);
    horn.rotation.z = -sx * 0.55;
    horn.castShadow = false;
  }

  // 两侧配殿
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(18, 12, 18), sx < 0 ? red : wallCream, sx * 44, 30, 0);
    addMesh(g, new THREE.BoxGeometry(20, 2, 20), stoneWhite, sx * 44, 23.4, 0).castShadow = false;
    addHipRoof(g, sx * 44, 36, 0, 12, 12, 7, sx < 0 ? roofSlate2 : roofSlate, gold);
    for (const cz of [-7, 7]) {
      addMesh(g, new THREE.BoxGeometry(1.8, 12, 1.8), redDark, sx * 44 + sx * 8, 30, cz);
    }
  }

  // 回廊院墙（前沿左右）
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(22, 8, 3), stonePale, sx * 29, 27, 26);
    addMesh(g, new THREE.BoxGeometry(24, 1.8, 5), roofSlate, sx * 29, 32, 26).castShadow = false;
    addMesh(g, new THREE.BoxGeometry(2, 9, 2), redDark, sx * 18.5, 28, 26);
  }

  // 山门牌楼（前方正中）
  addMesh(g, new THREE.BoxGeometry(26, 3, 4), stoneWhite, 0, 24.2, 34).castShadow = false;
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.CylinderGeometry(1.8, 2.1, 20, 6), red, sx * 11, 36, 34);
  }
  addMesh(g, new THREE.BoxGeometry(27, 2.6, 3), redDark, 0, 42, 34);
  addMesh(g, new THREE.BoxGeometry(24, 2.2, 3), redDark, 0, 36.5, 34);
  addMesh(g, new THREE.BoxGeometry(12, 4.4, 1.6), gold, 0, 45.2, 34).castShadow = false;
  addMesh(g, new THREE.BoxGeometry(9, 2.6, 2), redDark, 0, 45.2, 34.6).castShadow = false;
  addHipRoof(g, 0, 48, 34, 16, 6, 6.5, roofSlate, gold);

  // 演武场红旗
  const flagPositions: [number, number][] = [
    [-24, 16], [24, 16], [-33, 6], [33, 6],
  ];
  for (const [fx, fz] of flagPositions) {
    addMesh(g, new THREE.CylinderGeometry(0.7, 0.9, 15, 5), mat(0x5a3a28), fx, 28, fz).castShadow = false;
    const flag = addMesh(g, new THREE.BoxGeometry(5.4, 6.6, 0.5), mat(0xc2412f), fx + 3, 33, fz);
    flag.castShadow = false;
  }

  // 松树点缀
  addPine(g, -52, 19, 12, 1.35, 'pine');
  addPine(g, 53, 19, 8, 1.25, 'light');
  addPine(g, 22, 19, 30, 1.1, 'bamboo');
  addPine(g, -56, 19, -8, 1.1, 'light');
  addPine(g, 18, 19, 18, 0.95, 'pine');

  // 山门灯笼与殿前柔光
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(2.2, 7, 6), mat(0xf0c070, { emissive: 0xe8a04a, emissiveIntensity: 0.7 }), sx * 11, 37.5, 35.4).castShadow = false;
    addGlowSprite(g, sx * 11, 37.5, 35.6, 18, 0xf2b86a, 0.5);
  }
  for (const gx of [-13, 13]) {
    addGlowSprite(g, gx, 43, -1.6, 22, 0xffcf8a, 0.36);
  }

  // 托起宗门的柔边云海
  const cloudTex = getSoftCloudTexture();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 70),
      new THREE.MeshBasicMaterial({ map: cloudTex, color: PAPER_MIST, transparent: true, opacity: 0.66, depthWrite: false, fog: false }),
    );
    puff.position.set(Math.cos(a) * 58, -26 + (i % 2) * 8, Math.sin(a) * 34 + 6);
    puff.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.3;
    g.add(puff);
  }
  // 崖边垂瀑落入云海
  const sectFall = addMesh(
    g,
    new THREE.PlaneGeometry(13, 68),
    new THREE.MeshBasicMaterial({
      map: getWaterfallTexture(),
      color: 0xf2f6f2,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
    -44, -10, 24,
  );
  sectFall.castShadow = false;
  g.scale.setScalar(1.0);
  return g;
}

export function createTerrain(level: LevelDef): THREE.Group {
  const root = new THREE.Group();
  const rng = seeded(level.id * 7919 + 17);

  // 高山流水仙境背景
  const backdrop = createMountainBackdrop(rng);
  root.add(backdrop);
  root.userData.backdrop = backdrop;

  // 浮空岛地基（淡墨层岩 + 青苔台地）
  addMesh(root, new THREE.BoxGeometry(1010, 26, 590), PALETTE.earth, 0, -25, 0);
  addMesh(root, new THREE.BoxGeometry(1004, 8, 584), INK.cliffDark, 0, -12, 0);
  addMesh(root, new THREE.BoxGeometry(1000, 12, 580), PALETTE.grass[0], 0, -4, 0);
  addMesh(root, new THREE.BoxGeometry(996, 2, 576), PALETTE.grass[1], 0, 0.4, 0);

  // 浮岛四周柔边云海环带（遮住生硬几何边）
  const rimCloudTex = getSoftCloudTexture();
  const rimSpots: [number, number, number, number][] = [
    [-572, -8, -150, 0.72], [-586, -15, 40, 0.76], [-560, -7, 220, 0.72],
    [572, -8, -160, 0.72], [586, -15, 30, 0.74], [560, -7, 230, 0.7],
    [-280, -10, -332, 0.76], [60, -9, -340, 0.74], [360, -10, -332, 0.72],
    [-300, -11, 326, 0.7], [120, -12, 336, 0.72], [420, -10, 326, 0.68],
  ];
  for (const [cx, cy, cz, op] of rimSpots) {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 150),
      new THREE.MeshBasicMaterial({ map: rimCloudTex, color: PAPER_MIST, transparent: true, opacity: op, depthWrite: false, fog: false }),
    );
    p.rotation.x = -Math.PI / 2;
    p.position.set(cx, cy, cz);
    root.add(p);
  }

  // 草地色块与装饰
  const slotWorld = level.slots.map((s) => logicalToWorld(s.x, s.y));
  for (let i = 0; i < 72; i++) {
    const x = (rng() - 0.5) * 950;
    const z = (rng() - 0.5) * 530;
    if (distanceToPaths(x, z, level.paths) < 34) continue;
    if (slotWorld.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) continue;
    const r = 10 + rng() * 16;
    const patch = addMesh(
      root,
      new THREE.CylinderGeometry(r, r, 0.8, 6),
      PALETTE.grass[Math.floor(rng() * PALETTE.grass.length)],
      x, 1.1, z,
    );
    patch.castShadow = false;
  }

  for (let i = 0; i < 30; i++) {
    const x = (rng() - 0.5) * 930;
    const z = (rng() - 0.5) * 510;
    if (distanceToPaths(x, z, level.paths) < 48) continue;
    if (slotWorld.some((s) => Math.hypot(s.x - x, s.z - z) < 36)) continue;
    if (Math.hypot(x - 420, z - (level.paths[0][0].y - 270)) < 80) continue;
    if (rng() > 0.45) addTree(root, x, z, 1.0 + rng() * 0.6, rng);
    else addRock(root, x, z, 0.8 + rng() * 0.6, rng);
  }

  // 灵脉晶石点缀
  for (const slot of slotWorld) {
    const angle = rng() * Math.PI * 2;
    addCrystal(root, slot.x + Math.cos(angle) * 30, slot.z + Math.sin(angle) * 30, 0x7ac7c2);
  }

  // 石板道路
  for (const path of level.paths) {
    for (let i = 1; i < path.length; i++) {
      const a = logicalToWorld(path[i - 1].x, path[i - 1].y);
      const b = logicalToWorld(path[i].x, path[i].y);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(1, Math.ceil(len / 22));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        const slab = addMesh(
          root,
          new THREE.CylinderGeometry(19, 21, 2.4, 7),
          PALETTE.stone[Math.floor(rng() * PALETTE.stone.length)],
          x, 2, z,
        );
        slab.rotation.y = rng() * Math.PI;
        slab.castShadow = false;
        if (s % 5 === 2) addGlowSprite(root, x, 3.6, z, 18, CIPHER_CYAN, 0.26);
      }
    }
  }

  // 洞府（中式山门 + 护洞大阵）
  const cavePos = logicalToWorld(
    level.paths[0][level.paths[0].length - 1].x,
    level.paths[0][level.paths[0].length - 1].y,
  );
  // 山门置于地图（浮空岛）右外侧云端，远处悬空宗门建筑群
  const gate = createSectGate();
  gate.scale.setScalar(1.15);
  gate.position.set(562, 4, -344);
  root.add(gate);

  const cave = createCaveMansion();
  cave.position.set(cavePos.x, 0, cavePos.z);
  root.add(cave);

  // 云海石环传送门置于地图左外侧，环口转向并正对出兵路径（每条路径一座）
  const portals: THREE.Group[] = [];
  level.paths.forEach((path, i) => {
    const portal = createPortal(i);
    const start = logicalToWorld(path[0].x, path[0].y);
    const next = logicalToWorld(path[1].x, path[1].y);
    const dx = next.x - start.x;
    const dz = next.z - start.z;
    const len = Math.hypot(dx, dz) || 1;
    // 默认镜头下地图左下的画面外区域不可见，超出可见范围的起点收拢到左侧后方云端
    let pz = start.z;
    if (pz > -125) pz = -256;
    else if (pz < -250) pz = -250;
    portal.position.set(start.x - (dx / len) * 40, 0, pz);
    portal.rotation.y = Math.atan2(dx, dz);
    portal.scale.setScalar(1.12);
    root.add(portal);
    portals.push(portal);
  });
  root.userData.portals = portals;

  return root;
}

let runeRingTexture: THREE.CanvasTexture | null = null;
/** 八卦五行法阵刻纹贴图（洞府护洞阵与阵位石台共用） */
function getRuneRingTexture(): THREE.CanvasTexture {
  if (runeRingTexture) return runeRingTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(128, 128);
  const rng = seeded(4242);
  ctx.strokeStyle = 'rgba(236, 214, 160, 0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.stroke();
  // 八卦卦象
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    for (let k = 0; k < 3; k++) {
      const y = -106 + k * 8;
      if (rng() > 0.5) {
        ctx.fillRect(-10, y, 20, 3);
      } else {
        ctx.fillRect(-10, y, 8, 3);
        ctx.fillRect(2, y, 8, 3);
      }
    }
    ctx.restore();
    // 内外圈之间符纹短线
    const a2 = ((i + 0.5) / 8) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a2);
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.translate((k - 1) * 5, -97);
      ctx.rotate((rng() - 0.5) * 1.6);
      ctx.fillRect(-1.4, -5, 2.8, 10);
      ctx.restore();
    }
    ctx.restore();
  }
  // 五行相生连线
  ctx.strokeStyle = 'rgba(176, 214, 214, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const b = ((i + 2) / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.moveTo(Math.cos(a) * 74, Math.sin(a) * 74);
    ctx.lineTo(Math.cos(b) * 74, Math.sin(b) * 74);
  }
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 74, Math.sin(a) * 74, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(236, 214, 160, 0.9)';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  runeRingTexture = tex;
  return tex;
}

function createCaveMansion(): THREE.Group {
  const g = new THREE.Group();
  g.add(shadowDisc(52, 0.2));

  // 青石台基与宣纸白石阶
  addMesh(g, new THREE.CylinderGeometry(44, 50, 6, 8), INK.stoneBlueDark, 0, 4, 0);
  addMesh(g, new THREE.CylinderGeometry(40, 42, 2.4, 8), INK.paperDark, 0, 8, 0).castShadow = false;
  for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.BoxGeometry(26, 2.2, 5), INK.paper, 0, 7 - i * 2, 36 + i * 4.4).castShadow = false;
  }

  // 殿身（宣纸墙 + 朱砂柱 + 墨青重檐 + 淡金脊饰）
  addMesh(g, new THREE.BoxGeometry(48, 26, 34), INK.paper, 0, 21, -2);
  for (const cx of [-22, -8, 8, 22]) {
    addMesh(g, new THREE.BoxGeometry(3, 26, 3), INK.cinnabar, cx, 21, 15.6);
  }
  addMesh(g, new THREE.BoxGeometry(49, 3.2, 36), INK.cinnabarDark, 0, 34.6, -2).castShadow = false;
  // 门洞与金匾
  addMesh(g, new THREE.BoxGeometry(18, 18, 2.6), INK.inkDark, 0, 16, 16.4);
  addMesh(g, new THREE.BoxGeometry(23, 4.6, 2), INK.gold, 0, 28.8, 16.8).castShadow = false;
  addMesh(g, new THREE.BoxGeometry(18, 2.6, 2.2), INK.cinnabarDark, 0, 28.8, 17.2).castShadow = false;
  // 一层重檐
  addHipRoof(g, 0, 36.2, -2, 32, 23, 12, INK.roofSlate, INK.gold);
  // 二层楼阁
  addMesh(g, new THREE.BoxGeometry(34, 11, 24), INK.paper, 0, 53, -2);
  for (const cx of [-15, 15]) {
    addMesh(g, new THREE.BoxGeometry(2.4, 11, 2.4), INK.cinnabar, cx, 53, 10.2);
  }
  addMesh(g, new THREE.BoxGeometry(35.4, 2.4, 25.4), INK.cinnabarDark, 0, 57.4, -2).castShadow = false;
  addHipRoof(g, 0, 58.6, -2, 22, 16, 11, INK.roofJade, INK.gold);
  // 宝顶
  addMesh(g, new THREE.CylinderGeometry(1.2, 1.6, 9, 6), INK.gold, 0, 75, -2).castShadow = false;
  addMesh(g, new THREE.OctahedronGeometry(4.6, 0), INK.gold, 0, 81.5, -2).castShadow = false;

  // 灯笼与柔光
  for (const sx of [-25, 25]) {
    addMesh(g, new THREE.CylinderGeometry(1.2, 1.2, 22, 5), INK.cinnabar, sx, 20, 20);
    addMesh(g, new THREE.SphereGeometry(4.2, 8, 6), mat(0xf0c070, { emissive: 0xe8a04a, emissiveIntensity: 0.75 }), sx, 31, 21);
    addGlowSprite(g, sx, 31, 22, 32, 0xf2b86a, 0.5);
  }

  // 护洞阵光罩（淡金通透）
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(58, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xe2c47c,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  shield.position.y = 3;
  g.add(shield);
  g.userData.shield = shield;

  // 旋转八卦五行护洞法阵
  const runeRing = new THREE.Mesh(
    new THREE.PlaneGeometry(116, 116),
    new THREE.MeshBasicMaterial({
      map: getRuneRingTexture(),
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 5.6;
  g.add(runeRing);
  g.userData.runeRing = runeRing;
  addGlowSprite(g, 0, 32, 0, 112, CIPHER_GOLD, 0.14);

  const hpBar = createHealthBar(64);
  hpBar.scale.setScalar(1.2);
  hpBar.position.set(0, 90, 0);
  g.add(hpBar);
  g.userData.hpBar = hpBar;
  g.scale.setScalar(1.2);
  return g;
}

export function createSlotMesh(slot: Vec2): THREE.Group {
  const g = new THREE.Group();
  const p = logicalToWorld(slot.x, slot.y);
  g.position.set(p.x, 0, p.z);
  g.add(shadowDisc(22, 0.16));
  // 八角青石法阵台
  addMesh(g, new THREE.CylinderGeometry(21, 24, 3.4, 8), INK.stoneBlueDark, 0, 2.2, 0);
  addMesh(g, new THREE.CylinderGeometry(17.5, 19, 1.4, 8), INK.paperDark, 0, 4.4, 0).castShadow = false;
  // 法阵刻纹
  const runes = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshBasicMaterial({ map: getRuneRingTexture(), transparent: true, opacity: 0.36, depthWrite: false, fog: false, color: 0x86bba0 }),
  );
  runes.rotation.x = -Math.PI / 2;
  runes.position.y = 5.2;
  g.add(runes);
  const ring = addMesh(
    g,
    new THREE.TorusGeometry(15.2, 1.1, 6, 18),
    mat(0x7fd19a, { emissive: 0x4ea87c, emissiveIntensity: 0.5 }),
    0, 5.6, 0,
  );
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = false;
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(13.5, 16),
    new THREE.MeshBasicMaterial({ color: 0x7fd19a, transparent: true, opacity: 0.14, depthWrite: false }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 5.4;
  g.add(disc);
  const glow = addGlowSprite(g, 0, 6.4, 0, 40, 0xbfe6d6, 0.14);
  g.userData = { ring, disc, runes, glow, baseY: 0 };
  return g;
}

export function setSlotHighlight(
  group: THREE.Group,
  state: 'idle' | 'hover' | 'valid' | 'invalid' | 'occupied' | 'selected',
  time: number,
): void {
  const { ring, disc, runes, glow } = group.userData as {
    ring: THREE.Mesh; disc: THREE.Mesh; runes: THREE.Mesh; glow: THREE.Sprite;
  };
  const color = state === 'selected' ? 0xffd76b : state === 'invalid' ? 0xe06b6b : state === 'valid' ? 0xf0d27a : state === 'hover' ? 0x7fd19a : 0x86bba0;
  const material = ring.material as THREE.MeshStandardMaterial;
  material.color.setHex(color);
  material.emissive.setHex(color);
  material.emissiveIntensity = state === 'idle' || state === 'occupied' ? 0.25 : state === 'selected' ? 0.75 + 0.2 * Math.sin(time * 5) : 0.8;
  const discMat = disc.material as THREE.MeshBasicMaterial;
  discMat.color.setHex(color);
  discMat.opacity = state === 'occupied' ? 0.05 : state === 'idle' ? 0.08 : state === 'selected' ? 0.4 : 0.28;
  const runesMat = runes.material as THREE.MeshBasicMaterial;
  runesMat.color.setHex(color);
  runesMat.opacity = state === 'occupied' ? 0.24 : state === 'idle' ? 0.32 : 0.62;
  const glowMat = glow.material as THREE.SpriteMaterial;
  glowMat.color.setHex(color);
  glowMat.opacity = state === 'occupied' || state === 'idle' ? 0.1 : 0.34;
  const s = state === 'selected' ? 1.12 + 0.06 * Math.sin(time * 5) : 1;
  ring.scale.set(s, s, s);
  runes.rotation.z = state === 'idle' || state === 'occupied' ? 0 : time * 0.25;
}

// ==================== Q 版角色与灵兽模型 ====================
const Q_SKIN = mat(0xf6dcc1, { roughness: 0.72 });
const Q_BLUSH = mat(0xf0a69d, { roughness: 0.82 });
const Q_MOUTH = mat(0x9c5f56, { roughness: 0.7 });
const Q_WHITE = mat(0xf6f2e8, { roughness: 0.7 });
const Q_BLACK = mat(0x33313b, { roughness: 0.6 });
const Q_EYE_LIGHT = mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.3 });

function mixColor(color: string | number, target: number, ratio: number): number {
  return new THREE.Color(color).lerp(new THREE.Color(target), ratio).getHex();
}

/** Q 版大头人脸：大眼、腮红、小嘴（头部组局部坐标，+z 为正面） */
function addQFace(
  parent: THREE.Object3D,
  r: number,
  opts: { eyes?: THREE.Material; brow?: boolean; browMat?: THREE.Material } = {},
): THREE.Group {
  const head = new THREE.Group();
  parent.add(head);
  addMesh(head, new THREE.SphereGeometry(r, 10, 8), Q_SKIN).scale.set(1.04, 0.95, 0.98);
  const eyeMat = opts.eyes ?? Q_BLACK;
  for (const sx of [-1, 1]) {
    const eye = addMesh(head, new THREE.SphereGeometry(r * 0.2, 7, 6), eyeMat, sx * r * 0.37, -r * 0.04, r * 0.85);
    eye.scale.set(0.95, 1.28, 0.5);
    addMesh(head, new THREE.SphereGeometry(r * 0.075, 5, 4), Q_EYE_LIGHT, sx * r * 0.37 + r * 0.055, r * 0.05, r * 1.0);
    const blush = addMesh(head, new THREE.SphereGeometry(r * 0.15, 6, 5), Q_BLUSH, sx * r * 0.6, -r * 0.32, r * 0.75);
    blush.scale.set(1.15, 0.6, 0.35);
    if (opts.brow) {
      const brow = addMesh(head, new THREE.BoxGeometry(r * 0.34, r * 0.1, r * 0.14), opts.browMat ?? Q_BLACK, sx * r * 0.38, r * 0.25, r * 0.9);
      brow.rotation.z = sx * -0.34;
    }
  }
  const mouth = addMesh(head, new THREE.SphereGeometry(r * 0.07, 5, 4), Q_MOUTH, 0, -r * 0.4, r * 0.9);
  mouth.scale.set(1.4, 0.5, 0.4);
  return head;
}

/** 头发：后脑发帽、披发与可选刘海 */
function addQHairCap(head: THREE.Group, r: number, color: THREE.Material, bangs = true): void {
  const cap = addMesh(head, new THREE.SphereGeometry(r * 1.08, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), color, 0, r * 0.05, -r * 0.1);
  cap.scale.set(1.03, 0.98, 1.02);
  addMesh(head, new THREE.SphereGeometry(r * 0.92, 8, 7), color, 0, -r * 0.22, -r * 0.42).scale.set(0.98, 1.02, 0.62);
  if (bangs) {
    addMesh(head, new THREE.SphereGeometry(r * 0.44, 6, 5), color, -r * 0.42, r * 0.4, r * 0.7).scale.set(1.0, 0.6, 0.5);
    addMesh(head, new THREE.SphereGeometry(r * 0.42, 6, 5), color, r * 0.42, r * 0.4, r * 0.7).scale.set(1.0, 0.58, 0.5);
    addMesh(head, new THREE.SphereGeometry(r * 0.3, 6, 5), color, 0, r * 0.44, r * 0.82).scale.set(1.1, 0.55, 0.45);
  }
}

/** Q 版修士小身子：短腿、小袍、腰带、短袖 */
function addQBody(g: THREE.Group, robe: THREE.Material, sleeve: THREE.Material, trim: THREE.Material, stout = false): void {
  const w = stout ? 1.14 : 1;
  for (const sx of [-1, 1]) {
    addMesh(g, new THREE.SphereGeometry(2.5, 6, 5), Q_BLACK, sx * 3.3 * w, 2.3, 1.6).scale.set(0.95, 0.74, 1.35);
  }
  addMesh(g, new THREE.CylinderGeometry(5.5 * w, 9.0 * w, 11, 8), robe, 0, 8.2, 0);
  addMesh(g, new THREE.CylinderGeometry(5.9 * w, 6.1 * w, 2.2, 8), trim, 0, 12.6, 0);
  addMesh(g, new THREE.BoxGeometry(3.4, 6.2, 0.9), Q_WHITE, 0, 9.4, 6.5 * w).rotation.x = -0.12;
  for (const sx of [-1, 1]) {
    const arm = addMesh(g, new THREE.CylinderGeometry(2.1, 2.9, 6.4, 6), sleeve, sx * 7.6 * w, 9.8, 1.2);
    arm.rotation.z = sx * 0.42;
    addMesh(g, new THREE.SphereGeometry(2.0, 6, 5), Q_SKIN, sx * 9.4 * w, 7.6, 2.2);
  }
}

/** 灵兽大眼（发光高光风格） */
function addBeastEyes(head: THREE.Group, r: number, eyeMat: THREE.Material, spread = 0.42, y = 0.4, zOff = 0): void {
  for (const sx of [-1, 1]) {
    const eye = addMesh(head, new THREE.SphereGeometry(r * 0.23, 7, 6), eyeMat, sx * r * spread, y, r * 0.84 + zOff);
    eye.scale.set(0.95, 1.28, 0.5);
    addMesh(head, new THREE.SphereGeometry(r * 0.085, 5, 4), Q_EYE_LIGHT, sx * r * spread + r * 0.07, y + r * 0.11, r * 0.99 + zOff);
  }
}

export function createCultivatorModel(template: TowerTemplate, level: number): THREE.Group {
  const g = new THREE.Group();
  g.add(shadowDisc(15, 0.24));
  const accent = new THREE.Color(template.color).getHex();
  const robe = mat(mixColor(template.color, 0xf6f0e2, 0.5));
  const robeDeep = mat(mixColor(template.color, 0x38444c, 0.38));
  const trim = mat(accent, { roughness: 0.45, metalness: 0.2 });
  addQBody(g, robe, robeDeep, trim, template.id === 'panshi');

  const HR = 10.6;
  let head: THREE.Group;
  switch (template.id) {
    case 'mochen': {
      head = addQFace(g, HR, { eyes: mat(0x31405c, { roughness: 0.3 }), brow: true });
      addQHairCap(head, HR, Q_BLACK);
      // 高马尾与金冠
      addMesh(head, new THREE.SphereGeometry(HR * 0.34, 7, 6), Q_BLACK, 0, HR * 0.9, -HR * 0.2);
      addMesh(head, new THREE.ConeGeometry(HR * 0.3, HR * 1.4, 6), Q_BLACK, 0, HR * 1.34, -HR * 0.5).rotation.x = -0.45;
      addMesh(head, new THREE.CylinderGeometry(0.6, 0.6, HR * 0.86, 5), INK.gold, 0, HR * 0.84, -HR * 0.16).rotation.z = Math.PI / 2;
      addMesh(head, new THREE.BoxGeometry(2.4, 2.4, 2.4), trim, 0, HR * 0.92, -HR * 0.16);
      break;
    }
    case 'suning': {
      head = addQFace(g, HR, { eyes: mat(0x2f5a8c, { roughness: 0.3 }) });
      const hair = mat(0x3a4b6c);
      addQHairCap(head, HR, hair);
      // 垂落长发
      for (const sx of [-1, 1]) {
        addMesh(head, new THREE.SphereGeometry(2.6, 6, 5), hair, sx * HR * 0.92, -HR * 0.34, 2.8).scale.set(0.78, 2.5, 0.8);
      }
      addMesh(head, new THREE.SphereGeometry(HR * 0.84, 8, 7), hair, 0, -HR * 0.72, -HR * 0.42).scale.set(0.92, 1.35, 0.55);
      // 冰花发饰
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        addMesh(head, new THREE.SphereGeometry(1.5, 5, 4), Q_WHITE, HR * 0.62 + Math.cos(a) * 2.2, HR * 0.72 + Math.sin(a) * 2.2, 5.2);
      }
      addMesh(head, new THREE.OctahedronGeometry(1.5, 0), mat(0x9cd8ff, { emissive: 0x70b8e8, emissiveIntensity: 0.7 }), HR * 0.62, HR * 0.72, 6.4);
      break;
    }
    case 'liyan': {
      const fire = mat(0xc25a28, { emissive: 0x8a3210, emissiveIntensity: 0.35, roughness: 0.3 });
      head = addQFace(g, HR, { eyes: fire, brow: true });
      const hair = mat(0x8c3d2c);
      addQHairCap(head, HR, hair, false);
      // 火焰短发
      const spikes = [
        { x: 0, y: HR * 1.02, z: -1.0, rz: 0, rx: 0 },
        { x: -5.4, y: HR * 0.84, z: -1.4, rz: 0.38, rx: 0 },
        { x: 5.4, y: HR * 0.84, z: -1.4, rz: -0.38, rx: 0 },
        { x: 0, y: HR * 0.8, z: -6.4, rz: 0, rx: -0.55 },
      ];
      for (const sp of spikes) {
        const spike = addMesh(head, new THREE.ConeGeometry(3.0, 8.4, 5), hair, sp.x, sp.y, sp.z);
        spike.rotation.z = sp.rz;
        spike.rotation.x = sp.rx;
      }
      break;
    }
    case 'qingwu': {
      head = addQFace(g, HR, { eyes: mat(0x3f7a52, { roughness: 0.3 }) });
      const hair = mat(0x40584a);
      addQHairCap(head, HR, hair);
      // 双丸子头与花饰
      for (const sx of [-1, 1]) {
        addMesh(head, new THREE.SphereGeometry(3.6, 7, 6), hair, sx * HR * 0.72, HR * 0.88, -1.6);
        addMesh(head, new THREE.SphereGeometry(1.9, 6, 5), INK.blossomDeep, sx * HR * 0.72, HR * 0.88 + 1.4, 2.0);
        addMesh(head, new THREE.SphereGeometry(2.4, 6, 5), hair, sx * HR * 0.95, -HR * 0.38, 1.6).scale.set(0.7, 1.9, 0.75);
      }
      // 头顶嫩芽
      for (const sx of [-1, 1]) {
        const sprout = addMesh(head, new THREE.ConeGeometry(1.5, 5.0, 4), mat(0x86b76f), sx * 1.6, HR * 1.14, 0);
        sprout.rotation.z = sx * -0.5;
      }
      break;
    }
    case 'panshi': {
      head = addQFace(g, HR, { eyes: mat(0x4a3a2e, { roughness: 0.3 }), brow: true });
      const hair = mat(0x5d4636);
      addQHairCap(head, HR, hair, false);
      // 额带与额前灵玉
      const band = addMesh(head, new THREE.TorusGeometry(HR * 0.99, 0.85, 5, 18), trim, 0, HR * 0.4, 0);
      band.rotation.x = Math.PI / 2;
      addMesh(head, new THREE.BoxGeometry(2.8, 2.4, 1.2), mat(0x7fb0a8, { emissive: 0x4f8f88, emissiveIntensity: 0.35 }), 0, HR * 0.4, HR * 0.95);
      // 短须
      const beard = addMesh(head, new THREE.ConeGeometry(2.2, 4.2, 5), hair, 0, -HR * 0.82, HR * 0.66);
      beard.rotation.x = Math.PI;
      break;
    }
    default: {
      head = addQFace(g, HR);
      addQHairCap(head, HR, Q_BLACK);
      break;
    }
  }
  head.position.y = 22.8;

  // 选中光环与脚下灵光
  const halo = addMesh(g, new THREE.TorusGeometry(13.5, 0.95, 6, 18), mat(accent, { emissive: accent, emissiveIntensity: 0.6 }), 0, 4.0, 0);
  halo.rotation.x = Math.PI / 2;
  g.userData.halo = halo;
  addGlowSprite(g, 0, 3.2, 0, 40, accent, 0.16);

  g.userData.spin = new THREE.Group();
  g.add(g.userData.spin);
  const spin = g.userData.spin as THREE.Group;
  switch (template.id) {
    case 'mochen': {
      const sword = addMesh(spin, new THREE.BoxGeometry(1.5, 15, 3.0), mat(0xeef3f8, { metalness: 0.65, roughness: 0.25 }), 14.5, 21, 0);
      sword.rotation.z = -0.28;
      addMesh(spin, new THREE.BoxGeometry(5.4, 1.5, 2.0), INK.gold, 14.2, 14.8, 0).rotation.z = -0.28;
      addMesh(spin, new THREE.BoxGeometry(1.2, 3.2, 1.6), mat(0x6c4a3a), 13.8, 12.6, 0).rotation.z = -0.28;
      for (let i = 0; i < 2; i++) {
        const mini = addMesh(spin, new THREE.BoxGeometry(1.0, 8, 1.8), mat(0xeef3f8, { metalness: 0.6 }), 0, 25, 0);
        mini.rotation.z = i === 0 ? 0.4 : -0.4;
        mini.position.set(Math.cos(i * Math.PI + 0.5) * 14.5, 25, Math.sin(i * Math.PI + 0.5) * 14.5);
      }
      break;
    }
    case 'suning': {
      const array = addMesh(spin, new THREE.TorusGeometry(14, 0.65, 5, 16), mat(0x70b8e8, { emissive: 0x70b8e8, emissiveIntensity: 0.7 }), 0, 5.6, 0);
      array.rotation.x = Math.PI / 2.3;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addMesh(spin, new THREE.OctahedronGeometry(3.0, 0), mat(0x9cd8ff, { emissive: 0x70b8e8, emissiveIntensity: 0.6 }), Math.cos(a) * 15, 7 + (i % 2) * 2.2, Math.sin(a) * 15);
      }
      break;
    }
    case 'liyan': {
      for (const sx of [-1, 1]) {
        addMesh(spin, new THREE.DodecahedronGeometry(3.2, 0), mat(0xf07a5a, { emissive: 0xe05a2a, emissiveIntensity: 0.6 }), sx * 14.5, 13.5, 0);
        addMesh(spin, new THREE.ConeGeometry(2.2, 5.6, 5), mat(0xffc15a, { emissive: 0xff8a3c, emissiveIntensity: 0.8 }), sx * 14.5, 19.0, 0);
        addGlowSprite(spin, sx * 14.5, 18, 0, 22, 0xff9a4a, 0.5);
      }
      break;
    }
    case 'qingwu': {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addMesh(spin, new THREE.ConeGeometry(2.2, 8.6, 5), mat(0x78c879), Math.cos(a) * 14, 8, Math.sin(a) * 14).rotation.z = Math.cos(a) * 0.45;
        addMesh(spin, new THREE.SphereGeometry(2.2, 6, 5), mat(0x9de08c), Math.cos(a) * 14, 12.4, Math.sin(a) * 14);
      }
      break;
    }
    case 'panshi': {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addMesh(spin, new THREE.BoxGeometry(5, 8, 5), INK.stoneBlueDark, Math.cos(a) * 15.5, 9, Math.sin(a) * 15.5).rotation.y = a;
      }
      break;
    }
  }

  // 星级宝石
  const stars = new THREE.Group();
  stars.position.y = 42;
  g.add(stars);
  g.userData.stars = stars;
  g.userData.level = level;
  updateStars(stars, level);
  g.scale.setScalar(1.35);
  return g;
}

/** Q 版契约灵兽：赤焰狐 / 玄甲龟 / 青鸾 / 金羽鹰 */
export function createBeastModel(template: TowerTemplate, level: number): THREE.Group {
  const g = new THREE.Group();
  g.add(shadowDisc(16, 0.22));
  const accent = new THREE.Color(template.color).getHex();
  let starY = 37;

  switch (template.id) {
    case 'chiyan': {
      const fur = mat(mixColor(template.color, 0xffffff, 0.12));
      const furLight = mat(mixColor(template.color, 0xf8f2e6, 0.5));
      const furDark = mat(mixColor(template.color, 0x6a2f22, 0.45));
      // 四足
      for (const sx of [-1, 1]) {
        for (const sz of [-4.2, 3.4]) {
          addMesh(g, new THREE.CylinderGeometry(1.7, 2.2, 5.6, 6), furDark, sx * 4.2, 3.6, sz);
          addMesh(g, new THREE.SphereGeometry(2.1, 6, 5), furLight, sx * 4.2, 1.6, sz + 0.6).scale.set(1, 0.7, 1.2);
        }
      }
      // 身体与胸毛
      addMesh(g, new THREE.SphereGeometry(7.2, 9, 7), fur, 0, 10.5, -2.2).scale.set(1.04, 0.88, 1.25);
      addMesh(g, new THREE.SphereGeometry(4.8, 7, 6), furLight, 0, 11.6, 4.6).scale.set(0.95, 0.92, 0.62);
      // 蓬松大尾巴与狐火
      addMesh(g, new THREE.SphereGeometry(4.4, 7, 6), fur, 0, 11.5, -10.2);
      addMesh(g, new THREE.SphereGeometry(3.6, 7, 6), furLight, 1.0, 15.8, -12.2);
      const tip = addMesh(g, new THREE.ConeGeometry(2.6, 6.4, 6), mat(accent, { emissive: accent, emissiveIntensity: 0.65 }), 1.8, 20.6, -13.0);
      tip.rotation.x = -0.4;
      addGlowSprite(g, 1.8, 21, -13, 26, accent, 0.6);
      // 大头
      const head = new THREE.Group();
      head.position.set(0, 17.6, 7.6);
      g.add(head);
      addMesh(head, new THREE.SphereGeometry(9.0, 10, 8), fur).scale.set(1.06, 0.95, 1.0);
      // 尖耳
      for (const sx of [-1, 1]) {
        const ear = addMesh(head, new THREE.ConeGeometry(3.3, 8.6, 5), furDark, sx * 5.6, 9.2, -0.4);
        ear.rotation.z = sx * -0.3;
        addMesh(head, new THREE.ConeGeometry(1.7, 4.8, 4), Q_BLUSH, sx * 5.6, 9.0, 0.8).rotation.z = sx * -0.3;
      }
      // 面颊绒毛
      for (const sx of [-1, 1]) addMesh(head, new THREE.SphereGeometry(2.8, 6, 5), furLight, sx * 7.6, -2.2, 4.0).scale.set(0.8, 0.95, 0.85);
      // 口鼻
      addMesh(head, new THREE.SphereGeometry(4.6, 8, 6), furLight, 0, -3.4, 7.0).scale.set(1.0, 0.72, 0.8);
      addMesh(head, new THREE.SphereGeometry(1.5, 6, 5), Q_BLACK, 0, -2.2, 10.8);
      // 额间狐火纹与大眼
      addMesh(head, new THREE.OctahedronGeometry(1.5, 0), mat(accent, { emissive: accent, emissiveIntensity: 0.8 }), 0, 5.6, 8.0);
      addBeastEyes(head, 9.0, mat(0x3a2a2a, { roughness: 0.28 }), 0.42, 0.8);
      starY = 37;
      break;
    }
    case 'xuanjia': {
      const skin = mat(mixColor(template.color, 0x8a9a6a, 0.35));
      const skinDark = mat(mixColor(template.color, 0x4f5f44, 0.45));
      const shell = mat(0x6d7f66, { roughness: 0.7 });
      const shellDark = mat(0x50604c, { roughness: 0.75 });
      // 粗短四肢
      for (const sx of [-1, 1]) {
        for (const sz of [-4.6, 4.0]) {
          addMesh(g, new THREE.CylinderGeometry(2.4, 2.9, 4.8, 6), skinDark, sx * 5.4, 3.2, sz);
          addMesh(g, new THREE.SphereGeometry(2.6, 6, 5), skin, sx * 5.4, 2.0, sz + 0.7).scale.set(1.0, 0.7, 1.2);
        }
      }
      // 身躯与甲壳
      addMesh(g, new THREE.SphereGeometry(7.6, 9, 7), skin, 0, 7.6, 0).scale.set(1.05, 0.72, 1.2);
      addMesh(g, new THREE.SphereGeometry(9.6, 10, 7), shell, 0, 11.6, -2.4).scale.set(1.14, 0.68, 1.22);
      const rim = addMesh(g, new THREE.TorusGeometry(11.2, 1.3, 6, 18), shellDark, 0, 10.4, -2.4);
      rim.rotation.x = Math.PI / 2;
      // 甲片纹
      const plates: Array<[number, number, number, number]> = [
        [0, 17.0, -2.6, 3.2],
        [-5.6, 14.6, -1.4, 2.4],
        [5.6, 14.6, -1.4, 2.4],
        [0, 14.8, -7.8, 2.6],
      ];
      for (const [px, py, pz, pr] of plates) {
        addMesh(g, new THREE.DodecahedronGeometry(pr, 0), shellDark, px, py, pz).scale.set(1, 0.42, 1);
      }
      // 大头
      const head = new THREE.Group();
      head.position.set(0, 12.4, 10.2);
      g.add(head);
      addMesh(head, new THREE.SphereGeometry(7.2, 10, 8), skin).scale.set(1.04, 0.95, 1.0);
      addMesh(head, new THREE.OctahedronGeometry(1.6, 0), mat(accent, { emissive: accent, emissiveIntensity: 0.7 }), 0, 4.4, 6.5);
      addBeastEyes(head, 7.2, mat(0x2f352c, { roughness: 0.3 }), 0.42, 0.4);
      addMesh(head, new THREE.SphereGeometry(1.2, 5, 4), Q_MOUTH, 0, -2.8, 6.7).scale.set(1.7, 0.4, 0.4);
      // 小尾
      const tail = addMesh(g, new THREE.ConeGeometry(2.2, 5.4, 5), skinDark, 0, 7.4, -12.6);
      tail.rotation.x = -1.25;
      // 悬浮灵岩与土行阵环
      const spin = new THREE.Group();
      g.add(spin);
      g.userData.spin = spin;
      for (const sx of [-1, 1]) addMesh(spin, new THREE.DodecahedronGeometry(3.2, 0), mat(0x8b8f82, { roughness: 0.8 }), sx * 15, 12.5, 0).scale.set(1, 0.85, 1);
      const ring = addMesh(spin, new THREE.TorusGeometry(15, 0.6, 5, 20), mat(accent, { emissive: accent, emissiveIntensity: 0.6 }), 0, 4.2, 0);
      ring.rotation.x = Math.PI / 2;
      addGlowSprite(g, 0, 4, 0, 42, accent, 0.16);
      starY = 28;
      break;
    }
    case 'qingluan':
    case 'jinchi': {
      const eagle = template.id === 'jinchi';
      const bodyMat = mat(eagle ? 0xd8b264 : mixColor(template.color, 0x4f8f7a, 0.25));
      const wingMat = mat(eagle ? 0xb98f3e : mixColor(template.color, 0x3f7d68, 0.35));
      const headMat = mat(eagle ? 0xf2eee2 : mixColor(template.color, 0xffffff, 0.35));
      const bellyMat = mat(eagle ? 0xf0e6c8 : 0xeaf2e6);
      const beakMat = mat(eagle ? 0xe6b64a : 0xe8c66c, { metalness: 0.25, roughness: 0.45 });
      const accentMat = mat(accent, { emissive: accent, emissiveIntensity: 0.5 });
      // 小爪
      for (const sx of [-1, 1]) addMesh(g, new THREE.ConeGeometry(1.2, 3.2, 4), beakMat, sx * 2.4, 5.4, 1.2).rotation.x = Math.PI;
      // 圆身与胸羽
      addMesh(g, new THREE.SphereGeometry(8.0, 10, 8), bodyMat, 0, 12.6, -1.2).scale.set(1.0, 1.05, 1.12);
      addMesh(g, new THREE.SphereGeometry(5.6, 8, 6), bellyMat, 0, 11.2, 3.8).scale.set(0.95, 0.9, 0.6);
      // 翅膀（微微展开）
      for (const sx of [-1, 1]) {
        const wing = addMesh(g, new THREE.ConeGeometry(4.4, eagle ? 13.5 : 12.5, 5), wingMat, sx * (eagle ? 9.8 : 9.6), 15.6, -1.6);
        wing.rotation.z = -sx * (Math.PI / 2 - 0.5);
        wing.scale.set(1, 1, 0.42);
        const tip = addMesh(g, new THREE.ConeGeometry(2.4, eagle ? 6.6 : 6.2, 4), eagle ? accentMat : bellyMat, sx * (eagle ? 14.6 : 14.4), 16.6, -2.2);
        tip.rotation.z = -sx * (Math.PI / 2 - 0.72);
        tip.scale.set(1, 1, 0.4);
      }
      // 尾羽
      const tails: Array<[number, number, number, number]> = [
        [-2.6, 9.6, -9.4, -0.28],
        [0, 9.0, -10.6, 0],
        [2.6, 9.6, -9.4, 0.28],
      ];
      for (const [tx, ty, tz, rz] of tails) {
        const feather = addMesh(g, new THREE.ConeGeometry(1.9, 8.4, 4), wingMat, tx, ty, tz);
        feather.rotation.x = -2.05;
        feather.rotation.z = rz;
      }
      // 大头
      const head = new THREE.Group();
      head.position.set(0, 25.2, 3.4);
      g.add(head);
      addMesh(head, new THREE.SphereGeometry(7.4, 10, 8), headMat).scale.set(1.05, 0.95, 1.0);
      // 喙
      const beak = addMesh(head, new THREE.ConeGeometry(2.3, 5.4, 4), beakMat, 0, -1.6, 8.4);
      beak.rotation.x = Math.PI / 2;
      // 冠羽
      const crests: Array<[number, number, number, number, number]> = [
        [0, 7.4, -1.2, 0, -0.5],
        [-2.8, 6.6, -2.0, 0.34, -0.62],
        [2.8, 6.6, -2.0, -0.34, -0.62],
      ];
      for (const [cx, cy, cz, rz, rx] of crests) {
        const crest = addMesh(head, new THREE.ConeGeometry(1.4, eagle ? 6.6 : 6.0, 4), eagle ? accentMat : wingMat, cx, cy, cz);
        crest.rotation.x = rx;
        crest.rotation.z = rz;
      }
      addBeastEyes(head, 7.4, mat(eagle ? 0x4a3418 : 0x2b3a34, { roughness: 0.28 }), 0.44, 0.5);
      if (eagle) {
        // 金羽鹰：凌厉眉羽与脑后金轮
        for (const sx of [-1, 1]) {
          const brow = addMesh(head, new THREE.BoxGeometry(3.4, 0.9, 1.2), mat(0xb98f3e), sx * 3.2, 2.3, 6.8);
          brow.rotation.z = sx * -0.44;
        }
        addMesh(head, new THREE.TorusGeometry(8.6, 0.62, 6, 20), mat(0xf2d27a, { emissive: 0xe6b64a, emissiveIntensity: 0.65 }), 0, 1.4, -5.8);
      }
      starY = eagle ? 43 : 42;
      break;
    }
    default: {
      addMesh(g, new THREE.SphereGeometry(8, 9, 7), mat(mixColor(template.color, 0xffffff, 0.2)), 0, 12, 0);
      starY = 30;
      break;
    }
  }

  // 选中光环与灵光
  const halo = addMesh(g, new THREE.TorusGeometry(14.5, 0.95, 6, 18), mat(accent, { emissive: accent, emissiveIntensity: 0.6 }), 0, 2.6, 0);
  halo.rotation.x = Math.PI / 2;
  g.userData.halo = halo;
  if (!g.userData.spin) {
    g.userData.spin = new THREE.Group();
    g.add(g.userData.spin);
  }
  const spin = g.userData.spin as THREE.Group;
  // 环绕灵物
  switch (template.id) {
    case 'chiyan':
      for (const sx of [-1, 1]) {
        addMesh(spin, new THREE.DodecahedronGeometry(2.3, 0), mat(accent, { emissive: accent, emissiveIntensity: 0.85 }), sx * 14, 13, 0);
        addGlowSprite(spin, sx * 14, 13.4, 0, 18, accent, 0.5);
      }
      break;
    case 'qingluan': {
      const wind = addMesh(spin, new THREE.TorusGeometry(13.6, 0.5, 5, 18), mat(accent, { emissive: accent, emissiveIntensity: 0.55 }), 0, 4.4, 0);
      wind.rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leaf = addMesh(spin, new THREE.ConeGeometry(1.8, 7.2, 4), mat(0x8fd0a6, { emissive: 0x6fae8a, emissiveIntensity: 0.35 }), Math.cos(a) * 14.5, 13.5, Math.sin(a) * 14.5);
        leaf.rotation.z = Math.cos(a) * 0.6;
        addGlowSprite(spin, Math.cos(a) * 14.5, 15, Math.sin(a) * 14.5, 14, accent, 0.35);
      }
      break;
    }
    case 'jinchi': {
      const wind = addMesh(spin, new THREE.TorusGeometry(13.6, 0.5, 5, 18), mat(accent, { emissive: accent, emissiveIntensity: 0.55 }), 0, 4.4, 0);
      wind.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const blade = addMesh(spin, new THREE.BoxGeometry(1.0, 7.4, 2.2), mat(0xf2d27a, { metalness: 0.5, roughness: 0.3, emissive: 0xb98a2e, emissiveIntensity: 0.4 }), Math.cos(a) * 14.5, 15, Math.sin(a) * 14.5);
        blade.rotation.z = -0.5;
      }
      break;
    }
    case 'xuanjia':
      addGlowSprite(spin, 0, 12.5, 0, 30, accent, 0.22);
      break;
  }

  // 成长星级
  const stars = new THREE.Group();
  stars.position.y = starY;
  g.add(stars);
  g.userData.stars = stars;
  g.userData.level = level;
  updateStars(stars, level);
  g.scale.setScalar(1.35);
  return g;
}

function updateStars(stars: THREE.Group, level: number): void {
  while (stars.children.length > 0) stars.remove(stars.children[0]);
  for (let i = 0; i < Math.min(5, level); i++) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), PALETTE.gold);
    gem.position.set((i - (Math.min(5, level) - 1) / 2) * 5.5, 0, 0);
    stars.add(gem);
  }
}

export function setCultivatorLevel(group: THREE.Group, level: number): void {
  const stars = group.userData.stars as THREE.Group | undefined;
  if (stars && group.userData.level !== level) {
    updateStars(stars, level);
    group.userData.level = level;
  }
}

const TIER_SCALE: Record<EnemyInstance['tier'], number> = {
  minion: 1.05,
  elite: 1.4,
  miniBoss: 1.85,
  boss: 2.35,
};

/** 妖邪发光大眼（可选凶眉） */
function addEnemyEyes(head: THREE.Group, r: number, glow: number, opts: { fierce?: boolean; browMat?: THREE.Material } = {}): void {
  const eyeMat = mat(glow, { emissive: glow, emissiveIntensity: 0.95, roughness: 0.3 });
  for (const sx of [-1, 1]) {
    const eye = addMesh(head, new THREE.SphereGeometry(r * 0.21, 7, 6), eyeMat, sx * r * 0.38, -r * 0.02, r * 0.84);
    eye.scale.set(0.95, 1.25, 0.5);
    addMesh(head, new THREE.SphereGeometry(r * 0.07, 5, 4), Q_EYE_LIGHT, sx * r * 0.38 + r * 0.06, r * 0.06, r * 0.99);
    if (opts.fierce) {
      const brow = addMesh(head, new THREE.BoxGeometry(r * 0.38, r * 0.11, r * 0.14), opts.browMat ?? Q_BLACK, sx * r * 0.4, r * 0.3, r * 0.9);
      brow.rotation.z = sx * -0.42;
    }
  }
}

export function createEnemyModel(enemy: EnemyInstance): THREE.Group {
  const g = new THREE.Group();
  const s = TIER_SCALE[enemy.tier];
  const body = new THREE.Group();
  body.scale.setScalar(s);
  g.add(body);
  g.add(shadowDisc(12 * s, 0.22));

  if (enemy.faction === 'beast') {
    // Q 版妖兽：圆身、大头、尖角、利齿、怒目
    const fur = mat(enemy.color);
    const furLight = mat(mixColor(enemy.color, 0xf6f0e2, 0.35));
    const furDark = mat(mixColor(enemy.color, 0x2c2420, 0.45));
    const horn = mat(0x6b5a48, { roughness: 0.6 });
    for (const sx of [-3.6, 3.6]) for (const sz of [-3.2, 3.4]) {
      addMesh(body, new THREE.CylinderGeometry(1.9, 2.5, 5, 6), furDark, sx, 3.4, sz);
    }
    addMesh(body, new THREE.SphereGeometry(6.8, 8, 7), fur, 0, 9.5, -1.6).scale.set(1.05, 0.9, 1.2);
    const tail = addMesh(body, new THREE.ConeGeometry(2.4, 8, 5), furDark, 0, 11.5, -9.2);
    tail.rotation.x = -1.0;
    const head = new THREE.Group();
    head.position.set(0, 17.2, 5.4);
    body.add(head);
    addMesh(head, new THREE.SphereGeometry(8.6, 9, 8), furLight).scale.set(1.06, 0.94, 1.0);
    // 吻部
    addMesh(head, new THREE.SphereGeometry(4.2, 7, 6), furLight, 0, -3.2, 7.2).scale.set(1.0, 0.72, 0.8);
    addMesh(head, new THREE.SphereGeometry(1.5, 5, 4), Q_BLACK, 0, -2.2, 10.8);
    if (enemy.tier !== 'minion') {
      // 精英及以上露出小尖牙与长角
      for (const sx of [-1, 1]) addMesh(head, new THREE.ConeGeometry(0.8, 2.4, 4), Q_WHITE, sx * 2.0, -4.0, 9.4).rotation.x = Math.PI;
    }
    for (const sx of [-1, 1]) {
      const ear = addMesh(head, new THREE.ConeGeometry(2.3, 7, 5), enemy.tier === 'minion' ? furDark : horn, sx * 4.8, 7.6, 1.2);
      ear.rotation.z = sx * -0.38;
    }
    addEnemyEyes(head, 8.6, 0xffd45a, { fierce: true, browMat: furDark });
  } else if (enemy.faction === 'ghost') {
    // Q 版鬼修：大脑袋小幽灵，额贴朱砂符箓，鬼火环绕
    const wisp = mat(enemy.color, { transparent: true, opacity: 0.82, emissive: enemy.color, emissiveIntensity: 0.3 });
    const wispLight = mat(mixColor(enemy.color, 0xf0f6f4, 0.45), { transparent: true, opacity: 0.86, emissive: 0xa9d8d8, emissiveIntensity: 0.25 });
    addMesh(body, new THREE.ConeGeometry(7.6, 15, 7), wisp, 0, 8.5, 0).rotation.x = Math.PI;
    addMesh(body, new THREE.SphereGeometry(5.6, 8, 6), wisp, 0, 12.5, 0).scale.set(1.05, 1.0, 0.95);
    const head = new THREE.Group();
    head.position.set(0, 23, 0.5);
    body.add(head);
    addMesh(head, new THREE.SphereGeometry(8.8, 10, 8), wispLight).scale.set(1.05, 0.96, 0.98);
    addEnemyEyes(head, 8.8, 0x9ef0ff);
    addMesh(head, new THREE.SphereGeometry(1.2, 5, 4), mat(0x2a3a44), 0, -3.4, 8.3).scale.set(1.1, 0.9, 0.4);
    // 额前符箓
    const talisman = addMesh(head, new THREE.BoxGeometry(2.8, 5.2, 0.5), mat(0xe8d28a), 0, 5.4, 8.0);
    talisman.rotation.x = -0.3;
    addMesh(talisman, new THREE.BoxGeometry(0.8, 3.4, 0.24), mat(0xb0513c), 0, 0, 0.32);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addMesh(body, new THREE.OctahedronGeometry(2.4, 0), mat(0x9ef0ff, { emissive: 0x8fe4f0, emissiveIntensity: 0.75 }), Math.cos(a) * 10, 8 + (i % 2) * 3, Math.sin(a) * 10);
    }
  } else {
    // Q 版魔修：苍白大头、魔角、赤瞳、披风与弯刀
    const armor = mat(enemy.color);
    const armorDark = mat(mixColor(enemy.color, 0x241a20, 0.55));
    addMesh(body, new THREE.ConeGeometry(8.8, 16, 6), armorDark, 0, 9, -1.8).rotation.x = -0.08;
    for (const sx of [-3.2, 3.2]) addMesh(body, new THREE.CylinderGeometry(2.2, 2.6, 6, 6), armorDark, sx, 3.4, 0.6);
    addMesh(body, new THREE.CylinderGeometry(5.2, 7.4, 10, 7), armor, 0, 10.5, 0);
    for (const sx of [-1, 1]) addMesh(body, new THREE.SphereGeometry(3.2, 6, 5), armorDark, sx * 7.2, 14.2, 0).scale.set(1.1, 0.8, 1.05);
    addMesh(body, new THREE.OctahedronGeometry(2.0, 0), mat(0xff6a5a, { emissive: 0xe04a3a, emissiveIntensity: 0.7 }), 0, 11.8, 5.6);
    const head = new THREE.Group();
    head.position.set(0, 23.2, 0.4);
    body.add(head);
    addMesh(head, new THREE.SphereGeometry(8.6, 10, 8), mat(0xd9bca8, { roughness: 0.7 })).scale.set(1.05, 0.95, 0.98);
    const cap = addMesh(head, new THREE.SphereGeometry(8.6 * 1.08, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), Q_BLACK, 0, 0.4, -0.9);
    cap.scale.set(1.03, 0.98, 1.02);
    addMesh(head, new THREE.SphereGeometry(8.6 * 0.92, 8, 7), Q_BLACK, 0, -1.6, -3.8).scale.set(0.98, 1.0, 0.6);
    for (const sx of [-1, 1]) {
      const horn = addMesh(head, new THREE.ConeGeometry(1.9, 7.5, 5), armorDark, sx * 4.8, 9.0, 0.4);
      horn.rotation.z = sx * -0.42;
    }
    addEnemyEyes(head, 8.6, 0xff5a4a, { fierce: true });
    const blade = addMesh(body, new THREE.BoxGeometry(1.8, 16, 3.0), mat(0xb8b4ae, { metalness: 0.55, roughness: 0.35 }), 10.2, 15, 2.4);
    blade.rotation.z = -0.38;
    addMesh(body, new THREE.BoxGeometry(5.4, 1.6, 2.0), INK.gold, 10.0, 8.4, 2.4).rotation.z = -0.38;
  }

  if (enemy.tier === 'boss' || enemy.tier === 'miniBoss') {
    const aura = addMesh(
      g,
      new THREE.TorusGeometry(14 * s, 1.1, 6, 18),
      mat(enemy.tier === 'boss' ? 0xff7a5a : 0xe8c96b, {
        emissive: enemy.tier === 'boss' ? 0xff7a5a : 0xe8c96b,
        emissiveIntensity: 0.8,
      }),
      0, 1, 0,
    );
    aura.rotation.x = Math.PI / 2;
    g.userData.aura = aura;
  }

  const statusRing = new THREE.Mesh(
    new THREE.TorusGeometry(11 * s, 1.2, 5, 14),
    new THREE.MeshBasicMaterial({ color: 0x7fd19a, transparent: true, opacity: 0.85 }),
  );
  statusRing.rotation.x = Math.PI / 2;
  statusRing.position.y = 1.2;
  statusRing.visible = false;
  g.add(statusRing);
  g.userData.statusRing = statusRing;

  const hpBar = createHealthBar(Math.max(18, 16 * s));
  hpBar.position.y = 35 * s;
  g.add(hpBar);
  g.userData.hpBar = hpBar;
  g.userData.body = body;
  g.userData.label = `${TIER_LABEL[enemy.tier]}·${realmName(enemy.realm)}·${enemy.name}`;
  return g;
}

export function createProjectileMesh(kind: AttackKind, color: string): THREE.Mesh {
  const c = new THREE.Color(color).getHex();
  let geometry: THREE.BufferGeometry;
  if (kind === 'single') {
    geometry = new THREE.BoxGeometry(2, 2.2, 12);
  } else if (kind === 'stun') {
    geometry = new THREE.DodecahedronGeometry(4, 0);
  } else {
    geometry = new THREE.OctahedronGeometry(4.2, 0);
  }
  return new THREE.Mesh(
    geometry,
    mat(c, { emissive: c, emissiveIntensity: 0.85, roughness: 0.3 }),
  );
}

export function createRingEffect(color: string): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.9, 6, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }),
  );
}

export function cultivatorById(id: string): TowerTemplate | undefined {
  return CULTIVATOR_BY_ID[id];
}
