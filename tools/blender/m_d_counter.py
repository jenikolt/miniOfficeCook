# m_d_counter.py — кухонный ряд: столешница с мойкой и фасадами, кран, навесные шкафы.
M_SX, M_SZ = -.3, .01      # центр чаши в модели (мир x −.1, z −2.08)
M_LOW, M_UP = 'wallAccent', 'laminate'

def m_carcass(p, x0, x1, y0, y1, z0, z1, mat='laminate', t=.016, back=True, top=True):
    """Пустой корпус шкафа, открытый к +Z."""
    c, w = (x0 + x1) / 2, x1 - x0
    for x in (x0 + t / 2, x1 - t / 2): p.box(mat, t, y1 - y0, z1 - z0, x, y0, (z0 + z1) / 2, r=0)
    for y in (y0, y1 - t)[:1 + top]: p.box(mat, w - 2 * t, t, z1 - z0, c, y, (z0 + z1) / 2, r=0)
    if back: p.box(mat, w - 2 * t, y1 - y0 - 2 * t, .006, c, y0 + t, z0 + .006, r=0)

@model('kitchen', 4.0, .9, .62)
def counter(p):
    """Столешница y .86…9; чаша inox: дно y = .735; под ней пустой шкаф с сифоном."""
    sx, sz, z0, z1 = M_SX, M_SZ, -.31, .31; hw, hd = .26, .2
    m_edge(p, 'counterTop', -2, sx - hw, z0, z1, .86, .9, .014); m_edge(p, 'counterTop', sx + hw, 2, z0, z1, .86, .9, .014)
    m_edge(p, 'counterTop', sx - hw, sx + hw, sz + hd, z1, .86, .9, .014); p.box('counterTop', 2 * hw, .04, sz - hd - z0, sx, .86, (sz - hd + z0) / 2, r=0)
    p.box('aluFrame', 4.0, .022, .012, 0, .9, z0 + .006, r=.003)          # пристенная планка
    # чаша: бортик, стенки, слив
    m_bowl(p, 'inox', [(.9004, .574, .454, .056), (.9035, .568, .448, .054), (.9035, .53, .41, .04), (.901, .518, .398, .036), (.893, .51, .39, .036), (.765, .488, .368, .05), (.745, .46, .34, .055), (.737, .42, .3, .06), (.7352, .1, .08, .038)], 5, True, sx, sz)
    p.loft('steel', [[(a + sx, y, sz - b) for a, b in rrect(w, d, r, 5)] for y, w, d, r in ((.728, .4, .28, .05), (.74, .466, .346, .05), (.765, .494, .374, .05), (.859, .516, .396, .036))], True, False)
    p.lathe('chrome', [(.034, .7356), (.043, .7362), (.045, .7374), (.036, .7376), (.032, .736)], sx, 0, sz, 20, cap=False); disc(p, 'dark', .033, sx, .7362, sz, 16, rx=-90)
    for a in (0, 60, 120): p.box('steel', .062, .0012, .005, sx, .7364, sz, r=0, ry=a)
    p.lathe('steel', [(.0135, .0), (.011, .001), (0, .001)], M=move(sx, .858, sz - .1905) @ rot(rx=93), seg=10, cap=False); disc(p, 'black', .008, sx, .858, sz - .188, 10, rx=3)
    # цоколь и корпуса
    p.box('dark', 3.96, .1, .5, 0, 0, -.045, r=0); p.box('aluFrame', 3.96, .008, .003, 0, .084, .2065, r=0)
    for s in (-1, 1): p.box(M_LOW, .018, .76, .57, s * 1.991, .1, -.022, r=.003)
    p.box('dark', 1.28, .75, .556, -1.341, .105, -.028, r=0); p.box('dark', 1.876, .75, .556, 1.043, .105, -.028, r=0)
    m_carcass(p, sx - .4, sx + .4, .102, .859, -.306, .25, top=False)
    # фасады: 3 мм между ними; лицо z = .272
    F, y0, h = .272, .105, .748
    def door(x, w, hinge):
        m_front(p, M_LOW, w - .004, h, x, y0, F); m_bar(p, 'chrome', x - hinge * (w / 2 - .045), y0 + h - .13, F, .16)
    def drawers(x, w, H):
        y = y0
        for q in H: m_front(p, M_LOW, w - .004, q - .004, x, y, F); m_bar(p, 'chrome', x, y + q - .05, F, min(.26, w * .5), False); y += q
    drawers(-1.735, .494, (.304, .222, .222)); door(-1.293, .39, -1); door(-.9, .396, 1)
    drawers(.35, .5, (.304, .148, .148, .148)); door(.8, .4, -1); door(1.2, .4, 1)
    # посудомойка, которую никто не разгружает
    m_front(p, 'inox', .576, .62, 1.69, y0, F, r=.005); m_front(p, 'plasticBlack', .576, .122, 1.69, y0 + .626, F, r=.004); m_bar(p, 'chrome', 1.69, y0 + .58, F, .4, False, .034, .008)
    for i in range(4): p.cyl('steel', .008, .003, 1.62 + i * .035, y0 + .687, F - .001, seg=10, b=.001, axis='z')
    p.box('glowRed', .012, .006, .001, 1.79, y0 + .684, F, r=0); p.box('dark', .09, .026, .001, 1.5, y0 + .675, F, r=0)
    # дверцы под мойкой
    for n, s in (('doorL', -1), ('doorR', 1)):
        d = p.node(n, sx + s * .398, .48, F - .018); m_front(d, M_LOW, .396, h, sx + s * .199, y0, F); m_bar(d, 'chrome', sx + s * .045, y0 + h - .13, F, .16)
        for y in (.2, .74): d.box('steel', .045, .04, .008, sx + s * .365, y, F - .0215, r=.002)
        if s < 0: d.box('dark', .016, h - .02, .002, sx, y0 + .01, F - .0205, r=0)   # притвор: в щель не видно нутра
    # сифон: выпуск, бутылка, колено в стену; гибкая подводка с кранами
    p.cyl('plasticWhite', .04, .02, sx, .709, sz, seg=16, b=.004); p.cyl('plasticWhite', .024, .13, sx, .585, sz, seg=12, b=0); p.cyl('plasticGrey', .031, .022, sx, .57, sz, seg=8, b=.003)
    p.lathe('plasticWhite', [(.02, .405), (.034, .41), (.04, .425), (.04, .55), (.032, .572)], sx, 0, sz, 16); p.cyl('plasticGrey', .043, .024, sx, .412, sz, seg=8, b=.003)
    p.pipe('plasticWhite', [(sx, .535, sz), (sx + .13, .535, sz), (sx + .13, .5, -.12), (sx + .13, .5, -.299)], .018, .045, 10, 4); p.cyl('plasticGrey', .026, .02, sx + .045, .535, sz, seg=8, axis='x', b=.003); p.cyl('chrome', .034, .006, sx + .13, .5, -.299, seg=16, axis='z')
    for s, m in ((-1, 'plasticRed'), (1, 'plasticBlue')):
        x = sx - .16 + s * .035; p.cyl('chrome', .011, .05, x, .42, -.299, seg=8, axis='z', b=.002); p.box(m, .034, .012, .012, x, .433, -.26, r=.003)
        p.hose('chrome', [(x, .425, -.262), (x, .5, -.225), (sx - .06 + s * .02, .62, -.235), (sx + s * .012, .8, -.245), (sx + s * .01, .86, -.245)], .0065, 6, 4)
    # ведёрко «чтобы не капало» и забытая тряпка
    p.lathe('plasticBlue', [(.062, .119), (.082, .235), (.086, .236), (.086, .242), (.079, .242), (.06, .124), (0, .124)], sx + .02, 0, sz + .02, 16, cap=.5); p.lathe('glass', [(.0715, .19), (0, .19)], sx + .02, 0, sz + .02, 14, cap=False)
    p.box('plasticYellow', .14, .012, .1, sx - .26, .119, .1, r=.004, ry=20); p.box('plasticYellow', .1, .01, .08, sx - .25, .131, .1, r=.004, ry=-8)
    for i, (m, k) in enumerate((('plasticGreen', .2), ('plasticWhite', .24), ('plasticRed', .18))):
        p.box(m, .06, k, .045, sx + .24 + (i % 2) * .075, .119, -.06 + i * .07, r=.012); p.cyl('plasticWhite' if i != 1 else 'plasticBlue', .014, .035, sx + .24 + (i % 2) * .075, .118 + k, -.06 + i * .07, seg=8)

@model('kitchen')
def faucet(p):
    """Лебедь-смеситель: основание в (0,0,0), носик на z = +.235, срез y = .17."""
    p.cyl('chrome', .028, .008, 0, 0, 0, seg=20, b=.003); p.lathe('chrome', [(.022, .006), (.0225, .075), (.019, .085), (.0145, .09)], seg=18)
    Q = [(0, .085, 0), (0, .2, 0)] + [(0, .2 + .095 * math.sin(a) * 1.0, .1175 - .1175 * math.cos(a)) for a in np.linspace(.2, PI - .05, 11)] + [(0, .185, .235)]
    p.tube('chrome', Q, .0125, 12); p.lathe('chrome', [(.0145, .17), (.0155, .173), (.0155, .196), (.0125, .2)], 0, 0, .235, 14, cap=False); p.lathe('steel', [(0, .1745), (.0145, .17)], 0, 0, .235, 12, cap=False)
    p.node('nozzle', 0, .17, .235)
    p.cyl('chrome', .016, .02, .018, .05, 0, seg=14, axis='x', b=.002)
    l = p.node('lever', .04, .05, 0); l.cyl('chrome', .0175, .02, .038, .05, 0, seg=14, axis='x', b=.004); l.tube('chrome', [(.05, .056, 0), (.058, .09, .004), (.074, .135, .01)], [.008, .0065, .0075], 8)
    l.box('plasticRed', .001, .004, .006, .0582, .052, .003, r=0); l.box('plasticBlue', .001, .004, .006, .0582, .052, -.003, r=0)

@model('kitchen', 2.8, .65, .35)
def cabinets(p):
    """Четыре фасада .7: cab0, cab2 — петли слева, cab1, cab3 — справа. Лицо z = .16. Внутри полки с посудой."""
    p.box(M_UP, 2.8, .018, .3, 0, 0, -.01, r=.002); p.box(M_UP, 2.8, .018, .3, 0, .632, -.01, r=.002)
    for i in range(5): p.box(M_UP, .018, .614, .298, (-1.391, -.7, 0, .7, 1.391)[i], .018, -.01, r=0)
    p.box(M_UP, 2.77, .614, .006, 0, .018, -.156, r=0)
    for i in range(4): p.box(M_UP, .68, .014, .27, -1.05 + i * .7, .31, -.02, r=0)
    R = random.Random(8)
    def plates(x, y, n, m='ceramic', r=.095):
        for i in range(n): p.lathe(m, [(r * .55, 0), (r, .014), (r, .017), (r * .6, .005), (0, .005)], x, y + i * .007, -.01, 16, cap=.5)
    def cups(x, y, m):
        for i in range(2): p.lathe(m, [(.026, 0), (.036, .006), (.038, .07), (.035, .07), (.031, .01), (0, .01)], x, y + i * .0, -.05 + i * .09, 12, cap=.5)
    plates(-1.2, .0185, 6); plates(-.98, .0185, 4, 'wallAccent', .08); cups(-.82, .0185, 'ceramic'); cups(-1.28, .3245, 'plasticRed'); cups(-1.16, .3245, 'ceramic'); cups(-1.04, .3245, 'plasticYellow')
    for i, (m, w, h) in enumerate((('foodRed', .11, .2), ('cardboard', .14, .17), ('plasticGreen', .1, .22), ('paper', .12, .13))): p.box(m, w - .008, h, .07, -.62 + i * .14, .0185, -.03, r=.003, ry=R.uniform(-9, 9))
    for i in range(3): p.cyl(('foodGold', 'foodBrown', 'ivory')[i], .04, .11, -.55 + i * .11, .3245, -.02, seg=14); p.cyl('plasticRed', .042, .018, -.55 + i * .11, .4345, -.02, seg=14)
    for i in range(4): p.lathe('glass', [(.028, 0), (.034, .11), (.031, .11), (.026, .006), (0, .006)], .14 + i * .085, .0185, -.02 + (i % 2) * .05, 12, cap=.5)
    p.lathe('steel', [(.09, 0), (.1, .01), (.1, .12), (.104, .122), (.097, .122), (.095, .012), (0, .01)], .3, .3245, -.02, 20, cap=.5); p.rod('plasticBlack', (.39, .43, .02), (.53, .435, .1), .011, seg=6, bev=.002)
    p.box('cardboard', .3, .2, .2, .98, .0185, -.03, r=.004, ry=3); p.box('cardboard', .24, .15, .19, 1.14, .3245, -.03, r=.004, ry=-5); plates(.86, .3245, 3, 'paper', .09)
    for i in range(4):
        s = -1 if i % 2 == 0 else 1; x = -1.05 + i * .7
        d = p.node(f'cab{i}', x + s * .348, .325, .143); m_front(d, M_UP, .696, .646, x, .002, .16, .017); m_bar(d, 'chrome', x - s * .3, .1, .16, .12)
        for y in (.08, .55): d.box('steel', .045, .036, .008, x + s * .305, y, .1385, r=.002)
