# p_cast_c.py — новенький (игрок), Зина, Серёга.

@model('people')
def you(p):
    """Новенький: голубая рубашка с закатанными рукавами, бейдж на зелёной ленте, бежевые брюки, открытое лицо."""
    hem = .5
    b, c = p_torso(p, 'shirtBlue', [(lambda V: hem - V[:, 1], 'cork'), (p_band(.488, .512), 'leather')], 840, .98, extra=lambda c: c.push(lambda X, Y, Z: .006 * np.clip((Y - .512) / .004, 0, 1)), seed=41, fold=.0034)
    p_collar(b, c, 'shirtBlue'); b.tube('shirtBlue', [(.012, y, p_z(c, .012, y) + .001) for y in np.linspace(.53, .905, 8)], .004, 4)
    p_buttons(b, c, 'white', (.56, .64), .0, .006); p_badge(b, c, 'plasticGreen')
    p_legs(p, 'cork', 'white', 'white', .96, (200, 330), seed=42, lace='plasticGreen')
    p_arms(p, b, 'shirtBlue', None, 'skin', .98, (200, 190, 230), short=.755, seed=43)
    h, k = p_head(b, 'skin', 'hairBrown', 'short', 1152, .98, nose=.95, brow=1.05, brow_y=.004, smile=.014, mouth_w=.036, eye=1.12, iris='choc', cheeks=1.0, ears=1.05, part=-.05,
        lumps=[((.035, .128, .075), (.075, .036, .05), -16)])
    p_warp(p, 1.42, 1.0, 1.1, .97, .96, 1.02, 1.0)

@model('people')
def zina(p):
    """Зина: крепкая, бирюзовый халат, красная косынка в горох, жёлтые перчатки, фартук с карманом."""
    ap = lambda V: np.minimum(np.minimum(.72 - V[:, 1], V[:, 1] - .38), V[:, 2] - .03)
    b, c = p_torso(p, 'robeTeal', [(ap, 'ivory'), (p_band(.612, .645), 'ivory')], 979, 1.14, .04, .036, 1.12, extra=lambda c: (c.ell((0, .5, 0), (.168, .06, .13), .05), c.push(p_thick(ap, .006))), seed=46, fold=.003)
    p_collar(b, c, 'ivory', 24, .074, .95, .022, .03, .036); p_buttons(b, c, 'white', (.75, .82, .88), 0, .009)
    p_decal(b, c, 'robeTeal', 0, .55, .14, .065, .009, nx=6); p_decal(b, c, 'plasticYellow', .04, .583, .045, .03, .013, ny=1)
    p_skirt(p, 'robeTeal', .24, 1.14, .7, 1.05)
    p_legs(p, 'dressPlum', 'plasticBlue', 'white', .98, (150, 300), seed=47, lace=None, k=.98)
    p_arms(p, b, 'robeTeal', 'plasticYellow', 'skin', 1.22, (200, 190, 270), seed=48)
    h, k = p_head(b, 'skin', 'hairBrown', 'crop', 1008, 1.08, nose=1.05, brow=1.1, brow_y=.0, female=True, lip='foodMeat', mouth_w=.036, smile=.014, eye=1.02, cheeks=1.7, hat=.03)
    p_kerchief(h, 'knitRed')
    p_warp(p, 1.3, 1.0, 1.1, 1.06, 1.04, 1.04, .98)

@model('people')
def serega(p):
    """Серёга: легенда. Кожаная куртка с мехом, вязаная шапка, щетина, рюкзак на плече."""
    hem = .49; j = p_jacket(hem, .74, .02, .3)
    b, c = p_torso(p, 'ivory', [(lambda V: hem - V[:, 1], 'denim'), (j, 'leather'), (p_band(hem, hem + .035), 'choc')], 1050, 1.1, .01, extra=lambda c: (c.ell((0, .54, 0), (.158, .05, .122), .04), c.push(p_thick(j, .012))), seed=51, fold=.0038)
    P = [(math.sin(a) * .098, .925 - .035 * math.cos(a), math.cos(a) * .1 - .008) for a in np.linspace(.42, 2 * PI - .42, 15)]
    k = P_Clay((-.2, .8, -.2), (.2, 1.05, .2), .0062); k.chain(P, .034, .01, 1); k.push(lambda X, Y, Z: .005 * p_wave((X, Y, Z), 130, 3)); k.build(b, 'fur', 460)
    b.tube('brass', [(.02, y, p_z(c, .02, y) + .003) for y in np.linspace(.53, .76, 6)], .004, 4)
    for s in (-1, 1): p_decal(b, c, 'leather', s * .092, .6, .07, .055, .008); p_decal(b, c, 'leather', s * .09, .8, .062, .018, .008, ny=1)
    p_legs(p, 'denim', 'choc', 'rubber', 1.04, (200, 330), seed=52, lace='cork')
    p_arms(p, b, 'leather', None, 'skin', 1.14, (200, 190, 230), cuff='choc', seed=53)
    # рюкзак
    b.box('knitGreen', .21, .27, .11, .01, .6, -.205, r=.035, seg=2); b.box('knitGreen', .15, .12, .04, .01, .615, -.268, r=.016)
    for s in (-1, 1): b.tube('cork', p_ring_path(c, [(s * .085, .62, -.15), (s * .1, .8, -.15), (s * .098, .93, -.02), (s * .1, .86, .11), (s * .118, .72, .12), (s * .13, .62, .02)], 4, .008), .011, 5, .45)
    h, k = p_head(b, 'skin', 'hairDark', 'short', 1008, 1.08, .008, nose=1.2, brow=1.45, brow_y=-.002, smile=.016, mouth_w=.038, eye=.98, beard=.004, hat=.04)
    p_beanie(h, 'suitGrey', .034, -12)
    p_warp(p, 1.48, 1.04, 1.14, 1.06, 1.0, 1.07, .97)
