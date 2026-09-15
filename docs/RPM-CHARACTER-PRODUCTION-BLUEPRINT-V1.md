# RPM Character Production Blueprint v1

Status: **FROZEN FOR MODELING**

This contract converts the approved RPM Canonical Body / Rig / Modular Parts / Role Validation sheets into measurable production geometry. The machine-readable authority is `character-assets/rpm/rpm-canonical-blueprint-v1.json`; this Markdown is a human-readable projection of that JSON.

## Canonical rule
RPM uses one canonical body and one semantic rig. CharacterDNA may vary identity only inside the frozen tolerance envelope. Role, uniform, props, gloves and headwear are Presentation overlays and never redefine the body.

## Measurement system
`H = canonical skull height excluding hair = 0.24 scene units`. Canonical body height is `2.88H` before headwear. Front / Side / Back are measurement views; 3/4 is aesthetic validation only.

## Frozen dimensions
| Dimension | Value |
|---|---:|
| Total body height | 2.88H |
| Head W / H / D | 1.28 / 1.00 / 1.05H |
| Face panel W / H | 0.90 / 0.68H |
| Torso top / bottom width | 1.00 / 0.92H |
| Torso height / depth | 0.90 / 0.60H |
| Shoulder line / hip line | 1.55 / 0.74H |
| Arm visual length | 1.00H |
| Leg width / visual height | 0.27 / 0.60H |
| Foot W / D / H | 0.46 / 0.52 / 0.22H |

## Rig contract
The semantic bone set remains: `root`, `torso`, `head`, `arm-left`, `arm-right`, `leg-left`, `leg-right`. For v2.0 the Kenney CC0 rest matrices are intentionally preserved as the animation carrier; the blueprint controls authored geometry, proportions and attachment anchors. Bone names or carrier-rest changes require an explicit contract-version bump.

## Anchors
- headwear: `[0, 0, 2.82]` H
- chest: `[0, 0.36, 1.35]` H
- waist: `[0, 0.36, 0.8]` H
- back: `[0, -0.36, 1.35]` H
- hand-left: `[0.88, 0, 0.82]` H
- hand-right: `[-0.88, 0, 0.82]` H

## DNA deformation limits
- height 0.95–1.05
- shoulders 0.96–1.04
- torso 0.96–1.04
- legs 0.96–1.04
- head 0.97–1.03

## Modeling rules
1. No body dimension may be tuned directly in Blender without first changing the blueprint JSON.
2. Generated geometry must derive from `H` and blueprint values.
3. Face panel, hair and facial features scale from blueprint head metrics.
4. Clothing stays modular Presentation geometry and cannot redefine canonical anatomy.
5. Every candidate must pass Front / 3/4 / Side / Back, Cast, Idle / Walk / Interact and Game View.
6. Runtime activation remains blocked until the production matrix passes independently.
