// Общий язык игры: без three и DOM, чтобы правила проверялись в node. Меняет только ведущий.
import type { FridgeId, SpotId, ZoneId } from '../core/layout';
import type { Look, PieceId, StainKind, Tool } from '../core/looks';
export type { FridgeId, SpotId, ZoneId, Look, PieceId, StainKind, Tool };
/** boss — директор, buh — бухгалтер, admin — сисадмин, hr, sales — продажник, design — дизайнер-веган, law — юрист, intern — стажёр;
 * you — игрок (новенький), zina — уборщица, serega — тот самый из 2011 года. */
export type PersonId = 'boss' | 'buh' | 'admin' | 'hr' | 'sales' | 'design' | 'law' | 'intern' | 'you' | 'zina' | 'serega';
export type Act = 'idle' | 'talk' | 'phone' | 'eat' | 'drink' | 'type' | 'reach' | 'wash' | 'wave' | 'laugh' | 'shrug' | 'angry' | 'faint' | 'sniff' | 'dance' | 'sing' | 'mop' | 'carry' | 'hide' | 'point' | 'toast';
export type Mood = 'ok' | 'happy' | 'angry' | 'sick' | 'shock' | 'sad' | 'love';
export interface Person { id: PersonId; name: string; job: string; /** одна строка характера */ about: string }

// ───────── ОБЕД ─────────
export type Tag = 'fish' | 'meat' | 'vegan' | 'sweet' | 'dairy' | 'drink' | 'soup' | 'salad' | 'bread' | 'fruit' | 'holiday' | 'ancient' | 'alive' | 'metal' | 'egg' | 'spicy' | 'baby' | 'raw' | 'medicine' | 'sauce';
/** Предмет в холодильнике. */
export interface Thing {
  uid: number;
  name: string;
  look: Look;
  owner: PersonId | 'all' | 'nobody';
  /** Наклейка на контейнере (видна в 3D, до 14 знаков) и записка (видна в карточке; может быть длинной). */
  label?: string;
  note?: string;
  /** 100 свежее свежего … 0 археология. Игрок узнаёт, когда понюхает. */
  fresh: number;
  sniffed: boolean;
  /** Что сказал нос: показывается после «понюхать». */
  nose: string;
  tags: Tag[];
  /** Сытость 0..45. */
  food: number;
  temp: 'cold' | 'warm' | 'hot' | 'boom';
  at: { fridge: FridgeId; shelf: number; col: number; depth: number; wide: 1 | 2 | 3 } | 'tray' | 'aside' | 'micro' | 'gone';
  /** Этикетку можно снять и поменять с другой такой же ёмкостью (одинаковый look). */
  swappable?: boolean;
  tint?: number;
}
export type StatId = 'food' | 'smell' | 'sus' | 'karma';
export interface Note { by: string; text: string; style: 'sticky' | 'sheet' | 'scrap' }
export interface Choice { id: string; text: string; /** подпись мелко: цена, риск */ hint?: string; off?: boolean }
export interface Situation { id: string; who?: PersonId; title: string; text: string; choices: Choice[] }
export type Cue = 'laugh' | 'gasp' | 'door' | 'phone' | 'alarm' | 'boom' | 'ding' | 'crunch' | 'splash' | 'paper' | 'coins' | 'burp' | 'tada' | 'bad' | 'good' | 'heartbeat';
/** Что показать игроку: сцена проигрывает по порядку. Правила меняют состояние сразу, показ идёт следом. */
export type Beat =
  | { k: 'narr'; text: string }
  | { k: 'say'; who: PersonId; text: string; mood?: Mood }
  | { k: 'come'; who: PersonId; to: SpotId; act?: Act }
  | { k: 'leave'; who: PersonId }
  | { k: 'act'; who: PersonId; act: Act; mood?: Mood; sec?: number }
  | { k: 'stat'; id: StatId; d: number; why?: string }
  | { k: 'move'; uid: number }
  | { k: 'note'; note: Note }
  | { k: 'cue'; id: Cue }
  | { k: 'coffee' } | { k: 'sink' } | { k: 'micro'; min: number; boom?: boolean }
  | { k: 'smell'; kind: 'fish' | 'burnt' | 'popcorn' | 'rot' }
  | { k: 'ask'; s: Situation }
  | { k: 'over' };
export interface LunchState {
  seed: number;
  /** Минуты с 13:00, 0..60. */
  time: number;
  stats: Record<StatId, number>;
  things: Thing[];
  /** Кто сейчас на кухне (кроме игрока) и где. */
  here: { who: PersonId; at: SpotId }[];
  coffee: { beans: number; milk: number; cups: number; tray: number };
  sink: { clog: number };
  /** Сколько ещё минут ревёт кофемашина: под шум никто не слышит. */
  noise: number;
  board: Note[];
  asking: Situation | null;
  over: boolean;
  /** Следы для уборки: идентификаторы, понятные makeParty. */
  traces: string[];
}
export interface Award { id: string; title: string; text: string; /** насколько редкая, 1..3 */ rare: 1 | 2 | 3 }
export interface LunchResult {
  seed: number;
  /** Название съеденного обеда: «Оливье отчаяния». */
  dish: string;
  /** Едкая рецензия на обед, одна-две фразы. */
  review: string;
  award: Award;
  stats: Record<StatId, number>;
  /** Последствия по людям для общего фото. */
  photo: { who: PersonId; mood: Mood; text: string; /** предмет в руках */ look?: Look }[];
  /** Что стряслось, хронология. */
  log: { time: string; text: string }[];
  traces: string[];
}
export interface Can { ok: boolean; why?: string; /** минут */ cost?: number; /** заметят ли */ seen?: boolean }
/** Правила обеда. Все методы синхронные: меняют state и возвращают показ. Случай — только от seed. */
export interface Lunch {
  state: LunchState;
  open(): Beat[];
  /** Можно ли; ui показывает причину и цену. */
  can(a: LunchAction): Can;
  do(a: LunchAction): Beat[];
  /** Прогноз блюда по подносу: название меняется на глазах. */
  dish(): { name: string; food: number; danger: string | null };
  result(): LunchResult;
}
export type LunchAction =
  | { a: 'sniff'; uid: number }
  /** Отодвинуть на столешницу, чтобы добраться до дальнего. */
  | { a: 'aside'; uid: number }
  /** Вернуть отодвинутое на место. */
  | { a: 'tidy' }
  | { a: 'take'; uid: number } | { a: 'put'; uid: number }
  | { a: 'heat'; uid: number; min: 1 | 3 | 6 }
  | { a: 'swap'; uid: number; with: number }
  | { a: 'coffee'; drink: 'black' | 'latte' } | { a: 'refill'; what: 'beans' | 'milk' | 'cups' | 'tray' }
  | { a: 'plunge' } | { a: 'pour'; uid: number } | { a: 'washmug' }
  | { a: 'write'; id: string }
  | { a: 'wait' }
  | { a: 'choose'; id: string }
  | { a: 'eat' };

// ───────── УБОРКА ─────────
interface Bit { uid: number; zone: ZoneId; /** 0..1 на поверхности */ u: number; v: number; /** какое событие вечера оставило */ ev: number }
export type Mess =
  | (Bit & { k: 'trash'; look: Look; rot: number; tint?: number })
  /** Посуда: в раковину и мыть. */
  | (Bit & { k: 'dish'; look: Look; rot: number })
  /** Пятно: размеры в метрах; hard 1 губка, 2 губка с нажимом, 3 только скребок. */
  | (Bit & { k: 'stain'; stain: StainKind; w: number; h: number; hard: 1 | 2 | 3; seed: number; text?: string })
  /** Потерянная вещь: кому вернуть; good — правильные ответы, joke — что говорит находка. */
  | (Bit & { k: 'find'; look: Look; rot: number; name: string; text: string; owner: PersonId; choices: PersonId[]; right: string; wrong: string });
/** Поломка: узел кухни и инструмент. */
export interface Chore { id: 'sink' | 'coffee' | 'micro' | 'fridge' | 'mugs' | 'cassette'; text: string; done: string; ev: number }
export interface PieceStep { tool: Tool; text: string; done: string }
export interface PartyEvent { time: string; title: string; /** что случилось, 1–3 фразы */ text: string; who: PersonId[]; at: SpotId[]; act: Act[]; mood: Mood }
export interface Party {
  seed: number;
  /** Код вечера для друзей, 6 знаков: по нему вечер повторяется в точности. */
  code: string;
  title: string;
  guests: PersonId[];
  events: PartyEvent[];
  mess: Mess[];
  chores: Chore[];
  /** Шедевр абсурда: один на вечер. */
  piece: { id: PieceId; title: string; intro: string; ev: number; steps: PieceStep[] };
  /** Реплики Зины по ходу дела. */
  zina: { start: string; half: string; last: string; end: string; idle: string[] };
  /** Записка Серёги, если до неё ещё не добрались в обед. */
  serega: boolean;
}
