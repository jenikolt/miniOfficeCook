# m_i_tree.py — ёлка на крестовине: ветви из острых веточек-пирамидок, нормали смотрят наружу от ствола (пышно и мягко).

def m_spikes(p, mat, A, D, r, C):
    """Веточки: от точек A по векторам D, трёхгранные без дна; нормали — от точки C на стволе, со сгибом вверх."""
    A, D = np.array(A), np.array(D); n = len(A); u = unit(D); s = unit(np.cross(u, np.tile((0, 1, .01), (n, 1)))); t = np.cross(s, u); r = np.array(r)[:, None]
    V = np.stack([A + r * s, A - .5 * r * s + .87 * r * t, A - .5 * r * s - .87 * r * t, A + D], 1).reshape(-1, 3)
    F = [[4 * i + a, 4 * i + (a + 1) % 3, 4 * i + 3] for i in range(n) for a in range(3)]
    c = V[F[0]]; g = np.cross(c[1] - c[0], c[2] - c[0]); F = F if g.dot(c.mean(0) - (A[0] + D[0] * .3)) > 0 else [f[::-1] for f in F]
    N = unit(unit(V - np.repeat(np.array(C), 4, 0)) + (0, .35, 0) + np.stack([s, unit(-s + 1.7 * t), unit(-s - 1.7 * t), u], 1).reshape(-1, 3) * .45)
    return p.add(V, F, mat, None, None, N)

@model('kitchen', None, 1.75, None)
def tree(p):
    """Ёлка 1.75 м, радиус .5. Точки для игрушек считать по конусу: r(y) ≈ .5·(1 − (y − .2)/1.6)."""
    R = random.Random(16)
    for a in (0, 90): p.box('woodDark', .52, .035, .055, 0, .0 if a else .036, 0, r=.005, ry=a + 20)
    for i in range(4):
        a = (20 + 90 * i) * D2R; e = .036 * (i % 2 == 0)
        if e: p.box('woodDark', .055, .036, .055, .23 * math.cos(a), 0, -.23 * math.sin(a), r=.004, ry=20)
    p.lathe('woodDark', [(.028, .07), (.026, .6), (.012, 1.5), (.003, 1.66)], seg=8, cap=False)
    # тёмная сердцевина: рваные юбки закрывают ствол и просветы
    for i in range(8):
        y0 = .27 + i * .165; r = .33 * (1 - i / 9.2); N = 22; c = np.array((0, y0 + .19, 0))
        V = [c] + [np.array((r * k * math.cos(a), y0 - (.02 if j % 2 else -.05), r * k * math.sin(a))) for j, a in enumerate(np.arange(N) * 2 * PI / N) for k in ((1.1 if j % 2 else .62) * R.uniform(.9, 1.1),)]
        p.add(V, [[0, 1 + (j + 1) % N, 1 + j] for j in range(N)], 'fir', None, None, [unit(v * (1, 0, 1) + (0, -.12, .0001)) for v in V])
    A, D, W, C = [], [], [], []; y, k = .27, 0
    while y < 1.6:
        t = (y - .24) / 1.36; L = lerp(.47, .07, t ** .92); n = int(lerp(13, 5, t)); k += 1
        for i in range(n):
            a = (i + .382 * k + R.uniform(-.16, .16)) * 2 * PI / n; q = L * R.uniform(.88, 1.06); h = np.array((math.cos(a), 0, math.sin(a))); w = np.array((-math.sin(a), 0, math.cos(a)))
            rise = lerp(.02, .5, t); S = lambda f: np.array((0, y, 0)) + h * q * f + (0, q * (rise * f + .16 * math.sin(f * PI) - .2 * f * f * (1 - t)), 0)
            m = max(3, int(q / .044)); base = np.array((0, y - .02, 0))
            p.tube('woodDark', [S(0), S(.45), S(.85)], [.007, .003], 3, cap=False)
            for j in range(m):
                f = lerp(.2, .93, j / (m - 1)); l = lerp(.125, .062, f) * lerp(1, .72, t) * R.uniform(.85, 1.15); o = S(f); d = unit(S(min(1, f + .05)) - S(f - .05))
                for v in ((1, .12), (-1, .12), (.55, .75), (-.55, .75), (.5, -.55), (-.5, -.55))[:6 if j % 2 == 0 else 4]:
                    e = unit(d * .85 + w * v[0] + np.array((0, v[1] * .75, 0)) + np.array([R.uniform(-.14, .14) for _ in range(3)])); A.append(o); D.append(e * l); W.append(.0108); C.append(base)
            o = S(.9); A.append(o); D.append(unit(S(1) - o) * .075); W.append(.0095); C.append(base)
        y += lerp(.115, .075, t)
    for i in range(16): a = i * 2.4; o = np.array((0, 1.5 + i * .011, 0)); A.append(o); D.append(np.array((math.cos(a) * .045, .05, math.sin(a) * .045)) * (1.15 - i * .03)); W.append(.0085); C.append(o - (0, .05, 0))
    A.append(np.array((0, 1.62, 0))); D.append(np.array((0, .13, 0))); W.append(.009); C.append(np.array((0, 1.5, 0)))
    m_spikes(p, 'fir', A, D, W, C)
