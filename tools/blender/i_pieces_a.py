# i_pieces_a.py — шедевры абсурда, часть 1: ёлка в раковине, замотанный холодильник, чайник, снеговик, букет, дискотека.
# Координаты — от точки, где стоит шедевр (AT / FRIDGE из layout.ts). Узлы двигает src/items/pieces*.ts.

def i_arc_pts(r, y, n, a0=0, a1=360): return [(r * math.cos(a * D2R), y, r * math.sin(a * D2R)) for a in np.linspace(a0, a1, n)]

@model('items')
def pc_tree_toys(p):
    """Игрушки в координатах ёлки 1.75 м (в игре вместе с ней ×.58)."""
    r = lambda y: .5 * (1 - (y - .2) / 1.6)
    for i, (y, a) in enumerate(((.35, 20), (.42, 95), (.5, 150), (.62, 55), (.7, 110), (.82, 25), (.86, 85), (1.0, 130), (1.06, 60), (1.2, 100), (1.26, 40), (1.4, 80))):
        c = ((r(y) + .01) * math.cos(a * D2R), y, (r(y) + .01) * math.sin(a * D2R)); m = ('ballRed', 'ballGold', 'ballBlue')[i % 3]
        p.ball(m, .048, *c, seg=10, n=7); p.cyl('tinselGold', .012, .016, c[0], c[1] + .044, c[2], seg=6, b=0)
    P = [(.075 if i % 2 == 0 else .033) for i in range(10)]
    p.prism('tinselGold', [(P[i] * math.sin(i * PI / 5), 1.79 + P[i] * math.cos(i * PI / 5)) for i in range(10)], .03, 0, 0, 0, 'z', .01)
    # уточка — раз уж всё равно купаемся
    with p.at(-.22, .74, .33, ry=20): p.ball('plasticYellow', .05, sz=1.25, sy=.8, seg=9, n=6); p.ball('plasticYellow', .034, 0, .05, .035, seg=9, n=6); p.box('foodOrange', .028, .01, .03, 0, .04, .075, r=.004); p.ball('black', .006, -.016, .06, .064, seg=5, n=3); p.ball('black', .006, .016, .06, .064, seg=5, n=3)

@model('items')
def pc_tree_wire(p):
    """Гирлянда по ёлке: спираль с лампочками. Те же координаты ёлки."""
    P = []
    for i in range(61):
        t = i / 60; y = 1.5 - 1.22 * t; a = t * 4.2 * 2 * PI + .6; R = .5 * (1 - (y - .2) / 1.6) + .015; P.append((R * math.cos(a), y - .02 * math.cos(i * 1.6), R * math.sin(a)))
    p.tube('fir', P, .006, 4)
    for i in range(2, 60, 2): c = P[i]; m = ('glowRed', 'glowAmber', 'glowBlue', 'glowGreen')[(i // 2) % 4]; p.ball(m, .019, c[0] * 1.03, c[1] - .012, c[2] * 1.03, sy=1.35, seg=6, n=4)

@model('items')
def pc_tree_root(p):
    """Раковина: корни-провода уходят в слив, иголки, лужа по столешнице, шланг-лейка."""
    q = p.node('roots', 0, -.1, .05)
    for i in range(7):
        a = i * 2 * PI / 7 + .3; b = .1 + .03 * (i % 3)
        q.tube('fir' if i % 2 else 'plasticBlack', spline([(.02 * math.cos(a), -.05, .05 + .02 * math.sin(a)), (b * math.cos(a), -.115 + .01 * (i % 2), .03 + b * .8 * math.sin(a)), (b * .7 * math.cos(a + 1), -.155, b * .6 * math.sin(a + 1)), (.012 * math.cos(a), -.172, .012 * math.sin(a))], 3), .0055, 5)
        c = (b * math.cos(a), -.108, .03 + b * .8 * math.sin(a)); q.ball(('glowRed', 'glowAmber', 'glowBlue', 'glowGreen')[i % 4], .0105, *c, sy=1.3, seg=6, n=4)
    q.tube('fir', spline([(.03, -.11, .06), (.16, -.02, .12), (.28, .004, .16), (.42, .006, .2), (.5, .006, .12)], 4), .004, 4); q.box('plasticWhite', .045, .022, .028, .52, .0, .1, r=.005, ry=30)
    d = p.node('needles', 0, 0, .1); R = random.Random(7)
    for i in range(110):
        a = R.uniform(0, 2 * PI); f = R.uniform(.55, 1.15); x, z = .36 * f * math.cos(a), .02 + .25 * f * math.sin(a)
        if abs(x) < .27 and abs(z) < .2 or z > .27: continue
        with d.at(x, .003, z, ry=R.uniform(0, 180)): d.box('fir', .024, .0022, .0022, r=0)
    for x, z, m in ((.33, .14, 'ballRed'), (-.36, .05, 'ballGold')): d.ball(m, .024, x, .024, z, seg=10, n=6)
    d.lathe('glass', [(.09, .002), (.05, .004), (0, .0045)], -.34, 0, .15, 14, sx=1.3, cap=False)

    c = p.node('can', -.42, 0, .1)   # лейка: спасали как могли
    with c.at(-.43, 0, .1, ry=20):
        c.lathe('plasticBlue', [(.06, 0), (.066, .006), (.058, .13), (.05, .136)], seg=18); c.lathe('plasticBlue', [(.05, .136), (.03, .142), (.0, .143)], seg=18)
        c.pipe('plasticBlue', [(.055, .03, 0), (.11, .07, 0), (.16, .15, 0)], .013, .013, 8, 3); c.lathe('plasticYellow', [(.012, 0), (.032, .02), (.032, .026), (0, .03)], M=move(.158, .148, 0) @ rot(rz=-50), seg=14)
        c.pipe('plasticBlue', [(-.055, .03, 0), (-.115, .07, 0), (-.09, .15, 0), (-.02, .18, 0), (.03, .14, 0)], .007, .012, 6, 4)

@model('items')
def pc_tape(p):
    """Правый холодильник .7×1.85×.72 в скотче: петли вокруг корпуса, чеснок, соль на полу."""
    def band(q, y, kx, kz, h=.052, off=0.0, m='cardboard'):
        o = rrect(.722 + off, .748 + off, .05, 3); R = []
        for a, b in [*o, o[0]]:
            Y = y + kx * a + kz * b; R.append([(a, Y + h / 2, .02 + b), (a, Y - h / 2, .02 + b)])
        surf(q, m, R, (0, y, 0), True)
    w = p.node('wrap', 0, .95, .39)
    for i, (y, kx, kz) in enumerate(((.62, .55, .1), (.92, -.42, -.05), (1.0, .95, .0), (1.32, .38, .1), (1.55, -.5, .0), (1.1, -1.05, .05), (.36, -.25, 0), (1.68, .1, .05))): band(w, y, kx, kz, .056 - .006 * (i % 3), .004 * i, 'cardboard' if i % 3 else 'foodGold')
    # рулон так и висит на хвосте
    with w.at(.2, .52, .425): w.tube('cardboard', [(.0, .1, -.01), (.004, .05, .0), (0, .04, 0)], [.014, .02, .02], 4, flat=.1); w.lathe('cardboard', [(.028, -.024), (.05, -.024), (.05, .024), (.028, .024), (.028, -.024)], axis='x', seg=16, cap=False)
    # связка чеснока поперёк двери
    g = p.node('garlic', 0, 1.62, .44); P = [(-.32 + .64 * t, 1.79 - .2 * math.sin(PI * t), .43 + .012 * math.sin(t * 20)) for t in np.linspace(0, 1, 17)]; g.tube('foodCream', P, .006, 4)
    for i in range(1, 16):
        c = P[i]
        with g.at(c[0], c[1] - .012, c[2] + .012, rz=(i - 8) * 5 + 180): g.lathe('petal' if i % 3 else 'foodPink', [(.006, -.028), (.026, -.014), (.029, .002), (.016, .018), (.006, .03), (.003, .045)], seg=9)
    # магический круг из соли, вилки зубцами наружу
    s = p.node('salt', 0, 0, .6); R = random.Random(2)
    for i in range(46): a = (200 + 140 * i / 45) * D2R; x, z = .52 * math.cos(a), .32 - .42 * math.sin(a); s.ball('snow', R.uniform(.02, .034), x + R.uniform(-.01, .01), .001, z + R.uniform(-.012, .012), sy=.35, seg=6, n=3, a0=0)
    for a in (222, 270, 318): x, z = .52 * math.cos(a * D2R), .36 - .42 * math.sin(a * D2R); i_fork(s, 'steel', .13, x + (.02 if a > 270 else -.02) * (a != 270), .008, z, ry=-a + 180, k=1.1)

@model('items')
def pc_kettle(p):
    """Чайник .2×.26×.18 (горлышко в x = −.018, y .207): гора оливье, фонтан из носика, лужа вокруг."""
    h = p.node('heap', -.018, .19, 0)
    # потёки по бокам
    for i in range(9): a = i * .7; L = .05 + .05 * ((i * 5) % 3); h.tube('foodCream', [(.062 * math.cos(a) - .018, .215, .062 * math.sin(a)), (.074 * math.cos(a) - .018, .19, .074 * math.sin(a)), (.079 * math.cos(a) - .018, .2 - L, .079 * math.sin(a))], [.014, .015, .01], 6)
    q = i_dome(h, 'foodCream', .1, .098, .15, -.018, .2, 0, 4, .16, 6, 16, 1.7); i_bits(h, q, ('foodGreen', 'foodOrange', 'foodPink', 'foodYellow', 'foodGreen', 'foodWhite'), 64, .019, 5, .97, up=.002)
    i_bits(h, q, ('foodGreen',), 14, .017, 8, .9, 'ball', up=.004)
    with h.at(-.03, .352, .01, rz=16, rx=10): h.lathe('plasticBlack', [(.055, 0), (.056, .008), (.03, .016), (0, .018)], seg=16); h.lathe('plasticBlack', [(.008, .016), (.012, .03), (0, .034)], seg=9, cap=False)   # крышка беретом
    i_spoon(h, 'steel', .2, .03, .29, .05, rz=52, ry=-30, w=.052)
    for x, z, a in ((-.075, .03, 14), (.035, -.03, -10)):
        with h.at(x, .28, z, rz=a): h.rod('steel', (0, -.03, 0), (0, .06, 0), .0018, seg=4); h.rod('foodDark', (0, .06, 0), (0, .15, 0), .004, seg=5); h.ball('glowAmber', .013, 0, .153, 0, seg=6, n=4); [h.rod('glowAmber', (0, .153, 0), (.035 * math.cos(i * .9), .153 + .035 * math.sin(i * .9), .02 * math.cos(i * 2.2)), .0014, seg=3) for i in range(7)]
    s = p.node('spill', -.1, 0, .06)
    # дуга горошин из носика
    for i in range(7): t = i / 6; s.ball('foodGreen', .0095, -.105 - .1 * t, .17 + .06 * t - .23 * t * t, .004 * (i % 3), seg=7, n=5)
    f = i_dome(s, 'foodCream', .085, .062, .03, -.215, 0, .03, 6, .3, 3, 14); i_bits(s, f, ('foodGreen', 'foodOrange', 'foodPink', 'foodYellow'), 18, .017, 7, .95)
    f = i_dome(s, 'foodCream', .12, .055, .018, .03, 0, .13, 9, .35, 3, 16); i_bits(s, f, ('foodGreen', 'foodOrange', 'foodPink', 'foodYellow'), 22, .016, 3, .95)
    # лава: сползла по столешнице и через край, до ручек ящиков
    T = [(0, .034, .06, .1), (0, .03, .2, .16), (.01, .026, .34, .2), (.0, .016, .428, .2), (.0, -.03, .447, .19)]
    R = [[(x + w * u + .012 * math.sin(u * 9 + i), y * (1 - .75 * abs(u) ** 3) - (.0 if i < 3 else 0), z + (.03 * math.cos(u * 8) if i == 1 else 0)) for u in np.linspace(-1, 1, 15)] for i, (x, y, z, w) in enumerate(T)]
    surf(s, 'foodCream', R, (0, -.6, 0))
    for i in range(11):
        u = -1 + 2 * i / 10; L = .06 + .2 * abs(math.sin(i * 2.3 + .5)); x = .18 * u; s.tube('foodCream', [(x, .012, .425), (x, -.03, .45), (x + .004, -.03 - L * .6, .449), (x, -.03 - L, .449)], [.02, .025, .02, .026], 7)
    G = random.Random(6)
    for i in range(46):
        t = G.uniform(.05, 1); u = G.uniform(-.9, .9); w = .08 + .12 * min(1, t * 1.4); m = ('foodGreen', 'foodOrange', 'foodPink', 'foodYellow')[i % 4]; k = G.uniform(.014, .021)
        with s.at(w * u, .034 * (1 - .7 * abs(u) ** 3), .06 + .35 * t, G.uniform(-30, 30), G.uniform(0, 90), G.uniform(-30, 30)): s.box(m, k, k, k, 0, -k / 2, 0, r=0)
    for i in range(12): x = -.17 + i * .031; s.box(('foodGreen', 'foodOrange', 'foodPink')[i % 3], .016, .016, .012, x, -.05 - .05 * (i % 3), .468, r=0, rz=i * 33)
    R = random.Random(4)
    for i in range(16): s.ball(('foodGreen', 'foodGreen', 'foodOrange')[i % 3], .0085, R.uniform(-.34, .2), .0085, R.uniform(.1, .23), seg=6, n=4)

def i_puree(p, x, y, z, r, seed, sy=.92):
    """Ком пюре: видны мазки ложкой."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); o = Vector((seed, seed * 2.3, 1))
    V = []
    for v in bm.verts: k = 1 + .1 * noise.noise(v.co * 1.8 + o) + .06 * noise.noise(v.co * 5 + o); V.append((v.co.x * k * r + x, v.co.y * k * r * sy + y, v.co.z * k * r + z))
    F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); p.add(V, F, 'foodCream')

@model('items')
def pc_snowman(p):
    """Снеговик из пюре в морозилке (дно y = 0, просвет .36) и недолепленный друг на полу перед холодильником."""
    m = p.node('man', 0, .02, 0)
    i_puree(m, 0, .068, 0, .082, 1); i_puree(m, 0, .165, .004, .058, 2); i_puree(m, 0, .238, .008, .044, 3)
    for y in (.075, .15, .18): z = {.075: .082, .15: .06, .18: .06}[y]; m.ball('foodGreen', .009, 0, y + .012, z, seg=7, n=4)
    for s in (-1, 1): m.ball('black', .0068, s * .016, .252, .046, seg=7, n=5)
    for i in range(5): a = (i - 2) * .32; m.ball('black', .0038, .021 * math.sin(a), .226 - .006 * math.cos(a * 1.4) , .0495 - .004 * abs(a), seg=5, n=3)
    m.tube('foodPink', [(.05 * math.cos(a), .204 + .004 * math.sin(a * 3), .006 + .05 * math.sin(a)) for a in np.arange(14) * PI / 7], .0095, 6, wrap=True); m.tube('foodPink', [(.02, .204, .054), (.03, .178, .068), (.026, .15, .07)], [.0095, .0095, .006], 6)   # шарф-сосиска
    h = p.node('hat', 0, .27, .01)
    h.lathe('foodOrange', [(.0095, .0), (.007, .03), (.003, .055), (0, .058)], M=move(0, .239, .05) @ rot(rx=84), seg=8, cap=False)
    with h.at(.004, .268, .004, rz=-9):   # вместо цилиндра крышка от кастрюли
        h.lathe('steel', [(.066, 0), (.068, .004), (.064, .009), (.045, .02), (.0, .027)], seg=20); h.cyl('steel', .006, .012, 0, .025, 0, seg=8); h.ball('plasticBlack', .013, 0, .044, 0, sy=.75, seg=10, n=6)
    for s in (-1, 1): i_fork(h, 'steel', .12, s * .135, .215 + .012 * s, .02, ry=0 if s < 0 else 180, rz=-28 if s < 0 else -28, k=.95)
    k = p.node('kid', .2, -.16, .72)
    i_puree(k, .2, -.1, .72, .07, 5); i_puree(k, .2, -.02, .725, .048, 6)
    for s in (-1, 1): k.ball('black', .007, .2 + s * .018, -.006, .766, seg=6, n=4)
    k.lathe('foodOrange', [(.0085, .0), (.003, .04), (0, .043)], M=move(.2, -.022, .768) @ rot(rx=86), seg=7, cap=False); i_spoon(k, 'steel', .17, .285, -.152, .80, ry=-40, w=.045)
    with k.at(.2, .025, .722, rz=8): k.lathe('plasticWhite', [(.038, 0), (.03, .05)], seg=12); [k.lathe('plasticRed', [(.0372, .008), (.0352, .02)], seg=12, cap=False)]
    d = p.node('puddle', 0, .0, .3)
    for x, y, z, rx, rz, s in ((0, .002, .02, .17, .12, 3), (.12, -.158, .56, .16, .1, 7), (.3, -.158, .68, .09, .07, 9), (.06, -.158, .82, .07, .05, 11)): i_dome(d, 'foodCream', rx, rz, .014, x, y, z, s, .35, 3, 16)
    i_dome(d, 'foodCream', .05, .03, .01, .13, .001, .17, 5, .4, 2, 12)

def i_daisy(p, a, b, k=1.0, face=(0, .5, 1), seed=1, n=10, bud=False):
    """Ромашка: стебель от a к b, цветок лицом по face."""
    a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2 + (b - a)[[0, 1, 2]] * (0, .12, 0) - np.array([(b - a)[0], 0, (b - a)[2]]) * .22
    p.tube('leaf', spline([a, m, b], 3), .0042 * k, 4); f = unit(np.array(face, float)); u = unit(np.cross(f, (.1, 1, .05))); v = np.cross(f, u)
    for i in range(n):
        t = i * 2 * PI / n + seed; d = u * math.cos(t) + v * math.sin(t); L = .043 * k; w = .0085 * k; s = np.cross(f, d); c = b + f * .003
        V = [c + d * .01 * k, c + d * L * .6 + s * w - f * .002, c + d * L + f * .004 * (-1) ** i, c + d * L * .6 - s * w - f * .002]; p.add(V, [[0, 1, 2, 3], [3, 2, 1, 0]], 'petal')
    q = Vector((0, 1, 0)).rotation_difference(Vector(f)).to_matrix().to_4x4(); p.lathe('foodYellow', [(.0155 * k, .001), (.013 * k, .009 * k), (0, .012 * k)], M=Matrix.Translation(b) @ q, seg=9, cap=False)

@model('items')
def pc_flowers(p):
    """Букет ромашек из бункера зёрен (верх y .576, центр x −.048, z −.055), корни из носика (y .186, z .105)."""
    b = p.node('bouquet', -.048, .56, -.055); R = random.Random(11)
    for i in range(17):
        a = i * 2.4; f = math.sqrt((i + .5) / 17); x, z = f * .23 * math.cos(a), f * .14 * math.sin(a); H = .42 - .2 * f * f + R.uniform(-.03, .03)
        i_daisy(b, (-.048 + x * .25, .55, -.055 + z * .25), (-.048 + x, .576 + H, -.04 + z), R.uniform(1.0, 1.35), (x * 2.2, .42, .8 + z), i)
    for i in range(16): a = i * 1.1; i_leaf(b, 'leaf', (-.048 + .06 * math.cos(a), .575, -.055 + .05 * math.sin(a)), (math.cos(a), .75 + .35 * math.sin(i * 2.7), math.sin(a) + .25), R.uniform(.13, .2), .045, .5)
    b.box('plasticBlack', .262, .012, .222, .1, .59, -.16, r=.003, rz=-50, ry=20)       # крышка бункера откинута
    with b.at(-.048, .578, .075): b.tube('tinselRed', [(-.03, 0, 0), (0, .008, .008), (.03, 0, 0)], .008, 5); [b.tube('tinselRed', [(0, .006, .008), (s * .035, .03, .012), (s * .05, .008, .012), (0, .004, .008)], [.004, .009, .009, .004], 4, flat=.35) for s in (-1, 1)]
    s = p.node('soil', 0, 0, .1)
    q = i_dome(s, 'soil', .115, .095, .02, -.048, .574, -.055, 3, .3, 3, 14); i_bits(s, q, ('soil', 'choc'), 14, .014, 4)
    for i in range(6): a = i * 1.05; s.tube('foodCream', spline([(-.048 + .012 * math.cos(a), .178, .105 + .01 * math.sin(a)), (-.048 + .02 * math.cos(a), .14, .108 + .015 * math.sin(a)), (-.048 + .03 * math.cos(a + .6), .1 - .006 * i, .11 + .022 * math.sin(a + .6))], 3), [.0032, .0026, .0008], 4)
    # чашка под носиком: из неё проклюнулся ещё один
    with s.at(-.048, .07, .125): i_mug(s, 'plasticRed', .034, .068); s.lathe('soil', [(.03, .058), (0, .062)], seg=12, cap=False)
    i_daisy(s, (-.03, .13, .13), (.012, .2, .19), .8, (.2, .5, 1), 3); i_leaf(s, 'leaf', (-.05, .13, .13), (-.8, .8, .4), .06, .024)
    G = random.Random(3)
    for x, z, r in ((-.12, .3, .05), (.05, .27, .035), (.14, .31, .02)): i_dome(s, 'soil', r * 1.3, r * .7, .014, x, 0, z, r * 90, .4, 2, 10)
    for i in range(16): s.ball('soil', G.uniform(.003, .007), G.uniform(-.22, .2), .003, G.uniform(.24, .32), seg=5, n=3)

@model('items')
def pc_disco(p):
    """Микроволновка: диско-шар в камере (центр x −.04, y .14), на крыше диджей-огурец (верх y .285)."""
    q = p.node('ball', -.04, .15, .0); r, n = .078, 14
    q.ball('dark', r * .97, -.04, .15, 0, seg=14, n=9)
    for j in range(9):
        t0, t1 = (-90 + 180 * j / 9) * D2R, (-90 + 180 * (j + 1) / 9) * D2R; c = max(4, int(round(n * math.cos((t0 + t1) / 2)))) if 0 < j < 8 else 5
        for i in range(c):
            a0, a1 = 2 * PI * (i + .06) / c, 2 * PI * (i + .94) / c; e = (t1 - t0) * .06
            V = [(math.cos(t) * math.cos(a), math.sin(t), -math.cos(t) * math.sin(a)) for t, a in ((t0 + e, a0), (t0 + e, a1), (t1 - e, a1), (t1 - e, a0))]; N = np.mean(V, 0); m = ('chrome', 'chrome', 'ballBlue', 'chrome', 'ballRed', 'chrome', 'ballGold')[(i * 3 + j) % 7]
            q.add([(x * r - .04, y * r + .15, z * r) for x, y, z in V], [[0, 1, 2, 3]], m, None, None, [N] * 4)
    q.rod('chrome', (-.04, .225, 0), (-.04, .25, 0), .003, seg=5)
    d = p.node('dj', -.02, .285, 0)
    # пульт из крекеров, пластинки-колбаса
    d.box('foodBrown', .3, .03, .11, -.02, .285, .06, r=.006); d.box('foodGold', .306, .008, .116, -.02, .313, .06, r=.003)
    for s in (-1, 1): d.lathe('foodPink', [(.044, .321), (.044, .326), (0, .3265)], -.02 + s * .088, 0, .06, 16); d.lathe('foodDark', [(.013, .3266), (0, .327)], -.02 + s * .088, 0, .06, 9, cap=False); [d.lathe('foodCream', [(.004, .3266), (0, .327)], -.02 + s * .088 + .028 * math.cos(k), 0, .06 + .028 * math.sin(k), 5, cap=False) for k in (1, 3, 5)]; d.rod('steel', (-.02 + s * .04, .33, .025), (-.02 + s * .066, .33, .062), .0025, seg=4)
    for i in range(3): d.ball(('foodRed', 'foodGreen', 'foodYellow')[i], .0065, -.02, .325, .04 + i * .018, seg=6, n=4)
    d.tube('foodGreen', spline([(-.02, .286, -.02), (-.024, .36, -.022), (-.014, .44, -.012), (-.004, .475, .0)], 3), [.02, .034, .036, .034, .014], 10)
    for i in range(12): a = i * 2.1; d.ball('leaf', .0045, -.02 + .034 * math.cos(a), .32 + i * .011, -.018 + .034 * math.sin(a), seg=5, n=3)
    d.box('black', .062, .02, .012, -.012, .424, .022, r=.004); d.tube('foodRed', [(-.03, .395, .018), (-.014, .388, .0225), (.002, .396, .02)], .0028, 4)     # очки и улыбка
    d.tube('plasticRed', [(-.052, .43, -.012), (-.04, .485, -.01), (.006, .5, -.008), (.03, .47, -.008), (.03, .43, -.01)], .005, 5)
    for x in (-.054, .028): d.lathe('plasticRed', [(.018, -.007), (.019, .007)], x, .425, -.012, 11, 'x')
    d.tube('foodGreen', [(-.048, .375, -.01), (-.085, .36, .02), (-.1, .335, .055)], [.008, .007, .008], 6); d.tube('foodGreen', [(.014, .38, -.01), (.05, .43, .01), (.065, .49, .0)], [.008, .007, .008], 6)
    g = p.node('glitter', 0, 0, .25); R = random.Random(8)
    for i in range(90): m = ('tinselGold', 'tinselBlue', 'tinselRed', 'foil')[i % 4]; g.box(m, .011, .001, .009, R.gauss(0, .16), .0025, min(.33, .24 + abs(R.gauss(0, .04))), r=0, ry=R.uniform(0, 90))
    for i in range(24): g.box(('tinselGold', 'foil')[i % 2], .009, .001, .008, R.uniform(-.17, .09), .042, R.uniform(-.1, .12), r=0, ry=R.uniform(0, 90))
