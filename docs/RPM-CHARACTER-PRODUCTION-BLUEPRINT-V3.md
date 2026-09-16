# RPM Character Production Blueprint v3

Status: **ACTIVE MODELING AUTHORITY**

Machine-readable authority: `character-assets/rpm/rpm-canonical-blueprint-v3.json`.
Source reference: `character-assets/rpm/master-reference/rpm-character-master-reference-v1.json`.

## Authority chain
Approved Canonical Body art → pixel-derived Master Reference v1 → Blueprint v3 → Blender builder → GLB → Character Lab.
Measured artwork wins over descriptive annotations.

## Face contract
The face is the head surface. `face.mode = unified_skin_surface`, `front_material_zone = false`, and `lighten_mix = 0`. No floating face mesh and no required second skin color.

## Arm-chain contract
The 7-bone carrier remains compatible, but the visible extremity is continuous: torso-owned sleeve/shoulder cap → arm skin → mitten hand. The source clip cannot translate the arm freely. A derived bone-position compensation keeps the visual pivot fixed inside the sleeve after animation, emotion and carry layers. Carrier arm rotations are rebased from the neutral idle clip into the modeled RPM rest pose before mixing. Walk swing is damped by the blueprint contract. Sleeve/skin and skin/hand seams must each remain ≤ `0.008` scene units.

## Garment contract
Role garments are real outer shells. Aprons use curved extruded panels with explicit thickness and clearance; the dishwasher front is one connected shell from bib to skirt, with its belt on the outer surface; draw order is not used to hide intersections. The dishwasher apron must keep the dark shirt behind the apron surface in Idle and Walk.

## Gates
Required: GLB structure, unified-face smoke, shoulder seam, full arm-chain seam, garment-clearance smoke, Front/3⁄4/Side/Back, Cast x4, Idle/Walk/Interact/Sit with all supported emotions, Game View FOV 47°, reference-fit, and primitive/Kenney runtime regressions. RPM runtime remains disabled until separately certified.

## Headwear contract
The dishwasher cap is a continuous shell derived from the same measured head cross-sections as the GLB. It cancels the legacy presentation-group scale so head-bone coordinates remain exact, covers DNA hair while worn, and restores it when removed. Short/buzz/bun hair selects the measured head profile by data availability, including Blueprint v3.

## Verification — 2026-09-16
- Blender 3.6.23: 7 bones, 32 animation actions, body 2,150 vertices, head 326 vertices; one head skin material.
- Imported Walk geometry: maximum sleeve/arm distance 0.004192; arm/hand distance 0.003722; each below 0.008.
- Blueprint apron clearance: 0.0797H, minimum 0.06H. Visible front/three-quarter/side screenshots reviewed; thickness side faces wind outward.
- Browser headwear smoke: 864 radial samples on actual animated head/cap meshes across Idle/Walk/Interact and both configured head limits, all with positive clearance (minimum 0.002252 scene units). Role switching restores hair and reapplies cap; short hair uses the measured profile.
- Character Lab checks four roles, all three animations, four cap views, Cast x4, Game View FOV 47, reference fit, request/JS errors, and blocked RPM runtime activation.
- Existing primitive and Kenney runtime regressions pass locally. Public confirmation is recorded separately after promotion.
- Reference-fit PASS means the existing tolerance gate passes; it does not certify a 1:1 silhouette match.

## Reproduce
Run the Python geometry smokes with Blender `--background --factory-startup --python-exit-code 2 --python tools/<smoke>.py`; garment clearance uses Python 3 alone.
Run `tools/rpm_headwear_smoke.js` in a browser and call exported `runRPMHeadwearSmoke()`.
Run `node tools/rpm_lab_e2e.mjs` with `CHROME_BIN`, `PUPPETEER_MODULE`, and any platform library path configured. `RPM_ORIGIN` selects local/public origin; `RPM_QA_DIR` selects screenshots and JSON evidence. The runner requires Puppeteer Core but does not install it into the game runtime.

## Release scope
Lab-only. RPM remains `runtimeReady:false`; neither the gameplay entrypoint nor CharacterDNA, navigation, jobs, economy, feature flags, or saved games are migrated. Only the explicit Lab/asset file list is promoted after a production preimage check and backup.
