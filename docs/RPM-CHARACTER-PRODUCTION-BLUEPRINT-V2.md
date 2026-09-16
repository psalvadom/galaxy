# RPM Character Production Blueprint v2

Status: **SUPERSEDED BY BLUEPRINT v3**

Machine-readable authority: `character-assets/rpm/rpm-canonical-blueprint-v2.json`.
Source-of-truth reference: `character-assets/rpm/master-reference/rpm-character-master-reference-v1.json`.

## Authority chain
Approved Canonical Body artwork → pixel-derived Master Reference v1 → Blueprint v2 → Blender builder → GLB → Character Lab.
If a printed annotation conflicts with the measured approved figure, the measured figure wins.

## Measured proportion rule
The approved figure measures approximately **2.187 visual head-heights** tall. The legacy “3 heads” label is not a dimensional modeling constraint. `head_unit` remains a compatibility unit only.

## Face rule
The face is part of the head mesh. `face.mode = integrated_material_zone`; separate face-panel geometry is forbidden for v3. The lighter facial area may differ by material, but must not read as a floating mask.

## Shoulder motion rule
The visible shoulder/sleeve cap belongs to the torso. The arm rotates beneath it from the carrier arm bone. Shoulder translation is zero. Walk-cycle visible seam must remain ≤ `0.008` scene units under `tools/rpm_shoulder_motion_smoke.py`.

## Rig and modeling rules
The 7-bone Kenney CC0 rest pose remains an animation carrier only. RPM anatomy, cross-sections, face, hair modules, anchors and presentation dimensions are project-controlled. Geometry changes must be made through the blueprint/builder, not by hand-editing the exported GLB.

## Gates
A candidate must pass: GLB structure, deterministic CharacterDNA contracts, shoulder-motion smoke, Studio Front/3⁄4/Side/Back, Cast x4, Idle/Walk/Interact, Game View FOV 47°, and primitive/Kenney runtime regressions before promotion. RPM runtime remains disabled until separately certified.
