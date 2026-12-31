"""python sort_moto.py : exporte la moto complète (gros plan) et la légère (cortège), occlusion dans les sommets."""
import sys; exec(open('moto.py').read())
monde(k=1); mat('sol0', '#777777'); v, f = bloc(0, 0, -.02, 8, 8, .04, .001); me = mesh(v, f); sol = bpy.data.objects.new('sol0', me); bpy.context.collection.objects.link(sol)
o = objets()
for x in o:
    if x.name.endswith('.V'): x.visible_diffuse = False; x.hide_render = False
import copy
def niveau(nom, r):
    L = []
    for x in o: y = x.copy(); y.hide_render = False; y.data = x.data.copy(); bpy.context.collection.objects.link(y); L.append(y); allege(y, min(1, r.get(x.name.split('.')[1], r['*'])))
    for x in o: x.hide_render = True
    occlusion(L, .45, 32); print(nom, tri(L)); sort(f'/root/lab/{nom}.glb', L)
    for y in L: bpy.data.objects.remove(y)
niveau('moto', {'*': .42, 'P': .55, 'J': .5, 'L': .5, 'V': .4, 'K': .5, 'W': .5}); niveau('moto-l', {'*': .07, 'P': .13, 'O': .10, 'J': .16, 'S': .09, 'N': .05, 'L': .15, 'D': .2, 'V': .15, 'K': .14, 'W': .15, 'T': .12, 'C': .07, 'A': .2, 'B': .15, 'R': .2})
