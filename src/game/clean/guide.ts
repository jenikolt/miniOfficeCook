// Что сейчас делать в уборке: одно место за раз, внутри места одно дело за раз. Без three: проверяется в node.
import type { PoseId } from '../../core/layout';
import type { Mess } from '../schema';
/** Порядок совета: сначала простое и на виду, раковина после всех мест, где есть посуда. Идти можно в любом. */
export const PLACES: { id: PoseId; name: string; to: string; done: string }[] = [
  { id: 'table', name: 'Стол', to: 'К столу', done: 'Стол чистый' },
  { id: 'floor', name: 'Пол', to: 'Дальше: пол', done: 'По полу можно ходить' },
  { id: 'counter', name: 'Столешница', to: 'Дальше: столешница', done: 'Столешница чистая' },
  { id: 'coffee', name: 'Кофемашина', to: 'Дальше: кофемашина', done: 'Кофемашина готова к январю' },
  { id: 'micro', name: 'Микроволновка', to: 'Дальше: микроволновка', done: 'Микроволновка чистая' },
  { id: 'fridges', name: 'Холодильники', to: 'Дальше: холодильники', done: 'Холодильники блестят' },
  { id: 'freezer', name: 'Морозилка', to: 'Дальше: морозилка', done: 'В морозилке только лёд' },
  { id: 'wall', name: 'Стена у часов', to: 'Дальше: стена у часов', done: 'Стена чистая' },
  { id: 'window', name: 'Окно', to: 'Дальше: окно', done: 'За окном снова утро' },
  { id: 'partition', name: 'Перегородка', to: 'Дальше: перегородка', done: 'Перегородка прозрачная' },
  { id: 'office', name: 'Опенспейс', to: 'Дальше: опенспейс', done: 'В опенспейсе можно работать' },
  { id: 'sink', name: 'Раковина', to: 'Дальше: раковина', done: 'Раковина пустая' },
];
export type JobKind = 'chore' | 'trash' | 'dish' | 'find' | 'stain' | 'wash' | 'piece';
/** Порядок внутри места: поломка мешает остальному, крупное закрывает пятна, главная находка напоследок. */
const ORDER: JobKind[] = ['chore', 'trash', 'dish', 'find', 'wash', 'stain', 'piece'];
export interface Job<T = unknown> {
  k: JobKind;
  place: PoseId;
  ref: T;
}
export const kindOf = (m: Mess, inSink: boolean): JobKind => (m.k === 'dish' && inSink ? 'wash' : m.k);
export interface Plan<T> {
  /** Места, где ещё есть работа, в порядке совета. */
  open: { id: PoseId; n: number }[];
  /** Где стоим или куда идти. */
  place: PoseId | null;
  /** Одно дело здесь; null — место закончено или мы на общем виде. */
  job: Job<T> | null;
  /** Сколько каких дел осталось на этом месте. */
  left: Partial<Record<JobKind, number>>;
}
/** at — поза камеры; jobs — всё, что ещё не сделано. */
export function plan<T>(jobs: Job<T>[], at: PoseId, taken?: T): Plan<T> {
  const open = PLACES.map(p => ({ id: p.id, n: jobs.filter(j => j.place === p.id).length })).filter(p => p.n);
  const here = jobs.filter(j => j.place === at),
    known = PLACES.some(p => p.id === at),
    left: Plan<T>['left'] = {};
  for (const j of here) left[j.k] = (left[j.k] ?? 0) + 1;
  const k = ORDER.find(q => left[q]),
    same = here.filter(j => j.k === k);
  return { open, place: known && here.length ? at : (open[0]?.id ?? null), job: known ? (same.find(j => j.ref === taken) ?? same[0] ?? null) : null, left };
}
export const placeOf = (id: PoseId) => PLACES.find(p => p.id === id);
