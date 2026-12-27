# d_desks.py — вещи на столах сотрудников: по ним видно, кто где сидит.

@model('decor', .17, .06, .22)
def abacus(p):
    """Счёты Тамары Ильиничны: калькулятору она доверяет, но проверяет."""
    for s in (-1, 1): p.box('wood', .012, .022, .22, s * .08, 0, 0, r=.002); p.box('wood', .17, .022, .012, 0, 0, s * .104, r=.002)
    R = random.Random(4)
    for i in range(8):
        z = -.084 + i * .024; p.rod('steel', (-.078, .014, z), (.078, .014, z), .001, seg=3); n = 10 if i != 5 else 4; k = R.randint(2, n - 2)
        for j in range(n): x = -.07 + j * .0098 if j < k else .07 - (n - 1 - j) * .0098; p.ball('woodDark' if j in (4, 5) and n > 4 else 'foodGold', .0088, x, .014, z, sx=.5, seg=8, n=4)

@model('decor', .3, .3, .28)
def folders(p):
    """Папки стоймя: годы отчётов."""
    for i, m in enumerate(('plasticBlue', 'plasticBlue', 'foodRed', 'foodGreen', 'plasticBlue')):
        x = -.1 + i * .046; rz = -9 if i == 4 else 0; x += .02 if i == 4 else 0
        with p.at(x, 0, 0, rz=rz): p.box(m, .042, .28, .24, 0, 0, 0, r=.003); p.box('paper', .028, .09, .002, 0, .14, .121, r=0); disc(p, 'dark', .009, 0, .05, .1215, 10); p.box('paper', .034, .004, .22, 0, .2785, .004, r=0)

@model('decor', .24, .12, .3)
def papers(p):
    R = random.Random(8)
    for i in range(9): p.box('paper' if i % 4 else 'foodCream', .2, .011, .28, R.uniform(-.008, .008), i * .011, R.uniform(-.008, .008), r=0, ry=R.uniform(-6, 6))
    p.ball('ceramic', .02, .04, .108, .05, sy=.7, seg=9, n=5)

@model('decor', .15, .06, .15)
def candy_dish(p):
    p.lathe('glassGreen', [(.035, 0), (.06, .02), (.072, .045), (.069, .045), (.056, .022), (0, .008)], seg=18, cap=.5); R = random.Random(6)
    for i in range(13):
        a, r = i * 2.4, .013 * (i % 4 + .4); m = ('foodRed', 'foodGold', 'plasticBlue', 'foodGreen')[i % 4]; x, z = r * math.cos(a), r * math.sin(a); y = .035 + (.012 if r < .02 else 0)
        with p.at(x, y, z, ry=i * 50, rz=R.uniform(-25, 25)):
            p.ball(m, .011, sx=1.3, seg=7, n=4)
            for s in (-1, 1): p.lathe(m, [(.002, 0), (.008, .012)], seg=6, cap=False, M=move(s * .012, 0, 0) @ rot(rz=-90 * s))

@model('decor', .1, .2, .06)
def photo_frame(p):
    """Рамка: снимок кладёт игра, поле .1×.13, центр y .083, z +.012 при наклоне 12°."""
    with p.at(0, .005, 0, rx=-12): p.box('foodGold', .13, .16, .012, 0, 0, 0, r=.003); p.box('white', .112, .14, .002, 0, .01, .0065, r=0)
    p.box('woodDark', .03, .11, .004, 0, 0, -.045, r=0, rx=18)

@model('decor', .11, .17, .11)
def penguin(p):
    """Вязаный пингвин на системном блоке: талисман серверной."""
    p.hull('black', [(0, 0, 0, .07, .06, 2), (.02, 0, 0, .095, .08, 2), (.07, 0, 0, .085, .075, 2), (.105, 0, 0, .066, .062, 2), (.13, 0, 0, .07, .066, 2), (.158, 0, 0, .045, .045, 2), (.168, 0, 0, .01, .01, 2)], 'y', 16)
    p.ball('white', .037, 0, .055, .014, sy=1.25, seg=12, n=7); p.ball('white', .026, 0, .13, .014, sx=1.05, sy=.8, seg=10, n=5)
    for s in (-1, 1): p.ball('black', .0045, s * .011, .136, .0375, seg=6, n=4); p.ball('foodOrange', .02, s * .024, .006, .032, sy=.4, sz=1.3, seg=9, n=4); p.tube('black', [(s * .04, .095, 0), (s * .06, .07, .006), (s * .062, .045, .01)], [.012, .013, .005], 7, .5)
    p.lathe('foodOrange', [(.01, 0), (.001, .022)], 0, .126, .034, 8, 'z', cap=False); p.tube('foodRed', [(.036 * math.cos(a), .104, .034 * math.sin(a)) for a in np.linspace(0, 2 * PI, 13)[:-1]], .009, 6, wrap=True); p.box('foodRed', .017, .05, .008, .02, .055, .042, r=.002, rx=-8)

@model('decor', .066, .125, .066)
def energy_can(p):
    p.lathe('plasticGreen', [(.024, 0), (.03, .008), (.03, .11), (.025, .12)], seg=16, cap=.5); p.lathe('steel', [(.0255, .119), (.0255, .123), (.022, .119), (0, .119)], seg=14, cap=False)
    p.prism('foodYellow', [(.004, .09), (-.014, .056), (-.002, .056), (-.008, .028), (.014, .066), (.002, .066), (.012, .09)], .001, 0, 0, .0302, 'z', 0); p.box('steel', .01, .002, .016, 0, .121, .004, r=0)

@model('decor', .09, .08, .1)
def duck(p):
    """Уточка для отладки."""
    p.hull('foodYellow', [(-.045, 0, .04, .012, .01, 2), (-.03, 0, .032, .044, .032, 2), (0, 0, .027, .062, .05, 2), (.025, 0, .027, .05, .045, 2), (.038, 0, .028, .016, .02, 2)], 'z', 12)
    p.ball('foodYellow', .024, 0, .062, .018, seg=12, n=8); p.box('foodOrange', .02, .006, .016, 0, .053, .042, r=.002)
    for s in (-1, 1): p.ball('black', .0035, s * .011, .068, .0375, seg=6, n=4); p.ball('foodYellow', .02, s * .026, .03, -.002, sx=.35, sy=.7, seg=8, n=4)

@model('decor', .3, .1, .2)
def cables(p):
    """Клубок проводов: распутывать начинали трое."""
    R = random.Random(12)
    for i, m in enumerate(('dark', 'plasticBlue', 'dark', 'foodYellow', 'white')):
        P = [(R.uniform(-.12, .12), R.uniform(.008, .06), R.uniform(-.075, .075)) for _ in range(9)]; p.tube(m, spline(P, 4), .0042, 5)
        p.box('dark', .014, .009, .026, *P[-1], r=.002)

@model('decor', .24, .07, .17)
def router(p):
    p.box('dark', .2, .03, .13, 0, .004, 0, r=.008)
    for x in (-.085, .085): p.rod('dark', (x, .02, -.06), (x * 1.25, .17, -.07), .005, .004, 6)
    for i in range(5): p.box('foodGreen' if i != 3 else 'foodRed', .007, .003, .002, -.03 + i * .015, .018, .0655, r=0)

@model('decor', .16, .2, .1)
def tablet_pen(p):
    """Графический планшет с недорисованной уткой-логотипом (вторник, версия 47)."""
    p.box('dark', .3, .008, .19, 0, 0, 0, r=.004); p.box('grey', .22, .001, .14, .02, .0078, 0, r=0)
    for i in range(4): p.box('plasticGrey', .02, .002, .02, -.125, .008, -.05 + i * .033, r=.002)
    p.rod('white', (.04, .012, .05), (.13, .012, -.03), .0045, .003, 7)

@model('decor', .2, .13, .1)
def color_fan(p):
    """Веер выкрасок."""
    C = ('foodRed', 'foodOrange', 'foodYellow', 'foodGreen', 'plasticGreen', 'plasticBlue', 'dressPlum', 'foodBeet', 'foodPink')
    for i, m in enumerate(C):
        with p.at(-.06, .002 + i * .0022, .03, ry=6 + i * 16): p.box(m, .15, .0016, .036, .066, 0, 0, r=0); p.box('white', .02, .0018, .034, .13, 0, 0, r=0)
    p.cyl('brass', .006, .024, -.06, 0, .03, seg=8, b=0)

@model('decor', .2, .2, .08)
def headphones(p):
    """Кошачьи наушники на подставке."""
    p.cyl('woodDark', .045, .01, 0, 0, 0, seg=16); p.rod('woodDark', (0, .01, 0), (0, .17, 0), .007, seg=8); p.box('woodDark', .05, .012, .03, 0, .165, 0, r=.004)
    P = [(.072 * math.cos(a), .115 + .075 * math.sin(a), 0) for a in np.linspace(0, PI, 13)]; p.tube('foodPink', P, .008, 7, 1.4)
    for s in (-1, 1): p.cyl('foodPink', .032, .022, s * .072 - .011, .1, 0, seg=14, axis='x', b=.005); p.cyl('dark', .028, .012, s * .055 - .006, .1, 0, seg=12, axis='x'); p.lathe('foodPink', [(.017, 0), (.001, .034)], M=move(s * .045, .175, 0) @ rot(rz=-s * 30), seg=4, cap=False, sz=.5)

@model('decor', .1, .2, .1)
def smoothie(p):
    """Зелёный смузи в банке: семена осели."""
    p.lathe('foodGreen', [(.03, .004), (.034, .02), (.034, .085), (0, .086)], seg=16, cap=.5); p.lathe('glass', [(.032, 0), (.037, .008), (.037, .095), (.031, .105), (.031, .118)], seg=16, cap=.5)
    p.rod('white', (0, .02, 0), (.028, .17, .01), .004, seg=6)
    for i in range(12): a = i * 2.4; p.ball('foodDark', .0025, .0345 * math.cos(a), .02 + (i * 7 % 11) * .005, .0345 * math.sin(a), seg=5, n=3)

@model('decor', .15, .24, .1)
def trophy(p):
    """Кубок «за участие в планёрке»."""
    p.box('woodDark', .08, .05, .08, 0, 0, 0, r=.004); p.box('foodGold', .06, .022, .002, 0, .014, .0405, r=0)
    p.lathe('brass', [(.026, .05), (.012, .066), (.009, .095), (.02, .108), (.046, .14), (.054, .2), (.05, .2), (.04, .145), (0, .12)], seg=18, cap=False)
    for s in (-1, 1): p.tube('brass', [(s * .05, .185, 0), (s * .082, .18, 0), (s * .078, .145, 0), (s * .04, .135, 0)], .0045, 6)

@model('decor', .2, .09, .1)
def dumbbell(p):
    """Гантель: лежит как пресс-папье, иначе не поднималась."""
    p.rod('steel', (-.06, .045, 0), (.06, .045, 0), .013, seg=10)
    for s in (-1, 1): p.cyl('plasticRed', .044, .035, s * .075 - .0175, .045, 0, seg=6, axis='x', b=.006)

@model('decor', .56, .17, .2)
def gyroboard(p):
    """Гироскутер 2016 года: куплен «для встреч»."""
    for s in (-1, 1):
        p.hull('plasticRed', [(s * .02, 0, .085, .11, .05, 3), (s * .1, 0, .085, .15, .07, 3), (s * .2, 0, .09, .17, .1, 3)] if s > 0 else [(s * .2, 0, .09, .17, .1, 3), (s * .1, 0, .085, .15, .07, 3), (s * .02, 0, .085, .11, .05, 3)], 'x', 14)
        p.box('dark', .13, .004, .12, s * .115, .12, 0, r=.001, rz=s * 6); p.cyl('rubber', .083, .055, s * .235 - .0275, .083, 0, seg=20, axis='x', b=.012); p.cyl('steel', .045, .06, s * .235 - .03, .083, 0, seg=12, axis='x', b=0)
        p.box('foodYellow', .05, .008, .004, s * .12, .09, .083, r=0)
    p.cyl('dark', .025, .05, -.025, .085, 0, seg=10, axis='x')

@model('decor', .3, .12, .22)
def biz_cards(p):
    """Визитки в коробочке и шарик-талисман."""
    p.box('dark', .1, .03, .06, 0, 0, 0, r=.003); p.box('paper', .088, .045, .03, 0, .008, .002, r=0, rx=-12)
    for i in range(4): p.box('paper', .085, .0012, .05, .1 + i * .008, i * .0013, .02 - i * .012, r=0, ry=i * 24)

@model('decor', .16, .5, .16)
def extinguisher(p):
    """Огнетушитель. Проверен. Кем-то."""
    p.lathe('plasticRed', [(.066, 0), (.07, .01), (.07, .33), (.05, .385), (.022, .4)], seg=20, cap=.5); p.cyl('dark', .02, .05, 0, .395, 0, seg=10); p.box('dark', .025, .012, .13, 0, .44, .03, r=.003, rx=-10); p.box('dark', .02, .01, .1, 0, .415, .035, r=.003)
    p.tube('rubber', spline([(.02, .42, 0), (.08, .4, .01), (.095, .28, .01), (.078, .14, .01)], 4), .009, 6); p.lathe('dark', [(.02, 0), (.01, .06)], .078, .09, .01, 8, cap=.5)
    p.prism('white', rrect(.09, .12, .006, 2), .002, 0, .22, .0705, 'z', 0); p.box('foodRed', .07, .018, .002, 0, .245, .0718, r=0)
