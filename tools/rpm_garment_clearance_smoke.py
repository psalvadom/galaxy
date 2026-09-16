import json, os, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BLUEPRINT=Path(os.environ.get('RPM_BLUEPRINT', str(ROOT/'character-assets/rpm/rpm-canonical-blueprint-v3.json')))
bp=json.loads(BLUEPRINT.read_text())
H=float(bp['model']['head_unit'])
contract=bp['garment_contract']['apron']
ap=bp['presentation_modules']['dishwasher-v1']['apron']
# Character Lab scales the RPM torso presentation overlay to .92.
overlay_scale=.92
max_torso_half_depth=max(float(s['depth']) for s in bp['cross_sections']['torso'])/2
front=float(ap['front_offset_h'])
wrap=float(ap.get('curve_wrap_h',contract.get('curve_wrap_h',0)))
thickness=float(ap.get('panel_thickness_h',contract['thickness_h']))
# The single front shell bridges the bib/skirt transition with contiguous rows.
row_z=[ap['bib_center_z']+ap['bib_height']/2,ap['bib_center_z']-ap['bib_height']/2,ap['skirt_center_z']+ap['skirt_height']/2,ap['skirt_center_z']-ap['skirt_height']/2]
assert all(a>b for a,b in zip(row_z,row_z[1:])), 'apron profile rows must descend without folds'
# Worst point is the back surface at the wrapped side edge.
apron_back_edge=(front-wrap-thickness/2)*overlay_scale
clearance_h=apron_back_edge-max_torso_half_depth
required=float(contract['minimum_clearance_h'])
result={'ok':clearance_h>=required,'clearance_h':round(clearance_h,5),'clearance_scene':round(clearance_h*H,6),'required_h':required,'front_offset_h':front,'curve_wrap_h':wrap,'thickness_h':thickness,'coverage':ap.get('coverage')}
print(result)
if not result['ok']: sys.exit(2)
