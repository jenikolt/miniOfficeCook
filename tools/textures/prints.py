"""Картинки генератора → webp: python tools/textures/prints.py <папка с PNG>. Надписи набраны шрифтом игры, не моделью."""
import os
import sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, ROOT = sys.argv[1], os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'assets', 'textures')
FILES = os.path.join(ROOT, 'node_modules', '@fontsource')
CREAM, RED, INK, MINT = (246, 238, 220), (190, 34, 28), (38, 40, 46), (60, 104, 92)
CACHE = {}


def font(fam, part, weight, size):
    """Шрифт разбит на кириллицу и латиницу с цифрами: PIL нужен ttf."""
    p = os.path.join(SRC, f'{fam}-{part}{weight}.ttf')
    if not os.path.exists(p):
        t = TTFont(os.path.join(FILES, fam, 'files', f'{fam}-{part}-{weight}-normal.woff2'))
        t.flavor = None
        t.save(p)
    return CACHE.setdefault((p, size), ImageFont.truetype(p, size))


def text(im, xy, s, size, fill, weight=700, track=0, fam='golos-text'):
    """Строка по центру xy; лёгкая неровность краски, как у печати."""
    mask = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(mask)
    fonts = [font(fam, 'cyrillic' if 'Ѐ' <= c <= 'ӿ' else 'latin', weight, size) for c in s]
    w = [f.getlength(c) + track for c, f in zip(s, fonts)]
    x = xy[0] - (sum(w) - track) / 2
    for c, f, k in zip(s, fonts, w):
        d.text((x, xy[1]), c, fill=255, font=f, anchor='ls')
        x += k
    noise = Image.effect_noise(im.size, 60).point(lambda v: 255 if v > 60 else 220)
    im.paste(fill, mask=ImageChops.multiply(mask, noise))


def save(im, name, size, q=80):
    im = im.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name + '.webp')
    im.save(p, quality=q, method=6)
    print(name, im.size, os.path.getsize(p) // 1024, 'КБ')


def load(name):
    p = os.path.join(SRC, name + '.png')
    return Image.open(p).convert('RGB') if os.path.exists(p) else None


def view_city():
    save(load('view_city'), 'view_city', (1024, 683), 78)


def poster():
    a = load('poster').resize((1024, 1536), Image.LANCZOS)
    text(a, (512, 175), 'СЪЕЛ ЧУЖОЕ —', 84, CREAM, fam='rubik-mono-one', weight=400)
    text(a, (512, 300), 'ПРИЗНАЙСЯ!', 104, RED, fam='rubik-mono-one', weight=400)
    save(a, 'poster', (512, 768))


def calendar():
    """Перекидной календарь: картина сверху, сетка декабря 2016 снизу (1 декабря — четверг), пружина."""
    k = Image.new('RGB', (1024, 1536), CREAM)
    k.paste(load('calendar').resize((1080, 720), Image.LANCZOS).crop((28, 0, 1052, 720)), (0, 70))
    d = ImageDraw.Draw(k)
    for x in range(40, 1024, 48):
        d.ellipse((x - 9, 22, x + 9, 40), fill=(70, 70, 66))
        d.rounded_rectangle((x - 5, -10, x + 5, 34), 5, fill=(150, 152, 150))
    text(k, (512, 930), 'ДЕКАБРЬ 2016', 82, RED, fam='rubik-mono-one', weight=400)
    for i, s in enumerate(['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС']):
        text(k, (116 + i * 132, 1030), s, 56, RED if i > 4 else MINT)
    d.line((60, 1052, 964, 1052), fill=MINT, width=5)
    for n in range(1, 32):
        q = n + 2
        text(k, (116 + q % 7 * 132, 1134 + q // 7 * 92), str(n), 78, RED if q % 7 > 4 else INK)
    # пятница 30-го обведена красным от руки, дважды
    x, y = 116 + 4 * 132, 1134 + 4 * 92 - 28
    for a, b in ((62, 54), (68, 50)):
        d.ellipse((x - a, y - b, x + a, y + b), outline=RED, width=7)
    save(k, 'calendar', (512, 768))


def photo():
    p = load('photo').resize((1200, 800), Image.LANCZOS)
    k = Image.new('RGB', (1280, 960), (247, 245, 238))
    k.paste(p, (40, 40))
    save(k, 'photo', (512, 384))


for f in (view_city, calendar, poster, photo):
    if load(f.__name__):
        f()
