"""Le palais au bout de l'allée, puis les arbres et la lanterne. Rendu en couches de lumière que le site mélange en direct.
   python palais.py facade|arbres|reflets [qualité]"""
from formes import *
import OpenEXR, sys
from PIL import Image
OUT = '/root/lab/plaques'; os.makedirs(OUT, exist_ok=True); Q = float(sys.argv[2]) if len(sys.argv) > 2 else 1
P = lambda g, m, M=None, lot='mur': poser(g, m, M, lot)
FEUX = []   # (position, cible|None, watts, couleur, rayon, groupe, genre)
def feu(p, w, c='#ffb469', r=.15, g='or', cible=None, genre='POINT', angle=80): FEUX.append((p, cible, w, c, r, g, genre, angle))
def palais():
    r = random.Random(5); LA, JA = 5.0, 3.9
    def cadre(la, lb, h, ja, y, m, ep=.16, lob=0, M=None): P(plaque(rect(-lb/2, 0, lb/2, h), [arc(la, ja, lob)], ep, .012), m, (M or Matrix()) @ T(0, y, 0))
    # massif central
    cadre(LA, 13, 11.6, JA, .9, 'gres', 3.4); [P(boite(13.4, 3.8, .2, .04), 'pierre', T(0, .9, z)) for z in (.1, 10.1, 11.6)]
    cadre(LA+.6, 11.0, 9.7, JA, -.84, 'pierre', .16); cadre(LA+.5, 9.6, 9.0, JA, -.94, 'stuc', .16); cadre(LA+1.1, 8.0, 8.3, JA, -1.02, 'stuc', .16, 11); cadre(LA+.42, 7.2, 7.8, JA, -1.0, 'zellige', .14)
    P(tube([(a, -1.12, b) for a, b in arc(LA+.52, JA)], .10, 8, 0), 'pierre'); P(tube([(a, -1.16, b) for a, b in arc(LA+1.15, JA, 11)], .055, 8, 0), 'orfin')
    for x in (-5.55, 5.55, -4.75, 4.75): P(boite(.18, .2, 9.7 if abs(x) > 5 else 9.0, .03), 'pierre', T(x, -.98, (9.7 if abs(x) > 5 else 9.0)/2))
    for i in range(19): P(plaque(arc(.44, .3), [[(a, b+.05) for a, b in arc(.29, .24)]], .1, .008), 'blanc', T(-4.95+i*.55, -1.0, 9.12))
    muqarnas(-6.5, 6.5, -.84, 10.25, .42, 3, m='pierre'); merlons(-6.6, 6.6, -.75, 11.7, 'gres', .94, .7)
    for s in (-1, 1):
        for x in (3.25, 3.85): colonne(s*x, -1.45, 4.4, .16)
        P(boite(1.5, .8, .2, .02), 'stuc', T(s*3.55, -1.35, 4.62)); P(boite(1.6, .9, .1, .02), 'pierre', T(s*3.55, -1.35, 4.78))
        # l'intérieur de la porte
        P(boite(.3, 9, 8, .02), 'stuc', T(s*3.1, 5, 4)); P(plaque(rect(-.9, 0, .9, 3.6), [arc(1.2, 1.8, 7)], .16, .01), 'stuc', T(s*1.95, 8.2, 0)); 
        # ailes : arcades à colonnes, galerie éclairée derrière
        M = T(s*13.3, 1.6, 0); tr = [[(q*4.1+a, b+.02) for a, b in arc(2.7, 2.7)] for q in (-1, 0, 1)]; P(plaque(rect(-6.8, 0, 6.8, 7.0), tr, 1.4, .03), 'gres', M); P(boite(13.6, .2, 7, 0), 'creme', M @ T(0, 3.2, 3.5)); P(boite(13.8, 1.8, .18, .03), 'pierre', M @ T(0, 0, 6.2)); P(boite(13.8, 1.8, .2, .03), 'pierre', M @ T(0, 0, 7.0)); dans(M, merlons, -6.8, 6.8, 0, 7.1, 'gres', .94, .9)
        for q in (-1, 0, 1):
            P(plaque(rect(-1.8, 0, 1.8, 5.75), [arc(2.75, 2.7, 9)], .1, .01), 'stuc', M @ T(q*4.1, -.74, 0)); P(tube([(q*4.1+a, -.82, b) for a, b in arc(2.8, 2.7)], .06, 8, 0), 'pierre', M); P(plaque(rect(-1.0, 0, 1.0, 3.3), [arc(1.5, 1.6, 0)], .1, .01), 'zellige', M @ T(q*4.1, 3.05, 0)); dans(M, lanterne, q*4.1, .9, 2.9, 1.25, 1.5, 0); X = s*13.3+q*4.1; feu((X, 2.6, 3.2), 260, r=.2); feu((X, -1.6, .3), 330, '#ffa552', .1, cible=(X, .6, 4.6), genre='SPOT', angle=95); feu((X+2.05, -.9, .25), 260, '#ffa04c', .08, cible=(X+2.05, .75, 5), genre='SPOT', angle=70)
        for q in (-2, -1, 1, 2): dans(M, colonne, (q-.5*(1 if q > 0 else -1))*4.1, -1.05, 3.0, .15)
        # éclairage rasant du massif
        for x, w in ((1.7, 700), (4.4, 1700), (6.0, 1700)): feu((s*x, -3.7, .5), w, '#ffa04c', .12, cible=(s*x*.98, -.9, 6.5), genre='SPOT', angle=70)
        lanterne(s*4.2, -2.6, 0, 1.9, 0, 0); feu((s*4.2, -2.6, .75), 60, '#ffb066', .2)
    P(boite(6.6, 7, .3, 0), 'cedre', T(0, 6, 9.2)); P(boite(6.6, .3, 9.4, 0), 'creme', T(0, 8.6, 4.6)); P(plaque(rect(-3.1, 0, 3.1, 7.6), [arc(2.6, 2.8, 9)], .2, .01), 'stuc', T(0, 8.3, 0)); P(boite(3, .1, 6, 0), 'zellige', T(0, 8.45, 3)); lanterne(0, 1.6, 4.5, 2.3, 1.6, 0); feu((0, 1.6, 5.0), 420, '#ffae5e', .35); feu((0, 5.5, 3), 520, '#ff9f4a', .4); feu((0, 3.2, .3), 260, '#ffa04c', .2, cible=(0, 6, 8), genre='SPOT', angle=120)
    for k in range(4): P(boite(15-k*.9, 2.6-k*.5, .13, .015), 'marbre', T(0, -1.9+k*.25, .06+k*.12))
    P(boite(60, 60, .1, 0), 'marbre', T(0, -29.9, -.05), 'sol')
    for i in range(5): feu(((i-2)*1.15, -4.2, 1.3), 260, '#ffffff', .35, 'flammes')
    feu((0, -9, 1.0), 900, '#ffb068', 1.5); feu((0, -34, 30), 26000, '#ffffff', 5, 'ciel'); feu((-14, -10, 26), 7000, '#ffffff', 4, 'ciel'); feu((14, -10, 26), 7000, '#ffffff', 4, 'ciel')
def monte(noms):
    for lot in list(LOTS): objet(lot, LOTS[lot])
    vl = bpy.context.view_layer
    for n in noms: vl.lightgroups.add(name=n)
    for p, cible, w, c, r_, g, genre, ang in FEUX:
        l = bpy.data.lights.new('f', genre); l.energy = w; l.color = lin(c); l.shadow_soft_size = r_
        if genre == 'SPOT': l.spot_size = math.radians(ang); l.spot_blend = .9
        o = bpy.data.objects.new('f', l); o.location = p; o.lightgroup = g
        if cible: o.rotation_euler = (Vector(cible)-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.collection.objects.link(o)
    for n in ('lampe', 'verrou'):   # la lueur des lanternes, plus douce que dans l'autre site
        if n in MAT: MAT[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 9
def passe(nom, l, h, spp, noms, monde='or', prof=False):
    """une image débruitée par groupe de lumière."""
    q = min(1, Q); S = rendu(max(6, int(spp*Q)), int(l*q), int(h*q)); S.cycles.adaptive_threshold = .04; S.render.film_transparent = True; S.cycles.max_bounces = 4; S.cycles.diffuse_bounces = 3; vl = bpy.context.view_layer; vl.use_pass_z = prof
    S.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; S.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth = '16'; r = {}; W = bpy.context.scene.world.node_tree.nodes['Background'].inputs[1]; k0 = W.default_value
    lum = [m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'] for n, m in MAT.items() if n in ('lampe', 'verrou')]; e0 = [x.default_value for x in lum]
    for n in noms:
        for o in bpy.data.objects:
            if o.type == 'LIGHT': o.hide_render = o.lightgroup != n
        W.default_value = k0 if n == monde else 0
        for x, e in zip(lum, e0): x.default_value = e if n == monde else 0
        S.render.filepath = f'/tmp/{nom}-{n}.exr'; bpy.ops.render.render(write_still=True); fe = OpenEXR.File(S.render.filepath); c = {k: v for p in fe.parts for k, v in p.channels.items()}
        k = next(x for x in c if 'Combined' in x and '_' not in x.split('Combined')[-1]); a = np.asarray(c[k].pixels, 'f'); r[n] = a[..., :3]; r['alpha'] = a[..., 3]
        if prof: k = next(x for x in c if 'Depth' in x or x.endswith('.Z')); z = np.asarray(c[k].pixels, 'f'); r['z'] = np.minimum(z if z.ndim == 2 else z[..., 0], 6e4)
    return r
code = lambda a, k: (np.clip(a*k, 0, 1)**.5*255+.5).astype('u1')   # racine : le site relève au carré
def cam(pos, l, dx=0, dz=0, ortho=None):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); c.location = pos; c.rotation_euler = (pi/2, 0, 0); c.data.shift_x = dx; c.data.shift_y = dz; c.data.sensor_width = 36; bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    if ortho: c.data.type = 'ORTHO'; c.data.ortho_scale = ortho
    else: c.data.lens = 36*l
    return c
if __name__ == '__main__':
    quoi = sys.argv[1]; debut(); SPEC['zellige']['c'] = '#cfe0ff'
    if quoi == 'facade':
        palais(); monte(['or', 'flammes', 'ciel']); ciel(uni='#2a4cae', force=.10)
        # fenêtre x de -16 à 16, z de -0,4 à 13,6 sur le plan y = 0, vue de 27 m
        cam((0, -27, 1.55), 27/32, 0, (6.6-1.55)/32); r = passe('facade', 2400, 1050, 56, ['or', 'flammes', 'ciel'], prof=True); print({k: (v.shape, float(np.percentile(v, 99.5))) for k, v in r.items()})
        np.savez_compressed('/root/lab/facade.npz', **{k: v.astype('f2') for k, v in r.items()})

    if quoi == 'arbres':
        def sujet(nom, f, l, h, larg, z0, spp=40):
            debut(); FEUX.clear(); f(); monte(['or', 'ciel']); ciel(uni='#2a4cae', force=.16); c = cam((0, -30, z0+larg*h/l/2), 1, ortho=max(larg, larg*h/l)); r = passe(nom, l, h, spp, ['or', 'ciel']); np.savez_compressed(f'/root/lab/{nom}.npz', **{k: v.astype('f2') for k, v in r.items()}); print(nom, [float(np.percentile(r[k], 99)) for k in ('or', 'ciel')])
        def base(w=300, x=1.0, z=.1, ang=70, haut=7):
            feu((x, -1.9, z), w, '#ffab5c', .12, cible=(0, 0, haut*.75), genre='SPOT', angle=ang); feu((-x*1.1, -1.6, z), w*.6, '#ffab5c', .12, cible=(0, 0, haut), genre='SPOT', angle=ang); feu((0, -12, 16), 5200, '#ffffff', 3, 'ciel'); feu((-9, -6, 13), 1800, '#ffffff', 3, 'ciel')
        def pa(): palmier(0, 0, 7.2, 4); base(4200, 1.0, .1, 75, 8)
        def pb(): palmier(0, 0, 5.4, 11); base(3300, .9, .1, 80, 6)
        def ol():
            r = random.Random(3); oranger(0, 0, 3.4, 7, fruits=False); [oranger(x, .2, 2.9, g, fruits=False) for x, g in ((-.75, 5), (.8, 9))]; base(1100, .7, .1, 95, 3)
        def la(): lanterne(0, 0, 0, 1, 0, 0, fin=True); feu((0, 0, .32), 14, '#ffb066', .04); feu((0, -3, 2), 40, '#ffd9a0', 1); feu((0, -5, 5), 700, '#ffffff', 2, 'ciel')
        def haie():
            [buisson(x, r_, .15, .55, 40+i, 'feuille', 700) for i, (x, r_) in enumerate((k*.42, (k % 2)*.2) for k in range(-6, 7))]; [feu((x, -1.4, .1), 260, '#ffab5c', .1, cible=(x, 0, .8), genre='SPOT', angle=100) for x in (-2, 0, 2)]; feu((0, -8, 9), 1600, '#ffffff', 3, 'ciel')
        sujet('palma', pa, 700, 1000, 7.4, 0); sujet('palmb', pb, 700, 820, 7.4, 0); sujet('olivier', ol, 620, 620, 4.4, 0); sujet('lant', la, 260, 460, .55, -.01, 60); sujet('haie', haie, 760, 260, 5.4, 0)
