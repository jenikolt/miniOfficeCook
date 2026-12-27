# p_people_body.py — общий скелет и лепка людей: торс, ноги, руки, голова. Рост 1.4 м, лицо к +Z, левая сторона — +X.
# Точки суставов у всех одинаковы (P_JNT); в каждом суставе шары соседних частей с общим центром — при вращении щелей нет.
P_JNT = dict(body=(0, .46, 0), head=(0, .955, 0), sh=(.168, .876, 0), el=(.203, .72, 0), wr=(.213, .582, .008), hip=(.086, .46, 0), kn=(.09, .262, .004))
P_HC = np.array((0, 1.135, .004))   # середина черепа до увеличения головы
P_HEAD_K = 1.12                     # крупная голова: масштаб от шеи

def p_folds(amp, f=26, seed=1, stretch=.35):
    return lambda X, Y, Z: amp * (p_wave((X, Y * stretch, Z), f, seed) + .55 * p_wave((X, Y * stretch * 1.4, Z), f * 2.1, seed + 5))
def p_crease(y, amp, n=3, step=.017, x=0, side=1, z=0):
    """Кольцевые заломы у сустава: гаснут от высоты y."""
    def f(X, Y, Z):
        t = (Y - y) / step
        return amp * np.sin(t * PI + 1.2 * np.sin(np.arctan2(X - x, Z - z) * 2 + y * 50)) * np.exp(-(t / n) ** 2)
    return f
def p_on(c, x, y, sgn=1, far=.3):
    """Точки поверхности лепки на лучах вдоль z (sgn=1 — спереди)."""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    s = x.shape; x, y = x.ravel(), y.ravel()
    T = np.linspace(far, -far * .5, 160) * sgn
    D = np.stack([c.at(np.stack([x, y, np.full(len(x), t)], 1)) for t in T], 1)
    i = np.maximum((D < 0).argmax(1), 1); r = np.arange(len(x)); a, b = D[r, i - 1], D[r, i]
    z = T[i - 1] + (T[i] - T[i - 1]) * np.clip(a / np.maximum(a - b, 1e-6), 0, 1)
    P = np.stack([x, y, z], 1)
    return P.reshape(*s, 3), c.normals(P).reshape(*s, 3)
def p_decal(p, c, mat, x, y, w, h, t=.005, sgn=1, rz=0, nx=4, ny=3, taper=1.0):
    """Накладка (карман, ярлык, полоса), прижатая к лепке."""
    u, v = np.meshgrid(np.linspace(-.5, .5, nx + 1), np.linspace(-.5, .5, ny + 1))
    k = 1 + (taper - 1) * (.5 - v)
    a, b = u * w * k, v * h
    q = rz * D2R
    P, N = p_on(c, x + a * math.cos(q) - b * math.sin(q), y + a * math.sin(q) + b * math.cos(q), sgn)
    O = P + N * t; I = P - N * .004
    O[0, :, 1] += t * .5; O[-1, :, 1] -= t * .5
    G = np.concatenate([I[:1], O, I[-1:]], 0)
    L = np.concatenate([G[:, :1] * 0 + np.concatenate([I[:1, :1], I[:, :1], I[-1:, :1]], 0), G, np.concatenate([I[:1, -1:], I[:, -1:], I[-1:, -1:]], 0)], 1)
    surf(p, mat, L, P.mean((0, 1)) - (0, 0, .2 * sgn))
    return P.mean((0, 1)), unit(N.mean((0, 1)))
def p_stroke(p, c, mat, pts, r, seg=4, lift=.3, k=1, n=2):
    """Валик по поверхности: брови, рот, швы. pts — (x, y), спереди."""
    Q = np.array(spline(pts, n))
    P, N = p_on(c, Q[:, 0], Q[:, 1])
    m = len(P); w = np.sin(np.linspace(.16, 1 - .16 * k, m) * PI) ** .6
    p.loft(mat, p_tube(P + N * r * lift, r * w, seg))
def p_tube(P, r, seg):
    T = unit(np.gradient(P, axis=0)); n = np.cross(T[0], (0, 0, 1)); n = unit(n); a = np.arange(seg) * 2 * PI / seg + PI / seg; R = []
    for q, t, k in zip(P, T, r):
        n = unit(n - t * n.dot(t)); b = np.cross(t, n); R.append(q + k * (np.cos(a)[:, None] * n + np.sin(a)[:, None] * b))
    return R

# ---------- торс ----------
def p_torso(p, mat, paint=(), tris=1500, w=1.0, belly=0.0, bust=0.0, hips=1.0, d=1.0, extra=None, collar=None, neck='skin', seed=1, fold=.0028):
    """Узел body: таз, живот, грудь, плечи, шея. Возвращает узел и лепку (для накладок)."""
    b = p.node('body', *P_JNT['body'])
    c = P_Clay((-.27, .33, -.22), (.27, 1.09, .24), .0062)
    F = ((0, 0, 1), 1.24 / d)
    c.chain([(0, .495, -.004), (0, .56, .0), (0, .66, .002), (0, .76, .0), (0, .84, -.006)], [.137 * hips * (.4 + .6 * w), .132 * w, .132 * w, .144 * w, .132 * w], .02, 4, flat=F)
    for s in (-1, 1):
        c.ell((s * .076, .462, -.002), (.076 * hips, .07, .088), .03)
        c.cap((s * .06, .884, -.006), (s * .145, .872, -.003), .062, .064, .045)
        if bust: c.ell((s * .058, .775, .075), (.058, .055, .04 + bust), .05)
    if belly: c.ell((0, .62, .05 + belly * .3), (.135 * w, .125, .075 + belly), .06)
    c.ell((0, .5, -.075), (.12 * hips, .08, .055), .05)
    c.cap((0, .89, -.008), (0, 1.02, .0), .064, .061, .03)
    c.push(p_folds(fold, 19, seed, .4)); c.push(p_crease(.6, fold * 1.1, 2, .024))
    if extra: extra(c)
    if collar:   # ворот
        P = [(math.sin(a) * .078, .936 - .026 * max(0, math.cos(a)), math.cos(a) * .08 - .004) for a in np.linspace(0, 2 * PI, 17)]
        c.chain(P, .0165, .006, 1)
        q = p_by_poly(P, .0215)
        paint = [*paint, (q, collar)]
    paint = [(lambda V: np.minimum(V[:, 1] - .938 + .3 * np.maximum(V[:, 2], 0), .082 - np.hypot(V[:, 0], V[:, 2])), neck), *paint]
    c.build(b, mat, tris, paint, fine=1)
    return b, c
def p_collar(b, c, mat, gap=26, r=.07, y=.952, h=.022, tip=.03, out=.034):
    """Отложной воротник с уголками: разрыв спереди gap градусов в каждую сторону."""
    R = []
    for a in np.linspace(gap, 360 - gap, 21):
        f = math.exp(-(min(a - gap, 360 - gap - a) / 24) ** 2); t = a * D2R; dy = -.036 * max(0, math.cos(t)) - .004 * abs(math.sin(t))
        R.append([((r + q) * math.sin(t), y + dy + v, (r + q) * 1.02 * math.cos(t) - .004) for q, v in ((-.004, -.012), (0, h), (.007, h + .003), (.013, h), (out + .006 * f, -.006 - tip * f), (out - .008, -.01 - tip * f))])
    R = np.array(R); Q = R[:, 4]   # отворот лежит на плечах и груди, не проваливается
    low = c.at(Q) < .008; S = c.snap(Q, 4); R[:, 4] = np.where(low[:, None], S + c.normals(S) * .008, Q); R[:, 5] = R[:, 4] - c.normals(R[:, 4]) * .005
    return b.loft(mat, R)
def p_by_poly(P, r):
    Q = np.asarray(P, float)
    return lambda V: r - np.sqrt(((V[:, None] - Q[None]) ** 2).sum(2).min(1))
def p_band(y0, y1, *more): return [lambda V: V[:, 1] - y0, lambda V: y1 - V[:, 1], *more]

# ---------- ноги ----------
def p_legs(p, mat, boot='dark', sole='rubber', w=1.0, tris=(480, 640), cuff=0, stripe=None, k=1.0, pad=None, seed=1, lace='leather', low=False):
    """Ноги: legL/legR от бедра, shinL/shinR от колена с ботинком. Подошва на y = 0."""
    for s, n in ((1, 'L'), (-1, 'R')):
        hx, hy, hz = P_JNT['hip']; kx, ky, kz = P_JNT['kn']
        L = p.node('leg' + n, s * hx, hy, hz)
        c = P_Clay((s * .09 - .12, .16, -.13), (s * .09 + .12, .58, .13), .0062)
        c.ell((s * hx, hy, hz), (.0805 * w, .08, .088 * w)).chain([(s * hx, hy - .02, 0), (s * .089, .36, .003), (s * kx, ky, kz)], [.0805 * w, .076 * w, .068 * w], .02)
        c.push(lambda X, Y, Z: p_folds(.0024, 24, seed + s, .4)(X, Y, Z) * np.clip((Y - .3) / .05, 0, 1)); c.push(p_crease(hy - .06, .002, 2, .024, s * hx))
        c.build(L, mat, tris[0])
        S = L.node('shin' + n, s * kx, ky, kz)
        c = P_Clay((s * .1 - .12, -.02, -.12), (s * .1 + .12, .36, .19), .0058)
        c.ell((s * kx, ky, kz), (.06 * w, .06, .06 * w))
        c.chain([(s * kx, ky, kz), (s * .092, .18, -.002), (s * .094, .115, -.004)], [.06 * w, .061 * w, .065 * w], .015)
        if pad: c.ell((s * kx, ky - .004, kz + .05), (.046, .054, .026), .008)
        c.push(p_folds(.002, 26, seed + 3 * s, .4)); c.push(p_crease(ky - .035, .0026, 1.6, .018, s * kx)); c.push(p_crease(.125, .003, 1.6, .02, s * .094))
        hem = .086
        # ботинок: голенище, пятка, мысок, ранты
        with_ = lambda x: s * (.095 + x)
        c.cap((with_(0), .055, -.012), (with_(0), .11, -.008), .05 * k, .05 * k, .004)
        c.ell((with_(.0), .045, -.02), (.05 * k, .05, .058 * k), .02)
        c.ell((with_(.006), .046, .062), (.056 * k, .046, .075 * k), .035)
        c.cap((with_(0), .1, .0), (with_(.004), .066, .07), .034, .026, .03)
        c.floor(.022, .008)
        c.push(lambda X, Y, Z: .006 * np.clip((.034 - Y) / .008, 0, 1))
        P = [(boot, lambda V: hem - V[:, 1] - .12 * np.maximum(V[:, 2], 0) + .0 * V[:, 0])]
        paint = [(P[0][1], boot), (lambda V: .034 - V[:, 1], sole)]
        if stripe: paint.insert(0, (p_band(*stripe[1:]), stripe[0]))
        if pad: paint.append(([lambda V: 1 - (((V - (s * kx, ky - .004, kz + .062)) / (.04, .05, .03)) ** 2).sum(1)], pad))
        c.build(S, mat, tris[1], paint)
        S.prism(sole, [(a * k + with_(.004), b * k + .016) for a, b in p_sole()], .024, 0, .012, 0, 'y', .004)
        if lace:
            for i in range(3):
                y, z = .084 - i * .009, .05 + i * .019
                q = np.array([(with_(.004) + e * .026, y - .004 * abs(e), z) for e in np.linspace(-1, 1, 5)])
                q = c.snap(q, 6); S.tube(lace, q[::2] + c.normals(q)[::2] * .0035, .0048, 3)
def p_sole():
    return [(.054 * math.sin(a) * (1 - .1 * math.cos(a) * (math.cos(a) < 0)) * (1.06 if math.cos(a) > 0 else .96), .115 * math.copysign(abs(math.cos(a)) ** .8, math.cos(a))) for a in np.arange(16) * PI / 8]

# ---------- руки ----------
def p_arms(p, body, mat, glove='leather', skin='skin', w=1.0, tris=(420, 330, 360), short=False, stripe=None, cuff=None, seed=1, hold=None, fore=None):
    """armL/armR (внутри body) → foreL/foreR. hold — {'L': 1} пальцы согнуты вокруг предмета. Возвращает узлы предплечий и центры ладоней."""
    out = {}
    for s, n in ((1, 'L'), (-1, 'R')):
        A, E, W = (np.array(P_JNT[k]) * (s, 1, 1) for k in ('sh', 'el', 'wr'))
        a = body.node('arm' + n, *A)
        c = P_Clay(np.minimum(A, E) - .1, np.maximum(A, E) + .1, .0056)
        c.ell(A, (.0585 * w, .06, .061 * w)).chain([A, lerp(A, E, .5), E], [.058 * w, .055 * w, .0505 * w], .015)
        c.push(lambda X, Y, Z: p_folds(.0022, 28, seed + s, .4)(X, Y, Z) * np.clip((Y - E[1] - .02) / .04, 0, 1))
        if short: c.push(lambda X, Y, Z: .006 * (Y > short))
        c.build(a, skin if short else mat, tris[0], ([(p_band(short, 2), mat)] if short else []) + ([(p_band(*stripe[1:]), stripe[0])] if stripe else []))
        f = a.node('fore' + n, *E)
        c = P_Clay(np.minimum(E, W) - .1, np.maximum(E, W) + .1, .0056)
        c.ell(E, .0445 * w).chain([E, lerp(E, W, .5), W], [.0445 * w, .0455 * w if not glove else .043 * w, (.034 if glove else .041) * w], .012)
        sleeve = fore or (skin if short else mat)
        if sleeve != skin:
            c.push(p_folds(.0018, 30, seed + 4 * s, .4)); c.push(p_crease(E[1] - .028, .0024, 1.6, .016, E[0]))
            if not glove: c.chain([(W[0] + math.cos(t) * .03 * w, W[1] + .012, W[2] + math.sin(t) * .03 * w) for t in np.linspace(0, 2 * PI, 9)], .013, .006, 1)
        c.build(f, sleeve, tris[1], [(p_band(W[1] - .004, W[1] + .028), cuff)] if cuff else [])
        out[n] = f, p_hand(f, W, s, glove or skin, tris[2], bool(glove), (hold or {}).get(n, 0), w)
    return out
def p_hand(f, W, s, mat, tris, glove=True, grip=0, w=1.0):
    """Кисть вниз, ладонь к бедру (внутрь), большой палец вперёд; grip — полусжата вокруг оси X."""
    W = W - (0, .012, 0)
    c = P_Clay(W + (-.075, -.15, -.085), W + (.075, .06, .095), .0042)
    k = 1.08 if glove else 1.0
    q = lambda x, y, z: W + np.array((s * x, y, z)) * k
    if glove: c.cap(q(0, .038, 0), q(0, .012, .001), .0475 * w, .043 * w, .003).cap(q(0, .012, 0), q(0, -.01, .001), .037, .034, .006)
    else: c.cap(q(0, .03, 0), q(0, -.01, 0), .029, .028, .004)
    c.ell(q(.001, -.043, .003), (.0245 * k, .04 * k, .039 * k), .014)
    for i in range(4):
        z = -.027 + i * .0185
        L = (.036, .044, .046, .04)[i]
        if grip: P = [q(.004, -.062, z), q(-.004, -.092, z), q(-.03, -.1, z), q(-.044, -.08, z)]
        else: P = [q(.003, -.062, z), q(.001, -.062 - L * .55, z + .002), q(-.007, -.062 - L * 1.05, z + .005)]
        c.chain(P, [.0128 * k] * (len(P) - 1) + [.0105 * k], .0045, 3)
    c.chain([q(-.004, -.018, .03), q(-.012, -.045, .052), q(-.018, -.07, .054)], [.0145 * k, .0135 * k, .011 * k], .01, 3)
    if glove: c.push(p_crease(W[1] - .008, .002, 1.2, .012, W[0]))
    c.build(f, mat, tris)
    return q(-.006, -.066, .004)
