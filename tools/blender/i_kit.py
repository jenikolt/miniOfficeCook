# i_kit.py — помощники набора items: лотки, коробки, банки, горки салата, крошки, наклейки.
# Первый материал модели — главный: его перекрашивает tint. Узел label — место наклейки, dirt — грязь, lid — снимаемая крышка.

import glob
def i_tub(p, mat, w, h, d, r=.018, flare=.012, t=.003, x=0, y=0, z=0, seg=2, inner=True):
    """Лоток с открытым верхом."""
    S = [(0, w - flare, d - flare, r), (h, w, d, r)]
    if inner: S += [(h, w - 2 * t, d - 2 * t, max(r - t, .003)), (t, w - flare - 2 * t, d - flare - 2 * t, max(r - t, .003))]
    with p.at(x, y, z): rrings(p, mat, S, seg, caps=(True, bool(inner)))
    return p

def i_label(p, x, y, z, rx=0, ry=0): p.node('label', x, y, z, rx=rx, ry=ry); return p

def i_dome(p, mat, rx, rz, h, x=0, y=0, z=0, seed=1, amp=.12, k=4, seg=12, e=2.0, side=0.0):
    """Горка с неровностями; возвращает точку поверхности по (угол, доля радиуса)."""
    def q(a, f, up=0):
        c = Vector((math.cos(a) * f * 2.2 + seed * 3.1, seed * 1.7, math.sin(a) * f * 2.2))
        n = noise.noise(c * 1.6) + .5 * noise.noise(c * 4)
        H = h * (max(0, 1 - f ** e) ** (.75)) * (1 + amp * 1.6 * n) + side * (f < .999)
        R = f * (1 + amp * .5 * n * (f > .3))
        return (x + rx * R * math.cos(a), y + H + up, z + rz * R * math.sin(a))
    R = [[q(-2 * PI * i / seg, f) for i in range(seg)] for f in np.linspace(1, .12, k + 1)]
    p.loft(mat, R, False, True)
    return q

def i_bits(p, q, mats, n, s, seed=1, f1=.9, shape='cube', f0=0.0, up=0):
    """Кубики, горошины и ломтики по поверхности горки q."""
    R = random.Random(seed)
    for i in range(n):
        f = math.sqrt(R.uniform(f0 * f0, f1 * f1)); c = q(R.uniform(0, 2 * PI), f, up); m = mats[i % len(mats)]; k = s * R.uniform(.75, 1.2)
        a = (R.uniform(-40, 40), R.uniform(0, 90), R.uniform(-40, 40))
        if shape == 'ball': p.ball(m, k / 2, *c, seg=6, n=4)
        elif shape == 'slice': p.cyl(m, k / 2, k * .22, c[0], c[1] - k * .05, c[2], seg=8, b=0)
        elif shape == 'stick':
            with p.at(*c, rx=a[0] * .3, ry=R.uniform(0, 180), rz=a[2] * .3): p.box(m, k * 2.6, k * .5, k * .5, r=0)
        else:
            with p.at(*c, *a): p.box(m, k, k, k, 0, -k / 2, 0, r=0)

def i_leaf(p, mat, a, d, L, w, bend=.3, up=(0, 1, 0)):
    """Листик или лепесток от точки a по направлению d, двусторонний."""
    a, d, up = np.array(a, float), unit(np.array(d, float)), np.array(up, float)
    s = unit(np.cross(d, up) if abs(np.dot(d, unit(up))) < .97 else np.cross(d, (1, 0, .1)))
    n = np.cross(s, d)
    V = [a, a + d * L * .45 + s * w / 2 + n * bend * L * .3, a + d * L * .45 - s * w / 2 + n * bend * L * .3, a + d * L, a + d * L * .5 + n * bend * L * .18]
    F = [[0, 1, 4], [0, 4, 2], [1, 3, 4], [4, 3, 2]]
    p.add(V, F + [f[::-1] for f in F], mat); return p

def i_twist(p, mat, x, y, z, r, L, s=1, n=8, ry=0):
    """Фантик: гофрированный хвостик веером вдоль ±X."""
    with p.at(x, y, z, ry=ry):
        R = []
        for f, k in ((0, .28), (.35, .5), (1, 1)):
            R.append([(s * L * f, r * k * (1 + .22 * (i % 2) * f) * math.sin(2 * PI * i / n), r * k * .75 * (1 + .22 * (i % 2) * f) * math.cos(2 * PI * i / n)) for i in range(n)])
        p.loft(mat, R, False, True)
    return p

def i_eye(p, x, y, z, r, look=(0, 0), ry=0, rx=0):
    """Глаз-пуговка лицом к +Z."""
    with p.at(x, y, z, rx=rx, ry=ry):
        p.ball('white', r, 0, 0, 0, sz=.5, seg=9, n=5)
        p.ball('black', r * .52, look[0] * r * .4, look[1] * r * .4, r * .36, sz=.5, seg=7, n=4)

def i_box(p, lid, body='glassFrost', w=.166, h=.082, d=.128, clip=None, fill='foodBrown', bits=('foodGold',), seed=1, shape='cube', bs=.012):
    """Пищевой контейнер: крышка (главный цвет), матовый корпус, внутри смутно видна еда."""
    q = p.node('lid', 0, h, 0)
    rrings(q, lid, [(h - .006, w + .004, d + .004, .02), (h + .006, w + .004, d + .004, .02), (h + .011, w - .012, d - .012, .016)], 3)
    rrings(q, lid, [(h + .0105, w - .034, d - .034, .012), (h + .0145, w - .04, d - .04, .011)], 2, caps=(False, True))
    for s in (-1, 1): q.box(clip or lid, .007, .026, .05, s * (w / 2 + .003), h - .018, 0, r=.002); q.box(clip or lid, .06, .006, .01, 0, h - .001, s * (d / 2 + .003), r=.002)
    f = i_dome(p, fill, (w - .03) / 2, (d - .03) / 2, h * .3, 0, h * .06, 0, seed, .2, 3, 12, 5, h * .28); i_bits(p, f, bits, 9, bs, seed, .8, shape, up=.002)
    i_tub(p, body, w - .004, h - .004, d - .004, .02, .02, inner=False, seg=3)
    i_label(p, 0, h * .47, d / 2 - .0035, rx=4)

def i_jar(p, r, h, lid, fill, fh=None, seg=16, neck=.8, lh=.018, glass='glass', lr=None, open_=False):
    """Банка: стекло, содержимое до уровня fh, жестяная крышка."""
    fh = fh or h * .72; lr = lr or r * neck
    P = [(r * .86, 0), (r, .008), (r, h * .76), (r * .97, h * .82), (lr * .96, h * .93), (lr * .96, h)]
    if lid:
        q = p.node('lid', 0, h, 0)
        q.lathe(lid, [(lr * 1.04, h - lh * .45), (lr * 1.08, h - lh * .35), (lr * 1.08, h + lh * .5), (lr, h + lh * .62), (lr * .9, h + lh * .5)], seg=seg)
    if fill:
        g = [(r * .8, .004), (r * .94, .01), (r * .94, min(fh, h * .76))] + ([(r * .9, fh)] if fh > h * .76 else []); p.lathe(fill, g, seg=seg)
    p.lathe(glass, P, seg=seg, cap=False)
    i_label(p, 0, h * .42, r + .0012)

def i_spoon(p, mat, L=.15, x=0, y=0, z=0, rx=0, ry=0, rz=0, w=.034):
    """Ложка вдоль +X, черпак в начале."""
    with p.at(x, y, z, rx, ry, rz):
        p.lathe(mat, [(0, .0), (w * .34, .002), (w / 2, .009), (w * .46, .0095), (w * .3, .0045), (0, .003)], 0, 0, 0, 10, sx=1.35, cap=False)
        p.tube(mat, [(w * .62, .009, 0), (w * 1.3, .016, 0), (L * .7, .02, 0), (L, .017, 0)], [.003, .0032, .004, .0062], 5, flat=.5)

def i_fork(p, mat, L=.15, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1.0):
    """Вилка вдоль +X, зубцы к −X."""
    with p.at(x, y, z, rx, ry, rz):
        for i in range(4): p.box(mat, .038 * k, .0024 * k, .0034 * k, -.03 * k, .006, (i - 1.5) * .0068 * k, r=0, rz=-8)
        p.prism(mat, [(-.013 * k, -.012 * k), (.004 * k, -.013 * k), (.02 * k, -.004 * k), (.02 * k, .004 * k), (.004 * k, .013 * k), (-.013 * k, .012 * k)], .0024 * k, 0, .0042, 0, 'y', 0)
        p.tube(mat, [(.018 * k, .0045, 0), (.04 * k, .009, 0), (L * .7, .012, 0), (L, .009, 0)], [.003 * k, .003 * k, .004 * k, .006 * k], 5, flat=.5)

def i_mandarin(p, r=.034, x=0, y=0, z=0, mat='foodOrange', leaf=True, ry=0, n=6):
    with p.at(x, y, z, ry=ry):
        p.lathe(mat, [(r * .3, 0), (r * .75, r * .16), (r, r * .75), (r * .88, r * 1.25), (r * .45, r * 1.55), (r * .1, r * 1.5)], seg=12)
        p.cyl('foodGreen', r * .1, r * .12, 0, r * 1.5, 0, seg=5, b=0)
        if leaf: i_leaf(p, 'leaf', (0, r * 1.56, 0), (1, .35, .3), r * 1.3, r * .7)

def i_sausage(p, mat, a, b, r, sag=0.0, seg=7, tip=True):
    """Сосиска между точками с перевязкой на концах."""
    a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2 - (0, sag, 0)
    P = spline([a, a + (m - a) * .5 - (0, sag * .3, 0), m, b + (m - b) * .5 - (0, sag * .3, 0), b], 2)
    p.tube(mat, P, [r * .3, r * .9, r, r, r, r * .9, r * .3], seg, cap=True)

I_FONT = {}
def i_font():
    """Golos Text из зависимостей проекта: у встроенного шрифта Blender в кириллице слипаются отверстия букв."""
    if 'f' not in I_FONT:
        q = glob.glob(ROOT + '/node_modules/@fontsource/golos-text/files/golos-text-cyrillic-700-normal.woff2')
        I_FONT['f'] = bpy.data.fonts.load(q[0]) if q else None
    return I_FONT['f']
def i_text(p, mat, txt, size, x=0, y=0, z=0, rx=0, ry=0, rz=0):
    """Плоская надпись лицом к +Z, центр в (x, y, z). Строим крупно и уменьшаем."""
    cu = bpy.data.curves.new(PRE + 'txt', 'FONT')
    if not any(c.isdigit() for c in txt) and i_font(): cu.font = i_font()
    cu.body = txt; cu.size = 1; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2
    o = bpy.data.objects.new(PRE + 'txt', cu); sc = scene(); sc.collection.objects.link(o); vl = sc.view_layers[0]; vl.update()
    e = o.evaluated_get(vl.depsgraph); me = e.to_mesh()
    V = [v.co[:] for v in me.vertices]; F = [list(q.vertices) for q in me.polygons]
    e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    if F:
        with p.at(x, y, z, rx, ry, rz, k=size): p.add(V, F, mat)

def i_print(p, mat, w, h, z, x=0, y=0, n=2, seed=3):
    """Полоски вместо мелкого текста."""
    R = random.Random(seed)
    for i in range(n): b = w * R.uniform(.6, 1); p.panel(mat, b, h / n * .5, x, y + h / 2 - h / n * (i + .5), z)

def i_round_text(p, mat, txt, size, r, y, a=0, dz=.0006):
    """Надпись по дуге банки: буквы по одной."""
    n = len(txt); st = size * .68 / r / D2R
    for i, c in enumerate(txt):
        b = a + (i - (n - 1) / 2) * st
        with p.at(0, y, 0, ry=b): i_text(p, mat, c, size, 0, 0, r + dz)

# ---------- предметы набора стоят низом ровно на y = 0 (шедевры pc_* — в мировых или своих осях, их не трогаем) ----------
i_build0 = build
def i_ground(f):
    def g(p):
        f(p)
        L = walk(p); y = min(v[:, 1].min() for q in L for v in q.v)
        for q in L:
            q.v = [v - (0, y, 0) for v in q.v]
            if q is not p: q.pivot = q.pivot - (0, y, 0)
    g.i_done = True
    return g
def build(name):
    if name in PACK.get('items', []) and not name.startswith('pc_') and not hasattr(REG[name][0], 'i_done'): REG[name] = (i_ground(REG[name][0]), REG[name][1])
    return i_build0(name)

# ---------- развёртка предметам не нужна: цвет и фактура идут по вершинам (src/items/paint.ts), а без швов вершин меньше ----------
i_bake0 = bake_part
I_NOW = [False]
def bake_part(p):
    n = i_bake0(p)
    if I_NOW[0] and p.tri: p.tri[2][:] = 0
    return n
i_build1 = build
def build(name):
    I_NOW[0] = name in PACK.get('items', [])
    try: return i_build1(name)
    finally: I_NOW[0] = False

# ---------- набор items пишется компактно: без UV, нормали байтами (KHR_mesh_quantization) ----------
i_glb0 = write_glb
def write_glb(path, names):
    i_glb0(path, names)
    if not path.endswith('items.glb'): return
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
    A, V = J['accessors'], J['bufferViews']; use, out, views = {}, [], []
    data = {}
    def keep(i, nor=False):
        if i in use: return use[i]
        a = dict(A[i]); v = V[a['bufferView']]; w = {'VEC3': 3, 'SCALAR': 1}[a['type']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        q = np.frombuffer(B, t, a['count'] * w, v['byteOffset'] + a.get('byteOffset', 0)); k = 'nor' if nor else v.get('target', 0) if w == 1 else 'pos'
        if nor: q = np.hstack([np.clip(np.round(q.reshape(-1, 3) * 127), -127, 127).astype(np.int8), np.zeros((a['count'], 1), np.int8)]); a.update(componentType=5120, normalized=True)
        d = data.setdefault(k, (len(data), bytearray())); a['bufferView'] = d[0]; a['byteOffset'] = len(d[1]); d[1].extend(q.tobytes()); d[1].extend(b'\0' * (-len(d[1]) % 4))
        out.append(a); use[i] = len(out) - 1; return use[i]
    for m in J['meshes']:
        for p in m['primitives']: t = p['attributes']; p['attributes'] = dict(POSITION=keep(t['POSITION']), NORMAL=keep(t['NORMAL'], True)); p['indices'] = keep(p['indices'])
    N = bytearray()
    for k, (_, d) in data.items():
        v = dict(buffer=0, byteOffset=len(N), byteLength=len(d), target=34962 if k in ('nor', 'pos') else 34963)
        if k == 'nor': v['byteStride'] = 4
        views.append(v); N.extend(d)
    J.update(accessors=out, bufferViews=views, buffers=[dict(byteLength=len(N))], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); size = 28 + len(js) + len(N)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, size) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(N), b'BIN\0') + bytes(N))
    print(path, f'сжат до {size / 1e6:.2f} МБ')
