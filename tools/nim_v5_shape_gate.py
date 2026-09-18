#!/usr/bin/env python3
import json, re, subprocess, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
TARGET=json.loads((ROOT/'visual/nim-v5-authority/nim-v5-target.json').read_text())
REND=ROOT/'visual/nim-v5-control-cage/renders'
FRACTIONS=[.05,.10,.15,.20,.25,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80,.85,.90]

def mask_profile(path):
    txt=subprocess.check_output(['convert',str(path),'-colorspace','gray','-threshold','90%','txt:-'],universal_newlines=True)
    rows={}
    for line in txt.splitlines():
        m=re.match(r'(\d+),(\d+): \((\d+),',line)
        if not m: continue
        x,y,v=map(int,m.groups())
        if v<=0 or not (20<x<700 and 20<y<700): continue
        rows.setdefault(y,[]).append(x)
    spans={y:max(xs)-min(xs)+1 for y,xs in rows.items() if xs}
    char_rows=[y for y,s in spans.items() if 0<s<400]
    y0,y1=min(char_rows),max(char_rows)
    h=y1-y0+1
    widths={}
    for f in FRACTIONS:
        y=round(y0+f*(y1-y0))
        widths[f]=spans.get(y,0)
    return {'bboxHeight':h,'y0':y0,'y1':y1,'widths':widths}

def target_for(view):
    item=TARGET['silhouetteProfilesPx'][view]
    x0,y0,x1,y1=item['bbox']
    return y1-y0+1,{float(k):v for k,v in item['widthByTopFraction'].items() if float(k) in FRACTIONS}

results={}
ok=True
for view in ('front','side','back'):
    cur=mask_profile(REND/f'nim-v5-{view}.png')
    th,tw=target_for(view)
    errs={}
    for f in FRACTIONS:
        if f not in tw: continue
        # Compare width/height, not raw pixels.
        errs[f]=cur['widths'][f]/cur['bboxHeight'] - tw[f]/th
    mae=sum(abs(e) for e in errs.values())/len(errs)
    maxerr=max(abs(e) for e in errs.values())
    view_ok=mae<=0.025 and maxerr<=0.040
    ok=ok and view_ok
    results[view]={
        'ok':view_ok,'currentHeightPx':cur['bboxHeight'],'targetHeightPx':th,
        'maeWidthOverHeight':round(mae,5),'maxWidthOverHeightError':round(maxerr,5),
        'errors':{f'{k:.2f}':round(v,5) for k,v in errs.items()}
    }

payload={'ok':ok,'schema':'rpmx.nim.shape-gate.v1','phase':'shape-only-no-rig-no-lab','results':results}
out=ROOT/'visual/nim-v5-control-cage/nim-v5-shape-gate-result.json'
out.write_text(json.dumps(payload,indent=2)+'\n')
print(json.dumps(payload,indent=2))
if not ok: sys.exit(1)
print('NIM_V5_SHAPE_GATE=PASS')
