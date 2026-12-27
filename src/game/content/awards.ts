// Грамоты. score — насколько заслужена; берётся лучшая. Веса подобраны прогоном ботов (qa/rules.test.mjs).
import type { Award, StatId, Thing } from '../schema';

export interface Tally {
  stats: Record<StatId, number>;
  tray: Thing[];
  has: (flag: string) => boolean;
  traces: string[];
  stolen: number;
  swaps: number;
  coffees: number;
  notes: number;
  refills: number;
  sniffs: number;
  asides: number;
  waits: number;
  worst: number;
  end: number;
}
export interface AwardDef extends Award { score: (t: Tally) => number }
const n = (b: boolean, k: number) => (b ? k : 0);

export const AWARDS: AwardDef[] = [
  { id: 'serega', title: 'Преемник Серёги', text: 'За то, что дошли до задней стенки. Контейнер переходит победителю.', rare: 3, score: t => n(t.has('ateSerega'), 200) },
  { id: 'digger', title: 'Почётный археолог', text: 'За раскопки на полке, куда не проводили свет.', rare: 2, score: t => n(t.has('foundSerega'), 70) + t.asides * 5 + t.sniffs * 2 },
  { id: 'fish', title: 'Повелитель воздуха', text: 'За рыбу, которую узнали девять кабинетов и один лифт.', rare: 2, score: t => n(t.has('fishMe'), 62) + t.stats.smell * 0.4 },
  { id: 'evac', title: 'За отвагу при проветривании', text: 'Офис стоял на морозе и был един как никогда.', rare: 3, score: t => n(t.traces.includes('evac'), 98) },
  { id: 'swap', title: 'Мастер бесконтактного обмена', text: 'Этикетка — это всего лишь мнение.', rare: 2, score: t => n(t.swaps > 0, 60) + t.swaps * 10 },
  { id: 'mouse', title: 'Офисная мышь года', text: 'Никто ничего не видел. Но все пересчитали котлеты.', rare: 1, score: t => n(t.stolen > 0, 26) + t.stolen * 14 + n(t.stats.sus < 40, 10) },
  { id: 'wanted', title: 'Особые приметы: крошки', text: 'Портрет составлен по показаниям свидетелей. Сходство есть.', rare: 1, score: t => t.stats.sus * 1.05 },
  { id: 'soul', title: 'Душа кухни', text: 'Без вас здесь было бы чище, но холоднее. Впрочем, и чище не было бы.', rare: 1, score: t => t.stats.karma * 0.86 },
  { id: 'plumber', title: 'Рыцарь вантуза', text: 'Вода ушла. Уважение осталось.', rare: 2, score: t => n(t.has('plunged'), 84) },
  { id: 'coffee', title: 'Хранитель зерна', text: 'Взял последний — заправил. Говорят, такого не бывает.', rare: 2, score: t => Math.min(t.refills, 3) * 21 + n(t.refills > 0, 14) + t.coffees * 3 },
  { id: 'detective', title: 'Инспектор крема', text: 'Дело о торте закрыто. Вещественное доказательство съедено.', rare: 3, score: t => n(t.has('detective'), 99) },
  { id: 'syrok', title: 'Утешение за сырок', text: 'Правда найдена, сырок нет. Грамота несладкая, зато ваша.', rare: 2, score: t => n(t.has('syrokSolved'), 78) },
  { id: 'air', title: 'Питается святым духом коллектива', text: 'За час на кухне не съедено ничего, кроме разговоров.', rare: 2, score: t => n(!t.tray.length, 82) + n(t.stats.food < 15, 8) },
  { id: 'iron', title: 'Железный желудок', text: 'Срок годности — это вызов. Вызов принят.', rare: 2, score: t => n(t.tray.length > 0 && t.worst < 15, 57) + t.tray.filter(x => x.fresh < 15).length * 10 },
  { id: 'writer', title: 'Лауреат холодильной прозы', text: 'Печатается на дверце. Магнитов не хватает.', rare: 2, score: t => t.notes * 24 + n(t.notes > 1, 9) },
  { id: 'feast', title: 'Сытость первой степени', text: 'Обед удался. Человек временно недоступен.', rare: 1, score: t => t.stats.food * 0.8 },
  { id: 'fair', title: 'Третий день — и ни одной жалобы', text: 'Своё съедено, чужое цело. Комиссия растеряна.', rare: 1, score: t => n(t.stolen === 0 && t.tray.length > 0 && t.stats.sus < 12, 76) },
  { id: 'watcher', title: 'Наблюдатель от коллектива', text: 'Стоит у окна и знает всё. Показаний не даёт.', rare: 1, score: t => 26 + Math.min(t.waits, 7) * 7 },
];
