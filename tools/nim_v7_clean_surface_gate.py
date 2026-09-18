#!/usr/bin/env python3
import json,re,subprocess,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
AUTH=json.loads((ROOT/'visual/nim-v6-authority/nim-v6-target.json').read_text())
MAN=json.loads((ROOT/'visual/nim-v7-clean-surface/nim-v7-clean-surface-manifest.json').read_text())
REND=ROOT/'visual/nim-v7-clean-surface/renders'
V6=ROOT/'visual/nim-v6-organic-surface/renders'
FRACTIONS=[float(x) for x in AUTH['profileWidthOverHeight']['front'].keys()]

def profile(path):
    txt=subprocess.check_output(['convert',str(path),'-colorspace','HSL','-channel','G','-separate','+channel','-threshold','3%','txt:-'],universal_newlines=True)
    rows={}
    for line in txt.splitlines():
        m=re.match(r'(\d+),(\d+): \((\d+),',line)
        if not m: continue
        x,y,v=map(int,m.groups())
        if v>0 and 20<x<700 and 20<y<700:
            rows.setdefault(y,[]).append(x)
    spans={y:max(xs)-min(xs)+1 for y,xs in rows.items() if xs}
    ys=[y for y,s in spans.items() if 0<s<400]
    y0,y1=min(ys),max(ys); h=y1-y0+1
    return h,{f:spans.get(round(y0+f*(y1-y0)),0)/h for f in FRACTIONS}

def rough(path):
    mask=Path('/tmp/nim-v7-mask.png'); diff=Path('/tmp/nim-v7-diff.png')
    subprocess.check_call(['convert',str(path),'-colorspace','HSL','-channel','G','-separate','+channel','-threshold','3%','-morphology','Erode','Disk:3',str(mask)])
    subprocess.check_call(['convert',str(path),'(', '+clone','-blur','0x2',')','-compose','difference','-composite',str(diff)])
    out=subprocess.check_output(['convert',str(diff),str(mask),'-alpha','off','-compose','CopyOpacity','-composite','-colorspace','gray','-format','%[fx:mean]','info:'],universal_newlines=True)
    return float(out.strip())

results={}; ok=True
for view in ('front','side','back'):
    h,cur=profile(REND/f'nim-v7-{view}.png')
    tgt={float(k):v for k,v in AUTH['profileWidthOverHeight'][view].items()}
    errs={f:cur[f]-tgt[f] for f in FRACTIONS}
    mae=sum(abs(v) for v in errs.values())/len(errs); mx=max(abs(v) for v in errs.values())
    r7=rough(REND/f'nim-v7-{view}.png'); r6=rough(V6/f'nim-v6-{view}.png')
    smooth_gain=1-(r7/r6)
    view_ok=mae<=.022 and mx<=.05 and smooth_gain>=.10
    ok=ok and view_ok
    results[view]={'ok':view_ok,'mae':round(mae,5),'maxError':round(mx,5),'roughnessV6':round(r6,7),'roughnessV7':round(r7,7),'roughnessReduction':round(smooth_gain,4)}

topo=MAN['topology']
topo_ok=(topo['components']==1 and topo['nonmanifoldEdges']==0 and topo['boundaryEdges']==0 and set(map(int,topo['faceArity'].keys()))=={4})
ok=ok and topo_ok
payload={'ok':ok,'schema':'rpmx.nim.clean-surface-gate.v7','phase':'shape-only-no-rig-no-lab','topologyOk':topo_ok,'results':results}
out=ROOT/'visual/nim-v7-clean-surface/nim-v7-clean-surface-gate-result.json'
out.write_text(json.dumps(payload,indent=2)+'\n')
print(json.dumps(payload,indent=2))
if not ok: sys.exit(1)
print('NIM_V7_CLEAN_SURFACE_GATE=PASS')
