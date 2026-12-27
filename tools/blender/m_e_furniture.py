# m_e_furniture.py — стол, стулья, рабочий стол и кресло, шкаф с папками, окно, подоконник, батарея, светильники.

@model('kitchen', 1.7, .75, .85)
def table(p):
    """Обеденный стол: верх y = .75, скруглённая деревянная столешница, белёная кромка, ноги на конус."""
    p.prism('wood', rrect(1.7, .85, .09, 6), .03, 0, .735, 0, axis='y', b=.007)
    p.prism('woodDark', rrect(1.672, .822, .078, 6), .008, 0, .716, 0, axis='y', b=.002)
    for s in (-1, 1): p.box('white', 1.4, .07, .022, 0, .642, s * .33, r=.004); p.box('white', .022, .07, .6, s * .72, .642, 0, r=.004)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * .735, b * .335; p.box('white', .066, .112, .066, x, .6, z, r=.006)
            p.loft('white', [[(x + a * k * .02 + u, y, z + b * k * .02 - v) for u, v in rrect(w, w, .008, 2)] for y, w, k in ((.02, .038, 1), (.6, .062, 0))], True, True)
            p.cyl('rubber', .02, .02, x + a * .02, 0, z + b * .02, seg=10, b=.004)
    # под столешницей: фанерка от хромоты и присохшая жвачка
    p.ball('foodPink', .012, .35, .713, .2, sy=.5, seg=7, n=4)

@model('kitchen', .42, .86, .46)
def chair(p):
    """Стул столовой: мятное сиденье y = .46, гнутая спинка, хромовые ноги. Лицом к +Z."""
    for s in (-1, 1):
        p.pipe('chrome', [(s * .185, .012, .205), (s * .165, .43, .165), (s * .165, .43, -.15), (s * .195, .012, -.215)], .0105, .05, 8, 3)
        p.pipe('chrome', [(s * .165, .43, -.06), (s * .165, .435, -.178), (s * .16, .8, -.215)], .0105, .05, 8, 3)
        for z in (.205, -.215): p.cyl('rubber', .015, .022, s * (.185 if z > 0 else .195), 0, z, seg=9, b=.003)
    for z in (.1, -.1): p.rod('chrome', (-.165, .43, z), (.165, .43, z), .008, seg=7)
    # сиденье: плита с мягким вогнутым верхом
    m_seat(p, 'wallAccent', .4, .39, .443, .014, .012, 0, -.002)
    m_back(p, 'wallAccent', .37, .19, .67, -.2035, .012)
    for s in (-1, 1):
        for y in (.71, .795): p.cyl('chrome', .007, .004, s * .16, y, -.1945 + (.71 - y) * .1, seg=8, axis='z', b=.001)

def m_shell(p, mat, L, W, t, r, F, n=9, k=8):
    """Гнутая фанерка со скруглёнными углами: L — длина вдоль s, W — ширина вдоль q; F(q, s, e) → точка, e: 0…1 по толщине t."""
    S = [L / 2 * c for c in np.linspace(-1, 1, n)]; c0 = [r * (1 - math.cos(a)) for a in np.linspace(.12, PI / 2, 6)]
    S = sorted({-L / 2 + c for c in c0} | {L / 2 - c for c in c0} | {q for q in S if abs(q) < L / 2 - r * 1.1}); R = []
    for v in S:
        d = max(0, abs(v) - (L / 2 - r)); w = W / 2 - r + math.sqrt(max(0, r * r - d * d)); T = np.linspace(-1, 1, k + 1); g = .0035 / w
        top = [F(u * w * (1 - g * (abs(u) == 1)), v, 1) for u in T]; bot = [F(u * w * (1 - g * (abs(u) == 1)), v, 0) for u in T[::-1]]
        R.append([F(-w, v, .3), F(-w, v, .7), *top, F(w, v, .7), F(w, v, .3), *bot])
    return p.loft(mat, R, True, True)

def m_seat(p, mat, w, d, y, t, dip, x=0, z=0, r=.07):
    """Сиденье: продавлено в середине, передний край скатывается вниз."""
    def F(q, s, e): u, v = 2 * q / w, 2 * s / d; return (x + q, y + t * e - dip * (1 - u * u) * (1 - v * v) - .07 * max(0, v - .55) ** 2, z + s)
    return m_shell(p, mat, d, w, t, r, F)

def m_back(p, mat, w, h, y, z, t, r=.05, bow=.028, tilt=-.1):
    """Спинка: дуга в плане, наклон назад; z — у нижнего края."""
    def F(q, s, e): return (q, y + h / 2 + s, z + t * e + (s + h / 2) * tilt - bow * (1 - (2 * q / w) ** 2))
    return m_shell(p, mat, h, w, t, r, F)

@model('kitchen')
def stool_folded(p):
    """Складной табурет, прислонён спинкой к стене (z = 0 — стена): .34×.7×.12."""
    with p.at(0, 0, .1, rx=-6):
        for s in (-1, 1): p.rod('plasticGrey', (s * .14, .008, .012), (s * .14, .66, .012), .01, seg=8, bev=.002); p.rod('plasticGrey', (s * .115, .008, -.014), (s * .115, .62, -.014), .01, seg=8, bev=.002); p.cyl('rubber', .014, .02, s * .14, 0, .012, seg=8); p.cyl('rubber', .014, .02, s * .115, 0, -.014, seg=8); p.cyl('chrome', .008, .034, s * .1275 - .017, .33, -.001, seg=8, axis='x')
        for y in (.16, .5): p.rod('plasticGrey', (-.14, y, .012), (.14, y, .012), .008, seg=7)
        p.rod('plasticGrey', (-.115, .12, -.014), (.115, .12, -.014), .008, seg=7)
        p.prism('plasticRed', rrect(.32, .3, .05, 5), .026, 0, .53, .037, axis='z', b=.008); p.prism('plasticBlack', rrect(.3, .28, .045, 4), .006, 0, .53, .022, axis='z', b=0)

@model('kitchen', 1.2, .74, .65)
def desk(p):
    """Офисный стол: сидящий со стороны +Z, экран-царга к −Z; два подвесных ящика, под ними место для системника."""
    m_edge(p, 'wood', -.6, .6, -.325, .325, .712, .74, .009, 3, .003)
    for s in (-1, 1):
        p.box('laminate', .025, .69, .6, s * .57, .022, 0, r=.003)
        for z in (-.25, .25): p.cyl('plasticBlack', .018, .022, s * .57, 0, z, seg=9, b=.003)
        p.box('laminate', .27, .118, .46, s * .42, .594, .02, r=.002); m_front(p, 'white', .266, .114, s * .42, .595, .27, .018, .004); m_bar(p, 'chrome', s * .42, .66, .27, .1, False, .02, .0045)
    p.cyl('chrome', .008, .003, .51, .66, .269, seg=9, axis='z', b=0)
    p.box('laminate', 1.115, .4, .018, 0, .312, -.26, r=.002)
    p.cyl('plasticBlack', .03, .004, .2, .7385, -.24, seg=16, b=.0015)       # лючок для проводов
    p.box('plasticBlack', .5, .05, .08, 0, .62, -.2, r=.006); p.hose('plasticBlack', [(.2, .64, -.19), (.25, .45, -.2), (.22, .2, -.22), (.28, .02, -.2)], .006, 5, 4)

@model('kitchen', .6, 1.0, .6)
def office_chair(p):
    """Кресло лицом к +Z; `seat` вращается вокруг Y, верх сиденья y = .47."""
    for i in range(5):
        a = i * 72 * D2R; u = np.array((math.sin(a), 0, math.cos(a)))
        p.tube('plasticBlack', [u * .03 + (0, .1, 0), u * .15 + (0, .092, 0), u * .27 + (0, .068, 0)], [.024, .019, .014], 7)
        with p.at(*(u * .262), ry=i * 72 + 50):
            for s in (-1, 1): p.lathe('rubber', [(.02, -.008), (.027, -.004), (.027, .004), (.02, .008)], s * .013, .027, -.012, 12, 'x')
            p.box('plasticBlack', .012, .03, .034, 0, .028, -.006, r=.004)
    p.cyl('plasticBlack', .036, .07, 0, .07, 0, seg=14); p.cyl('chrome', .017, .2, 0, .14, 0, seg=12, b=0); p.cyl('plasticBlack', .027, .12, 0, .14, 0, seg=12, b=.004)
    s = p.node('seat', 0, .33, 0)
    s.box('dark', .2, .03, .26, 0, .33, -.01, r=.008); s.box('dark', .4, .016, .38, 0, .36, .0, r=.006)
    cushion(s, 'suit', .5, .1, .48, 0, .37, .01, n=24)
    s.pipe('dark', [(0, .345, -.1), (0, .345, -.255), (0, .62, -.285)], .017, .06, 8, 4)
    with s.at(0, .735, -.25, rx=-9):
        Z = [(-.042, .06), (-.036, .02), (-.02, 0), (.006, 0), (.024, .012), (.036, .035), (.043, .075), (.046, .12)]
        m_zl(s, 'suit', [m_ins(z, .43, .5, .13, 0, .01, i) for z, i in Z], 6); m_zl(s, 'plasticBlack', [m_ins(-.058, .34, .4, .1, 0, .01, .02), m_ins(-.05, .34, .4, .1, 0, .01), m_ins(-.036, .34, .4, .1, 0, .01)], 5)
    for q in (-1, 1): s.pipe('plasticBlack', [(q * .2, .366, -.03), (q * .275, .37, -.03), (q * .275, .61, -.05)], .013, .04, 7, 3); s.box('plasticBlack', .05, .024, .25, q * .275, .605, .0, r=.01, seg=2)
    s.rod('plasticBlack', (.09, .345, .04), (.21, .335, .05), .006, .009, 6, .002)

@model('kitchen', .8, 1.2, .42)
def cabinet_files(p):
    """Стеллаж с папками: внизу дверцы, вверху две открытые полки; верх y = 1.2 под цветок."""
    p.box('dark', .74, .05, .34, 0, 0, -.01, r=0); m_carcass(p, -.4, .4, .05, 1.18, -.2, .18, 'laminate', .018); p.box('wood', .81, .022, .4, 0, 1.178, -.0, r=.004)
    for y in (.5, .84): p.box('laminate', .764, .018, .36, 0, y, -.012, r=0)
    for s in (-1, 1): m_front(p, 'laminate', .396, .452, s * .1995, .054, .199); m_bar(p, 'chrome', s * .035, .4, .199, .12)
    R = random.Random(6)
    for y, end in ((.5185, .3), (.8585, .37)):
        x = -.378
        while x < end - .06:
            w, h = R.choice((.05, .07, .07)), R.uniform(.285, .3); m = R.choice(['plasticRed', 'plasticGreen', 'plasticBlue', 'dark', 'dark', 'plasticYellow']); a = -9 if R.random() < .12 and x < .1 else 0
            q = x + w / 2 + (.034 if a else .001); z = .02 + R.uniform(-.01, .012)
            p.box(m, w - .003, h - (.012 if a else 0), .25, q, y + (.004 if a else 0), z, r=.003, rz=a)
            with p.at(q, y + h / 2, z + .1255, rz=a): p.box('paper', w * .62, .1, .0015, 0, -.01, 0, r=0); p.box('dark', w * .4, .004, .001, 0, .06, .001, r=0); p.box('dark', w * .4, .004, .001, 0, .045, .001, r=0); p.cyl('chrome', .009, .002, 0, -.1, -.0005, seg=8, axis='z', b=0)
            x += w + (.06 if a else .002)
    p.box('cardboard', .1, .1, .16, .315, .5185, 0, r=.003)

@model('kitchen', 1.5, .6, .12)
def radiator(p):
    """Чугунная батарея: стена со стороны −Z, 16 секций, вентиль справа."""
    n = 16; w = 1.36 / n
    for i in range(n):
        x = -.68 + w * (i + .5)
        for z in (-.028, .028):
            p.loft('white', [[(x + a, y, z - b) for a, b in rrect(q, d, .009, 2)] for y, q, d in ((.075, .03, .03), (.09, .052, .044), (.15, .04, .038), (.51, .04, .038), (.57, .052, .044), (.585, .03, .03))], True, True)
        for y in (.11, .55): p.cyl('white', .026, w + .002, x - w / 2 - .001, y, 0, seg=10, axis='x', b=0)
    for s in (-1, 1): p.cyl('white', .034, .016, s * .688 - .008, .55 if s < 0 else .11, 0, seg=6, axis='x', b=.003); p.cyl('white', .034, .016, s * .688 - .008, .11 if s < 0 else .55, 0, seg=6, axis='x', b=.003); p.box('steel', .014, .03, .06, s * .45, .5, -.05, r=0)
    p.pipe('white', [(.69, .55, 0), (.73, .55, 0), (.73, .02, 0), (.73, .0, 0)], .013, .02, 8, 3); p.pipe('white', [(-.69, .11, 0), (-.73, .11, 0), (-.73, .0, 0)], .013, .02, 8, 3)
    p.cyl('brass', .017, .045, .705, .55, 0, seg=6, axis='x', b=.002); p.cyl('brass', .009, .03, .725, .55, .01, seg=8, axis='z', b=0); p.cyl('plasticRed', .022, .014, .725, .55, .038, seg=8, axis='z', b=.004)

@model('kitchen', 2.1, .05, .28)
def sill(p):
    """Подоконник: верх y = .05, капля спереди (+Z), заглушки на торцах."""
    m_edge(p, 'white', -1.04, 1.04, -.14, .14, .012, .05, .018, 4); p.box('white', 2.08, .02, .02, 0, 0, .115, r=.004)
    for s in (-1, 1): m_edge(p, 'plasticWhite', s * 1.044 - .006, s * 1.044 + .006, -.14, .143, .008, .0525, .019, 4, .002)

@model('kitchen', 1.9, 1.4, .14)
def window_frame(p):
    """Рама с двумя створками без стекла: проёмы .79×1.18, центры x = ±.46, y = .7, плоскость стекла z = 0. Правая створка с фрамугой-проветриванием."""
    o = lambda w, h, x=0, y=.7: [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]
    def frame(mat, w, h, t, d, x=0, y=.7, z=0, r=.006):
        for s in (-1, 1): p.box(mat, t, h, d, x + s * (w - t) / 2, y - h / 2, z, r=r); p.box(mat, w - 2 * t + .004, t, d, x, y + s * (h - t) / 2 - t / 2, z, r=r)
    frame('plasticWhite', 1.9, 1.4, .055, .1); p.box('plasticWhite', .06, 1.3, .096, 0, .05, 0, r=.006)
    for s in (-1, 1):
        x = s * .46; frame('plasticWhite', .895, 1.3, .056, .06, x, .7, .024, .009); frame('rubber', .79, 1.194, .006, .012, x, .7, .012, 0)
        p.box('chrome', .026, .06, .008, s * .046, .62, .056, r=.003); p.cyl('chrome', .009, .024, s * .046, .65, .058, seg=8, axis='z'); p.box('chrome', .018, .12, .012, s * .046, .545 if s < 0 else .65, .076, r=.005)
        for y in (.16, 1.18): p.cyl('white', .009, .07, s * .912, y, .052, seg=8)
    p.box('plasticWhite', .1, .03, .012, .46, 1.292, .058, r=.003)

@model('kitchen')
def lamp(p):
    """Подвесная лампа: низ абажура y = 0, провод до y = 1.0. `bulb` — лампочка."""
    p.lathe('fridgeRed', [(.205, 0), (.209, .003), (.2, .035), (.17, .085), (.115, .13), (.06, .152), (.05, .158), (.05, .19), (.04, .2), (0, .2)], seg=36, cap=False)
    p.lathe('white', [(0, .15), (.055, .148), (.11, .126), (.165, .082), (.196, .033), (.205, 0)], seg=36, cap=False)
    p.tube('chrome', [(.207 * math.cos(a), .0015, .207 * math.sin(a)) for a in np.arange(36) * PI / 18], .003, 4, wrap=True)
    p.cyl('brass', .018, .03, 0, .198, 0, seg=12); p.rod('plasticBlack', (0, .225, 0), (0, .99, 0), .004, seg=6); p.lathe('white', [(.05, 1.0), (.048, .985), (.02, .965), (0, .965)][::-1], seg=18, cap=False)
    p.cyl('ceramic', .022, .04, 0, .11, 0, seg=12)
    b = p.node('bulb', 0, .07, 0); b.lathe('glowLamp', [(0, .022), (.022, .027), (.036, .046), (.037, .064), (.026, .09), (.018, .112)], seg=16, cap=False)

@model('kitchen', 1.2, .08, .3)
def ceiling_lamp(p):
    """Люминесцентный светильник: верх к потолку y = .08, лампы вниз. `glow` — трубки."""
    p.loft('white', [[(a, y, -b) for a, b in rrect(w, d, .008, 1)] for y, w, d in ((.03, 1.2, .3), (.075, 1.18, .26), (.08, 1.17, .25))], False, True)
    m = [[(x, y, z) for x in (-.6, .6)] for z, y in ((-.149, .03), (-.135, .03), (-.07, .06), (0, .034), (.07, .06), (.135, .03), (.149, .03))]; surf(p, 'inox', m, (0, 1, 0))
    for s in (-1, 1): p.box('plasticWhite', .014, .04, .27, s * .59, .008, 0, r=.003)
    g = p.node('glow', 0, .024, 0)
    for z in (-.07, .07): g.cyl('glowLamp', .013, 1.15, -.575, .026, z, seg=10, axis='x', b=.002)
    for i in range(11): p.box('white', .003, .024, .27, -.5 + i * .1, 0, 0, r=0)
    for z in (-.0, .134, -.134): p.box('white', 1.17, .024, .003, 0, .0, z, r=0)
