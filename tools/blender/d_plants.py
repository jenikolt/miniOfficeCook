# d_plants.py — растения и бабл-ти там, где ему не место.

def d_pot(p, mat, r, h, soil=True, k=.78, dish=None):
    if dish: p.lathe(dish, [(r * .9, 0), (r * 1.12, .012), (r * 1.06, .014), (r * .85, .006), (0, .006)], seg=18, cap=.5)
    y = .006 if dish else 0
    p.lathe(mat, [(r * k, y), (r * .96, y + h * .8), (r * 1.06, y + h * .8), (r * 1.06, y + h), (r * .94, y + h), (r * .9, y + h * .86)], seg=18, cap=.5)
    if soil: p.lathe('soil', [(r * .92, y + h * .86), (r * .6, y + h * .9), (0, y + h * .91)], seg=14, cap=False)
def d_leaf(p, mat, base, ang, el, L, w, droop=.3, fold=.2, n=4):
    """Лист-лодочка: от точки base по азимуту ang (град), подъём el; двусторонний, 2 полосы."""
    a, e = ang * D2R, el * D2R
    d = np.array((math.cos(a) * math.cos(e), math.sin(e), -math.sin(a) * math.cos(e))); s = np.array((math.sin(a), 0, math.cos(a)))
    R = []
    for i in range(n + 1):
        t = i / n; c = np.array(base) + d * L * t + np.array((0, -droop * L * t * t, 0)); q = w * math.sin(PI * min(.97, t * .93 + .05)) ** .8 / 2
        R.append([c - s * q + (0, fold * q, 0), c, c + s * q + (0, fold * q, 0)])
    p.loft(mat, R, False, False, closed=False)

@model('decor', .7, 1.35, .7)
def plant_ficus(p):
    R = random.Random(3); d_pot(p, 'ceramic', .15, .27, dish='plasticGrey')
    for q in range(3):
        a = q * 2.1; top = (.09 * math.cos(a), .95 - q * .12, .09 * math.sin(a))
        P = spline([(.02 * math.cos(a), .24, .02 * math.sin(a)), (-.03 * math.cos(a), .5, .03 * math.sin(a)), top], 3); p.tube('woodDark', P, [.013, .006], 6)
        for i in range(27):
            t = .42 + .6 * i / 26; b = P[min(len(P) - 1, int(t * (len(P) - 1)))]
            d_leaf(p, 'leaf', b + np.array((0, R.uniform(-.03, .05), 0)), i * 137.5 + q * 40, R.uniform(5, 60) if i < 23 else 75, R.uniform(.17, .26), R.uniform(.07, .1), .45, .25, 3)

@model('decor', .44, .34, .44)
def plant_spider(p):
    """Хлорофитум: полосатый фонтан."""
    d_pot(p, 'plasticYellow', .07, .12); R = random.Random(5)
    for i in range(34):
        L = R.uniform(.17, .28); e = R.uniform(35, 80)
        d_leaf(p, 'leaf' if i % 3 else 'foodCream', (0, .11, 0), i * 137.5, e, L, .017, .95, .3, 5)

@model('decor', .16, .3, .16)
def plant_cactus(p):
    """Кактус сисадмина в колпаке."""
    d_pot(p, 'plasticBlue', .055, .08)
    flutes(p, 'leaf', [(.026, .07), (.04, .09), (.045, .14), (.04, .19), (.022, .215), (.002, .222)], 9, .2)
    with p.at(.035, .13, .01, rz=-50): flutes(p, 'leaf', [(.016, 0), (.019, .02), (.017, .04), (.003, .05)], 7, .2)
    for i in range(26):
        a = i * 2.4; y = .085 + i * .0045; r = .044 if y < .17 else .036; p.rod('foodCream', (r * math.cos(a), y, r * math.sin(a)), ((r + .013) * math.cos(a), y + .004, (r + .013) * math.sin(a)), .0009, .0003, 3)
    with p.at(0, .195, 0, rz=8, k=.42): d_hat(p)

def d_hat(p):
    """Колпак: радиус .1, высота .24."""
    p.lathe('fur', [(.092, 0), (.108, .012), (.108, .034), (.092, .044)], seg=14, cap=False)
    P = [(0, .03, 0), (.005, .1, 0), (.03, .17, 0), (.075, .2, 0), (.115, .17, 0)]; p.tube('santa', spline(P, 3), [.096, .075, .05, .03, .014], 12); p.ball('fur', .026, .122, .152, 0, seg=9, n=6)
@model('decor')
def santa_hat(p): d_hat(p)

@model('decor', .13, .1, .13)
def plant_succulent(p):
    d_pot(p, 'ceramic', .045, .055)
    for k in range(3):
        for i in range(7 - k): d_leaf(p, 'mold' if k < 2 else 'foodPink', (0, .048 + k * .01, 0), i * 360 / (7 - k) + k * 25, 15 + k * 28, .05 - k * .011, .026, -.2, .5, 3)

@model('decor', .12, .3, .12)
def fir_vase(p):
    """Еловая ветка и мандарин в банке."""
    p.lathe('glass', [(.034, 0), (.037, .01), (.037, .09), (.03, .1), (.03, .11)], seg=14, cap=.5); R = random.Random(2)
    for q in range(3):
        a = q * 2.1 + .4; P = spline([(0, .01, 0), (.02 * math.cos(a), .12, .02 * math.sin(a)), (.075 * math.cos(a), .27 - q * .02, .075 * math.sin(a))], 5); p.tube('woodDark', P, [.003, .0012], 4)
        for i in range(30):
            b = P[4 + int(i / 30 * (len(P) - 4))]; t = R.uniform(0, 6.28); L = .035
            p.rod('fir', b, b + np.array((math.cos(t) * L, .016, math.sin(t) * L)), .0016, .0006, 3)
    p.ball('foodOrange', .024, .058, .023, .02, sy=.9, seg=10, n=6)

@model('decor', .085, .17, .085)
def bubble_tea(p):
    """Бабл-ти: купол, толстая трубочка, шарики на дне."""
    p.lathe('foodCream', [(.024, .002), (.0335, .1), (0, .101)], seg=16, cap=.5)
    p.lathe('clearPlastic', [(.026, 0), (.0365, .112)], seg=16, cap=.5)
    for i in range(22):
        a = i * 2.4; r = (.0245, .012)[i % 3 == 0]; p.ball('choc', .0052, r * math.cos(a), .007 + (i % 4) * .0075, r * math.sin(a), seg=6, n=4)
    p.lathe('plasticWhite', [(.0385, .11), (.0395, .114), (.0365, .118)], seg=16, cap=False); p.lathe('clearPlastic', [(.036, .117), (.032, .132), (.014, .142)], seg=16, cap=False)
    p.rod('plasticRed', (-.007, .02, 0), (.013, .178, .004), .0055, seg=8)
