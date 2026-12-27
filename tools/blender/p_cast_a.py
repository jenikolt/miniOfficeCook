# p_cast_a.py — директор, бухгалтер, сисадмин, hr. Узлы общие (p_body.py), пропорции разводит p_warp. Цвета части материалов
# игра подменяет персонажу своими (src/entities/looks.ts), здесь важно лишь, что это разные материалы.

@model('people')
def boss(p):
    """Директор: осанистый, живот вперёд, тёмно-синий костюм-тройка, красный галстук, седые усы."""
    j = p_jacket(.44, .77, .016, .42); vest = lambda V: np.minimum(np.minimum(V[:, 1] - .5, .84 - V[:, 1]), np.where(V[:, 2] > 0, .1, -.1) - .35 * np.maximum(V[:, 1] - .8, 0))
    def ext(c):
        c.ell((0, .47, .004), (.15, .05, .115), .04); c.push(p_thick(j, .009))
    b, c = p_torso(p, 'shirtWhite', [(lambda V: .5 - V[:, 1], 'suit'), (vest, 'suitGrey'), (j, 'suit')], 1050, 1.1, .065, extra=ext, seed=2)
    p_collar(b, c, 'shirtWhite', 20, .07, .95, .02, .02, .026); p_lapels(b, c, 'suit', .775, .42, .016, .042); p_tie(b, c, 'knitRed', .7)
    p_buttons(b, c, 'brass', (.55, .62, .69)); p_decal(b, c, 'white', .084, .808, .036, .012, .012, ny=1, rz=6)
    P = p_ring_path(c, [(.0, .66, .2), (.03, .62, .2), (.062, .648, .2)], 5, .004); b.tube('brass', P, [.003, .003], 4)
    p_legs(p, 'suit', 'black', 'black', 1.08, (200, 330), seed=3, lace=None)
    p_arms(p, b, 'suit', None, 'skin', 1.12, (200, 190, 230), cuff='shirtWhite', seed=4)
    h, k = p_head(b, 'skin', 'hairGrey', 'slick', 1080, 1.12, .006, nose=1.3, brow=1.75, brow_y=.002, brow_tilt=-.003, smile=.006, mouth_w=.028, eye=.95)
    p_mustache(h, k, 'hairGrey', .078, .022, -.052, .006, 220)
    p_warp(p, 1.42, 1.04, 1.12, 1.08, 1.05, 1.06, .98)

@model('people')
def buh(p):
    """Бухгалтер: строгая, пучок с карандашом, очки на цепочке, зелёный кардиган, серая юбка."""
    j = p_jacket(.47, .8, .02, .3)
    b, c = p_torso(p, 'ivory', [(lambda V: .5 - V[:, 1], 'suitGrey'), (j, 'knitGreen')], 979, .95, .008, .016, 1.08, extra=lambda c: (c.ell((0, .5, 0), (.148, .04, .108), .04), c.push(p_thick(j, .009)), c.push(lambda X, Y, Z: .001 * np.sin(np.arctan2(X, Z) * 60))), seed=6, fold=.002)
    p_collar(b, c, 'ivory', 14, .066, .95, .02, .012, .03); p_buttons(b, c, 'brass', (.54, .61, .68, .75), .034, .008)
    b.ball('dressPlum', .013, 0, .918, p_z(c, 0, .918) + .006, sz=.6, seg=8, n=5)
    p_skirt(p, 'suitGrey', .2, .98, .55, 1.03)
    p_legs(p, 'skinPale', 'black', 'black', .8, (150, 300), seed=7, lace=None, k=.88)
    p_arms(p, b, 'knitGreen', None, 'skinPale', .9, (200, 190, 230), cuff='ivory', seed=8)
    h, k = p_head(b, 'skinPale', 'hairBrown', 'bun', 1080, .92, .004, nose=.95, brow=.85, brow_y=.004, brow_tilt=-.006, female=True, lip='knitRed', mouth_w=.024, smile=.002, eye=1.0, cheeks=.6, lumps=[((0, .148, -.09), (.066, .058, .06), 0)])
    p_specs(h, k, 'dressPlum', None, .036, -.006, 1.12, .8, .0052, 'brass')
    h.rod('plasticYellow', p_q(-.09, .19, -.1), p_q(.085, .125, -.075), .0065, seg=6); h.rod('foodPink', p_q(.085, .125, -.075), p_q(.099, .12, -.073), .007, seg=6)
    p_warp(p, 1.34, 1.0, 1.05, .95, .95, 1.02, .97)

@model('people')
def admin(p):
    """Сисадмин: рыжая борода лопатой, хвост, растянутый свитер с оленьим узором."""
    hem = .47
    def ext(c):
        c.ell((0, .51, .0), (.158, .05, .122), .04)
        c.push(lambda X, Y, Z: .009 * np.clip((Y - hem) / .004, 0, 1) + .0022 * np.sin(np.arctan2(X, Z) * 44) * (Y > hem) * (Y < hem + .045))
    b, c = p_torso(p, 'suitGrey', [(lambda V: hem - V[:, 1], 'denim'), (p_band(.692, .706), 'white'), (p_band(.72, .772), 'knitRed'), (p_band(.786, .8), 'white')], 1050, 1.08, .045, extra=ext, collar='suitGrey', seed=11, fold=.0034)
    for x in (-.108, -.054, 0, .054, .108): p_decal(b, c, 'white', x, .746, .024, .024, .003, rz=45, nx=1, ny=1)
    p_legs(p, 'denim', 'plasticBlack', 'white', 1.04, (200, 330), seed=12, lace='white')
    p_arms(p, b, 'suitGrey', None, 'skin', 1.08, (200, 190, 230), cuff='white', seed=13)
    h, k = p_head(b, 'skin', 'hairRed', 'slick', 1224, 1.05, .012, nose=1.15, brow=1.5, brow_tilt=.002, beard=.024, smile=.006, mouth_w=.026, eye=.92, lumps=[((0, .03, -.165), (.03, .034, .03), 0), ((0, -.05, -.19), (.028, .075, .026), 0)])
    h.lathe('dark', [(.024, -.006), (.027, 0), (.024, .006)], *p_q(0, .01, -.178), 10, 'z')
    p_mustache(h, k, 'hairRed', .06, .016, -.056, .022)
    p_specs(h, k, 'dark', None, .035, -.002, 1.1, .86, .0056, p=3)
    f, q = p_arm_of(b, 'L'); W = np.array(P_JNT['wr'])
    f.lathe('plasticBlack', [(.043, -.01), (.049, -.008), (.049, .008), (.043, .01)], W[0], W[1] + .004, W[2], 12)
    p_warp(p, 1.36, 1.04, 1.1, 1.06, 1.05, 1.05, 1.0)

@model('people')
def hr(p):
    """HR: бодрая, красное платье с белым поясом, светлое каре, крупные серьги, планшет-папка не нужна — руки в деле."""
    b, c = p_torso(p, 'knitRed', [(p_band(.548, .582), 'white')], 840, .9, 0, .018, 1.04, extra=lambda c: c.push(lambda X, Y, Z: .005 * ((Y > .548) & (Y < .582))), seed=16, fold=.0018)
    p_decal(b, c, 'brass', 0, .565, .034, .03, .008, ny=1, nx=2)
    P = p_ring_path(c, [(math.sin(a) * .08, .915 - .03 * math.cos(a), math.cos(a) * .1) for a in np.linspace(-2.2, 2.2, 9)], 3, .004)
    for i in range(0, len(P), 2): b.ball('white', .0115, *P[i], seg=6, n=4)
    p_skirt(p, 'knitRed', .27, .96, 2.6, 1.0, .1, 'white')
    p_legs(p, 'skin', 'knitRed', 'white', .8, (150, 300), seed=17, lace=None, k=.88)
    p_arms(p, b, 'knitRed', None, 'skin', .86, (200, 190, 230), short=.765, seed=18)
    h, k = p_head(b, 'skin', 'hairBlond', 'bob', 1368, .94, nose=.8, brow=.7, brow_y=.006, female=True, lip='knitRed', mouth_w=.036, smile=.017, eye=1.18, iris='plasticBlue', cheeks=1.3, brow_hair='hairBrown')
    for s in (-1, 1): h.ball('plasticYellow', .02, *p_q(s * .176, -.075, .045), sz=.4, sx=.4, seg=9, n=6)
    p_warp(p, 1.46, 1.0, 1.08, .93, .93, 1.0, 1.0)
