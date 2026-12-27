// Что сейчас делать в обеде. Чистая функция от правил: её читают панель, метки, рука-подсказка и проверка новичка.
// Ничего не запрещает: советует один следующий шаг, остальное остаётся доступным.
import type { FridgeId } from '../../core/layout';
import type { Lunch, Tag, Thing } from '../schema';
export type LunchStep = 'take' | 'heat' | 'eat';
export interface LunchTip {
  step: LunchStep;
  /** К какой станции идти. */
  go: 'fridgeL' | 'fridgeR' | 'micro' | 'table';
  /** Что взять или согреть. */
  uid?: number;
  /** Повелительно: заголовок листа на кухне. */
  title: string;
  /** Подпись кнопки. */
  btn: string;
  /** Развилка, о которой стоит сказать. */
  note?: string;
}
/** Сытости, с которой обед уже считается обедом. */
export const ENOUGH = 50;
const SIDE: Record<FridgeId, 'fridgeL' | 'fridgeR'> = { left: 'fridgeL', right: 'fridgeR' };
const ODD: Tag[] = ['alive', 'ancient', 'medicine', 'metal'],
  LOUD: Tag[] = ['fish', 'egg', 'metal', 'ancient', 'alive'];
const has = (t: Thing, l: Tag[]) => t.tags.some(x => l.includes(x));
export const trayOf = (l: Lunch) => l.state.things.filter(t => t.at === 'tray');
/** Не чужое: взять можно без последствий. */
export const isFree = (t: Thing) => t.owner === 'all' || t.owner === 'you' || t.owner === 'nobody';
/** Меньше — это приправа, ради неё к полке не зовём. */
const MEAL = 10;
/** Что можно посоветовать новичку из холодильников: ничьё, доступное, не странное; самое сытное первым. */
export function offers(l: Lunch): Thing[] {
  return l.state.things
    .filter(t => typeof t.at === 'object' && isFree(t) && t.food > 0 && !has(t, ODD) && !(t.sniffed && t.fresh < 40) && l.can({ a: 'take', uid: t.uid }).ok)
    .sort((a, b) => b.food - a.food);
}
/** Что стоит согреть: горячее суп и мясо сытнее, а громкого и пахучего не советуем. */
const toHeat = (l: Lunch) => trayOf(l).find(t => t.temp === 'cold' && t.tags.some(x => x === 'soup' || x === 'meat') && !has(t, LOUD) && l.can({ a: 'heat', uid: t.uid, min: 3 }).ok);
export function lunchTip(l: Lunch, at: string): LunchTip {
  const tray = trayOf(l),
    n = tray.length,
    time = l.state.time,
    all = offers(l),
    meals = all.filter(t => t.food >= MEAL),
    list = meals.length || n ? meals : all,
    short = l.dish().food < ENOUGH && n < 4 && time < 50;
  if ((!n || short) && list.length) {
    const side = (t: Thing) => SIDE[(t.at as { fridge: FridgeId }).fridge],
      here = list.find(t => side(t) === at) ?? list.find(t => side(t) === 'fridgeL') ?? list[0],
      go = side(here);
    return { step: 'take', go, uid: here.uid, title: n ? 'Возьми ещё что-нибудь' : 'Набери еды в холодильниках', btn: go === 'fridgeL' ? 'Открыть левый холодильник' : 'Открыть правый холодильник' };
  }
  const cold = time < 52 && !tray.some(t => t.temp !== 'cold') ? toHeat(l) : undefined;
  if (cold) return { step: 'heat', go: 'micro', uid: cold.uid, title: 'Согрей обед: горячее сытнее', btn: 'К микроволновке' };
  const poor = n > 0 && l.dish().food < ENOUGH && n < 4 && time < 50;
  return { step: 'eat', go: 'table', ...(poor ? { note: 'Ничьей сытной еды больше нет. Можно съесть это или рискнуть и взять чужое, пока никто не смотрит.' } : {}), title: n ? 'Садись за стол и ешь' : 'Обедать придётся тем, что есть', btn: 'К столу' };
}
/** Дорожка: взять, согреть, съесть. */
export function lunchTrail(l: Lunch, tip: LunchTip, eaten = false) {
  const order: LunchStep[] = ['take', 'heat', 'eat'],
    now = eaten ? 3 : order.indexOf(tip.step),
    warm = trayOf(l).some(t => t.temp !== 'cold'),
    left = Math.max(0, 60 - Math.round(l.state.time));
  return {
    goal: eaten ? 'Обед съеден. Осталось досидеть до 14:00' : `Пообедай до 14:00. Осталось ${left} мин`,
    steps: (['Взять еду', 'Согреть', 'Съесть'] as const).map((name, i) => ({ name, state: i === now ? ('now' as const) : i > now ? ('todo' as const) : i === 1 && !warm ? ('skip' as const) : ('done' as const) })),
  };
}
/** Приговор носа одним словом. */
export function verdict(t: Thing): { text: string; tone: string } {
  if (t.owner === 'serega') return { text: 'Загадочно', tone: '#ffe27a' };
  return t.fresh < 15 ? { text: 'Опасно', tone: '#ff8d80' } : t.fresh < 40 ? { text: 'Сомнительно', tone: '#ffc45c' } : { text: 'Съедобно', tone: '#9be08a' };
}
