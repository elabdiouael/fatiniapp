#!/bin/bash
# vues.sh prefixe=y0,y1@curseur ... : quatre lots au plus, en parallèle, puis planche q.jpg
cd ~/lab/t; export DISPLAY=:9; N=()
for a in "$@"; do p=${a%%=*}; r=${a#*=}; ys=${r%%@*}; c=${r#*@}; [ "$c" = "$r" ] && c=''; W=1280; H=760; T=''; [[ $p == m* ]] && W=390 && H=780 && T=1; rm -f ../$p-*.png; (timeout 85 node page.mjs $W $H $p "$ys" "$T" '' "$c" 6 > /tmp/v-$p.log 2>&1) & N+=($p); done; wait
cd ..; for p in "${N[@]}"; do grep -v "^$" /tmp/v-$p.log | grep -iv "^page" | cut -c1-260 | sort -u | tail -3; done
python3 - "${N[@]}" <<'P'
import sys,glob
from PIL import Image
f=[x for p in sys.argv[1:] for x in sorted(glob.glob(p+'-*.png'))]; c=Image.new('RGB',(1500,890*((len(f)+3)//4)//2+4)); x=y=0; h=0
for i,n in enumerate(f):
    im=Image.open(n).convert('RGB'); im=im.resize((748,444) if im.width>im.height else (222,444),Image.LANCZOS)
    if x+im.width>1500: x=0; y+=446
    c.paste(im,(x,y)); x+=im.width+2
c.save('q.jpg',quality=85); print(f)
P
