# d_kitchen.py — кухонная мелочь: чай, сахар, полотенце, моющее, варежки, венок.

@model('decor', .2, .14, .13)
def tea_box(p):
    """Коробка чая с пакетиками на ниточках: ассорти «что было»."""
    p.box('leaf', .2, .085, .012, 0, 0, .058, r=.001); p.box('leaf', .2, .085, .004, 0, 0, -.06, r=0); p.box('leaf', .2, .004, .12, 0, 0, 0, r=0)
    for s in (-1, 1): p.box('leaf', .004, .085, .12, s * .098, 0, 0, r=0)
    with p.at(0, .085, -.062, rx=-24): p.box('leaf', .2, .11, .004, 0, 0, 0, r=0); p.box('foodYellow', .13, .06, .002, 0, .025, .003, r=0)
    p.box('foodCream', .13, .045, .002, 0, .02, .065, r=0)
    for i in range(14): p.box(('foodCream', 'foodRed', 'foodCream', 'foodYellow')[i % 4], .008, .055, .1, -.084 + i * .0129, .014 + (i * 7 % 5) * .004, 0, r=0, rz=(i * 5 % 7) - 3)
    for x, m in ((-.06, 'foodRed'), (.02, 'foodYellow'), (.07, 'foodGreen')):
        p.tube('white', [(x, .075, .05), (x + .004, .087, .068), (x, .055, .069)], .0009, 3); p.panel(m, .016, .02, x, .045, .0695)

@model('decor', .12, .13, .12)
def sugar_jar(p):
    p.lathe('ceramic', [(.04, 0), (.052, .02), (.052, .075), (.042, .09)], seg=18, cap=.5); p.lathe('snow', [(.045, .083), (.02, .092), (0, .095)], seg=14, cap=False)
    p.lathe('plasticBlue', [(.0523, .03), (.0528, .034), (.0528, .046), (.0523, .05)], seg=18, cap=False); p.rod('steel', (.01, .07, 0), (.035, .14, .01), .0025, seg=5); p.ball('steel', .011, .037, .146, .011, sz=.4, sy=1.4, seg=8, n=5)

@model('decor', .21, .07, .21)
def cookie_tin(p):
    """Жестянка из-под печенья. Внутри, разумеется, нитки."""
    p.lathe('plasticBlue', [(.098, 0), (.1, .003), (.1, .055)], seg=28, cap=.5)
    p.lathe('soil', [(.097, .035), (0, .035)], seg=20, cap=False); p.lathe('foodGold', [(.1015, .05), (.1015, .056), (.0965, .056), (.0965, .036)], seg=28, cap=False)
    for i, m in enumerate(('foodRed', 'foodYellow', 'plasticGreen', 'white', 'foodPink')):
        a = i * 72 * D2R; x, z = .055 * math.cos(a), .055 * math.sin(a); p.cyl(m, .019, .03, x, .036, z, seg=10, b=.003); p.cyl('wood', .021, .004, x, .066, z, seg=10, b=0); p.cyl('wood', .007, .001, x, .07, z, seg=6, b=0)
    p.ball('foodRed', .02, 0, .045, 0, seg=9, n=6)
    for i in range(4): a = i * 1.7; p.rod('steel', (0, .05, 0), (.016 * math.cos(a), .09, .016 * math.sin(a)), .0008, seg=3); p.ball(('foodYellow', 'plasticBlue')[i % 2], .0028, .016 * math.cos(a), .09, .016 * math.sin(a), seg=5, n=3)

@model('decor', .07, .22, .05)
def soap_bottle(p):
    p.hull('foodGreen', [(0, 0, 0, .062, .042, 3), (.01, 0, 0, .068, .046, 3), (.1, 0, 0, .06, .044, 2.6), (.145, 0, 0, .05, .04, 2.4), (.17, 0, 0, .024, .024, 2)], 'y', 14)
    p.panel('white', .042, .06, 0, .075, .0245, rx=-2); p.cyl('plasticWhite', .014, .02, 0, .168, 0, seg=10); p.rod('plasticWhite', (0, .185, 0), (0, .212, 0), .004, seg=6); p.box('plasticWhite', .016, .01, .045, 0, .208, .01, r=.003)

@model('decor', .15, .16, .1)
def napkins(p):
    for s in (-1, 1): p.prism('steel', [(-.065, 0), (.065, 0), (.065, .06), (.03, .1), (-.03, .1), (-.065, .06)], .003, 0, 0, s * .03, 'z', .001)
    p.box('steel', .13, .003, .06, 0, 0, 0, r=0)
    for i in range(6): p.box(('white', 'foodRed')[i % 2], .12, .11, .006, (i % 3 - 1) * .003, .004, -.022 + i * .009, r=.001, rz=(i * 5 % 7) - 3)

@model('decor', .3, .44, .06)
def towel(p):
    """Полотенце на крючке: складки, полосы. Задняя плоскость z = 0."""
    p.cyl('steel', .012, .006, 0, .42, 0, seg=10, axis='z', b=0); p.tube('steel', [(0, .42, .005), (0, .412, .03), (0, .428, .038)], .0035, 6)
    def ring(y):
        t = (.43 - y) / .43; w = .02 + .24 * t ** .55; n = 17; R = []
        for i in range(n):
            u = i / (n - 1) * 2 - 1; R.append((u * w / 2, y - (1 - abs(u)) * .0 - abs(u) * .015 * (1 - t), .018 + .013 * math.cos(u * 11 + .5) * min(1, .4 + t) - .004 * abs(u)))
        return R
    Y = [.43, .4, .36, .3, .22, .15, .135, .1, .085, .06, .045, 0]; mats = ['foodCream'] * 5 + ['foodRed', 'foodCream', 'foodRed', 'foodCream', 'foodRed', 'foodCream']
    for i, m in enumerate(mats): p.loft(m, [ring(Y[i + 1]), ring(Y[i])], False, False, closed=False)

@model('decor', .2, .22, .05)
def mittens(p):
    """Варежки сушатся на верёвочке."""
    p.tube('knitMustard', [(-.05, .2, .012), (-.02, .235, .01), (.02, .235, .01), (.05, .2, .012)], .0025, 4)
    for s, r in ((-1, 6), (1, -9)):
        with p.at(s * .05, .2, .012, rz=r):
            p.box('fur', .062, .03, .03, 0, -.03, 0, r=.01); p.hull('knitRed', [(-.03, 0, 0, .056, .024, 2.6), (-.07, 0, 0, .066, .03, 2.6), (-.12, 0, 0, .06, .028, 2.4), (-.15, 0, 0, .03, .016, 2)][::-1], 'y', 12)
            p.tube('knitRed', [(s * .025, -.095, 0), (s * .045, -.08, 0), (s * .05, -.055, 0)], [.014, .013, .009], 7)
            for i in range(3): p.ball('white', .005, (i - 1) * .015, -.075, .0145, sz=.4, seg=5, n=3)

@model('decor', .36, .36, .06)
def wreath(p):
    """Венок: спина z = 0, центр y = .18."""
    R = random.Random(9)
    for i in range(170):
        a = R.uniform(0, 2 * PI); q = R.uniform(-1, 1); r = .125 + q * .02; c, s = math.cos(a), math.sin(a); t = a + R.uniform(.35, .9) * (1 if q > 0 else -1) + (0 if q > 0 else PI) * 0
        b = np.array((r * c, .18 + r * s, .02 + .012 * R.random())); d = np.array((math.cos(a + 1.1 * R.choice((1, .5, 1.6))), math.sin(a + 1.1 * R.choice((1, .5, 1.6))), R.uniform(0, .5)))
        p.rod('fir', b, b + unit(d) * .05, .003, .0008, 3)
    p.tube('woodDark', [(.125 * math.cos(a), .18 + .125 * math.sin(a), .014) for a in np.linspace(0, 2 * PI, 15)[:-1]], .013, 6, wrap=True)
    for i in range(7): a = i * .9 + .3; p.ball(('foodRed', 'foodGold', 'foodRed')[i % 3], .012 if i % 3 else .015, .127 * math.cos(a), .18 + .127 * math.sin(a), .04, seg=9, n=6)
    for s in (-1, 1): cushion(p, 'plasticRed', .06, .02, .034, s * .032, .305, .035, rz=s * 18, rx=90, n=10); p.prism('plasticRed', [(s * .004, .3), (s * .03, .235), (s * .044, .245), (s * .016, .305)], .004, 0, 0, .035, 'z', 0)
    p.ball('plasticRed', .013, 0, .305, .045, seg=8, n=5)

@model('decor', .26, .1, .17)
def gift_s(p): d_gift(p, .22, .1, .16, 'plasticBlue', 'foodGold')
@model('decor', .3, .3, .3)
def gift_m(p): d_gift(p, .26, .2, .26, 'foodRed', 'white')
@model('decor', .2, .3, .2)
def gift_t(p): d_gift(p, .17, .26, .17, 'foodCream', 'foodGreen')
def d_gift(p, w, h, d, m, r):
    p.box(m, w, h, d, 0, 0, 0, r=.004); p.box(r, w * .13, h + .003, d + .003, 0, 0, 0, r=0); p.box(r, w + .003, h + .003, d * .13, 0, 0, 0, r=0)
    for a in (30, 150, 220, 320):
        c, s = math.cos(a * D2R), math.sin(a * D2R); p.tube(r, spline([(0, h, 0), (c * .035, h + .04, s * .035), (c * .07, h + .025, s * .07), (c * .04, h + .004, s * .04), (0, h, 0)], 3), .008, 5, .35)
    p.ball(r, .012, 0, h + .008, 0, seg=7, n=4)
