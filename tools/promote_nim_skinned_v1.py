import json
from pathlib import Path

ROOT=Path("/home/seisxfbz/apps/rpmx-game-src")
AUTH=ROOT/"character-assets"/"authored"/"nim"
MANIFEST=AUTH/"asset-manifest.json"
CATALOG=AUTH/"catalog.json"
SKINNED=AUTH/"skinned"

SKIN_IDS=[
 "nim_chef_top","nim_jaguar_body","nim_raincoat","nim_sandals",
 "nim_simple_shoes","nim_tropical_torso","nim_utility_vest","nim_waiter_shirt",
]

PRESETS={
 "cook":{"label":"Cocinero","pieces":{
   "head":"nim_chef_hat","torso":"nim_chef_top",
   "outerwear":"nim_dark_apron","feet":"nim_simple_shoes"}},
 "waiter":{"label":"Mesero","pieces":{
   "torso":"nim_waiter_shirt","outerwear":"nim_dark_apron",
   "feet":"nim_simple_shoes","hand_right":"nim_service_tray"}},
 "explorer":{"label":"Explorador","pieces":{
   "head":"nim_explorer_hat","back":"nim_explorer_bag","feet":"nim_simple_shoes"}},
 "player":{"label":"Playero","pieces":{
   "head":"nim_beach_cap","torso":"nim_tropical_torso","feet":"nim_sandals"}},
 "cleaner":{"label":"Garrotero / limpieza","pieces":{
   "outerwear":"nim_dark_apron","feet":"nim_simple_shoes","hand_left":"nim_bucket"}},
 "tourist":{"label":"Turista","pieces":{
   "face":"nim_round_glasses","torso":"nim_tropical_torso",
   "feet":"nim_sandals","back":"nim_explorer_bag"}},
 "inspector":{"label":"Inspector","pieces":{
   "outerwear":"nim_utility_vest","feet":"nim_simple_shoes",
   "neck":"nim_lanyard_badge","hand_left":"nim_notebook"}},
 "delivery":{"label":"Delivery","pieces":{
   "head":"nim_beach_cap","feet":"nim_simple_shoes","back":"nim_delivery_pack"}},
 "jaguar":{"label":"Jaguar","pieces":{
   "full_body":"nim_jaguar_body","head":"nim_jaguar_hood","back":"nim_jaguar_tail"}},
 "hostess":{"label":"Hostess","pieces":{
   "torso":"nim_waiter_shirt","feet":"nim_simple_shoes","neck":"nim_lanyard_badge"}},
 "cashier":{"label":"Caja","pieces":{
   "torso":"nim_waiter_shirt","feet":"nim_simple_shoes","neck":"nim_lanyard_badge"}},
 "local":{"label":"Local","pieces":{
   "torso":"nim_tropical_torso","feet":"nim_sandals"}},
 "rain":{"label":"Lluvia","pieces":{
   "outerwear":"nim_raincoat","feet":"nim_simple_shoes"}},
}

def main():
    manifest=json.loads(MANIFEST.read_text(encoding="utf-8"))
    catalog=json.loads(CATALOG.read_text(encoding="utf-8"))
    by_id={x["id"]:x for x in catalog["pieces"]}

    for pid in SKIN_IDS:
        meta=by_id[pid]
        model=SKINNED/pid/"model.glb"
        if not model.exists():
            raise SystemExit("missing skinned model: "+str(model))
        manifest["pieces"][pid]={
            "id":pid,
            "label":meta["name"],
            "type":meta["type"],
            "slot":meta["slot"],
            "status":"approved",
            "runtimeReady":True,
            "model":"skinned/%s/model.glb"%pid,
            "attach":{"mode":"skinned","skeletonId":"nim_11bones_v1","bone":None},
            "transform":{"position":[0,0,0],"rotationDeg":[0,0,0],"scale":[1,1,1]},
            "version":"skinned_v1",
        }
    for preset_id,spec in PRESETS.items():
        manifest["presentations"][preset_id]={
            "type":"preset",
            "label":spec["label"],
            "presetId":"nim_preset_"+preset_id,
            "pieces":spec["pieces"],
        }
    for key in list(manifest["pieces"]):
        if key.startswith("qa_skinned_"):
            del manifest["pieces"][key]
    for key in list(manifest["presentations"]):
        if key.startswith("qa-skinned-"):
            del manifest["presentations"][key]

    for item in catalog["pieces"]:
        if item["id"] in SKIN_IDS:
            item["runtime"]="ready"
            item["runtimeReady"]=True
            item["skinTransfer"]={
                "schema":"seis89.character.skin-transfer.v1",
                "version":"skinned_v1",
                "localStructuralQA":"PASS",
                "browserRebindQA":"PASS",
                "animationQA":"PASS_4_POSES",
                "deformedGeometryQA":"PASS",
            }
    preset_by_id={x["id"]:x for x in catalog["presets"]}
    for preset_id,spec in PRESETS.items():
        pieces=list(spec["pieces"].values())
        if preset_id in preset_by_id:
            item=preset_by_id[preset_id]
            item["pieces"]=pieces
            item["status"]="ready"
            item["runtimeV1"]=pieces
        else:
            catalog["presets"].append({
                "id":preset_id,
                "name":spec["label"],
                "phase":3,
                "pieces":pieces,
                "status":"ready",
                "runtimeV1":pieces,
            })

    manifest["exportedAt"]="2026-09-19"
    manifest["runtimeRevision"]="nim-skinned-v1"
    catalog["updatedAt"]="2026-09-19"
    MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    CATALOG.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("PROMOTED",len(SKIN_IDS),"skinned pieces")
    print("PRESENTATIONS",sorted(PRESETS))
    print("QA_REFS",sum(k.startswith("qa_") for k in manifest["pieces"]))
if __name__=="__main__":
    main()
