# Character animation pose contract

Date: 2026-09-16
Scope: shared RPM/Kenney animation composition; RPM geometric retargeting; Quaternius remains independently validated.

## Reproduced failures
With time frozen, 600 calls to `tick(0)` rotated happy Sit heads by approximately 3.04 radians and torsos by 1.42 radians. Emotion/carry multiplication and Walk damping fed their output back into the next frame. Three.js can skip writes for unchanged animation track values, so even fully keyed static Sit tracks did not prevent accumulation.
RPM was also receiving the carrier's neutral arm inclination a second time, and its visible shoulder did not coincide with the carrier joint. A full-cycle angry-waiter Interact check exceeded the 0.008 sleeve/arm limit before correction.

## Composition order
1. Restore the last raw animation sample.
2. Advance the mixer and capture its output independently of all presentation layers.
3. Apply current DNA scale factors relative to the imported rig rest scales.
4. Apply the RPM motion constraints, emotion and carry pose once.
5. For RPM, solve bone position from the fixed visual shoulder pivot and final rotation/scale.

A fresh neutral rest pose is used for RPM Idle. DNA edits update factors independently of animated and emotional transforms, so switching back to Idle does not restore stale dimensions. The mixer must never capture a layered pose as an action's original state.

RPM animation clips are cloned per instance and arm quaternion tracks rebased against the neutral idle clip. Shared Kenney clips and GLB files are not mutated. Retargeting is selected through blueprint capabilities, not an exact RPM asset-version string.

## Required checks
`tools/character_animation_browser.mjs` executes a self-contained browser regression from `tools/character_animation_smoke.mjs`, using `RPM_ORIGIN`, `RPM_QA_RESULT`, `CHROME_BIN` and `PUPPETEER_MODULE`.
- RPM and Kenney: 180 combinations of five presentations, six supported animation aliases and three emotions. Repeating frozen frames must produce no pose delta.
- Full-cycle RPM sleeve/arm and arm/hand sampling in 90 role/animation/emotion combinations: each below 0.008 scene units.
- Equal elapsed time at 30 and 120 FPS yields equivalent poses; Sit remains stable for 30 simulated seconds.
- Sit's neutral arms align with modeled Idle; editing DNA mid-clip and returning to Idle preserve new dimensions.
- Quaternius reference: independent frozen-pose checks for base/cook and all four Lab animations.
- `tools/rpm_lab_e2e.mjs` derives its animation list from the actual UI, so Sit and future exposed modes cannot silently be skipped. Screenshots use Happy, the emotion that reproduced the reported defect.

The imported seven-bone carrier remains a stylized rig. This correction certifies pose stability and the tested joins; it does not add elbow/knee joints or certify every unexposed source-library clip. RPM remains Lab-only until a separate game-runtime gate.
