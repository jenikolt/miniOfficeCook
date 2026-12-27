// Библиотека материалов MatName: свойства здесь, оттенки — в palette.json (их же читает Blender).
import * as THREE from 'three';
import type { Ctx, MatName, Mats } from '../core/types';
import palette from './palette.json';
import { dress, type Look } from './shade';

interface Def extends Look {
  /** шероховатость */ r?: number;
  /** металличность */ m?: number;
  /** доска: рисунок по UV, метров на плитку */ wood?: number;
  /** лак поверх краски (дороже) */ coat?: number;
  /** свечение: цвет и сила */ e?: number;
  ei?: number;
  alpha?: number;
  two?: boolean;
  /** сила отражения комнаты */ env?: number;
}
const paint = (r = 0.42, o: Def = {}): Def => ({ r, grime: 0.08, peel: 0.03, wear: 0.3, dust: 0.4, scratch: 0.12, ...o }),
  metal = (r: number, o: Def = {}): Def => ({ r, m: 1, grime: 0.14, scratch: 0.3, dust: 0.3, ...o }),
  plastic = (r = 0.42, o: Def = {}): Def => ({ r, grime: 0.06, peel: 0.03, peelT: 0.12, dust: 0.25, scratch: 0.08, ...o }),
  wood = (r = 0.5, o: Def = {}): Def => ({ r, wood: 0.9, grime: 0.14, scratch: 0.18, dust: 0.2, ...o }),
  paper = (o: Def = {}): Def => ({ r: 0.86, fiber: 1, fiberK: 0.07, fiberT: 0.25, thin: 0.15, two: true, ...o }),
  cloth = (o: Def = {}): Def => ({ r: 0.92, fiber: 2, fiberK: 0.3, fiberT: 0.26, fuzz: 0.35, grime: 0.08, ...o }),
  knit = (o: Def = {}): Def => cloth({ fiberK: 0.55, fiberT: 0.5, fuzz: 0.6, ...o }),
  skin: Def = { r: 0.56, fuzz: 0.25, thin: 0.15 },
  hair: Def = { r: 0.5, brush: 0.35, brushT: 0.3, fuzz: 0.3 },
  /** Еда: влажный мягкий блик, просвет, мелкая неровность — так она аппетитна. */
  food = (r = 0.42, o: Def = {}): Def => ({ r, grime: 0.22, peel: 0.09, peelT: 0.11, thin: 0.35, fuzz: 0.12, ...o }),
  tinsel: Def = { r: 0.24, m: 0.85, env: 1.8, two: true },
  ball: Def = { r: 0.12, m: 0.55, env: 1.5 },
  /** Стекло и жидкость в нём. */
  clear = (alpha: number, r = 0.05, o: Def = {}): Def => ({ r, alpha, glass: true, two: true, env: 1.2, ...o }),
  liquid = (alpha: number): Def => ({ r: 0.08, alpha, thin: 0.6 }),
  led = (ei: number): Def => ({ r: 0.3, ei, glow: 3 });

const DEF: Record<MatName, Def> = {
  // техника и мебель: эмаль холодильника — тёмный глубокий низ под толстым лаком
  fridgeRed: { r: 0.4, coat: 1, enamel: true, grime: 0.05, peel: 0.012, peelT: 0.5, wear: 0.22, under: 0xe9d9cf, dust: 0.25, scratch: 0.05 },
  fridgeRedDark: { r: 0.5, grime: 0.1, peel: 0.02, dust: 0.3 },
  fridgeInside: { r: 0.3, grime: 0.03, peel: 0.02 },
  white: paint(0.36),
  ivory: paint(0.42),
  grey: paint(0.46),
  dark: paint(0.46, { under: 0x7b7f7e }),
  black: paint(0.34, { under: 0x6b6f6e }),
  laminate: { r: 0.44, grime: 0.05, peel: 0.02, dust: 0.45, scratch: 0.1 },
  mint: { r: 0.3, grime: 0.05, peel: 0.012, peelT: 0.5, wear: 0.2, under: 0xd8d4c6, dust: 0.4, scratch: 0.08 },
  counterTop: { r: 0.3, pat: 'stone', patT: 0.4, grime: 0.06, scratch: 0.2 },
  wood: wood(),
  woodDark: wood(0.42),
  steel: metal(0.36, { brush: 0.2, brushT: 0.6 }),
  chrome: metal(0.09, { grime: 0.03, scratch: 0.08, dust: 0.15, env: 1.15 }),
  inox: metal(0.27, { brush: 0.18, brushT: 0.5, grime: 0.08 }),
  brass: metal(0.27, { env: 1.3 }),
  rubber: { r: 0.8, grime: 0.2, fiber: 3, fiberK: 0.2, fiberT: 0.35, dust: 0.5 },
  plasticBlack: plastic(0.4),
  plasticGrey: plastic(),
  plasticWhite: plastic(0.38),
  plasticRed: plastic(0.34),
  plasticBlue: plastic(0.36),
  plasticGreen: plastic(0.36),
  plasticYellow: plastic(0.36),
  ceramic: { r: 0.14, grime: 0.03, peel: 0.012, thin: 0.1 },
  cork: { r: 0.92, grime: 0.7, fiber: 3, fiberK: 0.35, fiberT: 0.1 },
  // комната
  wall: { r: 0.9, grime: 0.05, peel: 0.06, peelT: 0.6, dust: 0.25 },
  wallAccent: { r: 0.62, grime: 0.06, peel: 0.022, peelT: 0.6, dust: 0.25 },
  tile: { r: 0.14, pat: 'tile', patT: 0.5, patN: 1, patWorld: true, env: 1.1 },
  lino: { r: 0.38, pat: 'lino', patT: 0.8, patWorld: true, floor: true, scratch: 0.1 },
  carpet: { r: 0.96, pat: 'carpet', patT: 1, patN: 0.9, patWorld: true, fuzz: 0.4, grime: 0.1 },
  baseboard: paint(0.5),
  aluFrame: metal(0.4, { m: 0.7, brush: 0.1, brushT: 0.4 }),
  snow: { r: 0.85, peel: 0.35, peelT: 0.2, thin: 0.5, fuzz: 0.35 },
  // бумага, картон, ткань, люди
  paper: paper(),
  sticky: paper({ r: 0.75 }),
  cardboard: paper({ r: 0.9, fiberK: 0.22, fiberT: 0.45, grime: 0.1, thin: 0, two: false }),
  foil: { r: 0.26, m: 0.95, peel: 0.55, peelT: 0.13, env: 1.3, two: true },
  skin,
  skinPale: skin,
  skinDark: skin,
  hairDark: hair,
  hairBrown: hair,
  hairBlond: hair,
  hairRed: hair,
  hairGrey: hair,
  shirtWhite: cloth({ fiberK: 0.08, fuzz: 0.15 }),
  shirtBlue: cloth({ fiberK: 0.12, fuzz: 0.2 }),
  suit: cloth({ fiberK: 0.2, fuzz: 0.3 }),
  suitGrey: cloth({ fiberK: 0.25 }),
  denim: cloth({ fiberK: 0.5 }),
  knitRed: knit(),
  knitGreen: knit(),
  knitMustard: knit(),
  dressPlum: cloth({ fiberK: 0.12, r: 0.6, fuzz: 0.4 }),
  robeTeal: cloth({ fiberK: 0.18 }),
  leather: { r: 0.42, fiber: 3, fiberK: 0.35, fiberT: 0.3, grime: 0.15 },
  santa: cloth({ fiberK: 0.12, fuzz: 0.7 }),
  fur: { r: 1, peel: 0.6, peelT: 0.12, fuzz: 0.6, thin: 0.3 },
  // еда
  foodCream: food(0.4),
  foodWhite: food(0.42),
  foodYellow: food(0.38),
  foodOrange: food(0.4),
  foodRed: food(0.28),
  foodBeet: food(0.3),
  foodGreen: food(0.45),
  foodDark: food(0.5, { thin: 0 }),
  foodBrown: food(0.5),
  foodPink: food(0.36),
  foodMeat: food(0.36),
  foodGold: food(0.44, { grime: 0.45 }),
  choc: food(0.3, { thin: 0, grime: 0.08, peel: 0.03 }),
  jelly: { r: 0.08, alpha: 0.78, thin: 0.9 },
  mold: { r: 1, peel: 0.8, peelT: 0.08, fuzz: 1, grime: 0.6 },
  // новый год и растения
  fir: { r: 0.72, two: true, thin: 0.3, grime: 0.5, fuzz: 0.35 },
  leaf: { r: 0.48, two: true, thin: 0.5, grime: 0.35, fuzz: 0.2 },
  soil: { r: 1, grime: 0.9, peel: 0.6, peelT: 0.2 },
  tinselGold: tinsel,
  tinselRed: tinsel,
  tinselBlue: tinsel,
  ballRed: ball,
  ballGold: ball,
  ballBlue: ball,
  petal: { r: 0.7, two: true, thin: 0.5 },
  // прозрачное
  glass: clear(0.12),
  glassFrost: clear(0.62, 0.5, { thin: 0.5 }),
  glassGreen: clear(0.62, 0.06, { thin: 0.6, two: false }),
  clearPlastic: clear(0.26, 0.16),
  liquidRed: liquid(0.86),
  liquidBrown: liquid(0.86),
  liquidGold: liquid(0.72),
  // светится
  glowLamp: { r: 0.4, e: 0xffecc8, ei: 2.6, glow: 2 },
  glowFridge: { r: 0.4, ei: 1.9, glow: 1 },
  glowMicro: { r: 0.4, ei: 1.7, glow: 1 },
  glowScreen: { r: 0.25, ei: 0.95, glow: 1 },
  glowRed: led(2),
  glowGreen: led(1.6),
  glowAmber: led(2),
  glowBlue: led(2),
};
export function createMats(ctx: Ctx): Mats {
  const cache = new Map<string, THREE.MeshStandardMaterial>(),
    level = ctx.quality.level,
    boards = new Map<number, THREE.Texture | null>();
  const board = (t: number) => {
    if (!boards.has(t)) {
      const c = ctx.assets.texture('wood')?.clone() ?? null;
      if (c) {
        c.colorSpace = THREE.SRGBColorSpace;
        c.wrapS = c.wrapT = THREE.RepeatWrapping;
        c.repeat.set(1 / t, 1 / t);
        c.anisotropy = level > 1 ? 8 : 4;
        c.needsUpdate = true;
      }
      boards.set(t, c);
    }
    return boards.get(t)!;
  };
  const make = (name: MatName): THREE.MeshStandardMaterial => {
    const d = DEF[name],
      color = (palette as Record<string, string>)[name];
    if (!d || !color) {
      console.warn('Нет материала', name);
      return dress(new THREE.MeshStandardMaterial({ name, color: 0x999999 }), {});
    }
    const o = { name, color, roughness: d.r ?? 0.8, metalness: d.m ?? 0 },
      m = d.coat && level ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: d.coat, clearcoatRoughness: 0.045 }) : new THREE.MeshStandardMaterial(o);
    // без лака блеск даёт сама краска
    if (d.coat && !level) m.roughness = 0.14;
    if (d.wood) {
      m.map = board(d.wood);
      if (m.map) m.color.multiplyScalar(1 / 0.62);
      m.userData.gain = m.map ? 1 / 0.62 : 1;
    }
    if (d.two) m.side = THREE.DoubleSide;
    if (d.env) m.envMapIntensity = d.env;
    if (d.alpha) {
      m.transparent = true;
      m.opacity = d.alpha;
      m.depthWrite = false;
      m.forceSinglePass = true;
    }
    if (d.ei) {
      m.emissive.set(d.e ?? color);
      m.emissiveIntensity = d.ei;
      m.color.multiplyScalar(0.35);
    }
    return dress(m, d, level > 0);
  };
  const get = (n: MatName) => {
    let m = cache.get(n);
    if (!m) cache.set(n, (m = make(n)));
    return m;
  };
  return {
    get,
    tint(n, color) {
      const k = n + '#' + color;
      let m = cache.get(k);
      if (!m) {
        const src = get(n);
        m = src.clone();
        m.name = src.name;
        m.color.set(color).multiplyScalar(src.userData.gain ?? 1);
        if (DEF[n]?.ei) {
          m.emissive.set(color);
          m.color.multiplyScalar(0.35);
        }
        cache.set(k, m);
      }
      return m;
    },
  };
}
