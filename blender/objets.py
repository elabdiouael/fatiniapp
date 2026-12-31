"""Lettres d'or, emblème et accessoires de Zeffelys. python objets.py lettres|embleme|camera|drone|poteau|canon|robot|bec|cube|fumi|anneau [voir]"""
from forge import *
import json
def peinture():
    mat('P', '#081238', .4, .18, coat=1); mat('O', '#efb64e', 1, .18); mat('C', '#dfe3ea', 1, .12); mat('N', '#090b12', .3, .4); mat('S', '#0b0c12', 0, .6); mat('W', '#0a1230', .9, .04); mat('L', '#fff6e2', 0, .1, e=8); mat('D', '#5fe3d0', 0, .2, e=5); mat('R', '#ff3b5c', 0, .3, e=4); mat('B', '#f3ead6', .1, .3, coat=.6); mat('A', '#ff6f91', .2, .25, coat=1); mat('T', '#5fe3d0', .2, .25, coat=1); mat('M', '#b89cff', .2, .25, coat=1); mat('V', '#a51635', 0, .8)
def etoile(r0, r1, n, h=.01): a = np.linspace(0, 2*pi, 2*n, False)+pi/2; return [(math.cos(t)*(r0 if i % 2 == 0 else r1), math.sin(t)*(r0 if i % 2 == 0 else r1)) for i, t in enumerate(a)]
def prisme(P, y0, y1, bis=.004):
    """contour (x, z) extrudé selon y, arêtes adoucies."""
    n = len(P); v = np.array([(a, y0, b) for a, b in P]+[(a, y1, b) for a, b in P]); f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)]
    return modifie(orienter((v, f)), ('BEVEL', dict(width=bis, segments=2, limit_method='ANGLE', angle_limit=.6)))
def lettres():
    from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont
    F = '/root/lab/site/node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-standard-'; place = []
    for ligne, (txt, st) in enumerate((('L’art des entrées', 'normal'), ('d’exception', 'italic'))):
        f = TTFont(F+st+'.woff2'); ax = {a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes}; f = instantiateVariableFont(f, {'wght': 620, **({'opsz': 15} if 'opsz' in ax else {})}); f.flavor = None; ttf = f'/tmp/bm-{st}.ttf'; f.save(ttf); police = bpy.data.fonts.load(ttf); cm = f.getBestCmap(); hm = f['hmtx']; u = f['head'].unitsPerEm; x = 0; pos = []
        for ch in txt: pos.append(x); x += (hm[cm[ord(ch)]][0]/u if ch != ' ' else .22)-.012
        for i, ch in enumerate(txt):
            if ch == ' ': continue
            c = bpy.data.curves.new('t', 'FONT'); c.font = police; c.body = ch; c.size = 1; c.extrude = .055; c.bevel_depth = .011; c.bevel_resolution = 1; c.offset = -.004; c.resolution_u = 5; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); v, fa = tables(me); bpy.data.objects.remove(o)
            v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); m = (v[:, 0].min()+v[:, 0].max())/2; v[:, 0] -= m; pose(f'l{ligne}_{i:02d}', 'O', orienter((v, fa))); place.append([ligne, round(pos[i]+m-x/2, 4)])
    print('PLACES', json.dumps(place)); return .5
def couronne(z, r=.30, h=.26, nd='couronne', n=8):
    A = np.linspace(0, 2*pi, 16*n, False); R = []
    for v_ in np.linspace(0, 1, 9): R.append([((r+.10*r*v_*2.2*(.4+.6*v_))*math.cos(a), (r+.10*r*v_*2.2*(.4+.6*v_))*math.sin(a), z+v_*h*(.34+.66*abs(math.cos(a*n/2))**2.6)) for a in A])
    pose(nd, 'O', modifie(grille(np.array(R), True, False), ('SOLIDIFY', dict(thickness=.022, offset=0)), ('BEVEL', dict(width=.004, segments=1))))
    pose(nd, 'O', tour([(r-.022, z-.012), (r+.030, z-.012), (r+.036, z+.004), (r+.030, z+.022), (r-.022, z+.022)], 72, 'z')); pose(nd, 'O', tour([(r+.0, z+.070), (r+.036, z+.070), (r+.040, z+.080), (r+.036, z+.092), (r, z+.092)], 72, 'z'))
    for k in range(n):
        a = 2*pi*k/n; rr = r*1.22; pose(nd, 'O', bille(rr*math.cos(a), rr*math.sin(a), z+h+.022, .032, n=12)); c, s = math.cos(a), math.sin(a)
        pose(nd, ['A', 'D2', 'L2', 'D2'][k % 4], bille((r+.034)*c, (r+.034)*s, z+.046, .020, n=8)); b = a+pi/n; pose(nd, 'B', bille((r+.034)*math.cos(b), (r+.034)*math.sin(b), z+.046, .013, n=8))
def embleme():
    from fontTools.svgLib.path import parse_path; from fontTools.pens.recordingPen import RecordingPen
    p = RecordingPen(); parse_path('M64 50H142V54L85 131Q112 139 128 124L139 108 143 109 139 138H57V134L114 55H94Q76 56 69 73L65 72Z', p); P = []
    for op, a in p.value:
        if op in ('moveTo', 'lineTo'): P.append(a[0])
        elif op == 'qCurveTo': q0, q1, q2 = P[-1], a[0], a[-1]; P += [tuple((1-t)**2*q0[i]+2*t*(1-t)*q1[i]+t*t*q2[i] for i in (0, 1)) for t in np.linspace(0, 1, 9)[1:]]
    P = [((x-100)/80, (138-y)/80) for x, y in P]; P = [q for i, q in enumerate(P) if i == 0 or math.dist(q, P[i-1]) > 1e-4]; P = P[:-1] if math.dist(P[0], P[-1]) < 1e-3 else P
    pose('z', 'O', prisme(P, -.10, .10, .018)); mat('D2', '#5fe3d0', .1, .05, coat=1); mat('L2', '#e8edff', .1, .03, coat=1); couronne(1.26, .40, .32); return .8
def camera():
    pose('corps', 'P', bloc(0, .10, .36, .20, .46, .30, .035)); pose('corps', 'O', bloc(0, .10, .505, .206, .466, .012, .004, 1)); pose('corps', 'O', bloc(0, .10, .215, .206, .466, .012, .004, 1)); pose('corps', 'N', bloc(.106, .14, .36, .02, .28, .20, .008)); pose('corps', 'O', bloc(-.106, .06, .36, .012, .20, .16, .02)); pose('corps', 'N', bloc(-.112, .06, .36, .012, .16, .12, .015))
    for r, y0, y1, m in ((.085, -.13, -.18, 'O'), (.075, -.18, -.27, 'N'), (.081, -.205, -.215, 'O'), (.086, -.225, -.245, 'N'), (.092, -.27, -.36, 'P'), (.097, -.355, -.372, 'O'), (.108, -.372, -.40, 'N')): pose('corps', m, tour([(0, y0), (r, y0), (r, y1), (0, y1)], 48, 'y', (0, 0, .36)))
    pose('corps', 'W', tour([(0, -.415), (.03, -.413), (.06, -.408), (.085, -.401), (.085, -.395), (0, -.395)], 48, 'y', (0, 0, .36))); pose('corps', 'O', tour([(.086, -.40), (.100, -.40), (.104, -.408), (.100, -.414), (.088, -.412)], 48, 'y', (0, 0, .36)))
    v = np.array([(sx*(.13 if y > -.4 else .20), y, .36+sz*(.11 if y > -.4 else .155)) for y in (-.39, -.50) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); pose('corps', 'N', modifie((v, [(i, (i+1) % 4, (i+1) % 4+4, i+4) for i in range(4)]), ('SOLIDIFY', dict(thickness=.008, offset=0)), ('BEVEL', dict(width=.003, segments=1))), False)
    for nd, y, r in (('bobine1', -.02, .155), ('bobine2', .27, .155)):
        z = .67; [pose(nd, 'O', modifie(prisme_y(r, z, y, s*.030), ('BEVEL', dict(width=.003, segments=1, limit_method='ANGLE')))) for s in (-1, 1)]; pose(nd, 'N', tour([(0, -.026), (r*.80, -.026), (r*.80, .026), (0, .026)], 40, 'x', (0, y, z))); pose(nd, 'O', tour([(0, -.05), (.026, -.05), (.03, -.04), (.03, .04), (.026, .05), (0, .05)], 24, 'x', (0, y, z)))
        pose('corps', 'O', tube([(0, y, .50), (0, y, z-.12)], .013, 10, 1)) if 0 else pose('corps', 'N', bloc(0, y, .545, .05, .06, .09, .01))
    pose('corps', 'N', tube([(.09, .30, .44), (.16, .38, .46), (.16, .46, .46)], [.022, .026, .034], 14, 5)); pose('corps', 'R', bille(-.06, -.135, .475, .012, n=10)); [pose('corps', 'C', tube([(s*.05, .34, .19), (s*.05, -.44, .19)], .009, 10, 1)) for s in (-1, 1)]
    pose('corps', 'O', tour([(0, 0), (.06, 0), (.07, .02), (.05, .05), (.03, .11), (.045, .15), (.07, .19), (0, .20)], 32, 'z', (0, .08, 0))); return .12
def prisme_y(r, z, y, x, n=5):
    """joue de bobine : disque percé de fenêtres, dans le plan (y, z)."""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .004; L = [[(math.cos(a)*r, math.sin(a)*r) for a in np.linspace(0, 2*pi, 64, False)]]
    for k in range(n):
        a0 = 2*pi*k/n+.16; a1 = 2*pi*(k+1)/n-.16; L.append([(math.cos(a)*r*.86, math.sin(a)*r*.86) for a in np.linspace(a0, a1, 10)]+[(math.cos(a)*r*.34, math.sin(a)*r*.34) for a in np.linspace(a1-.05, a0+.05, 6)])
    for P in L:
        s = cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u = True
        for p, (a, b) in zip(s.points, P): p.co = (a, b, 0, 1)
    o = bpy.data.objects.new('p', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); v, f = tables(bpy.data.meshes.new_from_object(o)); bpy.data.objects.remove(o); return np.stack([v[:, 2]+x, v[:, 0]+y, v[:, 1]+z], 1), f
def drone():
    corps = coque([(-.24, [(0, .035), (.02, .033), (.035, .01), (.02, -.02), (0, -.022)]), (-.17, [(0, .065), (.05, .06), (.075, .015), (.045, -.035), (0, -.038)]), (0, [(0, .085), (.065, .078), (.10, .02), (.06, -.04), (0, -.045)]), (.16, [(0, .07), (.05, .062), (.075, .015), (.045, -.035), (0, -.038)]), (.23, [(0, .04), (.02, .036), (.035, .01), (.02, -.02), (0, -.022)])], 6, 5); pose('corps', 'P', corps); b = bvh(corps)
    for s in (-1, 1): pose('corps', 'O', decalque(bande([(s*.012, -.21), (s*.045, -.08), (s*.045, .08), (s*.012, .20)], .004), b, 'z', dec=.001, ep=.004))
    pose('corps', 'O', decalque([(x*.028, y*.028) for x, y in etoile(1, .5, 4)], b, 'z', dec=.001, ep=.005, pas=.01))
    for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        X, Y = sx*.27, sy*.23; pose('corps', 'P', tube([(sx*.06, sy*.09, .02), (sx*.17, sy*.17, .035), (X, Y, .045)], [.026, .017, .020], 14, 5)); pose('corps', 'O', tour([(0, .02), (.030, .02), (.034, .03), (.034, .065), (.026, .08), (0, .085)], 28, 'z', (X, Y, 0))); pose('corps', 'D' if sy < 0 else 'R', bille(X, Y, .012, .014, n=10))
        for j in range(2):
            s = 1 if j else -1; L = []
            for t in np.linspace(0, 1, 9): w = .020*(1-.55*t)*(.55+1.4*t*(1-t)); tw = math.radians(20-14*t); x = s*(.012+.150*t); L.append([(X+x, Y+c*w*math.cos(tw)*s, .098+c*w*math.sin(tw)) for c in (-1, 1)])
            pose(f'helice{k}', 'O', modifie(grille(np.array(L), False, False), ('SOLIDIFY', dict(thickness=.003, offset=0))))
        pose(f'helice{k}', 'N', tour([(0, .083), (.014, .083), (.012, .106), (0, .110)], 16, 'z', (X, Y, 0)))
    for s in (-1, 1): pose('corps', 'N', tube([(s*.05, -.08, -.03), (s*.10, -.09, -.12), (s*.105, 0, -.125), (s*.10, .10, -.12), (s*.05, .09, -.03)], .006, 8, 5))
    pose('oeil', 'N', bille(0, -.15, -.065, .042, n=16)); pose('oeil', 'O', tour([(.018, -.045), (.028, -.045), (.028, -.032), (.018, -.032)], 28, 'y', (0, -.15, -.065))); pose('oeil', 'W', bille(0, -.185, -.065, .019, n=12)); return .15
def poteau():
    pose('p', 'O', tour([(0, 0), (.165, 0), (.172, .012), (.165, .026), (.12, .034), (.112, .05), (.06, .062), (.034, .09), (.026, .13), (0, .13)], 56, 'z')); L = []
    for t in np.linspace(0, 1, 60): a = np.linspace(0, 2*pi, 48, False); q = min(1, min(t, 1-t)*14); r = .021*(1+.16*q*np.cos(6*(a+t*4.2))); L.append(np.stack([r*np.cos(a), r*np.sin(a), np.full(48, .13+.66*t)], 1))
    pose('p', 'O', grille(np.array(L), True, False)); pose('p', 'O', tour([(0, .78), (.03, .78), (.044, .80), (.030, .82), (.030, .85), (.050, .87), (.050, .885), (.026, .90), (0, .90)], 40, 'z')); pose('p', 'P', bille(0, 0, .945, .052, n=22)); pose('p', 'O', tour([(.050, .94), (.056, .945), (.050, .95)], 40, 'z')); [pose('p', 'C', tube([(s*.045, 0, .855), (s*.07, 0, .845), (s*.075, 0, .825)], .006, 8, 4)) for s in (-1, 1)]; couronne(.985, .036, .05, 'p', 6) if 0 else pose('p', 'O', bille(0, 0, 1.008, .014, n=12)); return .2
def canon():
    pr = catmull([(0, .30), (.11, .28), (.135, .18), (.125, .05), (.105, -.15), (.098, -.35), (.12, -.47), (.175, -.55), (.18, -.565), (.165, -.565), (.09, -.44), (.08, -.2), (0, -.18)], 5); pose('tube', 'P', tour([tuple(p) for p in pr], 56, 'y')); [pose('tube', 'O', tour([(r-.004, y), (r+.008, y+.004), (r+.008, y+.02), (r-.004, y+.024)], 56, 'y')) for r, y in ((.131, .10), (.112, -.09), (.101, -.33), (.178, -.575))]; pose('tube', 'O', bille(0, .335, 0, .05, n=16))
    for k in range(10): a = 2*pi*k/10; pose('tube', ['A', 'T', 'O', 'M'][k % 4], bille(.121*math.cos(a), -.02, .121*math.sin(a), .017, n=10))
    for s in (-1, 1):
        c = (s*.19, .02, -.12); pose('roue', 'O', tour([(.20, -.018), (.225, -.022), (.225, .022), (.20, .018)], 60, 'x', c)); pose('roue', 'O', tour([(0, -.035), (.035, -.03), (.035, .03), (0, .035)], 24, 'x', c)); [pose('roue', 'P', tourne(tube([(s*.19, .02, -.09), (s*.19, .02, .085)], [.010, .014, .010], 10, 6), rot('X', 36*k), c)) for k in range(10)]
        pose('affut', 'P', prisme([(-.02, -.02), (.30, -.27), (.52, -.33), (.52, -.29), (.32, -.18), (.12, .06), (-.02, .06)], 0, .03, .006)[0][:, [1, 0, 2]]*[s, 1, 1]+[s*.135-(.015 if s > 0 else -.015), 0, 0] if 0 else bloc(s*.145, .17, -.14, .03, .50, .10, .02)[0], ) if 0 else pose('affut', 'P', tourne(bloc(s*.150, .17, -.12, .028, .56, .085, .02), rot('X', -24), (0, .02, -.12)))
    pose('affut', 'O', tour([(0, -.23), (.018, -.23), (.018, .23), (0, .23)], 20, 'x', (0, .02, -.12))); return .3
def robot():
    te = bloc(0, 0, 1.36, .34, .28, .27, .10, 5, sub=1); pose('tete', 'B', te); b = bvh(te); pose('tete', 'W', decalque([(-.125, 1.30), (-.10, 1.275), (.10, 1.275), (.125, 1.30), (.125, 1.42), (.10, 1.445), (-.10, 1.445), (-.125, 1.42)], b, dec=.002, ep=.006)); [pose('tete', 'O', tour([(0, -.02), (.05, -.02), (.056, 0), (.05, .02), (0, .02)], 28, 'x', (s*.185, 0, 1.36))) for s in (-1, 1)]; pose('tete', 'O', tube([(0, 0, 1.49), (0, 0, 1.58)], .008, 8, 1)); pose('tete', 'A', bille(0, 0, 1.60, .026, n=14)); [pose('tete', 'D', bille(s*.055, -.150, 1.375, .020, .008, .026, 12)) for s in (-1, 1)]; pose('tete', 'D', decalque(bande([(-.045, 1.318), (0, 1.305), (.045, 1.318)], .005), b, dec=.009, ep=.004, pas=.012))
    pose('tronc', 'N', tour([(0, 1.16), (.05, 1.16), (.06, 1.18), (.05, 1.22), (0, 1.23)], 24, 'z')); t = coque([(-.13, [(0, 1.10), (.08, 1.09), (.10, .98), (.07, .84), (0, .82)]), (-.10, [(0, 1.155), (.15, 1.14), (.19, .99), (.12, .77), (0, .75)]), (.10, [(0, 1.155), (.15, 1.14), (.19, .99), (.12, .77), (0, .75)]), (.13, [(0, 1.10), (.08, 1.09), (.10, .98), (.07, .84), (0, .82)])], 6, 5); pose('tronc', 'B', t); b = bvh(t); pose('tronc', 'P', decalque([(-.085, .93), (.085, .93), (.10, 1.06), (-.10, 1.06)], b, dec=.001, ep=.006)); [pose('tronc', m, decalque([(x, .95), (x+.018, .95), (x+.018, .95+h), (x, .95+h)], b, dec=.008, ep=.004, pas=.02)) for x, h, m in ((-.075, .05, 'A'), (-.047, .085, 'O2'), (-.019, .06, 'D'), (.009, .09, 'M2'), (.037, .045, 'A'), (.065, .07, 'D'))]; pose('tronc', 'O', tour([(.0, .73), (.10, .73), (.115, .745), (.10, .76), (0, .765)], 40, 'z'))
    for s, nd in ((-1, 'brasG'), (1, 'brasD')):
        X = s*.235; pose(nd, 'O', bille(X, 0, 1.07, .055, n=18)); pose(nd, 'B', tube([(X, 0, 1.05), (X+s*.03, 0, .90)], [.040, .046, .036], 16, 5)); pose(nd, 'O', bille(X+s*.033, 0, .88, .040, n=14)); pose(nd, 'B', tube([(X+s*.035, -.01, .87), (X+s*.03, -.04, .70)], [.036, .046, .042], 16, 5)); pose(nd, 'D', tour([(.044, 0), (.048, .006), (.044, .012)], 28, 'z', (X+s*.031, -.035, .72))); [pose(nd, 'N', tube([(X+s*.03+x, -.045, .69), (X+s*.03+x*1.7, -.055, .65), (X+s*.03+x*1.1, -.06, .62)], .013, 8, 4)) for x in (-.024, .024)]
    for s, nd in ((-1, 'jambeG'), (1, 'jambeD')): X = s*.085; pose(nd, 'O', bille(X, 0, .70, .05, n=16)); pose(nd, 'B', tube([(X, 0, .68), (X+s*.01, 0, .46)], [.045, .055, .042], 16, 5)); pose(nd, 'O', bille(X+s*.01, 0, .43, .042, n=14)); pose(nd, 'B', tube([(X+s*.01, 0, .41), (X+s*.012, 0, .14)], [.040, .058, .062], 16, 5)); pose(nd, 'P', bloc(X+s*.012, -.03, .06, .14, .24, .11, .04, 4)); pose(nd, 'D', bloc(X+s*.012, -.03, .008, .13, .22, .014, .005, 1))
    mat('O2', '#ffb347', 0, .3, e=4); mat('M2', '#b89cff', 0, .3, e=4); return .3
def bec():
    pose('b', 'O', tour([(0, 0), (.13, 0), (.14, .015), (.12, .04), (.06, .06), (.045, .12), (.05, .20), (.075, .26), (.10, .29), (.105, .30), (.09, .305), (.05, .26), (0, .24)], 48, 'z')); [pose('b', 'P', bille(.082*math.cos(a), .082*math.sin(a), .045, .014, n=10)) for a in np.linspace(0, 2*pi, 8, False)]; pose('b', 'O', tour([(.045, .15), (.062, .16), (.045, .17)], 40, 'z')); return .15
def cube():
    pose('c', 'P', bloc(0, 0, .11, .30, .30, .20, .025, 3)); pose('c', 'O', bloc(0, 0, .02, .32, .32, .03, .008, 2)); pose('c', 'O', bloc(0, 0, .205, .31, .31, .018, .006, 2)); pose('c', 'O', tour([(0, .21), (.075, .21), (.085, .225), (.07, .25), (.055, .235), (0, .225)], 44, 'z')); b = bvh(bloc(0, 0, .11, .30, .30, .20, .025, 3)); [pose('c', 'O', tourne(decalque([(x*.055, .115+z*.055) for x, z in etoile(1, .55, 8)], b, dec=.0, ep=.006, pas=.02), rot('Z', 90*k))) for k in range(4)]; return .15
def fumi():
    pose('f', 'N', tour([(0, 0), (.036, 0), (.040, .006), (.040, .30), (.034, .31), (0, .312)], 40, 'z')); [pose('f', 'O', tour([(.039, z), (.044, z+.002), (.044, z+h), (.039, z+h+.002)], 40, 'z')) for z, h in ((.02, .012), (.27, .018), (.10, .004), (.12, .004), (.14, .004))]; pose('f', 'O', tour([(0, .312), (.018, .312), (.022, .33), (.014, .345), (0, .345)], 24, 'z')); pose('f', 'C', tube([(.05*math.cos(a)+.05, 0, .33+.028*math.sin(a)) for a in np.linspace(0, 2*pi, 20)], .0035, 8, 1)); return .1
def anneau():
    pose('a', 'O', tour([(.20+.012*math.cos(t), .012*math.sin(t)) for t in np.linspace(0, 2*pi, 14, False)], 84, 'y')); [pose('a', 'O', tube([(math.cos(a)*(.215+.05*q*math.sin(q*pi)) if 0 else math.cos(a+.10*math.sin(q*2*pi))*(.21+.05*math.sin(q*pi)), 0, math.sin(a+.10*math.sin(q*2*pi))*(.21+.05*math.sin(q*pi))) for q in np.linspace(0, 1, 8)], .005, 8, 3)) for a in np.linspace(0, 2*pi, 14, False)]; [pose('a', ['A', 'T', 'M'][k % 3], bille(math.cos(a)*.265, 0, math.sin(a)*.265, .012, n=10)) for k, a in enumerate(np.linspace(0, 2*pi, 14, False)+.0)]
    pose('a', 'O', tube([(0, 0, -.21), (0, 0, -.62)], [.013, .017, .012], 16, 8)); pose('a', 'P', tube([(0, 0, -.40), (0, 0, -.58)], [.020, .023, .020], 20, 6)); pose('a', 'O', bille(0, 0, -.635, .024, n=14)); return .15
if __name__ == '__main__':
    quoi = sys.argv[1]; neuf(); peinture(); d = globals()[quoi](); o = objets(35); monde(k=1); occlusion(o, d, 24) if quoi != 'lettres' else None; print('TRI', quoi, tri(o)); sort(f'/root/lab/{quoi}.glb', o, quoi != 'lettres')
    if 'voir' in sys.argv:
        V = np.vstack([np.array([tuple(p.co) for p in x.data.vertices]) for x in o]); c = (V.min(0)+V.max(0))/2; R = float(np.linalg.norm(V.max(0)-V.min(0))); c = Vector(c); monde(k=.35); aire(c+Vector((-1.1, -1.2, 1.3))*R, c, 60*R*R, '#ffe2b0', .6*R, 1.6*R); aire(c+Vector((1.4, -.5, .8))*R, c, 40*R*R, '#8fb0ff', .3*R, 1.6*R); aire(c+Vector((0, 1.4, 1.2))*R, c, 70*R*R, '#ffffff', 1.6*R, .3*R); aire(c+Vector((0, -2.0, .1))*R, c, 14*R*R, '#ffffff', 2*R, .2*R)
        rendu(f'/root/lab/o-{quoi}.png', c+Vector((-.75, -1.9, .45))*R*(1.25 if quoi != 'lettres' else 1), c, 60, 380, 380, 16)
