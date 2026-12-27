# p_wear.py — одежда поверх лепки торса: пиджак, юбка, шарф, капюшон, галстук, бейдж, пуговицы.

def p_z(c, x, y): return p_on(c, x, y)[0][2]

def p_jacket(hem=.5, v=.78, gap=.012, rise=.5, back=.95):
    """Маска пиджака/кардигана: разрез спереди, выше v расходится лацканами."""
    def m(V):
        X, Y, Z = V.T
        o = np.where(Z > 0, np.abs(X) - gap - np.maximum(Y - v, 0) * rise - np.maximum(hem + .06 - Y, 0) * .35, .06)
        return np.minimum(np.minimum(Y - hem, o), .2)
    return m
def p_thick(mask, t=.008, soft=.004):
    """Толщина ткани там, где маска > 0."""
    def f(X, Y, Z):
        X, Y, Z = np.broadcast_arrays(X, Y, Z)
        return (t * np.clip(mask(np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)) / soft, 0, 1)).reshape(X.shape)
    return f
def p_ring_path(c, pts, n=5, lift=.002):
    Q = c.snap(spline(pts, n), 6)
    return Q + c.normals(Q) * lift
def p_lapels(b, c, mat, v=.78, rise=.5, gap=.012, w=.036, top=.925):
    """Лацканы: лента вдоль выреза с уступом."""
    for s in (-1, 1):
        R = []
        for t in np.linspace(0, 1, 9):
            y = lerp(v - .004, top, t); x = gap + max(y - v, 0) * rise
            e = w * (math.sin(min(t * 1.35, 1) * PI / 2) ** .8) * (1 if t < .72 else .62 + .1 * t)
            P, N = p_on(c, s * np.array([x - .004, x + .004, x + e * .5, x + e, x + e]), np.array([y, y, y + e * .06, y + e * .12, y + e * .12]))
            R.append(P + N * np.array([-.004, .008, .0095, .0075, -.004])[:, None])
        surf(b, mat, R, P_HC * (0, .72, 0))
def p_tie(b, c, mat, y1=.6, w=.026):
    R = []
    for y, k in ((.918, .42), (.9, .5), (.888, .34), (.84, .55), (.72, .85), (y1 + .03, 1.05), (y1, .08)):
        P, N = p_on(c, np.linspace(-1, 1, 5) * w * k, y)
        R.append(np.vstack([P[:1] - N[:1] * .002, P + N * np.array([.004, .0075, .0085, .0075, .004])[:, None], P[-1:] - N[-1:] * .002]))
    surf(b, mat, R, (0, .75, 0))
def p_buttons(b, c, mat, ys, x=0, r=.0075):
    for y in ys:
        P, N = p_on(c, x, y)
        b.lathe(mat, [(r, 0), (r * .85, .0035), (0, .0035)], seg=8, cap=False, M=Matrix.Translation(Vector(P + N * .001)) @ rot(rx=90))
def p_badge(b, c, tape='plasticBlue', y=.745, card='white', face='skin'):
    for s in (-1, 1): b.tube(tape, p_ring_path(c, [(s * .064, .945, .05), (s * .06, .91, .1), (s * .036, .84, .14), (s * .008, y + .035, .15)]), [.0055, .0055], 4)
    with b.at(0, y, p_z(c, 0, y) + .009, rx=-4):
        b.box(card, .062, .078, .005, 0, -.042, 0, r=.002); b.box(tape, .052, .015, .002, 0, .012, .0032, r=0)
        b.box(face, .022, .026, .002, -.012, -.022, .0032, r=0); b.box('grey', .02, .004, .002, .014, -.004, .0032, r=0); b.box('grey', .02, .004, .002, .014, -.016, .0032, r=0)
def p_skirt(p, mat, hem=.22, w=1.0, flare=1.12, hips=1.0, pleats=0, band=None):
    """Юбка — свой узел с осью в бедре: игра поворачивает её за обеими ногами."""
    k = p.node('skirt', 0, .47, 0); S = 28
    def ring(y, a, d, e=1.0):
        R = []
        for i in range(S):
            t = -i * 2 * PI / S; q = 1 + (pleats * (.5 + .5 * math.cos(i * PI)) * (.54 - y) / .3 if pleats else 0)
            R.append((a * q * math.cos(t), y, d * q * math.sin(t) - .004))
        return R
    A = lambda y: (.158 * hips + (.54 - y) * .06 * flare) * w
    D = lambda y: (.112 + (.54 - y) * .07 * flare) * w
    ys = (.545, .5, .44, .36, .28, hem + .008, hem)
    R = [ring(.56, .12 * w, .09 * w)] + [ring(y, A(y), D(y)) for y in ys] + [ring(hem, A(hem) - .008, D(hem) - .008), ring(hem + .1, A(hem) - .02, D(hem) - .02)]
    k.loft(mat, R, True, True)
    if band: k.loft(band, [ring(y, A(y) + o, D(y) + o) for y, o in ((hem + .03, -.002), (hem + .032, .003), (hem + .048, .003), (hem + .05, -.002))], False, False)
    return k
def p_scarf(b, mat, stripe=None, y=.925, r=.024, tail=((-.05, .9, .11), (-.062, .82, .15), (-.066, .7, .165)), k=1.0):
    """Толстый шарф кольцом и свисающий конец, в полоску."""
    def coil(y, R, z, t0, up, m, rr):
        P = [(R * math.sin(a), y - .022 * math.cos(a) + up * math.sin(a), R * math.cos(a) * 1.02 + z) for a in np.linspace(t0, t0 + 2 * PI, 20)[:-1]]
        b.tube(m, P, rr, 6, wrap=True)
    coil(y + .004, .098 * k, .004, 0, .008, mat, r); coil(y + .036, .086 * k, .0, 1, -.008, stripe or mat, r * .9)
    P = spline(tail, 3); n = len(P)
    for i in range(n - 1): b.tube(mat if i % 2 or not stripe else stripe, [P[i], P[i + 1]], [r * 1.05, r * 1.05], 6, .5, cap=True)
def p_hood(b, mat, line=None):
    """Капюшон, откинутый на спину."""
    c = P_Clay((-.2, .74, -.27), (.2, 1.05, .14), .0064)
    c.ell((0, .93, -.105), (.128, .085, .075), .02).ell((0, .985, -.075), (.092, .06, .062), .012, op='-')
    c.chain([(math.sin(a) * .1, .93 - .03 * math.cos(a), math.cos(a) * .096 - .01) for a in np.linspace(-2.5, 2.5, 13)], .024, .014, 1)
    c.push(p_folds(.0025, 20, 5))
    c.build(b, mat, 520, [(lambda V: 1 - (((V - (0, .985, -.075)) / (.097, .066, .068)) ** 2).sum(1), line)] if line else [])
def p_arm_of(b, n):
    f = next(k for k in next(k for k in b.kids if k.name == 'arm' + n).kids if k.name == 'fore' + n)
    return f, np.array(P_JNT['wr']) * (1 if n == 'L' else -1, 1, 1) + np.array((-.006 if n == 'L' else .006, -.078, .004))
