"""Boîte à outils Blender : formes marocaines, matières partagées avec le site, cuisson de la lumière, export."""
import bpy, bmesh, math, json, os, sys, random, numpy as np
from mathutils import Matrix, Vector, Euler
ICI = os.path.dirname(os.path.abspath(__file__)); PH = '/home/user/ph'; PUB = '/mnt/project-files/zahwara/public'; TMP = '/tmp/zk'; os.makedirs(TMP, exist_ok=True)
SPEC = json.load(open(ICI+'/matieres.json'))
pi = math.pi
def debut():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    LOTS.clear(); LAMPES.clear(); MAT.clear(); MARQUES.clear(); PROTO.clear(); SOUPLES.clear()
LEGER = os.environ.get('ZLEG') == '1'; DENS = .42 if LEGER else 1.0; GROS = 1.45 if LEGER else 1.0   # version téléphone : moins de feuilles, plus grandes
SOUPLES = []; LOTS = {}; LAMPES = []; MAT = {}; MARQUES = {}; PROTO = {}
lin = lambda h: [((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16)/255/12.92 for i in (1, 3, 5)]
def img(f, nc=False):
    k = os.path.basename(f); im = bpy.data.images.get(k) or bpy.data.images.load(f); im.name = k
    if nc: im.colorspace_settings.name = 'Non-Color'
    return im
def chemin(t, s):
    a = f'{PUB}/t/{t}{s}.webp'
    return a
def matiere(n):
    if n in MAT: return MAT[n]
    s = SPEC[n]; m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; c = (*lin(s['c']), 1)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = min(1, s.get('r', .6)); b.inputs['Metallic'].default_value = s.get('m', 0)
    if 'e' in s: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = s['e']
    if 'verre' in s: b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = s['verre']; b.inputs['Roughness'].default_value = s.get('r', .05)
    if s.get('feuille'): m.use_backface_culling = False
    if 'tex' in s and 'e' in s:
        t = N.new('ShaderNodeTexImage'); t.image = img(chemin(s['tex'], '')); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = c; L.new(t.outputs[0], x.inputs[6]); L.new(x.outputs[2], b.inputs['Emission Color'])
    elif 'tex' in s:
        t = N.new('ShaderNodeTexImage'); t.image = img(chemin(s['tex'], ''))
        if s.get('decoupe'): L.new(t.outputs[1], b.inputs['Alpha'])
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = c
        L.new(t.outputs[0], x.inputs[6]); L.new(x.outputs[2], b.inputs['Base Color'])
        o = N.new('ShaderNodeTexImage'); o.image = img(chemin(s['tex'], '-o'), True); sp = N.new('ShaderNodeSeparateColor'); L.new(o.outputs[0], sp.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = s.get('r', 1); L.new(sp.outputs[1], mu.inputs[0]); L.new(mu.outputs[0], b.inputs['Roughness'])
        if s.get('m'): L.new(sp.outputs[2], b.inputs['Metallic'])
        q = N.new('ShaderNodeTexImage'); q.image = img(chemin(s['tex'], '-n'), True); nm = N.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = s.get('n', 1); L.new(q.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
        for z in (t, o, q):
            u = N.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'; L.new(u.outputs[0], z.inputs[0])
    MAT[n] = m; return m
# --- Formes : chaque fonction rend un tableau (sommets, faces, uv|None) prêt à poser ---
T = lambda x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1: Matrix.LocRotScale(Vector((x, y, z)), Euler((rx, ry, rz)), Vector((s, s, s)) if not hasattr(s, '__len__') else Vector(s))
def depuis(me):
    n = len(me.vertices); v = np.empty(n*3); me.vertices.foreach_get('co', v); return v.reshape(-1, 3), [tuple(p.vertices) for p in me.polygons], None
def boite(x, y, z, b=.012):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts)
    if b: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(b, x/3, y/3, z/3), segments=1, affect='EDGES')
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); r = depuis(me); bpy.data.meshes.remove(me); return r
def tour(pts, n=24, ferme=True):
    # le profil est remis dans le sens qui tourne les faces vers l'extérieur : sinon la lumière cuite serait celle de l'intérieur
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(pts, list(pts[1:])+[pts[0]])) < 0: pts = list(pts)[::-1]
    v = []; f = []; k = len(pts)
    for i in range(n):
        a = 2*pi*i/n
        for r, z in pts: v.append((r*math.cos(a), r*math.sin(a), z))
    for i in range(n):
        for j in range(k-1): f.append((i*k+j, ((i+1) % n)*k+j, ((i+1) % n)*k+j+1, i*k+j+1))
    return np.array(v), f, None
def cyl(r, h, n=16, r2=None): r2 = r if r2 is None else r2; return tour([(0, 0), (r, 0), (r2, h), (0, h)], n)
def bille(r, n=12):
    return tour([(r*math.sin(pi*i/(n//2+2)), -r*math.cos(pi*i/(n//2+2))) for i in range(n//2+3)], n)
def tube(pts, r, n=8, lisse=6):
    """Tube le long de points, rayon constant ou liste."""
    P = [Vector(p) for p in pts]; Q = []
    if lisse and len(P) > 2:
        for i in range(len(P)-1):
            a, b, c, d = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
            for k in range(lisse): t = k/lisse; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        Q.append(P[-1])
    else: Q = P
    v = []; f = []; m = len(Q); up = Vector((0, 0, 1)) if abs((Q[1]-Q[0]).normalized().z) < .9 else Vector((1, 0, 0)); x = None
    for i, q in enumerate(Q):
        t = (Q[min(i+1, m-1)]-Q[max(i-1, 0)]).normalized(); x = (x-t*x.dot(t)).normalized() if x else t.cross(up).normalized(); y = t.cross(x); rr = r if not hasattr(r, '__len__') else np.interp(i/(m-1), np.linspace(0, 1, len(r)), r)
        for k in range(n): a = 2*pi*k/n; v.append(q+(x*math.cos(a)+y*math.sin(a))*rr)
    for i in range(m-1):
        for k in range(n): f.append((i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k))
    f.append(tuple(range(n-1, -1, -1))); f.append(tuple((m-1)*n+k for k in range(n)))
    return np.array([tuple(p) for p in v]), f, None
def arc(l, jambe, lobes=0, ouvert=1.12, n=28, pointe=.1):
    """Contour d'une ouverture outrepassée (x, z), du bas droit au bas gauche."""
    r = l/2*ouvert; a0 = math.acos(1/ouvert); cz = jambe+r*math.sin(a0); P = [(l/2, 0), (l/2, jambe)]; n = lobes*8 if lobes else n
    for i in range(n+1):
        k = i/n; a = -a0+(pi+2*a0)*k; c = 1+.085*(abs(math.sin(k*lobes*pi))-.55) if lobes else 1; q = 1+pointe*max(0, 1-abs(k-.5)*7)**1.6; P.append((math.cos(a)*r*c, cz+math.sin(a)*r*c*q))
    return P+[(-l/2, jambe), (-l/2, 0)]
haut_arc = lambda l, jambe, ouvert=1.12: jambe+l/2*ouvert*(math.sin(math.acos(1/ouvert))+1.1)
def plaque(contour, trous=(), ep=.3, bis=.012):
    """Plaque verticale (x, z) d'épaisseur ep selon y, arêtes adoucies, trous découpés."""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(ep/2-bis, .0005); cu.bevel_depth = bis; cu.bevel_resolution = 0; cu.offset = -bis
    for P in [contour, *trous]:
        s = cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u = True
        for p, (x, z) in zip(s.points, P): p.co = (x, z, 0, 1)
    o = bpy.data.objects.new('p', cu); me = o.to_mesh(); v, f, _ = depuis(me); o.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), f, None
rect = lambda x0, z0, x1, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def lisere(P, r, y=0, n=6): return tube([(x, y, z) for x, z in P], r, n, 0)
def plan(x, y, nx=1, ny=1):
    v = [((i/nx-.5)*x, (j/ny-.5)*y, 0) for j in range(ny+1) for i in range(nx+1)]; f = [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
    return np.array(v), f, None
def poser(g, m, M=None, lot='mur', uv=None):
    """Range une forme dans un lot. lot 'mur' : lumière en carte ; 'fin' : lumière aux sommets ; 'sol…' : sol réfléchissant."""
    v, f, u = g; 
    if M is not None: a = np.array(M); v = v @ a[:3, :3].T+a[:3, 3]; f = [q[::-1] for q in f] if np.linalg.det(a[:3, :3]) < 0 else f
    LOTS.setdefault(lot, []).append((v, f, m, u if uv is None else uv))
def proto(k, f):
    if k not in PROTO: PROTO[k] = f()
    return PROTO[k]
def lampe(x, y, z, w=30, c='#ffb469', r=.08, genre='POINT', rot=(0, 0, 0), t=1.0): LAMPES.append((x, y, z, w, c, r, genre, rot, t))
def souple(genre, a, b=(0, 0, 0), r=1.0): SOUPLES.append((genre, tuple(a), tuple(b), r))   # ce qui se balance : pendule, ligne, palmier
def souplesse(o):
    """Bras de levier de chaque sommet sous son point d'attache (0 à 1 pour 3 m) : le site s'en sert pour balancer lustres, lanternes, guirlandes, palmes et toiles."""
    me = o.data; n = len(me.vertices); v = np.empty(n*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); w = np.zeros(n)
    noms = [m.name.split('.')[0] for m in me.materials]; mi = np.zeros(n, 'i'); 
    for p in me.polygons: mi[list(p.vertices)] = p.material_index
    est = lambda *q: np.isin(mi, [i for i, x in enumerate(noms) if x in q])
    for g, a, b, r in SOUPLES:
        a = np.array(a); b = np.array(b)
        if g == 'pendule': d = np.hypot(v[:, 0]-a[0], v[:, 1]-a[1]) < r; q = d & (v[:, 2] < a[2]+.02) & (v[:, 2] > b[2]); w[q] = np.maximum(w[q], (a[2]-v[q, 2])/3)
        elif g == 'ligne':
            ab = b-a; t = np.clip(((v[:, :2]-a[:2]) @ ab[:2])/(ab[:2] @ ab[:2]), 0, 1); d = np.hypot(*(v[:, :2]-(a[:2]+t[:, None]*ab[:2])).T); z = a[2]+t*ab[2]; q = est('lampe', 'fer') & (d < .12) & (v[:, 2] < z+.03) & (v[:, 2] > z-r-.3); w[q] = np.maximum(w[q], (z[q]-v[q, 2])/3)
        elif g == 'palmier': d = np.hypot(v[:, 0]-a[0], v[:, 1]-a[1]); q = est('palme') & (d < 3.8); w[q] = np.maximum(w[q], (d[q]/3.4)**1.6*.55)
    q = est('fleur', 'feuille', 'fleurdecor', 'voilage'); w[q] = np.maximum(w[q], .05); return np.clip(w, 0, 1)
def marque(k, *v): MARQUES.setdefault(k, []).extend(v)
def importer(nom, tri=None, taille=1024):
    """Objet Poly Haven (CC0) à l'échelle réelle : rend [(sommets, faces, uv, matière)], textures rangées avec celles du site."""
    k = f'ph_{nom}_{tri}'
    if k in PROTO: return PROTO[k]
    from PIL import Image
    J = json.load(open(f'{PH}/mod/{nom}/{nom}.gltf')); T_ = J.get('textures', []); im = lambda t: f"{PH}/mod/{nom}/"+J['images'][T_[t['index']]['source']]['uri'] if t else None
    for i, m in enumerate(J['materials']):
        p = m.get('pbrMetallicRoughness', {}); n = f'ph_{nom}' if len(J['materials']) == 1 else f"ph_{nom}_{i}"; q = dict(tex=n, ech=1, c='#ffffff', r=1, n=1); m['z'] = n; d = im(p.get('baseColorTexture'))
        if m.get('alphaMode', 'OPAQUE') != 'OPAQUE': q['decoupe'] = 1; q['feuille'] = 1
        for f, suf in ((d, ''), (im(m.get('normalTexture')), '-n'), (im(p.get('metallicRoughnessTexture')), '-o')):
            c = f'{PUB}/t/{n}{suf}.webp'
            if f and not os.path.exists(c): x = Image.open(f); x = x.convert('RGBA' if q.get('decoupe') and suf == '' else 'RGB'); x.thumbnail((taille, taille), Image.LANCZOS); x.save(c, quality=80, method=5)
            if not f and not os.path.exists(c): Image.new('RGB', (4, 4), {'': (200, 200, 200), '-n': (128, 128, 255), '-o': (255, int(p.get('roughnessFactor', .6)*255), int(p.get('metallicFactor', 0)*255))}[suf]).save(c)
        if p.get('metallicRoughnessTexture') and p.get('metallicFactor', 1) > 0: q['m'] = 1
        SPEC[n] = q
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/mod/{nom}/{nom}.gltf'); ob = [o for o in bpy.data.objects if o not in av]; ms = [o for o in ob if o.type == 'MESH']; tt = sum(len(p.vertices)-2 for o in ms for p in o.data.polygons); R = []; Z = {m['name']: m['z'] for m in J['materials']}
    bpy.context.view_layer.update()
    for o in ms:
        if tri and tt > tri: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tri/tt
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); A = np.array(o.matrix_world); v = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ A[:3, :3].T+A[:3, 3]; q = np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv', q); uv = q.reshape(-1, 2)
        for i, ma in enumerate(me.materials):
            t = [(tuple(l.vertices), tuple(l.loops)) for l in me.loop_triangles if l.material_index == i]
            if not t: continue
            idx = sorted({j for a, _ in t for j in a}); re_ = {j: i_ for i_, j in enumerate(idx)}; nm = Z.get(ma.name) or next(z for kk, z in Z.items() if ma.name.startswith(kk)); R.append((v[idx], [tuple(re_[j] for j in a) for a, _ in t], np.array([uv[j] for _, b in t for j in b]), nm))
        e.to_mesh_clear()
    for o in ob: bpy.data.objects.remove(o)
    PROTO[k] = R; return R
def poser_ph(nom, M, lot='fin', tri=None):
    for v, f, u, m in importer(nom, tri): poser((v, f, u), m, M, lot)

def objet(nom, L, lisse=38):
    """Assemble un lot en un seul objet, une matière par emplacement, uv en mètres."""
    V, F, MI, UV, noms = [], [], [], [], []; b = 0; U2 = []
    for v, f, m, u in L:
        if m not in noms: noms.append(m)
        i = noms.index(m); V.append(v); F += [tuple(q+b for q in p) for p in f]; MI += [i]*len(f); b += len(v); U2.append((u, sum(len(p) for p in f)))
    me = bpy.data.meshes.new(nom); me.from_pydata(np.vstack(V).tolist(), [], F); me.polygons.foreach_set('material_index', MI)
    for m in noms: me.materials.append(matiere(m))
    me.update(); n = len(me.loops); vi = np.empty(n, 'i'); me.loops.foreach_get('vertex_index', vi); co = np.vstack(V)[vi]; pl = np.repeat(np.arange(len(me.polygons)), [len(p) for p in F]); nn = np.empty(len(me.polygons)*3); me.polygons.foreach_get('normal', nn); nn = np.abs(nn.reshape(-1, 3))[pl]; e = np.array([SPEC[m].get('ech', 1) if m in SPEC else 1 for m in noms])[np.array(MI)[pl]]
    ax = nn.argmax(1); uv = np.where((ax == 0)[:, None], co[:, [1, 2]], np.where((ax == 1)[:, None], co[:, [0, 2]], co[:, [0, 1]]))/e[:, None]; j = 0
    for u, k in U2:
        if u is not None: uv[j:j+k] = u
        j += k
    nu = np.array(['tex' not in SPEC.get(m, {}) for m in noms])[np.array(MI)[pl]]; uv[nu] = 0
    uv = np.round(uv*512)/512; me.uv_layers.new(name="UVMap").data.foreach_set("uv", uv.ravel().astype("f"))
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); choisir(o)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(lisse)); return o
def choisir(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def ciel(nom=None, force=1, rot=0, uni=None):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; b = N['Background']
    if uni: b.inputs[0].default_value = (*lin(uni), 1); b.inputs[1].default_value = force; return
    t = N.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{PH}/hdri/{nom}.hdr'); m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, rot); c = N.new('ShaderNodeTexCoord'); L.new(c.outputs[0], m.inputs[0]); L.new(m.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs[0]); b.inputs[1].default_value = force
def rendu(spp=64, l=960, h=540, vue='AgX'):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 4; S.cycles.glossy_bounces = 3; S.cycles.transmission_bounces = 4; S.cycles.sample_clamp_indirect = 6; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.use_adaptive_sampling = True
    S.render.resolution_x = l; S.render.resolution_y = h; S.view_settings.view_transform = vue; S.render.use_persistent_data = True; return S
def lumieres():
    for i, (x, y, z, w, c, r, g, rot, t) in enumerate(LAMPES):
        l = bpy.data.lights.new(f'l{i}', g); l.energy = w; l.color = lin(c)
        if g == 'AREA': l.shape = 'RECTANGLE'; l.size = r[0]; l.size_y = r[1]
        elif g == 'SPOT': l.shadow_soft_size = r; l.spot_size = t; l.spot_blend = .8
        else: l.shadow_soft_size = r
        o = bpy.data.objects.new(f'l{i}', l); o.location = (x, y, z); o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); o.visible_camera = False
def photo(f, pos, cible, focale=35, spp=48, l=960, h=540, expo=0):
    S = rendu(spp, l, h); S.view_settings.exposure = expo; c = bpy.data.cameras.new('c'); c.lens = focale; c.clip_end = 900; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(cible)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o; S.render.image_settings.file_format = 'PNG'; S.render.filepath = f; bpy.ops.render.render(write_still=True)
def panorama(f, pos, l=512, spp=96):
    """Panorama HDR rendu depuis un point : il éclaire et se reflète dans les objets mobiles du site."""
    S = rendu(spp, l, l//2, 'Standard'); S.view_settings.exposure = 0; c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('p', c); S.collection.objects.link(o); o.location = pos; o.rotation_euler = (pi/2, 0, 0); S.camera = o; S.render.image_settings.file_format = 'HDR'; S.render.filepath = f; bpy.ops.render.render(write_still=True)
def env(nom, pos, m=40, l=512):
    """Le même panorama, rangé pour le site : racine carrée de la lumière sur 8 bits."""
    from ciels import lire; from PIL import Image
    f = f'{TMP}/{nom}.hdr'; panorama(f, pos, l); a = lire(f); Image.fromarray((np.sqrt(np.clip(a/m, 0, 1))*255+.5).astype('uint8')).save(f'{PUB}/m/{nom}-env.webp', quality=94, method=6); print('PANORAMA', nom, a.shape, float(a.mean()), float(a.max()), flush=True)
def cuire(o, taille=2048, spp=160, plage=6.0, f=None):
    """Cuit la lumière reçue (sans la couleur) dans une carte ou aux sommets."""
    S = rendu(spp); S.render.bake.use_pass_direct = S.render.bake.use_pass_indirect = True; S.render.bake.use_pass_color = False; S.render.bake.margin = 8; S.cycles.bake_type = 'DIFFUSE'; choisir(o); me = o.data
    # un métal ne reçoit pas de lumière diffuse : il est rendu mat le temps de la cuisson, sinon sa carte serait noire
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if b:
            for e in ('Metallic', 'Normal', 'Transmission Weight'):
                for l in list(b.inputs[e].links): m.node_tree.links.remove(l)
            b.inputs['Metallic'].default_value = 0; b.inputs['Transmission Weight'].default_value = 0
    # le relief des textures ne sert pas à cuire une lumière basse définition
    if f:
        if 'UVLum' in me.uv_layers: me.uv_layers.active = me.uv_layers['UVLum']
        else:
            uv = me.uv_layers.new(name='UVLum'); me.uv_layers.active = uv; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015, area_weight=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=0.0015); bpy.ops.object.mode_set(mode='OBJECT')
        im = bpy.data.images.new('lum_'+o.name, taille, taille, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
        for m in me.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; n.name = 'cible'; m.node_tree.nodes.active = n
        bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES', margin=8, uv_layer='UVLum')
        for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes['cible'])
        a = np.empty(taille*taille*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(taille, taille, 4)[..., :3]; a = debruiter(a)[::-1]; ecrire(a, f, plage)
        me.uv_layers.active = me.uv_layers['UVMap']; print('CUIT', o.name, taille, 'max', float(a.max()), 'moy', float(a.mean()), 'Ko', os.path.getsize(f)//1024, flush=True)
    else:
        c = me.color_attributes.new('Lum', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = c; bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS')
        a = np.empty(len(me.vertices)*4, 'f'); c.data.foreach_get('color', a); a = feuillage_clair(o, a.reshape(-1, 4)); a[:, :3] = np.sqrt(np.clip(a[:, :3]/plage, 0, 1)); np.save(f'{TMP}/{bpy.context.scene.name}_{o.name}_lum.npy', a); a[:, 3] = 1-souplesse(o); c.data.foreach_set('color', a.ravel()); print('CUIT sommets', o.name, len(me.vertices), 'souples', int((a[:, 3] < .999).sum()), 'moy', float((a[:, :3]**2).mean()*plage), flush=True)
def feuillage_clair(o, a):
    """Les feuilles laissent passer la lumière : chacune prend la moyenne, un peu relevée, de ce que reçoivent ses voisines sur leurs deux faces."""
    from scipy.spatial import cKDTree
    me = o.data; n = len(me.vertices); mi = np.zeros(n, 'i')
    for p in me.polygons: mi[list(p.vertices)] = p.material_index
    L = [i for i, m in enumerate(me.materials) if m.name.split('.')[0] in ('feuille', 'fleur', 'palme', 'fleurdecor', 'menthe', 'rosea', 'roseb')]; q = np.isin(mi, L)
    if q.sum() < 30: return a
    v = np.empty(n*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)[q]; c = a[q, :3]; _, i = cKDTree(v).query(v, k=28, workers=-1); m = c[i]; h = np.sort(m, 1)[:, 14:].mean(1); a[q, :3] = c*.3+h*.8; return a
def debruiter(a):
    """Débruitage OpenImageDenoise de Blender, par le compositeur : peu d'échantillons suffisent."""
    h, w = a.shape[:2]; S = bpy.context.scene; im = bpy.data.images.new('src', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; b = np.ones((h, w, 4), 'f'); b[..., :3] = a; im.pixels.foreach_set(b.ravel()); im.update()
    N = bpy.data.scenes.new('debruit'); c = bpy.data.objects.new('camd', bpy.data.cameras.new('camd')); N.collection.objects.link(c); N.camera = c; N.render.engine = 'CYCLES'; N.cycles.samples = 1
    g = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); N.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); i = g.nodes.new('CompositorNodeImage'); i.image = im; d = g.nodes.new('CompositorNodeDenoise'); d.inputs['HDR'].default_value = True; o = g.nodes.new('NodeGroupOutput'); g.links.new(i.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    R = N.render; R.resolution_x, R.resolution_y, R.resolution_percentage = w, h, 100; R.use_compositing = True; R.compositor_device = 'CPU'; R.image_settings.file_format = 'OPEN_EXR'; R.image_settings.color_depth = '32'; R.filepath = f'{TMP}/dn{os.getpid()}.exr'; N.view_settings.view_transform = 'Raw'
    bpy.ops.render.render(write_still=True, scene=N.name); r = bpy.data.images.load(R.filepath); r.colorspace_settings.name = 'Non-Color'; q = np.empty(w*h*4, 'f'); r.pixels.foreach_get(q); os.remove(R.filepath); bpy.data.images.remove(r); bpy.data.images.remove(im); bpy.data.scenes.remove(N); return np.maximum(q.reshape(h, w, 4)[..., :3], 0)
def ecrire(a, f, plage):
    from PIL import Image
    Image.fromarray((np.sqrt(np.clip(a/plage, 0, 1))*255+.5).astype('uint8')).save(f, quality=88, method=5)
def sortir(nom, objs, plage=6.0):
    for o in bpy.data.objects: o.select_set(o in objs)
    for o in objs: o['plage'] = plage
    noter({m.name for o in objs for m in o.data.materials}); objs[0]['marques'] = json.dumps(MARQUES)
    f = f'{TMP}/{nom}.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_tangents=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    print('SORTIE', nom, sum(len(p.vertices)-2 for o in objs for p in o.data.polygons), 'triangles', os.path.getsize(f)//1024, 'Ko', flush=True)
def noter(noms):
    """Écrit pour le site la fiche des matières réellement utilisées."""
    f = ICI+'/../src/stage/matieres.json'; d = json.load(open(f)) if os.path.exists(f) else {}; d.update({n: SPEC[n] for n in noms}); json.dump(dict(sorted(d.items())), open(f, 'w'), indent=1, ensure_ascii=False)

def dans(M, f, *a, **k):
    """Exécute une forme dans un autre repère : pièces, lampes, repères et attaches suivent."""
    av = {q: len(v) for q, v in LOTS.items()}; nl = len(LAMPES); nm = len(MARQUES.get('lueurs', [])); ns = len(SOUPLES); r = f(*a, **k); A = np.array(M); neg = np.linalg.det(A[:3, :3]) < 0
    for q in LOTS:
        for i in range(av.get(q, 0), len(LOTS[q])): v, fa, m, u = LOTS[q][i]; LOTS[q][i] = (v @ A[:3, :3].T+A[:3, 3], [p[::-1] for p in fa] if neg else fa, m, u)
    for i in range(nl, len(LAMPES)): l = LAMPES[i]; p = M @ Vector(l[:3]); LAMPES[i] = (*p, *l[3:])
    L = MARQUES.get('lueurs', [])
    for i in range(nm, len(L)): x, z, ny, e = L[i]; p = M @ Vector((x, -ny, z)); L[i] = [round(p.x, 2), round(p.z, 2), round(-p.y, 2), e]
    for i in range(ns, len(SOUPLES)): g, p, q, e = SOUPLES[i]; SOUPLES[i] = (g, tuple(M @ Vector(p)), tuple(M @ Vector(q)), e)
    return r

def cuisson(nom, objs, point, fins=('fin',), grand=2048, apres=None):
    """Cuit et exporte une zone en deux fichiers : murs et sols (lumière en carte), détails (lumière aux sommets), plus une version téléphone des détails."""
    F = [o for q, o in objs.items() if q in fins]; G = [(q, o) for q, o in objs.items() if q not in fins]
    details = LEGER or os.environ.get('ZFIN') == '1'
    if not details:
        for q, o in G: cuire(o, grand if q == 'mur' else 1024, 16, 6.0, f'{PUB}/m/{nom}-{q}.webp')
    for o in F: cuire(o, 0, 12, 6.0, None)
    if apres and not details: apres(objs)
    if not details: env(nom, point); sortir(nom, [o for _, o in G])
    sortir(nom+('-fin-m' if LEGER else '-fin'), F)
