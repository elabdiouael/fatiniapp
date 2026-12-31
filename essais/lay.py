import sys, json, weasyprint, pypdfium2 as pdfium, logging; logging.getLogger('weasyprint').setLevel(logging.CRITICAL)
p, L = sys.argv[1], int(sys.argv[2]); doc = weasyprint.HTML(filename=p+'.html').render(); r = {'scenes': {}, 'sections': {}, 'liens': [], 'ar': {}, 'medaille': [L/2-60, 0, 120, 60], 'haut': 0}
def va(b):
    e = getattr(b, 'element', None)
    if e is not None and hasattr(e, 'get') and getattr(b, 'width', 'auto') != 'auto' and not getattr(b, 'pseudo_type', None):
        q = [round(b.position_x+(b.margin_left if isinstance(b.margin_left, (int, float)) else 0)), round(b.position_y+(b.margin_top if isinstance(b.margin_top, (int, float)) else 0)), round(b.border_width()), round(b.border_height())]
        if e.get('data-sc'): r['scenes'].setdefault(e.get('data-sc'), q)
        if e.get('data-ar'): r['ar'].setdefault(e.get('data-ar'), q)
        if e.get('id') and e.tag in ('section', 'div', 'footer'): r['sections'].setdefault(e.get('id'), q[1])
        if e.get('class') in ('phrase', 'youyou', 'pied'): r['sections'][e.get('class')] = q[1]; r['haut'] = max(r['haut'], q[1]+q[3])
        if e.get('data-ln'): r['liens'].append(q)
    for c in getattr(b, 'all_children', lambda: [])(): va(c)
va(doc.pages[0]._page_box); r['scenes'] = [r['scenes'].get(str(i)) for i in range(max([int(k) for k in r['scenes']]+[0])+1)]; json.dump(r, open(p+'.json', 'w'))
doc.write_pdf(p+'.pdf'); pg = pdfium.PdfDocument(p+'.pdf')[0]; im = pg.render(scale=4/3, fill_color=(0, 0, 0, 0), rev_byteorder=True).to_pil(); im.crop((0, 0, L, min(im.height, r['haut']+10))).save(p+'.png')
