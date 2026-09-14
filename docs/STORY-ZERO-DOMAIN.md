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