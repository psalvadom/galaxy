# RPM v3.2: held tools and supported dishes

Date: 2026-09-16. Scope: character visuals and Character Lab.

## Report and cause
The spatula, dish brush, towel, tray and plate followed the arm but floated because their offsets were authored for a different hand position. A small shoulder rotation could not produce a supported serving pose with the seven-joint carrier.

## Changes
- Author two additional joints per side, forearm and hand, preserving the seven existing carrier rest matrices and all 32 source clips. The active model is `rpm-base-v3-2.glb`; the previous model remains available for rollback.
- Preserve the approved silhouette. Extra interpolated arm rings provide skin weights across the elbow without changing its rest profile.
- Measure each hand in the imported bind pose. Attach props to the semantic hand joint; the legacy Kenney carrier derives its grip from the distal part of its rigid arm.
- Hold tool handles at the mitten center and pinch the towel at its top. A dish has its underside authored at the contact origin; the cup bottom meets the tray top.
- Use a flexed-elbow serving pose with clearance from the sleeve. Place the dish tangent to the hand surface and keep it level in world space, including nonuniform DNA scale and emotion/locomotion.
- Compose all grip/pose transforms from the raw animation sample. Removing a prop or changing roles releases the working arm and disposes the prop.
- Enable RPM's load selector for the service role so plate and tray can be carried independently of the current animation.
- Keep RPM activation in the game blocked. No gameplay, economy, navigation or database changes.

## Verification
`tools/character_hand_props_browser.mjs` runs `character_hand_props_smoke.mjs` against a configurable `RPM_ORIGIN`.
- 540 combinations: RPM/Kenney, five props, six supported aliases, three emotions and three DNA profiles; 8,640 sampled frames.
- RPM grip centers agree with the deformed hand geometry within 1.6e-8 scene units. The maximum dish-to-hand triangle distance is 0.000959, below the 0.0025 gate.
- Dish tilt error is below 2e-16; frozen-frame transform drift is zero.
- RPM prop vertex probes stay outside the closed torso, head and apron meshes across the sampled cases. This is sampled geometric coverage, not a general collision-physics certification.
- Removing a prop restores the forearm and leaves no prop children.
- Existing animation tests pass: 180 pose combinations, 90 full-cycle shoulder/wrist cases, 30-second Sit stability, DNA edits and 8 Quaternius reference checks.
- Maximum sleeve/arm and skin/hand sample gaps: 0.004608 and 0.003642, both below 0.008.
- Blender structural gate: 11 joints, 32 clips, 2,342 body vertices and 326 head vertices.
- The Lab browser gate now exercises all exposed role/animation combinations plus explicit plate/tray carrying in all four UI animations.
- Node character asset, DNA, emotion and presentation contracts pass.

## Visual direction proposed to the user
The request for a more androgynous appearance is an art direction proposal, independent of this grip fix. Recommended next study: softer shoulder transitions, less pinching toward the chin, shared uniform cuts, and a range of hair silhouettes and builds that are independent of job assignment. Neutral role labels such as Cocina, Servicio, Apoyo and Lavado can reinforce this direction.

No gender classifier or male/female body switch is needed. The proposed facial/silhouette redesign is not included in this release; it should be compared visually against the approved reference before replacing that reference.


## Public release
Source commit: `271cf45`. Published and verified on 2026-09-16. All eight public file hashes match the source commit. Public checks passed: 540 grip cases / 8,640 samples; 16 Lab role-animation cases and eight explicit carrying cases; zero Lab JavaScript, request or HTTP errors. RPM runtime activation remains blocked. Nine protected files, including the previous model, remain byte-identical.

Primitive and experimental Kenney game visual contracts pass. The main-map smoke still reports the same pre-existing blob-worker importScripts errors (four in primitive, two in Kenney); raw results are retained, and no whole-map green claim is made.

Backup, preimages, release hashes and complete JSON/PNG evidence: `/home/seisxfbz/apps/rpmx-game-backups/20260916-021936-rpm-v32-hand-grips`.
