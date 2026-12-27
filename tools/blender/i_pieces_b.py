# i_pieces_b.py — шедевры абсурда, часть 2: трон, принтер, борода, лампа, офис из еды, пирамида кружек.

@model('items')
def pc_throne(p):
    """Трон на столе (y = 0 — столешница). Стулья ставит игра; тут корона из вилок, подушка, дорожка и подножие."""
    c = p.node('crown', 0, 0, 0)
    c.lathe('tinselGold', [(.1, .0), (.106, .004), (.106, .036), (.1, .04), (.096, .036), (.096, .004)], seg=24, cap=False)
    for i in range(10):
        a = i * 36; x, z = .101 * math.cos(a * D2R), -.101 * math.sin(a * D2R)
        with c.at(x, .02, z, ry=a): i_fork(c, 'steel', .1, 0, .105, 0, rz=-97, k=1.25)
        with c.at(x * 1.06, .02, z * 1.06): c.ball(('foodRed', 'foodGreen')[i % 2], .0125, seg=8, n=5)
    c.lathe('foodRed', [(.09, .012), (.075, .05), (0, .07)], seg=14, cap=False)
    s = p.node('pillow', 0, 0, 0); cushion(s, 'santa', .34, .075, .33, 0, 0, 0)
    for x in (-1, 1):
        for z in (-1, 1): s.ball('tinselGold', .016, x * .165, .036, z * .155, seg=7, n=5)
    s.tube('tinselGold', [(a, .037, b) for a, b in rrect(.33, .32, .06, 4)], .005, 4, wrap=True)
    r = p.node('rug', 0, 0, .3)    # дорожка из праздничной скатерти: со стола на пол
    P = [(0, .2), (.002, .4), (-.008, .432), (-.06, .445), (-.4, .47), (-.7, .5), (-.744, .54), (-.747, .75), (-.747, 1.15)]; P = [(y + .004, z) for y, z in P]
    for m, w, e in (('santa', .36, 0), ('tinselGold', .02, .0015)):
        for x in ((0,) if e == 0 else (-.165, .165)): R = [[(x - w / 2, y + e, z + e), (x + w / 2, y + e, z + e)] for y, z in P]; surf(r, m, R, (0, -.9, .1), True); surf(r, m, R, (0, -.9, .1), False) if e == 0 else 0
    for i in range(14): r.ball('foodOrange' if i % 3 else 'tinselGold', .02, (-.24 if i % 2 else .24) + .02 * math.sin(i * 5), -.75 + .018, .52 + (i // 2) * .1, sy=.85, seg=8, n=5) if i > 1 else None
    for sx in (-1, 1): r.lathe('foil', [(.03, 0), (.034, .012), (.008, .03), (.008, .2), (.022, .22), (.024, .23), (0, .23)], sx * .33, .0, .3, 10); r.cyl('ivory', .011, .11, sx * .33, .228, .3, seg=8); r.ball('glowAmber', .012, sx * .33, .352, .3, sy=1.8, seg=7, n=5)

@model('items')
def pc_printer(p):
    """МФУ .55×.95×.55 лицом +Z: шуба на стекле, крышка сверху, лоток плюётся свекольными копиями."""
    w = .45
    s = p.node('salad', 0, .92, 0)
    y = .915
    for i, (m, t, k) in enumerate((('foodMeat', .03, 1.0), ('foodCream', .032, 1.02), ('foodOrange', .03, 1.03), ('foodYellow', .026, 1.02), ('foodBeet', .05, 1.04))):
        s.hull(m, [(y, 0, -.02, .46 * k, .4 * k, 4), (y + t * .5, 0, -.02, .475 * k, .415 * k, 4), (y + t, 0, -.02, .46 * k, .4 * k, 4)], 'y', 22); y += t - .001
    for i in range(6):
        for q in (1, -1): s.tube('foodWhite', [(-.19 + i * .075 + q * u * .03, y + .001, -.02 + .17 * u) for u in (-1, 0, 1)], .006, 4)
    R = random.Random(5)
    for i in range(11): x = -.21 + i * .042; L = .05 + .16 * R.random(); s.tube('foodBeet', [(x, 1.03, .185), (x + .004, .98, .212), (x, .93, .25), (x + .003, .93 - L * .4, .3 if abs(x) < .23 else .27), (x, .93 - L, .3 if abs(x) < .23 else .27)], [.022, .02, .014, .012, .016], 6)
    # крышка сканера плавает сверху
    with s.at(0, y + .008, -.03, rx=-7, rz=5): s.box('plasticWhite', .54, .03, .44, r=.008); s.box('plasticWhite', .3, .03, .26, -.09, .028, -.05, r=.01); s.box('dark', .24, .006, .004, -.09, .042, .081, r=0)
    f = p.node('fish', 0, .985, .02)
    with f.at(-.02, .985, .05, ry=6):   # селёдка поперёк, голова и хвост наружу
        S = [(-.4, 0, .0, .02, .024, 2), (-.375, 0, 0, .05, .07, 2), (-.3, 0, 0, .075, .112, 2), (-.1, 0, 0, .085, .12, 2), (.15, 0, 0, .07, .1, 2), (.33, 0, 0, .035, .045, 2), (.37, 0, 0, .025, .034, 2)]
        f.hull('steel', S, 'x', 12); f.hull('ballBlue', [(q[0], 0, q[4] * .3, q[3] * .74, q[4] * .46, 2) for q in S[1:-1]], 'x', 10)
        for q in (1, -1): f.prism('steel', [(.35, .004), (.47, .004 + q * .1), (.42, .004)], .009, 0, 0, 0, 'z', 0)
        for q in (1, -1): f.lathe('white', [(.019, 0), (.016, .006), (0, .008)], M=move(-.335, .018, q * .034) @ rot(rx=90 * q), seg=10, cap=False); f.lathe('black', [(.009, .0072), (0, .01)], M=move(-.335, .018, q * .034) @ rot(rx=90 * q), seg=8, cap=False)
        f.tube('foodRed', [(-.4, -.008, .006), (-.385, -.014, .02), (-.35, -.02, .032)], .0035, 4)
    t = p.node('scan', 0, .955, 0)   # след шубы на стекле
    i_dome(t, 'foodBeet', .17, .13, .006, .0, .955, -.02, 3, .3, 2, 18); i_dome(t, 'foodCream', .06, .04, .009, .08, .957, .03, 5, .4, 2, 12)
    for x, z, k in ((-.2, .1, .02), (.19, -.12, .025), (-.17, -.16, .018), (.2, .15, .016)): i_dome(t, 'foodBeet', k, k, .005, x, .955, z, 2, .3, 2, 9)
    d = p.node('sheets', 0, .4, .4); G = random.Random(9)
    def copy(x, y, z, rx, ry, rz=0, k=1):
        """Копия: свекольный отпечаток селёдки на листе."""
        with d.at(x, y, z, rx, ry, rz, k):
            d.box('paper', .21, .0012, .297, r=0); d.hull('foodBeet', [(-.075, 0, .0015, .012, .001, 2), (-.05, 0, .0015, .045, .001, 2), (0, 0, .0015, .055, .001, 2), (.045, 0, .0015, .02, .001, 2), (.06, 0, .0015, .012, .001, 2), (.085, 0, .0015, .05, .001, 2)], 'x', 8); d.lathe('paper', [(.005, .0022), (0, .0024)], -.052, 0, .006, 7, cap=False)
            for i in range(3): d.lathe('foodBeet', [(.012 - .003 * i, .0014), (0, .0016)], .07 - .06 * i, 0, .09 - .02 * i, 8, cap=False)
    for i in range(4): copy(.02 + G.uniform(-.01, .01), .7 + i * .009, .13 + .03 * i, 14 - 4 * i, G.uniform(-6, 6))
    copy(.02, .735, .26, 24, 4)
    for x, z, a in ((-.12, .5, 20), (.16, .62, -34), (-.02, .74, 66), (.3, .44, 80), (-.3, .7, -12), (.08, .96, 10), (.4, .78, 40)): copy(x, .003 + .0015 * abs(x) * 10, z, 0, a)
    m = p.node('smear', 0, .003, .5)
    for x, z, a, b, q in ((-.2, .42, .1, .06, 2), (.24, .56, .08, .06, 5), (.02, .62, .06, .05, 8)): m.lathe('foodBeet', [(1, .0), (0, .002)], x, 0, z, 14, cap=False, sx=a, sz=b)
    for i in range(14): a = i * 1.7; m.lathe('foodBeet', [(1, 0), (0, .0015)], .02 + .32 * math.cos(a), 0, .56 + .2 * math.sin(a * 1.3), 7, cap=False, sx=.012 + .01 * (i % 3), sz=.011 + .007 * (i % 2))

def i_locks(p, P0, P1, n, spread, L, r, seed, mat='fur', drop=0.0):
    """Волнистые пряди от линии P0–P1 вниз и вперёд."""
    R = random.Random(seed)
    for i in range(n):
        t = (i + .5) / n; a = np.array(P0) + (np.array(P1) - P0) * t + (R.uniform(-.008, .008), R.uniform(-.006, .006), R.uniform(-.01, .01)); s = (t - .5) * spread; l = L * (1 - .5 * abs(t - .5) ** 1.5 * 2) * R.uniform(.85, 1.1)
        P = [a]
        for j in range(1, 7): k = j / 6; P.append(a + (s * k + .012 * math.sin(k * 9 + i * 1.3), -l * k, .02 * math.sin(k * 7 + i) + drop * k))
        p.tube(mat, P, [r * .8, r * 1.2, r * 1.15, r, r * .6, r * .1], 6)

@model('items')
def pc_beard(p):
    """Борода Деда Мороза вмёрзла в морозилку (дно y = 0; дверца на z .30–.34, пол y = −.16)."""
    b = p.node('beard', 0, .16, .1)
    b.hull('fur', [(.05, 0, .1, .36, .12, 3), (.11, 0, .1, .4, .16, 3), (.18, 0, .08, .34, .15, 2.6), (.23, 0, .06, .2, .1, 2.4)], 'y', 16)
    for s in (1, -1): b.tube('white', [(0, .205, .175), (s * .06, .222, .19), (s * .125, .205, .175), (s * .16, .235, .15)], [.024, .032, .024, .006], 8)
    b.ball('foodPink', .026, 0, .235, .17, seg=9, n=6)
    b.tube('santa', spline([(-.12, .27, .05), (-.03, .305, .07), (.06, .3, .07), (.15, .262, .1), (.205, .19, .16)], 3), [.05, .062, .055, .04, .02], 9); b.ball('fur', .034, .215, .165, .178, seg=9, n=6); b.tube('fur', [(-.15, .245, .09), (-.05, .262, .13), (.05, .262, .13), (.12, .245, .11)], .026, 7)
    # через порог, под дверцей и по полу: сплошная подложка и крупные локоны поверх
    path = [(.13, .15), (.07, .24), (.02, .3), (-.05, .35), (-.115, .376), (-.143, .46), (-.146, .62), (-.15, .8), (-.156, .98)]; wide = [.17, .175, .18, .19, .205, .23, .22, .15, .02]
    R = [[(w * u, y + .012 * (1 - u * u) + .006 * math.cos(u * 14 + i), z - .03 * abs(u) ** 2 * (i > 5)) for u in np.linspace(-1, 1, 19)] for i, ((y, z), w) in enumerate(zip(path, wide))]
    surf(b, 'fur', R, (0, -.6, 0))
    R = random.Random(3)
    for i in range(26):
        t = (i + .5) / 26 * 2 - 1; q = R.uniform(0, 6); a0 = R.randrange(0, 4); a1 = min(8, a0 + R.choice((4, 5))) if abs(t) < .6 else min(7, a0 + 4); P = []
        for j in range(a0, a1 + 1): y, z = path[j]; P.append((wide[j] * t * .96 + .018 * math.sin(j * 1.5 + q), y + .022 * (1 - t * t * .6), z + .01 - .03 * t * t * (j > 5)))
        b.tube('fur' if i % 4 else 'white', spline(P, 2), [.012, .024, .028, .026, .018, .003], 6, flat=.8)
    c = p.node('ice', 0, .1, .02); G = random.Random(6)
    c.rock('glassFrost', .5, .3, .34, 0, .0, .03, seed=5, sub=2, rough=.3, facet=.8, sink=.04)
    for i in range(9): x = -.23 + i * .058; c.rock('snow' if i % 2 else 'glassFrost', G.uniform(.05, .09), G.uniform(.04, .1), G.uniform(.05, .08), x, 0, .18 + G.uniform(-.02, .02), seed=i + 2, sub=1, rough=.3, facet=.7)
    for i in range(7): x = -.24 + i * .08; c.rod('glassFrost', (x, .345, .2), (x + .004, .345 - G.uniform(.05, .11), .2), .012, .0015, 6)
    i_fork(c, 'steel', .16, .16, .2, .2, rz=60, ry=30, k=1.1)   # пробовали ковырять
    d = p.node('puddle', 0, -.155, .5)
    for x, z, a, b2 in ((.0, .62, .34, .2), (.3, .82, .14, .09), (-.27, .9, .1, .07)): d.lathe('glass', [(1, -.158), (.92, -.1545), (0, -.154)], x, 0, z, 18, cap=False, sx=a, sz=b2)
    for x, z in ((.33, .6), (-.16, 1.0), (.2, 1.02), (-.36, .66)): d.rock('glassFrost', .04, .024, .035, x, -.157, z, seed=int(x * 99) % 17 + 2, sub=1, rough=.2, facet=.8)

@model('items')
def pc_lamp(p):
    """Лампа (абажур r .205, y 0–.2; провод до +.6): обмотана сосисками. Стол на y = −1.4."""
    g = p.node('garland', 0, 0, 0); n = 7
    for i in range(n):   # фестоны под абажуром
        a0, a1 = i * 360 / n + 10, (i + 1) * 360 / n + 10
        A = np.array((.222 * math.cos(a0 * D2R), .015, .222 * math.sin(a0 * D2R))); B = np.array((.222 * math.cos(a1 * D2R), .015, .222 * math.sin(a1 * D2R)))
        q = lambda t: A + (B - A) * t - np.array((0, .5 * t * (1 - t), 0)) + np.array((A + B)[[0, 1, 2]] * (1, 0, 1)) * .18 * math.sin(PI * t)
        for k in range(2): i_sausage(g, 'foodPink' if (i + k) % 2 else 'foodMeat', q(k / 2 + .03), q((k + 1) / 2 - .03), .021, .006)
        g.ball('foodCream', .012, *A, seg=6, n=4)
    for a, L in ((40, .2), (130, .26), (250, .17)):  # свисают хвосты
        x, z = .21 * math.cos(a * D2R), .21 * math.sin(a * D2R); i_sausage(g, 'foodMeat', (x, 0, z), (x * 1.03, -L * .52, z * 1.03), .021); i_sausage(g, 'foodPink', (x * 1.03, -L * .56, z * 1.03), (x * 1.0, -L * 1.1, z), .021)
    s = p.node('spiral', 0, .1, 0); N = 26; P = []
    for i in range(N + 1):
        t = i / N; y = .045 + .5 * t ** 1.25; r = np.interp(y, [0, .035, .085, .13, .155, .2, .23, .6], [.215, .208, .178, .124, .07, .055, .026, .026]) + .021; a = 2 * PI * (4.6 * t ** .72); P.append((r * math.cos(a), y, r * math.sin(a)))
    for i in range(N): i_sausage(s, ('foodPink', 'foodMeat')[i % 2], P[i], P[i + 1], .0205, 0, 6)
    d = p.node('drips', 0, -1.4, 0); R = random.Random(4)
    for x, z, a, m in ((.12, .05, .06, 'foodYellow'), (-.14, .1, .05, 'foodRed'), (.02, -.14, .045, 'foodYellow'), (-.05, .2, .03, 'foodRed'), (.24, .16, .028, 'foodYellow')): i_dome(d, m, a * 1.2, a * .8, .008, x, -1.4, z, a * 200, .45, 2, 14)
    i_sausage(d, 'foodPink', (-.1, -1.382, .0), (.04, -1.382, .08), .0205); i_fork(d, 'steel', .14, -.02, -1.375, .1, ry=150, rz=12, k=1.15)
    e = p.node('grease', 0, .02, 0)   # жир и кетчуп на абажуре
    for i, (q, y, m, k) in enumerate(((70, .06, 'foodYellow', 1.2), (110, .1, 'foodRed', .9), (50, .115, 'foodYellow', .7), (150, .05, 'foodRed', .8), (95, .035, 'foodYellow', .8), (20, .07, 'foodYellow', 1), (250, .07, 'foodRed', 1))):
        r = float(np.interp(y, [0, .035, .085, .13], [.207, .206, .177, .124])); x, z = r * math.cos(q * D2R), r * math.sin(q * D2R)
        with e.at(x, y, z, ry=90 - q, rx=48): e.ball(m, .022 * k, 0, 0, 0, sy=.8, sz=.22, seg=10, n=6); e.ball(m, .009 * k, .004, -.03 * k, .002, sy=1.7, sz=.4, seg=6, n=5)

def i_mandman(p, x, z, ry=0, y=0, mood=0, hat=None, sit=False, wave=False, k=1.0, tie=False):
    """Человечек-мандарин: ножки-гвоздика, лицо."""
    with p.at(x, y, z, ry=ry, k=k):
        i_mandarin(p, .034, 0, .012 if sit else .026, 0, leaf=hat is None)
        b = .012 if sit else .026
        for s in (-1, 1):
            p.tube('foodDark', [(s * .013, b + .006, .012), (s * .015, b - .004, .034 if sit else .014), (s * .015, 0, .036 if sit else .016)], .0036, 5); p.ball('foodDark', .006, s * .015, .003, .04 if sit else .022, sz=1.4, sy=.6, seg=6, n=4)
            p.tube('foodDark', [(s * .032, b + .028, .004), (s * .046, b + (.05 if wave and s > 0 else .02), .016), (s * .05, b + (.072 if wave and s > 0 else .014), .024)], .0034, 5)
            i_eye(p, s * .0105, b + .034, .0305, .0068, (0, .3 * mood))
        p.tube('foodDark', [(-.008, b + .019 + .002 * (1 - mood), .0335), (0, b + .019 - .003 * mood, .0345), (.008, b + .019 + .002 * (1 - mood), .0335)], .0015, 4)
        if tie: p.prism('foodRed', [(-.003, .012), (.003, .012), (.005, -.004), (0, -.01), (-.005, -.004)], .002, 0, b + .004, .031, 'z', 0)
        if hat == 'lid': p.lathe('ballRed', [(.02, b + .05), (.02, b + .056), (.012, b + .058), (.011, b + .075), (0, b + .076)], seg=10)
        if hat == 'leaf': [i_leaf(p, 'leaf', (0, b + .05, 0), (math.cos(q), .8, math.sin(q)), .024, .012) for q in (0, 1.6, 3.1, 4.7)]
        if hat == 'cream': p.lathe('foodWhite', [(.02, b + .046), (.022, b + .052), (.012, b + .062), (.008, b + .06), (0, b + .072)], seg=9, cap=False)

@model('items')
def pc_office(p):
    """Офис из еды на столе: пол .98×.6 из крекеров, стены из сыра, сотрудники — мандарины."""
    f = p.node('floor', 0, 0, 0); W, D = .98, .6
    for i in range(9):
        for j in range(6):
            x, z = -W / 2 + (i + .5) * W / 9, -D / 2 + (j + .5) * D / 6; f.box('foodGold' if (i + j) % 2 else 'foodCream', W / 9 - .003, .009, D / 6 - .003, x, 0, z, r=.002)
    R = random.Random(3)
    for i in range(16): f.ball('foodGold', R.uniform(.004, .009), R.uniform(-.58, .58), .004, R.choice((-1, 1)) * R.uniform(.31, .36), seg=5, n=3)
    d = p.node('desks', 0, 0, 0); y = .009
    # сырные стены с окнами
    for x0, x1 in ((-.485, -.17), (-.03, .485)): d.box('foodYellow', x1 - x0, .19, .016, (x0 + x1) / 2, y, -.29, r=.002)
    d.box('foodYellow', .14, .05, .016, -.1, y + .14, -.29, r=.002); d.box('foodYellow', .14, .05, .016, -.1, y, -.29, r=.002); d.box('foodYellow', .016, .19, .56, -.482, y, -.01, r=.002)
    for a, b, r in ((-.4, .14, .015), (-.25, .05, .012), (.1, .15, .017), (.3, .06, .014), (.42, .15, .01), (.2, .1, .01)): d.lathe('foodGold', [(r, 0), (0, .0008)], M=move(a, b, -.2818) @ rot(rx=90), seg=9, cap=False)
    # два красных холодильника из сырного воска
    for i, x in enumerate((.12, .2)): d.box('foodRed', .068, .17, .06, x, y, -.245, r=.01, seg=2); d.box('chrome', .005, .04, .006, x + (.02 if i == 0 else -.02), y + .085, -.213, r=.001); d.box('ballRed', .06, .0015, .002, x, y + .055, -.2145, r=0)
    # кулер: стопка сахара с кубиком желе
    d.box('white', .04, .07, .04, .35, y, -.25, r=.003); d.lathe('jelly', [(.01, 0), (.02, .01), (.02, .05), (0, .055)], .35, y + .07, -.25, 9)
    def desk(x, z, ry=0, m='foodBrown', big=1.0):
        with d.at(x, y, z, ry=ry):
            for a in (-1, 1): d.box('foodDark' if big > 1 else 'foodGold', .012, .042, .06, a * .05 * big, 0, 0, r=.001)
            d.box(m, .135 * big, .014, .08, 0, .042, 0, r=.003); d.box('white', .05, .036, .008, 0, .062, -.014, r=.002); d.box('black', .042, .028, .001, 0, .066, -.0095, r=0); d.box('white', .014, .008, .014, 0, .055, -.016, r=0)   # монитор из рафинада
            d.box('choc', .044, .004, .016, 0, .056, .018, r=.001); d.lathe('foodCream', [(.007, .056), (.008, .07), (0, .07)], .05 * big, 0, .015, 7)
    desk(-.33, -.1); desk(-.33, .13); desk(-.12, -.1); desk(-.12, .13); desk(.33, .02, -90, 'choc', 1.35)
    # берёзы из сельдерея, диван-банан, доска-колбаса с графиком
    for x, z in ((-.43, .24), (.44, .24), (.44, -.24)): d.tube('foodGreen', [(x, y, z), (x + .003, .06, z), (x, .1, z)], [.011, .008, .005], 6); [i_leaf(d, 'leaf', (x, .09 + .008 * k, z), (math.cos(k * 1.3), .9, math.sin(k * 1.3)), .055, .024, .5) for k in range(7)]
    d.tube('foodYellow', spline([(.06, .028, .2), (.1, .02, .225), (.16, .018, .235), (.22, .02, .225), (.26, .03, .2)], 2), [.008, .021, .023, .023, .021, .008], 8)
    d.lathe('foodPink', [(.045, 0), (.045, .007)], M=move(.0, .1, -.272) @ rot(rx=90), seg=16); d.tube('foodRed', [(-.028, .085, -.263), (-.01, .095, -.263), (.005, .088, -.263), (.028, .125, -.263)], .003, 4)
    q = p.node('people', 0, 0, 0)
    i_mandman(q, -.33, -.16, 0, y + .012, 1, sit=True); i_mandman(q, -.33, .195, 180, y + .012, 0, sit=True, hat='leaf'); i_mandman(q, -.12, -.16, 0, y + .012, 0, sit=True); i_mandman(q, -.12, .195, 180, y + .012, 1, sit=True, hat='cream')
    i_mandman(q, .405, .02, -90, y, 1, 'lid', k=1.3, tie=True)    # директор
    i_mandman(q, .12, -.17, 8, y, 1, wave=True); i_mandman(q, .2, -.165, -150, y, 0)     # очередь к холодильнику
    i_mandman(q, .14, .22, 0, y + .024, 1, sit=True); i_mandman(q, .19, .22, -10, y + .024, 1, sit=True, wave=True)
    i_mandman(q, -.1, .27, 20, y, -1, k=.8)      # стажёр

@model('items')
def pc_mug(p):
    """Кружка для пирамиды: лёгкая, цвет задаёт игра."""
    r, h = .042, .09
    p.lathe('ceramic', [(r * .84, 0), (r * .92, .004), (r, h * .3), (r, h)], seg=12, cap=.5); p.lathe('foodBrown', [(r, h), (r - .005, h - .001), (r - .006, h * .35), (0, h * .32)], seg=12, cap=False)
    p.pipe('ceramic', [(r - .003, h * .8, 0), (r + .028, h * .82, 0), (r + .024, h * .28, 0), (r - .004, h * .24, 0)], .0055, .018, 5, 2)

@model('items')
def pc_book(p):
    """Трудовая книжка на вершине, рядом колпачок и свечка — памятник карьере."""
    with p.at(0, .0, 0, rx=0):
        p.box('knitGreen', .11, .003, .15, 0, 0, 0, r=.001); p.box('paper', .1, .011, .14, .003, .003, 0, r=0); p.box('knitGreen', .11, .003, .15, 0, .014, 0, r=.001); p.box('knitGreen', .004, .016, .15, -.054, .0, 0, r=.001)
    # стоит вторая, раскрытая домиком — видна издалека
    with p.at(0, .017, 0):
        for s in (1, -1):
            with p.at(0, .148, 0, rx=-16 * s): p.box('knitGreen', .125, .148, .004, 0, -.148, 0, r=.001); p.box('paper', .117, .14, .003, 0, -.146, -.0035 * s, r=0)
        with p.at(0, .148, 0, rx=-16):
            i_text(p, 'tinselGold', 'ТРУДОВАЯ', .019, 0, -.05, .0028); i_text(p, 'tinselGold', 'КНИЖКА', .019, 0, -.075, .0028); p.lathe('tinselGold', [(.012, 0), (0, .001)], M=move(0, -.108, .0026) @ rot(rx=90), seg=8, cap=False)
