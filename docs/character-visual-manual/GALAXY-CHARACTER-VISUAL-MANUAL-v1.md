# GALAXY CHARACTER VISUAL MANUAL v1

**Scope:** Galaxy Robot v1 + Guerrero Jaguar collectible costume  
**Runtime baseline:** commit `5f48ab1` (`P0.36.17 Jaguar Integrated Face Plate`)  
**Purpose:** freeze a measurable 2D/3D visual target before the next premium-material/lighting pass.

This manual is the art-direction and dimensional authority for the next Blender pass on `server1`.
It does **not** replace the current CharacterDNA, skeleton, animation, gameplay or collectible contracts.
The existing runtime is the baseline; the next pass must refine it rather than redesign it.

## 1. Non-negotiable visual identity

1. Galaxy Robot is a rounded toy-like robot, not a miniature human.
2. The glossy black region is the **face itself**, not a visor/accessory placed in front.
3. Eyes live inside that black facial plate. There is no mouth on Galaxy Robot v1.
4. The white head shell surrounds the face plate with only a light shell reveal.
5. Costumes frame the same face; they never create a second face or replace the robot identity.
6. Front, 3/4, profile and back must read as the same physical object.
7. 2D cards/thumbnails must be rendered from the same 3D master whenever possible.
8. Style target: premium collectible toy, readable at gameplay distance, never photorealistic.

## 2. Coordinate and unit authority

The source GLB uses glTF meters. Blender scene units must therefore be **Metric / meters / scale 1.0**.
The current carrier GLB (`rpm-base-v3-3.glb`) has a source mesh height of about `0.720 m`.
The procedural Galaxy shell built on that rig resolves to an accepted base robot height of about `0.657 m`.
All dimensions below are expressed in both meters and centimeters.
## 3. Galaxy Robot v1 - accepted base dimensions

| Element | Blender meters | Physical size | Authority / note |
|---|---:|---:|---|
| Overall base height | `0.657 m` | `65.7 cm` | Ground to top of white head shell |
| Head width | `0.378 m` | `37.8 cm` | `2 * .18 * 1.05` |
| Head height | `0.302 m` | `30.2 cm` | `2 * .18 * .84` |
| Head depth | `0.367 m` | `36.7 cm` | `2 * .18 * 1.02` |
| Torso width | `0.330 m` | `33.0 cm` | Rounded shell |
| Torso height | `0.356 m` | `35.6 cm` | Overlaps head/leg zones by design |
| Torso depth | `0.271 m` | `27.1 cm` | Rounded shell |
| Face-plate visible width | `0.312 m` | `31.2 cm` | Target full width |
| Face-plate visible height | `0.154 m` | `15.4 cm` | Target full height |
| Face-plate center height | `0.519 m` | `51.9 cm` | World height from floor |
| Eye center height | `0.527 m` | `52.7 cm` | World height from floor |
| Eye center separation target | `0.126 m` | `12.6 cm` | ±6.3 cm from center |
| Single eye visual box | ~`0.021 x 0.054 m` | ~`2.1 x 5.4 cm` | Neutral/angry vertical eye |
| Hand visual box | ~`0.082 x 0.088 x 0.076 m` | ~`8.2 x 8.8 x 7.6 cm` | Rounded toy hand |
| Foot visual box | ~`0.125 x 0.073 x 0.158 m` | ~`12.5 x 7.3 x 15.8 cm` | Width x height x depth |

**Tolerance for silhouette-critical parts:** ±2 mm for face-plate/eyes, ±5 mm for shell/limbs.
The next Blender pass must preserve these envelopes unless this manual is revised first.
## 4. Face plate - final semantic contract

The black face plate is a curved patch on the white head shell. It follows the shell curvature and is separated only by a render-safe offset.

- Geometry: `curved-shell-patch`.
- Role: `face`.
- Surface offset: `0.00045 m` = **0.45 mm** maximum.
- Border: exposed white shell, not an added torus/ring.
- Plate proportion: about **82.5% of head width** and **51% of head height**.
- Plate silhouette: soft horizontal oval with no hard corners.
- Exact profile view: black face may appear only as a very thin front-edge sliver; it must never read as a snout.
- Eyes are attached to the same curved face surface.

### Known baseline discrepancy to correct in the next art pass

`character-visual-style.js` declares eye centers at ±`0.063 m` (12.6 cm separation), but the current face-feature builder still resolves the robot eyes from ±`0.056 m` (11.2 cm separation).
The manual authority is **12.6 cm**. Blender and runtime must converge on that value.

## 5. 2D orthographic identity

The approved 2D identity must be generated from the 3D master, not redrawn independently.
Required master views are `front`, `threeQuarter`, `side`, and `back`.

- Front: perfectly symmetric shell; face centered; eyes at ±6.3 cm.
- 3/4: yaw `0.72 rad` = **41.25°**.
- Side: yaw **90°**; face plate must not protrude beyond the head tangent.
- Back: yaw **180°**; no facial black surface visible.
- Base orthographic framing: `0.90 m` vertical canvas envelope.
- Jaguar orthographic framing: `1.00 m` vertical canvas envelope.
- Thumbnail source: minimum `512 x 512`; master card render: `1024 x 1024` or higher.
- Silhouette drift between 2D card and 3D master: max **2.5%** in width/height.
## 6. Guerrero Jaguar - dimensional target

The current costume is directionally correct but its hood depth is smaller than the robot head depth. This is why the white base head can appear through the rear of the yellow hood in back/profile views.
That leak is not a stylistic feature; it is a geometry-clearance defect.

| Jaguar element | Current / derived | Target for Blender |
|---|---:|---:|
| Hood outer width | `0.443 m` / 44.3 cm | **44.3 cm** |
| Hood outer height | `0.394 m` / 39.4 cm | **39.4 cm** |
| Hood outer depth | `0.361 m` / 36.1 cm | **39.4 cm** |
| Base head depth | `0.367 m` / 36.7 cm | reference |
| Hood rear clearance | negative at baseline | **≥ 8 mm** everywhere |
| Hood shell thickness | procedural today | **4-6 mm** modeled shell |
| Visible face opening | generated around base face | **33.0 x 17.2 cm** max opening |
| Black face exposed | base face plate | **31.2 x 15.4 cm** |
| Each ear | ~8.9 x 12 cm | **9 x 12 cm** envelope |
| Each muzzle lobe | ~9.2 x 6.2 x 2.6 cm | preserve shallow volume |
| Nose | ~4.4 cm wide | **4.0-4.5 cm** |
| Fang visible length | ~5 cm | **4.5-5.0 cm** |
| Feather count | 5 | **5** |
| Feather visual envelope | ~4.1 x 14.8 cm each | preserve |
| Overall Jaguar height incl. crest | ~`0.825 m` | **82-83 cm** |
| Tail centerline length | `0.269 m` | **26-27 cm** |
| Shield diameter | `0.201 m` | **20 cm** |
| Paw-glove width | ~12.4 cm | **12-13 cm** |
| Paw-boot footprint | ~15.2 x 19.4 cm | **15 x 19 cm** |

The hood must be a true shell/opening in Blender. Do not solve the face opening by placing an opaque full sphere behind the face and hoping the face renders in front.
## 7. Jaguar face composition

The costume must read in this order:

`yellow hood -> upper muzzle/nose/fangs + partial cream cheeks -> original black robot face -> cyan eyes`

Never create a cream/white closed ring around the black face. The cheeks are partial side framing only.
The upper muzzle sits above the black plate and may overlap its top silhouette slightly; it must not push the face forward.
At strict side view the muzzle may project, but the black robot face must remain on the head shell surface.

Back view requirements:

- Yellow hood fully covers the base white head.
- No white circular patch may appear at the rear of the hood.
- Feather roots are integrated into the hood crown, not visibly floating.
- Tail emerges from the costume/waist zone with a clear attachment point.

## 8. Material authority - premium toy, not photorealism

Use Blender Principled BSDF. Values below are starting targets and should be visually matched in Chrome after export.

| Material | Base color | Roughness | Metallic | Extra |
|---|---|---:|---:|---|
| White robot shell | `#F2F5F2` | `0.30-0.34` | `0.08-0.14` | clearcoat 0.15-0.20 |
| Black face plate | `#07161D` | `0.16-0.20` | `0.25-0.30` | clearcoat 0.30-0.40 |
| Cyan eyes | `#74EFFF` | `0.25-0.32` | `0.05` | emission restrained |
| Joint/hand neutral | `#C6D1CF` | `0.36-0.40` | `0.10-0.16` | softer than shell |
| Jaguar yellow | `#D99635` | `0.55-0.62` | `0.00` | matte costume/toy finish |
| Jaguar cream | `#F3E3C2` | `0.58-0.66` | `0.00` | no plastic glare spike |
| Jaguar dark spots | `#3B281D` | `0.62-0.70` | `0.00` | same surface family |
| Feather red/green | existing palette | `0.52-0.60` | `0.00` | slightly firmer highlight |
| Shield rim | `#CDA04B` | `0.35-0.45` | `0.10-0.20` | painted-metal hint only |

Micro-texture must remain subtle. At gameplay distance the materials separate by roughness/highlight, not by noisy bitmap detail.
## 9. Lighting standard

The current Character Lab already uses ACES tone mapping and a three-source lighting idea, but it does **not** currently use real cast/contact shadows. The premium pass must add grounding without turning the character realistic/gritty.

### Browser baseline today

- Tone mapping: ACES Filmic.
- Exposure: `1.05`.
- Hemisphere: sky `#CAF5FF`, ground `#263327`, intensity `2.1`.
- Warm directional key: `#FFE6B8`, intensity `3.1`, position `(3,5,4)`.
- Cool directional rim: `#4EB6DF`, intensity `1.4`, position `(-4,2,-3)`.

### Blender look-dev equivalent

Use Eevee first for iteration, Cycles only for final material reference if required.
For the ~0.66 m character, start with:

- Key Area: 1.2 m square, about 600 W, 4300-4700 K, 35-45° above and 30-40° camera-right.
- Fill Area: 1.5 m square, about 180 W, 5500-6000 K, camera-left.
- Rim Area: 0.8 m square, about 350 W, 6500-7500 K, rear-left.
- World/environment strength: 0.20-0.35, neutral/cool studio environment.
- Ground plane: neutral dark teal/gray, roughness ~0.85.

Enable soft cast shadows and contact shadows. The feet must visibly sit on the floor; head/torso, arms/torso and costume/body intersections need local occlusion.
Shadow softness is more important than darkness. No hard theatrical shadow edges.
## 10. Camera authority

Character Lab studio currently uses a 36° vertical FOV. On a 36 mm sensor this is approximately a **55 mm lens**.
Use that lens as the hero/presentation standard so Blender and Chrome do not disagree because of perspective.

### Hero / Lab-equivalent camera

- Lens: `55 mm` on 36 mm sensor.
- Camera-to-target distance: about `1.88 m` for the current lab framing.
- Target/look-at height: about `0.39 m` above ground.
- Base yaw views: front `0°`, 3/4 `41.25°`, profile `90°`, back `180°`.
- Do not use wide-angle lenses below 45 mm for cards or character approval.

### Orthographic production camera

Use a true orthographic camera for dimension/reference plates.

- Base robot ortho scale: `0.90 m` vertical.
- Jaguar ortho scale: `1.00 m` vertical.
- Front camera is on the +Y side looking toward -Y after glTF import into Blender.
- Side camera is on +X looking toward -X.
- Back camera is on -Y looking toward +Y.
- All cameras target the same ground-centered origin.

## 11. Blender collection hierarchy

Do not remodel the rig. Import and preserve `rpm-base-v3-3.glb` as the animation carrier.
Recommended master structure:

```text
GALAXY_ROBOT_MASTER
  RIG_CARRIER
  BODY
    HEAD_SHELL
    FACE_PLATE
    EYES
    TORSO_SHELL
    ARMS_HANDS
    LEGS_FEET
  COSTUME_JAGUAR
    HOOD_SHELL
    EARS
    MUZZLE_NOSE_FANGS
    FEATHERS
    COLLAR
    PAW_GLOVES
    PAW_BOOTS
    TAIL
    SHIELD
```

Apply object scale before export. Preserve bone names and all current attachment semantics.
## 12. Server1 production-tool preflight

The tools are present on `server1`:

- Blender 3.6.23: `/home/seisxfbz/tools/blender-3.6.23-linux-x64/blender`
- Blender 5.2.1: `/home/seisxfbz/tools/blender-5.2.1-linux-x64/blender`
- Chrome/Puppeteer browser QA is already proven by the passing Character Lab and Browser Release gates.

### Current Blender blocker discovered during this manual review

Both installed Blender binaries currently fail before startup because `libGL.so.1` is missing.
`ldd` reports only that missing GL dependency in the first pass.
Do **not** begin model edits until Blender headless startup succeeds.
On AlmaLinux 8 this library normally comes from the GL/libglvnd stack; resolve it at system or user-library level, then prove:

```bash
blender --background --version
```

The next implementation pass must record the exact Blender executable/version used so the `.blend` result is reproducible.
## 13. Chrome comparison gate

Chrome is the runtime truth after Blender export. Every art iteration must be checked in the existing Character Lab, not approved from Blender alone.

Required screenshot matrix for base robot and Jaguar:

1. front / neutral / idle
2. 3/4 / neutral / idle
3. profile / neutral / idle
4. back / neutral / idle
5. front / happy
6. front / angry
7. 3/4 / walk
8. 3/4 / interact
9. 3/4 / sit

For each render, compare Blender and Chrome at the same 55 mm-equivalent perspective or the same orthographic view.
Acceptance: silhouette delta ≤2.5%; face-plate width/height delta ≤2 mm; eye centers ≤2 mm; costume hard-point delta ≤5 mm.

Use image overlays/difference images for approval. A render that looks good only from 3/4 is not approved.
## 14. 2D illustration production rule

The gallery must stop being a separate interpretation of the character.
Once the Blender master is accepted, 2D assets are produced from it:

- `card_front.png`: orthographic or 55 mm front/3-4 render, transparent background.
- `card_thumb.png`: crop/resize of the same approved render.
- `character_sheet_front.png`, `side`, `back`, `threeQuarter`: same master, same materials.
- Optional marketing illustration may add paint/texture, but cannot alter silhouette or costume topology.

This makes the chain:

`Blender master -> exported GLB -> Chrome runtime -> approved render -> 2D card/thumbnail`

not:

`concept art -> separate thumbnail -> separate runtime approximation`.

## 15. What must improve from the current screenshots

- Keep the current integrated black face; do not reintroduce a separate visor ring.
- Correct the eye-spacing implementation to the 12.6 cm target.
- Remove the visible white base-head leak on the rear of the Jaguar hood.
- Give the hood a real opening and shell thickness in Blender.
- Add soft contact/cast shadows so feet and attached modules have physical grounding.
- Preserve the current rounded toy proportions; no anatomical realism pass.
- Improve material separation mainly through roughness/highlight, not texture noise.
- Render gallery imagery from the approved master instead of hand-coded colored ovals.