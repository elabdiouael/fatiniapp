"""Petite forge Blender de Zeffelys : volumes par sections, tubes, tours, décalques posés sur une surface, occlusion par sommet, export."""
import bpy, bmesh, math, sys, os, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
pi = math.pi
PIECES = []   # (noeud, matiere, v, f, lisse)
def neuf(): bpy.ops.wm.read_factory_settings(use_empty=True); PIECES.clear()
def arr(v): return np.asarray(v, float).reshape(-1, 3)
def pose(noeud, mat, vf, lisse=True, M=None, miroir=False):
    v, f = arr(vf[0]), [tuple(int(i) for i in q) for q in vf[1]]
    if M is not None: v = v @ np.array(M.to_3x3()).T + np.array(M.translation); f = [q[::-1] for q in f] if M.to_3x3().determinant() < 0 else f
    PIECES.append((noeud, mat, v, f, lisse))
    if miroir: w = v.copy(); w[:, 0] *= -1; PIECES.append((noeud, mat, w, [q[::-1] for q in f], lisse))
    return v, f
def mesh(v, f, nom='x'):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(p) for p in v], [], f); me.update(); return me
def tables(me): n = len(me.vertices); v = np.empty(n*3); me.vertices.foreach_get('co', v); return v.reshape(-1, 3), [tuple(p.vertices) for p in me.polygons]
def modifie(vf, *mods):
    """mods : (type, {réglages}) appliqués dans l'ordre."""
    o = bpy.data.objects.new('t', mesh(*vf)); bpy.context.collection.objects.link(o)
    for t, r in mods:
        m = o.modifiers.new(t, t); [setattr(m, k, x) for k, x in r.items()]
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); r = tables(me); bpy.data.objects.remove(o); return r
def catmull(P, k):
    P = np.asarray(P, float); n = len(P); r = []
    for i in range(n-1):
        a, b, c, d = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, n-1)]
        for j in range(k): t = j/k; r.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    r.append(P[-1]); return np.array(r)
def grille(R, ferme=True, bouts=True):
    """R : anneaux (n, m, 3) reliés l'un à l'autre."""
    R = np.asarray(R, float); n, m = R.shape[:2]; f = [(i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j) for i in range(n-1) for j in range(m if ferme else m-1)]
    if bouts and ferme: f += [tuple(range(m))[::-1], tuple((n-1)*m+j for j in range(m))]
    return R.reshape(-1, 3), f
def coque(stations, kl=3, kt=3, bouts=True):
    """stations : [(y, [(x, z) du haut vers le bas, moitié droite])] ; rend la coque entière, lissée dans les deux sens."""
    Y = np.array([s[0] for s in stations], float); S = np.array([s[1] for s in stations], float); L = []
    for s in S: d = catmull(s, kt); L.append(np.vstack([d, (d*[-1, 1])[-2:0:-1]]))
    L = np.array(L); T = np.concatenate([np.repeat(Y[:, None, None], L.shape[1], 1), L], 2); T = catmull(T.reshape(len(T), -1), kl).reshape(-1, L.shape[1], 3)
    R = np.stack([T[..., 1], T[..., 0], T[..., 2]], 2); return orienter(grille(R, True, bouts))
def orienter(vf):
    bm = bmesh.new(); me = mesh(*vf); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return tables(me)
def tube(P, r, n=10, k=5, bouts=True):
    P = catmull(P, k) if k > 1 else np.asarray(P, float); m = len(P); r = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(m, r)
    t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(t[0], [0, 0, 1]); u = u if np.linalg.norm(u) > .1 else np.cross(t[0], [0, 1, 0]); R = []
    for i in range(m):
        u = u - t[i]*np.dot(u, t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); a = np.linspace(0, 2*pi, n, False); R.append(P[i]+r[i]*(np.cos(a)[:, None]*u+np.sin(a)[:, None]*w))
    return orienter(grille(R, True, bouts))
def tour(profil, n=40, axe='x', c=(0, 0, 0)):
    """profil : [(rayon, position sur l'axe)], fermé."""
    a = np.linspace(0, 2*pi, n, False); R = []
    for t in a: R.append([(h, r*math.cos(t), r*math.sin(t)) if axe == 'x' else (r*math.cos(t), r*math.sin(t), h) if axe == 'z' else (r*math.cos(t), h, r*math.sin(t)) for r, h in profil])
    R = np.array(R+[R[0]]); m = len(profil); v = R[:-1].reshape(-1, 3)+np.array(c); f = [(i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+(j+1) % m, i*m+(j+1) % m) for i in range(n) for j in range(m)]; return orienter((v, f))
def bloc(x, y, z, sx, sy, sz, r=.02, seg=3, eff=(1, 1), sub=0):
    """boîte arrondie ; eff : rétrécissement du haut en x et y."""
    v = np.array([(a*sx/2*(eff[0] if c > 0 else 1), b*sy/2*(eff[1] if c > 0 else 1), c*sz/2) for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)]); f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    v, f = modifie((v, f), ('BEVEL', dict(width=min(r, sx/2.01, sy/2.01, sz/2.01), segments=seg, limit_method='NONE')), *([('SUBSURF', dict(levels=sub))] if sub else [])); return v+np.array([x, y, z]), f
def bille(x, y, z, rx, ry=None, rz=None, n=20): ry, rz = ry or rx, rz or rx; v, f = tour([(math.sin(pi*i/n), -math.cos(pi*i/n)) for i in range(n+1)], n*2, 'z'); return v*[rx, ry, rz]+[x, y, z], f
def tourne(vf, R, c=(0, 0, 0)): c = np.array(c); return (arr(vf[0])-c) @ np.array(R).T+c, vf[1]
rot = lambda ax, deg: Matrix.Rotation(math.radians(deg), 3, ax)
def bvh(*vfs):
    V, F, b = [], [], 0
    for v, f in vfs: V += [Vector(p) for p in v]; F += [tuple(i+b for i in q) for q in f]; b += len(v)
    return BVHTree.FromPolygons(V, F)
def decalque(poly, arbre, sens='-y', dec=.004, ep=.004, pas=.02, loin=3):
    """polygone (a, b) projeté sur une surface : sens '-y' regarde depuis l'avant (x, z), '+x' depuis la droite (y, z), 'z' depuis le haut (x, y)."""
    bm = bmesh.new(); vs = [bm.verts.new((a, b, 0)) for a, b in poly]; bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(7):
        e = [x for x in bm.edges if x.calc_length() > pas]
        if not e: break
        bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); v, f = tables(me); d = {'-y': (0, 1, 0), '+x': (-1, 0, 0), 'z': (0, 0, -1), '+y': (0, -1, 0)}[sens]; o = []; der = None
    for a, b, _ in v:
        p = {'-y': (a, -loin, b), '+x': (loin, a, b), 'z': (a, b, loin), '+y': (a, loin, b)}[sens]; h = arbre.ray_cast(Vector(p), Vector(d)); q = h[0] if h[0] is not None else None
        o.append(None if q is None else np.array(q)-np.array(d)*(dec+ep))
    bon = [q for q in o if q is not None]
    for i, q in enumerate(o):
        if q is None: a, b = v[i][:2]; g = min(bon, key=lambda k: (k[0]-a)**2+(k[2]-b)**2 if sens in ('-y', '+y') else (k[1]-a)**2+(k[2]-b)**2 if sens == '+x' else (k[0]-a)**2+(k[1]-b)**2); o[i] = g
    w = np.array(o); n = len(w); bas = w+np.array(d)*ep; cote = {}
    for q in f:
        for i in range(len(q)): e = (q[i], q[(i+1) % len(q)]); cote[e] = 1
    b = [e for e in cote if (e[1], e[0]) not in cote]; return orienter((np.vstack([w, bas]), f+[tuple(i+n for i in q[::-1]) for q in f]+[(x, x+n, y+n, y) for x, y in b]))
def bande(P, l):
    """ligne (a, b) épaissie en polygone, effilée aux bouts."""
    P = catmull(P, 6); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1); e = l*np.clip(np.sin(np.linspace(0, pi, len(P)))*1.6, .12, 1)[:, None]; return [tuple(p) for p in np.vstack([P+n*e, (P-n*e)[::-1]])]
def corps_souple(caps, voxel=.014, lisse=10, plis=0, but=6000):
    """capsules (p, q, r1, r2) fondues en un volume, puis lissées : le costume du pilote."""
    V, F, b = [], [], 0
    for p, q, r1, r2 in caps:
        v, f = tube([p, q], [r1, r2], 18, 6); V.append(v); F += [tuple(i+b for i in g) for g in f]; b += len(v)
        for c, r in ((p, r1), (q, r2)): v, f = bille(*c, r, n=12); V.append(v); F += [tuple(i+b for i in g) for g in f]; b += len(v)
    v, f = modifie((np.vstack(V), F), ('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=lisse)))
    if plis:
        t = bpy.data.textures.new('plis', 'CLOUDS'); t.noise_scale = .07; t.noise_depth = 2; v, f = modifie((v, f), ('DISPLACE', dict(texture=t, strength=plis, mid_level=.5)))
    k = sum(len(q)-2 for q in f); return modifie((v, f), ('DECIMATE', dict(ratio=min(1, but/k))))

# ---------- matières pour les rendus et rangement ----------
MATS = {}
def mat(n, c, m=0., r=.5, e=0, alpha=1, coat=0, trans=0):
    x = bpy.data.materials.get(n) or bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; l = [((v/255+.055)/1.055)**2.4 if v > 10 else v/3294.6 for v in (int(c[i:i+2], 16) for i in (1, 3, 5))]
    b.inputs['Base Color'].default_value = (*l, 1); b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r; b.inputs['Alpha'].default_value = alpha; b.inputs['Coat Weight'].default_value = coat; b.inputs['Transmission Weight'].default_value = trans
    if e: b.inputs['Emission Color'].default_value = (*l, 1); b.inputs['Emission Strength'].default_value = e
    MATS[n] = x; return x
def objets(angle=38):
    """un objet par noeud et par matière."""
    G = {}; [G.setdefault((a, b), []).append((v, f, s)) for a, b, v, f, s in PIECES]; r = []
    for (nd, mt), L in G.items():
        V, F, S, b = [], [], [], 0
        for v, f, s in L: V.append(v); F += [tuple(i+b for i in q) for q in f]; S += [s]*len(f); b += len(v)
        me = mesh(np.vstack(V), F, f'{nd}.{mt}'); me.polygons.foreach_set('use_smooth', S); me.materials.append(MATS[mt]); me.set_sharp_from_angle(angle=math.radians(angle)); o = bpy.data.objects.new(f'{nd}.{mt}', me); bpy.context.collection.objects.link(o); r.append(o)
    return r
def monde(haut='#0a1a5c', bas='#02040f', k=.6, exr=None, tour_=0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; b = N['Background']
    if exr: t = N.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(exr); mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = tour_; L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs[0])
    else: b.inputs[0].default_value = (*[(int(haut[i:i+2], 16)/255)**2.2 for i in (1, 3, 5)], 1)
    b.inputs[1].default_value = k
def aire(p, cible, w, c='#ffffff', t=1, t2=None, groupe=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = w; l.size = t; l.color = [(int(c[i:i+2], 16)/255)**2.2 for i in (1, 3, 5)]
    if t2: l.shape = 'RECTANGLE'; l.size_y = t2
    o = bpy.data.objects.new('a', l); o.location = p; o.rotation_euler = (Vector(cible)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def rendu(f, pos, cible, focale=50, l=900, h=600, spp=48, expo=0, fond=False, vue='AgX', haut=(0, 0, 1), fmt='PNG'):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.resolution_x = l; s.render.resolution_y = h; s.view_settings.view_transform = vue; s.view_settings.exposure = expo; s.render.film_transparent = fond
    s.render.image_settings.file_format = fmt; s.render.image_settings.color_mode = 'RGBA' if fond else 'RGB'; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); c.name = 'cam'
    if c.name not in s.collection.all_objects: s.collection.objects.link(c)
    c.data.lens = focale; c.location = pos; c.rotation_euler = (Vector(cible)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); s.camera = c; s.render.filepath = f; bpy.ops.render.render(write_still=True)
def occlusion(objs, d=.5, spp=48):
    """occlusion cuite dans la couleur des sommets : l'ombre au creux des pièces, sans texture."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = d
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if not o.data.color_attributes: o.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
        o.data.color_attributes.active_color_index = 0; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
def allege(o, ratio):
    if ratio >= 1: return
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
def tri(objs): return sum(len(p.vertices)-2 for o in objs for p in o.data.polygons)
def sort(f, objs, couleurs=True):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE' if couleurs else 'NONE', export_all_vertex_colors=False)
