# m_a_kit.py — общие узлы набора kitchen: тела вдоль Z, полости, дверцы, ручки, скруглённые плиты, дерево вдоль волокна.

import os

def m_sides(f):
    """Вызвать f(s) для обеих сторон."""
    for s in (-1, 1): f(s)

def m_zl(p, mat, S, seg=4, caps=(True, True), M=None):
    """Тело вдоль Z из скруглённых прямоугольников: (z, ш, в, r, cx, cy), от задней стороны к лицу."""
    return p.loft(mat, [[(a, b, q[0]) for a, b in rrect(q[1], q[2], q[3], seg, q[4], q[5])] for q in S], *caps, M=M)

def m_cav(p, mat, S, seg=4, back=True):
    """Полость, открытая к +Z: те же сечения от лица к задней стенке."""
    return p.loft(mat, [[(a, b, q[0]) for a, b in rrect(q[1], q[2], q[3], seg, q[4], q[5])] for q in S], False, back)

def m_ins(z, w, h, r, cx, cy, i=0.0):
    """Сечение с отступом i внутрь."""
    return (z, w - 2 * i, h - 2 * i, max(r - i, .004), cx, cy)

def m_bowl(p, mat, S, seg=4, cap=True, x=0, z=0):
    """Чаша, открытая вверх: (y, ш, г, r) сверху вниз; видна изнутри."""
    R = [[(a + x, q[0], z - b) for a, b in rrect(q[1], q[2], q[3], seg)] for q in S]
    return p.loft(mat, R, False, cap)

def m_edge(p, mat, x0, x1, z0, z1, y0, y1, r=.012, n=3, b=0):
    """Доска вдоль X со скруглённым передним ребром (z1); торцы ровные — куски можно стыковать."""
    P = [(z0, y0), (z1 - r, y0)] + [(z1 - r + r * math.cos(a), y0 + r + r * math.sin(a)) for a in np.linspace(-PI / 2, 0, n + 1)[1:]] \
        + [(z1 - r + r * math.cos(a), y1 - r + r * math.sin(a)) for a in np.linspace(0, PI / 2, n + 1)] + [(z0, y1)]
    return p.prism(mat, P, x1 - x0, (x0 + x1) / 2, 0, 0, 'x', b)

def m_front(p, mat, w, h, x, y, z, t=.018, r=.004):
    """Мебельный фасад: x — центр, y — низ, z — лицевая плоскость."""
    return p.box(mat, w, h, t, x, y, z - t / 2, r=r)

def m_bar(p, mat, x, y, z, L=.14, vert=True, out=.028, r=.0055):
    """Ручка-рейлинг на двух ножках; (x, y) — центр."""
    a, b = (0, 1) if vert else (1, 0)
    p.rod(mat, (x - a * L / 2, y - b * L / 2, z + out), (x + a * L / 2, y + b * L / 2, z + out), r, seg=8, bev=.0015)
    for s in (-1, 1): p.rod(mat, (x + s * a * L * .34, y + s * b * L * .34, z - .002), (x + s * a * L * .34, y + s * b * L * .34, z + out), r * .75, seg=6)
    return p

def m_foot(p, x, z, r=.02, h=.03, mat='rubber'): return p.cyl(mat, r, h, x, 0, z, seg=10, b=.003)

def m_screw(p, x, y, z, r=.004, mat='steel'): return p.cyl(mat, r, .002, x, y, z, seg=7, b=.0005, axis='z')

def m_slots(p, mat, x, y, z, w, h, n, t=.0015, axis='z'):
    """Прорези вентиляции: n горизонтальных полосок в поле w×h, чуть над поверхностью."""
    for i in range(n):
        q = y - h / 2 + h * (i + .5) / n
        if axis == 'z': p.box(mat, w, h / n * .45, t, x, q, z, r=0)
        else: p.box(mat, t, h / n * .45, w, x, q, z, r=0)
    return p

# дерево: волокно вдоль U (самая длинная сторона тела), у каждой доски свой сдвиг
M_WOOD, M_NOW, M_RND = ('wood', 'woodDark'), [False], random.Random(5)
_m_build, _m_add = build, Part.add
def build(name):
    M_NOW[0] = name if name in PACK.get('kitchen', []) else False; M_RND.seed(name)
    try: o = _m_build(name)
    finally: M_NOW[0] = False
    # поза для проверки щелей: M_POSE=door:y-100,tray:tz.1 (поворот градусами или сдвиг)
    for q in filter(None, os.environ.get('M_POSE', '').split(',')):
        n, a = q.split(':')
        for k in o.children_recursive:
            if k.name.split('.')[-1] != n: continue
            t = a[0] == 't'; c = a[t]; v = float(a[1 + t:]) * (1 if t else D2R) * (-1 if c == 'z' else 1)
            (k.location if t else k.rotation_euler)['xzy'.index(c)] += v
    return o
def m_grain(V, F):
    g = int(np.argmax(np.ptp(V, axis=0))); du, dv = M_RND.random() * 3, M_RND.random() * 3; out = []
    for f in F:
        P = V[list(f)]; n = np.zeros(3)
        for i in range(1, len(P) - 1): n += np.cross(P[i] - P[0], P[i + 1] - P[0])
        i = int((np.abs(n) * np.where(np.arange(3) == g, .5, 1)).argmax())
        a, b = ((1, 2), (2, 0), (0, 1))[i] if i == g else (g, 3 - i - g)
        out.append([(q[a] + du, q[b] + dv) for q in P])
    return out
def _m_add2(s, V, F, mat, UV=None, M=None, N=None):
    if M_NOW[0] and isinstance(mat, str) and mat in M_WOOD: UV = m_grain(np.asarray(V, float), F)
    return _m_add(s, V, F, mat, UV, M, N)
Part.add = _m_add2
_m_mat = material
def material(n):
    """На листах стекло полупрозрачное."""
    m = _m_mat(n)
    if n in ('glass', 'clearPlastic', 'glassFrost'): m.diffuse_color = (*m.diffuse_color[:3], .3)
    return m
# развёртка нужна только узорам по UV (дерево, столешница) и экранам; у остального обнуляется — вершин и байтов меньше
M_UV = (*M_WOOD, 'counterTop', 'glowScreen')
_m_bake = bake_part
def bake_part(p):
    if M_NOW[0]:
        k = {**M_MAP.get(M_NOW[0], {}), **M_MAP.get(M_NOW[0] + '.' + p.name, {})}; p.m = [k.get(m, m) for m in p.m]
    n = _m_bake(p)
    if M_NOW[0] and p.tri: p.tri[2][np.repeat(~np.isin(p.tri[3], M_UV), 3)] = 0
    return n
# бережём вызовы отрисовки: у подвижной техники мелочь сводится к основным материалам узла («модель» или «модель.узел»)
def m_map(t): return dict(q.split('>') for q in t.split())
_fr = 'dark>plasticBlack black>plasticBlack steel>chrome plasticGrey>plasticBlack plasticRed>fridgeRed foil>chrome plasticGreen>chrome wood>cardboard '
M_MAP = {
    'fridge_left': m_map(_fr + 'plasticWhite>fridgeInside'), 'fridge_right': m_map(_fr + 'plasticWhite>ivory foodBrown>fridgeRedDark'),
    'fridge_left.door': m_map('plasticGrey>rubber ceramic>fridgeInside plasticYellow>fridgeInside fridgeRedDark>fridgeRed'),
    'fridge_right.door': m_map('ceramic>ivory plasticYellow>ivory'),
    'fridge_left.freezer': m_map('plasticGrey>rubber'), 'fridge_right.freezer': m_map('plasticGrey>rubber'),
    'coffee_machine': m_map('dark>plasticBlack black>plasticBlack rubber>plasticBlack steel>chrome plasticRed>fridgeRed fridgeRedDark>fridgeRed white>plasticWhite glowGreen>glowBlue foodDark>choc'),
    'microwave': m_map('white>plasticWhite dark>plasticBlack black>plasticBlack rubber>plasticBlack steel>chrome'), 'microwave.plate': m_map('plasticWhite>glassFrost'),
    'chair': m_map('rubber>chrome'), 'kettle': m_map('plasticGrey>plasticBlack'), 'kettle.lid': m_map('inox>plasticBlack'), 'bin.lid': m_map('plasticGrey>plasticBlack'),
    'bag': m_map('dark>plasticBlack'), 'faucet': m_map('steel>chrome plasticBlue>chrome'), 'cabinets.cab0': m_map('steel>chrome'), 'cabinets.cab1': m_map('steel>chrome'),
    'cabinets.cab2': m_map('steel>chrome'), 'cabinets.cab3': m_map('steel>chrome'), 'counter.doorL': m_map('steel>chrome'), 'counter.doorR': m_map('steel>chrome'),
    'bucket': m_map('steel>chrome'), 'cooler': m_map('dark>plasticBlack'), 'printer.tray': m_map('dark>plasticGrey'), 'printer.lid': m_map('white>plasticWhite'),
}
