#!/usr/bin/env python3
import json, re, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
TARGET=json.loads((ROOT/'visual/nim-v6-authority/nim-v6-target.json').read_text())
REND=ROOT/'visual/nim-v6-organic-surface/renders'
FRACTIONS=[float(x) for x in TARGET['profileWidthOverHeight']['front'].keys()]
def profile(path):
    txt=subprocess.check_output(['convert',str(path),'-colorspace','HSL','-channel','G','-separate','+channel','-threshold','3%','txt:-'],universal_newlines=True)
    rows={}
    for line in txt.splitlines():
        m=re.match(r'(\d+),(\d+): \((\d+),',line)
        if not m:
            continue
        x,y,v=map(int,m.groups())
        if v<=0 or not (20<x<700 and 20<y<700):
            continue
        rows.setdefault(y,[]).append(x)
    spans={y:max(xs)-min(xs)+1 for y,xs in rows.items() if xs}
    char_rows=[y for y,s in spans.items() if 0<s<400]
    y0,y1=min(char_rows),max(char_rows)
    h=y1-y0+1
    return h,{f:spans.get(round(y0+f*(y1-y0)),0)/h for f in FRACTIONS}
results={}; ok=True
for view in ('front','side','back'):
    h,cur=profile(REND/('nim-v6-'+view+'.png'))
    tgt={float(k):v for k,v in TARGET['profileWidthOverHeight'][view].items()}
    errs={f:cur[f]-tgt[f] for f in FRACTIONS}
    mae=sum(abs(x) for x in errs.values())/len(errs)
    mx=max(abs(x) for x in errs.values())
    view_ok=mae<=TARGET['acceptance']['maeMax'] and mx<=TARGET['acceptance']['maxSectionError']
    ok=ok and view_ok
    results[view]={'ok':view_ok,'mae':round(mae,5),'maxError':round(mx,5),'heightPx':h,'errors':{str(k):round(v,5) for k,v in errs.items()}}
payload={'ok':ok,'schema':'rpmx.nim.shape-gate.v6','phase':'shape-only-no-rig-no-lab','results':results}
out=ROOT/'visual/nim-v6-organic-surface/nim-v6-shape-gate-result.json'
out.write_text(json.dumps(payload,indent=2)+'\n')
print(json.dumps(payload,indent=2))
if not ok: sys.exit(1)
print('NIM_V6_SHAPE_GATE=PASS')
