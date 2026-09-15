import json, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BP_PATH=ROOT/'character-assets/rpm/rpm-canonical-blueprint-v1.json'
OUT=ROOT/'docs/blueprints'
BP=json.loads(BP_PATH.read_text()); OUT.mkdir(parents=True,exist_ok=True)
W,Hpx=1000,1320; PAD=90; SCALE=360

def X(v): return W/2+v*SCALE
def Z(v): return Hpx-PAD-v*SCALE

def esc(s): return str(s).replace('&','&amp;').replace('<','&lt;')
def svg_open(title):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hpx}" viewBox="0 0 {W} {Hpx}">',
            '<rect width="100%" height="100%" fill="#f8fbfc"/>',
            f'<text x="48" y="58" font-family="Arial" font-size="30" font-weight="700" fill="#0c2634">{esc(title)}</text>',
            '<g stroke="#abc8d2" stroke-width="1" stroke-dasharray="6 7" fill="none">']
def guides(lines):
    out=[]
    for z,label in lines:
        y=Z(z); out.append(f'<line x1="70" y1="{y:.1f}" x2="930" y2="{y:.1f}"/>');out.append(f'<text x="75" y="{y-8:.1f}" fill="#507787" stroke="none" font-family="Arial" font-size="16">{label} {z:.2f}H</text>')
    out.append('</g>');return out

def ring_path(sections, axis='width', cx_key=None):
    left=[];right=[]
    for s in sections:
        half=s[axis]/2; z=s['z']; cx=s.get(cx_key,0) if cx_key else 0
        left.append((cx-half,z));right.append((cx+half,z))
    pts=left+right[::-1]
    return ' '.join((('M' if i==0 else 'L')+f'{X(x):.1f},{Z(z):.1f}') for i,(x,z) in enumerate(pts))+' Z'

def front_svg():
    b=svg_open('RPM Canonical Body — FRONT ORTHOGRAPHIC')
    b+=guides([(3.0,'crown'),(2.0,'chin'),(1.72,'shoulder'),(.84,'hip'),(0,'ground')])
    b+=['<g fill="#d9e8ec" stroke="#173b49" stroke-width="3">']
    # head true 1H skull
    hd=BP['head']; b.append(f'<ellipse cx="{X(0):.1f}" cy="{Z(hd["center_z"]):.1f}" rx="{hd["width"]*SCALE/2:.1f}" ry="{hd["height"]*SCALE/2:.1f}"/>')
    b.append(f'<path d="{ring_path(BP["cross_sections"]["torso"])}"/>')
    for sign in (-1,1):
        secs=[dict(s,center_x=sign*s['center_x']) for s in BP['cross_sections']['arm']]
        b.append(f'<path d="{ring_path(secs,cx_key="center_x")}"/>')
    for sign in (-1,1):
        secs=[dict(s,center_x=sign*BP['legs']['center_x']) for s in BP['cross_sections']['leg']]
        b.append(f'<path d="{ring_path(secs,cx_key="center_x")}"/>')
        ft=BP['feet']; b.append(f'<ellipse cx="{X(sign*ft["center_x"]):.1f}" cy="{Z(ft["center_z"]):.1f}" rx="{ft["width"]*SCALE/2:.1f}" ry="{ft["height"]*SCALE/2:.1f}"/>')
    b+=['</g>','<line x1="500" y1="80" x2="500" y2="1240" stroke="#5db2cf" stroke-width="1"/>']
    for name,p in BP['landmarks'].items():
        x,y,z=p
        if abs(y)<1e-6:b.append(f'<circle cx="{X(x):.1f}" cy="{Z(z):.1f}" r="5" fill="#ec7d31"><title>{name}</title></circle>')
    b.append('</svg>');return '\n'.join(b)

def side_svg():
    b=svg_open('RPM Canonical Body — SIDE ORTHOGRAPHIC')
    b+=guides([(3.0,'crown'),(2.0,'chin'),(1.72,'shoulder'),(.84,'hip'),(0,'ground')]); b+=['<g fill="#d9e8ec" stroke="#173b49" stroke-width="3">']
    hd=BP['head']; b.append(f'<ellipse cx="{X(0):.1f}" cy="{Z(hd["center_z"]):.1f}" rx="{hd["depth"]*SCALE/2:.1f}" ry="{hd["height"]*SCALE/2:.1f}"/>')
    b.append(f'<path d="{ring_path(BP["cross_sections"]["torso"],axis="depth")}"/>')
    # one arm/leg profile, centered for technical depth check
    b.append(f'<path d="{ring_path(BP["cross_sections"]["arm"],axis="depth")}"/>')
    b.append(f'<path d="{ring_path(BP["cross_sections"]["leg"],axis="depth")}"/>')
    ft=BP['feet']; b.append(f'<ellipse cx="{X(-.04):.1f}" cy="{Z(ft["center_z"]):.1f}" rx="{ft["depth"]*SCALE/2:.1f}" ry="{ft["height"]*SCALE/2:.1f}"/>')
    b+=['</g>','<line x1="500" y1="80" x2="500" y2="1240" stroke="#5db2cf" stroke-width="1"/>','</svg>'];return '\n'.join(b)

def top_svg():
    b=svg_open('RPM Canonical Body — TOP ORTHOGRAPHIC')
    b+=['</g>','<g transform="translate(0,100)" fill="#d9e8ec" stroke="#173b49" stroke-width="3">']
    hd=BP['head']; b.append(f'<ellipse cx="{X(0):.1f}" cy="{X(0):.1f}" rx="{hd["width"]*SCALE/2:.1f}" ry="{hd["depth"]*SCALE/2:.1f}"/>')
    t=BP['torso']; b.append(f'<ellipse cx="{X(0):.1f}" cy="{X(0):.1f}" rx="{t["width"]*SCALE/2:.1f}" ry="{t["depth"]*SCALE/2:.1f}" fill="none" stroke="#4f899f"/>')
    b+=['</g>','<text x="64" y="1180" font-family="Arial" font-size="18" fill="#507787">Head solid; torso outline. Hair/headwear excluded from canonical skull dimensions.</text>','</svg>'];return '\n'.join(b)

(OUT/'rpm-body-front.svg').write_text(front_svg())
(OUT/'rpm-body-back.svg').write_text(front_svg().replace('FRONT ORTHOGRAPHIC','BACK ORTHOGRAPHIC'))
(OUT/'rpm-body-side.svg').write_text(side_svg())
(OUT/'rpm-body-top.svg').write_text(top_svg())
print({'ok':True,'out':str(OUT),'files':[p.name for p in sorted(OUT.glob('rpm-body-*.svg'))]})

def write_markdown():
    h=BP['head'];t=BP['torso'];a=BP['arms'];l=BP['legs'];f=BP['feet'];m=BP['model'];anc=BP['anchors']
    lines=[
      '# RPM Character Production Blueprint v1','',
      'Status: **FROZEN FOR MODELING**','',
      'Machine-readable authority: `character-assets/rpm/rpm-canonical-blueprint-v1.json`. This document and all SVG orthographic views are generated from that JSON.','',
      '## Canonical rule','RPM uses one canonical body and one semantic rig. CharacterDNA variation is constrained to the tolerance envelope; role clothing, props, gloves, hair and headwear are modular Presentation layers.','',
      '## Measurement system',f'`H = true skull height from crown to chin, excluding hair/headwear = {m["head_unit"]:.2f} scene units`. Canonical total height is exactly `{m["total_height"]:.2f}H`. Front / Side / Back / Top are orthographic measurement views; 3/4 is validation only.','',
      '## Frozen dimensions','| Dimension | Value |','|---|---:|',
      f'| Total body height | {m["total_height"]:.2f}H |',
      f'| Head W / H / D | {h["width"]:.2f} / {h["height"]:.2f} / {h["depth"]:.2f}H |',
      f'| Face panel W / H | {h["face_panel_width"]:.2f} / {h["face_panel_height"]:.2f}H |',
      f'| Torso max W / H / D | {t["width"]:.2f} / {t["height"]:.2f} / {t["depth"]:.2f}H |',
      f'| Shoulder / hip lines | {t["shoulder_z"]:.2f} / {t["hip_z"]:.2f}H |',
      f'| Arm visual length | {a["length"]:.2f}H |',
      f'| Leg W / visual height | {l["width"]:.2f} / {l["visual_height"]:.2f}H |',
      f'| Foot W / D / H | {f["width"]:.2f} / {f["depth"]:.2f} / {f["height"]:.2f}H |','',
      '## Rig contract','Semantic bones remain `root`, `torso`, `head`, `arm-left`, `arm-right`, `leg-left`, `leg-right`. Kenney CC0 rest matrices remain the animation carrier; RPM geometry and proportions are controlled only by this blueprint.','',
      '## Orthographic assets','- `docs/blueprints/rpm-body-front.svg`','- `docs/blueprints/rpm-body-side.svg`','- `docs/blueprints/rpm-body-back.svg`','- `docs/blueprints/rpm-body-top.svg`','',
      '## Modeling rules','1. No production dimension may be tuned directly in Blender; change the blueprint JSON first.','2. Geometry is generated from measured cross-sections and landmarks.','3. Hair and headwear never participate in the skull/head unit.','4. Front, side, back and top views use one scale and no perspective.','5. Role outfits are shells/attachments and never redefine canonical anatomy.','6. Every GLB candidate must pass Blender structure, orthographic silhouette, Cast, Idle/Walk/Interact and Game View gates.','7. Runtime activation remains blocked until independently certified.'
    ]
    (ROOT/'docs/RPM-CHARACTER-PRODUCTION-BLUEPRINT-V1.md').write_text('\n'.join(lines)+'\n')

write_markdown()
