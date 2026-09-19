# NIM Runtime Contract

## Identidad
- assetId: nim
- skeletonId: nim_11bones_v1
- Manifest publico: seis89.character.asset.v1
- Catalogo de autoria: seis89.character.catalog.v1

## Modelo base
El runtime usa el GLB riggeado existente. Las bases generadas por Hunyuan no sustituyen el runtime hasta preservar los 11 huesos, nombres, escala, origen y animaciones.

## Tipos
- accessory: pieza rigida; puede anclarse a un bone.
- skinned_clothing: prenda deformable; requiere skinning al skeleton.
- full_body_costume: traje completo; debe preservar el skeleton o declarar reemplazo compatible.

## Attach
- bone: nodo hijo del bone indicado.
- root: nodo relativo a la raiz.
- skinned: malla con skin/weights compatibles con nim_11bones_v1. En runtime se re-vincula por nombre a los 11 bones vivos de Nim, conservando las boneInverses del GLB de la prenda.

## Seguridad de publicacion
El exportador y el viewer aplican doble gate: status=approved AND runtimeReady=true.

## URL de presentacion
character-lab.html?asset=nim&presentation=<id>

La presentacion base no monta piezas. Un preset authored se aplica encima de la presentacion interna base de Nim.

## Gates skinned v1
- QA estructural local: 8/8 piezas PASS.
- Browser rebind: 8/8 piezas PASS sobre `nim_11bones_v1`.
- Animacion: 32/32 estados PASS (`idle`, `walk`, `interact`, `sit`).
- Geometria deformada: 8/8 PASS sin explosiones de pesos ni perdida de bones.
- Presets reales: 13/13 PASS en Character Lab.
- Juego: `cook`, `waiter`, `busser`, `dishwasher` PASS conservando rol y skeleton.

## Disfraces
- Los uniformes de rol son el default de Nim.
- Un disfraz reemplaza temporalmente el preset de rol solo cuando existe un inventario de disfraces persistido y equipado explicitamente.
- Jaguar v1 completo monta `nim_jaguar_body` + `nim_jaguar_hood` + `nim_jaguar_tail`; el rol del actor no cambia al equiparlo.