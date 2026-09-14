# Story Zero — Domain v1

## Authority
- `StoryPortfolio` pertenece al perfil y contiene N `RestaurantStory`.
- Cada restaurante conserva su propio `storyState`, caja MXN, activos y progreso.
- `portfolioPoints` pertenecen al jugador; no son MXN ni tienen tipo de cambio.
- Asignar puntos a un proyecto no modifica caja automáticamente: compra un `benefitId`.

## Invariantes
- Historia I (`MI PRIMER NEGOCIO`) está disponible; II y III existen pero están bloqueadas.
- La inversión inicial patrocinada del restaurante nunca se convierte por sí sola en puntos.
- Recuperación de puntos proviene sólo de valor elegible de activos y milestones explícitos.
- Los puntos asignados a un restaurante quedan comprometidos; no se transfieren entre proyectos activos.
- `bankrupt` y `sold` son terminales para Modo Historia.
- Toda salida terminal conserva un `quick_play_snapshot` independiente del estado vivo.
- Quick Play nunca escribe en la historia de origen.
- Un restaurante puede quebrar; el perfil y sus puntos persisten.
- El ledger operativo actual sigue siendo MXN y continúa bajo `world-engine.js`.
- Un save legacy se migra envolviendo el `storyState`; no se reinterpreta su economía.

## Fuera de este slice
Lobby, repositorio persistente multi-restaurante, setup vacío, obligaciones, settlement diario,
solvencia, catálogo de beneficios, préstamos, venta y UI de Historia II/III.
## Repository v1
- La persistencia multi-restaurante vive detrás de `createStoryRepository(storage)`.
- El key nuevo es `rpmx.story-portfolio.v1`; el save legacy se conserva intacto.
- La primera carga puede migrar el save actual una sola vez y envolverlo como Historia I.
- Cada escritura incrementa `revision`; un `expectedRevision` obsoleto falla en vez de pisar datos.
- El Repository acepta un adapter de storage, por lo que localStorage puede sustituirse después sin cambiar dominio.
## Historia I · configuración v1

`config/story-zero.json` concentra capital, catálogo de setup, requisitos de apertura, PREP y obligaciones.
Los montos son calibración provisional; cambiar balance no requiere cambiar el dominio.
Historia I inicia como `setup`, con cascarón vacío y MXN propios del restaurante.
La ubicación fallback del runtime no cuenta como selección: `setup.locationSelected` debe ser verdadero.
Compras de setup pasan por el ledger MXN del restaurante; la UI no crea capacidades directamente.
PREP está disponible sólo en `preopen`; durante `service` no es una acción válida.
La apertura se deriva de requisitos data-driven y no de condicionales dispersos en UI.

## Lobby Story Zero v1

La integración visible queda detrás de `?storyzero=1`; el flujo legacy es el default.
El lobby deriva sus tarjetas del portfolio persistido y no de variables sueltas de UI.
La migración del save legacy es no destructiva y el restaurante migrado puede continuar desde el portfolio.
Cuando una sesión Story Zero persiste, actualiza `RestaurantStory.storyState` y guarda por revisión.
Los restaurantes `setup` no entran todavía al runtime 3D: primero debe existir un cascarón materializable sin falsificar assets.

## Cascarón 3D v1

El estado `setup` materializa sólo assets realmente adquiridos; piso y paredes son estructura permanente.
Cocina, cobro, mesas y personal son fixtures derivados del StoryState, no decoración siempre presente.
Objetos no adquiridos no participan en navegación ni raycast porque sus grupos/mesas quedan fuera de la escena activa.
La persistencia de `setup` conserva el catálogo de assets y empleados; nunca lo reemplaza por el inventario legacy del runtime.
El layout de las mesas visibles se guarda en `business.setup.layout`.
Historia I exige 4 mesas en la primera apertura mientras el runtime operativo base tenga capacidad inicial fija de cuatro.

## Ubicación Story Zero v1

La ubicación se elige explícitamente sobre el mapa; ninguna coordenada fallback satisface apertura.
La selección es de dos pasos: candidato visual y confirmación, para no confundir arrastre/zoom con colocación.
La transformación geográfica usa un único contrato métrico reversible (`story-zero-location-engine.js`).
La coordenada confirmada se guarda en `business.location` con `setup.locationSelected=true`.
Cancelar regresa al origen; confirmar lleva al cascarón del restaurante.

## Lifecycle v1
- El tiempo económico avanza sólo por cierres de jornadas simuladas; no por tiempo real fuera del juego.
- Story Zero usa `recurringObligations`; el `DAILY_FIXED` legacy queda fuera de esta ruta.
- Solvencia: `active → atRisk → insolvent`; dos cierres insolventes consecutivos recomiendan quiebra terminal en v1.
- La quiebra se materializa dentro del lifecycle engine y congela un `quick_play_snapshot` antes de terminar la historia.
- Activos comprados con capital patrocinado nacen `portfolioRecoveryEligible:false`; no pueden fabricar puntos al quebrar.
- El cierre terminal se guarda directamente al StoryPortfolio y nunca vuelve a atravesar el sincronizador legacy.
- `PREP` de Story Zero sólo es ejecutable en preapertura.

## Quick snapshot adapter v1
- Una historia terminal conserva un snapshot inmutable y puede derivarse a un escenario `quick_operation`.
- El adaptador copia identidad, ubicación, layout y loadout; no entrega referencias mutables al `RestaurantStory`.
- Operación Rápida sigue siendo read-only respecto al portfolio porque el ledger sólo acepta escrituras en `career`.
- Al iniciar Quick se normalizan mesas y fixtures para no heredar estado visual de otro restaurante.
- Mesero y cocinero base se restauran explícitamente antes del turno Quick.

## Reinvestment v1
- Los puntos del portfolio no tienen equivalencia global con MXN; compran beneficios discretos definidos por configuración.
- Un beneficio se aplica sólo durante `setup`, una sola vez por restaurante, y consume puntos mediante `allocatePortfolioPoints`.
- Los grants por puntos usan el mismo contrato de setup que las compras con caja, pero no generan movimientos de efectivo.
- Compra y grant comparten la autoridad `setupItemApplicationCount`, por lo que un item no repetible no puede duplicarse entre ambas fuentes.
- Activos aportados mediante puntos quedan `portfolioRecoveryEligible:false` en v1 para impedir ciclos de inversión → quiebra → recuperación.
- Las aportaciones quedan registradas en `playerPointsInvested` y aisladas por RestaurantStory.

## Recoverable value v1
- El capital patrocinado y sus assets no generan puntos por sí mismos.
- El valor recuperable se construye con hitos one-shot: 10/50 clientes atendidos, 7 días operados, primer cierre en equilibrio operativo y primera expansión.
- Los hitos viven en `RestaurantStory.milestones`; no alteran caja y sólo se convierten en puntos al liquidar la historia.
- El cierre terminal no concede hitos nuevos: liquida únicamente valor ganado en cierres anteriores.
- El lobby muestra valor recuperable antes de quiebra y puntos efectivamente recuperados después.

## Story Zero end-to-end gate
El gate `story-zero-e2e-smoke.mjs` prueba en una sola secuencia: crear Historia I, equipar con capital propio del restaurante, abrir, liquidar obligaciones por jornadas simuladas, acumular hitos recuperables, caer en insolvencia y quiebra, conservar snapshot Quick read-only, recibir puntos, crear un segundo RestaurantStory, reinvertir puntos sin tocar su caja y persistir/releer el portfolio.

Este checkpoint define **Zero** como circuito mínimo de dominio; no implica despliegue ni sustituye QA visual/manual del flujo `?storyzero=1`.
