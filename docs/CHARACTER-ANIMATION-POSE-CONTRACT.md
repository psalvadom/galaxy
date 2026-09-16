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

## Public release verification
Source commit: `006a8aa`. Public checks passed on 2026-09-16: 180 pose cases, 90 full-cycle seam cases, 8 Quaternius cases and all 16 role/animation combinations exposed by the Lab. Frozen-pose delta was exactly zero; maximum sleeve/arm distance 0.004608 and arm/hand 0.003631, below 0.008. Sit remained stable for 30 simulated seconds. Public Lab JS/request/HTTP errors: zero.

Primitive and experimental Kenney runtime modes and body/halo/status/locator contracts pass. The main map still reproduces the previously recorded blob-worker importScripts errors; raw whole-map smoke results retain that warning. RPM game activation remains blocked.

Backup, before/after hashes and complete JSON/PNG evidence: `/home/seisxfbz/apps/rpmx-game-backups/20260916-010153-character-pose-stability`.

## v3.2 hand articulation
RPM v3.2 extends the seven preserved carrier joints with a forearm and hand per side. The working-hand pose is composed before the fixed shoulder solve; prop contact and level transforms are solved afterward from the final deformed hand. The previous stability guarantees remain in force. See `RPM-V32-HAND-PROPS.md` for the contact and clearance gates.
