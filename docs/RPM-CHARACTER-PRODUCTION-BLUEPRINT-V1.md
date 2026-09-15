# RPM Character Production Blueprint v1

Status: **SUPERSEDED by Production Blueprint v2 / Master Reference v1**

Historical authority: `character-assets/rpm/rpm-canonical-blueprint-v1.json`. Do not use for new modeling. Current authority is `rpm-canonical-blueprint-v2.json`, derived from the approved-art Master Reference v1.

## Canonical rule
RPM uses one canonical body and one semantic rig. CharacterDNA variation is constrained to the tolerance envelope; role clothing, props, gloves, hair and headwear are modular Presentation layers.

## Measurement system
`H = true skull height from crown to chin, excluding hair/headwear = 0.24 scene units`. Canonical total height is exactly `3.00H`. Front / Side / Back / Top are orthographic measurement views; 3/4 is validation only.

## Frozen dimensions
| Dimension | Value |
|---|---:|
| Total body height | 3.00H |
| Head W / H / D | 1.18 / 1.00 / 1.02H |
| Face panel W / H | 0.82 / 0.60H |
| Torso max W / H / D | 1.04 / 0.98 / 0.70H |
| Shoulder / hip lines | 1.78 / 0.90H |
| Arm visual length | 0.92H |
| Leg W / visual height | 0.39 / 0.52H |
| Foot W / D / H | 0.58 / 0.60 / 0.26H |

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
   Dedicated hand material remains skin by default and becomes glove material contextually; no floating glove shell.
6. Every GLB candidate must pass Blender structure, orthographic silhouette, Cast, Idle/Walk/Interact and Game View gates.
7. Runtime activation remains blocked until independently certified.
