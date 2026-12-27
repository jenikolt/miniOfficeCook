// События вечера 30 декабря. Каждое оставляет следы там, где случилось, и даёт повод следующему.
import type { NightEvent } from '../rules/night';

export const NIGHTS: NightEvent[] = [
  // ── с чего всё началось ──
  {
    id: 'cups', gives: 'noCups', ph: 1, who: ['sales'], more: 1, at: ['seat2', 'seat3'], act: ['reach', 'laugh'], mood: 'shock', title: 'Башня из стаканчиков',
    text: r => `Артур на спор построил башню из всех стаканчиков. Сто сорок штук. ${r.a} чихает. Пить стало не из чего.`,
    mess: ['cupPlastic@floor*3', 'cupPlastic@table*2', 'cupPlastic@fridgeTop', 'cupPaper@counterL', '~champagne@floor'], finds: ['phone', 'calc'],
  },
  {
    id: 'fuse', gives: 'dark', ph: 2, who: ['admin', 'buh'], at: ['kettle', 'seat1'], act: ['shrug', 'angry'], mood: 'shock', title: 'Один удлинитель',
    text: () => 'Гена включил в один удлинитель гирлянду, чайник, колонку и обогреватель Тамары Ильиничны. Обогреватель победил. Свет погас.',
    mess: ['candyWrap@counterR*2', 'mugTea@counterR', '~wax@table', '~handprint@cabinetDoors', '~soot@backsplash'], finds: ['flash', 'glasses'],
  },
  {
    id: 'toast', gives: 'plans', ph: 1, who: ['boss'], more: 2, at: ['tree', 'seat0', 'seat1'], act: ['toast', 'eat', 'idle'], mood: 'ok', title: 'Тост на двадцать две минуты',
    text: r => `Виктор Палыч поднял бокал и рассказал план на 2017 год. По кварталам. К третьему кварталу мандарины кончились, а ${r.a} держит бокал двумя руками.`,
    mess: ['peel@table*4', 'glassWine@table', 'peel@floorFront', 'cork@floor', '~champagne@table', '~crumbs@table'], finds: ['tie', 'contract'],
  },
  {
    id: 'karaoke', gives: 'loud', ph: 3, who: ['sales'], more: 2, at: ['center', 'tree', 'seat2'], act: ['sing', 'dance', 'laugh'], mood: 'happy', title: 'Одна песня, двадцать раз',
    text: r => `Артур спел ${r.song}. На бис. Бис попросил он сам. К девятому разу ${r.a} подпевает, к двадцатому — охрана.`,
    mess: ['bottleJuice@floorFront', 'streamer@floorFront*2', 'can@sill', 'napkin@table', '~confetti@floorFront', '~champagne@floorFront'], finds: ['mic', 'phone'],
  },
  {
    id: 'santa', gives: 'beard', ph: 3, who: ['law', 'intern'], at: ['tree', 'center'], act: ['point', 'wave'], mood: 'happy', title: 'Дед Мороз под роспись',
    text: () => 'Дедом Морозом по жребию стал Эдуард Маркович. Подарки выдавал по доверенности. Костик рассказал стих и получил копию с печатью.',
    mess: ['giftWrap@floorFront*2', 'giftWrap@table', 'cracker@floorFront', 'candyWrap@floorFront*2', '~glitter@floorFront', '~slush@floor'], finds: ['contract', 'glasses', 'glove'],
  },
  {
    id: 'contest', gives: 'bet', ph: 4, who: ['hr'], more: 2, at: ['center', 'seat0', 'seat3'], act: ['wave', 'laugh', 'dance'], mood: 'happy', title: 'Конкурс «Король корпоратива»',
    text: r => `Алёна объявила конкурс. ${r.a} и ${r.b} лопают шарики сидя. Приз — ${r.prize}. Жюри попросило короля править с высоты.`,
    mess: ['balloon@floor*2', 'balloon@floorFront', 'partyHat@table', 'partyHat@fridgeTop', 'streamer@floor', '~confetti@floor'], finds: ['earring', 'bull'],
  },
  {
    id: 'puree', gives: 'puree', ph: 2, who: ['buh', 'hr'], at: ['seat0', 'seat1'], act: ['carry', 'eat'], mood: 'happy', title: 'Ведро пюре',
    text: () => 'Тамара Ильинична принесла пюре. Ведро. «На всех». Все съели по ложке, потом ещё по одной из вежливости. Ведро не заметило.',
    mess: ['platePaper@table*2', 'plateDirty@table', 'forkPlastic@table*2', '~mayo@table', '~grease@counterL', 'ladle@counterL'], finds: ['calc', 'keysBuh'],
  },
  {
    id: 'sausages', gives: 'sausages', ph: 2, who: ['sales', 'boss'], at: ['door', 'center'], act: ['carry', 'laugh'], mood: 'love', title: 'Бартер',
    text: () => 'Клиент расплатился сосисками. Артур внёс четырнадцать метров на плечах. «Лучший контракт года», — сказал директор и откусил от года.',
    mess: ['panDirty@counterL', 'napkin@table*2', 'forkSteel@table', '~ketchup@table', '~grease@backsplash', '~ketchup@floor'], finds: ['contract', 'tie'],
  },
  {
    id: 'cards', gives: 'printerOn', ph: 3, who: ['design', 'intern'], at: ['printer', 'aisle'], act: ['type', 'carry'], mood: 'ok', title: 'Открытки, версия седьмая',
    text: () => 'Мира печатала открытки. Шестая версия была хорошей, но снег лежал не по сетке. Принтер остался включённым и обиженным.',
    mess: ['paperBall@officeFloor*3', 'paperBall@desk2', 'coffeePod@desk2', '~glitter@desk2', '~coffee@officeFloor'], finds: ['flash', 'badge'],
  },
  {
    id: 'hired', gives: 'hired', ph: 4, who: ['intern', 'hr'], at: ['center', 'tree'], act: ['faint', 'wave'], mood: 'love', title: 'Костика приняли в штат',
    text: () => 'Алёна вручила Костику трудовую книжку. Настоящую. Он прочитал обе страницы вслух и позвонил бабушке. Плакали на громкой связи.',
    mess: ['napkin@table*3', 'cracker@floor', 'streamer@table', 'platePaper@floorFront', '~confetti@table', '~tea@table'], finds: ['badge', 'glove'],
  },
  {
    id: 'pizza', gives: 'courier', ph: 5, who: ['admin'], more: 1, at: ['door', 'center'], act: ['reach', 'laugh'], mood: 'happy', title: 'Девять пицц на Гену',
    text: r => `Приехала пицца. Гена заказал одну, но сайт завис, и он нажал ещё восемь раз. Курьер снял шапку, ${r.a} двигает стул.`,
    mess: ['pizzaOpen@floorFront', 'pizzaOpen@officeFloor', 'napkin@sill', 'can@desk1*2', '~grease@desk1', '~slush@floor', '~ketchup@floorFront'], finds: ['flash', 'keysAdmin'],
  },
  {
    id: 'sparklers', gives: 'smoke', ph: 5, who: ['intern'], more: 2, at: ['window', 'tree', 'seat4'], act: ['wave', 'dance', 'laugh'], mood: 'happy', title: 'Огни в помещении',
    text: r => `На упаковке написано «на открытом воздухе». Костик открыл форточку. ${r.a} пишет огнём «2017», ${r.b} успевает прочитать «20».`,
    mess: ['sparkler@sill*2', 'sparkler@floorFront', 'sparkler@table', '~soot@wallRight', '~soot@sill', '~crumbs@floorFront'], finds: ['glove', 'earring'],
  },
  {
    id: 'wax', gives: 'fortune', ph: 6, who: ['design', 'buh'], at: ['seat2', 'seat0'], act: ['sniff', 'point'], mood: 'shock', title: 'Гадание на воске',
    text: () => 'Мира лила воск в кружку. Вышла дорога, казённый дом и квартальная премия. Тамара Ильинична попросила перелить: премия была маленькая.',
    mess: ['mugTea@table*2', 'napkin@table', '~wax@table*2', '~wax@floor', '~tea@table'], finds: ['earring', 'calc'],
  },
  {
    id: 'glitter', gives: 'glitter', ph: 4, who: ['hr', 'boss'], at: ['center', 'tree'], act: ['wave', 'faint'], mood: 'shock', title: 'Пушка с блёстками',
    text: () => 'Алёна проверила пушку с блёстками. В закрытой комнате. Виктор Палыч блестит до сих пор и говорит, что так и было задумано.',
    mess: ['cracker@floor*2', 'tinsel@floorFront', 'tinsel@fridgeTop', '~glitter@floor', '~glitter@glass', '~glitter@fridgeLDoor'], finds: ['toupee', 'earring'],
  },
  {
    id: 'dishes', gives: 'noDishes', ph: 3, who: ['law', 'admin'], at: ['sink', 'kettle'], act: ['wash', 'shrug'], mood: 'sad', title: 'Кто моет последним',
    text: () => 'Посуду складывали в раковину, пока раковина не сказала «буль». Эдуард Маркович предложил установить виновного. Чистых тарелок не осталось.',
    mess: ['plateDirty@counterL', 'plateDirty@counterR', 'forkSteel@counterL', 'boneFish@counterL', '~grease@backsplash', '~beet@counterR'], chore: 'sink', finds: ['glasses', 'keysAdmin'],
  },
  {
    id: 'tour', ph: 5, who: ['admin', 'intern'], at: ['fridgeR', 'fridgeL'], act: ['point', 'sniff'], mood: 'shock', title: 'Экскурсия по правому холодильнику',
    text: () => 'Гена провёл экскурсию: «Слева октябрь, справа ранний майонез, руками не трогаем». Костик потрогал. Музей закрыли на переучёт.',
    mess: ['napkin@floor*2', 'paperBall@floor', 'coffeePod@counterL', '~handprint@fridgeRDoor', '~mayo@fridgeRDoor', '~beet@floor'], chore: 'fridge', finds: ['badge', 'keysAdmin'],
  },
  {
    id: 'tic', ph: 4, who: ['law', 'design'], at: ['door', 'center'], act: ['point', 'idle'], mood: 'ok', title: 'Крестики-нолики на стекле',
    text: () => 'Эдуард Маркович и Мира играли на перегородке. Сорок партий, сорок ничьих. Он требовал апелляцию, она — выровнять сетку.',
    mess: ['cupPaper@officeFloor*2', 'candyWrap@desk0*2', '~marker@partition:Х О Х', '~marker@partition:НИЧЬЯ №40', '~handprint@partition'], finds: ['glasses', 'contract'],
  },
  {
    id: 'kiss', ph: 7, who: ['hr'], more: 1, at: ['window', 'seat4'], act: ['wave', 'laugh'], mood: 'love', title: 'Где-то уже полночь',
    text: r => `Каждый час кто-нибудь вспоминал новый город, и все чокались. Во Владивосток Алёна поцеловала окно. ${r.a} считает города, сбивается на Чите.`,
    mess: ['glassWine@sill', 'bottleChampagne@floorFront', 'cork@sill', 'cork@floorFront', '~kiss@glass', '~kiss@glass', '~champagne@sill'], finds: ['earring', 'polaroid'],
  },
  {
    id: 'photo', ph: 6, who: ['hr', 'sales'], more: 1, at: ['tree', 'center', 'seat3'], act: ['point', 'laugh', 'wave'], mood: 'happy', title: 'Последний кадр в кассете',
    text: r => `Алёна нашла старый фотоаппарат. Одиннадцать кадров ушло на «все смотрим сюда». На двенадцатом ${r.a} моргает, зато виден чей-то локоть.`,
    mess: ['tinsel@floorFront', 'partyHat@floorFront', 'partyHat@sill', 'candyWrap@table*2', '~confetti@floorFront'], finds: ['polaroid', 'phone'],
  },
  // ── что из этого вышло ──
  {
    id: 'vase', needs: 'noCups', gives: 'flowers', ph: 3, who: ['boss', 'design'], at: ['seat1', 'sink'], act: ['drink', 'carry'], mood: 'happy', title: 'Ваза на троих',
    text: () => 'Стаканчиков нет, и Виктор Палыч выпил за отдел из вазы. Ромашки остались на улице, то есть на столе. Мира пообещала их пристроить.',
    mess: ['bottleChampagne@floor', 'bottleJuice@table', 'cork@table', '~wine@table', '~champagne@floor'], finds: ['tie', 'earring'],
  },
  {
    id: 'teaMugs', needs: 'noCups', ph: 4, who: ['law', 'admin'], at: ['kettle', 'sink'], act: ['drink', 'idle'], mood: 'ok', title: 'Стаканы с историей',
    text: () => 'Без стаканчиков взялись за чайные стаканы с подноса. Гена налил кипяток, и чай заварился сам. Из 2014 года. Юрист попросил ещё.',
    mess: ['mugTea@table*2', 'mugTea@sill', 'candyWrap@table', '~tea@table', '~tea@counterR'], chore: 'mugs', finds: ['glasses', 'flash'],
  },
  {
    id: 'knock', needs: 'dark', gives: 'knock', ph: 4, who: ['intern', 'admin'], at: ['fridgeR', 'center'], act: ['hide', 'point'], mood: 'shock', title: 'Стук в темноте',
    text: () => 'Свет погас, и в правом холодильнике постучали. Три раза. Костик постучал в ответ. «Занято», — предположил Гена шёпотом.',
    mess: ['forkSteel@floor', 'can@floor', 'paperBall@floor*2', '~handprint@fridgeRDoor', '~wax@floor', '~footprint@floor'], finds: ['badge', 'flash'],
  },
  {
    id: 'secret', needs: 'dark', ph: 5, who: ['boss', 'buh'], at: ['fridgeL', 'kettle'], act: ['hide', 'point'], mood: 'shock', title: 'Дали свет',
    text: () => 'Когда дали свет, директор стоял у холодильника с ложкой икры. Напротив стояла Тамара Ильинична. С ложкой побольше. Договорились молча.',
    mess: ['forkSteel@counterR', 'napkin@counterL', 'boneFish@counterL', '~handprint@fridgeLDoor*2', '~grease@fridgeLDoor'], finds: ['tie', 'toupee', 'calc'],
  },
  {
    id: 'tango', needs: 'loud', gives: 'treeHurt', ph: 5, who: ['boss', 'buh'], at: ['tree', 'center'], act: ['dance', 'dance'], mood: 'love', title: 'Танго у ёлки',
    text: () => 'На двенадцатом повторе Виктор Палыч пригласил Тамару Ильиничну. Танцевали хорошо, пока не повернули. Ёлка наклонилась и пожелтела от обиды.',
    mess: ['tinsel@floorFront*2', 'balloon@floorFront', 'giftWrap@floorFront', '~glitter@floorFront', '~footprint@floorFront'], finds: ['shoe', 'toupee'],
  },
  {
    id: 'neighbours', needs: 'loud', ph: 6, who: ['hr'], more: 1, at: ['door', 'seat0'], act: ['wave', 'toast'], mood: 'happy', title: 'Жалоба снизу',
    text: r => `Пришла бухгалтерия этажом ниже, просила потише. Алёна налила. Через час громче всех пели они. ${r.a} берёт у них телефон магазина плитки.`,
    mess: ['platePaper@floorFront', 'platePaper@table', 'bottleJuice@floor', 'can@fridgeTop', '~footprint@officeFloor', '~wine@table'], finds: ['earring', 'polaroid'],
  },
  {
    id: 'alarm', needs: 'smoke', gives: 'outside', ph: 6, who: ['law'], more: 2, at: ['door', 'center', 'window'], act: ['point', 'hide', 'faint'], mood: 'shock', title: 'Датчик не спал',
    text: r => `Датчик дыма проснулся впервые с 2009 года. Эдуард Маркович вывел всех по схеме. ${r.a} выносит салат, ${r.b} — ёлочный шарик.`,
    mess: ['salatnik@floor', 'napkin@officeFloor*2', 'cupPaper@officeFloor', '~slush@officeFloor', '~slush@floor', '~footprint@floor'], finds: ['glove', 'keysBuh'],
  },
  {
    id: 'tray', needs: 'outside', ph: 7, who: ['sales', 'intern'], at: ['door', 'center'], act: ['laugh', 'dance'], mood: 'happy', title: 'Горка у входа',
    text: () => 'Раз уж вышли, катались с горки. На подносах, на папках «Входящие», на Артуре. Вернулись мокрые и поставили обувь сушиться на стол.',
    mess: ['paperBall@desk3*2', 'mugTea@desk3', '~slush@officeFloor*2', '~slush@floorFront', '~footprint@floorFront'], finds: ['glove', 'shoe'],
  },
  {
    id: 'nightCoffee', needs: 'outside', ph: 7, who: ['buh', 'sales'], at: ['coffee', 'kettle'], act: ['reach', 'drink'], mood: 'sick', title: 'Согреться любой ценой',
    text: () => 'Замёрзли и пошли к кофемашине. Она держалась тридцать одну чашку. На тридцать второй сказала «брр» голосом Тамары Ильиничны и легла.',
    mess: ['coffeePod@counterR*2', 'cupPaper@counterR', 'cupPaper@table*2', '~coffee@counterR', '~coffee@floor', '~coffee@backsplash'], chore: 'coffee', finds: ['calc', 'phone'],
  },
  {
    id: 'orgchart', needs: 'plans', ph: 5, who: ['design', 'boss'], at: ['board', 'center'], act: ['point', 'talk'], mood: 'ok', title: 'Структура компании кетчупом',
    text: () => 'План понравился, и Мира нарисовала структуру прямо на шкафах. Кетчупом, другого цвета не нашлось. Директор оказался под соусником.',
    mess: ['napkin@counterL*2', 'forkPlastic@counterL', '~ketchup@cabinetDoors*2', '~marker@cabinetDoors:КТО КОМУ', '~ketchup@counterL'], finds: ['tie', 'contract'],
  },
  {
    id: 'courier', needs: 'courier', ph: 7, who: ['hr'], more: 1, at: ['seat0', 'seat1'], act: ['toast', 'laugh'], mood: 'love', title: 'Курьер остался',
    text: r => `Курьер остался на минуту, выиграл в шарады и рассказал про дочку. Ближе к утру уехал. ${r.a} машет в окно. Алёна уже ищет ему ставку.`,
    mess: ['platePaper@table*2', 'can@table', 'cork@floor', 'partyHat@floor', '~wine@table', '~crumbs@floor'], finds: ['polaroid', 'earring'],
  },
  {
    id: 'boxHeat', needs: 'courier', ph: 6, who: ['admin', 'intern'], at: ['micro', 'queue2'], act: ['point', 'hide'], mood: 'shock', title: 'Пицца вместе с коробкой',
    text: () => 'Девятую пиццу решили подогреть. Не влезла. Гена сложил её пополам вместе с коробкой. Микроволновка дымила, но довела дело до «дзинь».',
    mess: ['pizzaOpen@floor', 'napkin@counterL', 'plateDirty@counterL', '~soot@backsplash', '~grease@counterL', '~soot@cabinetDoors'], chore: 'micro', finds: ['flash', 'keysAdmin'],
  },
  {
    id: 'palms', needs: 'printerOn', ph: 5, who: ['sales', 'intern'], at: ['printer', 'aisle'], act: ['reach', 'laugh'], mood: 'happy', title: 'Копия верна',
    text: () => 'Раз принтер включён, Артур отсканировал ладонь. Потом щёку. Потом Костика по частям, на двенадцати листах. Картридж не выдержал лица.',
    mess: ['paperBall@officeFloor*3', 'paperBall@desk3', 'cupPlastic@desk1', '~handprint@partition', '~coffee@officeFloor'], chore: 'cassette', finds: ['phone', 'badge'],
  },
  {
    id: 'prophecy', needs: 'fortune', ph: 8, who: ['buh'], more: 1, at: ['door', 'seat1'], act: ['carry', 'wave'], mood: 'ok', title: 'Дорога сбылась',
    text: r => `Воск обещал дорогу. Тамара Ильинична уходила домой четыре раза: за зонтом, за тортом, за правдой. ${r.a} каждый раз прощается заново.`,
    mess: ['mugTea@desk0', 'candyWrap@desk0*2', 'cupPaper@officeFloor', '~footprint@officeFloor*2', '~tea@desk0'], finds: ['keysBuh', 'calc'],
  },
  {
    id: 'shiny', needs: 'glitter', ph: 6, who: ['admin', 'design'], at: ['coffee', 'kettle'], act: ['shrug', 'drink'], mood: 'shock', title: 'Кофе с блёстками',
    text: () => 'Блёстки нашли дорогу в кофемашину. Мира выпила чашку и сказала, что внутри стало нарядно. Гена вызвал бы мастера, но мастер — он.',
    mess: ['cupPaper@counterR*2', 'coffeePod@counterR', '~glitter@counterR', '~coffee@backsplash', '~glitter@table'], chore: 'coffee', finds: ['flash', 'earring'],
  },
  {
    id: 'spoon', needs: 'noDishes', ph: 5, who: ['buh', 'intern'], at: ['seat1', 'seat3'], act: ['eat', 'eat'], mood: 'happy', title: 'Половник по кругу',
    text: () => 'Тарелок нет, поэтому шубу ели из салатника. Одним половником, по кругу, по старшинству. До Костика дошла свёкла и чувство семьи.',
    mess: ['salatnik@table', 'ladle@table', 'napkin@table*2', '~beet@table*2', '~mayo@table'], finds: ['calc', 'glove'],
  },
  {
    id: 'coronation', needs: 'bet', ph: 6, who: ['law', 'hr'], at: ['board', 'center'], act: ['point', 'wave'], mood: 'ok', title: 'Указ номер один',
    text: r => `Победителю конкурса положен указ. Эдуард Маркович записал его маркером прямо на стене: бумага, мол, стерпит, а стена запомнит. Указ — про ${r.toy}.`,
    mess: ['cracker@floor', 'streamer@floor', 'cupPlastic@fridgeTop', '~marker@wallBack:УКАЗ №1', '~confetti@floor', '~handprint@wallBack'], finds: ['contract', 'bull'],
  },
  {
    id: 'hot', needs: 'beard', ph: 6, who: ['law'], more: 1, at: ['window', 'tree'], act: ['faint', 'laugh'], mood: 'sad', title: 'Дед Мороз взял самоотвод',
    text: r => `После третьей чашки чая Деду Морозу стало жарко. Эдуард Маркович сдал посох по акту и вышел на подоконник остывать. ${r.a} доедает его реквизит: мандарины.`,
    mess: ['peel@sill*2', 'peel@floorFront*2', 'giftWrap@floor', '~slush@sill', '~champagne@floorFront'], finds: ['glasses', 'bull'],
  },
];
