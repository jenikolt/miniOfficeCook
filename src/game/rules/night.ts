// Язык, на котором записаны события вечера. Следы — короткими строками:
//   'cupPlastic@table*3'      мусор или посуда: что@где*сколько
//   '~wine@table'             пятно обычного размера
//   '~marker@partition:ТЕКСТ' надпись маркером
import type { Act, Chore, Look, Mood, PersonId, PieceId, PieceStep, SpotId, ZoneId } from '../schema';

export type Fact = 'noCups' | 'flowers' | 'dark' | 'plans' | 'loud' | 'treeHurt' | 'beard' | 'bet' | 'puree' | 'sausages' | 'printerOn' | 'hired' | 'courier' | 'smoke' | 'outside' | 'glitter' | 'fortune' | 'noDishes' | 'knock';
/** Подстановки: случайные гости и детали вечера. */
export interface Roles { a: string; b: string; song: string; prize: string; toy: string }
export interface NightEvent {
  id: string;
  /** Без чего этого не случилось бы. */
  needs?: Fact;
  gives?: Fact;
  /** Примерное место в вечере, 1–9. */
  ph: number;
  who: PersonId[];
  /** Сколько ещё случайных гостей участвует (станут a и b). */
  more?: 1 | 2;
  at: SpotId[];
  act: Act[];
  mood: Mood;
  title: string;
  text: (r: Roles) => string;
  mess: string[];
  chore?: Chore['id'];
  finds?: string[];
}
export interface Masterpiece {
  id: PieceId;
  event: NightEvent;
  title: string;
  intro: string;
  steps: PieceStep[];
  /** Зоны, занятые самим шедевром: туда ничего не кладём. */
  block: ZoneId[];
  /** Поломка, которая с ним не уживается. */
  noChore?: Chore['id'];
}
export interface FindDef { id: string; look: Look; owner: PersonId; name: string; text: string; right: string; wrong: string; zones: ZoneId[] }
