"""Petites planches tournantes pour la barre et la phrase d'ouverture : 16 vues de 240 x 180. python sprites.py moto|camera|poteau|embleme|bec|profil"""
import sys; quoi = sys.argv[1]
if quoi in ('moto', 'profil'): exec(open('moto.py').read())
else: import objets as O; from objets import *; neuf(); peinture(); getattr(O, quoi)()
from PIL import Image
if quoi == 'poteau':
    P0 = list(PIECES); PIECES.clear()
    for s in (-1, 1):
        for n, m, v, f, l in P0: PIECES.append((n, m, v+[s*.62, 0, 0], f, l))
    pose('p', 'V', tube([(-.55, 0, .845), (-.3, 0, .60), (0, 0, .52), (.3, 0, .60), (.55, 0, .845)], .032, 16, 8))
o = objets(35); V = np.vstack([np.array([tuple(p.co) for p in x.data.vertices]) for x in o]); mn, mx = V.min(0), V.max(0); c = (mn+mx)/2; c[0] = 0; L = 2*max(abs(V[:, 0]).max(), np.hypot(V[:, 0], V[:, 1]-c[1]).max()); H = mx[2]-mn[2]
pi_ = bpy.data.objects.new('pivot', None); bpy.context.collection.objects.link(pi_); pi_.location = Vector(c)
for x in o: x.parent = pi_; x.matrix_parent_inverse = Matrix.Translation(-Vector(c))
R = max(H, L*.7); C = Vector(c); monde('#16309a' if quoi != 'embleme' else '#c9a06a', k=.55 if quoi != 'embleme' else .75)
aire(C+Vector((-1.1, -1.3, 1.2))*R, C, 95*R*R, '#ffe2b0', .6*R, 1.8*R); aire(C+Vector((1.4, -.6, .5))*R, C, 60*R*R, '#9db8ff', .3*R, 1.8*R); aire(C+Vector((0, 1.3, 1.3))*R, C, 110*R*R, '#ffffff', 1.8*R, .3*R); aire(C+Vector((0, -2.0, .1))*R, C, 26*R*R, '#fff2dc', 2.2*R, .25*R)
if quoi == 'profil':
    pi_.rotation_euler[2] = math.radians(90); rendu('/tmp/pf.png', C+Vector((0, -9, .5)), C, 120, 260, 180, 48, .5, True); im = Image.open('/tmp/pf.png'); im = im.crop(im.getbbox()); im.thumbnail((180, 140), Image.LANCZOS); im.save('/root/lab/site/public/i/s-profil.webp', quality=86, method=6); print('PROFIL', im.size); sys.exit()
l, h = 240, 180; amp = 120 if quoi == 'embleme' else 360; larg = max(L*(.80 if quoi == 'moto' else .94), H*l/h)*(1.06 if quoi != 'embleme' else 1.02); feuille = Image.new('RGBA', (l*4, h*4))
if quoi == 'embleme': l, h = 168, 192; larg = max(L, H*l/h)*1.03; feuille = Image.new('RGBA', (l*4, h*4))
for k in range(16):
    pi_.rotation_euler[2] = math.radians((k/15-.5)*amp if quoi == 'embleme' else 360*k/16); d = 7*R; rendu(f'/tmp/sp-{quoi}.png', C+Vector((0, -d, .16*d if quoi != 'embleme' else .03*d)), C, 36*d/larg*(l/h if h > l else 1) if h <= l else 36*d/(larg*h/l), l, h, 40, .55, True); feuille.paste(Image.open(f'/tmp/sp-{quoi}.png'), ((k % 4)*l, (k//4)*h))
feuille.save(f'/root/lab/site/public/i/s-{quoi}.webp', quality=82, method=6, alpha_quality=85); print('PLANCHE', quoi, feuille.size)
