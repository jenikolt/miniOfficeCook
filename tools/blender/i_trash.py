# i_trash.py — мусор после корпоратива и грязная посуда. Мелочь вращают вокруг середины низа: лежит, как упала.

def i_mug(p, mat, r=.042, h=.092, seg=16, inner='ceramic'):
    p.lathe(mat, [(r * .82, 0), (r * .9, .004), (r, h * .3), (r, h - .002), (r - .0015, h)], seg=seg, cap=.5)
    p.lathe(inner, [(r - .0015, h), (r - .004, h - .003), (r - .0045, h * .3), (r * .6, .008), (0, .0075)], seg=seg, cap=False)
    p.pipe(mat, [(r - .003, h * .8, 0), (r + .03, h * .82, 0), (r + .026, h * .28, 0), (r - .004, h * .24, 0)], .0055, .018, 6)

@model('items')
def cupPlastic(p):
    """Белый пластиковый стаканчик на боку, капля компота."""
    with p.at(0, .034, -.004, rx=90, ry=20):
        p.lathe('plasticWhite', [(.0245, -.045), (.0335, .044), (.0355, .045), (.0355, .047), (.0325, .046), (.0235, -.043), (0, -.043)], seg=16, cap=.5)
        for y in (-.02, 0, .02): p.lathe('plasticWhite', [(.028 + y * .1, y - .002), (.0296 + y * .1, y), (.0282 + y * .1, y + .002)], seg=16, cap=False)
    p.lathe('liquidRed', [(.022, 0), (.02, .0015), (0, .002)], .03, 0, .04, 12, sx=1.3, cap=False)

@model('items')
def cupPaper(p):
    """Бумажный стакан кофе с крышкой, помятый."""
    P = [(.027, 0), (.029, .004), (.036, .092), (.037, .094)]
    p.lathe('paper', P, seg=16, cap=.5); p.lathe('cardboard', [(.0312, .028), (.0325, .03), (.0352, .066), (.0342, .068)], seg=16, cap=False)
    p.lathe('plasticBlack', [(.0385, .092), (.0395, .094), (.0385, .099), (.035, .101), (.033, .108), (.031, .109), (.029, .106), (0, .106)], seg=16, cap=False); p.box('black', .009, .001, .005, 0, .106, .02, r=0)
    p.lathe('foodBrown', [(.0095, 0), (0, .0006)], M=move(0, .048, .0342) @ rot(rx=84), seg=10, cap=False)

@model('items')
def platePaper(p):
    """Бумажная тарелка с объедками и косточкой оливки."""
    n = 28; R = lambda r, y, a=0: [((r + a * (i % 2)) * math.cos(-2 * PI * i / n), y + (.0016 if i % 2 else 0) * (a > 0), (r + a * (i % 2)) * math.sin(-2 * PI * i / n)) for i in range(n)]
    p.loft('white', [R(.06, 0), R(.095, .012, .001), R(.098, .0135, .001), R(.064, .003), R(.01, .003)], True, True)
    p.lathe('foodCream', [(.028, .003), (.022, .009), (0, .011)], .018, 0, .01, 9, cap=False); p.box('foodGreen', .01, .008, .01, .02, .01, .018, r=0, ry=30); p.box('foodOrange', .009, .008, .009, .03, .008, .0, r=0, ry=60); p.box('foodPink', .01, .007, .01, .006, .01, .008, r=0)
    p.lathe('foodBeet', [(.024, .0032), (0, .004)], -.03, 0, -.02, 10, cap=False, sx=1.3)
    with p.at(-.02, .003, .034, ry=-20): p.box('foodBrown', .042, .012, .022, r=.004); p.box('foodCream', .038, .012, .001, 0, .0, .011, r=0)

@model('items')
def napkin(p):
    """Скомканная салфетка с отпечатком помады."""
    p.rock('paper', .085, .042, .075, seed=4, sub=2, rough=.75, facet=.5, freq=1.9, sink=.05)
    with p.at(.012, .036, .012, rx=-55): p.ball('foodRed', .008, 0, 0, .002, sx=1.4, sy=.5, sz=.3, seg=8, n=3)
    i_leaf(p, 'paper', (-.03, .01, .02), (-1, .15, .5), .04, .045); i_leaf(p, 'paper', (.02, .012, -.02), (.8, .3, -.6), .035, .04)

@model('items')
def bottleChampagne(p):
    """Пустая бутылка лежит, горлышком вбок."""
    with p.at(-.11, .0435, 0, rz=-90 + 0):
        p.lathe('fir', [(.038, .003), (.0405, .008), (.0405, .1), (.034, .135), (.017, .172), (.0145, .215)], seg=12, cap=False)
        p.lathe('glassGreen', [(.03, .006), (.038, 0), (.043, .005), (.043, .1), (.036, .135), (.019, .172), (.0165, .215), (.019, .217), (.019, .227), (.0165, .228), (.013, .226)], seg=16, cap=False)
        p.lathe('tinselGold', [(.0195, .17), (.0205, .172), (.0185, .2), (.0215, .204), (.0175, .206)], seg=12, cap=False)
        p.lathe('foodCream', [(.0432, .03), (.0437, .032), (.0437, .088), (.0432, .09)], seg=16, cap=False)
    for i in range(3): p.ball('white', .004 - i * .0008, .13 + i * .013, .002, .008 * (i % 2), sy=.5, seg=6, n=3)

@model('items')
def bottleJuice(p):
    """Смятая полторашка."""
    with p.at(-.012, .036, 0, rz=88):
        S = [(-.095, .03, 1), (-.09, .037, 1), (-.04, .037, .96), (-.02, .031, .72), (0, .035, .62), (.02, .031, .8), (.05, .037, 1), (.075, .03, 1), (.092, .013, 1), (.108, .0125, 1)]
        p.loft('clearPlastic', [[(r * math.cos(-t), y, r * k * math.sin(-t)) for t in np.arange(14) * PI / 7] for y, r, k in S], True, True)
        p.lathe('plasticOrange' if 'plasticOrange' in COL else 'foodOrange', [(.0375, .046), (.0382, .048), (.0375, .028)][1:], seg=14, cap=False); p.lathe('foodOrange', [(.0145, .1), (.0145, .114), (0, .115)], seg=10, cap=.5)
        p.loft('foodOrange', [[((r + .0008) * math.cos(-t), y, (r + .0008) * k * math.sin(-t)) for t in np.arange(14) * PI / 7] for y, r, k in S[2:7]], False, False)

@model('items')
def can(p):
    """Смятая банка."""
    with p.at(0, .026, 0, rx=90, ry=24):
        S = [(-.05, .025, 1, 0), (-.045, .032, 1, 0), (-.015, .031, .82, .003), (.0, .024, .66, .008), (.012, .03, .78, .004), (.04, .032, .95, 0), (.048, .027, .95, 0)]
        p.loft('plasticRed', [[(r * math.cos(-t) + o, y, r * k * math.sin(-t)) for t in np.arange(14) * PI / 7] for y, r, k, o in S], False, False)
        p.lathe('inox', [(.0272, .047), (.0283, .05), (.0265, .0515), (.024, .048), (0, .048)], seg=14, cap=False, sz=.95); p.lathe('inox', [(0, -.047), (.02, -.047), (.0225, -.051), (.0255, -.049)], seg=14, cap=False); p.lathe('black', [(0, .0485), (.0095, .0485)][::-1], 0, 0, .012, 8, cap=False)
    
@model('items')
def cork(p):
    """Пробка шампанского с уздечкой."""
    with p.at(0, .017, 0, rz=68):
        p.lathe('cork', [(.0165, -.026), (.0175, -.022), (.012, .0), (.0135, .008), (.0165, .01), (.0165, .019), (.013, .023), (0, .024)], seg=11)
        p.lathe('tinselGold', [(.0125, .0235), (.011, .026), (0, .0265)], seg=9, cap=False)

@model('items')
def streamer(p):
    """Серпантин: пружинка раскатилась."""
    for s, m, x0, z0 in ((1, 'tinselRed', -.09, 0), (-1, 'plasticYellow', .02, .045)):
        n = 44; T = np.linspace(0, 1, n); a = T * (13 if s > 0 else 9) * PI
        r = .024 - .012 * T; P = np.stack([x0 + T * .17 * s if s > 0 else x0 - T * .11, .001 + r * (1 - np.cos(a)) * .95, z0 + r * np.sin(a) * .8], 1); w = np.array([.009, 0, 0])
        R = [P + w * .5, P - w * .5]
        for o in (True, False): p.loft(m, R if o else R[::-1], False, False, closed=False)

@model('items')
def tinsel(p):
    """Мишура клубком."""
    R = random.Random(2)
    P = spline([(-.11, .012, .03), (-.05, .016, -.03), (.01, .022, .02), (-.02, .03, .04), (-.05, .02, .01), (.03, .016, -.035), (.1, .012, .01)], 5)
    p.tube('tinselGold', P, .0024, 3)
    for i in range(150):
        c = P[int(i / 150 * len(P))]; d = Vector((R.gauss(0, 1), R.gauss(.3, 1), R.gauss(0, 1))).normalized(); L = R.uniform(.014, .024)
        q = np.array(c); e = q + np.array(d) * L; e[1] = max(e[1], .001); s = np.cross(np.array(d), (.3, 1, .2)); s = unit(s) * .0019
        p.add([q - s, q + s, e], [[0, 1, 2], [2, 1, 0]], 'tinselGold')

@model('items')
def peel(p):
    """Мандариновая кожура слоником."""
    r = .03
    for i in range(5):
        a = i * 2 * PI / 5 + .2; w = .42; R = []
        for f in np.linspace(0, 1, 5):
            y = .003 + .018 * f * f; q = .008 + f * .042; k = w * math.sin(PI * min(1, f * .82 + .12)) * .034 / .42
            R.append([(q * math.cos(a) - k * math.sin(a) * s, y + abs(s) * .003, q * math.sin(a) + k * math.cos(a) * s) for s in (1, 0, -1)])
        if i in (1, 3): R = [[(x * 1.1, .03 - y * .9, z * 1.1) for x, y, z in g[::-1]] for g in R]
        surf(p, 'foodOrange', R, (0, -.2 if i in (1, 3) else .2, 0)); surf(p, 'foodCream', [[(x * .985, y + .0012, z * .985) for x, y, z in g] for g in R], (0, -.2 if i in (1, 3) else .2, 0), False)
    p.ball('foodGreen', .004, 0, .004, 0, sy=.5, seg=6, n=3)
    for x, z, b in ((.03, .042, 20), (.052, .03, -40)):
        with p.at(x, .008, z, ry=b): p.hull('foodOrange', [(-.018, 0, 0, .004, .005, 2), (-.008, 0, .001, .013, .013, 2), (.008, 0, .001, .013, .013, 2), (.018, 0, 0, .004, .005, 2)], 'x', 7)

@model('items')
def forkPlastic(p):
    i_fork(p, 'plasticWhite', .11, -.03, .0, 0, ry=0, k=1.15); p.box('foodBeet', .02, .001, .012, -.055, .011, 0, r=0)

@model('items')
def partyHat(p):
    """Колпак на боку: полоски и помпон."""
    with p.at(0, .047, 0, rx=0, rz=70, ry=-20):
        n = 20; H = .15; R = .052
        ring = lambda y: [(R * (1 - y / H) * math.cos(-2 * PI * i / n), y - .06, R * (1 - y / H) * math.sin(-2 * PI * i / n)) for i in range(n)]
        ys = np.linspace(0, H * .97, 7)
        for i in range(6): p.loft(('plasticBlue', 'plasticYellow')[i % 2] if i else 'plasticBlue', [ring(ys[i]), ring(ys[i + 1])], False, False)
        p.loft('white', [ring(ys[1] * .9), ring(ys[0])], False, False)
        for i in range(9): a = i * .7; i_leaf(p, 'tinselRed', (0, H - .062, 0), (math.cos(a), .9 * math.sin(i * 1.9), math.sin(a)), .024, .009)
        p.tube('white', [(R * math.cos(0), -.06, 0), (.03, -.1, .02), (-.03, -.098, .01), (-R, -.06, 0)], .0008, 3)

@model('items')
def balloon(p):
    """Сдувшийся шарик с усталым лицом."""
    p.lathe('plasticRed', [(.006, 0), (.03, .012), (.052, .045), (.05, .08), (.03, .105), (0, .113)], M=move(0, .006, 0) @ rot(rx=8, rz=12), seg=16)
    p.lathe('plasticRed', [(.004, .0), (.011, -.008), (.003, -.004)], M=move(.0, .008, .0) @ rot(rz=12), seg=8)
    p.tube('white', [(0, .003, 0), (.03, .001, .03), (.06, .001, .01), (.085, .001, .035), (.07, .001, .055)], .0009, 3)
    with p.at(-.006, .072, .0045, rx=2):
        for s in (-1, 1): p.tube('black', [(s * .017 - .008, .0015, .0495), (s * .017, -.002, .0505), (s * .017 + .008, .0015, .0495)], .0017, 4)
        p.tube('black', [(-.01, -.024, .05), (0, -.02, .0515), (.01, -.024, .05)], .0017, 4)

@model('items')
def pizzaOpen(p):
    """Открытая коробка: одна корка и одинокий кусок."""
    w = .3
    i_tub(p, 'cardboard', w, .03, w, .004, 0, .003, seg=1); p.box('foodCream', w * .97, .001, w * .97, 0, .003, 0, r=0)
    with p.at(0, .03, -w / 2, rx=-68): p.box('cardboard', w, .004, w, 0, -.004, w / 2, r=0); i_text(p, 'plasticRed', 'ПИЦЦА', .062, 0, -.0052, w * .56, rx=90)
    p.lathe('foodGold', [(.12, .0042), (0, .0045)], 0, 0, 0, 20, cap=False)
    with p.at(.045, .005, .02, ry=-38): i_slice(p, .14)
    for a, x, z in ((20, -.07, .06), (120, -.05, -.07)):
        with p.at(x, .011, z, ry=a): p.tube('foodBrown', [(.05 * math.cos(q) - .04, 0, .06 * math.sin(q)) for q in np.linspace(-.9, .9, 6)], [.004, .0095, .0095, .004], 6)
    for x, z in ((.0, -.05), (-.09, -.02), (.1, .09)): p.lathe('foodDark', [(.006, 0), (.006, .007), (.0035, .0075), (0, .004)], x, .004, z, 8, cap=False)

@model('items')
def sparkler(p):
    """Сгоревшие бенгальские огни."""
    for z, a, k in ((0, 0, 1), (.014, 14, .9), (-.012, -9, .95)):
        with p.at(0, .003, z, ry=a): p.rod('steel', (-.09 * k, 0, 0), (.0, .001, 0), .0014, seg=4); p.tube('foodDark', [(-.002, .001, 0), (.03, .003, .0), (.06, .006, .003), (.088, .003, .008)], [.0035, .0032, .003, .0022], 5)
    for x, z in ((.05, .02), (.07, -.01), (.03, -.02), (.085, .03)): p.ball('foodDark', .003, x, .001, z, sy=.5, seg=5, n=3)

@model('items')
def cracker(p):
    """Хлопушка: выстрелила, конфетти наружу."""
    with p.at(0, .022, 0, ry=18):
        p.lathe('plasticRed', [(.02, -.055), (.0205, -.02)], seg=12, axis='x', cap=False); p.lathe('tinselGold', [(.0215, -.02), (.0215, .018)], seg=12, axis='x', cap=False); p.lathe('plasticRed', [(.0205, .018), (.02, .05)], seg=12, axis='x', cap=False); p.lathe('foodDark', [(0, .046), (.0195, .046)][::-1], seg=12, axis='x', cap=False)
        i_twist(p, 'plasticRed', -.055, 0, 0, .025, .03, -1, 12); p.lathe('foodDark', [(0, .049), (.0198, .049)], seg=12, axis='x', cap=False)
        p.tube('white', [(-.07, -.002, 0), (-.095, -.018, .012), (-.12, -.02, .004)], .0011, 3)
        for i in range(8): a = i * PI / 4; i_leaf(p, 'plasticRed', (.049, .0195 * math.sin(a), .0195 * math.cos(a)), (1, .8 * math.sin(a), .8 * math.cos(a)), .017, .014, .1, (0, math.sin(a), math.cos(a)))
    R = random.Random(6)
    for i in range(18): p.box(('plasticYellow', 'plasticBlue', 'plasticGreen', 'plasticRed')[i % 4], .008, .001, .006, .065 + R.uniform(0, .07), .0006, -.02 + R.uniform(-.04, .04), r=0, ry=R.uniform(0, 90))

@model('items')
def boneFish(p):
    """Рыбий скелет, классический."""
    with p.at(0, .006, 0, ry=14):
        p.prism('foodCream', [(-.078, .0), (-.066, .02), (-.042, .022), (-.036, .0), (-.042, -.022), (-.066, -.02)], .009, 0, 0, 0, 'y', .003); p.lathe('foodDark', [(.0055, .0048), (0, .005)], -.058, 0, .007, 8, cap=False); p.tube('foodDark', [(-.076, .0048, -.002), (-.068, .005, -.009)], .0012, 3)
        p.tube('foodCream', [(-.04, .001, 0), (.055, .001, 0)], [.004, .0025], 5)
        for i in range(6):
            x = -.026 + i * .0135; L = .03 - i * .0032
            for s in (-1, 1): p.tube('foodCream', [(x, .002, 0), (x + .006, .005, s * L * .6), (x + .013, .0, s * L)], [.0026, .002, .001], 4)
        for s in (-1, 1): i_leaf(p, 'foodCream', (.052, .002, 0), (1, 0, s * .75), .036, .016, .05)

@model('items')
def paperBall(p):
    p.rock('paper', .062, .055, .06, seed=11, sub=2, rough=.7, facet=.75, freq=2.2, sink=.03)
    for x, y, z, a in ((-.006, .036, .024, -30), (.01, .046, .01, -60)): p.box('grey', .02, .0008, .002, x, y, z, r=0, rx=a) 

@model('items')
def giftWrap(p):
    """Разорванная обёртка с бантом."""
    G = random.Random(8); n = 9
    X = [[(-.1 + .2 * i / (n - 1) + G.uniform(-.006, .006), .004 + .026 * abs(noise.noise(Vector((i * .55, j * .55, 3)))) + .012 * (i % 2), -.07 + .14 * j / 5 + G.uniform(-.008, .008)) for i in range(n)] for j in range(6)]
    for o in (True, False): surf(p, 'plasticGreen' if o else 'white', X if o else [[(x, y - .0008, z) for x, y, z in r] for r in X], (0, -.5, 0), o)
    for i in range(12): x, z = -.08 + (i % 4) * .05, -.05 + (i // 4) * .045; p.lathe('plasticYellow', [(.006, 0), (0, .0004)], M=move(x, .032 + .004 * (i % 2), z), seg=6, cap=False)
    p.box('plasticRed', .2, .001, .014, 0, .034, 0, r=0, ry=6)
    for i in range(8): a = i * PI / 4; p.tube('plasticRed', [(0, .036, 0), (.022 * math.cos(a), .058, .022 * math.sin(a)), (.034 * math.cos(a), .046, .034 * math.sin(a)), (.004 * math.cos(a), .036, .004 * math.sin(a))], [.004, .007, .007, .004], 4, flat=.3)

@model('items')
def coffeePod(p):
    """Кучка кофейных таблеток."""
    for x, z, y, a, b in ((-.022, .008, 0, 0, 0), (.026, -.006, 0, 0, 40), (.002, .004, .016, 16, 10)):
        with p.at(x, y, z, rz=a, ry=b): p.lathe('foodDark', [(.02, 0), (.023, .006), (.022, .013), (.015, .017), (0, .018)], seg=12); p.lathe('foodBrown', [(.0232, .005), (.027, .0062), (.0232, .0075)], seg=12, cap=False)
    for i in range(5): p.ball('foodDark', .0035, -.04 + i * .02, .001, .03 + .006 * (i % 2), sy=.4, seg=5, n=3)

@model('items')
def candyWrap(p):
    """Фантик."""
    p.hull('plasticBlue', [(-.018, 0, .008, .008, .01, 2), (-.012, 0, .009, .022, .015, 2.4), (.012, 0, .009, .022, .014, 2.4), (.018, 0, .008, .008, .01, 2)], 'x', 8)
    i_twist(p, 'plasticBlue', -.016, .009, 0, .017, .024, -1, 10); i_twist(p, 'plasticBlue', .016, .009, 0, .017, .024, 1, 10); p.lathe('tinselGold', [(.007, .0165), (0, .017)], seg=8, cap=False)

# ---------- посуда ----------
@model('items')
def mugTea(p):
    """Кружка с чайным налётом: кольца уровней, как у дерева, и засохшая ложка."""
    i_mug(p, 'ceramic')
    p.lathe('ballRed', [(.0422, .058), (.0425, .059), (.0425, .066), (.0422, .067)], seg=16, cap=False)
    d = p.node('dirt')
    rs = lambda y: .042 - .0052
    d.lathe('choc', [(rs(0) - .0004, .089), (rs(0) - .0006, .03), (.025, .0095), (0, .009)][::1], seg=16, cap=False)
    for y, m in ((.074, 'foodDark'), (.06, 'choc'), (.045, 'foodDark')): d.lathe(m, [(rs(0) - .0012, y + .004), (rs(0) - .002, y), (rs(0) - .0012, y - .004)], seg=16, cap=False)
    for a in (0, .8, 2.6): d.tube('foodBrown', [(.0425 * math.cos(a), .091, .0425 * math.sin(a)), (.0428 * math.cos(a), .07, .0428 * math.sin(a)), (.0426 * math.cos(a + .05), .05 - .01 * a, .0426 * math.sin(a + .05))], [.003, .002, .0035], 4, flat=.4)
    d.lathe('foodBrown', [(.0424, .001), (.052, .0006), (.052, .0012), (.043, .0016)], seg=16, cap=False)

@model('items')
def plateDirty(p):
    i_plate(p, 'ceramic', .108, rim='ballBlue')
    d = p.node('dirt'); d.lathe('foodBeet', [(.05, .0068), (0, .0075)], -.02, 0, .01, 14, cap=False, sx=1.2); d.lathe('foodCream', [(.034, .0075), (.028, .011), (0, .013)], .03, 0, -.02, 11, cap=False); d.lathe('foodOrange', [(.03, .0072), (0, .0079)], .012, 0, .045, 10, cap=False, sx=1.4)
    for i in range(7): d.box(('foodGreen', 'foodOrange', 'foodMeat')[i % 3], .009, .006, .008, -.05 + i * .017, .009, .03 * math.sin(i * 2.3), r=0, ry=i * 31)

@model('items')
def panDirty(p):
    """Сковорода с пригаром и половиной яичницы."""
    p.lathe('dark', [(.09, 0), (.095, .004), (.112, .038), (.108, .038), (.09, .008), (0, .0075)], seg=22, cap=.5)
    with p.at(0, 0, 0, ry=-28): p.tube('plasticBlack', [(.105, .03, 0), (.13, .036, 0), (.2, .05, 0), (.25, .054, 0)], [.006, .008, .0105, .009], 7, flat=.7); p.lathe('steel', [(.006, .0), (.006, .004)], .112, .031, 0, 8)
    d = p.node('dirt'); d.lathe('foodBrown', [(.105, .034), (.088, .0095), (0, .0088)], seg=20, cap=False)
    q = i_dome(d, 'foodWhite', .044, .036, .005, -.02, .009, .012, 7, .5, 3, 14); d.lathe('foodYellow', [(.0165, .012), (.014, .02), (.006, .023), (0, .0235)], -.024, 0, .012, 10, cap=False)
    for i in range(8): d.ball('foodDark', .006, .07 * math.cos(i * 1.9), .01, .07 * math.sin(i * 1.9), sy=.4, seg=6, n=3)

@model('items')
def forkSteel(p):
    i_fork(p, 'steel', .13, -.045, 0, 0, k=1.1)
    d = p.node('dirt'); d.ball('foodCream', .008, -.07, .011, 0, sy=.5, sz=1.4, seg=8, n=4); d.box('foodBeet', .016, .0012, .02, -.05, .0072, 0, r=0)

@model('items')
def glassWine(p):
    """Бокал с остатком и следом помады."""
    p.lathe('glass', [(.036, 0), (.036, .0015), (.008, .005), (.004, .012), (.0038, .075), (.012, .086), (.034, .11), (.0375, .135), (.034, .175)], seg=18, cap=.5)
    d = p.node('dirt'); d.lathe('foodBeet', [(.004, .086), (.03, .11), (.0335, .122), (0, .1225)], seg=16, cap=False)
    with d.at(0, .168, .0345, rx=-6): d.ball('foodRed', .009, -.0, .0, 0, sy=.55, sx=1.3, sz=.14, seg=8, n=4)
    d.lathe('foodBeet', [(.02, .0024), (.034, .0024)][::-1], seg=16, cap=False)

@model('items')
def salatnik(p):
    """Салатник со следами оливье."""
    i_bowl(p, 'ceramic', .125, .085, seg=22); p.lathe('plasticRed', [(.1248, .079), (.1256, .0795), (.1256, .084), (.1248, .085)], seg=22, cap=False)
    d = p.node('dirt'); d.lathe('foodCream', [(.112, .066), (.098, .04), (.05, .0125), (0, .0115)], seg=18, cap=False)
    R = random.Random(3)
    for i in range(16): a, f = R.uniform(0, 6.3), R.uniform(.2, 1); d.box(('foodGreen', 'foodOrange', 'foodPink', 'foodYellow')[i % 4], .011, .009, .011, .095 * f * math.cos(a), .012 + .038 * f * f, .095 * f * math.sin(a), r=0, ry=i * 37)

@model('items')
def ladle(p):
    """Половник."""
    with p.at(-.09, 0, 0):
        p.lathe('steel', [(.014, 0), (.032, .01), (.041, .032), (.039, .032), (.03, .0125), (0, .003)], seg=14, cap=.5); p.tube('steel', spline([(.038, .031, 0), (.06, .048, 0), (.12, .036, 0), (.21, .012, 0), (.225, .008, 0), (.228, .001, 0)], 2), [.0045, .0045, .005, .006, .005, .004], 6, flat=.45)
        d = p.node('dirt')
    with d.at(-.09, 0, 0): d.lathe('foodBeet', [(.0365, .026), (.029, .0135), (0, .0045)], seg=12, cap=False); d.tube('foodBeet', [(-.041, .032, 0), (-.0425, .022, .004), (-.036, .012, .004)], [.004, .003, .005], 4); d.ball('foodOrange', .007, -.01, .012, .008, seg=6, n=4)
