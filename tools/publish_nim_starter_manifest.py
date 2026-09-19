import json
from pathlib import Path

ROOT=Path("/home/seisxfbz/apps/rpmx-game-src")
OUT=ROOT/"character-assets"/"authored"/"nim"
OUT.mkdir(parents=True,exist_ok=True)

def piece(pid,label,slot,bone,ptype="accessory"):
    return {
        "id":pid,"label":label,"type":ptype,"slot":slot,
        "status":"approved","runtimeReady":True,
        "model":f"pieces/{pid}/model.glb",
        "attach":{"mode":"bone","bone":bone},
        "transform":{
            "position":[0.0,0.0,0.0],
            "rotationDeg":[0.0,0.0,0.0],
            "scale":[1.0,1.0,1.0],
        },
    }

pieces={
 "nim_chef_hat":piece("nim_chef_hat","Gorro chef","head","head"),
 "nim_explorer_hat":piece("nim_explorer_hat","Sombrero explorador","head","head"),
 "nim_beach_cap":piece("nim_beach_cap","Gorra playera","head","head"),
 "nim_dark_apron":piece("nim_dark_apron","Mandil oscuro","outerwear","torso"),
 "nim_explorer_bag":piece("nim_explorer_bag","Mochila explorador","back","torso"),
 "nim_service_tray":piece("nim_service_tray","Charola","hand_right","hand-right"),
 "nim_lanyard_badge":piece("nim_lanyard_badge","Gafete","neck","torso"),
 "nim_notebook":piece("nim_notebook","Libreta","hand_left","hand-left"),
 "nim_bucket":piece("nim_bucket","Cubeta","hand_left","hand-left"),
 "nim_round_glasses":piece("nim_round_glasses","Lentes","face","head"),
 "nim_delivery_pack":piece("nim_delivery_pack","Mochila delivery","back","torso"),
 "nim_jaguar_tail":piece("nim_jaguar_tail","Cola jaguar","back","torso"),
 "nim_jaguar_hood":piece("nim_jaguar_hood","Capucha jaguar","head","head"),
}
presentations={
 "base":{"type":"base","label":"Base","pieces":{}},
 "cook":{
   "type":"preset","label":"Cocinero","presetId":"nim_preset_cook",
   "pieces":{"head":"nim_chef_hat","outerwear":"nim_dark_apron"},
 },
 "waiter":{
   "type":"preset","label":"Mesero","presetId":"nim_preset_waiter",
   "pieces":{"outerwear":"nim_dark_apron","hand_right":"nim_service_tray"},
 },
 "explorer":{
   "type":"preset","label":"Explorador","presetId":"nim_preset_explorer",
   "pieces":{"head":"nim_explorer_hat","back":"nim_explorer_bag"},
 },
 "player":{
   "type":"preset","label":"Playero","presetId":"nim_preset_player",
   "pieces":{"head":"nim_beach_cap"},
 },
 "cleaner":{
   "type":"preset","label":"Garrotero / limpieza","presetId":"nim_preset_cleaner",
   "pieces":{"outerwear":"nim_dark_apron","hand_left":"nim_bucket"},
 },
 "tourist":{
   "type":"preset","label":"Turista","presetId":"nim_preset_tourist",
   "pieces":{"face":"nim_round_glasses","back":"nim_explorer_bag"},
 },
 "inspector":{
   "type":"preset","label":"Inspector","presetId":"nim_preset_inspector",
   "pieces":{"neck":"nim_lanyard_badge","hand_left":"nim_notebook"},
 },
 "delivery":{
   "type":"preset","label":"Delivery","presetId":"nim_preset_delivery",
   "pieces":{"head":"nim_beach_cap","back":"nim_delivery_pack"},
 },
 "jaguar":{
   "type":"preset","label":"Jaguar v1","presetId":"nim_preset_jaguar_v1",
   "pieces":{"head":"nim_jaguar_hood","back":"nim_jaguar_tail"},
 },
}

manifest={
 "schema":"seis89.character.asset.v1",
 "assetId":"nim","displayName":"Nim","skeletonId":"nim_11bones_v1",
 "base":{
   "version":"base_v4","model":"../../rpm/nim-base-v4.glb",
   "status":"canonical-runtime","authoringReference":"base_candidate_v1",
 },
 "presentations":presentations,
 "pieces":pieces,
 "slots":[
   "head","face","neck","torso","outerwear","waist",
   "legs","feet","back","hand_left","hand_right","full_body",
 ],
 "exportWarnings":[],
 "exportedAt":"2026-09-19",
}
(OUT/"asset-manifest.json").write_text(
    json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8"
)

for pid,p in pieces.items():
    model=OUT/p["model"]
    if not model.exists():
        raise SystemExit(f"missing model for {pid}: {model}")

print("NIM_MANIFEST_READY",list(presentations),list(pieces))

# Default publication is the full Nim wardrobe when skinned-v1 assets exist.
# Use this starter generator as the deterministic rigid base, then promote
# the approved skinned layer onto the same manifest/catalog.
if (OUT/"skinned").exists():
    from promote_nim_skinned_v1 import main as promote_skinned_v1
    promote_skinned_v1()
