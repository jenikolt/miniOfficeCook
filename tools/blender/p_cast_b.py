# p_cast_b.py — продажник, дизайнер, юрист, стажёр.

@model('people')
def sales(p):
    """Продажник: лощёный, ярко-синий приталенный костюм, розовый галстук, зализанный чуб, гарнитура."""
    j = p_jacket(.445, .72, .01, .36)
    b, c = p_torso(p, 'shirtWhite', [(lambda V: .5 - V[:, 1], 'plasticBlue'), (j, 'plasticBlue')], 979, .99, extra=lambda c: (c.ell((0, .47, 0), (.142, .045, .1), .04), c.push(p_thick(j, .009))), seed=21, fold=.0018)
    p_collar(b, c, 'shirtWhite', 20, .068, .95, .024, .024, .026); p_lapels(b, c, 'plasticBlue', .725, .36, .01, .04); p_tie(b, c, 'foodPink', .69, .021)
    p_buttons(b, c, 'white', (.62, .68), .02); p_decal(b, c, 'foodPink', .08, .8, .036, .016, .012, ny=1, rz=8)
    p_legs(p, 'plasticBlue', 'leather', 'leather', .94, (200, 330), seed=22, lace=None, k=.96)
    p_arms(p, b, 'plasticBlue', None, 'skin', .98, (200, 190, 230), cuff='shirtWhite', seed=23)
    f, _ = p_arm_of(b, 'L'); W = np.array(P_JNT['wr'])
    f.lathe('brass', [(.034, -.008), (.043, -.007), (.043, .007), (.034, .008)], W[0], W[1] - .006, W[2], 12)
    h, k = p_head(b, 'skin', 'hairDark', 'slick', 1080, 1.02, .01, nose=1.0, brow=1.15, brow_y=.004, brow_tilt=.004, smile=.016, mouth_w=.04, eye=1.0, vol=.012, lumps=[((.012, .135, .085), (.085, .034, .05), -8)])
    p_headset(h)
    p_warp(p, 1.52, 1.03, 1.16, 1.02, .95, 1.06, .95)

@model('people')
def design(p):
    """Дизайнер-веган: пышная копна кудрей набок, круглые очки, горчичный свитшот-мешок, полосатый шарф, широкие штаны."""
    hem = .455
    b, c = p_torso(p, 'knitMustard', [(lambda V: hem - V[:, 1], 'dressPlum')], 840, .98, extra=lambda c: (c.ell((0, .505, 0), (.16, .055, .125), .05), c.push(lambda X, Y, Z: .009 * np.clip((Y - hem) / .004, 0, 1))), seed=26, fold=.004)
    p_scarf(b, 'robeTeal', 'white', tail=((.05, .9, .125), (.064, .82, .165), (.07, .7, .178), (.072, .6, .18)))
    p_legs(p, 'dressPlum', 'plasticYellow', 'white', 1.12, (200, 330), seed=27, lace='white')
    p_arms(p, b, 'knitMustard', None, 'skinDark', 1.06, (200, 190, 230), seed=28)
    R = random.Random(5); L = []
    for i in range(17):   # кудри шапкой со сдвигом влево
        t, u = i * 2.4, (i + .5) / 17
        y = 1 - .95 * u; r = math.sqrt(max(0, 1 - y * y)); a = np.array((.135 * r * math.cos(t) + .03, .075 + .135 * y, -.03 + .115 * r * math.sin(t)))
        if a[2] > .06 and a[1] < .11: continue
        L.append((a, (R.uniform(.046, .06),) * 3, 0))
    h, k = p_head(b, 'skinDark', 'hairDark', 'short', 1440, .92, nose=1.0, brow=1.0, brow_y=.006, smile=.01, mouth_w=.032, eye=1.1, lumps=L)
    p_specs(h, k, 'brass', None, .04, -.002, 1, 1, .0042)
    h.ball('brass', .009, *p_q(-.166, -.045, .0), seg=7, n=5)
    p_warp(p, 1.4, .98, 1.1, .94, .95, 1.03, .98)

@model('people')
def law(p):
    """Юрист: длинный и худой, чёрный костюм, узкий галстук, залысина, кожаный портфель в левой руке."""
    j = p_jacket(.42, .7, .01, .3)
    b, c = p_torso(p, 'shirtWhite', [(lambda V: .5 - V[:, 1], 'black'), (j, 'black')], 979, .9, extra=lambda c: (c.ell((0, .46, 0), (.13, .05, .095), .04), c.push(p_thick(j, .009))), seed=31, fold=.0022)
    p_collar(b, c, 'shirtWhite', 18, .066, .95, .024, .02, .024); p_lapels(b, c, 'black', .705, .3, .01, .03); p_tie(b, c, 'dressPlum', .64, .015)
    p_buttons(b, c, 'grey', (.58, .65), .018, .006)
    p_legs(p, 'black', 'leather', 'black', .86, (200, 330), seed=32, lace=None, k=.95)
    p_arms(p, b, 'black', None, 'skinPale', .86, (200, 190, 230), cuff='shirtWhite', seed=33)
    f, q = p_arm_of(b, 'L'); P = f.node('case', *q)
    with P.at(q[0], q[1] - .012, q[2]):
        P.box('leather', .062, .2, .29, 0, -.235, 0, r=.012, top=(.75, .97)); P.box('leather', .07, .1, .294, .0, -.13, 0, r=.01, top=(.7, .98))
        P.tube('leather', bend([(0, -.035, -.05), (0, .004, -.044), (0, .004, .044), (0, -.035, .05)], .02), .009, 6)
        for s in (-1, 1): P.box('brass', .012, .026, .02, .036, -.128, s * .08, r=.003)
    h, k = p_head(b, 'skinPale', 'hairBrown', 'bald', 1008, .82, .022, nose=1.3, brow=1.0, brow_y=.008, brow_tilt=-.004, smile=.0, mouth_w=.026, eye=.88, cheeks=.2)
    p_warp(p, 1.62, 1.18, 1.32, .84, .86, 1.05, .93)

@model('people')
def intern(p):
    """Стажёр: тощий, в оранжевой толстовке на три размера больше, вихры, рюкзачные глаза."""
    hem = .4
    def ext(c):
        c.ell((0, .47, .0), (.17, .08, .135), .05).ell((0, .62, .02), (.16, .12, .12), .05)
        c.push(lambda X, Y, Z: .01 * np.clip((Y - hem) / .004, 0, 1) + .002 * np.sin(np.arctan2(X, Z) * 40) * (Y > hem) * (Y < hem + .04))
    b, c = p_torso(p, 'foodOrange', [(lambda V: hem - V[:, 1], 'denim')], 909, 1.04, extra=ext, seed=36, fold=.005)
    p_hood(b, 'foodOrange', 'suitGrey'); p_decal(b, c, 'foodOrange', 0, .54, .2, .085, .01, nx=8, taper=.72); p_decal(b, c, 'white', 0, .73, .075, .05, .003, nx=5)
    for s in (-1, 1): b.tube('white', p_ring_path(c, [(s * .03, .9, .12), (s * .034, .84, .15), (s * .032, .78, .16)], 4, .004), [.0048, .0048], 4)
    p_legs(p, 'denim', 'knitRed', 'white', .8, (200, 330), seed=37, lace='white', k=1.02)
    p_arms(p, b, 'foodOrange', None, 'skinPale', 1.12, (200, 190, 230), seed=38)
    h, k = p_head(b, 'skinPale', 'hairBrown', 'short', 1152, .88, nose=.85, brow=.8, brow_y=.008, brow_tilt=.006, smile=.006, mouth_w=.026, eye=1.22, cheeks=.5, ears=1.35, vol=.016,
        lumps=[((.03, .14, .06), (.05, .03, .045), -20), ((-.04, .145, .03), (.045, .034, .05), 24), ((.0, .165, -.04), (.03, .042, .03), 14), ((.05, .15, -.05), (.03, .036, .03), -30)])
    p_warp(p, 1.44, 1.0, 1.22, .86, .9, 1.0, 1.02)
