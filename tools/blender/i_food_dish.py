# i_food_dish.py — еда: молочное, мясное, салаты, выпечка, фрукты. Широкие (cake, olivier, pot, eggs, candyBox — 2 столбца, pizzaBox — 3).

def i_bowl(p, mat, r, h, x=0, y=0, z=0, seg=18, foot=.5, t=.004, cap=.5):
    """Салатник: наружу и внутрь."""
    p.lathe(mat, [(r * foot, 0), (r * foot * 1.03, .004), (r * .84, h * .42), (r, h), (r - t, h), (r * .8, h * .44), (r * foot * .8, h * .12), (0, h * .1)], x, y, z, seg, cap=.5)

def i_plate(p, mat, r, y=0, x=0, z=0, seg=20, rim=None, h=.014):
    p.lathe(mat, [(r * .6, 0), (r * .66, .002), (r, h), (r * .985, h + .0025), (r * .66, .006), (0, .0055)], x, y, z, seg, cap=.5)
    if rim: p.lathe(rim, [(r * .97, h + .0016), (r * .93, h * .93 + .002)][::-1], x, y, z, seg, cap=False)

@model('items')
def cheese(p):
    """Клин сыра с дырками."""
    a = 26 * D2R; r = .15
    P = [(0, 0)] + [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(-a, a, 7)]
    P = [(x - .085, z) for x, z in P]
    p.prism('foodYellow', P, .076, 0, .04, 0, 'y', .003)
    # корка
    R = [[(r * math.cos(t) * 1.008 - .085, y, r * math.sin(t) * 1.008) for t in np.linspace(a, -a, 9)] for y in (.0015, .0785)]
    surf(p, 'foodRed', R, (-.085, .04, 0))
    n = (math.sin(a), 0, math.cos(a)); u = (math.cos(a), 0, -math.sin(a))
    # лицевая грань идёт от носа: дырки — тёмные чашечки
    for k, y, q in ((.05, .026, .011), (.09, .055, .014), (.118, .024, .009), (.07, .062, .006), (.1, .03, .006), (.135, .05, .007)):
        for s in (1, -1):
            c = (k * u[0] - .085 + n[0] * .0008 * -1, y, s * (k * math.sin(a) + .0006))
            with p.at(*c, ry=-26 if s > 0 else 180 + 26): p.lathe('foodGold', [(q, 0), (q * .5, .0004), (0, .0005)], M=rot(rx=90), seg=9, cap=False, sz=1)
    for x, z, q in ((.0, .01, .01), (.035, -.025, .012), (.03, .028, .008), (-.035, -.002, .006)): p.lathe('foodGold', [(q, .0782), (0, .0785)], x, 0, z, 9, cap=False)

@model('items')
def sausage(p):
    """Полбатона варёной и отрезанные кружки."""
    with p.at(-.008, .038, -.014):
        p.lathe('foodPink', [(.036, -.028), (.036, .062)], axis='x', seg=16, cap=False); p.lathe('plasticRed', [(.0375, -.026), (.038, .05), (.028, .062), (.012, .07), (.01, .076), (.016, .082)], axis='x', seg=16)
        p.lathe('foodPink', [(0, -.0285), (.036, -.028)], axis='x', seg=16, cap=False)
        for y, z in ((.014, .006), (-.012, .014), (-.004, -.016), (.02, -.012), (-.024, -.004), (.002, .026)): p.lathe('foodCream', [(0, -.0292), (.0045, -.029)], 0, y, z, 6, 'x', cap=False)
        p.tube('white', [(.066, .012 * math.cos(a), .012 * math.sin(a)) for a in np.arange(8) * PI / 4], .0025, 4, wrap=True)
    for i, (x, z, a) in enumerate(((-.058, .012, 62), (-.05, .03, 24))):
        with p.at(x, .004 + i * .004, z, rx=14 * i, rz=10 + 0 * a): p.lathe('foodPink', [(.034, 0), (.034, .006)], seg=14); p.lathe('plasticRed', [(.0342, 0), (.0352, .003), (.0342, .006)], seg=14, cap=False); [p.lathe('foodCream', [(.004, .0062), (0, .0064)], q * .7, 0, w * .7, 5, cap=False) for q, w in ((.014, .012), (-.016, .01), (.002, -.02))]

@model('items')
def eggs(p):
    """Десяток яиц в ячейках, два уже ушли."""
    w, d = .3, .125
    n = 5
    p.box('cardboard', w, .03, d, 0, 0, 0, r=.006, top=(1.02, 1.04))
    for i in range(6):
        for z in (-d / 2 + .004, 0, d / 2 - .004): p.cyl('cardboard', .011, .024, -w / 2 + .006 + i * (w - .012) / 5, .024, z, r2=.005, seg=6, b=0)
    for i in range(n):
        for j in (0, 1):
            x, z = (i - 2) * .058, (j - .5) * .058
            if (i, j) in ((3, 1), (4, 1)): p.lathe('foodDark', [(.02, .0306), (0, .031)], x, 0, z, 8, cap=False); continue
            p.lathe('foodCream' if (i + j) % 3 else 'white', [(.016, .02), (.0235, .036), (.0215, .055), (.012, .07), (0, .0745)], x, 0, z, 10, cap=False)
    i_label(p, -.03, .015, d / 2 + .0035)

@model('items')
def cake(p):
    """Прямоугольный торт с розами, угол уже отъеден: внутри коржи."""
    w, d, h, y = .29, .132, .076, .012
    rrings(p, 'foil', [(0, .29, .13, .01), (.008, .33, .156, .012), (.01, .33, .156, .012), (.009, .31, .14, .01)], 2)
    x1 = w / 2 - .06; z1 = .012    # вырез спереди справа
    L = [(-w / 2, d / 2), (x1, d / 2), (x1, z1), (w / 2, z1), (w / 2, -d / 2), (-w / 2, -d / 2)]
    for i, (m, t) in enumerate((('choc', .016), ('foodCream', .008), ('choc', .016), ('foodPink', .008), ('choc', .016), ('foodCream', .012))):
        q = y + sum((.016, .008, .016, .008, .016)[:i]); p.prism(m, L, t, 0, q + t / 2, 0, 'y', .001 if i == 5 else 0)
    # крем по целым бокам
    p.box('foodCream', .004, h, d, -w / 2 - .001, y, 0, r=.001); p.box('foodCream', x1 + w / 2, h, .004, (x1 - w / 2) / 2, y, d / 2 + .001, r=.001); p.box('foodCream', .004, h, z1 + d / 2, w / 2 + .001, y, (z1 - d / 2) / 2, r=.001)
    Y = y + h
    for i in range(9): p.ball('foodPink', .0085, -w / 2 + .012 + i * .0235, y + .006, d / 2 + .003, seg=6, n=3); p.ball('foodPink', .0085, -w / 2 + .012 + i * .0235, Y - .002, d / 2 - .004, seg=6, n=3)
    for x, z, m in ((-.12, -.04, 'foodRed'), (-.095, -.044, 'foodPink'), (.12, -.038, 'foodRed'), (.094, -.044, 'foodPink'), (-.12, .034, 'foodPink'), (.058, .036, 'foodRed')):
        p.lathe(m, [(.012, -.001), (.0175, .007), (.013, .013), (.0135, .009), (.006, .016), (0, .018)], x, Y, z, 9, cap=False); i_leaf(p, 'foodGreen', (x + .008, Y + .003, z + .006), (.6, .1, .8), .024, .013)
    i_text(p, 'choc', '2017', .062, -.03, Y + .0012, .0, rx=-90)
    for x, z in ((.1, .04), (.12, .03), (.108, .052)): p.ball('choc', .004, x, .012, z, seg=5, n=3)
    i_label(p, -.045, .05, d / 2 + .0035)

@model('items')
def cakeSlice(p):
    """Последний кусок торта на блюдце: никто не решается."""
    i_plate(p, 'ceramic', .074, rim='ballBlue')
    a = 24 * D2R; L = .108
    with p.at(-.05, .008, .012, ry=12):
        P = [(0, 0)] + [(L * math.cos(t), L * math.sin(t)) for t in np.linspace(-a, a, 5)]
        for i, (m, t) in enumerate((('choc', .013), ('foodCream', .007), ('choc', .013), ('foodPink', .007), ('choc', .013), ('foodCream', .007))): y = sum((.013, .007, .013, .007, .013, .007)[:i]); p.prism(m, P, t, 0, y + t / 2, 0, 'y', 0)
        surf(p, 'foodCream', [[(L * 1.03 * math.cos(t), y, L * 1.03 * math.sin(t)) for t in np.linspace(a, -a, 5)] for y in (0, .062)], (0, .03, 0))
        p.lathe('foodPink', [(.012, 0), (.016, .006), (.013, .012), (.006, .013), (0, .016)], .078, .06, 0, 8, cap=False); p.ball('foodRed', .012, .078, .08, 0, seg=9, n=5); p.tube('foodGreen', [(.078, .09, 0), (.082, .104, .003), (.09, .112, .004)], .0013, 4)

@model('items')
def pizzaBox(p):
    """Коробка пиццы: квадрат .42 в ячейку не лезет, поэтому «маленькая»."""
    w, h, d = .42, .036, .152
    p.box('cardboard', w, h, d, r=.003); p.box('cardboard', w + .004, .003, d + .002, 0, h - .003, 0, r=0)
    p.box('foodDark', w * .98, .0012, .001, 0, h - .006, d / 2 + .0004, r=0)
    with p.at(0, h + .0006, 0, rx=-90):
        i_text(p, 'plasticRed', 'ПИЦЦА', .05, .05, .012, 0); i_text(p, 'plasticGreen', 'горячая (была)', .022, .05, -.03, 0)
        p.prism('foodYellow', [(-.175, -.05), (-.1, .0), (-.17, .055)], .001, 0, 0, .0005, 'z', 0); p.prism('foodBrown', [(-.186, -.056), (-.174, -.052), (-.168, .056), (-.18, .062)], .0012, 0, 0, .0005, 'z', 0)
        for x, y in ((-.155, -.025), (-.152, .02), (-.128, .0)): disc(p, 'foodRed', .011, x, y, .0014, 9)
    p.lathe('foodGold', [(.026, h + .0008), (0, h + .0009)], .172, 0, -.03, 11, cap=False, sz=.8)
    i_label(p, 0, h * .46, d / 2 + .001)

def i_slice(p, L=.15, a=22, t=.012, y=0, droop=0.0, seed=1, tops=True):
    """Кусок пиццы остриём к −X."""
    A = a * D2R
    P = [(0, 0)] + [(L * math.cos(q), L * math.sin(q)) for q in np.linspace(-A, A, 6)]; P = [(x - L * .55, z) for x, z in P]
    p.prism('foodGold', P, t * .6, 0, y + t * .3, 0, 'y', 0); K = [(.96 * x - .003, z * .93) for x, z in P]; p.prism('foodYellow', K, t * .5, 0, y + t * .7, 0, 'y', .002)
    p.tube('foodBrown', [(L * .99 * math.cos(q) - L * .55, y + t * .8, L * .99 * math.sin(q)) for q in np.linspace(-A * 1.04, A * 1.04, 7)], [.006, .0105, .011, .0105, .006], 7)
    if tops:
        for x, z, r in ((-.02, 0, .0125), (.018, -.022, .013), (.022, .022, .012)): p.lathe('foodRed', [(r, y + t * .9), (r * .9, y + t * 1.15), (0, y + t * 1.1)], x * L / .15, 0, z * L / .15, 9, cap=False)
        for x, z in ((.0, .017), (.035, 0), (-.045, .004), (.006, -.012)): p.box('foodGreen', .009, .003, .006, x * L / .15, y + t * .95, z * L / .15, r=0, ry=x * 2000)

@model('items')
def pizzaSlice(p):
    p.lathe('paper', [(.078, 0), (.08, .0015), (0, .002)], seg=20, cap=.5)
    with p.at(0, .002, 0, ry=28): i_slice(p, .15)
    for x, z in ((-.05, .04), (.05, -.05), (.0, .062)): p.ball('foodGold', .0035, x, .004, z, seg=5, n=3)

@model('items')
def olivier(p):
    """Таз оливье: главный салат года. Овальный — чтобы влез."""
    k = .56
    p.lathe('glass', [(.075, 0), (.077, .004), (.124, .036), (.148, .088), (.144, .088)], seg=22, sz=k, cap=.5)
    p.lathe('foodCream', [(.07, .008), (.118, .036), (.14, .078)], seg=18, sz=k, cap=.5)
    q = i_dome(p, 'foodCream', .141, .141 * k, .05, 0, .076, 0, 3, .13, 4, 18); i_bits(p, q, ('foodGreen', 'foodOrange', 'foodPink', 'foodYellow', 'foodGreen', 'foodWhite'), 50, .0145, 5, .93, up=.001)
    i_bits(p, lambda a, f, u: (((.112 + .022 * f) * math.cos(a)), .036 + f * .034, (.112 + .022 * f) * math.sin(a) * k), ('foodGreen', 'foodOrange', 'foodPink'), 22, .012, 9)
    p.lathe('foodWhite', [(.028, .004), (.027, .009), (.018, .01)], .0, .118, .004, 11, cap=False); p.lathe('foodYellow', [(.02, .008), (.016, .014), (0, .0155)], .0, .118, .004, 9, cap=False)
    i_leaf(p, 'leaf', (-.02, .124, .006), (-.8, .5, .3), .042, .02); i_leaf(p, 'leaf', (-.02, .124, .006), (-.6, .4, -.6), .035, .018)
    i_label(p, 0, .062, .0755, rx=-22)

@model('items')
def shuba(p):
    """Селёдка под шубой в разрезе: слои наружу."""
    w, d = .166, .126
    i_tub(p, 'glass', w, .03, d, .02, .012, inner=False)
    for i, (m, t, k) in enumerate((('foodMeat', .013, .9), ('foodCream', .015, .915), ('foodOrange', .013, .92), ('foodYellow', .011, .91), ('foodBeet', .024, .9))):
        y = .004 + sum((.013, .015, .013, .011)[:i]); p.box(m, w * k, t + .001, d * k, 0, y, 0, r=.007 if m == 'foodBeet' else .002)
    for i in range(4):
        for s in (1, -1): p.tube('white', [(-.062 + i * .032 + s * u * .016, .0808, -.05 + .1 * (u + 1) / 2 * 1.0) for u in (-1, 0, 1)], .0022, 4)
    p.lathe('foodYellow', [(.014, .08), (.01, .087), (0, .088)], 0, 0, 0, 9, cap=False)
    for i in range(6): i_leaf(p, 'leaf', (.014 * math.cos(i * 1.05), .082, .014 * math.sin(i * 1.05)), (math.cos(i * 1.05), .15, math.sin(i * 1.05)), .022, .011)
    i_label(p, 0, .034, d / 2 + .0008)

@model('items')
def holodets(p):
    """Холодец дрожит. Внутри мясо, яйцо и морковная звезда."""
    i_plate(p, 'ceramic', .082, rim='plasticGreen')
    p.lathe('foodMeat', [(.045, .008), (.05, .012), (.03, .03), (0, .034)], seg=9, cap=.5); i_bits(p, lambda a, f, u: (.04 * f * math.cos(a), .024 + .012 * math.sin(a * 3), .04 * f * math.sin(a)), ('foodMeat', 'foodBrown', 'foodPink'), 9, .02, 4)
    p.lathe('foodWhite', [(.018, .052), (.018, .056), (0, .0565)], 0, 0, .004, 11); p.lathe('foodYellow', [(.0095, .0562), (.006, .059), (0, .06)], 0, 0, .004, 9, cap=False)
    for x, z in ((-.034, -.012), (.034, -.01), (0, -.032)): p.prism('foodOrange', [(x + (.011 if i % 2 else .005) * math.cos(i * PI / 5), z + (.011 if i % 2 else .005) * math.sin(i * PI / 5)) for i in range(10)], .003, 0, .055, 0, 'y', 0)
    i_leaf(p, 'leaf', (.012, .056, .02), (.7, .1, .7), .024, .012); i_leaf(p, 'leaf', (-.014, .056, .02), (-.7, .1, .7), .022, .011)
    n = 24; R = lambda r, y: [(r * (1 + .05 * (i % 2)) * math.cos(-2 * PI * i / n), y, r * (1 + .05 * (i % 2)) * math.sin(-2 * PI * i / n)) for i in range(n)]
    p.loft('jelly', [R(.066, .006), R(.065, .02), R(.058, .062), R(.052, .068)], False, True)

@model('items')
def fish(p):
    """Рыба в лотке под плёнкой: голова и хвост торчат наружу. Все знают, чья."""
    i_tub(p, 'foil', .15, .022, .1, .02, .016)
    with p.at(0, .034, 0, rx=-24, rz=5):
        S = [(-.078, 0, .004, .006, .012, 2), (-.07, 0, .003, .022, .03, 2), (-.05, 0, .001, .032, .046, 2), (-.015, 0, 0, .036, .054, 2), (.025, 0, 0, .028, .042, 2), (.056, 0, .001, .012, .018, 2), (.066, 0, .002, .007, .014, 2)]
        p.hull('steel', S, 'x', 12)
        p.hull('plasticBlue', [(q[0], 0, q[2] + q[4] * .3, q[3] * .72, q[4] * .46, 2) for q in S[1:-1]], 'x', 10)
        for s in (1, -1): p.prism('steel', [(.06, .002), (.088, .002 + s * .034), (.076, .002)], .003, 0, 0, 0, 'z', 0)
        p.prism('plasticBlue', [(-.025, .024), (.0, .043), (.018, .02)], .003, 0, 0, 0, 'z', 0)
        for s in (1, -1): p.lathe('white', [(.0075, 0), (.0065, .002), (0, .0025)], M=move(-.058, .01, s * .0145) @ rot(rx=90 * s), seg=9, cap=False); p.lathe('black', [(.0035, .0024), (0, .0034)], M=move(-.058, .01, s * .0145) @ rot(rx=90 * s), seg=7, cap=False)
        for s in (1, -1): p.tube('dark', [(-.043, .018, s * .0165), (-.038, .002, s * .0185), (-.043, -.014, s * .0165)], .0012, 4)
        p.tube('foodRed', [(-.0785, -.001, .003), (-.074, -.004, .008), (-.066, -.006, .013)], .0013, 4)
    p.lathe('foodYellow', [(.017, 0), (.017, .004), (0, .0042)], M=move(.036, .03, .036) @ rot(rx=50, rz=10), seg=11); p.lathe('foodYellow', [(.017, 0), (.017, .004), (0, .0042)], M=move(.012, .027, .042) @ rot(rx=60, rz=-10), seg=11)
    i_leaf(p, 'leaf', (-.03, .024, .04), (.5, .3, .8), .034, .016); i_leaf(p, 'leaf', (-.03, .024, .04), (-.5, .3, .8), .03, .014)

@model('items')
def pot(p):
    """Овальная кастрюля с борщом, крышка набекрень — просвет для половника."""
    r, h, k = .125, .115, .62
    p.lathe('plasticRed', [(r - .006, 0), (r, .006), (r, h), (r + .004, h + .003), (r - .002, h + .004), (r - .004, h - .012)], seg=24, cap=.5, sz=k)
    p.lathe('foodBeet', [(r - .003, h - .012), (0, h - .01)], seg=16, cap=False, sz=k)
    for x in (-.066, 0, .066): z = k * math.sqrt(r * r - x * x); p.lathe('white', [(.017, 0), (0, .0008)], M=move(x, h * .62, z + .0014) @ rot(ry=math.atan2(x * k, z / k) / D2R) @ rot(rx=90), seg=10, cap=False)
    for s in (-1, 1): p.pipe('black', [(s * (r - .002), h * .74, -.026), (s * (r + .032), h * .74, -.026), (s * (r + .032), h * .74, .026), (s * (r - .002), h * .74, .026)], .0055, .018, 6)
    q = p.node('lid', .006, h, 0)
    with q.at(.01, h + .006, -.004, rz=-5): q.lathe('plasticRed', [(r + .003, 0), (r + .003, .004), (r * .7, .02), (.02, .03), (0, .031)], seg=22, cap=False, sz=k); q.lathe('steel', [(r + .004, -.001), (r + .006, .002), (r + .004, .005)], seg=22, cap=False, sz=k); q.lathe('black', [(.008, .028), (.008, .038), (.017, .044), (.015, .052), (0, .054)], seg=10, cap=False)
    i_label(p, 0, .034, r * k + .002)

@model('items')
def dumplings(p):
    """Пачка пельменей, порвана: пельмени высыпались."""
    with p.at(0, 0, -.022, rx=-4):
        cushion(p, 'plasticBlue', .15, .13, .062, 0, 0, 0); p.box('plasticBlue', .13, .02, .004, 0, .118, 0, r=0)
        p.lathe('white', [(.042, 0), (0, .001)], M=move(0, .078, .0312) @ rot(rx=90), seg=18, cap=False, sz=.62); i_text(p, 'plasticRed', 'ПЕЛЬМЕНИ', .0205, 0, .078, .033)
    def one(x, y, z, ry, rx=0):
        with p.at(x, y, z, ry=ry, rx=rx, k=.85):
            p.ball('foodCream', .0165, 0, .012, 0, sy=.75, seg=9, n=5)
            p.lathe('foodCream', [(.0165, .009), (.0225, .0095), (.0165, .013)], seg=10, cap=False); p.lathe('foodCream', [(0, 0), (.005, .0025), (.0045, .006)], .0, .005, .019, 6, cap=False)
    for x, y, z, a in ((-.045, 0, .028, 10), (-.012, 0, .036, 60), (.022, 0, .03, 200), (.054, 0, .036, 130), (.004, .016, .024, 30), (-.028, .015, .02, 90)): one(x, y, z, a)
    i_label(p, 0, .044, .0102, rx=-8)

@model('items')
def cutlets(p):
    """Домашние котлеты и пюре."""
    i_plate(p, 'ceramic', .08, rim='plasticRed')
    q = i_dome(p, 'foodCream', .044, .04, .034, -.026, .007, -.022, 6, .2, 4, 12); p.box('foodYellow', .014, .006, .014, -.026, .037, -.022, r=.002, ry=20)
    for x, y, z, a, b in ((.03, .007, -.026, 30, 0), (.032, .007, .03, -25, 0), (-.024, .007, .036, 10, 0), (.03, .026, .002, 70, 8)):
        with p.at(x, y, z, ry=a, rx=b): p.lathe('foodBrown', [(.018, 0), (.0255, .006), (.0245, .016), (.014, .022), (0, .023)], seg=11, sx=1.25, sz=.95); [p.tube('foodDark', [(u, .0232 - abs(u) * .12, -.014), (u, .0238 - abs(u) * .12, 0), (u, .0232 - abs(u) * .12, .014)], .0014, 3) for u in (-.012, 0, .012)]
    i_leaf(p, 'leaf', (-.05, .01, .01), (-.4, .5, .7), .03, .015); i_leaf(p, 'leaf', (-.05, .01, .01), (.1, .5, .8), .026, .013)

@model('items')
def sandwich(p):
    """Бутерброд треугольником: сыр, ветчина, лист салата."""
    T = lambda k=1, dx=0: [((x + dx) * k, z * k) for x, z in ((-.078, -.036), (.078, -.036), (.0, .046))]
    def lay(m, y, t, k, b=.002, ry=0):
        with p.at(0, y, 0, ry=ry): p.prism(m, T(k), t, 0, t / 2, 0, 'y', b)
    lay('foodCream', 0, .018, .985); lay('foodBrown', .001, .016, 1.0, .002)
    n = 26; o = T(1.09); per = []
    for i in range(3):
        a, b = np.array(o[i]), np.array(o[(i + 1) % 3]); per += [a + (b - a) * j / 9 for j in range(9)]
    R = [(x, .02 + .0055 * math.sin(i * 2.1), z) for i, (x, z) in enumerate(per)]; V = [(0, .022, 0)] + R
    F = [[0, 1 + (i + 1) % 27, 1 + i] for i in range(27)]; p.add(V, F + [f[::-1] for f in F], 'foodGreen')
    lay('foodPink', .024, .007, 1.03, .001, 3); lay('foodYellow', .031, .005, 1.05, .001, -3); lay('foodRed', .036, .006, .96, .001)
    lay('foodBrown', .042, .017, 1.0, .002); lay('foodCream', .043, .0168, .95, .001)
    p.rod('wood', (.0, .03, .0), (.004, .098, 0), .0014, seg=4); p.lathe('foodGreen', [(0, .076), (.008, .08), (.008, .09), (0, .094)], .003, 0, 0, 8, cap=False); p.lathe('foodRed', [(.003, .0935), (0, .096)], .004, 0, 0, 5, cap=False)

@model('items')
def mandarins(p):
    """Сетка мандаринов."""
    for i, (x, y, z) in enumerate(((-.038, 0, .016), (.034, 0, .02), (-.002, 0, -.034), (-.03, .044, -.004), (.032, .042, -.008), (.002, .044, .034), (.004, .08, .004))): i_mandarin(p, .032 + .002 * (i % 2), x, y, z, leaf=i in (4, 5), ry=i * 77)
    R = [(.066, .004), (.08, .03), (.076, .07), (.05, .11), (.012, .135), (.02, .152)]
    for s in (1, -1):
        for i in range(9): p.tube('plasticRed', [(r * math.cos(i * 2 * PI / 9 + s * j * .3) * .98, y, r * math.sin(i * 2 * PI / 9 + s * j * .3) * .84) for j, (r, y) in enumerate(R)], .0009, 3)
    p.lathe('plasticYellow', [(.014, .13), (.014, .142)], seg=8)

@model('items')
def apple(p):
    r = .042
    p.lathe('foodRed', [(.012, .003), (.02, 0), (.034, .012), (r, .042), (.037, .064), (.022, .077), (.008, .071), (0, .064)], seg=16, cap=False); p.lathe('foodRed', [(0, .008), (.012, .003)], seg=8, cap=False)
    p.lathe('foodCream', [(.021, 0), (.018, .004), (0, .006)], M=move(.03, .044, .0225) @ rot(ry=52) @ rot(rx=90), seg=9, cap=False, sz=1.15)
    p.tube('woodDark', [(0, .064, 0), (.003, .08, 0), (.01, .092, .002)], .0018, 5); i_leaf(p, 'leaf', (.003, .08, 0), (.8, .5, .3), .034, .018)

@model('items')
def bananaBlack(p):
    """Бананы, пережившие лучшие времена. Держатся достойно."""
    for i, (z, k, m) in enumerate(((-.034, .94, 'foodDark'), (.0, 1.06, 'foodBrown'), (.034, .98, 'foodDark'))):
        P = [(-.08, .088, z * .15), (-.07, .062, z * .6), (-.042, .03, z), (0, .019, z * 1.15), (.044 * k, .034, z * 1.05), (.07 * k, .068, z * .95), (.076 * k, .084, z * .9)]
        Q = spline(P, 2); p.tube(m, Q, [.004, .006, .015, .0185, .0185, .0165, .012, .004], 7)
        for j in range(4): c = Q[4 + j * 2]; n = unit(np.array([-c[0] * .8, .05, 0])); p.ball('foodGold' if m == 'foodDark' else 'foodDark', .0062, *(c + n * .0165 + np.array([0, 0, .004 * (-1) ** j])), sy=.45, seg=7, n=3, rz=c[0] * 700)
    p.ball('foodDark', .009, -.081, .09, 0, sy=1.4, seg=7, n=4)
    i_eye(p, -.012, .036, .0555, .0085, (.2, .3)); i_eye(p, .008, .036, .0555, .0068, (-.2, .3))
    p.tube('foodDark', [(-.012, .02, .0575), (-.002, .0165, .0585), (.008, .021, .0575)], .0013, 4)   # улыбается через силу

@model('items')
def lemon(p):
    """Половинка лимона и дольки на блюдце."""
    i_plate(p, 'ceramic', .066)
    def wheel(r, M):
        p.lathe('foodYellow', [(r * .96, -.0002), (r, .003), (r * .96, .006)], M=M, seg=14, cap=False); p.lathe('foodCream', [(r * .96, .0058), (0, .006)], M=M, seg=14, cap=False); p.lathe('foodCream', [(0, 0), (r * .96, 0)], M=M, seg=14, cap=False)
        for i in range(7):
            a = i * 2 * PI / 7; q = 2 * PI / 7 * .4
            V = [(r * .12 * math.cos(a), .0064, r * .12 * math.sin(a)), (r * .82 * math.cos(a - q), .0064, r * .82 * math.sin(a - q)), (r * .86 * math.cos(a), .0064, r * .86 * math.sin(a)), (r * .82 * math.cos(a + q), .0064, r * .82 * math.sin(a + q))]; p.add(V, [[3, 2, 1, 0]], 'foodYellow', None, M)
    with p.at(-.012, .008, -.012): p.lathe('foodYellow', [(.0, .0), (.012, .002), (.032, .018), (.0345, .036)], seg=14, cap=False); wheel(.035, move(0, .0335, 0))
    wheel(.028, move(.034, .008, .022)); wheel(.028, move(.018, .012, .034) @ rot(rx=18, rz=12))

@model('items')
def sushi(p):
    """Сет роллов: шесть штук, васаби, палочки."""
    p.box('black', .166, .012, .108, 0, 0, 0, r=.004); p.box('foodRed', .156, .001, .098, 0, .0118, 0, r=0)
    for i in range(6):
        x, z = -.052 + (i % 3) * .036, -.022 + (i // 3) * .037; m = ('foodOrange', 'foodGreen', 'foodRed', 'foodRed', 'foodOrange', 'foodGreen')[i]
        p.lathe('fir', [(.0162, .0125), (.0165, .036)], x, 0, z, 12, cap=False); p.lathe('foodWhite', [(.0165, .036), (.0145, .038), (.007, .0375)], x, 0, z, 12, cap=False); p.lathe(m, [(.0075, .037), (.006, .04), (0, .0405)], x, 0, z, 7, cap=False)
    p.ball('foodGreen', .013, .058, .018, -.028, sy=.8, seg=8, n=5)
    for i in range(3): i_leaf(p, 'foodPink', (.045 + i * .006, .014 + i * .002, .006), (.6, .2, .5 - i * .3), .032, .018, .6)
    for i in (0, 1): p.rod('wood', (-.082, .016, .05 + i * .007), (.082, .016, .044 + i * .004), .0026, .0016, 5)

@model('items')
def bread(p):
    """Полбуханки в пакете, горбушка отрезана."""
    S = [(-.056, 0, 0, .0), (.07, 0, 0, 0)]
    o = [(-.046, 0), (.046, 0), (.05, .02), (.047, .055), (.054, .068), (.045, .09), (.02, .1), (-.02, .1), (-.045, .09), (-.054, .068), (-.047, .055), (-.05, .02)]
    p.prism('foodBrown', o, .118, .02, 0, 0, 'x', .006); p.prism('foodCream', [(z * .91, .004 + y * .92) for z, y in o], .002, -.0395, 0, 0, 'x', 0)
    with p.at(-.056, .001, .012, rz=12, ry=6): p.prism('foodBrown', o, .013, 0, 0, 0, 'x', .002); p.prism('foodCream', [(z * .91, .004 + y * .92) for z, y in o], .001, -.0068, 0, 0, 'x', 0)
    for i in range(3): p.tube('foodCream', [(-.004 + i * .03, .098, -.022), (.004 + i * .03, .1022, 0), (.012 + i * .03, .098, .022)], [.001, .0035, .001], 4)

@model('items')
def pie(p):
    """Пирог с решёткой, один кусок уже «попробовали»."""
    p.lathe('foil', [(.06, 0), (.075, .024), (.079, .025), (.078, .028)], seg=20, cap=.5); p.lathe('foodRed', [(.074, .026), (0, .03)], seg=16, cap=False)
    n = 20; p.tube('foodGold', [((.073 + .0025 * (i % 2)) * math.cos(i * 2 * PI / n), .029 + .002 * (i % 2), (.073 + .0025 * (i % 2)) * math.sin(i * 2 * PI / n)) for i in range(n)], .0075, 5, wrap=True)
    for s in (0, 1):
        for i in (-2, -1, 0, 1, 2):
            c = i * .026; L = math.sqrt(max(.07 ** 2 - c * c, 0))
            with p.at(0, .032 + s * .002, 0, ry=35 + s * 90): p.box('foodGold', L * 2, .004, .011, 0, 0, c, r=0)
    i_bits(p, lambda a, f, u: (.055 * f * math.cos(a), .032, .055 * f * math.sin(a)), ('foodRed',), 8, .013, 3, 1, 'ball')

@model('items')
def candyBox(p):
    """Коробка конфет, открытая: половина фантиков пустые."""
    w, d = .3, .13
    i_tub(p, 'dressPlum', w, .026, d, .01, .0, .004, seg=1); p.box('foodCream', w - .012, .004, d - .012, 0, .008, 0, r=0)
    with p.at(0, .026, -d / 2 + .001, rx=-76): p.box('dressPlum', w, .006, .1, 0, -.003, .05, r=.002); p.box('foodCream', w - .012, .001, .09, 0, -.0038, .05, r=0); i_text(p, 'dressPlum', 'С НАСТУПАЮЩИМ', .024, 0, -.0044, .056, rx=90); p.box('tinselGold', .2, .0006, .003, 0, -.0042, .034, r=0)
    for i in range(18):
        x, z = -.122 + (i % 6) * .049, -.036 + (i // 6) * .036; k = (i * 7 + 3) % 5
        p.lathe('tinselGold' if (i % 2) else 'foil', [(.014, .012), (.0185, .021), (.016, .02), (.0145, .0135), (0, .013)], x, 0, z, 10, cap=False)
        if k in (1, 3): continue
        if k: p.lathe('choc', [(.0145, .013), (.0135, .024), (.008, .03), (0, .0305)], x, 0, z, 10, cap=False); p.tube('foodCream', [(x - .007, .0295, z), (x, .0318, z + .003), (x + .007, .0295, z)], .0013, 3)
        else: p.box('foodCream' if i % 3 else 'choc', .022, .014, .022, x, .013, z, r=.003); p.ball('foodBrown', .005, x, .028, z, seg=6, n=3)
    i_label(p, 0, .0135, d / 2 + .0008)

@model('items')
def veganBowl(p):
    """Полезная миска: киноа, авокадо, редис, проростки. Очень красиво и очень грустно."""
    i_bowl(p, 'wood', .078, .056, seg=18)
    q = i_dome(p, 'foodGreen', .071, .071, .016, 0, .046, 0, 5, .3, 3, 14)
    for i in range(5):   # веер авокадо
        with p.at(-.034 + i * .009, .06, .03 - i * .003, ry=30 + i * 10, rx=-50): p.lathe('foodGreen', [(.017, 0), (.018, .003)], seg=9, sz=1.35); p.lathe('foodYellow', [(.0145, .0032), (0, .0034)], seg=9, sz=1.35, cap=False)
    for i, (x, z) in enumerate(((.03, .03), (.044, .016), (.036, .002), (.022, .016))): p.lathe('foodBeet', [(.0135, 0), (.0135, .003)], M=move(x, .063 + i * .001, z) @ rot(rx=20), seg=10); p.lathe('white', [(.0115, .0031), (0, .0033)], M=move(x, .063 + i * .001, z) @ rot(rx=20), seg=10, cap=False)
    p.lathe('foodOrange', [(.022, .055), (.02, .066), (.01, .071), (0, .071)], .018, 0, -.036, 9, cap=False); i_bits(p, lambda a, f, u: (-.034 + .022 * f * math.cos(a), .066 - .01 * f, -.03 + .02 * f * math.sin(a)), ('foodCream', 'foodGold'), 14, .008, 2, 1, 'ball')
    R = random.Random(3)
    for i in range(9): x, z = R.uniform(-.012, .012), R.uniform(-.01, .012); a = R.uniform(-.02, .02); p.tube('foodWhite', [(x, .06, z), (x + a * .6, .085, z), (x + a, .098 + R.uniform(0, .014), z + a * .4)], .0011, 3); p.ball('leaf', .004, x + a, .102, z + a * .4, sy=.6, sx=1.5, seg=5, n=3)

@model('items')
def herring(p):
    """Селёдка с луком в селёдочнице: лежит с достоинством."""
    p.lathe('ceramic', [(.05, 0), (.052, .003), (.082, .015), (.08, .0175), (.05, .007), (0, .0065)], seg=20, sz=.62, cap=.5)
    with p.at(0, .022, 0):
        S = [(-.076, 0, .002, .008, .008, 2), (-.066, 0, .002, .02, .018, 2), (-.044, 0, .002, .03, .026, 2.2)]; p.hull('steel', S, 'x', 10)
        for i in range(6):
            x = -.034 + i * .0145; w = (.031, .033, .032, .028, .022, .016)[i]
            with p.at(x, 0, 0, rz=-8): p.hull('steel', [(0, 0, 0, w, w * .84, 2.2), (.0115, 0, 0, w * .97, w * .81, 2.2)], 'x', 10); p.lathe('foodPink', [(0, -.0005), (w * .4, -.0003)], axis='x', seg=8, cap=False)
        p.prism('steel', [(.05, -.004), (.08, -.024), (.072, 0), (.08, .024), (.05, .004)], .004, 0, 0, 0, 'y', 0)
        for s in (1, -1): p.lathe('white', [(.0045, 0), (0, .0018)], M=move(-.062, .006, s * .0088) @ rot(rx=90 * s), seg=7, cap=False); p.lathe('black', [(.002, .0016), (0, .0024)], M=move(-.062, .006, s * .0088) @ rot(rx=90 * s), seg=6, cap=False)
    for x, z, r, a in ((-.02, .012, .013, 20), (.008, .0, .0145, -12), (.03, -.012, .012, 30), (.02, .02, .011, 8), (-.03, -.012, .0125, -18)):
        with p.at(x, .0385 - abs(z) * .5, z, rx=a, rz=a * .5): p.tube('white', [(r * math.cos(t), 0, r * math.sin(t)) for t in np.arange(10) * PI / 5], .0019, 4, wrap=True)
    i_leaf(p, 'leaf', (-.068, .02, .012), (-.3, .3, .9), .028, .013)

@model('items')
def chicken(p):
    """Курица целиком на лотке, ножки вверх."""
    i_tub(p, 'white', .16, .018, .122, .016, .012)
    p.hull('foodGold', [(-.062, 0, .036, .03, .032, 2), (-.048, 0, .04, .068, .058, 2), (-.01, 0, .046, .094, .076, 2), (.03, 0, .04, .082, .062, 2), (.052, 0, .034, .04, .034, 2)], 'x', 14)
    for s in (1, -1):
        P = [(-.02, .046, s * .04), (.018, .056, s * .05), (.042, .068, s * .038)]; p.tube('foodGold', spline(P, 3), [.014, .024, .023, .015, .008], 8); p.rod('foodCream', (.042, .068, s * .038), (.062, .078, s * .03), .006, .005, 6); p.ball('foodCream', .0085, .064, .08, s * .03, seg=6, n=4); p.lathe('white', [(.009, 0), (.011, .012), (.008, .013)], M=move(.048, .07, s * .036) @ rot(rz=-60), seg=7, cap=False)
        p.tube('foodGold', [(-.04, .044, s * .036), (-.02, .036, s * .052), (.004, .034, s * .05)], [.009, .011, .005], 6)
    for i in range(7): a = i * .9; p.ball('foodBrown', .008, -.03 + (i % 4) * .017, .081 - abs(i - 3) * .002, .018 * math.sin(a), sy=.25, seg=6, n=3)
    for i in range(4): i_leaf(p, 'leaf', (-.06 + .02 * i, .018, .046), (.3 * (-1) ** i, .3, .7), .028, .016)
    i_label(p, 0, .012, .0605)

@model('items')
def popcorn(p):
    """Попкорн для микроволновки: ведёрко и горка."""
    n = 16
    R = lambda r, y: [(r * math.cos(-2 * PI * (i + .5) / n), y, r * math.sin(-2 * PI * (i + .5) / n)) for i in range(n)]
    A, B = np.array(R(.044, 0)), np.array(R(.06, .13))
    for i in range(n): j = (i + 1) % n; q = [A[i], A[j], B[j], B[i]]; p.add(q, [[0, 1, 2, 3], [3, 2, 1, 0]], 'plasticRed' if i % 2 else 'white')
    p.add(A, [list(range(n))[::-1]], 'white')
    q = i_dome(p, 'foodCream', .056, .056, .04, 0, .118, 0, 4, .25, 3, 12); G = random.Random(5)
    for i in range(26):
        f = math.sqrt(G.random()) * .95; c = q(G.uniform(0, 6.28), f); m = ('white', 'foodCream', 'foodYellow')[i % 3]
        for k in range(2): p.ball(m, .009 * G.uniform(.8, 1.2), c[0] + G.uniform(-.006, .006), c[1] + G.uniform(0, .006), c[2] + G.uniform(-.006, .006), seg=5, n=3)
    p.ball('white', .009, .064, .008, .042, seg=6, n=4)
    i_label(p, 0, .066, .0535, rx=-7)
