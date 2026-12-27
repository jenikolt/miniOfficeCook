# p_head.py — голова: череп, причёски, борода, живое лицо. Узлы лица двигает игра: eyeL/R (моргание), browL/R,
# рты mOk, mGrin, mFrown, mOh, mWave (виден один). Координаты — от середины черепа P_HC.

def p_q(x, y, z): return P_HC + np.array((x, y, z))

def p_face_node(h, name, at):
    """Узел внутри увеличенной головы: ось в точке at (координаты до увеличения)."""
    M = h.stack[0]
    q = M @ Vector(at)
    n = h.node(name, *q)
    n.stack[0] = M.copy()
    return n

def p_head(b, skin='skin', hair='hairDark', style='short', tris=1500, jaw=1.0, long=0.0, nose=1.0, cheeks=1.0, beard=0, female=False, brow=1.0,
    brow_y=0.0, brow_tilt=0.0, smile=.012, mouth_w=.036, lip='foodMeat', eye=1.0, iris='dark', hat=None, ears=1.0, lumps=(), vol=None, brow_hair=None, wrinkles=False, lash='hairDark', part=0):
    """style: short, slick, bob, bun, bald, crop, none. lumps — пряди [(центр, полуоси, rz)…] цвета волос; hat — выше этой высоты волосы прижаты убором."""
    h = b.node('head', *P_JNT['head'])
    h.stack[0] = move(*P_JNT['head']) @ Matrix.Scale(P_HEAD_K, 4) @ move(*[-v for v in P_JNT['head']])
    c = P_Clay(P_HC + (-.235, -.26, -.27), P_HC + (.235, .28, .225), .0054)
    q = p_q
    c.ell(q(0, .012, -.008), (.147, .142, .147))
    c.ell(q(0, -.062 - long * .5, .02), (.118 * jaw, .088 + long, .112), .05)
    for s in (-1, 1):
        c.ell(q(s * .068 * jaw, -.05, .072), (.05, .046, .046 + .008 * cheeks), .04)
        c.ell(q(s * .05, .008, .152), (.032, .026, .012), .03, op='-')
        c.ell(q(s * .152, -.012, -.012), (.018 * ears, .036 * ears, .024 * ears), .008, ry=s * 24, rx=-10)
        c.ell(q(s * .167, -.01, -.002), (.01, .02, .013), .006, ry=s * 24, rx=-10, op='-')
    c.ell(q(0, -.128 - long, .064), (.04 * jaw, .024, .034), .035)
    c.cap(q(0, .0, .128), q(0, -.026, .15), .013, .017 * nose, .02)
    c.ell(q(0, -.032, .154), (.0235 * nose, .02 * nose, .021 * nose), .01)
    for s in (-1, 1): c.ell(q(s * .017 * nose, -.036, .146), (.012 * nose, .011 * nose, .012 * nose), .008)
    L = lambda V: V - P_HC
    def hairline(V):
        X, Y, Z = L(V).T
        t = np.clip((Z + .02) / .13, 0, 1)
        top = .1 if style == 'slick' else .088 if not female else .078
        front = lerp(-.035 if style != 'crop' else .0, top, t ** .55)
        back = -.035 - .075 * np.clip((-.02 - Z) / .06, 0, 1)
        y = np.where(Z > -.02, front, back)
        side = np.where((np.abs(X) > .1) & (Z > .02) & (Z < .062), .05, 0)
        return Y - y + side * (not female) + .004 * p_wave(V, 45, 2)
    masks = [] if style == 'none' else [hairline]
    if style == 'bald': masks = [lambda V: np.minimum(hairline(V), .045 - L(V)[:, 1])]
    if style == 'bob':
        masks.append(lambda V: np.minimum(np.minimum(L(V)[:, 1] + .15, .072 - L(V)[:, 2] - .5 * np.maximum(L(V)[:, 1], 0)), np.abs(L(V)[:, 0]) - .06 - .5 * np.maximum(-L(V)[:, 2], 0)))
        masks.append(lambda V: np.minimum(L(V)[:, 1] + .15, -.05 - L(V)[:, 2]))
        masks.append(lambda V: np.minimum(np.abs(L(V)[:, 0]) - .098, np.minimum(.088 - L(V)[:, 2], L(V)[:, 1] + .15)))
        for s in (-1, 1): c.chain([q(s * .118, .07, .02), q(s * .15, -.01, .012), q(s * .15, -.09, .02), q(s * .128, -.128, .03)], [.04, .046, .048, .03], .02)
        c.chain([q(-.1, -.08, -.08), q(0, -.09, -.11), q(.1, -.08, -.08)], [.05, .055, .05], .03)
        c.chain([q(.05, .12, .085), q(-.02, .1, .128), q(-.085, .055, .118), q(-.125, .0, .07)], [.03, .031, .027, .02], .016)
        masks.append(lambda V: np.minimum(.052 - np.abs(L(V)[:, 1] - .092 - .62 * np.minimum(L(V)[:, 0] + .02, 0)), np.minimum(L(V)[:, 2] - .04, L(V)[:, 1] + .02)))
    if vol is None: vol = dict(short=.012, slick=.009, bob=.014, bun=.01, bald=.007, crop=.007, none=0)[style]
    def puff(X, Y, Z):
        X, Y, Z = np.broadcast_arrays(X, Y, Z); V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
        g = np.clip(np.max([m(V) for m in masks], 0) / .02 + .3, 0, 1)
        if hat is not None: g = g * np.clip((hat + .02 - (V - P_HC)[:, 1]) / .03, 0, 1)
        D = V - P_HC
        # пряди: у зачёсанных — от лба назад, у остальных — вниз от макушки; пробор — борозда
        a = np.sin(D[:, 0] * 190) if style == 'slick' else np.sin(np.arctan2(D[:, 0], D[:, 2]) * 17 + 2.5 * np.sin(D[:, 1] * 22 + 1))
        o = g * (vol + (.0032 if style == 'slick' else .0024) * a)
        if part: o = o - g * .012 * np.exp(-((D[:, 0] - part) / .008) ** 2) * (D[:, 1] > .06)
        return o.reshape(X.shape)
    if vol and masks: c.push(puff)
    for a, r, rz in lumps:
        a, r = np.array(a, float), np.array(r, float)
        c.ell(P_HC + a, r, .012, rz=rz)
        Q = np.array(rot(rz=rz).to_3x3())
        masks.append(lambda V, a=a, r=r, Q=Q: 1.12 - np.sqrt((((V - P_HC - a) @ Q / r) ** 2).sum(1)))
    paint = [((lambda m: lambda V: m(V))(m), hair) for m in masks]
    if beard:
        def bm(V):
            X, Y, Z = L(V).T
            low = np.maximum(-.05 - Y - .5 * np.maximum(.035 - np.abs(X), 0), np.minimum(.1 - np.abs(Z - .03) - .055, .0 - Y) * (np.abs(X) > .1) - .02 * (np.abs(X) <= .1))
            return np.minimum(low, Z + .03) + .003 * p_wave(V, 50, 4)
        def bp(X, Y, Z):
            X, Y, Z = np.broadcast_arrays(X, Y, Z); V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
            D = V - P_HC
            m = 1 - .85 * np.exp(-(D[:, 0] / .05) ** 2 - ((D[:, 1] + .078) / .02) ** 2)   # ложбинка под рот
            return (np.clip(bm(V) / .02 + .2, 0, 1) * m * (beard * (1 + .8 * np.clip(-(D[:, 1] + .09) / .05, 0, 1)) + .0028 * np.sin(np.arctan2(D[:, 0], D[:, 1] - .05) * 22))).reshape(X.shape)
        c.push(bp); paint.append((bm, hair))
    c.build(h, skin, tris, paint)
    for s, n in ((1, 'L'), (-1, 'R')):
        P, N = p_on(c, P_HC[0] + s * .05, P_HC[1])
        e = .0178 * eye
        E = p_face_node(h, 'eye' + n, P)
        with E.at(*(P - N * .003), ry=s * 13, rx=-3):
            E.ball('white', e, 0, 0, 0, 1.12, 1.28, .46, seg=9, n=4)
            E.ball(iris, e * .72, -s * e * .1, -e * .02, e * .27, .95, 1.12, .42, seg=8, n=4)
            E.ball('white', e * .22, e * .26, e * .36, e * .56, 1, 1, .5, seg=5, n=2)
            lid = [(-e * 1.2, e * .55, e * .1), (-e * .55, e * 1.22, e * .3), (e * .55, e * 1.22, e * .3), (e * 1.2, e * .55, e * .1)]
            E.tube(lash if female else skin, spline(lid, 1), [e * .12, e * .26, e * .12] if female else [e * .2, e * .34, e * .2], 4)
            if female: E.tube(lash, [(s * e * 1.1, e * .7, e * .15), (s * e * 1.7, e * 1.1, e * .05)], [e * .22, e * .06], 3)
        y = .05 + brow_y
        B = p_face_node(h, 'brow' + n, p_on(c, P_HC[0] + s * .05, P_HC[1] + y)[0])
        p_stroke(B, c, brow_hair or hair, [(s * .022, P_HC[1] + y - brow_tilt), (s * .05, P_HC[1] + y + .009), (s * .08, P_HC[1] + y - .004 + brow_tilt)], .0072 * brow, 5, .6)
        if wrinkles: p_stroke(h, c, skin, [(s * .035, P_HC[1] - .03), (s * .055, P_HC[1] - .034), (s * .072, P_HC[1] - .022)], .0035, 4, .2)
    p_mouths(h, c, mouth_w, smile, lip, female)
    return h, c

def p_mouths(h, c, w, smile, lip, female):
    Y = P_HC[1] - .08; at = p_on(c, 0, Y)[0]; r = .0062 if female else .005; k = max(w, .034)
    p_stroke(p_face_node(h, 'mOk', at), c, lip, [(-w, Y + .002 + smile), (-w * .5, Y - .004 + smile * .3), (w * .5, Y - .004 + smile * .3), (w, Y + .002 + smile)], r, 5, .45)
    p_grin(p_face_node(h, 'mGrin', at), c, k * 1.25, Y + .004, lip=lip)
    p_stroke(p_face_node(h, 'mFrown', at), c, lip, [(-k * .95, Y - .014), (-k * .5, Y + .003), (k * .5, Y + .003), (k * .95, Y - .014)], r * 1.15, 5, .45)
    m = p_face_node(h, 'mOh', at); P, N = p_on(c, 0, Y - .006)
    with m.at(*(P + N * .0005), rx=8):
        m.ball('choc', .0215, 0, 0, 0, .95, 1.2, .3, seg=10, n=4)
        m.tube(lip, [(.0205 * math.cos(a), .0262 * math.sin(a), .001) for a in np.arange(10) * PI / 5], .0042, 3, wrap=True)
        m.ball('foodPink', .012, 0, -.013, .0035, 1, .7, .4, seg=6, n=3)
    p_stroke(p_face_node(h, 'mWave', at), c, lip, [(-k, Y - .005), (-k * .6, Y + .006), (-k * .15, Y - .006), (k * .3, Y + .006), (k * .7, Y - .006), (k, Y + .003)], r * 1.1, 5, .45)

def p_grin(h, c, w=.044, y=0, d=.026, up=.014, lip='foodMeat'):
    """Широкая улыбка: полоска зубов и линия губ вокруг."""
    U = np.linspace(-1, 1, 11)
    top = [(u * w, y + up * u * u) for u in U]; bot = [(u * w, y - d * (1 - u * u) ** .8 + up * u * u) for u in U]; R = []
    for v in (0, .5, 1):
        A = np.array(top) * (1 - v) + np.array(bot) * v; P, N = p_on(c, A[:, 0], A[:, 1]); R.append(P + N * .003)
    surf(h, 'white', R, P_HC)
    p_stroke(h, c, lip, top[::5], .0038, 3, .7, n=3); p_stroke(h, c, lip, bot[::5], .0046, 3, .7, n=3)

def p_mustache(h, c, mat='hairGrey', w=.062, r=.017, y=-.054, droop=.014, tris=170):
    k = P_Clay(P_HC + (-.13, -.12, .06), P_HC + (.13, .02, .215), .0036)
    P, _ = p_on(c, np.array([0, w * .5, w]), P_HC[1] + np.array([y, y - .003, y - droop]))
    for s in (-1, 1): k.chain([P[0] * (0, 1, 1) + (s * .008, .002, .002), P[1] * (s, 1, 1) + (0, 0, .004), P[2] * (s, 1, 1) + (0, 0, .002)], [r * .82, r, r * .25], .004, 4)
    k.push(lambda X, Y, Z: .0014 * np.sin(np.abs(X) * 420 + Y * 260))
    k.build(h, mat, tris)

def p_specs(h, c, frame='dark', lens='glass', r=.036, y=-.002, sx=1.0, sy=.95, t=.0042, chain=None, p=2.0):
    """Очки: r — радиус, sx/sy — форма, p — квадратность; chain — цепочка от дужек к шее."""
    o0 = oval(2 * r * sx, 2 * r * sy, 16, p)
    for s in (-1, 1):
        o = P_HC + (s * .053, y, .166)
        with h.at(*o, ry=s * 14):
            h.tube(frame, [(a, b, 0) for a, b in o0], t, 5, wrap=True)
            if lens: h.add([(a * .97, b * .97, 0) for a, b in o0], [list(range(16))], lens)
        h.tube(frame, [o + (s * r * sx * .97, .006, -.008), P_HC + (s * .15, y + .01, .07), P_HC + (s * .16, y + .01, .0)], t * .9, 4)
        if chain: h.tube(chain, spline([P_HC + (s * .158, y + .004, .03), P_HC + (s * .176, -.07, .04), P_HC + (s * .15, -.15, .03), P_HC + (s * .1, -.178, -.06)], 4), .0036, 4)
    a = r * sx - .053
    h.tube(frame, spline([P_HC + (a, y + .006, .172), P_HC + (0, y + .012, .177), P_HC + (-a, y + .006, .172)], 2), t, 4)

def p_beanie(h, mat='knitRed', y=.03, tilt=-10, pom=None):
    with h.at(P_HC[0], P_HC[1] + y, P_HC[2] - .006, rx=tilt):
        S = 32; A = np.arange(S) * 2 * PI / S
        prof = [(.152, 0), (.172, .002), (.177, .012), (.176, .05), (.17, .058), (.163, .056), (.166, .075), (.155, .115), (.122, .15), (.07, .172), (0, .178)]
        h.loft(mat, [[(r * .96 * (1 + .014 * (i % 2)) * math.sin(a), v, r * (1 + .014 * (i % 2)) * math.cos(a)) for i, a in enumerate(A)] for r, v in prof], True, False)
        if pom: h.ball(pom, .036, 0, .19, 0, seg=9, n=6)

def p_kerchief(h, mat='knitRed', spots='white', tris=700):
    """Косынка узлом надо лбом, кончики торчат."""
    c = P_Clay(P_HC + (-.2, -.13, -.21), P_HC + (.2, .27, .23), .0055)
    q = p_q
    c.ell(q(0, .02, -.012), (.168, .156, .166)).ell(q(0, .02, -.012), (.153, .142, .152), .004, op='-')
    a, b = np.array((0, .054, .16)), np.array((0, -.075, -.13))
    n = unit(np.array((0, (a - b)[2], -(a - b)[1])))
    d = c.zone(P_HC - 1, P_HC + 1)[1]
    pl = (d[1] - P_HC[1] - a[1]) * n[1] + (d[2] - P_HC[2] - a[2]) * n[2]
    c.d = np.broadcast_to(np.maximum(c.d, -pl.astype(np.float32)), c.d.shape).copy()
    c.push(lambda X, Y, Z: .0022 * np.sin(np.arctan2(X, Y - P_HC[1] + .05) * 13 + Z * 40) * np.clip((Z - P_HC[2]) / .1, 0, 1))
    c.ell(q(0, .098, .15), (.022, .019, .019), .008)
    for s in (-1, 1):
        c.ell(q(s * .046, .128, .143), (.021, .046, .012), .008, rz=-s * 48, rx=-18)
        c.ell(q(s * .05, .131, .155), (.009, .026, .006), .005, rz=-s * 48, rx=-18, op='-')
    P = []
    for i in range(34):
        t, u = i * 2.4, (i + .5) / 34
        y = 1 - 1.25 * u; r = math.sqrt(max(0, 1 - y * y)); P.append(P_HC + np.array((.17 * r * math.cos(t), .02 + .158 * y, -.012 + .168 * r * math.sin(t))))
    P = np.array(P)
    c.build(h, mat, tris)
    P = c.snap(P, 6); P = P[(P[:, 1] - P_HC[1] - a[1]) * n[1] + (P[:, 2] - P_HC[2] - a[2]) * n[2] > .017]; N = c.normals(P); K = np.sqrt(((P[:, None] - P[None]) ** 2).sum(2)) + np.eye(len(P))
    for i, (a, n) in enumerate(zip(P, N)):
        if K[i].min() < .03 or (a - P_HC)[2] > .13 and (a - P_HC)[1] > .05: continue
        h.lathe(spots, [(.014, -.002), (.014, .0012), (0, .0022)], seg=7, cap=False, M=Matrix.Translation(Vector(a)) @ Vector((0, 1, 0)).rotation_difference(Vector(n)).to_matrix().to_4x4())

def p_headset(h):
    """Гарнитура: дуга, чашки, микрофон."""
    P = [P_HC + (.168 * math.cos(a), .012 + .16 * math.sin(a), -.01) for a in np.linspace(.1, PI - .1, 13)]
    h.tube('plasticBlack', P, .0075, 5)
    for s in (-1, 1): h.lathe('plasticBlack', [(.03, -.012), (.034, 0), (.026, .014), (0, .017)], P_HC[0] + s * .164, P_HC[1] - .008, P_HC[2] - .01, 12, 'x') if s > 0 else h.lathe('plasticBlack', [(.03, -.012), (.034, 0), (.026, .014), (0, .017)], seg=12, M=move(*(P_HC + (-.164, -.008, -.01))) @ rot(rz=90))
    h.tube('plasticBlack', spline([P_HC + (.176, -.02, .0), P_HC + (.17, -.07, .07), P_HC + (.11, -.095, .138), P_HC + (.066, -.096, .158)], 4), .0042, 4)
    h.ball('plasticBlack', .0125, *(P_HC + (.06, -.096, .16)), seg=8, n=5)

# ---------- пропорции: у каждого свой рост, длина ног и рук, ширина ----------
def p_warp(p, leg=1.4, torso=1.0, arm=1.0, wide=1.0, deep=1.0, k=1.0, head=1.0):
    """Растянуть участки между суставами, не трогая сами суставы: шары остаются шарами. head — размер головы от шеи."""
    zones = [(.13, .205, 1 + (leg - 1) * 2.0), (.315, .395, 1 + (leg - 1) * 1.6), (.56, .7, torso)]
    zarm = [(.62, .68, 1 + (arm - 1) * 2.4), (.76, .82, 1 + (arm - 1) * 2.4)]
    def G(y, Z=zones):
        y = np.asarray(y, float); out = y.copy()
        for a, b, q in Z: out = out + (np.clip(y, a, b) - a) * (q - 1)
        return out
    def slope(y, Z):
        g = np.ones_like(y)
        for a, b, q in Z: g = np.where((y > a) & (y < b), q, g)
        return g
    k = k * 1.05
    sh = P_JNT['sh'][1]; hy = G(P_JNT['head'][1])
    def f(V, kind):
        V = np.array(V, float); y = V[..., 1]
        if kind == 'arm': Y = G(sh) - (G(sh, zarm) - G(y, zarm))
        elif kind == 'head': Y = hy + (y - P_JNT['head'][1]) * head
        else: Y = G(y)
        a, d = (head, head) if kind == 'head' else (wide, deep)
        return np.stack([V[..., 0] * a, Y, V[..., 2] * d], -1) * k
    def go(n, kind):
        if n.name.startswith('arm'): kind = 'arm'
        if n.name == 'head': kind = 'head'
        if n.name.startswith(('leg', 'skirt')): kind = 'leg'
        n.uv = [[(0, 0)] * len(f) for f in n.f]   # краска в вершинах: развёртка не нужна, швов меньше
        if n.v:
            V = np.vstack(n.v); y = V[:, 1]
            sl = slope(y, zarm if kind == 'arm' else [] if kind == 'head' else zones)
            q = (1, 1) if kind == 'head' else (wide, deep)
            for i, N in n.nr.items(): n.nr[i] = unit(np.array(N) / (q[0], sl[i], q[1]))
            n.v = [f(V, kind)]
        n.pivot = f(n.pivot, kind)
        for c in n.kids: go(c, kind)
    for c in p.kids: go(c, 'body')
