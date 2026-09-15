# RPM Character Production Blueprint v1

Status: **FROZEN FOR MODELING**

Machine-readable authority: `character-assets/rpm/rpm-canonical-blueprint-v1.json`. This document and all SVG orthographic views are generated from that JSON.

## Canonical rule
RPM uses one canonical body and one semantic rig. CharacterDNA variation is constrained to the tolerance envelope; role clothing, props, gloves, hair and headwear are modular Presentation layers.

## Measurement system
`H = true skull height from crown to chin, excluding hair/headwear = 0.24 scene units`. Canonical total height is exactly `3.00H`. Front / Side / Back / Top are orthographic measurement views; 3/4 is validation only.

## Frozen dimensions
| Dimension | Value |
|---|---:|
| Total body height | 3.00H |
| Head W / H / D | 1.12 / 1.00 / 1.04H |
| Face panel W / H | 0.80 / 0.58H |
| Torso max W / H / D | 1.00 / 1.10 / 0.70H |
| Shoulder / hip lines | 1.72 / 0.84H |
| Arm visual length | 0.92H |
| Leg W / visual height | 0.34 / 0.56H |
| Foot W / D / H | 0.50 / 0.54 / 0.24H |

## Rig contract
Semantic bones remain `root`, `torso`, `head`, `arm-left`, `arm-right`, `leg-left`, `leg-right`. Kenney CC0 rest matrices remain the animation carrier; RPM geometry and proportions are controlled only by this blueprint.

## Orthographic assets
- `docs/blueprints/rpm-body-front.svg`
- `docs/blueprints/rpm-body-side.svg`
- `docs/blueprints/rpm-body-back.svg`
- `docs/blueprints/rpm-body-top.svg`

## Modeling rules
1. No production dimension may be tuned directly in Blender; change the blueprint JSON first.
2. Geometry is generated from measured cross-sections and landmarks.
3. Hair and headwear never participate in the skull/head unit.
4. Front, side, back and top views use one scale and no perspective.
5. Role outfits are shells/attachments and never redefine canonical anatomy.
6. Every GLB candidate must pass Blender structure, orthographic silhouette, Cast, Idle/Walk/Interact and Game View gates.
7. Runtime activation remains blocked until independently certified.
