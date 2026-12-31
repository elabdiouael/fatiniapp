"""Prépare les images du site à partir de l'affiche et des publications de Zeffelys (déjà agrandies ×2 et détourées, voir README)."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as flou
L, S = sys.argv[1], sys.argv[2]
W, H = 1324, 880
im = np.array(Image.open(f'{L}/hero2x.png').convert('RGB').crop((0, 0, W*2, H*2))).astype('float32')
def poly(f, r=2):
    m = Image.new('L', (W, H), 0); f(ImageDraw.Draw(m)); return flou(np.array(m).astype('float32')/255, r)
# palais : tout ce qui doit cacher le ciel
pal = poly(lambda d: (d.polygon([(330,420),(436,420),(436,452),(498,452),(498,419),(577,419),(577,366),(731,366),(731,419),(808,419),(808,452),(870,452),(870,420),(985,420),(985,620),(330,620)], fill=255), d.rectangle((0,560,W,H), fill=255)), 1.2)
# le logo et les feux de l'affiche s'effacent : le site a les siens, vivants
eff = poly(lambda d: [d.ellipse(b, fill=255) for b in [(285,160,528,425),(522,300,592,420),(440,383,490,452),(800,178,1012,402),(765,250,880,395),(712,310,792,420),(818,392,872,452),(250,230,330,300),(990,230,1050,330)]] + [d.rectangle((515,40,815,205), fill=255), d.rectangle((335,150,985,360), fill=255)], 7)
eff = np.clip(eff*1.4, 0, 1)*(1-pal)
def x2(a): return np.array(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).resize((W*2,H*2), Image.BICUBIC)).astype('float32')/255
im *= (1-x2(eff))[..., None]
import cv2
jets = np.zeros((H, W), 'uint8')
for x, h in [(553,82),(607,80),(652,72),(693,80),(750,92)]: cv2.ellipse(jets, (x, 590-h//2), (19, h//2+4), 0, 0, 360, 255, -1)
im = cv2.inpaint(im.clip(0,255).astype('uint8'), cv2.resize(jets, (W*2, H*2)), 9, cv2.INPAINT_TELEA)
Image.fromarray(im).save(f'{S}/scene.webp', quality=84, method=6)
# profondeur : le sol monte vers nous, les palmiers des bords avancent, les motos sont devant
yy, xx = np.mgrid[0:H, 0:W].astype('float32')
bord = np.abs(xx-662)/662
sol = np.clip((yy-600)/250, 0, 1)
prof = np.where(yy > 600, .12+.75*sol, .1+.62*bord**2)
def pose(n, box, v):
    global prof
    m = np.array(Image.open(f'{L}/m_{n}.png')).astype('float32')/255; a = np.zeros((H,W),'float32')
    x0,y0,x1,y1 = box; y1c = min(y1,H); a[y0:y1c, x0:x1] = m[:y1c-y0]; a = np.clip(a*1.6,0,1); prof = prof*(1-a)+v*a
pose('d1', (1020,455,1300,850), .95); pose('g1', (40,455,300,850), .95); pose('d2', (935,505,1070,755), .62)
prof = flou(prof, 5)
# les motards devant le ciel sont pleins, sinon le bleu les traverse
plein = np.zeros((H, W), 'float32')
for n, (x0, y0, x1, y1) in {'d1': (1020,455,1300,850), 'g1': (40,455,300,850), 'd2': (935,505,1070,755)}.items():
    m = np.array(Image.open(f'{L}/m_{n}.png')).astype('float32')/255; plein[y0:min(y1,H), x0:x1] = np.maximum(plein[y0:min(y1,H), x0:x1], np.clip((m[:min(y1,H)-y0]-.08)*1.7, 0, 1))
plein = np.maximum(plein, poly(lambda d: [d.ellipse(b, fill=255) for b in [(299,516,333,554),(281,553,351,640),(987,518,1021,556),(1112,470,1163,532),(165,470,217,532)]], 1.2))
pal = np.maximum(pal, plein)
brillant = poly(lambda d: d.polygon([(500,618),(810,618),(1000,760),(1324,760),(1324,H),(0,H),(0,760),(330,760)], fill=255), 14)
Image.fromarray(np.dstack([prof, pal, brillant]).clip(0,1).__mul__(255).astype('uint8')).resize((W//2*2, H)).save(f'{S}/scene-cartes.webp', quality=92, method=6)
# motos détourées
for n, box in {'d1': (1020,455,1300,850), 'g1': (40,455,300,850)}.items():
    c = Image.open(f'{L}/hero2x.png').convert('RGB').crop([v*2 for v in box]); a = np.array(Image.open(f'{L}/m_{n}.png').resize(c.size, Image.BICUBIC)).astype('float32')/255
    a = np.clip((a-.06)*1.5, 0, 1); c.putalpha(Image.fromarray((a*255).astype('uint8'))); b = c.getbbox(); print(n, c.size, b); c.save(f'{S}/moto-{n}.webp', quality=86, method=6)
g = Image.open(f'{L}/garde.png').convert('RGB'); g.save(f'{S}/garde.webp', quality=84, method=6)
f = Image.open(f'{L}/film.png').convert('RGB'); w, h = f.size; f.crop((0, 14, w, h)).save(f'{S}/film.webp', quality=84, method=6)
