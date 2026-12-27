# i_food_box.py — ёмкости: контейнеры, банки, бутылки, пакеты. Габарит ячейки .18×.25×.16.

@model('items')
def boxBlue(p): i_box(p, 'plasticBlue', fill='foodBrown', bits=('foodGold', 'foodBrown', 'foodCream'), seed=2)
@model('items')
def boxGreen(p): i_box(p, 'plasticGreen', fill='foodWhite', bits=('foodGreen', 'foodOrange', 'foodWhite'), seed=5)
@model('items')
def boxClear(p): i_box(p, 'plasticWhite', body='clearPlastic', clip='plasticRed', fill='foodGold', bits=('foodOrange', 'foodMeat', 'foodCream'), seed=8)

@model('items')
def boxFoil(p):
    w, h, d = .168, .055, .124
    q = p.node('lid', 0, h, 0)
    q.box('paper', w - .006, .003, d - .006, 0, h + .001, 0, r=0)
    # фольга: гофрированный борт
    n = 44; o = rrect(1, 1, .12, 10); o = o[:44]
    def ring(kw, kd, y, a): return [(x * kw, y, -z * kd) if not (i % 2) else (x * (kw - a), y, -z * (kd - a)) for i, (x, z) in enumerate(o)]
    p.loft('foil', [ring(w - .03, d - .03, 0, 0), ring(w - .012, d - .012, h * .92, .005), ring(w + .004, d + .004, h, .003), ring(w + .004, d + .004, h + .004, .003), ring(w - .012, d - .012, h + .006, 0)], True, False)
    i_dome(p, 'foodGold', (w - .03) / 2, (d - .03) / 2, .012, 0, h * .8, 0, 3)
    q.box('foodGold', .02, .0006, .014, .05, h + .004, .03, r=0, ry=30); q.box('foodGold', .012, .0006, .009, .03, h + .004, .036, r=0, ry=10)
    i_label(p, -.012, h * .5, d / 2 + .0006, rx=-6)

@model('items')
def boxIcecream(p):
    """Лоток из-под пломбира. Внутри, конечно, не пломбир."""
    w, h, d = .168, .094, .126
    q = p.node('lid', 0, h, 0)
    rrings(q, 'plasticBlue', [(h - .008, w + .004, d + .004, .05), (h + .004, w + .004, d + .004, .05), (h + .007, w - .006, d - .006, .046)], 4)
    q.box('plasticBlue', .03, .004, .014, 0, h - .008, d / 2 + .006, r=.001)
    for x, m in ((-.03, 'foodCream'), (0, 'foodPink'), (.03, 'foodWhite')): q.lathe(m, [(.021, .0), (.021, .003), (.013, .007), (0, .008)], x, h + .0065, .004, 10, cap=False)
    rrings(p, 'plasticWhite', [(0, w - .03, d - .026, .042), (h - .004, w - .002, d - .002, .049)], 4)
    i_text(p, 'plasticBlue', 'ПЛОМБИР', .021, 0, h * .8, d / 2 - .0005, rx=9)
    i_label(p, 0, h * .4, d / 2 - .0065, rx=8)

@model('items')
def jarPickles(p):
    i_jar(p, .056, .2, 'plasticGreen', None, neck=.78)
    for i in range(6):
        a = i * PI / 3 + .3; R = .034; q = random.Random(i)
        P = [(R * math.cos(a), .012, R * math.sin(a)), (R * 1.08 * math.cos(a + .1), .06, R * 1.08 * math.sin(a + .1)), (R * math.cos(a + .2), .115 + q.uniform(-.012, .012), R * math.sin(a + .2))]
        p.tube('foodGreen', spline(P, 2), [.008, .014, .015, .014, .008], 7)
    p.tube('foodGreen', [(0, .012, 0), (.004, .07, 0), (0, .14, 0)], [.01, .015, .009], 7)
    for i in range(3): p.ball('foodWhite', .008, .04 * math.cos(i * 2 + .5), .02 + i * .045, .04 * math.sin(i * 2 + .5), sy=1.3, seg=6, n=4)
    for i in range(5): a = 1.2 + i * .35; i_leaf(p, 'leaf', (.02 * math.cos(a), .125, .02 * math.sin(a)), (math.cos(a), .5, math.sin(a)), .035, .012)

@model('items')
def jarMystery(p):
    """Нечто. Смотрит."""
    p_ = [(0, .0)]
    i_jar(p, .056, .16, 'brass', 'foodDark', .03, neck=.86)
    p.ball('mold', .036, .004, .07, -.004, sy=1.15, seg=12, n=7)
    for a, b, c, r in ((-.026, .04, .012, .014), (.03, .046, .0, .013), (-.012, .108, -.01, .012), (.022, .1, .006, .009)): p.ball('mold', r, a, b, c, seg=7, n=4)
    for i in range(4): a = i * 1.5 + .4; p.tube('mold', spline([(.02 * math.cos(a), .05, .02 * math.sin(a)), (.044 * math.cos(a + .3), .045 + .014 * i, .044 * math.sin(a + .3)), (.04 * math.cos(a + .8), .085 + .01 * i, .04 * math.sin(a + .8))], 3), [.009, .007, .003], 5)
    i_eye(p, -.013, .085, .03, .012, (.3, .2)); i_eye(p, .017, .081, .031, .0095, (-.2, .4))

@model('items')
def jarJam(p):
    i_jar(p, .044, .1, None, 'foodRed', .078, neck=.86)
    R = [[((.0445 + d * (1 + .13 * (i % 2))) * math.cos(-i * PI / 12), y, (.0445 + d * (1 + .13 * (i % 2))) * math.sin(-i * PI / 12)) for i in range(24)] for d, y in ((.012, .086), (-.002, .1), (-.004, .108))]
    q = p.node('lid', 0, .1, 0)
    q.loft('knitRed', R, False, True); q.tube('white', [(.043 * math.cos(a), .099, .043 * math.sin(a)) for a in np.arange(14) * PI / 7], .0022, 4, wrap=True)
    for i in range(6): a = i * 1.05; q.panel('white', .009, .009, .022 * math.cos(a), .1086, .022 * math.sin(a), rx=-90, ry=0)
    for i in range(7): a = i * .9; p.ball('foodRed', .009, .035 * math.cos(a), .02 + (i % 4) * .015, .035 * math.sin(a), seg=6, n=4)

@model('items')
def jarSoup(p):
    """Борщ в банке: слои, жирок и веточка укропа."""
    i_jar(p, .053, .165, 'plasticWhite', 'foodBeet', .1, neck=.84)
    p.lathe('foodOrange', [(.0498, .1), (.0498, .112), (.02, .1135)], seg=16)
    i_bits(p, lambda a, f, u: (.044 * math.cos(a), .02 + f * .07, .044 * math.sin(a)), ('foodOrange', 'foodCream', 'foodMeat', 'foodGreen'), 16, .011, 4)
    p.ball('foodWhite', .022, .008, .112, .006, sy=.4, seg=9, n=4); i_leaf(p, 'leaf', (-.02, .114, .01), (-.6, .3, .6), .03, .014)

@model('items')
def kefir(p):
    """Бутылка кефира."""
    p.lathe('white', [(.038, 0), (.043, .006), (.043, .13), (.036, .152), (.021, .176), (.02, .196)], seg=16)
    p.lathe('plasticGreen', [(.0245, .186), (.0245, .202), (.022, .208), (0, .208)], seg=14, cap=False)
    p.lathe('plasticGreen', [(.0434, .098), (.0438, .1), (.0438, .134), (.0434, .1365)], seg=16, cap=False)
    i_round_text(p, 'white', 'КЕФИР', .021, .044, .1165)
    p.lathe('plasticGreen', [(.0434, .012), (.0438, .014), (.0438, .022), (.0434, .024)], seg=16, cap=False)
    i_label(p, 0, .062, .0445)

@model('items')
def milk(p):
    """Молоко в картонном пакете с крышей."""
    w, h, d = .082, .165, .078
    p.box('white', w, h, d, r=.003)
    p.add([(-w / 2, h, d / 2), (w / 2, h, d / 2), (w / 2, h, -d / 2), (-w / 2, h, -d / 2), (-w / 2, h + .036, .002), (w / 2, h + .036, .002), (w / 2, h + .036, -.002), (-w / 2, h + .036, -.002)],
        [[0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], 'white')
    p.box('plasticBlue', w, .02, .005, 0, h + .034, 0, r=.001)
    p.box('plasticBlue', w + .001, .035, d + .001, 0, .004, 0, r=0)
    # холмы и корова
    p.prism('foodGreen', [(-w / 2, .036), (w / 2, .036), (w / 2, .052), (.02, .062), (-.012, .05), (-w / 2, .06)], .001, 0, 0, d / 2 + .0004, 'z', 0)
    i_text(p, 'plasticBlue', 'МОЛОКО', .019, 0, h - .014, d / 2 + .0008)
    with p.at(.012, h + .017, d / 4 + .002, rx=-46): p.cyl('plasticRed', .013, .012, 0, 0, 0, seg=12, axis='z', b=.002)
    i_label(p, 0, .105, d / 2 + .0012)

@model('items')
def yogurt(p):
    p.lathe('plasticWhite', [(.031, 0), (.034, .003), (.0415, .082), (.044, .084), (.044, .087)], seg=16)
    p.lathe('foil', [(.0445, .087), (.0455, .0885), (0, .0895)], seg=16, cap=False); p.box('foil', .014, .001, .018, .03, .0885, .042, r=0, ry=35, rx=14)
    p.lathe('foodPink', [(.0398, .058), (.0422, .082)], seg=16, cap=False)
    for x, y in ((-.022, .066), (-.002, .07), (.02, .064)):
        with p.at(0, y, 0, ry=x * 1500): p.ball('foodRed', .0085, 0, 0, .0405, sz=.35, sy=1.2, seg=7, n=4); i_leaf(p, 'leaf', (0, .008, .042), (.4, 1, 0), .008, .006, 0, (0, 0, 1))
    i_label(p, 0, .036, .0388, rx=-5)

@model('items')
def syrok(p):
    """Тот самый глазированный сырок: пачка надорвана, видна глазурь."""
    with p.at(-.012, .001, 0):
        p.hull('plasticBlue', [(-.058, 0, .02, .044, .007, 4), (-.047, 0, .021, .046, .036, 4), (-.042, 0, .021, .047, .041, 4), (.032, 0, .021, .047, .041, 4), (.036, 0, .021, .05, .044, 4)], 'x', 12, cap=False)
        R = [[(x, .02 + (.0035 if i % 2 else -.0035) * k, -.024 + i * .006) for i in range(9)] for x, k in ((-.074, 1), (-.058, .4))]
        surf(p, 'foil', R, (0, -1, 0)); surf(p, 'foil', R, (0, 1, 0))
        # рваный край
        for i in range(12): a = i * PI / 6; i_leaf(p, 'foil', (.034, .021 + .021 * math.sin(a), .0235 * math.cos(a)), (1, .7 * math.sin(a), .7 * math.cos(a)), .017, .017, .1, (0, math.sin(a), math.cos(a)))
        p.box('choc', .1, .034, .038, .018, .003, 0, r=.007, seg=2)
        for i in range(5): p.tube('choc', [(.036 + i * .008, .0365, -.014), (.04 + i * .008, .0385, 0), (.036 + i * .008, .0365, .014)], .0016, 4)
        p.panel('foodCream', .07, .024, -.005, .021, .0243); i_text(p, 'plasticRed', 'СЫРОК', .019, -.005, .0215, .0248)
        with p.at(-.005, .0422, 0, rx=-90): p.panel('foodCream', .066, .026); i_text(p, 'plasticRed', 'СЫРОК', .017, 0, 0, .0005)
    i_label(p, -.017, .021, .0255)

@model('items')
def ketchup(p):
    p.hull('foodRed', [(0, 0, 0, .056, .046, 2.6), (.01, 0, 0, .062, .05, 2.6), (.09, 0, 0, .062, .05, 2.6), (.115, 0, 0, .05, .042, 2.4), (.14, 0, 0, .036, .034, 2)], 'y', 14)
    p.lathe('white', [(.0195, .14), (.0195, .158), (.012, .162), (.007, .182), (0, .183)], seg=12, cap=False)
    p.ball('foodRed', .007, .004, .181, .004, seg=6, n=4); p.tube('foodRed', [(.006, .18, .006), (.012, .164, .012), (.015, .15, .013)], [.003, .003, .004], 5)
    p.lathe('foodGreen', [(0, .0), (.013, .001)], M=move(0, .094, .025) @ rot(rx=90), seg=9, cap=False)
    i_label(p, 0, .055, .0262)

@model('items')
def mayo(p):
    """Майонез: мягкий пакет с дозатором, выдавлен наполовину."""
    secs = [(0, 0, .0, .1, .044, 3), (.02, 0, 0, .106, .048, 3), (.07, 0, .002, .102, .036, 3), (.12, 0, 0, .086, .018, 3), (.15, 0, -.002, .06, .009, 3), (.158, 0, -.002, .032, .012, 2.2)]
    p.hull('white', secs, 'y', 14)
    p.cyl('plasticBlue', .014, .022, 0, .157, -.002, seg=12); p.box('plasticBlue', .108, .006, .02, 0, 0, 0, r=0)
    p.panel('plasticYellow', .086, .03, 0, .094, .0165, rx=-14); i_text(p, 'plasticBlue', 'МАЙОНЕЗ', .0165, 0, .0945, .0172, rx=-14)
    i_label(p, 0, .045, .0245, rx=-8)

@model('items')
def mustard(p):
    p.lathe('foodYellow', [(.026, 0), (.03, .004), (.031, .065), (.028, .08), (.024, .088)], seg=14)
    p.lathe('plasticRed', [(.0265, .084), (.0275, .086), (.0275, .1), (.025, .103), (0, .103)], seg=14, cap=False)
    p.lathe('plasticRed', [(.0312, .052), (.0316, .053), (.0316, .06), (.0312, .061)], seg=14, cap=False)
    p.tube('foodYellow', [(.024, .084, .012), (.029, .07, .016), (.0285, .058, .015)], [.003, .004, .005], 5)
    i_label(p, 0, .034, .0325)

@model('items')
def juice(p):
    """Литр сока."""
    w, h, d = .092, .19, .066
    p.box('foodOrange', w, h, d, r=.003)
    p.panel('foodCream', w * .92, .075, 0, .137, d / 2 + .0006); i_text(p, 'foodGreen', 'СОК', .032, 0, .158, d / 2 + .0012)
    p.lathe('foodOrange', [(.021, 0), (.021, .0012), (0, .0012)], M=move(-.014, .122, d / 2) @ rot(rx=90), seg=14, cap=False); p.lathe('foodYellow', [(.0175, .0018), (0, .0018)], M=move(-.014, .122, d / 2) @ rot(rx=90), seg=14, cap=False)
    i_leaf(p, 'leaf', (.008, .13, d / 2 + .002), (1, .5, 0), .024, .013, 0, (0, 0, 1))
    p.cyl('plasticGreen', .013, .012, .02, h - .001, .008, seg=12, b=.002); p.box('foodOrange', w, .003, .012, 0, h, -.02, r=0)
    i_label(p, 0, .055, d / 2 + .0012)

@model('items')
def champagne(p):
    """Лежит? Нет, стоит: зелёное стекло, фольга, проволочная уздечка."""
    p.lathe('glassGreen', [(.038, 0), (.043, .005), (.043, .1), (.036, .135), (.019, .172), (.016, .19)], seg=16, cap=.5)
    p.lathe('fir', [(.034, .004), (.039, .008), (.039, .1), (.03, .135), (.015, .17)], seg=12, cap=False)
    p.lathe('tinselGold', [(.0165, .186), (.019, .168), (.0205, .176), (.0175, .206), (.0195, .213), (.0195, .222), (.021, .232), (.015, .242), (0, .243)][1:], seg=12, cap=False)
    p.lathe('foodCream', [(.0434, .03), (.0438, .032), (.0438, .088), (.0434, .09)], seg=16, cap=False)
    p.lathe('tinselGold', [(.0436, .024), (.0442, .026), (.0442, .032), (.0438, .033)], seg=16, cap=False)
    i_round_text(p, 'dressPlum', 'БРЮТ', .02, .0441, .072)
    i_label(p, 0, .046, .0448)

@model('items')
def cola(p):
    p.lathe('plasticRed', [(.025, 0), (.0325, .008), (.0325, .108), (.027, .119)], seg=16)
    p.lathe('inox', [(.0272, .118), (.0285, .1205), (.027, .122), (.0245, .1185), (0, .1185)], seg=16, cap=False); p.box('inox', .012, .0014, .02, 0, .1195, .004, r=0)
    p.tube('white', [(.033 * math.sin(a), .066 + .01 * math.sin(a * 2.3), .033 * math.cos(a)) for a in np.linspace(-1.3, 1.3, 12)], [.001, .0045, .001], 4, flat=.4)
    i_round_text(p, 'white', 'КОЛА', .02, .0327, .09)
    i_label(p, 0, .035, .0338)

@model('items')
def noodles(p):
    """Лапша в стакане: крышка отогнута, сверху вилка."""
    p.lathe('plasticRed', [(.036, 0), (.037, .003), (.051, .1), (.0535, .101), (.0535, .105)], seg=18, cap=.5)
    p.lathe('white', [(.0475, .074), (.0514, .1), (.0535, .102)], seg=18, cap=False); p.lathe('foodYellow', [(.05, .098), (0, .099)], seg=14, cap=False)
    R = random.Random(4)
    for i in range(7): a = R.uniform(0, 6); p.tube('foodYellow', [(.036 * math.cos(a + t * 2.4) * (1 - .25 * t), .1 + .006 * math.sin(t * 5 + i), .036 * math.sin(a + t * 2.4) * (1 - .25 * t)) for t in np.linspace(0, 1, 7)], .0028, 4)
    for x, z, m in ((-.01, .014, 'foodOrange'), (.02, .005, 'foodGreen'), (.004, -.018, 'foodPink')): p.box(m, .01, .005, .01, x, .103, z, r=0, ry=x * 900)
    with p.at(0, .104, -.046, rx=-128): p.lathe('foil', [(0, .001), (.044, 0), (.0445, .001)], 0, 0, .044, 16, sz=.8, cap=False); p.lathe('plasticRed', [(.0445, .001), (0, .002)], 0, 0, .044, 16, sz=.8, cap=False)
    for a in (-24, 24):
        with p.at(0, 0, 0, ry=a): p.tube('foodCream', spline([(-.012, .06, .0463), (.004, .066, .0471), (-.006, .052, .0452), (.012, .055, .0456)], 3), .002, 4)
    i_label(p, 0, .036, .0432, rx=-8)

@model('items')
def caviar(p):
    """Банка красной икры, открытая: горка блестит."""
    p.lathe('ballBlue', [(.048, 0), (.053, .003), (.053, .034), (.0535, .036)], seg=18, cap=.5)
    p.lathe('brass', [(.053, .034), (.055, .036), (.055, .039), (.051, .039), (.05, .036)], seg=18, cap=False); p.lathe('brass', [(.053, 0), (.055, .002), (.055, .005), (.053, .006)], seg=18, cap=False)
    q = i_dome(p, 'foodRed', .05, .05, .016, 0, .034, 0, 2, .1, 3, 12); i_bits(p, q, ('foodOrange', 'foodRed', 'foodOrange'), 26, .0135, 3, .9, 'ball')
    i_spoon(p, 'plasticWhite', .1, .012, .054, -.004, rz=24, ry=40, w=.026)
    i_label(p, 0, .02, .0545)

@model('items')
def babyPuree(p):
    i_jar(p, .038, .082, 'plasticGreen', 'foodOrange', .062, neck=.86, seg=14)
    p.lathe('foodCream', [(.0383, .013), (.0386, .014), (.0386, .054), (.0383, .055)], seg=14, cap=False)
    with p.at(0, .044, .0375):   # щекастый малыш
        p.ball('skinPale', .009, sz=.35, seg=9, n=5); p.box('black', .0014, .0022, .001, -.003, 0, .003, r=0); p.box('black', .0014, .0022, .001, .003, 0, .003, r=0); p.tube('hairBlond', [(-.001, .009, .001), (.003, .012, .001), (.001, .014, .001)], .0008, 4)
    i_label(p, 0, .0245, .0396)

@model('items')
def medicine(p):
    """Коробка лекарства и пузырёк."""
    with p.at(-.024, 0, -.008): p.box('white', .092, .056, .034, r=.0015); p.box('robeTeal', .0924, .012, .0344, 0, .04, 0, r=0); p.box('plasticRed', .005, .016, .001, .034, .018, .0172, r=0); p.box('plasticRed', .016, .005, .001, .034, .0235, .0172, r=0)
    p.lathe('liquidBrown', [(.0185, 0), (.02, .003), (.02, .05), (.011, .062), (.011, .068)], .05, 0, .01, 12); p.cyl('white', .0135, .016, .05, .066, .01, seg=12, b=.002); p.lathe('white', [(.0202, .012), (.0205, .013), (.0205, .038), (.0202, .039)], .05, 0, .01, 12, cap=False)
    p.box('foil', .06, .003, .026, -.03, 0, .034, r=0, ry=-8)
    for i in range(8):
        with p.at(-.03, .003, .034, ry=-8): p.ball('foodPink' if i % 3 else 'white', .0052, -.021 + (i % 4) * .014, 0, -.006 + (i // 4) * .012, sy=.7, seg=6, n=3, a0=0)
    i_label(p, -.03, .018, .0098)

@model('items')
def lunchBag(p):
    """Бумажный пакет с обедом, верх загнут и заколот скрепкой."""
    w, h, d = .118, .15, .082
    S = [(0, w, d, .004), (.004, w + .003, d + .003, .006), (.06, w - .004, d - .008, .006), (.115, w, d * .62, .006), (h, w + .004, .012, .003)]
    rrings(p, 'cardboard', S, 1)
    p.box('cardboard', w + .006, .03, .018, 0, h - .024, .004, r=.002, rx=-8); p.box('foil', .012, .026, .021, .028, h - .018, .004, r=.002)
    for s in (-1, 1): p.add([(s * w / 2, .11, 0), (s * (w / 2 - .012), .07, .012), (s * (w / 2 + .001), .04, 0), (s * (w / 2 - .012), .07, -.012)], [[0, 1, 2, 3], [3, 2, 1, 0]], 'cardboard')
    i_label(p, 0, .066, d / 2 - .0005, rx=-4)

@model('items')
def seregaBox(p):
    """Контейнер Серёги, 2011: толстое стекло, крышка на четырёх стальных защёлках, силикон. Хороший контейнер, кому надо, берите."""
    w, h, d = .17, .088, .13
    q = p.node('lid', 0, h, 0)
    rrings(q, 'robeTeal', [(h - .004, w + .002, d + .002, .024), (h + .007, w + .002, d + .002, .024), (h + .013, w - .01, d - .01, .02)], 4)
    rrings(q, 'robeTeal', [(h + .0125, w - .03, d - .03, .014), (h + .0175, w - .038, d - .038, .012)], 3, caps=(False, True))
    rrings(q, 'plasticRed', [(h - .0075, w - .002, d - .002, .023), (h - .0035, w - .002, d - .002, .023)], 4)
    for s in (-1, 1):
        q.box('inox', .05, .03, .004, 0, h - .02, s * (d / 2 + .004), r=.0015); q.box('inox', .034, .006, .006, 0, h - .022, s * (d / 2 + .006), r=.002)
        q.box('inox', .004, .03, .05, s * (w / 2 + .004), h - .02, 0, r=.0015); q.box('inox', .006, .006, .034, s * (w / 2 + .006), h - .022, 0, r=.002)
    # выцветшая записка на крышке, скотч пожелтел
    with q.at(-.028, h + .0185, .004, ry=9):
        q.box('sticky', .078, .0009, .066, r=0); q.box('sticky', .02, .0012, .02, .033, .0006, .026, r=0, rz=16)
        for i in range(5): q.box('grey', (.06, .054, .062, .04, .03)[i], .0003, .0028, (-.004, -.007, -.003, -.014, .014)[i], .001, -.024 + i * .0105, r=0)
        for x, z, a in ((-.036, -.028, 45), (.034, -.03, -45), (-.036, .028, -45)): q.box('jelly', .026, .0014, .011, x, 0, z, r=0, ry=a)
    # паутинка и налёт времени
    R = random.Random(9)
    for i in range(9): q.ball('grey', R.uniform(.004, .009), R.uniform(.02, .07), h + .0176, R.uniform(-.045, .045), sy=.12, seg=7, n=3)
    for i in range(5): a = i * PI / 8 + .05; q.tube('snow', [(w / 2 - .003, h + .013, -d / 2 + .006), (w / 2 - .003 - .034 * math.cos(a), h + .0145 + .002 * i, -d / 2 + .006 + .034 * math.sin(a))], .0005, 3)
    for r in (.014, .024, .032): q.tube('snow', [(w / 2 - .003 - r * math.cos(i * PI / 8 + .05), h + .0145, -d / 2 + .006 + r * math.sin(i * PI / 8 + .05)) for i in range(5)], .0004, 3)
    # плов, свежий
    f = i_dome(p, 'foodGold', .072, .052, .02, 0, .008, 0, 3, .2, 3, 14, 4, .026); i_bits(p, f, ('foodCream', 'foodOrange', 'foodCream', 'foodMeat'), 26, .01, 6, .85, 'stick'); i_bits(p, f, ('mold',), 5, .018, 3, .7, 'ball')
    p.lathe('foodWhite', [(.0, .0), (.013, .004), (.012, .016), (.004, .024), (0, .025)], .02, .05, .02, 8, cap=False)
    i_tub(p, 'glass', w - .004, h - .004, d - .004, .023, .016, inner=False, seg=4); rrings(p, 'glassFrost', [(0, w - .02, d - .02, .02), (.012, w - .016, d - .016, .021)], 4, caps=(True, False))
    for s in (-1, 1): p.ball('snow', .012, s * .066, .012, d / 2 - .012, sz=.15, seg=8, n=4)
    i_label(p, 0, .037, d / 2 - .006, rx=3)
