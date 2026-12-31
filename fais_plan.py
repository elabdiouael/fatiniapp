import json,sys
P={"jusqua":"!!window.atelier&&!!document.querySelector('.arr')","max":60000}
# va à une rubrique, attend que ses scènes soient prêtes, fait passer du temps, prend l'image
def rub(sel,nom,s=4,dy=0,extra=[],q=90):
    return [{"js":f"(()=>{{const e=document.querySelector('{sel}');scrollTo({{top:e.getBoundingClientRect().top+scrollY+({dy}),behavior:'instant'}});return 1}})()"},{"attend":500},{"jusqua":"(()=>{const r=atelier.saute(.1);return r[0]>0&&r[1]===0})()","max":45000},{"js":f"atelier.saute({s})"},*extra,{"attend":1300},{"image":nom,"q":q}]
json.dump
