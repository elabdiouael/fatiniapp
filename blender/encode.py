"""Range les rendus en images légères pour le site : racine carrée pour garder les ombres, le site relève au carré."""
import numpy as np, os
from PIL import Image, ImageFilter
I = '/root/lab/site/public/i/'; R = '/root/lab/'
def im(a): return Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('u1'))
d = np.load(R+'facade.npz'); o, f, k, al, z = (d[n].astype('f') for n in ('or', 'flammes', 'ciel', 'alpha', 'z'))
print('p99', [round(float(np.percentile(x[al > .5], 99)), 3) for x in (o, f, k)], [round(float(np.percentile(x[al > .5], 60)), 3) for x in (o, f, k)])
go = .95/np.percentile(o[al > .5], 90); gf = .75/np.percentile(f[al > .5], 97); gk = .7/np.percentile(k[al > .5], 97)
rgb = im(np.sqrt(o*go/2.4)); rgb.putalpha(im(al)); rgb.resize((1800, 788), Image.LANCZOS).save(I+'palais.webp', quality=84, method=6, alpha_quality=80)
lu = lambda x: x @ np.array([.3, .59, .11], 'f'); A = np.vstack([np.sqrt(lu(f)*gf/2), np.sqrt(lu(k)*gk/1.2)]); im(A).resize((1200, 1050), Image.LANCZOS).convert('RGB').save(I+'palais-feux.webp', quality=78, method=6)
q = np.where(al > .5, z, 27); im((q-21)/16).resize((600, 262), Image.BILINEAR).filter(ImageFilter.GaussianBlur(.7)).convert('RGB').save(I+'palais-relief.webp', quality=88, method=6)
T = Image.new('RGBA', (2048, 1000)); G = {'palma': (0, 0, 700, 1000), 'palmb': (700, 0, 700, 820), 'olivier': (1400, 0, 648, 620), 'lant': (1400, 640, 260, 360), 'haie': (1660, 640, 388, 360)}
for n, (x, y, l, h) in G.items():
    d = np.load(R+n+'.npz'); o = d['or'].astype('f'); al = d['alpha'].astype('f'); g = {'lant': 1.1}.get(n, .85)/np.percentile(o[al > .5], 96); a = np.maximum(al, 1e-3)[..., None]; c = im(np.sqrt(o/a*g/3.4*(1.3 if n == 'lant' else 1)))
    # la couleur déborde sous la découpe, pour ne pas laisser de liseré sombre
    b = c.filter(ImageFilter.GaussianBlur(3)); c = Image.composite(c, b, im((al > .5)*1.)); c.putalpha(im(al)); T.paste(c.resize((l, h), Image.LANCZOS), (x, y))
T.resize((1536, 750), Image.LANCZOS).save(I+'allee.webp', quality=80, method=6, alpha_quality=70)
[print(n, os.path.getsize(I+n)//1024, 'Ko') for n in ('palais.webp', 'palais-feux.webp', 'palais-relief.webp', 'allee.webp')]
