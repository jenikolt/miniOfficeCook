// Что натворили в обед и что из этого дожило до утра. Порядок — важность: в рассказ попадают первые три.
import type { Chore } from '../schema';

export interface Leftover { trace: string[]; text: string; mess: string[]; chore?: Chore['id'] }
export const LEFTOVERS: Leftover[] = [
  { trace: ['seregaComes'], text: 'В девять зашёл Серёга. Молча сел, доел чей-то салат, починил степлер и спросил, почему контейнер не вымыт.', mess: ['plateDirty@counterL', '~slush@floor'] },
  { trace: ['fish'], text: 'Запах рыбы с обеда пришёл раньше гостей и ушёл последним.', mess: ['boneFish@counterL', '~grease@cabinetDoors'] },
  { trace: ['sink'], text: 'Раковина стояла с обеда. К вечеру в ней завёлся уют.', mess: ['~slush@floor'], chore: 'sink' },
  { trace: ['foil', 'egg', 'splash', 'microBoom'], text: 'В микроволновке остался обед. Местами на потолке.', mess: ['~soot@backsplash'], chore: 'micro' },
  { trace: ['burnt'], text: 'Попкорн догорел ещё в два, но все говорили, что пахнет камином.', mess: ['paperBall@counterL', '~soot@cabinetDoors'], chore: 'micro' },
  { trace: ['coffeeEmpty'], text: 'Кофемашина встретила гостей пустой: последний так и не заправил.', mess: ['coffeePod@counterR', '~coffee@counterR'], chore: 'coffee' },
  { trace: ['serega'], text: 'Контейнер Серёги стоял на почётном месте, как переходящий кубок.', mess: ['forkSteel@floorFront', '~grease@table'] },
  { trace: ['swap'], text: 'Этикетки на контейнеры так и не вернули. Двое съели чужое и теперь на «ты».', mess: ['napkin@floor', 'paperBall@floor'] },
  { trace: ['pulse'], text: 'Контейнер с пульсом выходил посмотреть на ёлку. Вёл себя прилично.', mess: ['~footprint@floor', '~mayo@floor'] },
  { trace: ['arkadiy'], text: 'Аркадий сидел во главе стола и медленно прибавлял в весе.', mess: ['~tea@table', 'mugTea@sill'] },
  { trace: ['evac'], text: 'После обеденной эвакуации куртки так и не разобрали. Артур ушёл в двух.', mess: ['~slush@officeFloor', '~footprint@officeFloor'] },
  { trace: ['vase'], text: 'Ромашки с обеда на кофе. Не спали и другим не давали.', mess: ['~coffee@table', 'cupPaper@table'] },
  { trace: ['cakeBite'], text: 'Торт к вечеру снова был ровный. Меньше, но ровный.', mess: ['platePaper@table', '~crumbs@table'] },
  { trace: ['olivierMark'], text: 'Уровень оливье сошёлся с чертой. Вкус — с майонезом.', mess: ['~mayo@table', 'forkPlastic@table'] },
  { trace: ['heir'], text: 'Всё ничейное в холодильнике теперь новенького. Гости спрашивали разрешения и ели.', mess: ['platePaper@floorFront', 'napkin@table'] },
  { trace: ['cork'], text: 'Первую бутылку открыли ещё в обед. Пробку ищут.', mess: ['cork@fridgeTop', '~champagne@floor'] },
  { trace: ['broccoli'], text: 'Кастрюля брокколи от жены директора осталась полной. Её никто не обидел.', mess: ['platePaper@counterL', 'panDirty@counterL'] },
  { trace: ['forkGone'], text: 'Вилку не нашли и к вечеру. Ели линейками.', mess: ['forkPlastic@floor', 'platePaper@table'] },
  { trace: ['feast'], text: 'Бабушкины котлеты доели стоя, по одной, за бабушку.', mess: ['napkin@table', '~grease@table'] },
  { trace: ['musicGena'], text: 'Музыкой заведовал Гена: вентилятор, седьмая минута, все замерли.', mess: ['can@desk1'] },
  { trace: ['musicArtur'], text: 'Музыкой заведовал Артур. Песню теперь знает и кулер.', mess: ['streamer@floorFront'] },
  { trace: ['mugsDirty'], text: 'Чайные стаканы никто не помыл. Традицию сохранили.', mess: ['mugTea@counterR'], chore: 'mugs' },
];
