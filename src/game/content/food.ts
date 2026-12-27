// Каталог еды. fresh — разброс свежести; old — запах, если выпало меньше 40. Этикетка до 14 знаков.
import type { FridgeId, Look, PersonId, Tag } from '../schema';

export interface FoodDef {
  id: string;
  name: string;
  look: Look;
  owner: PersonId | 'all' | 'nobody';
  side: FridgeId;
  label?: string;
  note?: string;
  fresh: [number, number];
  nose: string;
  old?: string;
  tags: Tag[];
  food: number;
  tint?: number;
  /** Каким блюдо приехало из дома; по умолчанию холодное. */
  temp?: 'cold' | 'warm';
}

export const FOODS: FoodDef[] = [
  // ── одинаковые контейнеры: их этикетки меняются местами ──
  { id: 'miraBowl', name: 'Нут с киноа', look: 'boxBlue', owner: 'design', side: 'left', label: 'МИРА', fresh: [80, 98], nose: 'Пахнет правильным выбором. Соли в нём нет.', tags: ['vegan'], food: 18 },
  { id: 'holodetsBox', name: 'Холодец на троих', look: 'boxBlue', owner: 'buh', side: 'left', label: 'Т.И. ХОЛОДЕЦ', fresh: [75, 95], nose: 'Чеснок, хрен и чувство, что дома ждут.', tags: ['meat', 'holiday'], food: 26 },
  { id: 'genaPasta', name: 'Макароны с макаронами', look: 'boxBlue', owner: 'admin', side: 'left', label: 'ГЕНА v2', note: 'v1 в правом холодильнике. Не удалять, вдруг понадобится.', fresh: [45, 80], nose: 'Макароны. Гарнир к ним — тоже макароны.', tags: ['bread'], food: 24 },
  { id: 'bossBroc', name: 'Брокколи на пару', look: 'boxGreen', owner: 'boss', side: 'left', label: 'В.П. ДИЕТА', note: 'Витя, я взвесила. Целую.', fresh: [70, 95], nose: 'Пахнет дисциплиной. Чужой.', tags: ['vegan'], food: 9 },
  { id: 'puree', name: 'Детское пюре с кроликом', look: 'boxGreen', owner: 'hr', side: 'left', label: 'ДЕТСКОЕ', note: 'Это Тимоше в сад! Ему два года, он расстроится.', fresh: [85, 98], nose: 'Нежно. Хочется, чтобы дали ложку и сказали «за маму».', tags: ['baby', 'meat'], food: 16 },
  { id: 'lawSchnitzel', name: 'Шницель с описью', look: 'boxGreen', owner: 'law', side: 'left', label: 'СОБСТВ. Э.М.', note: 'Шницель — 1 шт. Гречка — 212 г. Огурец — 1/2. Вторая половина у меня.', fresh: [75, 95], nose: 'Пахнет котлетной классикой и ответственностью сторон.', tags: ['meat'], food: 32 },
  { id: 'chiliBox', name: 'Рагу «Проверка на прочность»', look: 'boxBlue', owner: 'sales', side: 'left', label: 'АРТУР. ОГОНЬ', fresh: [70, 95], nose: 'Нос говорит «нет» и слезится.', tags: ['meat', 'spicy'], food: 28 },
  { id: 'internRice', name: 'Рис. Просто рис', look: 'boxGreen', owner: 'intern', side: 'left', label: 'костик (можно)', fresh: [60, 90], nose: 'Рис пахнет рисом и надеждой на соус.', tags: ['vegan'], food: 14 },
  { id: 'clearVinegret', name: 'Винегрет', look: 'boxClear', owner: 'buh', side: 'left', label: 'ВИНЕГРЕТ 1/3', note: 'Третий контейнер из трёх. Где два других, я знаю.', fresh: [70, 92], nose: 'Свёкла, укроп, бухгалтерский учёт.', tags: ['salad', 'vegan'], food: 17 },
  { id: 'clearSyrniki', name: 'Сырники, шесть штук', look: 'boxClear', owner: 'hr', side: 'left', label: 'АЛЁНА :)', fresh: [70, 95], nose: 'Ваниль и доброе утро, причём настоящее.', tags: ['sweet', 'dairy'], food: 24 },
  { id: 'clearHummus', name: 'Хумус с морковными палочками', look: 'boxClear', owner: 'design', side: 'left', label: 'мира (2)', fresh: [70, 90], nose: 'Пахнет кунжутом. Палочки обрезаны по сетке.', tags: ['vegan', 'sauce'], food: 13 },
  { id: 'granny', name: 'Обед от бабушки', look: 'boxClear', owner: 'intern', side: 'left', label: 'КОСТЕНЬКЕ', note: 'Тут на шестерых, угости начальника. И шапку. Бабушка.', fresh: [85, 98], nose: 'Котлеты, пюре, укроп. Хочется позвонить домой.', tags: ['meat', 'baby'], food: 42 },
  // ── левый, приличный ──
  { id: 'syrok', name: 'Сырок глазированный', look: 'syrok', owner: 'admin', side: 'left', note: 'Гена. Это не твой, твой был с ванилью.', fresh: [70, 95], nose: 'Творог, шоколад, чужая собственность.', tags: ['sweet', 'dairy'], food: 9 },
  { id: 'cake', name: 'Торт «Годовой баланс»', look: 'cake', owner: 'buh', side: 'left', note: 'Не трогать до 15:00! Бухгалтерия. Срезы сфотографированы.', fresh: [85, 98], nose: 'Сгущёнка, грецкий орех и лёгкий запах ревизии.', tags: ['sweet', 'holiday'], food: 27 },
  { id: 'olivier', name: 'Оливье на корпоратив', look: 'olivier', owner: 'all', side: 'left', note: 'НА ВЕЧЕР! Уровень отмечен маркером.', fresh: [75, 95], nose: 'Пахнет тридцать первым числом. Хотя сегодня тридцатое.', tags: ['salad', 'meat', 'holiday', 'egg'], food: 29 },
  { id: 'shuba', name: 'Селёдка под шубой', look: 'shuba', owner: 'all', side: 'left', note: 'Нижний слой не ворошить, там сюрприз.', fresh: [65, 92], nose: 'Свёкла сверху. Снизу кто-то морской.', tags: ['fish', 'salad', 'holiday'], food: 25 },
  { id: 'holodets', name: 'Холодец «Дрожь»', look: 'holodets', owner: 'all', side: 'left', fresh: [70, 95], nose: 'Чеснок. Вздрагивает, когда хлопает дверь.', tags: ['meat', 'holiday'], food: 23 },
  { id: 'mandarins', name: 'Мандарины', look: 'mandarins', owner: 'all', side: 'left', note: 'По два в руки. Кадры.', fresh: [70, 98], nose: 'Новый год. Весь, целиком.', tags: ['fruit', 'holiday', 'vegan'], food: 11 },
  { id: 'champagne', name: 'Шампанское полусладкое', look: 'champagne', owner: 'all', side: 'left', note: 'До шести вечера это реквизит.', fresh: [90, 99], nose: 'Закрыто. Но ноткой праздника потянуло.', tags: ['drink', 'holiday'], food: 4 },
  { id: 'caviar', name: 'Баночка «Паштет»', look: 'caviar', owner: 'boss', side: 'left', note: 'Паштет. Печёночный. Невкусный. В.П.', fresh: [85, 98], nose: 'Это икра. Паштет в жизни так не блестел.', tags: ['fish', 'holiday'], food: 12 },
  { id: 'sausage', name: 'Полпалки сервелата', look: 'sausage', owner: 'sales', side: 'left', note: 'Остаток по акции. Артур.', fresh: [60, 95], nose: 'Дымок. Срез ровный, как презентация.', tags: ['meat', 'holiday'], food: 21 },
  { id: 'cheese', name: 'Сыр с дырками', look: 'cheese', owner: 'all', side: 'left', fresh: [50, 90], nose: 'Обычный сыр. Дырок больше, чем в понедельник.', old: 'Был обычный. Теперь с характером, хотя покупали без.', tags: ['dairy'], food: 14 },
  { id: 'fishHek', name: 'Хек жареный', look: 'fish', owner: 'buh', side: 'left', note: 'Рыбный день — пятница. Т.И.', fresh: [65, 92], nose: 'Пока холодный — рыба. Греть только с адвокатом.', tags: ['fish'], food: 27 },
  { id: 'fishSalmon', name: 'Горбуша под майонезом', look: 'fish', owner: 'sales', side: 'left', note: 'Лосось! Почти. Артур.', fresh: [60, 90], nose: 'Море, сыр, майонез. Море против.', tags: ['fish', 'sauce'], food: 29 },
  { id: 'cutlets', name: 'Котлеты из дома', look: 'cutlets', owner: 'law', side: 'left', note: 'Четыре (4) штуки. Пересчитаны при свидетеле.', fresh: [75, 95], nose: 'Лук, хлеб, детство. Возражений не имеется.', tags: ['meat'], food: 30 },
  { id: 'chicken', name: 'Курица из ларька', look: 'chicken', owner: 'sales', side: 'left', fresh: [55, 90], nose: 'Пахнет дорогой домой и жирным пакетом.', tags: ['meat'], food: 33 },
  { id: 'eggs', name: 'Яйца варёные, пять штук', look: 'eggs', owner: 'admin', side: 'left', note: 'Одно сырое. Какое — не помню. Гена.', fresh: [55, 90], nose: 'Пока спокойно. Именно что пока.', tags: ['egg'], food: 17 },
  { id: 'yogurt', name: 'Йогурт обезжиренный', look: 'yogurt', owner: 'hr', side: 'left', note: 'Я с понедельника на йогуртах! Алёна', fresh: [60, 95], nose: 'Клубника передавала привет. Приехать не смогла.', tags: ['dairy', 'sweet'], food: 8 },
  { id: 'kefir', name: 'Кефир 1%', look: 'kefir', owner: 'boss', side: 'left', note: 'На ночь.', fresh: [50, 90], nose: 'Кисло, честно, по делу.', old: 'Это уже не кефир, но ещё не сыр. Переходный возраст.', tags: ['dairy', 'drink'], food: 9 },
  { id: 'apple', name: 'Яблоко с наклейкой', look: 'apple', owner: 'design', side: 'left', fresh: [60, 98], nose: 'Яблоко. Наклейка смещена влево, и это кого-то мучает.', tags: ['fruit', 'vegan'], food: 8 },
  { id: 'veganBowl', name: 'Боул с проростками', look: 'veganBowl', owner: 'design', side: 'left', note: 'Оно живое, но не возражает.', fresh: [80, 98], nose: 'Газон после дождя. Хороший газон.', tags: ['vegan', 'salad'], food: 16 },
  { id: 'sandwich', name: 'Бутерброд в фольге', look: 'sandwich', owner: 'intern', side: 'left', note: 'можно взять, если очень надо. к.', fresh: [55, 90], nose: 'Колбаса, масло, электричка в 6:42.', tags: ['bread', 'meat'], food: 20 },
  { id: 'sushi', name: 'Сет «Командный»', look: 'sushi', owner: 'sales', side: 'left', note: 'Для клиента. Клиент не приехал.', fresh: [35, 75], nose: 'Рис, рыба, васаби. Доставка была вчера. Да?', old: 'Рыба уже всё обдумала. Сдачи за вчера не вернут.', tags: ['fish', 'raw', 'spicy'], food: 23 },
  { id: 'candy', name: 'Коробка «Ассорти»', look: 'candyBox', owner: 'hr', side: 'left', note: 'Подарок контрагенту. Уже второй год.', fresh: [55, 90], nose: 'Шоколад. Половина ячеек пахнет воспоминаниями.', tags: ['sweet', 'holiday'], food: 15 },
  { id: 'juice', name: 'Сок томатный', look: 'juice', owner: 'all', side: 'left', fresh: [60, 95], nose: 'Самолёт, ряд 14, место у прохода.', tags: ['drink', 'vegan'], food: 7 },
  { id: 'milk', name: 'Молоко для кофемашины', look: 'milk', owner: 'all', side: 'left', note: 'НЕ ПИТЬ ИЗ ПАКЕТА. Мы видим кромку.', fresh: [60, 95], nose: 'Молоко. Кромка пакета в помаде.', tags: ['dairy', 'drink'], food: 7 },
  { id: 'pie', name: 'Пирог с капустой', look: 'pie', owner: 'all', side: 'left', note: 'Угощайтесь! Правда! Алёна', fresh: [65, 95], nose: 'Тёплый даже холодным.', tags: ['bread', 'vegan'], food: 24 },
  { id: 'soupLaw', name: 'Суп гороховый, нотариальный', look: 'jarSoup', owner: 'law', side: 'left', label: 'Э.М. СУП', note: 'Литр. Уровень по риске. Подпись. Подпись.', fresh: [75, 95], nose: 'Копчёности. И печать, кажется, тоже настоящая.', tags: ['soup', 'meat'], food: 27 },
  { id: 'borsch', name: 'Борщ вчерашний, то есть лучший', look: 'jarSoup', owner: 'buh', side: 'left', label: 'БОРЩ Т.И.', fresh: [80, 98], nose: 'Чеснок, лавровый лист, квартира с коврами.', tags: ['soup', 'meat'], food: 31 },
  { id: 'jam', name: 'Варенье из крыжовника', look: 'jarJam', owner: 'buh', side: 'left', label: 'КРЫЖ. 2015', fresh: [80, 98], nose: 'Дача. Комары. Хорошо.', tags: ['sweet', 'fruit', 'vegan'], food: 10 },
  { id: 'lunchBag', name: 'Пакет «От мамы»', look: 'lunchBag', owner: 'admin', side: 'left', note: 'Гена, тут ВСЁ. Мама.', fresh: [65, 92], nose: 'Курица, огурец, хлеб, яблоко, забота, салфетка.', tags: ['meat', 'bread', 'fruit'], food: 34 },
  { id: 'cakeSlice', name: 'Кусок торта без торта', look: 'cakeSlice', owner: 'nobody', side: 'left', note: 'Это уже лежало. Я ни при чём.', fresh: [55, 85], nose: 'Сгущёнка. И чьё-то волнение.', tags: ['sweet'], food: 16 },
  { id: 'bread', name: 'Бородинский, полбуханки', look: 'bread', owner: 'all', side: 'left', fresh: [45, 90], nose: 'Кориандр. С этим хлебом можно дружить.', tags: ['bread', 'vegan'], food: 15 },
  { id: 'puree2', name: 'Пюрешка фруктовая', look: 'babyPuree', owner: 'hr', side: 'left', note: 'Тимоше. С 4 месяцев. Вам сколько?', fresh: [85, 99], nose: 'Груша. Без сахара, без тревог, без ипотеки.', tags: ['baby', 'sweet', 'fruit'], food: 8 },
  { id: 'cola', name: 'Кола без пузырьков', look: 'cola', owner: 'admin', side: 'left', fresh: [40, 80], nose: 'Сладко и тихо. Газ уволился.', tags: ['drink', 'sweet'], food: 6 },
  // ── правый, археологический ──
  { id: 'genaV1', name: 'Макароны, первая версия', look: 'boxBlue', owner: 'admin', side: 'right', label: 'ГЕНА v1', fresh: [8, 25], nose: 'Держат форму контейнера. Самостоятельно.', tags: ['bread', 'ancient'], food: 14 },
  { id: 'pulse', name: 'Контейнер с пульсом', look: 'boxBlue', owner: 'nobody', side: 'right', label: 'НЕ ОТКРЫВАТЬ', note: 'Кормить по средам.', fresh: [0, 4], nose: 'Нюхаешь его. Он нюхает в ответ.', tags: ['alive', 'ancient'], food: 12 },
  { id: 'greenBox', name: 'Бывшая гречка', look: 'boxGreen', owner: 'nobody', side: 'right', label: 'ОКТЯБРЬ', note: 'Год не указан.', fresh: [2, 15], nose: 'Лес после дождя. В гречке. На третьем этаже.', tags: ['ancient', 'vegan'], food: 11 },
  { id: 'mossBox', name: 'Салат «Заповедник»', look: 'boxClear', owner: 'nobody', side: 'right', label: 'ФЛОРА', fresh: [1, 10], nose: 'Свежо. Слишком свежо: там что-то растёт.', tags: ['alive', 'salad', 'ancient'], food: 9 },
  { id: 'legalBox', name: 'Вещдок в контейнере', look: 'boxClear', owner: 'law', side: 'right', label: 'ВЕЩДОК №2', note: 'Хранить до конца разбирательства. 2014.', fresh: [3, 14], nose: 'Дело о пропавшей тефтеле. Тефтеля найдена.', tags: ['meat', 'ancient'], food: 15 },
  { id: 'icecreamBox', name: 'Ведёрко из-под мороженого', look: 'boxIcecream', owner: 'buh', side: 'right', label: 'ПЛОМБИР', note: 'Там не мороженое. Там никогда не мороженое.', fresh: [55, 85], nose: 'Укроп. Конечно, это укроп.', tags: ['vegan'], food: 6 },
  { id: 'icecreamFat', name: 'Ведёрко «Клубничное»', look: 'boxIcecream', owner: 'nobody', side: 'right', label: 'КЛУБНИЧНОЕ', fresh: [12, 40], nose: 'Сало. С чесноком. Обман, но какой.', tags: ['meat'], food: 25 },
  { id: 'foilBox', name: 'Свёрток в фольге', look: 'boxFoil', owner: 'nobody', side: 'right', label: 'УГАДАЙ', fresh: [15, 60], nose: 'Пахнет фольгой. Молчит как партизан.', tags: ['metal', 'meat'], food: 21 },
  { id: 'foilDuck', name: 'Утка в фольге', look: 'boxFoil', owner: 'boss', side: 'right', label: 'ОТЧЁТЫ', note: 'Отчёты. Не вскрывать. В.П.', fresh: [55, 85], nose: 'Отчёты с яблоками и хрустящей корочкой.', tags: ['metal', 'meat', 'holiday'], food: 38 },
  { id: 'kefirOld', name: 'Кефир, вздутый', look: 'kefir', owner: 'nobody', side: 'right', note: 'Не трясти. Вообще не трогать. Дышать рядом можно.', fresh: [2, 12], nose: 'Сквозь крышку уже пахнет сыром. Крышка держится из уважения.', tags: ['dairy', 'drink', 'ancient', 'alive'], food: 8 },
  { id: 'banana', name: 'Банан-ветеран', look: 'bananaBlack', owner: 'nobody', side: 'right', fresh: [4, 20], nose: 'Ром, бархат, поздняя осень.', tags: ['fruit', 'ancient', 'sweet'], food: 9 },
  { id: 'lemon', name: 'Половинка лимона', look: 'lemon', owner: 'nobody', side: 'right', fresh: [15, 50], nose: 'Ничем. Лимон перешёл в дерево.', tags: ['fruit'], food: 3 },
  { id: 'ketchup', name: 'Кетчуп на дне', look: 'ketchup', owner: 'all', side: 'right', note: 'Там ещё ЕСТЬ. Надо постоять вверх ногами.', fresh: [40, 85], nose: 'Томат и упорство предыдущих поколений.', tags: ['sauce'], food: 3 },
  { id: 'mayo', name: 'Майонез «Провинциал»', look: 'mayo', owner: 'all', side: 'right', fresh: [30, 85], nose: 'Майонез. Срок годности стёрт пальцем.', old: 'Он пожелтел и больше не смотрит в глаза.', tags: ['sauce'], food: 7 },
  { id: 'mustard', name: 'Горчица застывшая', look: 'mustard', owner: 'nobody', side: 'right', fresh: [10, 45], nose: 'Пробивает нос, стену и отдел закупок.', tags: ['sauce', 'spicy'], food: 2 },
  { id: 'pickles', name: 'Огурцы, последний на дне', look: 'jarPickles', owner: 'all', side: 'right', label: 'ОГУРЦЫ', note: 'Последний не брать! Кто возьмёт, тот моет банку.', fresh: [45, 85], nose: 'Смородиновый лист. Огурец плавает один и всё понимает.', tags: ['vegan'], food: 6 },
  { id: 'mystery', name: 'Банка без опознавательных', look: 'jarMystery', owner: 'nobody', side: 'right', label: '???', fresh: [1, 12], nose: 'Крышка не поддаётся. Нос благодарен.', tags: ['ancient'], food: 13 },
  { id: 'kombucha', name: 'Чайный гриб Аркадий', look: 'jarMystery', owner: 'nobody', side: 'right', label: 'АРКАДИЙ', note: 'Он тут с открытия офиса. Здоровайтесь.', fresh: [30, 60], nose: 'Квас, чай, стаж.', tags: ['alive', 'drink'], food: 7 },
  { id: 'dumplings', name: 'Пельмени «Монолит»', look: 'dumplings', owner: 'admin', side: 'right', note: 'Слиплись. Это фича. Г.', fresh: [25, 65], nose: 'Тесто, мясо, вечная мерзлота.', tags: ['meat', 'bread'], food: 32 },
  { id: 'pot', name: 'Кастрюля. Чья — неизвестно', look: 'pot', owner: 'nobody', side: 'right', note: 'Хозяин, отзовись! Ответ другой рукой: «не могу».', fresh: [3, 20], nose: 'Крышку приподнимаешь. Крышку опускаешь.', tags: ['soup', 'ancient', 'metal'], food: 18 },
  { id: 'pizzaBox', name: 'Пицца с прошлого релиза', look: 'pizzaBox', owner: 'admin', side: 'right', note: 'Релиз был в сентябре.', fresh: [8, 30], nose: 'Картон. Пицца теперь тоже картон.', tags: ['bread', 'meat', 'ancient'], food: 24 },
  { id: 'pizzaSlice', name: 'Кусок пиццы без коробки', look: 'pizzaSlice', owner: 'intern', side: 'right', note: 'я его доем. к.', fresh: [30, 70], nose: 'Сыр, картон, студенчество.', tags: ['bread', 'meat'], food: 17 },
  { id: 'herring', name: 'Селёдка в масле', look: 'herring', owner: 'nobody', side: 'right', note: 'Открывали в лифте. Больше не будем.', fresh: [30, 75], nose: 'Селёдка. Теперь и на пальцах, до пятого января.', tags: ['fish'], food: 16 },
  { id: 'noodles', name: 'Лапша быстрая, начатая', look: 'noodles', owner: 'intern', side: 'right', note: 'съел только половину приправы', fresh: [50, 85], nose: 'Порошок со вкусом курицы, которая не приходила.', tags: ['soup', 'bread', 'spicy'], food: 19 },
  { id: 'medicine', name: 'Капли. От чего — стёрлось', look: 'medicine', owner: 'nobody', side: 'right', note: 'По 15 капель. Или лет.', fresh: [20, 60], nose: 'Валерьянка. Кот снизу поднял голову.', tags: ['medicine', 'drink'], food: 1 },
  { id: 'medicine2', name: 'Микстура Тамары Ильиничны', look: 'medicine', owner: 'buh', side: 'right', note: 'В конце квартала — двойную.', fresh: [50, 80], nose: 'Мята, корень, нервы.', tags: ['medicine'], food: 1 },
  { id: 'popcorn', name: 'Попкорн для микроволновки', look: 'popcorn', owner: 'sales', side: 'right', note: '3 минуты. ТРИ. Артур, запиши себе.', fresh: [60, 95], nose: 'Пакет обещает масло. Пакет много чего обещает.', tags: ['raw', 'sweet'], food: 12 },
  { id: 'rawSteak', name: 'Курица сырая, размораживается', look: 'boxFoil', owner: 'hr', side: 'right', label: 'ДОМОЙ!', note: 'Забрать в среду. (Среда была.)', fresh: [15, 45], nose: 'Сырая. Намёк понят.', tags: ['raw', 'meat', 'metal'], food: 20 },
  { id: 'chocOld', name: 'Конфеты с белым налётом', look: 'candyBox', owner: 'nobody', side: 'right', note: 'С 8 Марта! Коллектив', fresh: [10, 35], nose: 'Какао и гвоздики. Неясно, с которого Марта.', tags: ['sweet', 'ancient'], food: 13 },
  { id: 'eggFish', name: 'Банка «Клубника»', look: 'jarJam', owner: 'nobody', side: 'right', label: 'КЛУБНИКА', fresh: [30, 65], nose: 'Аджика. Клубника осталась только в сердце.', tags: ['sauce', 'spicy'], food: 5 },
  { id: 'yogurtOld', name: 'Йогурт выпуклый', look: 'yogurt', owner: 'nobody', side: 'right', note: 'Лежачего не бьют.', fresh: [2, 14], nose: 'Крышка надулась и ждёт извинений.', tags: ['dairy', 'ancient', 'alive'], food: 6 },
  { id: 'soupOld', name: 'Суп из прошлой пятилетки', look: 'jarSoup', owner: 'nobody', side: 'right', label: 'НОЯБРЬ', fresh: [1, 9], nose: 'Слои. Верхний ещё помнит картошку.', tags: ['soup', 'ancient'], food: 15 },
  { id: 'champOld', name: 'Детское шампанское', look: 'champagne', owner: 'nobody', side: 'right', note: 'Остаток с утренника. 2013.', fresh: [20, 50], nose: 'Груша и сменка в мешке.', tags: ['drink', 'sweet', 'baby', 'holiday'], food: 6 },
  { id: 'cheeseOld', name: 'Сыр, который не покупали', look: 'cheese', owner: 'nobody', side: 'right', note: 'Был молоком. Без комментариев.', fresh: [6, 25], nose: 'Носок. Но французский.', tags: ['dairy', 'ancient'], food: 13 },
  { id: 'caviarEgg', name: 'Икра кабачковая', look: 'caviar', owner: 'admin', side: 'right', fresh: [45, 85], nose: 'Кабачок. Скромно, зато без вопросов от директора.', tags: ['vegan', 'sauce'], food: 10 },
  { id: 'sandwichOld', name: 'Бутерброд с историей', look: 'sandwich', owner: 'nobody', side: 'right', note: 'Нашли за полкой. Положили на полку.', fresh: [2, 12], nose: 'Колбаса загнулась и показывает направление на юг.', tags: ['bread', 'meat', 'ancient'], food: 11 },
];

/** Тот самый контейнер: всегда в правом холодильнике у задней стенки. */
export const SEREGA: FoodDef = {
  id: 'serega', name: 'Контейнер Серёги', look: 'seregaBox', owner: 'serega', side: 'right', label: 'СЕРЁГА',
  note: 'Ребят, я ушёл в другую фирму, контейнер забирать лень. Там плов, свежий, угощайтесь! Контейнер хороший, кому надо, берите. Серёга. 14.03.2011',
  fresh: [0, 0], nose: 'Барбарис. Пять лет, а барбарис всё ещё пахнет.', tags: ['meat', 'ancient'], food: 40,
};
