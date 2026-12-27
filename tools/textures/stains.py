"""Атлас пятен 6 × 4: python tools/textures/stains.py. stains — цвет (заполняет всю ячейку), stains_h — R: толщина (край пятна ровно на 0.5),
G: непрозрачность, B: блёстки и металл. Толщина нужна шейдеру: край резкий на любом приближении, тонкие места стираются первыми.
Порядок ячеек — как STAINS в src/core/looks.ts, дальше: потёки, кружок от бокала, второй след, серпантин."""
import math
import numpy as np
from PIL import Image, ImageDraw
from util import blur, field, grid, rgb, rng, save, smooth, u01

N, SS, COLS, ROWS = 320, 1280, 6, 4
X, Y = [q / N for q in grid(N)]


class Pen:
    """Маска: рисуем крупно, отдаём 0..1 размером с ячейку. Координаты 0..1."""

    def __init__(s):
        s.im = Image.new('L', (SS, SS), 0)
        s.d = ImageDraw.Draw(s.im)

    def poly(s, pts, v=255):
        s.d.polygon([(x * SS, y * SS) for x, y in pts], fill=v)

    def disc(s, x, y, r, v=255, ry=None):
        ry = ry or r
        s.d.ellipse(((x - r) * SS, (y - ry) * SS, (x + r) * SS, (y + ry) * SS), fill=v)

    def line(s, pts, w, v=255):
        q = [(x * SS, y * SS) for x, y in pts]
        s.d.line(q, fill=v, width=max(1, int(w * SS)), joint='curve')
        for x, y in (pts[0], pts[-1]):
            s.disc(x, y, w / 2, v)

    def get(s):
        return np.asarray(s.im.resize((N, N), Image.BOX), float) / 255


def blob(p, cx, cy, r, wob=.18, n=7, v=255, sx=1., sy=1.):
    """Клякса: круг с плавной неровной кромкой."""
    ph = rng.random(n) * 6.28
    am = rng.random(n) / np.arange(1, n + 1) ** .6
    out = []
    for i in range(140):
        t = i / 140 * 2 * math.pi
        k = 1 + wob * sum(am[j] * math.sin((j + 2) * t + ph[j]) for j in range(n)) / 1.4
        out.append((cx + math.cos(t) * r * k * sx, cy + math.sin(t) * r * k * sy))
    p.poly(out, v)


def splash(p, cx, cy, r, rays=11, far=.42, thin=.03):
    """Брызги: лучи с каплей на конце и отлетевшие капли."""
    for _ in range(rays):
        t = rng.random() * 6.28
        a, b = r * .6, r + rng.random() * (far - r)
        w = thin * rng.uniform(.4, 1)
        q = [(cx + math.cos(t) * k, cy + math.sin(t) * k) for k in np.linspace(a, b, 6)]
        for i, (x, y) in enumerate(q):
            p.disc(x, y, w * (1 - i / 6 * .65))
        for i in range(5):
            p.line(q[i:i + 2], w * 1.6 * (1 - i / 6 * .65))
        p.disc(q[-1][0], q[-1][1], w * rng.uniform(.5, .95))
        if rng.random() < .75:
            k = b + rng.uniform(.03, .07)
            x, y = cx + math.cos(t) * k, cy + math.sin(t) * k
            if max(abs(x - .5), abs(y - .5)) < .46:
                p.disc(x, y, w * rng.uniform(.25, .6))


def drops(p, n, r0, r1, a=.1, b=.46, v=255):
    for _ in range(n):
        t, k = rng.random() * 6.28, rng.uniform(a, b)
        p.disc(.5 + math.cos(t) * k, .5 + math.sin(t) * k, rng.uniform(r0, r1), v)


def thick(s, wide=9, rough=.25, soft=1.6):
    """Маска → толщина: край на 0.5, внутри до 1."""
    e = blur(s, soft)
    t = np.clip(blur(s, wide) * 1.15 + field(N, .05, .05) * rough * .35 + field(N, .012, .012) * rough * .25, .12, 1)
    return np.clip(.5 + (e - .5) * np.where(e > .5, .25 + .75 * t, 1), 0, 1)


def flat(c):
    return np.repeat(np.repeat(rgb(c)[None, None], N, 0), N, 1)


def lay(a, c, k):
    return a * (1 - k[..., None]) + rgb(c) * k[..., None]


def rim(h, a=.5, b=.62):
    """Тёмная кромка высохшей лужи."""
    return smooth(a, a + .04, h) * (1 - smooth(a + .05, b + .06, h))


NO = np.zeros((N, N))


def liquid(p, c, dark, op, wide=9, rough=.3, rimk=.8, dirt=.5):
    h = thick(p.get(), wide, rough)
    r = rim(h)
    n = u01(field(N, .08, .08) + field(N, .02, .02) * .4)
    col = lay(lay(flat(c), dark, r * rimk), dark, n * .35 * dirt)
    return col, h, np.clip(op * (.8 + .3 * n) + r * (1 - op) * .8, 0, 1), NO


def wine():
    p = Pen()
    blob(p, .5, .5, .23, .22)
    splash(p, .5, .5, .23, 15)
    drops(p, 9, .006, .016, .32)
    return liquid(p, 0x7d1230, 0x43061a, .88)


def ring(p, cx, cy, r, w):
    """Кружок от чашки: местами толще, с разрывом."""
    a0 = rng.random() * 6.28
    ph = rng.random(3) * 6.28
    for i in range(420):
        t = i / 420 * 5.75 + a0
        k = .35 + .65 * abs(math.sin(t * .5 + ph[0])) + .2 * math.sin(t * 3 + ph[1])
        p.disc(cx + math.cos(t) * r, cy + math.sin(t) * r, w * max(k, .3) / 2)


def coffee():
    a, b = Pen(), Pen()
    ring(a, .43, .45, .27, .05)
    ring(a, .60, .60, .27, .028)
    blob(a, .78, .28, .05, .2)
    drops(a, 7, .006, .017, .30)
    b.disc(.43, .45, .265)
    blob(b, .60, .72, .13, .3)
    s, f = a.get(), b.get()
    h = np.maximum(thick(s, 4, .3), .5 + (blur(f, 1.5) - .5) * .32)
    n = u01(field(N, .07, .07))
    k = blur(s, 1)
    return lay(flat(0x7a4a22), 0x3a1d0b, k * .85 + n * .15), h, np.clip(.26 + n * .16 + k * .7, 0, 1), NO


def tea():
    p, q, g = Pen(), Pen(), Pen()
    blob(p, .47, .53, .36, .16, sx=1.05, sy=.86)
    blob(q, .47, .53, .25, .3, sx=1.05, sy=.86)
    # пакетик с ниткой и ярлычком
    c, s = math.cos(-.35), math.sin(-.35)
    R = lambda x, y: (.44 + x * c - y * s, .52 + x * s + y * c)
    g.poly([R(-.10, -.12), R(-.03, -.155), R(.05, -.15), R(.115, -.11), R(.12, .13), R(-.115, .125)])
    g.line([R(.01, -.15), R(.06, -.22), R(.16, -.21), R(.20, -.29), R(.27, -.30)], .007)
    t = Pen()
    t.poly([(.70, .10), (.83, .13), (.80, .26), (.67, .22)])
    h = thick(p.get(), 14, .3)
    i = thick(q.get(), 9, .4)
    r = np.maximum(rim(h), rim(i) * .7)
    n = u01(field(N, .09, .09))
    bag, tag = blur(g.get(), .7), blur(t.get(), .7)
    col = lay(lay(flat(0xc07a2c), 0x6e3a10, r * .8), 0x8a4c18, n * .3)
    leaf = smooth(.2, 1.4, field(N, .012, .012))
    col = lay(col, 0xd9b27a, bag)
    col = lay(col, 0x6a3f1c, bag * (leaf * .75) * smooth(.25, .6, blur(g.get(), 5)))
    col = lay(lay(col, 0xf2ead6, tag), 0xc4271f, tag * (np.abs(Y - .18 - (X - .75) * .2) < .025))
    return col, np.maximum.reduce([h, .5 + (blur(g.get(), 1.4) - .5) * .95, .5 + (blur(t.get(), 1.4) - .5) * .95]), np.clip(.60 + r * .4 + n * .1 + bag + tag, 0, 1), NO


def beet():
    p, q = Pen(), Pen()
    blob(p, .5, .52, .30, .3, sx=1.1, sy=.8)
    splash(p, .5, .52, .28, 7, .43, .02)
    for _ in range(46):
        t, k = rng.random() * 6.28, abs(rng.normal(0, .17))
        x, y, a, L = .5 + math.cos(t) * k * 1.15, .52 + math.sin(t) * k * .85, rng.random() * 3.14, rng.uniform(.04, .085)
        m = (x + math.cos(a) * L / 2, y + math.sin(a) * L / 2 + rng.normal(0, .012))
        q.line([(x, y), m, (x + math.cos(a) * L, y + math.sin(a) * L)], rng.uniform(.013, .022), int(rng.uniform(150, 255)))
    s = q.get()
    c, h, o, z = liquid(p, 0xb01c66, 0x6d0c3c, .74)
    k = smooth(.2, .5, s)
    col = lay(c, 0x8e1050, k)
    col = lay(col, 0xe0549a, k * smooth(.75, 1, s))
    return col, np.maximum(h, .5 + (smooth(.1, .7, blur(s, .8)) - .5) * .95), np.maximum(o, k), z


def mayo():
    p = Pen()
    q = [(.14 + .72 * t, .5 + .17 * math.sin(t * 15.5) * (1 - .3 * t)) for t in np.linspace(0, 1, 90)]
    for i, (x, y) in enumerate(q):
        p.disc(x, y, .040 + .012 * math.sin(i * .9) + .02 * (i == 0))
    blob(p, .80, .70, .085, .2)
    drops(p, 5, .012, .026, .3, .42)
    h = thick(p.get(), 5, .15, 2.2)
    return lay(flat(0xf8ebc4), 0xc9a860, (1 - smooth(.52, .82, h)) * .75), h, NO + 1, NO


def ketchup():
    p = Pen()
    blob(p, .36, .44, .17, .2)
    # мазок пальцем
    for i in range(60):
        t = i / 60
        p.disc(.38 + t * .46, .46 + t * .16 + .02 * math.sin(t * 9), .10 * (1 - t) ** .7 + .012)
    drops(p, 9, .012, .034, .3, .44)
    s = p.get()
    streak = field(N, .22, .008) * smooth(.45, .7, X)
    h = np.clip(thick(s, 7, .2, 2) - np.clip(streak, 0, 2) * .10 * (s > .5), 0, 1)
    return lay(lay(flat(0xd32413), 0x8c0f06, 1 - smooth(.55, .9, h)), 0xff6a4a, smooth(.93, 1, h) * .15), h, NO + .97, NO


def champagne():
    p, q = Pen(), Pen()
    blob(p, .5, .5, .34, .24)
    splash(p, .5, .5, .32, 9, .45, .022)
    for _ in range(95):
        t, k, r = rng.random() * 6.28, rng.random() ** .5 * .33, rng.uniform(.007, .024)
        x, y = .5 + math.cos(t) * k, .5 + math.sin(t) * k
        q.disc(x, y, r)
        q.disc(x, y, r * .68, 60)
    h = thick(p.get(), 12, .25)
    b = q.get() * smooth(.5, .56, h)
    r = rim(h)
    return lay(lay(flat(0xe0b03a), 0x8f6414, r * .8), 0xfffbe6, b * .95), np.clip(h + b * .06, 0, 1), np.clip(.62 + r * .35 + b * .4, 0, 1), NO


def grease():
    p = Pen()
    blob(p, .42, .55, .22, .3)
    for x, y, r in ((.70, .38, .10), (.66, .66, .075), (.28, .28, .07), (.52, .24, .05), (.82, .58, .04), (.20, .72, .05)):
        blob(p, x, y, r, .12)
    drops(p, 26, .006, .02, .12, .46)
    h = thick(p.get(), 6, .2, 2)
    r = rim(h, .5, .6)
    return lay(flat(0xb8811c), 0x6b450a, r * .9), h, np.clip(.62 + r * .35, 0, 1), NO


def sole(p, q, boot):
    """Подошва носком вверх; q — протектор."""
    f = lambda t: float(np.interp(t, [0, .015, .05, .11, .2, .32, .5, .62, .76, .88, .95, .985, 1], [.0, .055, .095, .128, .15, .152, .112, .094, .108, .108, .088, .05, 0]))
    L = [(.5 - f(t) * (1.05 if t < .5 else .9) + .012 * math.sin(t * 5), .06 + t * .88) for t in np.linspace(0, 1, 60)]
    R = [(.5 + f(t) * (.95 if t < .5 else .9) + .012 * math.sin(t * 5), .06 + t * .88) for t in np.linspace(1, 0, 60)]
    p.poly(L + R)
    q.d.rectangle((0, 0, SS, SS), fill=255)
    if boot:
        for i in range(13):
            y = .08 + i * .07
            q.line([(.32, y + .035), (.5, y), (.68, y + .035)], .020, 0)
    else:
        for i in range(24):
            q.line([(.3, .07 + i * .038), (.7, .07 + i * .038)], .013, 0)
        q.disc(.5, .28, .062, 255)
        q.disc(.5, .28, .045, 0)
        q.disc(.5, .28, .026, 255)
    q.d.rectangle((0, .60 * SS, SS, .655 * SS), fill=0)


def footprint(boot=False):
    p, q = Pen(), Pen()
    sole(p, q, boot)
    s = p.get() * q.get()
    n = u01(field(N, .07, .07) + field(N, .012, .012) * .7)
    s = s * smooth(.08, .34, n)
    h = thick(s, 4, .5, 1.2)
    return lay(flat(0x5d5042), 0x352b22, n * .6), h, np.clip(.62 + n * .3, 0, 1), NO


def handprint():
    p = Pen()
    blob(p, .5, .66, .175, .07, sx=1, sy=1.02)
    for x0, y0, x1, y1, w in ((.385, .55, .30, .22, .084), (.47, .52, .445, .12, .09), (.555, .52, .59, .14, .086), (.63, .56, .72, .24, .074), (.36, .72, .17, .52, .09)):
        for a, b in ((0, .36), (.43, .70), (.77, 1)):
            p.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], w)
    s = p.get()
    fine = np.sin((np.hypot(X - .5, (Y - .75) * .8) + field(N, .12, .12) * .012) * 300) * .5 + .5
    n = u01(field(N, .06, .06))
    s = s * (1 - .55 * smooth(.6, 1, fine) * smooth(.3, .8, n))
    for a in (((.36, .63), (.46, .66), (.58, .60)), ((.37, .72), (.50, .73), (.62, .66)), ((.42, .58), (.40, .70), (.46, .82))):
        q = Pen()
        q.line(a, .007)
        s = s * (1 - .7 * q.get())
    return lay(flat(0x6b3a1e), 0x3d1d0c, n * .6), thick(s, 4, .3, 1.1), np.clip(.72 + n * .25, 0, 1), NO


PARTY = (0xe23a2e, 0xf4bd2c, 0x2f7fd0, 0x3fa85a, 0xe766a8, 0xf6f2e6, 0x8a52c0)


def scatter(n, make, colors, spread=.2, dark=.25, spark=0.):
    """Россыпь: каждый кусочек своего цвета. Цвет заливается с запасом, край даёт толщина."""
    col = Image.new('RGB', (SS, SS), tuple(int(v) for v in (rgb(colors[0]) * 255)))
    c, m = ImageDraw.Draw(col), Pen()
    big = Pen()
    for i in range(n):
        x, y = np.clip(.5 + rng.normal(0, spread, 2), .05, .95)
        a, k = rng.random() * 6.28, colors[rng.integers(len(colors))]
        pts, wide = make(x, y, a)
        shade = 1 - dark * rng.random()
        c.polygon([(u * SS, v * SS) for u, v in wide], fill=tuple(int(v * 255 * shade) for v in rgb(k)))
        m.poly(pts)
        big.poly(pts, 255 if rng.random() < .5 else 200)
    a = np.asarray(col.resize((N, N), Image.BOX), float) / 255
    s = m.get()
    h = np.clip(.5 + (blur(s, .8) - .5) * .96, 0, 1)
    return a, h, NO + 1, s * spark


def quad(x, y, a, w, h):
    c, s = math.cos(a), math.sin(a)
    return [(x + u * c - v * s, y + u * s + v * c) for u, v in ((-w, -h), (w, -h), (w, h), (-w, h))]


def ngon(x, y, r, n=14, wob=0.):
    a0 = rng.random() * 6.28
    return [(x + math.cos(a0 + i / n * 6.283) * r * (1 + wob * rng.uniform(-1, 1)), y + math.sin(a0 + i / n * 6.283) * r * (1 + wob * rng.uniform(-1, 1))) for i in range(n)]


def confetti():
    def one(x, y, a):
        if rng.random() < .6:
            r = rng.uniform(.013, .019)
            return ngon(x, y, r), ngon(x, y, r * 1.35)
        w, h = rng.uniform(.011, .017), rng.uniform(.018, .030)
        return quad(x, y, a, w, h), quad(x, y, a, w * 1.3, h * 1.3)
    return scatter(130, one, PARTY, .2)


def streamer():
    """Серпантин кольцами и немного кружков."""
    a, h, o, z = scatter(34, lambda x, y, t: (ngon(x, y, .015), ngon(x, y, .02)), PARTY, .22)
    for k, (cx, cy, r, c) in enumerate(((.36, .42, .15, 0xe23a2e), (.62, .58, .17, 0xf4bd2c), (.6, .3, .1, 0x2f7fd0))):
        p, q = Pen(), Pen()
        pts = [(cx + math.cos(t) * r * (.45 + t * .035) + t * .008, cy + math.sin(t) * r * (.45 + t * .035)) for t in np.linspace(0, 15, 150)]
        p.line(pts, .017)
        q.line(pts, .026)
        a = lay(a, c, smooth(.3, .6, q.get()))
        h = np.maximum(h, np.clip(.5 + (blur(p.get(), .8) - .5) * .96, 0, 1))
    return a, h, o, z


def glitter():
    def one(x, y, a):
        r = rng.uniform(.004, .0105)
        return ngon(x, y, r, 6), ngon(x, y, r * 1.6, 6)
    return scatter(620, one, (0xf7cf5a, 0xfff0b8, 0xe88ac0, 0xc9d6e6, 0xf7cf5a, 0x74c7e8), .17, .15, 1.)


def crumbs():
    def one(x, y, a):
        r = rng.uniform(.006, .026) * (1 if rng.random() < .75 else 1.25)
        return ngon(x, y, r, 8, .28), ngon(x, y, r * 1.5, 8)
    a, h, o, z = scatter(150, one, (0xd9a45a, 0xc48a42, 0xe9c98c, 0xa9682c, 0xf0dcae), .165, .3)
    return np.clip(a * (1 + field(N, .008, .008)[..., None] * .10), 0, 1), h, o, z


def wax():
    p, q = Pen(), Pen()
    blob(p, .46, .5, .20, .18)
    for x, y, r in ((.70, .36, .07), (.74, .60, .055), (.62, .74, .075), (.24, .32, .05), (.30, .74, .06), (.55, .21, .035), (.84, .46, .03)):
        blob(p, x, y, r, .08)
        blob(q, x, y, r * .6, .08)
    blob(q, .44, .48, .12, .2)
    h = np.clip(thick(p.get(), 4, .05, 2.6), 0, 1)
    k = blur(q.get(), 3)
    return lay(lay(flat(0x2f8f7c), 0x1c5f55, 1 - smooth(.55, .8, h)), 0x63c0aa, k * .8), np.clip(h - .10 + k * .12 * (h > .6), 0, 1) * (h > .6) + h * (h <= .6), NO + 1, NO


def kiss():
    x, y = (X - .5) / .36, (Y - .5) / .36
    ax = np.abs(x)
    w = np.sqrt(np.clip(1 - ax ** 1.7, 0, 1))
    up = -.60 * w * (1 - .30 * np.exp(-(x / .16) ** 2) + .10 * np.exp(-((ax - .34) / .2) ** 2))
    lo = .66 * w * (1 - .1 * ax)
    mid = .035 + .05 * np.cos(x * 5) * (1 - ax)
    top = smooth(-.02, .04, y - up) * smooth(-.01, .05, mid - .05 * (1 - ax) - y)
    bot = smooth(-.02, .04, lo - y) * smooth(-.01, .05, y - mid - .05 * (1 - ax))
    s = np.where(ax < 1, np.maximum(top, bot), 0)
    crease = np.sin((x * (1 - .35 * np.abs(y)) + field(N, .1, .1) * .02) * 44 + np.sign(y) * 1.3)
    n = u01(field(N, .03, .06))
    s = s * (1 - .8 * smooth(.55, .95, crease * .5 + .5) * smooth(.1, .5, np.abs(y - mid)) * (.5 + .5 * n))
    return lay(flat(0xd3174a), 0x8f0a30, n * .5), thick(blur(s, .6), 3, .3, 1.), np.clip(.80 + n * .2, 0, 1), NO


def slush():
    p, q = Pen(), Pen()
    blob(p, .5, .5, .36, .26)
    drops(p, 8, .012, .03, .36, .45)
    for _ in range(26):
        t, k = rng.random() * 6.28, rng.random() ** .6 * .3
        blob(q, .5 + math.cos(t) * k, .5 + math.sin(t) * k, rng.uniform(.018, .055), .35, v=int(rng.uniform(170, 255)))
    h = thick(p.get(), 14, .3)
    s = q.get() * smooth(.5, .55, h)
    grit = smooth(2.1, 2.5, field(N, .006, .006)) * smooth(.5, .55, h)
    r = rim(h)
    col = lay(lay(flat(0x6c6355), 0x4c443a, r * .8), 0xeef3f6, smooth(.2, .7, s) * .95)
    return lay(col, 0x2e2821, grit), np.clip(np.where(s > .1, .70 + blur(s, 2) * .28, np.minimum(h, .74)), 0, 1), np.clip(.55 + r * .35 + s + grit, 0, 1), NO


def marker():
    """Рожица с усами — когда текста нет."""
    p = Pen()
    circ = lambda x, y, r, a=0, b=6.4: [(x + math.cos(t) * r, y + math.sin(t) * r) for t in np.linspace(a, b, 60)]
    p.line(circ(.5, .5, .34), .026)
    p.line(circ(.38, .42, .045), .022)
    p.line(circ(.62, .42, .045), .022)
    p.line(circ(.5, .54, .2, .5, 2.64), .026)
    for s in (-1, 1):
        p.line([(.5, .56), (.5 + s * .09, .53), (.5 + s * .17, .56), (.5 + s * .22, .50)], .026)
    p.poly([(.36, .20), (.64, .20), (.60, .02), (.42, .04)])
    s = p.get() * (1 - .25 * smooth(1, 2, field(N, .1, .004)))
    return flat(0x1d2f8a), np.clip(.5 + (blur(s, .9) - .5) * .9, 0, 1), NO + .92, NO


def soot():
    d = np.hypot(X - .5, (Y - .5) * 1.1)
    a = np.arctan2(Y - .5, X - .5)
    n = field(N, .10, .10) * .5 + field(N, .03, .03) * .3 + field(N, .008, .008) * .2
    lick = sum(np.sin(a * k + ph) * w for k, ph, w in ((5, 1, .02), (9, 2.2, .018), (14, .4, .012)))
    k = np.clip(1 - (d + lick) / .44, 0, 1)
    h = np.clip(.5 + (k - .10) * .9 + n * .05 * (k > .02), 0, 1) * (k > 0) + 0
    return lay(flat(0x2a2320), 0x0d0b0a, smooth(.2, .7, k)), blur(h, 1), np.clip(k ** .75 * 1.5 + n * .08, 0, .96), NO


def drips():
    p = Pen()
    for x, l, w in ((.36, .30, .017), (.45, .44, .022), (.53, .24, .014), (.60, .37, .019), (.68, .17, .012)):
        p.line([(x + rng.normal(0, .003), .42 + l * t) for t in np.linspace(0, 1, 5)], w)
        p.disc(x, .42 + l, w * .85)
    h = thick(p.get(), 3, .1)
    return flat(0x808080), h, NO + 1, NO


def glass():
    p = Pen()
    ring(p, .5, .5, .33, .034)
    blob(p, .72, .74, .04, .2)
    drops(p, 6, .006, .016, .05, .3)
    c, h, o, z = liquid(p, 0x86143a, 0x43061a, .85, 4)
    return c, h, o, z


ORDER = [wine, coffee, tea, beet, mayo, ketchup, champagne, grease, footprint, handprint, confetti, wax, kiss, slush, marker, glitter, soot, crumbs,
         drips, glass, lambda: footprint(True), streamer]
if __name__ == '__main__':
    C, H = np.zeros((ROWS * N, COLS * N, 3)), np.zeros((ROWS * N, COLS * N, 3))
    edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y))
    for i, f in enumerate(ORDER):
        c, h, o, z = f()
        h = h * smooth(.006, .03, edge)
        at = (slice(i // COLS * N, (i // COLS + 1) * N), slice(i % COLS * N, (i % COLS + 1) * N))
        C[at], H[at] = np.clip(c, 0, 1), np.stack([h, o, z], -1)
    save('stains', C, 84)
    save('stains_h', H, 90)
    # лист для глаз
    k = smooth(.48, .54, H[..., 0]) * H[..., 1]
    bg = np.ones_like(C) * .82
    Image.fromarray((np.clip(bg * (1 - k[..., None]) + C * k[..., None], 0, 1) * 255).astype('uint8')).save(__file__ + '/../../../qa/tmp/art-stains.png')
