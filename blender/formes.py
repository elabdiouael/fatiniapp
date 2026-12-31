"""Formes marocaines réutilisées par la rue, la porte et les salles."""
from kit import *
R = random.Random(5)
def profil(pts, k=5):
    """Profil adouci (Catmull-Rom) pour un tour sans facettes ; un point doublé garde une arête."""
    Q = []
    for i in range(len(pts)-1):
        p, q, u, v = pts[max(i-1, 0)], pts[i], pts[i+1], pts[min(i+2, len(pts)-1)]
        if q == u: Q.append(q); continue
        if p == q: p = (2*q[0]-u[0], 2*q[1]-u[1])
        if v == u: v = (2*u[0]-q[0], 2*u[1]-q[1])
        for j in range(k): t = j/k; Q.append(tuple(max(0, .5*(2*q[c]+(u[c]-p[c])*t+(2*p[c]-5*q[c]+4*u[c]-v[c])*t*t+(3*q[c]-p[c]-3*u[c]+v[c])*t**3)) if c == 0 else .5*(2*q[c]+(u[c]-p[c])*t+(2*p[c]-5*q[c]+4*u[c]-v[c])*t*t+(3*q[c]-p[c]-3*u[c]+v[c])*t**3) for c in (0, 1)))
    return Q+[pts[-1]]
def etoile(cx, cz, r, n=8, q=.52, a0=0): return [(cx+math.cos(a0+i*pi/n)*r*(1 if i % 2 == 0 else q), cz+math.sin(a0+i*pi/n)*r*(1 if i % 2 == 0 else q)) for i in range(2*n)]
def quad(l, h, u0=0, u1=1): return np.array([(-l/2, 0, 0), (l/2, 0, 0), (l/2, 0, h), (-l/2, 0, h)]), [(0, 1, 2, 3)], np.array([(u0, 0), (u1, 0), (u1, 1), (u0, 1)])
def _legere():
    """La même lanterne en quelques centaines de triangles : le ciselé est dans la matière."""
    G = [(tour([(0, 0), (.03, .02), (.03, .05), (.165, .105), (.2, .13), (.178, .146)], 12), 'laiton'), (tour(profil([(.178, .498), (.216, .515), (.176, .535), (.182, .56), (.148, .645), (.056, .715), (.036, .735), (.05, .75), (.02, .785), (.03, .81), (0, .885)], 1), 14), 'laiton')]
    for i in range(8): b = i*pi/4+pi/8; c = i*pi/4; G += [(tube([(math.cos(b)*.182, math.sin(b)*.182, .14), (math.cos(b)*.182, math.sin(b)*.182, .5)], .0085, 4, 0), 'laiton'), (quad(.136, .356), 'laitonperce', T(math.cos(c)*.168, math.sin(c)*.168, .143, 0, 0, c+pi/2))]
    n = 10; v = [(math.cos(2*pi*i/n)*r_, math.sin(2*pi*i/n)*r_, z) for i in range(n+1) for r_, z in ((.13, .146), (.142, .3), (.122, .49))]; q = [(i*3+j, i*3+3+j, i*3+4+j, i*3+1+j) for i in range(n) for j in range(2)]; w = (0, .45, 1); u = np.array([(k//3/n, w[k % 3]) for p in q for k in p]); G.append(((np.array(v), q, u), 'verrou'))
    G.append((tube([(math.cos(t)*.021, 0, .905+math.sin(t)*.021) for t in np.linspace(0, 2*pi, 7)], .0038, 3, 0), 'laiton')); return G
SPEC.update(laitonperce={"tex": "perce", "ech": 1, "c": "#ffdba0", "r": 1, "n": 1, "m": 1, "decoupe": 1, "feuille": 1}, verrou={"tex": "lueur", "ech": 1, "c": "#ffc07c", "e": 7}, treillis={"tex": "treillis", "ech": .56, "c": "#ffffff", "r": 1, "n": 1, "decoupe": 1, "feuille": 1})
def lanterne(x, y, z, e=1.0, chaine=0, w=26, lampes=True, coul='#ffb066', fin=False):
    """Fanous en laiton ciselé : dôme côtelé, panneaux percés d'étoiles, verre soufflé et flamme. z : bas de la lanterne.
    fin : version très détaillée pour les gros plans."""
    k = 'lanterne_fine' if fin else 'lanterne'; n = 72 if fin else 20; m = 6 if fin else 2
    def f():
        G = [(tour(profil([(0, 0), (.022, .004), (.03, .02), (.018, .035), (.03, .05), (.09, .07), (.165, .105), (.196, .125), (.2, .14), (.2, .14), (.178, .146)], m), n), 'laiton')]
        # dôme en bulbe, côtelé
        P = profil([(.178, .498), (.21, .503), (.216, .515), (.2, .528), (.176, .535), (.176, .535), (.182, .56), (.178, .6), (.148, .645), (.1, .685), (.056, .715), (.036, .735), (.036, .735), (.05, .745), (.05, .757), (.032, .768), (.02, .785), (.03, .803), (.03, .815), (.013, .83), (.008, .86), (0, .885)], m)
        v, fa, _ = tour(P, n); a = np.arctan2(v[:, 1], v[:, 0]); g = np.clip((v[:, 2]-.537)/.03, 0, 1)*np.clip((.72-v[:, 2])/.05, 0, 1); q = 1+.045*np.abs(np.cos(a*8))*g; v = v.copy(); v[:, 0] *= q; v[:, 1] *= q; G.append((v, fa, None)) if False else G.append(((v, fa, None), 'laiton'))
        for i in range(8):
            b = i*pi/4+pi/8; G.append((tube([(math.cos(b)*.182, math.sin(b)*.182, zz) for zz in (.14, .2, .32, .44, .5)], [.0095, .0065, .0085, .0065, .0095], 10 if fin else 5, 3 if fin else 0), 'laiton')); 
            if fin: [G.append((bille(.0135, 14), 'laiton', T(math.cos(b)*.182, math.sin(b)*.182, zz))) for zz in (.15, .32, .49)]
            tr = []; c = i*pi/4; H = .352; L = .132
            if fin:
                for zz in (.088, .176, .264):
                    tr.append(etoile(0, zz, .027, 8, .5)); 
                    for sx in (-1, 1): tr += [etoile(sx*.043, zz+.044, .013, 4, .42), [(sx*.045+math.cos(t)*.0075, zz+math.sin(t)*.0165) for t in np.linspace(0, 2*pi, 14)[:-1]]]
                for zz in (.044, .132, .22, .308): tr.append(etoile(0, zz, .0105, 4, .45))
                for t in range(13): tr += [[(-.057+t*.0095+math.cos(u)*.0026, zz+math.sin(u)*.0026) for u in np.linspace(0, 2*pi, 8)[:-1]] for zz in (.014, .338)]
                tr += [etoile(sx*.043, .044, .013, 4, .42) for sx in (-1, 1)]
            else: tr = [etoile(0, zz, .036, 6, .55) for zz in (.09, .18, .27)]+[[(s_*.043+math.cos(t)*.01, zz+math.sin(t)*.018) for t in np.linspace(0, 2*pi, 7)[:-1]] for s_ in (-1, 1) for zz in (.045, .135, .225, .315)]
            G.append((plaque(rect(-L/2, 0, L/2, H), tr, .0035, .0006), 'laiton', T(math.cos(c)*.168, math.sin(c)*.168, .145, 0, 0, c+pi/2)))
        if fin:       # frise perlée, verre soufflé, bougie et flamme
            for zz, rr in ((.128, .2), (.516, .215)): [G.append((bille(.0055, 8), 'laiton', T(math.cos(t)*rr, math.sin(t)*rr, zz))) for t in np.linspace(0, 2*pi, 73)[:-1]]
            G += [(tour(profil([(.128, .146), (.138, .18), (.143, .3), (.139, .44), (.122, .49)], 6), 64), 'verreambre'), (tour(profil([(.0, .146), (.03, .146), (.03, .146), (.029, .235), (.026, .243), (.026, .243), (.012, .238), (0, .237)], 4), 32), 'cire'), (tour(profil([(0, .245), (.0065, .252), (.0095, .268), (.006, .29), (.0015, .312), (0, .318)], 5), 20), 'flamme')]
        else: G.append((tour([(.135, .146), (.143, .2), (.143, .44), (.125, .49)], 16), 'verrou'))
        for t in np.linspace(0, 2*pi, 21 if fin else 9)[:-1]: pass
        G.append((tube([(math.cos(t)*.021, 0, .905+math.sin(t)*.021) for t in np.linspace(0, 2*pi, 20 if fin else 9)], .0038, 8 if fin else 4, 0), 'laiton')); return G
    for g in proto(k, f if fin else _legere): poser(g[0], g[1], T(x, y, z, s=e) @ (g[2] if len(g) > 2 else Matrix()), 'fin')
    if chaine:
        souple('pendule', (x, y, z+.92*e+chaine), (x, y, z-.05), .3*e)
        if fin:
            for i in range(int(chaine/.034)): poser(proto('maillon', lambda: tube([(math.cos(t)*.0085, 0, math.sin(t)*.021) for t in np.linspace(0, 2*pi, 16)], .0028, 7, 0)), 'laiton', T(x, y, z+.938*e+i*.034, 0, 0, i*pi/2), 'fin')
        else: poser(cyl(.007, chaine, 5), 'fer', T(x, y, z+.92*e), 'fin')
    if lampes: lampe(x, y, z+(.285 if fin else .32)*e, w*e, coul, .012 if fin else .1*e)
    marque('lueurs', [round(x, 2), round(z+.32*e, 2), round(-y, 2), round(e, 2)])
SPEC.update(verreambre={"c": "#ffe2b8", "r": .12, "verre": 1.45}, cire={"c": "#f4e3c4", "r": .5}, flamme={"c": "#ffa845", "e": 60})
def fleurs_grimpantes(x0, x1, z0, z1, y, n=700, g=1):
    """Bougainvillier : tiges, feuillage et grappes de bractées, retombant d'un mur."""
    r = random.Random(g); Q, Q2 = [], []; m = max(2, int((x1-x0)*2.2)); n = int(n*DENS*.30)
    for k in range(m):
        x = r.uniform(x0, x1); p = [(x, y+.02, z1)]; q = p[0]
        for i in range(6): q = (q[0]+r.gauss(0, .16), y-.06-abs(r.gauss(0, .16)), q[2]-r.uniform(.1, (z1-z0)/4)); p.append(q)
        poser(tube(p, [.014, .003], 4, 2), 'ecorce', None, 'fin')
        for i in range(n//m):
            t = r.random()**.8*5.99; a = p[int(t)]; b = p[int(t)+1]; u = t-int(t); c = [a[j]+(b[j]-a[j])*u+r.gauss(0, .10) for j in range(3)]; c[1] = min(c[1], y-.03); (Q if r.random() > .3 else Q2).append((c, r.uniform(.2, .34)*GROS**.6, (r.gauss(0, .7), -.5, r.gauss(-.5, .6))))
    cartes(Q, 'fleur', r); cartes(Q2, 'feuille', r)
def palmier(x, y, h=7.5, g=1, lot='fin'):
    """Dattier : stipe à écailles, palmes à folioles, régimes."""
    souple('palmier', (x, y, h)); r = random.Random(g); pts = [(0, 0), (.34, 0), (.3, .2), (.22, .6)]; z = .6
    while z < h-.5: pts += [(.205, z), (.25, z+.1), (.2, z+.12)]; z += .21
    pts += [(.24, h-.4), (.3, h-.15), (.12, h-.02), (0, h)]; inc = r.uniform(-.05, .05); poser(tour(pts, 8), 'ecorce', T(x, y, 0, inc, inc, r.random()*6), lot)
    cx, cy = x+math.sin(inc)*h, y-math.sin(inc)*h; V, F = [], []
    UV = []; nk = 8 if LEGER else 11
    for i in range(34 if LEGER else 46):
        q_ = i/(34 if LEGER else 46); a = i*2.399+r.uniform(-.2, .2); e = 1.25-q_*1.75+r.uniform(-.1, .1); L = r.uniform(2.9, 3.7); p = np.array([cx, cy, h]); d = np.array([math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e)]); j = len(V); w = .37*r.uniform(.85, 1.1)
        for k in range(nk):
            c = np.cross(d, [0, 0, 1]); c /= np.linalg.norm(c)+1e-6; n = np.cross(c, d); lw = w*(1 if k else .4); V += [tuple(p-c*lw*.86+n*lw*.42), tuple(p), tuple(p+c*lw*.86+n*lw*.42)]; p = p+d*L/(nk-1); d = d+np.array([0, 0, -(.80+.12*i/10)/nk*(1+k*.13)*.98]); d /= np.linalg.norm(d)
        for k in range(nk-1):
            for s in (0, 1): F.append((j+k*3+s, j+k*3+s+1, j+k*3+s+4, j+k*3+s+3)); u0, u1, v0, v1 = s*.5, s*.5+.5, k/(nk-1), (k+1)/(nk-1); UV += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    poser((np.array(V), F, np.array(UV)), 'palme', None, lot)
def cartes(P, m, r, lot='fin'):
    """Cartes de feuillage : (centre, taille, direction) ; chaque carte est légèrement pliée pour accrocher la lumière."""
    V, F, UV = [], [], []
    for c, s, d in P:
        d = np.array(d)/np.linalg.norm(d); t = np.array([r.gauss(0, 1) for _ in range(3)]); x = np.cross(d, t); x /= np.linalg.norm(x); n = np.cross(x, d); j = len(V); c = np.array(c); b = c-d*s*.5
        for v, k in ((0, 0), (1, 0)): V += [tuple(b+d*s*v-x*s*.5+n*s*.16), tuple(b+d*s*v+n*s*(-.02+.0*k)), tuple(b+d*s*v+x*s*.5+n*s*.16)]
        F += [(j, j+1, j+4, j+3), (j+1, j+2, j+5, j+4)]; UV += [(0, 0), (.5, 0), (.5, 1), (0, 1), (.5, 0), (1, 0), (1, 1), (.5, 1)]
    if P: poser((np.array(V), F, np.array(UV)), m, None, lot)
SPEC.update(palme={"tex": "palmette", "ech": 1, "c": "#ffffff", "r": 1, "n": 1, "decoupe": 1, "feuille": 1}, feuille={"tex": "rameau", "ech": 1, "c": "#ffffff", "r": 1, "n": 1, "decoupe": 1, "feuille": 1}, fleur={"tex": "bractees", "ech": 1, "c": "#c9266f", "r": 1, "n": 1, "decoupe": 1, "feuille": 1})
def oranger(x, y, h=2.6, g=1, lot='fin', fruits=True):
    r = random.Random(g); poser(tube([(x, y, 0), (x+r.gauss(0, .05), y, h*.3), (x, y+r.gauss(0, .05), h*.55)], [.085, .06], 8), 'ecorce', None, lot); Q = []; C = [(x+r.gauss(0, .38), y+r.gauss(0, .38), h*.78+r.gauss(0, .25), r.uniform(.42, .62)) for _ in range(9)]
    for cx, cy, cz, q in C:
        poser(tube([(x, y, h*.5), ((x+cx)/2, (y+cy)/2, (h*.5+cz)/2+.05), (cx, cy, cz)], [.035, .01], 5, 3), 'ecorce', None, lot)
        for k in range(int(74*DENS)):
            d = np.array([r.gauss(0, 1) for _ in range(3)]); d /= np.linalg.norm(d); p = np.array([cx, cy, cz])+d*q*r.uniform(.55, .92); Q.append((p, r.uniform(.24, .36)*GROS**.6, d+np.array([r.gauss(0, .5), r.gauss(0, .5), r.gauss(.1, .5)])))
        if fruits:
            for k in range(3): d = np.array([r.gauss(0, 1), r.gauss(0, 1), -abs(r.gauss(0, 1))]); d /= np.linalg.norm(d); poser(bille(.038, 8), 'orange', T(cx+d[0]*q, cy+d[1]*q, cz+d[2]*q), lot)
    cartes(Q, 'feuille', r, lot)
def pot(x, y, e=1, m='argile', plante=True, g=1):
    poser(tour([(0, 0), (.16, 0), (.2, .06), (.27, .34), (.31, .4), (.31, .45), (.27, .45), (.26, .4), (0, .38)], 20), m, T(x, y, 0, s=e), 'fin')
    if plante: poser_ph('pachira_aquatica_01' if False else 'fern_02', T(x, y, .38*e, 0, 0, g, s=e*.55), 'fin', 4200) if False else buisson(x, y, .4*e, .36*e, g)
def buisson(x, y, z, q, g=1, m='feuille', n=420):
    n = max(12, int(n*DENS*.24)); r = random.Random(g); Q = []
    for k in range(n):
        d = np.array([r.gauss(0, 1), r.gauss(0, 1), r.gauss(.35, 1)]); d /= np.linalg.norm(d); p = np.array([x, y, z+q*.8])+d*q*r.uniform(.4, .95)*np.array([1, 1, 1.1]); Q.append((p, min(q*1.1, r.uniform(.22, .36))*GROS**.6, d+np.array([r.gauss(0, .5), r.gauss(0, .5), r.gauss(.2, .5)])))
    cartes(Q, m, r); 
    if m == 'fleur': cartes([(np.array(c)*.0+np.array([x, y, z+q*.8])+(np.array(c)-np.array([x, y, z+q*.8]))*.8, s, d) for c, s, d in Q[::3]], 'feuille', r)
def colonne(x, y, h, r=.17, m='colonne', lot='mur', base=True):
    """Fût en marbre, base moulurée, chapiteau à palmettes."""
    poser(tour([(0, 0), (r*1.7, 0), (r*1.7, .1), (r*1.45, .14), (r*1.55, .2), (r*1.2, .26), (r*1.08, .3), (r, h-.62), (r*1.12, h-.6), (r*1.12, h-.55)], 20), m, T(x, y, 0), lot)
    poser(tour([(r*1.02, h-.55), (r*1.15, h-.4), (r*1.5, h-.18), (r*1.95, h-.1), (r*2.0, h)], 8), 'stuc', T(x, y, 0, 0, 0, pi/8), lot); poser(boite(r*4.3, r*4.3, .1, .012), m, T(x, y, h+.05), lot)
    for k in range(8): a = k*pi/4; poser(tube([(math.cos(a)*r*1.05, math.sin(a)*r*1.05, h-.53), (math.cos(a)*r*1.3, math.sin(a)*r*1.3, h-.35), (math.cos(a)*r*1.95, math.sin(a)*r*1.95, h-.22), (math.cos(a)*r*1.75, math.sin(a)*r*1.75, h-.3)], [.035, .012], 5, 3), 'blanc', T(x, y, 0), 'fin')
def muqarnas(x0, x1, y, z, p=.36, rangs=3, sens=-1, m='stuc', lot='mur'):
    """Corniche à stalactites : rangs de niches en encorbellement."""
    def niche():
        v = []; n = 6
        for j in range(5):
            t = j/4
            for i in range(n+1): a = pi*i/n; q = math.sin(t*pi/2)*.5; v.append((math.cos(a)*(.12+q*.38)*p*1.9*.5*(1 if j else .1), math.sin(a)*(.1+q)*p*.85, t*p))
        f = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(4) for i in range(n)]; return np.array(v), f, None
    G = proto(f'niche{p}', niche); n = max(1, round((x1-x0)/p)); q = (x1-x0)/n
    for k in range(rangs):
        for i in range(n+(k % 2)):
            poser(G, m, T(x0+q*(i+.5-(k % 2)*.5), y+sens*k*p*.34, z+k*p*.8, 0, 0, 0, (1, sens, 1)), lot)
        poser(boite(x1-x0, p*.36+k*p*.34, .03, .004), m, T((x0+x1)/2, y+sens*(k*p*.17+p*.12), z+k*p*.8+p*.99), lot)
def merlons(x0, x1, y, z, m, p=.95, e=.42, lot='mur'):
    P = [(-.33, 0), (.33, 0), (.33, .3), (.2, .3), (.2, .52), (.08, .52), (.08, .74), (-.08, .74), (-.08, .52), (-.2, .52), (-.2, .3), (-.33, .3)]; G = proto(f'merlon{e}', lambda: plaque(P, (), e, .02)); n = int((x1-x0)/p)
    for i in range(n): poser(G, m, T(x0+(x1-x0)*(i+.5)/n, y, z), lot)
def moucharabieh(l, h, p=.115):
    """Treillis de bois tourné."""
    def f(): return [((quad(l, h)[0], quad(l, h)[1], None), 'treillis', Matrix())]+[(boite(.07, .06, h+.14, .008), 'cedre', T(s*(l/2+.03), 0, h/2)) for s in (-1, 1)]+[(boite(l+.13, .06, .07, .008), 'cedre', T(0, 0, z)) for z in (-.03, h+.03)]
    return proto(f'mouch{l:.2f}{h:.2f}', f)
def porte_bois(l, h, x, y, z=0, rz=0, clous=True):
    """Porte cloutée à guichet, heurtoirs."""
    M = T(x, y, z, 0, 0, rz); poser(boite(l, .09, h, .01), 'cedre', M @ T(0, 0, h/2), 'mur')
    for k in range(5): poser(boite(l*.98, .05, .11, .01), 'cedreb', M @ T(0, -.06, h*(k+.5)/5), 'mur')
    G = proto('clou', lambda: bille(.028, 8))
    if clous:
        for k in range(5):
            for i in range(int(l/.16)): poser(G, 'fer', M @ T(-l/2+.08+i*.16, -.09, h*(k+.5)/5, s=(1, .6, 1)), 'fin')
    poser(boite(.02, .03, h, .004), 'fer', M @ T(0, -.05, h/2), 'fin')
    for s in (-1, 1): poser(tube([(s*.18+math.cos(a)*.08, -.13, h*.52+math.sin(a)*.1) for a in np.linspace(0, 2*pi, 14)], .013, 6, 0), 'laiton', M, 'fin')
def grille(l, h):
    """Fer forgé à volutes."""
    def f():
        G = [tube([(-l/2+i*l/6, 0, 0), (-l/2+i*l/6, 0, h)], .009, 4, 0) for i in range(7)]+[tube([(-l/2, 0, z), (l/2, 0, z)], .011, 4, 0) for z in (.02, h*.33, h*.66, h-.02)]
        for i in range(6):
            for z in (h*.5, h*.83, h*.17): cx = -l/2+(i+.5)*l/6; G.append(tube([(cx+math.cos(a)*l/12*(1-a/9), 0, z+math.sin(a)*l/12*(1-a/9)) for a in np.linspace(0, 7.5, 11)], .006, 3, 0))
        return G
    return proto(f'grille{l:.2f}{h:.2f}', f)
def auvent(l, prof, x, y, z):
    """Auvent de cèdre à tuiles vernissées vertes."""
    pe = .42
    for i in range(int(l/.17)): xx = x-l/2+.085+i*.17; poser(proto('tuile', lambda: (np.array([(math.cos(a)*.075, yy, math.sin(a)*.06+.0) for yy in (0, prof) for a in np.linspace(0, pi, 7)]), [(k, k+1, k+8, k+7) for k in range(6)], None)) if prof == .75 else (np.array([(math.cos(a)*.075, yy, math.sin(a)*.06) for yy in (0, prof) for a in np.linspace(0, pi, 7)]), [(k, k+1, k+8, k+7) for k in range(6)], None), 'tuile', T(xx, y, z, -pe+pi, 0, 0) if False else T(xx, y, z) @ T(0, 0, 0, pe, 0, pi), 'mur')
    poser(boite(l, prof, .04, .006), 'cedre', T(x, y-prof/2*math.cos(pe), z-prof/2*math.sin(pe)-.035, pe, 0, 0), 'mur'); poser(boite(l+.06, .07, .14, .01), 'cedre', T(x, y-prof*math.cos(pe), z-prof*math.sin(pe)-.05), 'mur')
    for i in range(int(l/.55)+1): xx = x-l/2+.08+i*(l-.16)/max(1, int(l/.55)); poser(tube([(xx, y, z-.62), (xx, y-prof*.35, z-.4), (xx, y-prof*.82, z-.4-.02)], [.05, .035], 6, 3), 'cedre', None, 'mur')
def frise(l, h, x, y, z, m='stuc', ep=.05): poser(boite(l, ep, h, .006), m, T(x, y, z+h/2), 'mur'); [poser(boite(l, ep+.03, .04, .008), 'blanc', T(x, y, zz), 'mur') for zz in (z, z+h)]
SPEC['orange'] = {"c": "#e07a12", "r": .5}
