// Контракт между модулями. Меняет только ведущий.
import type * as THREE from 'three';
import type { FridgeId, PoseId, SpotId, V3, ZoneId } from './layout';
import type { Look, PieceId, StainKind, Tool } from './looks';
import type { Emitter } from './events';
import type { Act, Mood, Note, PersonId } from '../game/schema';
export type { FridgeId, PoseId, SpotId, V3, ZoneId, Look, PieceId, StainKind, Tool, Act, Mood, Note, PersonId };
/** Модуль сцены. update — каждый кадр: dt секунды, t время сцены. */
export interface Part {
  update?(dt: number, t: number): void;
}
export interface Env {
  /** 0 — обед, зимний день; 1 — утро 31 декабря до рассвета: тишина, гирлянда, одна лампа. Ядро плавно ведёт к moodTo. */
  mood: number;
  moodTo: number;
  /** Чистота кухни 0..1 в уборке: свет теплеет, за окном светает. В обеде 0. */
  dawn: number;
  dawnTo: number;
}
export interface Quality {
  mobile: boolean;
  level: 0 | 1 | 2;
  shadow: number;
}
export const MATS = [
  // техника и мебель
  'fridgeRed', 'fridgeRedDark', 'fridgeInside', 'white', 'ivory', 'grey', 'dark', 'black', 'laminate', 'mint', 'counterTop', 'wood', 'woodDark', 'steel', 'chrome', 'inox', 'brass', 'rubber',
  'plasticBlack', 'plasticGrey', 'plasticWhite', 'plasticRed', 'plasticBlue', 'plasticGreen', 'plasticYellow', 'ceramic', 'cork',
  // комната
  'wall', 'wallAccent', 'tile', 'lino', 'carpet', 'baseboard', 'aluFrame', 'snow',
  // бумага, картон, ткань, люди
  'paper', 'sticky', 'cardboard', 'foil', 'skin', 'skinPale', 'skinDark', 'hairDark', 'hairBrown', 'hairBlond', 'hairRed', 'hairGrey', 'shirtWhite', 'shirtBlue', 'suit', 'suitGrey',
  'denim', 'knitRed', 'knitGreen', 'knitMustard', 'dressPlum', 'robeTeal', 'leather', 'santa', 'fur',
  // еда
  'foodCream', 'foodWhite', 'foodYellow', 'foodOrange', 'foodRed', 'foodBeet', 'foodGreen', 'foodDark', 'foodBrown', 'foodPink', 'foodMeat', 'foodGold', 'choc', 'jelly', 'mold',
  // новый год и растения
  'fir', 'leaf', 'soil', 'tinselGold', 'tinselRed', 'tinselBlue', 'ballRed', 'ballGold', 'ballBlue', 'petal',
  // прозрачное
  'glass', 'glassFrost', 'glassGreen', 'clearPlastic', 'liquidRed', 'liquidBrown', 'liquidGold',
  // светится
  'glowLamp', 'glowFridge', 'glowMicro', 'glowScreen', 'glowRed', 'glowGreen', 'glowAmber', 'glowBlue',
] as const;
export type MatName = (typeof MATS)[number];
export interface Mats {
  /** Общий материал. Не изменять; нужна особая версия — clone(). */
  get(name: MatName): THREE.Material;
  /** Тот же материал в другом цвете (кэшируется по цвету). */
  tint(name: MatName, color: number): THREE.Material;
}
export interface Assets {
  /** Копия модели Blender (геометрия общая, материалы библиотечные). Нет модели — коробка и предупреждение. */
  model(name: string): THREE.Group;
  has(name: string): boolean;
  /** Текстура assets/textures/<имя> без расширения, или null. */
  texture(name: string): THREE.Texture | null;
  url(path: string): string;
}
/** Метка поверх сцены (настоящая кнопка). */
export interface Hotspot {
  id: string;
  pos: THREE.Vector3;
  label: string | (() => string);
  from: PoseId[];
  enabled?: () => boolean;
  /** Следующий шаг: крупная красная метка с подписью. Остальные — мелкие значки. */
  marked?: () => boolean;
  /** Значок из ui/icons. */
  icon?: string;
  onUse(): void;
}
/** Живой предмет: касание в сцене. obj — предмет или невидимая коробка (tapBox из core/taps.ts). */
export interface Tap {
  id: string;
  obj: THREE.Object3D;
  label: string | (() => string);
  /** Реплика игрока. Для декора: шутка по касанию. */
  say?: string | (() => string);
  onTap?(): void;
  /** Важнее декора: проверяется первым. */
  top?: boolean;
  enabled?: () => boolean;
}
export interface Gesture {
  down?(p: Pointer): void;
  move?(p: Pointer): void;
  up?(p: Pointer): void;
  hover?(p: Pointer): void;
  /** true — палец по сцене занят делом, камеру крутят два пальца или правая кнопка. */
  grab?(p: Pointer): boolean;
}
export interface Pointer {
  x: number;
  y: number;
  dx: number;
  dy: number;
  t: number;
  dist: number;
  touch: boolean;
  ray: THREE.Raycaster;
}

// ───── художник: src/art ─────
/** Одно пятно: плоская наклейка на поверхности, стирается кистью. */
export interface Stain {
  obj: THREE.Mesh;
  /** Стереть вокруг мировой точки радиусом r; power 0..1 за вызов. Вернёт долю оставшегося 0..1. */
  wipe(p: THREE.Vector3, r: number, power: number): number;
  left(): number;
  /** Плавно исчезнуть (остаток меньше порога или пропуск). */
  vanish(): Promise<void>;
  dispose(): void;
}
export interface Stains {
  /** Лежит в плоскости XZ, лицом +Y, размер w×h; ставит и поворачивает игра. text — для marker. */
  make(o: { kind: StainKind; w: number; h: number; seed: number; text?: string }): Stain;
}
// ───── архитектор: src/world ─────
export type Burst = 'crumbs' | 'drops' | 'foam' | 'dust' | 'spark' | 'confetti' | 'smoke' | 'hearts' | 'stars' | 'splash' | 'paper';
export interface Fx {
  /** Облако вони: сила 0..1 и как далеко уползло (0 — у микроволновки, .5 — вся кухня, 1 — дальний стол офиса). Плавно само тянется к заданному. */
  smell(k: number, spread: number, kind?: 'fish' | 'burnt' | 'popcorn' | 'rot'): void;
  /** Дошёл ли запах до точки: 0..1. */
  smellAt(x: number, z: number): number;
  burst(kind: Burst, at: THREE.Vector3 | V3, n?: number, color?: number): void;
  /** Струйка пара: id своя у каждого источника, k 0..1, 0 убирает. */
  steam(id: string, at: THREE.Vector3 | V3, k: number): void;
  /** Вода в раковине: уровень 0..1 (1 — вровень с краем), муть 0..1, пена 0..1. */
  sink(level: number, dirt: number, foam: number): void;
}
// ───── декоратор А: src/decor ─────
export interface Paper {
  /** Бумажка с текстом, лицом +Z, центр в начале координат, метры. sticky — жёлтый стикер от руки, sheet — распечатка А4, scrap — клочок, label — наклейка на контейнер (короткая), marker — надпись маркером без бумаги. */
  make(text: string, style: Note['style'] | 'label' | 'marker', o?: { w?: number; h?: number; color?: number; by?: string }): THREE.Mesh;
  /** Доска объявлений: постоянные бумаги декоратора и сверху эти, последние — на виду. */
  board(notes: Note[]): void;
}
// ───── декоратор Б: src/items ─────
export interface Piece {
  id: PieceId;
  /** Уже стоит на своём месте в мире. */
  root: THREE.Object3D;
  /** Перейти к стадии n (0 — как нашли … последняя — чисто) с анимацией. */
  stage(n: number, instant?: boolean): Promise<void>;
  /** Куда жать на стадии n и какую позу камеры взять. */
  target(n: number): THREE.Object3D;
  pose: PoseId;
}
export interface Items {
  /** Предмет: начало координат — середина низа, лицо +Z. Каждый вызов — новая группа; геометрия общая. label рисуется наклейкой на ёмкости. */
  make(look: Look, o?: { label?: string; tint?: number; /** 0..1: для посуды — грязь */ dirt?: number; open?: boolean }): THREE.Group;
  /** Сменить наклейку на готовом предмете. */
  relabel(o: THREE.Object3D, label: string): void;
  /** Грязь посуды 0..1. */
  dirt(o: THREE.Object3D, k: number): void;
  size(look: Look): V3;
  piece(id: PieceId): Piece;
}
// ───── аниматор: src/entities ─────
export interface People {
  /** Кто сегодня есть; остальные скрыты. Все на своих рабочих местах, если место не указано. */
  cast(list: { id: PersonId; at?: SpotId }[]): void;
  place(id: PersonId, at: SpotId): void;
  hide(id: PersonId): void;
  /** Идёт по проходам, обходит других, у точки поворачивается и садится, если место сидячее. */
  go(id: PersonId, to: SpotId): Promise<void>;
  /** Жест; sec — сколько (по умолчанию до следующего), затем idle. */
  act(id: PersonId, act: Act, sec?: number): void;
  mood(id: PersonId, m: Mood): void;
  /** Предмет в руке; null — пусто. */
  hold(id: PersonId, o: THREE.Object3D | null): void;
  where(id: PersonId): SpotId | null;
  /** Точка над головой для реплики. */
  head(id: PersonId): THREE.Vector3;
  /** Праздничный вид: колпаки, мишура (вечер и общее фото). */
  party(on: boolean): void;
  /** Тело для касания. */
  body(id: PersonId): THREE.Object3D;
}
export interface Equip {
  fridge(f: FridgeId, open: boolean): Promise<void>;
  freezer(f: FridgeId, open: boolean): Promise<void>;
  micro: {
    door(open: boolean): Promise<void>;
    /** Предмет внутри (или null): крутится на тарелке. */
    put(o: THREE.Object3D | null): void;
    /** Работает: свет, вращение, на табло секунды. */
    run(on: boolean): void;
    display(text: string): void;
    /** Взрыв еды: дверца хлопает, коробка подпрыгивает. */
    boom(): void;
  };
  coffee: {
    /** Запасы 0..1 видны: зёрна в бункере, молоко, стаканчики; tray — поддон полон гущи. */
    level(s: { beans: number; milk: number; cups: number; tray: number }): void;
    /** Варит sec секунд: трясётся, льёт, пар. */
    brew(sec: number, milk: boolean): Promise<void>;
    display(text: string): void;
    trayOut(on: boolean): Promise<void>;
  };
  faucet(on: boolean): void;
  binLid(open: boolean): Promise<void>;
  /** Мусорный пакет в руках уборщицы, стоит у стола: заполненность 0..1. */
  bag(k: number | null): void;
  /** Пакет завязан, Зина уносит его за дверь и возвращается. */
  bagOut(): Promise<void>;
  /** Точка горлышка пакета: туда летит мусор. */
  bagMouth(): THREE.Vector3;
}
export interface ToolRig {
  /** Какой инструмент под пальцем; null и hand — ничего. */
  use(t: Tool | null): void;
  /** Рабочая точка: место, нормаль поверхности, прижат ли. Сам плавно догоняет, качается, капает. */
  at(p: THREE.Vector3, n: THREE.Vector3, press: boolean): void;
  hide(): void;
}
export interface Entities { people: People; equip: Equip; tool: ToolRig }
// ───── звукорежиссёр: src/audio ─────
export const SOUNDS = [
  'click', 'open', 'back', 'good', 'bad', 'tada', 'stamp', 'paper', 'pen', 'sticker', 'peel', 'fridgeOpen', 'fridgeClose', 'freezer', 'pick', 'put', 'slide', 'sniff', 'yuck', 'microDoor', 'microBeep', 'microDing', 'boom',
  'coffeeGrind', 'coffeePour', 'milkHiss', 'refill', 'cups', 'water', 'gurgle', 'plunge', 'unclog', 'dish', 'wipe', 'scrape', 'mop', 'bagDrop', 'bagTie', 'bottle', 'canCrush', 'cork', 'crunch', 'eat', 'burp', 'gulp',
  'step', 'door', 'phone', 'alarm', 'laugh', 'gasp', 'crowd', 'camera', 'rewind', 'coins', 'heartbeat', 'whoosh', 'tape', 'printer', 'pop', 'squeak', 'clock', 'jingle', 'ice', 'sparkle',
] as const;
export type SoundName = (typeof SOUNDS)[number];
export type LoopName = 'office' | 'fridge' | 'micro' | 'coffee' | 'water' | 'silence' | 'scrub' | 'mop' | 'party';
export interface AudioApi {
  /** По первому касанию: iOS. */
  unlock(): void;
  mute(on: boolean): void;
  volume(kind: 'all' | 'music', v: number): void;
  play(n: SoundName, o?: { pos?: THREE.Vector3; gain?: number; rate?: number }): void;
  /** Непрерывный звук силой k 0..1. office — гул опенспейса, silence — утренняя тишина: холодильник, часы, снег. */
  loop(n: LoopName, k: number): void;
  /** Бормотание персонажа вместо речи: тон голоса свой у каждого, длина по тексту. */
  voice(who: PersonId, text: string, mood?: Mood): void;
  music(track: 'lunch' | 'clean' | 'party' | null): void;
}
// ───── ведущий: src/ui, src/core ─────
export interface UI {
  toast(text: string, ms?: number): void;
  /** Облачко реплики. who — у чьей головы. */
  say(text: string, sec?: number, who?: PersonId): void;
  fade(on: boolean, ms?: number): Promise<void>;
  readonly modal: boolean;
}
export interface Rig {
  readonly pose: PoseId;
  readonly moving: boolean;
  go(p: PoseId, o?: { instant?: boolean }): Promise<void>;
  shake(k: number): void;
  focus(p: THREE.Vector3): void;
}
export interface Events {
  pose: { from: PoseId; to: PoseId };
  ui: { kind: 'open' | 'close' | 'click' };
  /** Сменился режим: заставка, обед, вечер (рассказ), уборка. */
  mode: { mode: 'title' | 'lunch' | 'party' | 'clean' };
}
export interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  /** Неподвижное: склеивается по материалам один раз после сборки. Подвижное внутри помечать userData.dynamic = true. */
  fixed: THREE.Group;
  /** Подвижное и создаваемое по ходу игры: не склеивается. */
  live: THREE.Group;
  env: Env;
  quality: Quality;
  mats: Mats;
  assets: Assets;
  rig: Rig;
  stains: Stains;
  fx: Fx;
  paper: Paper;
  items: Items;
  entities: Entities;
  audio: AudioApi;
  ui: UI;
  events: Emitter<Events>;
  hotspots: { add(h: Hotspot): Hotspot; remove(id: string): void; clear(prefix: string): void };
  taps: { add(t: Tap): void; remove(id: string): void; clear(prefix: string): void };
  gesture: Gesture | null;
  /** Сдвинулось то, что отбрасывает тень. Звать каждый кадр, пока движется крупное. */
  shadowsDirty(): void;
  save: { get<T>(k: string, d: T): T; set(k: string, v: unknown): void; clear(): void };
  qa: boolean;
}
