#!/usr/bin/env python3
import json,re,subprocess,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
MAN=json.loads((ROOT/'visual/nim-v8-explicit-quad-cage/nim-v8-explicit-quad-cage-manifest.json').read_text())
V8=ROOT/'visual/nim-v8-explicit-quad-cage/renders'
V7=ROOT/'visual/nim-v7-clean-surface/renders'
FRA=[.05,.10,.15,.20,.25,.30,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80,.85,.90,.95]

def profile(path):
    txt=subprocess.check_output(
        ['convert',str(path),'-colorspace','HSL','-channel','G','-separate','+channel','-threshold','3%','txt:-'],
        universal_newlines=True)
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
    return h,{f:spans.get(round(y0+f*(y1-y0)),0)/h for f in FRA}
results={}; ok=True
for view in ('front','side','back'):
    h7,p7=profile(V7/('nim-v7-'+view+'.png'))
    h8,p8=profile(V8/('nim-v8-'+view+'.png'))
    errs={f:p8[f]-p7[f] for f in FRA}
    mae=sum(abs(v) for v in errs.values())/len(errs)
    mx=max(abs(v) for v in errs.values())
    view_ok=(mae<=.015 and mx<=.04)
    ok=ok and view_ok
    results[view]={
        'ok':view_ok,'v7HeightPx':h7,'v8HeightPx':h8,
        'maeWidthOverHeight':round(mae,5),
        'maxWidthOverHeightError':round(mx,5),
        'errors':{str(k):round(v,5) for k,v in errs.items()}
    }

topo=MAN['topology']
topo_ok=(
    topo['components']==1 and
    topo['nonmanifoldEdges']==0 and
    topo['boundaryEdges']==0 and
    topo['faceArity']==[4] and
    topo['normalEdgesGt60']==0 and
    topo['normalEdgesGt90']==0 and
    topo['maxNormalAngle']<=45.0
)
construction_ok=(MAN.get('noRigBinding') is True and MAN.get('noLabDeploy') is True and
                 MAN.get('noRemeshFinal') is True and MAN.get('noVoxelFinal') is True)
ok=ok and topo_ok and construction_ok

payload={
    'ok':ok,'schema':'rpmx.nim.explicit-quad-cage-gate.v8',
    'phase':'shape-only-no-rig-no-lab',
    'topologyOk':topo_ok,'constructionOk':construction_ok,
    'topology':topo,'silhouetteVsV7':results
}
out=ROOT/'visual/nim-v8-explicit-quad-cage/nim-v8-explicit-quad-cage-gate-result.json'
out.write_text(json.dumps(payload,indent=2)+'\n')
print(json.dumps(payload,indent=2))
if not ok: sys.exit(1)
print('NIM_V8_EXPLICIT_QUAD_CAGE_GATE=PASS')
