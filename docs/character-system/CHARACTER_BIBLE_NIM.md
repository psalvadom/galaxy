# NIM Character Bible

## Identidad
Nim es la base canonica del Restaurant Game: simple, amable, funcional, organico y atemporal.
La base no tiene boca, nariz, orejas ni cabello. La expresion se resuelve con los ojos.

## Contrato visual
- Piel calida marfil: #F4EFE6
- Ojos grafito: #2B2B2B
- Silueta redondeada, limpia y legible a distancia.
- Un solo cuerpo canonico; los roles se expresan mediante piezas y presets.
- No se cambia el esqueleto para crear un rol nuevo.

## Esqueleto nim_11bones_v1
1. root
2. leg-left
3. leg-right
4. torso
5. arm-left
6. forearm-left
7. hand-left
8. arm-right
9. forearm-right
10. hand-right
11. head

## Slots
- head
- face
- neck
- torso
- outerwear
- waist
- legs
- feet
- back
- hand_left
- hand_right
- full_body

## Materiales
| Token | Color |
| --- | --- |
| skin | #F4EFE6 |
| eyes | #2B2B2B |
| calmBlue | #4E9FDB |
| naturalGreen | #7CB342 |
| terracotta | #D67B5B |
| sand | #C9B89B |

## Dimensiones canonicas
| Medida | Normalizado |
| --- | --- |
| height | 1.0 |
| headHeight | 0.36 |
| headWidth | 0.44 |
| torsoHeight | 0.36 |
| legHeight | 0.2 |
| footLength | 0.56 |
| eyeCenter | 0.82 |
| baseOfHead | 0.64 |
| neckCenter | 0.56 |
| shoulderCenter | 0.5 |
| upperChest | 0.43 |
| waist | 0.3 |
| pelvisCenter | 0.2 |
| legRoot | 0.15 |
| knee | 0.07 |
| ankle | 0.02 |

## Prompt base
> Canonical Nim: soft minimalist humanoid, rounded head, slim neck, organic continuous body, warm ivory matte skin, two vertical graphite oval eyes, no mouth, nose, ears or hair; preserve canonical proportions and 11-bone runtime skeleton.

## Reglas de publicacion
- Una malla generada es referencia de autoria hasta pasar fit/rig.
- Una pieza publica requiere status=approved y runtimeReady=true.
- Ropa deformable debe pasar skinning al rig canonico.
- La base runtime actual conserva nim-base-v4.glb mientras una base nueva no pase el gate de rig.