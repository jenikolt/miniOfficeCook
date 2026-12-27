// Двенадцать шедевров абсурда: предыстория, как их нашла Зина и как разобрать.
import type { Masterpiece } from '../rules/night';

export const MASTERPIECES: Masterpiece[] = [
  {
    id: 'treeInSink', title: 'Ёлка в раковине', block: ['sinkIn'], noChore: 'sink',
    intro: 'Ёлка стоит в раковине, гирлянда уходит в слив. Рядом лейка. Дерево спасали, и оно это пережило.',
    steps: [
      { tool: 'hand', text: 'Вытянуть гирлянду из слива', done: 'Лампочка в сифоне горела. Там теперь скучно.' },
      { tool: 'hand', text: 'Вынуть ёлку и отнести на место', done: 'Стой тут. Воды дам. Как человеку, в стакан.' },
    ],
    event: {
      id: 'p:tree', needs: 'treeHurt', ph: 9, who: ['design', 'intern'], at: ['sink', 'kettle'], act: ['carry', 'wash'], mood: 'love', title: 'Спасение ёлки',
      text: () => 'После танго ёлка осыпалась. Мира сказала: «Она хочет пить». Дерево поставили в раковину, корней не нашли и пустили в слив гирлянду.',
      mess: ['tinsel@counterL', 'mugTea@counterR', '~slush@floor', '~footprint@floor', '~glitter@counterL'], finds: ['glove', 'earring'],
    },
  },
  {
    id: 'tapedFridge', title: '«ОН ЗНАЕТ»', block: ['fridgeRDoor'], noChore: 'fridge',
    intro: 'Правый холодильник замотан скотчем. Чеснок, соль на полу и надпись «ОН ЗНАЕТ». Изнутри вежливо молчат.',
    steps: [
      { tool: 'hand', text: 'Размотать скотч', done: 'Сорок метров. Не пожалели. Боялись качественно.' },
      { tool: 'sponge', text: 'Оттереть «ОН ЗНАЕТ»', done: 'Конечно, знает. Он тут с открытия.' },
    ],
    event: {
      id: 'p:tape', needs: 'knock', ph: 9, who: ['intern', 'admin'], at: ['fridgeR', 'queue1'], act: ['carry', 'hide'], mood: 'shock', title: 'Меры приняты',
      text: () => 'Холодильник постучал ещё раз, уже по имени. Костик принёс скотч, Гена — чеснок. Написали предупреждение и попрощались на «вы».',
      mess: ['paperBall@floor*2', 'cupPaper@fridgeTop', '~marker@backsplash:НЕ БУДИТЬ', '~crumbs@floor', '~footprint@floor'], finds: ['flash', 'badge'],
    },
  },
  {
    id: 'olivierKettle', title: 'Чайник оливье', block: [],
    intro: 'Чайник полон оливье. Из носика выглядывает горошек. Кнопка нажата: его пытались подогреть.',
    steps: [
      { tool: 'hand', text: 'Выгрести салат из чайника', done: 'Полтора литра. По шкале — ровно до «макс».' },
      { tool: 'sponge', text: 'Отмыть чайник внутри', done: 'Накипи нет. Майонез — средство, оказывается.' },
    ],
    event: {
      id: 'p:kettle', needs: 'noDishes', ph: 8, who: ['law', 'sales'], at: ['kettle', 'sink'], act: ['carry', 'laugh'], mood: 'happy', title: 'Последняя чистая ёмкость',
      text: () => 'Салат остался, посуда кончилась. Эдуард Маркович огляделся: чистым был только чайник. «Крышка есть, носик есть. Юридически это салатник».',
      mess: ['salatnik@counterL', 'forkSteel@counterR', 'ladle@table', '~mayo@counterR', '~mayo@backsplash', '~mayo@floor'], finds: ['contract', 'glasses'],
    },
  },
  {
    id: 'pureeSnowman', title: 'Снеговик из пюре', block: ['freezer'],
    intro: 'В морозилке стоит снеговик. Из пюре, нос морковный, вместо цилиндра крышка. Смотрит так, будто ждал.',
    steps: [
      { tool: 'hand', text: 'Попросить снеговика выйти', done: 'Морковку съем. Он был не против.' },
      { tool: 'scraper', text: 'Соскрести пюре со дна', done: 'Комков нет. Тамара Ильинична толчёт на совесть.' },
    ],
    event: {
      id: 'p:snowman', needs: 'puree', ph: 8, who: ['buh', 'intern'], at: ['fridgeR', 'queue1'], act: ['reach', 'laugh'], mood: 'love', title: 'Куда девать пюре',
      text: () => 'Пюре не кончалось. За окном не лепился снег: минус семь. Тамара Ильинична посмотрела на ведро, потом на Костика. Они поняли друг друга.',
      mess: ['platePaper@floor', 'ladle@counterL', '~mayo@fridgeRDoor', '~mayo@floor', '~handprint@fridgeRDoor'], finds: ['calc', 'glove'],
    },
  },
  {
    id: 'flowerCoffee', title: 'Клумба «Арабика»', block: [], noChore: 'coffee',
    intro: 'Из кофемашины растут ромашки. Букет торчит в бункере для зёрен, корни вышли через носик. На табло: «Готово».',
    steps: [
      { tool: 'hand', text: 'Достать букет из бункера', done: 'Свежие. Ещё бы, на двойном эспрессо.' },
      { tool: 'sponge', text: 'Протереть машину от лепестков', done: 'Любит, не любит. Любит. С молоком.' },
    ],
    event: {
      id: 'p:flowers', needs: 'flowers', ph: 7, who: ['design', 'admin'], at: ['coffee', 'kettle'], act: ['carry', 'shrug'], mood: 'love', title: 'Ромашкам нужен дом',
      text: () => 'Ваза занята, ромашки вянут. Мира нашла место, где тепло, влажно и пахнет землёй. Гена нажал «полить». Кофемашина сварила как умела.',
      mess: ['coffeePod@counterR*2', 'cupPaper@table', '~coffee@counterR', '~coffee@floor', '~coffee@backsplash'], finds: ['earring', 'flash'],
    },
  },
  {
    id: 'discoMicro', title: 'Диско-микроволновка', block: ['microIn'], noChore: 'micro',
    intro: 'В микроволновке крутится диско-шар. На крыше огурец в наушниках. Таймер стоит на «ещё 99 минут».',
    steps: [
      { tool: 'hand', text: 'Снять диджея и достать шар', done: 'Огурец отработал честно. Пусть лежит.' },
      { tool: 'sponge', text: 'Стереть блёстки внутри', done: 'Теперь суп будет без зайчиков.' },
    ],
    event: {
      id: 'p:disco', needs: 'dark', ph: 7, who: ['admin', 'sales'], at: ['micro', 'queue2'], act: ['point', 'dance'], mood: 'happy', title: 'Светила только она',
      text: () => 'Гена починил одну розетку из шести, и в ней стояла микроволновка. Артур положил внутрь шар с ёлки. Танцевали три минуты, потом дзинь, потом ещё три.',
      mess: ['can@counterL', 'bottleJuice@floor', 'tinsel@counterL', '~glitter@floor', '~glitter@counterL', '~champagne@floor'], finds: ['phone', 'flash'],
    },
  },
  {
    id: 'chairThrone', title: 'Трон', block: ['table'],
    intro: 'На столе трон из стульев. Подушка, ковровая дорожка, корона из вилок. Вот куда делись вилки.',
    steps: [
      { tool: 'hand', text: 'Снять корону из вилок', done: 'Десять вилок. А говорили, одна.' },
      { tool: 'hand', text: 'Разобрать трон по стульям', done: 'Власть сложена. Спинками к стене.' },
      { tool: 'sponge', text: 'Протереть стол после монарха', done: 'Следы величия, сорок третий размер.' },
    ],
    event: {
      id: 'p:throne', needs: 'bet', ph: 7, who: ['boss', 'sales'], at: ['center', 'tree'], act: ['toast', 'point'], mood: 'happy', title: 'Король отдела',
      text: () => 'Конкурс выиграл Виктор Палыч: у остальных кончились шарики. Трон сложили на столе, корону — из вилок. Правил сорок минут. Отменил понедельники.',
      mess: ['partyHat@floor', 'streamer@floorFront*2', 'bottleChampagne@floor', '~confetti@floor', '~wine@floorFront', '~footprint@floorFront'], finds: ['tie', 'shoe', 'toupee'],
    },
  },
  {
    id: 'shubaPrinter', title: 'Шуба в принтере', block: ['printerTop'], noChore: 'cassette',
    intro: 'Под крышкой принтера лежит селёдка под шубой. В лотке копии, свекольные, двусторонние. Качество хорошее.',
    steps: [
      { tool: 'hand', text: 'Вынуть селёдку', done: 'Выходи. Тебя уже все видели.' },
      { tool: 'hand', text: 'Собрать свекольные копии', done: 'Одну оставлю. Вышла как живая.' },
      { tool: 'sponge', text: 'Отмыть стекло сканера', done: 'Стекло чистое. Запах останется до отчёта.' },
    ],
    event: {
      id: 'p:shuba', needs: 'printerOn', ph: 7, who: ['buh', 'sales'], at: ['printer', 'aisle'], act: ['carry', 'laugh'], mood: 'happy', title: 'Рецепт в трёх экземплярах',
      text: () => 'Артур попросил рецепт шубы. Тамара Ильинична не доверяет словам: понесла показывать оригинал. «Вот тебе копия. С двух сторон, чтобы видел слои».',
      mess: ['paperBall@officeFloor*2', 'forkPlastic@desk1', 'plateDirty@desk0', '~beet@officeFloor*2', '~beet@partition', '~mayo@officeFloor'], finds: ['calc', 'phone'],
    },
  },
  {
    id: 'frozenBeard', title: 'Борода во льдах', block: ['freezer'],
    intro: 'В морозилку вмёрзла борода Деда Мороза. Деда нет. Дверца не закрывается, пол под ней подтаял.',
    steps: [
      { tool: 'scraper', text: 'Сколоть лёд', done: 'Аккуратно. Вдруг он всё-таки там.' },
      { tool: 'hand', text: 'Освободить бороду', done: 'Просохнет — и на батарею. До следующего деда.' },
    ],
    event: {
      id: 'p:beard', needs: 'beard', ph: 8, who: ['law', 'hr'], at: ['fridgeR', 'queue1'], act: ['reach', 'laugh'], mood: 'shock', title: 'Дедушка остывает',
      text: () => 'Деду Морозу стало жарко, и он сунул голову в морозилку. На минуту. Алёна заговорила про адаптацию. Вышел Эдуард Маркович уже без бороды.',
      mess: ['giftWrap@floor', 'candyWrap@floor*2', 'glassWine@fridgeTop', '~slush@floor*2', '~handprint@fridgeRDoor'], finds: ['glasses', 'earring', 'contract'],
    },
  },
  {
    id: 'sausageLamp', title: 'Сосиски накаливания', block: [],
    intro: 'Лампа над столом обмотана сосисками. Висят красиво, фестонами. Пахнет праздником и немного проводкой.',
    steps: [
      { tool: 'hand', text: 'Снять гирлянду из сосисок', done: 'Три метра. Остальные одиннадцать, значит, съели.' },
      { tool: 'sponge', text: 'Протереть абажур', done: 'Светит как раньше. Но уже не так аппетитно.' },
    ],
    event: {
      id: 'p:lamp', needs: 'sausages', ph: 7, who: ['sales', 'design'], at: ['seat2', 'seat1'], act: ['reach', 'shrug'], mood: 'happy', title: 'Гирлянда из контракта',
      text: () => 'Три метра сосисок не доели. Артур повесил их на лампу: и украшение, и подогрев. Мира отвернулась, потом вернулась и поправила симметрию.',
      mess: ['plateDirty@table', 'forkPlastic@table*2', 'napkin@floorFront', '~grease@table*2', '~ketchup@table', '~grease@floorFront'], finds: ['phone', 'earring'],
    },
  },
  {
    id: 'foodOffice', title: 'Офис в натуральную вкусность', block: ['table'],
    intro: 'На столе макет офиса. Полы из крекеров, стены из сыра, за столами мандарины с лицами. Один у холодильника. Похож.',
    steps: [
      { tool: 'hand', text: 'Отпустить мандарины домой', done: 'Рабочий день окончен. Идите, мои хорошие.' },
      { tool: 'sponge', text: 'Смести крекерный пол', done: 'Чистый стол. Офис переехал. В меня: сыр был хороший.' },
    ],
    event: {
      id: 'p:office', needs: 'plans', ph: 6, who: ['boss', 'design'], at: ['seat1', 'seat2'], act: ['point', 'reach'], mood: 'love', title: 'План на 2017 год, съедобный',
      text: () => 'Никто не запомнил план развития. Виктор Палыч показал на крекерах, Мира добавила стены из сыра. Каждому досталось по мандарину с его лицом.',
      mess: ['peel@floorFront*2', 'peel@floor', 'forkPlastic@floor', '~crumbs@floor', '~crumbs@floorFront', '~mayo@floorFront'], finds: ['tie', 'contract', 'toupee'],
    },
  },
  {
    id: 'mugPyramid', title: 'Памятник карьере', block: ['table'], noChore: 'mugs',
    intro: 'Все кружки кухни сложены в пирамиду. Наверху трудовая книжка, колпачок и свечка. Дышать рядом не стоит.',
    steps: [
      { tool: 'hand', text: 'Снять трудовую книжку', done: 'Запись первая: «Принят». Ниже пятно. Поздравляю.' },
      { tool: 'hand', text: 'Разобрать пирамиду', done: 'Ни одна не разбилась. Строили трезвые. Значит, Мира.' },
      { tool: 'sponge', text: 'Стереть круги от кружек', done: 'Тридцать шесть кругов. Как будто годовые.' },
    ],
    event: {
      id: 'p:mugs', needs: 'hired', ph: 7, who: ['intern', 'design'], at: ['seat2', 'seat3'], act: ['reach', 'point'], mood: 'love', title: 'Ступени роста',
      text: () => 'Костик спросил, как растут в компании. Мира показала на кружках. Тридцать шесть штук, книжку — на самый верх. Он три раза ходил смотреть.',
      mess: ['mugTea@sill', 'mugTea@counterR', 'candyWrap@floorFront*2', 'cork@floor', '~tea@floor', '~tea@floorFront', '~wax@floorFront'], finds: ['badge', 'earring'],
    },
  },
];
