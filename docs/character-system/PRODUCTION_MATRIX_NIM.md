# NIM Production Matrix

## Piezas
| Fase | ID | Nombre | Slot | Tipo | Bone | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | nim_chef_hat | Gorro chef | head | accessory | head | ready |
| 1 | nim_dark_apron | Mandil oscuro | outerwear | accessory | torso | ready |
| 1 | nim_service_tray | Charola | hand_right | accessory | hand-right | ready |
| 1 | nim_explorer_hat | Sombrero explorador | head | accessory | head | ready |
| 1 | nim_explorer_bag | Mochila explorador | back | accessory | torso | ready |
| 1 | nim_beach_cap | Gorra playera | head | accessory | head | ready |
| 1 | nim_tropical_torso | Camisa tropical | torso | skinned_clothing | torso | needs_skinning |
| 2 | nim_waiter_shirt | Camisa mesero | torso | skinned_clothing | torso | needs_skinning |
| 2 | nim_chef_top | Filipina chef | torso | skinned_clothing | torso | needs_skinning |
| 2 | nim_simple_shoes | Zapatos simples | feet | skinned_clothing | — | needs_skinning |
| 2 | nim_sandals | Sandalias | feet | skinned_clothing | — | needs_skinning |
| 2 | nim_lanyard_badge | Gafete | neck | accessory | torso | ready |
| 2 | nim_notebook | Libreta | hand_left | accessory | hand-left | ready |
| 2 | nim_bucket | Cubeta | hand_left | accessory | hand-left | ready |
| 2 | nim_utility_vest | Chaleco utilitario | outerwear | skinned_clothing | torso | needs_skinning |
| 2 | nim_round_glasses | Lentes | face | accessory | head | ready |
| 3 | nim_jaguar_hood | Capucha jaguar | head | accessory | head | ready |
| 3 | nim_jaguar_tail | Cola jaguar | back | accessory | torso | ready |
| 3 | nim_jaguar_body | Traje jaguar | full_body | full_body_costume | root | needs_skinning |
| 3 | nim_raincoat | Impermeable | outerwear | skinned_clothing | torso | needs_skinning |
| 3 | nim_delivery_pack | Mochila delivery | back | accessory | torso | ready |

## Presets
| Fase | Presentation | Rol | Estado | Piezas |
| --- | --- | --- | --- | --- |
| 1 | cook | Cocinero | ready | nim_chef_hat, nim_chef_top, nim_dark_apron, nim_simple_shoes |
| 1 | waiter | Mesero | ready | nim_waiter_shirt, nim_dark_apron, nim_simple_shoes, nim_service_tray |
| 1 | explorer | Explorador | ready | nim_explorer_hat, nim_explorer_bag, nim_simple_shoes |
| 1 | player | Playero | ready | nim_beach_cap, nim_tropical_torso, nim_sandals |
| 2 | hostess | Hostess | ready | nim_waiter_shirt, nim_simple_shoes, nim_lanyard_badge |
| 2 | cleaner | Garrotero / limpieza | ready | nim_dark_apron, nim_simple_shoes, nim_bucket |
| 2 | cashier | Caja | ready | nim_waiter_shirt, nim_simple_shoes, nim_lanyard_badge |
| 2 | tourist | Turista | ready | nim_round_glasses, nim_tropical_torso, nim_sandals, nim_explorer_bag |
| 2 | local | Local | ready | nim_tropical_torso, nim_sandals |
| 3 | jaguar | Jaguar | ready_v1 | nim_jaguar_hood, nim_jaguar_tail (runtime v1); nim_jaguar_body (needs_skinning) |
| 3 | inspector | Inspector | ready | nim_utility_vest, nim_simple_shoes, nim_lanyard_badge, nim_notebook |
| 3 | delivery | Delivery | ready | nim_beach_cap, nim_simple_shoes, nim_delivery_pack |
| 3 | rain | Lluvia | ready | nim_raincoat, nim_simple_shoes |

## Gates
1. Diseno/referencia aprobada.
2. Malla limpia y escala/ejes correctos.
3. Fit sobre Nim runtime.
4. Skinning cuando la pieza sea deformable.
5. status=approved.
6. runtimeReady=true.
7. Preset sin dependencias no publicables.
8. Browser gate en Character Lab.
9. Gate de animacion/clipping en juego.