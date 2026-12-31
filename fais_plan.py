"""Plans d'essai de la version 5. va(sel,k) : le haut de `sel` est remonté de k hauteurs d'écran au-dessus du bord haut (négatif : pas encore arrivé)."""
import json
P={"jusqua":"!!window.atelier&&!!window.or&&!!document.querySelector('.chap')","max":60000}
PRET="(()=>{const r=atelier.saute(.1);return r[1]===0&&r[2]===0})()"
def pas(s): return {"js":f"(()=>{{const r=atelier.saute({s});or.saute({s});return r}})()"}
def va(sel,nom,k=.5,s=3,extra=[],q=88,prets=True):
    return [{"js":f"(()=>{{const e=document.querySelector('{sel}');scrollTo({{top:e.getBoundingClientRect().top+scrollY+innerHeight*({k}),behavior:'instant'}});return 1}})()"},{"attend":450},*([{"jusqua":PRET,"max":45000}] if prets else []),pas(s),*extra,{"attend":900},{"image":nom,"q":q}]
def sou(pts,s=.5):
    g=[]
    for x,y in pts: g+=[{"souris":[x,y]},{"attend":60},pas(.08)]
    return g+[pas(s)]
def S(nom,*g,l=1880,h=950,**k): return {"nom":nom,"url":"?essai","l":l,"h":h,"gestes":[P,{"attend":1500},*sum(g,[])],**k}
def T(nom,*g): return S(nom,*g,l=390,h=844,dpr=2,mobile=True)
def ecrit(plan): json.dump(plan,open('/home/user/essai/plan.json','w'))
