// Каталог видимого: что умеют показать декоратор (предметы, шедевры) и художник (пятна). Список закрытый, меняет только ведущий.
/** Еда и ёмкости в холодильнике. Одинаковые коробки (box*) различаются только наклейкой. Кроме широких, всё влезает в .18×.25×.16. */
export const FOOD = [
  'boxBlue', 'boxGreen', 'boxClear', 'boxFoil', 'boxIcecream', 'jarPickles', 'jarMystery', 'jarJam', 'jarSoup', 'kefir', 'milk', 'yogurt', 'syrok',
  'cheese', 'sausage', 'eggs', 'cake', 'cakeSlice', 'pizzaBox', 'pizzaSlice', 'olivier', 'shuba', 'holodets', 'fish', 'pot', 'dumplings', 'cutlets',
  'sandwich', 'mandarins', 'apple', 'bananaBlack', 'lemon', 'ketchup', 'mayo', 'mustard', 'noodles', 'juice', 'champagne', 'caviar', 'sushi', 'bread',
  'pie', 'candyBox', 'babyPuree', 'veganBowl', 'herring', 'medicine', 'lunchBag', 'chicken', 'popcorn', 'cola', 'seregaBox',
] as const;
/** Широкие: столбцов холодильника. */
export const WIDE: Partial<Record<Look, 2 | 3>> = { cake: 2, pizzaBox: 3, olivier: 2, pot: 2, eggs: 2, candyBox: 2 };
/** Мусор, посуда и находки после корпоратива. */
export const TRASH = [
  'cupPlastic', 'cupPaper', 'platePaper', 'napkin', 'bottleChampagne', 'bottleJuice', 'can', 'cork', 'streamer', 'tinsel', 'peel', 'forkPlastic',
  'partyHat', 'balloon', 'pizzaOpen', 'sparkler', 'cracker', 'boneFish', 'paperBall', 'giftWrap', 'coffeePod', 'candyWrap',
] as const;
export const DISHES = ['mugTea', 'plateDirty', 'panDirty', 'forkSteel', 'glassWine', 'salatnik', 'ladle'] as const;
export const FINDS = ['badge', 'earring', 'phone', 'keys', 'glove', 'tie', 'shoe', 'beard', 'mic', 'polaroid', 'glasses', 'flashdrive', 'contract', 'toupee', 'plushBull', 'calculator'] as const;
export type Look = (typeof FOOD)[number] | (typeof TRASH)[number] | (typeof DISHES)[number] | (typeof FINDS)[number];
export const STAINS = ['wine', 'coffee', 'tea', 'beet', 'mayo', 'ketchup', 'champagne', 'grease', 'footprint', 'handprint', 'confetti', 'wax', 'kiss', 'slush', 'marker', 'glitter', 'soot', 'crumbs'] as const;
export type StainKind = (typeof STAINS)[number];
/** Шедевры абсурда и число стадий разбора (стадия 0 — как нашли, последняя — чисто). */
export const PIECES = {
  /** Ёлка стоит в раковине «чтобы не засохла», корни-гирлянда в сливе. */
  treeInSink: 3,
  /** Правый холодильник замотан скотчем, маркером: «ОН ЗНАЕТ». */
  tapedFridge: 3,
  /** Чайник полон оливье. */
  olivierKettle: 3,
  /** Снеговик из пюре в морозилке, нос-морковь, крышка-цилиндр. */
  pureeSnowman: 3,
  /** Букет ромашек растёт из кофемашины. */
  flowerCoffee: 3,
  /** Микроволновка-дискотека: диско-шар внутри, крутится. */
  discoMicro: 3,
  /** Трон из стульев на столе, корона из вилок. */
  chairThrone: 4,
  /** Селёдка под шубой в принтере, лоток выдаёт свекольные копии. */
  shubaPrinter: 4,
  /** Борода Деда Мороза вмёрзла в морозилку. */
  frozenBeard: 3,
  /** Лампа над столом обмотана сосисками, как гирляндой. */
  sausageLamp: 3,
  /** На столе макет офиса из еды, человечки из мандаринов сидят за столами-крекерами. */
  foodOffice: 3,
  /** Все кружки кухни сложены в пирамиду, наверху трудовая книжка. */
  mugPyramid: 4,
} as const;
export type PieceId = keyof typeof PIECES;
export const TOOLS = ['hand', 'sponge', 'scraper', 'mop', 'plunger', 'bag'] as const;
export type Tool = (typeof TOOLS)[number];
