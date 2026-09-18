# Puerto Morelos Tiny Planet — P0 checkpoint

Date: 2026-09-07
Host: server1.seis89.com
Public URL: https://mapa.restaurantesenpuertomorelos.com/
Source: /home/seisxfbz/apps/rpmx-tiny-planet-p0
Document root: /home/seisxfbz/mapa.restaurantesenpuertomorelos.com

## Architecture
- Pure static HTML/CSS/ES modules.
- Three.js is vendored locally under vendor/three.module.js.
- No Node/Next runtime, no systemd service, no reverse proxy, no database.
- Apache/cPanel serves the build directly.
- CSP and basic browser security headers are set in .htaccess.

## Why this differs from the retired map
The previous Next.js map runtime (`rpmx-mapa-3d.service`, port 3100, `/home/seisxfbz/apps/mapa-rpmx`) was removed during the 2026-09-02 incident cleanup. This P0 does not reuse that checkout or runtime.

## Verified
- cPanel subdomain recreated successfully.
- Authoritative/public DNS A -> 203.161.56.148.
- Apache syntax OK.
- HTTP 200 for index/app.js/vendor Three.js.
- HTTPS 200.
- TLS certificate SAN contains mapa.restaurantesenpuertomorelos.com and www.mapa.restaurantesenpuertomorelos.com; expiry 2026-11-14.
- Main site https://restaurantesenpuertomorelos.com/ remained HTTP 200 after cutover.

## P0.2 — 2026-09-07
- World topology now encodes Puerto Morelos coast, Federal 307, Ruta de los Cenotes, Leona Vicario, hotel zone, mangrove, reef, Faro and pier.
- Restaurant entry is now a real scene transition, not only a camera zoom/modal.
- Added a cutaway restaurant diorama with kitchen, cashier, four tables, waiter, cook and six customer agents.
- Added visible service loop: customers enter, occupy tables, orders progress, waiter traverses the room, day cash advances.
- Protection Civil event appears after the restaurant operates for several seconds and remains one-shot.
- Added world/restaurant scene switching with fade and explicit return to MUNDO.
- Public smoke: index/CSS/app/Three modules HTTP 200; Apache syntax OK; main restaurantesenpuertomorelos.com remains 200.

## P0.3 — Primer turno jugable (2026-09-07)
- Cámara canónica 3/4 del restaurante.
- Clientes aparecen por la entrada y esperan acción del jugador.
- Flujo interactivo: tocar cliente -> tocar mesa libre.
- Mesero: mesa -> cocina -> entrega -> cobro.
- Cocinero reacciona durante preparación.
- Cada cuenta cobrada suma $460 a Caja y Caja día.
- Mesa queda sucia después del cobro; el jugador debe tocarla para iniciar limpieza.
- Protección Civil ya no aparece por tiempo: requiere >=3 cuentas cobradas y >=1 mesa limpiada.
- Evento sigue siendo one-shot.
- P0.3 preserva mundo/diorama y retorno a MUNDO.

## P0.5 — cierre diario y utilidad (2026-09-07)
- Separa ventas, costos variables, margen de contribución, costos fijos diarios y extraordinarios.
- Supuesto económico P0.5 explícito: renta 25k/mes + nómina 36k/mes + servicios/admin 18k/mes = 79k/mes.
- Costos fijos diarios prorrateados: 2,633 MXN.
- El botón CERRAR DÍA sólo aparece al terminar 5 cuentas, limpiar mesas y resolver el evento.
- Al cierre se descuenta el costo fijo diario y se calcula resultado del día, caja final y runway.
- La corrección de Protección Civil, si se paga, se registra como extraordinario de 8,500 MXN.

## P0.6 — jornada completa jugable
- Assets: v11.
- Jornada comprimida: 13:00–22:00 en 96 s de simulación activa.
- Demanda determinista de temporada baja: 18 clientes con hora de llegada y paciencia individual.
- Clientes pueden abandonar la fila; `PERDIDOS` se contabiliza y reduce ventas potenciales.
- Punto de equilibrio operativo: 10 cuentas con margen unitario de $290 y costo fijo diario de $2,633.
- Resultado ahora depende del desempeño: 9 cuentas = -$23; 10 = +$267; 18 = +$2,587 antes de extraordinarios.
- Evento externo pausa la simulación mientras se decide.
- Cierre exige 22:00, clientes resueltos y mesas limpias; resumen muestra atendidos/perdidos y resultado directo.
- Direct-drag se conserva.

## P0.7 human factors — 2026-09-07
- Customers now expose emotion as a visible 1/3, 2/3, or 3/3 state: angry/sad, neutral, content/happy.
- Customer emotion reacts to patience, queue time, order/cook wait and service quality.
- Waiter and cook have separate emotion, morale, stress and physical energy.
- Worker energy changes effective movement/production speed; cook fatigue changes prep rate.
- Low energy increases stress; sustained stress can degrade worker emotion.
- Workers expose a visible physical-energy bar above the agent.
- Tap waiter/cook to inspect energy/stress/emotion and request an approximately 15-minute break when available.
- A break temporarily removes capacity while recovering energy and reducing stress.
- Protection Civil choices now also affect team stress/morale.
## P0.7.1 — canon de emociones (2026-09-07)
- Emociones canónicas congeladas: `FELIZ`, `NEUTRAL`, `MOLESTO`.
- `CONTENTO`, `BIEN`, `TRISTE` y `ENOJADO` dejan de existir como estados activos.
- Clientes y personal comparten el mismo vocabulario emocional de 3 estados.
- Energía física, estrés y moral permanecen como variables separadas; cansancio no es una emoción.
- El nivel visual 1/3, 2/3, 3/3 se conserva como representación derivada: molesto, neutral, feliz.
## P0.8 — servicio legible + cierre compacto (2026-09-07)
- Las mesas muestran plato/comida/vaso durante consumo y vajilla desplazada cuando quedan sucias.
- El estado físico de la mesa comunica servido, consumido/sucio y limpieza sin depender sólo del HUD.
- Se registra el desenlace emocional al pagar usando únicamente `FELIZ / NEUTRAL / MOLESTO`.
- El cierre prioriza resultado, atendidos/perdidos, salida emocional de clientes y estado final del equipo.
- El detalle contable permanece bajo `VER DETALLE FINANCIERO`.
- Emoción y energía del personal permanecen separadas en el cierre.
## P0.9 — propina como feedback humano (2026-09-07)
- Sólo clientes `FELIZ` dejan propina; el monto es determinista según satisfacción final: $20 / $40 / $60.
- La propina no entra a caja ni al P&L del restaurante; se trata como recompensa del personal.
- Cada propina aparece brevemente sobre la mesa como feedback 3D.
- La propina mejora levemente moral y reduce estrés del mesero, sin crear nuevas emociones.
- El cierre muestra propinas del turno y número de mesas que dejaron propina.
- Se preserva el canon `FELIZ / NEUTRAL / MOLESTO`.


## P0.10 — cuenta, pago y limpieza físicos (2026-09-07)
- El cierre de mesa deja de comprimir cuenta y pago en una sola visita.
- Flujo explícito: termina consumo -> pide cuenta -> mesero va a caja -> entrega cuenta -> cliente prepara pago -> mesero recoge pago -> procesa en caja -> vuelve a mesa -> cliente sale.
- La cuenta aparece físicamente sobre la mesa durante la espera de pago.
- Una mesa sucia ya no se limpia por temporizador remoto: tocarla sólo solicita limpieza.
- El mesero debe desplazarse físicamente a la mesa y completar la tarea allí; limpieza consume energía y agrega una carga pequeña de estrés.
- El scheduler prioriza plato listo, pago, cuenta, pedido y finalmente limpieza solicitada.
- Se restaura la compuerta del evento externo: requiere tiempo mínimo, >=3 cuentas cobradas y >=1 mesa realmente limpiada.
- Debug expone `tableStates`, `waiterJob` y `cleanedCount` para QA determinista.

## P0.11 — Cesium geospatial world + Three restaurant (2026-09-07)
- `MODO MUNDO` now prefers CesiumJS 1.145.0 on a WGS84 globe; the previous handmade Three.js planet remains as automatic fallback.
- CesiumJS is vendored locally under `vendor/cesium` (no CDN runtime dependency, no Node service).
- Basemap uses OpenStreetMap tiles with attribution; no Cesium ion token is required for this prototype.
- World starts georeferenced on Puerto Morelos and exposes a simulation-restaurant marker plus Puerto Morelos / Leona Vicario context.
- Clicking the Cesium restaurant marker enters the existing Three.js restaurant diorama. Returning to MUNDO restores Cesium.
- Restaurant simulation remains isolated in Three.js, preserving P0.10 account/payment/cleaning state machine.
- Old Three.js globe remains available if Cesium initialization fails; if OSM imagery is unavailable, Cesium can still render the base globe.

## P0.12 — dispatcher de tareas configurable (2026-09-07)
- Las tareas del mesero ya no se eligen con una cadena fija de `findIndex` por tipo.
- Cada estado operativo genera un candidato (`serve`, `payment`, `bill`, `order`, `clean`) y el dispatcher calcula prioridad dinámica.
- La prioridad combina base, antigüedad de la tarea, presión de clientes esperando, bloqueo de capacidad y boost manual.
- Una mesa sucia entra automáticamente al pool de trabajo; no requiere clic para poder ser limpiada.
- Tocar una mesa con tarea pendiente ya no "ejecuta" la acción: aplica prioridad manual temporal.
- La política está externalizada en `config/service-policy.json`; el código conserva un fallback seguro si el JSON no carga.
- Las mesas guardan `taskSince` al entrar en estados accionables para evitar starvation; una limpieza vieja gana prioridad con el tiempo.
- `window.__rpmxDebug.service()` expone política y candidatos actuales para QA del dispatcher.

## P0.13 — flujo visible sin dashboard permanente (2026-09-07)
- El pase de cocina ahora acumula platos físicamente cuando hay órdenes listas esperando al mesero.
- La cocina muestra tickets físicos mientras una comanda está en producción/salida, haciendo visible la carga sin KPI abstracto.
- Al tocar al mesero, su panel muestra tarea actual y las siguientes tareas según el dispatcher dinámico.
- Al tocar al cocinero, el mismo panel contextualiza comandas en preparación y platos detenidos en el pase.
- Las etiquetas de tarea se leen desde `config/service-policy.json`; la UI no depende de nombres codificados en el dispatcher.
- Una mesa sucia sigue entrando automáticamente al pool; tocarla sólo aplica boost manual.
- `window.__rpmxDebug.flow()` expone buffers: entrada, pedidos, cocina, pase, cierre y rotación.

## P0.14 — diagnóstico contextual de cuellos de botella (2026-09-07)
- El flujo sigue siendo visible físicamente; no se añade un dashboard permanente.
- `flowSnapshot()` modela seis buffers: entrada, pedidos, cocina, pase, cobro y rotación.
- `flowDiagnosis()` calcula la presión dominante según acumulación, impaciencia y capacidad bloqueada.
- La ponderación vive en `config/flow-policy.json`; el runtime conserva fallback local.
- Si hay clientes esperando, cero mesas libres y mesas sucias, la rotación recibe presión adicional porque bloquea ingreso futuro.
- Al tocar mesero o cocinero, el panel muestra `PRESIÓN PRINCIPAL` y una causa legible, además del trabajo actual y siguiente.
- `window.__rpmxDebug.diagnosis()` expone diagnóstico y scores para QA sin convertirlos en HUD de jugador.

## P0.15 — primera mejora que cambia el flujo (2026-09-07)
- La caja se vuelve una estación inspeccionable; tras 2 cuentas cobradas revela la primera mejora tangible.
- `TERMINAL PORTÁTIL` se define en `config/upgrades.json`, incluyendo costo, desbloqueo y tiempo de cobro en mesa.
- Sin mejora, el pago conserva el recorrido físico mesa -> caja -> mesa.
- Con la terminal, los nuevos trabajos de pago usan mesa -> terminal en mesa -> salida; el mesero deja de caminar a caja para procesar el pago.
- El modo de pago se congela al crear cada trabajo, evitando que una compra a mitad de recorrido cambie una tarea ya iniciada.
- La terminal aparece físicamente en el mesero cuando está instalada; la caja muestra `MEJORA` cuando el equipo se desbloquea.
- La compra reduce caja y se registra separadamente como inversión en equipo; el cierre distingue resultado operativo de flujo de caja después de inversión.
- El catálogo de mejoras queda separado del dispatcher y del diagnóstico de buffers para evitar convertir upgrades en excepciones dentro de la política de servicio.

## P0.16 — charola y batching físico (2026-09-07)
- Segunda mejora tangible: `CHAROLA DE SERVICIO`, comprable desde el pase después de 4 cuentas.
- La charola permite llevar hasta 2 platos en una sola visita a cocina/pase y repartirlos en ruta M1 -> M2.
- El dispatcher no espera siempre por llenar la charola: sólo hace una espera corta si un segundo plato está realmente próximo y el primero aún es joven.
- `capacity`, `batchWaitSeconds` y `maxFirstPlateAge` viven en `config/upgrades.json`, no como constantes de gameplay dispersas.
- Una tarea de servicio congela su capacidad al comenzar; comprar la charola no muta un viaje que ya estaba en curso.
- El mesero muestra físicamente la charola y 1/2 platos según carga real.
- El pase expone su propia etiqueta `MEJORA` y el panel de equipo ahora es reutilizable por estación (CAJA/PASE).
- Debug añade `window.__rpmxDebug.batching()` con viajes, viajes agrupados, platos servidos y carga actual.
- QA sin navegador: sintaxis, JSON y pruebas exactas de helpers de batching PASS antes del deploy.

### P0.17 — garrotero / especialización de roles
- Nuevo GARROTERO contratable desde estación PERSONAL tras 6 cuentas.
- Costo configurable por turno; se registra como personal adicional, no inversión.
- Tras contratarlo, las tareas `dirty → clean` salen del dispatcher del mesero y pasan a un dispatcher propio de rotación.
- El garrotero existe físicamente, puede inspeccionarse/descansar y comparte diagnóstico de flujo.
- La prioridad manual sobre una mesa sucia sigue funcionando, ahora sobre la cola del garrotero.
- El cierre del día incorpora costo y estado del garrotero.
- Configuración: `config/upgrades.json` (`serviceBusser`).
- Exact dispatcher role test + `node --check` PASS antes de deploy.

## P0.18 — Guidance + capacity expansion

- Added an auto-opening first-play `CÓMO JUGAR` panel; opening it pauses the simulation so reading instructions never costs customers.
- Persistent `? CÓMO JUGAR` button lets the player reopen guidance during the restaurant turn.
- Guide explains seating, priority override, worker inspection and progression interactions.
- Live operation HUD hides variable cost and margin; those remain available at day close.
- Added config-driven `extraTable1` capacity purchase at the floor expansion spot (`MESA +`).
- Fifth table costs $6,500, unlocks after 5 paid bills and increases physical table capacity from 4 to 5.
- Table count HUD now uses `tables.length`; no `/4` hardcode remains in runtime display.
- Extra table is a real table object and enters all existing seating/service/cleaning/close-day flows.
- Buying capacity is investment, not variable expense; extra capacity can also create more kitchen/service load.
- Worker flow diagnosis now reports `TURNO TERMINADO` when service is closed and buffers are empty.

## P0.19 — continuidad entre jornadas

- Día deja de estar hardcodeado: `currentDay` avanza 18 → 19 → 20…
- CIERRE registra historial de atendidos/perdidos, caja y cuello dominante del turno.
- El cierre compara la jornada actual contra la anterior.
- `PREPARAR DÍA N+1` reinicia sólo el turno; conserva caja, riesgo, equipo y mesas compradas.
- Desbloqueos usan `careerBills` acumulado, no cuentas del turno actual.
- Personal por turno: si el garrotero sigue contratado, el siguiente turno vuelve a cargar su costo; si no hay caja, no se renueva.
- Antes de abrir aparece un brief con ayer, capacidad actual y una meta de pérdidas.
- La simulación queda pausada durante preparación y arranca sólo con `ABRIR DÍA N`.
- Personal recupera parcialmente energía/estrés durante la noche; no se resetea como si nada hubiera ocurrido.
- La presión del día se integra durante el servicio para identificar el cuello dominante, no se infiere del estado vacío de las 22:00.
- Se corrigió el `id` duplicado del cierre que hacía que clicks dentro de la tarjeta pudieran ocultarla por bubbling.
- Debug: `__rpmxDebug.career()` expone día, cuentas acumuladas, historial y presión integrada.

## P0.20 — Operación rápida con restaurante real

- La entrada del juego ahora separa `OPERACIÓN RÁPIDA` y `MI RESTAURANTE` sin duplicar el motor de simulación.
- Primer escenario real: `La Casa de Yum Kaax` (`listing_id=36`) desde el contrato API de staging.
- `tools/sync-quick-scenarios.mjs` obtiene listing + menú desde `/api/v1/establishments/{slug}` y genera `config/quick-scenarios.json` como snapshot estático; no expone credenciales ni requiere runtime Node.
- `config/quick-scenario-overrides.json` mantiene sólo parámetros de simulación y preguntas curadas; los datos factuales del restaurante/menú llegan del API.
- Snapshot actual: 12 productos activos con nombres, precios, imágenes y descripciones disponibles.
- El modo rápido presta terminal, charola y garrotero durante ese turno; no los convierte en propiedad de Carrera.
- Las comandas del turno se construyen únicamente con productos/precios del menú conectado y la venta resultante usa esos precios.
- Costos variables, demanda, tiempos, personal y layout siguen marcados como simulación y no se atribuyen al restaurante real.
- Cada tercera comanda puede lanzar una pregunta de aprendizaje basada en descripciones reales del menú; el juego pausa mientras se responde.
- El cierre rápido muestra resultado operativo del turno, cuello dominante y score de preguntas de menú; no cobra renta/costos fijos de Carrera.
- `MI RESTAURANTE` preserva P0.19 como rama de carrera provisional; el inicio canónico desde cero, giros, trámites y obligaciones periódicas queda como siguiente capa.
- Debug: `__rpmxDebug.mode()` y `__rpmxDebug.quick()` exponen escenario, órdenes y progreso de aprendizaje para QA.

## P0.21 — ritmo de servicio continuo

- Operación rápida deja de interrumpir el turno con quizzes; el aprendizaje del menú vuelve al flujo físico.
- Las comandas del menú conectado ya no abren un panel automáticamente: aparecen como etiquetas contextuales sobre la mesa y el detalle se consulta tocando la mesa.
- Se añade `RITMO DE SERVICIO`, visible sólo en Operación rápida.
- El ritmo sube por resultados operativos: sentar a tiempo, servir platos frescos, cobrar con fluidez y liberar mesas cuando hay demanda.
- Una prioridad manual no da puntos al hacer clic; sólo da un pequeño bonus si esa tarea realmente se resuelve dentro de la ventana de prioridad, evitando click-spam.
- Perder un cliente reduce el ritmo y la inactividad sostenida lo hace decaer.
- Al llenar la barra se almacena un único `BONO DE PROPINA`; la próxima mesa `FELIZ` duplica su propina y consume el bono.
- El cobro que termina de llenar la barra no usa su propio bono: queda preparado para la siguiente mesa feliz.
- Propina bonus sigue fuera de caja/P&L del restaurante y funciona como recompensa de ejecución del turno.
- El cierre rápido muestra bonos cargados y propina extra generada por ritmo.
- Al cierre rápido se oculta el HUD narrativo izquierdo y el hint de navegación, evitando duplicidad con la tarjeta de resultado.
- Parámetros de ritmo viven en `config/quick-scenario-overrides.json` y se sincronizan a `quick-scenarios.json`; no están dispersos en el motor.
- `__rpmxDebug.quick()` expone valor de ritmo, bonus listo, bonos cargados, propina bonus y último evento.


### P0.22 — responsive hardening
- Added viewport classes for narrow portrait, portrait, tablet, short landscape and desktop camera framing.
- Restaurant FOV/radius now reframe on orientation/layout class changes; wheel zoom uses profile-specific bounds.
- Added two-pointer pinch zoom while preserving one-finger drag and tap interactions.
- Hardened safe-area handling for top/bottom/side notches and coarse-pointer touch targets.
- Mobile HUD now reduces to the operating essentials; rhythm occupies a separate non-overlapping band.
- Added dedicated <=420px and <=360px behavior, tablet 761–1024px behavior, and short-landscape <=560px-height behavior.
- Panels and mode chooser use dynamic viewport height with scroll containment rather than overflowing the screen.
- Static viewport matrix checked at 320x568, 360x800, 390x844, 430x932, 844x390, 768x1024, 1024x768, 1366x768, 1920x1080 and 2560x1440.
- Headless host has no system browser, so this checkpoint validates responsive rules/interactions statically but does not claim pixel-level visual QA.

## P0.23 — Operational Pressure Language — 2026-09-08
- Product outcome: the room communicates operational risk through the scene while service quality remains an internal derived signal.
- Removed the visible RITMO HUD and all event-based rhythm rewards/bonus state.
- Added `config/experience-policy.json` as data authority for internal service momentum, table urgency thresholds and the modest tip influence.
- `serviceMomentum` is continuously derived from flow pressure, active guest satisfaction, and worker energy/stress/morale/emotion; it does not control worker speed.
- Table urgency is continuously derived from state age, guest satisfaction and blocked turnover pressure.
- Table halo language: low risk hidden; medium yellow; high orange; critical red/pulsing. Free-table selection remains green.
- Tip feedback remains only `+$N PROPINA`; no internal momentum terminology is exposed to the player.
- Quick scenario no longer contains the obsolete `simulation.rhythm` block.
- Source preflight: JS syntax, JSON parse, static contract and derived-signal tests PASS.
- Derived-signal fixture: healthy momentum 0.889 vs strained 0.226; fresh-ready urgency 0.322 vs late-ready 0.857; blocked dirty table 0.724 vs unblocked 0.464.
- Public deploy: `/`, app.js, styles.css, experience-policy.json, quick-scenarios.json all HTTP 200.
- Source/docroot/public SHA equality PASS for app.js, styles.css, index.html and experience-policy.json.
- Apache syntax PASS; main site remained HTTP 200 before and after.
- Browser visual QA remains external/manual because headless Chromium dependencies are unavailable on the server.
- Checkpoint backup: `backups/20260908-064806-p023-operational-pressure-language`.

## P0.23.1 — Game result hierarchy (2026-09-08)
- Evidence: real iPhone screenshot showed the operating HUD overlapping the end-of-turn card.
- Quick close now enters a dedicated `quick-result` UI state.
- Operating HUD, help and task HUD are removed from the result state; restaurant identity + MODOS remain.
- Result hero now exposes served, lost, simulated sales and tips.
- Quick result compacts the three-person team into one row where width permits and removes duplicate tip block.
- Diagnostic copy uses `Principal presión` and reports waiter end energy without claiming causality.
- Primary CTA is `REINTENTAR`; secondary CTA is `VOLVER A MODOS`.
- Retry resets the same quick scenario in-place without reloading or reopening the guide.
- Responsive close layout gets a dedicated safe-area-aware mobile composition.
- No new gameplay mechanic or economy rule added.
- Automated browser visual QA remains unavailable on server; final visual confirmation requires real-device/browser evidence.

## P0.24 — second RPM restaurant without menu

Checkpoint: `backups/20260908-183428-p024-second-rpm-no-menu`

- Added La Petita en la Playita from RPM staging as second Quick Operation scenario.
- RPM identity/category/geo/media are preserved as source data.
- `/menu` 404 (`xukulen_not_connected`) is now a supported state, not a sync failure.
- Scenario capabilities distinguish connected menu vs listing-only playability.
- Listing-only restaurants use configured generic simulated tickets; they do not invent restaurant products or prices.
- Yum Kaax remains connected-menu snapshot with 12 real products.
- Quick selector now supports multiple restaurant scenarios.
- La Petita cover is snapshotted locally from its RPM listing media.
- Public source/docroot/SHA checks passed; main site stayed HTTP 200.
- Apache syntax: PASS.
- Visual browser QA remains external/device-based; no headless browser claim.

## P0.24.1 — scalable restaurant selector (2026-09-08)

Checkpoint: `backups/20260908-192310-p0241-scalable-selector`

- Quick Operation cards are now rendered from `config/quick-scenarios.json`; the chooser no longer hardcodes restaurant IDs or card markup.
- The restaurant list has its own bounded vertical scroll, so adding scenarios does not push `MI RESTAURANTE` off the desktop layout.
- `MI RESTAURANTE` remains a separate fixed/sticky mode card rather than becoming another restaurant in the catalog.
- Added name/category search and live result count for a growing RPM inventory.
- Menu-connected vs listing-only capability is derived per scenario and keeps the existing factual/simulation disclaimer distinction.
- Mobile keeps a bounded restaurant list inside the safe-area-aware mode chooser.

## P0.24.2 — restaurant identity in the diorama (2026-09-08)

Checkpoint: `backups/20260908-192732-p0242-restaurant-identity`

- RPM logo media is snapshotted locally for the two current Quick Operation scenarios.
- `quick-scenario-overrides.json` now carries local logo assets and the sync tool preserves them in generated scenarios.
- The restaurant diorama has one restrained wall identity panel; Quick Operation loads the selected restaurant logo into that panel.
- Career mode falls back to a neutral `TU RESTAURANTE` sign and does not inherit a Quick Operation brand.
- Logo textures are disposed/replaced when scenario identity changes to avoid accumulating GPU resources across mode changes.

## P0.24.3 — room scale + camera range (2026-09-08)

- The restaurant floor/cutaway is wider and extends farther toward the entrance, creating more circulation margin without changing the core service stations.
- The four starting tables are spaced slightly farther apart while preserving the existing state machine and table count.
- Restaurant camera defaults pull back slightly to frame the larger room.
- Pinch/wheel zoom bounds are materially wider on desktop, tablet, landscape and portrait: closer inspection is allowed and tactical zoom-out reaches the full room with more margin.
- World camera behavior and simulation timing remain unchanged.


## P0.24.4 — screenshot-led composition tuning (2026-09-08)
- Real desktop screenshots showed the selector obscuring too much of the world, the default restaurant camera sitting farther out than necessary, and the quick-play guide competing with the room.
- Desktop chooser is narrower and more compact; restaurant list remains independently scrollable and Carrera remains separate/sticky.
- Restaurant zoom range is preserved, but the default framing moves closer so the expanded room fills the viewport instead of reading as excess empty floor.
- Quick Operation no longer auto-opens the full guide on entry; the persistent `? CÓMO JUGAR` control remains available. Career retains first-play guide behavior.
- Restaurant wall branding is reduced and lifted so it reads as signage rather than the dominant object on the back wall.
- No service state machine, economy, scenario facts, menu data or task priorities changed.


## P0.26 — geografía → contexto local → diorama (2026-09-08)
- La lat/lng RPM deja de ser sólo un pin: ahora deriva un `localContext` explícito antes de entrar al restaurante.
- El modelo local usa plano tangente: X=este/oeste, Z=norte/sur, distancia Haversine entre restaurantes y distancia aproximada a una referencia costera configurable.
- `config/geo-context.json` separa umbrales y escala del motor; el código conserva fallback seguro.
- El diorama añade una franja exterior derivada de la zona: costa muestra arena/agua/palmeras; pueblo muestra calle y volúmenes vecinos; interior usa vegetación.
- La orientación del inmueble sigue marcada como contextual, no levantamiento catastral: las coordenadas anclan el entorno, no pretenden reconstruir el footprint real.
- `window.__rpmxDebug.localGeo()` expone geo, zona, distancia a costa, ejes locales y vecinos con offsets métricos para QA.
- P0.26 mantiene la operación interior y su state machine sin cambios.

## P0.27 — Puerto Morelos urbano con proyección métrica (2026-09-08)
- El planeta jugable deja de comprimir todo el municipio dentro del mismo parche visual.
- Operación rápida usa un submundo urbano/costero centrado en Puerto Morelos; Leona Vicario y Ruta de los Cenotes salen de esta escala de selección.
- Los restaurantes se proyectan desde lat/lng mediante offsets locales Este/Norte en km con una sola escala visual uniforme (6° visuales por km).
- La Casa de Yum Kaax y La Petita conservan ~3.05 km de separación y ahora quedan separados ~18.3° sobre la superficie visual, en lugar de ~4.6° del mapeo rectangular anterior.
- La costa, Federal 307, colonias, centro/playa y zona hotelera pasan a un decorado urbano específico. Costa/carretera siguen siendo aproximaciones P0 y no levantamiento topográfico.
- El marcador activo reduce su sobredimensionamiento para no sugerir que un restaurante ocupa cientos de metros.
- `__rpmxDebug.geo()` expone centro local, escala y posiciones proyectadas.

## P0.28 — catálogo RPM dinámico + 100 fichas georreferenciadas (2026-09-08)
- `OPERACIÓN RÁPIDA` deja de usar dos restaurantes como roster hardcodeado: el inventario se obtiene desde el contrato público RPMX de fichas publicadas.
- Nuevo `GET /api/v1/establishments` en staging devuelve el catálogo publicado con identidad, categorías, media, rating y `geo` de cada ficha; OpenAPI se actualiza.
- El subdominio del juego consume ese contrato mediante un bridge same-origin de sólo lectura (`api/establishments.php`), sin exponer credenciales ni acceder directamente a la BD.
- Estado actual del catálogo: 108 fichas publicadas; 100 tienen lat/lng válidas y entran automáticamente al mapa/juego. Las 8 sin geo no se inventan ni se colocan arbitrariamente.
- `quick-scenarios.json` deja de decidir qué restaurantes existen: sólo conserva escenarios curados/menús especiales como enriquecimiento opcional para slugs coincidentes. El roster proviene del API.
- Toda ficha georreferenciada sin override recibe un escenario genérico seguro; nombre, descripción, categorías, rating y posición vienen de la ficha actual.
- Los marcadores no activos se reducen para soportar ~100 puntos; la paginación visual limita los dots del carrusel a una ventana de 9 mientras búsqueda y flechas recorren todo el catálogo.
- `window.__rpmxCatalogStats` expone `source`, `total`, `withGeo` y `playable` para QA.
- El catálogo público se mantiene liviano (~92 KB para 108 fichas): el endpoint lista sólo cover/logo, no galerías ni metadata pesada, y resuelve taxonomías/media en consultas bulk.
- Para fichas sin override local, la tarjeta usa cover/logo actual de la ficha cuando proviene del host público canónico; el CSP sólo habilita ese host de imágenes, no `https:` genérico.

## P0.29 — densidad geográfica + media canónica en diorama (2026-09-08)
- El roster valida lat/lng sin coercionar `null` a `0`: el selector muestra 100 fichas realmente georreferenciadas, no 108.
- El mundo conserva todos los restaurantes como puntos geográficos discretos, pero sólo el activo usa edificio/pin/label completo; hasta 10 vecinos cercanos ganan énfasis. Esto evita la nube de ~100 iconos superpuestos sin perder densidad territorial.
- Labels territoriales cercanos al restaurante activo se ocultan temporalmente para evitar colisión visual con su nombre.
- Se separan explícitamente `cover` y `logo`: la tarjeta usa cover y cae a logo; la pared del diorama usa logo y cae a cover.
- Las imágenes del diorama pasan por `api/media.php`, un proxy same-origin restringido al host canónico y `/wp-content/uploads/`, porque `<img>` puede mostrar recursos cross-origin pero `THREE.TextureLoader` necesita una textura CORS-compatible para WebGL.
- El proxy no es abierto: recibe slug/kind, resuelve la ficha RPM y limita tipo/tamaño de imagen.


## P0.29.1 — runtime recovery + closer world camera (2026-09-08)
- Fixed a strict-mode ReferenceError in `setActiveScenarioWorldEntity`: `activeEntity` and `origin` are now explicitly scoped instead of assigned as undeclared globals.
- The failure happened after the 100 map entities were created, which explains the observed state: clustered labels remained visible while the selector fell into `Fichas no disponibles`.
- Initial desktop world radius reduced from 7.3 to 5.35; selected-place focus reduced from 5.25 to 4.45 so the Puerto Morelos patch uses materially more of the viewport.
- Mobile radius is also closer but retains more margin for the chooser overlay.
- App cache-bust advanced to `app.js?v=43`.


## P0.30 — mundo urbano proporcional derivado de densidad (2026-09-08)
- El decorado urbano deja de usar una retícula uniforme de bloques inventados.
- Las 100 fichas georreferenciadas actuales se proyectan al mismo plano tangente métrico Este/Norte usado por los marcadores.
- La mayor discontinuidad Este/Oeste del inventario separa dinámicamente los dos tejidos actuales: 54 fichas tierra adentro y 46 en la franja costera; el hueco medido actual es ~1.64 km.
- Las masas construidas se generan por celdas de densidad de 0.34 km; más restaurantes producen más señal urbana, sin fingir footprints catastrales.
- El espacio entre ambos tejidos ya no se rellena con bloques: se representa como corredor verde/manglar simplificado.
- Federal 307 y la referencia costera conservan ejes longitudinales simplificados; faro/muelle usa un ancla geográfica local conocida.
- `urbanBaseRoot` separa el decorado reconstruible de los marcadores activos, evitando borrar la entidad jugable al refrescar el catálogo.
- `window.__rpmxUrbanWorldStats` y `__rpmxDebug.geo().urbanWorld` exponen base, puntos, celdas, gap, split, ejes, bounds y centroides para QA.
- La geometría de edificios sigue siendo una abstracción de gameplay; no se presenta como levantamiento urbano real.
- App cache-bust: `app.js?v=44`; UI/runtime: P0.30.


## P0.30.1 — acknowledgement de órdenes + lectura visual (2026-09-08)
- Tocar una mesa con tarea accionable ahora confirma explícitamente la orden: rol responsable, mesa, posición en cola y duración del boost manual.
- El objetivo recibe halo cian temporal, etiqueta 3D `PRIORIDAD · M#` y una línea breve trabajador→mesa; el trabajador emite un micro-highlight.
- Cuando una prioridad manual entra realmente en ejecución aparece `MESERO/GARROTERO: VA A M#`; acciones no disponibles responden con rechazo explícito en lugar de silencio.
- Se añade un earcon WebAudio muy corto para aceptar / ejecutar / rechazar, sin audio externo ni autoplay.
- `window.__rpmxDebug.command()` expone el último acknowledgement para QA.
- Legibilidad del mundo: costa gana banda de agua somera junto a arena, Federal 307 pierde peso visual, labels contextuales se reducen y el restaurante activo aumenta foco mientras vecinos se atenúan.
- UI/runtime: P0.30.1; cache-bust `app.js?v=45`, `styles.css?v=40`.

## P0.30.2 — declutter operativo + continuidad territorial (2026-09-08)
- Screenshot QA mostró que el acknowledgement ya comunica la orden, pero los chips `FELIZ · 3/3` de todos los comensales competían con mesas, personal y halos.
- Los comensales felices sentados dejan de mostrar un panel flotante permanente. El chip reaparece cuando están esperando, seleccionados, abandonando o bajan a estado neutral/molesto.
- El personal conserva estado persistente, pero el encabezado identifica el rol (`MESERO`, `COCINERO`, `GARROTERO`) y mantiene las tres barras + energía; los chips son ~11% más pequeños.
- El acknowledgement superior baja debajo de la fila de KPIs y se compacta para no fundirse visualmente con el HUD.
- Mundo: la costa usa bandas más solapadas/continuas y Federal 307 + conector pierden grosor, manteniendo ambos como ejes de orientación sin que parezcan objetos dominantes.
- No cambian colas, tiempos, economía, prioridad manual ni datos RPM.
- UI/runtime: P0.30.2; cache-bust `app.js?v=46`, `styles.css?v=41`.


## P0.30.3 — semántica espacial de tareas (2026-09-08)
- Las mesas muestran chips 3D sólo cuando existe una tarea operacional: PEDIDO, SERVIR, CUENTA, COBRAR o LIMPIAR.
- La prioridad manual se expresa sobre la mesa con `★`; una tarea que ya está siendo ejecutada añade intención visual.
- Los toques no accionables reciben semántica temporal contextual (`EN COCINA`, `COMIENDO`, `ESPERA PAGO`, etc.) además del acknowledgement superior.
- El estado persistente del personal pasa a comunicar rol + intención (`MESERO → M#`, `MESERO → CAJA`, `COCINERO · PREPARANDO`) y conserva energía/emoción como señal secundaria.
- Las comandas de producto se elevan visualmente para no colisionar con el chip operacional de mesa.

## P0.31 — mapa operativo métrico 2.5D (2026-09-08)
- El selector deja de usar la esfera como sistema espacial principal: el mundo RPM se proyecta a un tablero 2.5D local con X=Este y Z=Norte/Sur.
- Cada ancla de restaurante conserva su offset métrico derivado de lat/lng; `WORLD_UNITS_PER_KM=.82` aplica una única escala uniforme a todo el territorio.
- Costa, agua somera, mar, Federal 307, corredor verde, tejido por densidad y restaurantes comparten ahora el mismo sistema métrico.
- Se añade una retícula sutil de 1 km, barra explícita `1 KM` y referencia norte para hacer legible la escala.
- Federal 307 pasa de tubo/varilla a cinta vial plana; la costa pasa a bandas territoriales continuas.
- El tejido urbano conserva densidad derivada de las fichas RPM, con menos volúmenes individuales y manchas de base más legibles.
- El foco de cámara ahora panea sobre coordenadas reales del restaurante seleccionado en vez de rotar una esfera hasta el punto. Zoom sólo cambia nivel de detalle, nunca las posiciones.
- LOD adapta énfasis de vecinos según zoom; el activo conserva label completo y los demás permanecen como puntos anclados.
- `__rpmxGeoProjection` / `__rpmxDebug.geo()` exponen `model=metric-board-v1`, `unitsPerKm`, offsets Este/Norte y distancia al activo para QA.
- La esfera oceánica y nubes legacy quedan ocultas en el selector métrico; se conserva el fondo ambiental.
- UI/runtime: P0.31; cache-bust `app.js?v=47`.


## P0.31.1 — orientación cartográfica + continuidad visual (2026-09-09)
- Screenshot QA de P0.31 mostró que la escala métrica era correcta pero el tablero seguía leyendo como maqueta flotante diagonal.
- El mundo queda con orientación norte-arriba estable: el drag en mapa ahora desplaza/panea; ya no orbita ni rota la geografía.
- Cámara más cenital y framing más cercano; el foco del restaurante usa un bias de composición sin mover su anchor geográfico.
- Se eliminan estrellas del modo métrico y se reduce el grosor del sustrato para abandonar la lectura de objeto flotante.
- Las celdas de densidad pasan de discos aislados a manchas rectangulares contiguas; extrusión de edificios reducida.
- Costa y vialidades se afinan; labels del selector y leyenda describen el mapa operativo en vez del antiguo tiny planet.
- Ninguna posición de restaurante cambia: lat/lng → eastKm/northKm → scene units sigue siendo lineal a 0.82 unidades/km.
- UI/runtime: P0.31.1; cache-bust app.js?v=48, styles.css?v=42.


## P0.31.2 — continuidad territorial + LOD espacial (2026-09-09)
- El mapa conserva el mismo plano métrico y las anclas lat/lng; no se desplaza ningún restaurante.
- Las celdas de densidad ahora alimentan una envolvente urbana continua en vez de islas rectangulares independientes.
- Los volúmenes 3D de tejido urbano son LOD: desaparecen en vista general y aparecen al acercarse.
- El corredor central se refuerza como manglar/corredor con canales sutiles y label territorial legible.
- La banda de mar se compacta para reducir superficie visual sin información.
- Restaurantes a menos de 45 m se agrupan visualmente con badge `N AQUÍ`; al tocar el badge se recorren los escenarios sin falsear coordenadas.
- Cámara desktop ligeramente más cercana y foco seleccionado más útil detrás del selector.
- UI/runtime P0.31.2; cache-bust `app.js?v=49`.

## P0.32 — sustrato geográfico OSM local (2026-09-09)
- Reemplaza el checkerboard derivado de densidad de restaurantes por un snapshot estático de OpenStreetMap proyectado al mismo plano local métrico del catálogo RPM.
- Snapshot local: `data/puerto-morelos-spatial.json` (`osm-local-metric-v1`), sin dependencia runtime de Overpass/API OSM.
- Capas: 744 vías, 349 huellas de edificios, 89 polígonos de landuse, 1 wetland, 12 water y 1 coastline; geometrías proyectadas a eastKm/northKm.
- La costa usa la línea OSM real cuando está disponible; las bandas de playa/agua se derivan de esa línea. Federal 307 y calles provienen de `highway=*` real.
- Los restaurantes conservan sus anclas lat/lng exactas y `WORLD_UNITS_PER_KM=.82`; clustering/LOD no modifica coordenadas.
- LOD: edificios y calles locales desaparecen progresivamente al alejarse; badges de cluster se limitan por proximidad/tamaño para reducir ruido.
- Atribución visible `© OpenStreetMap contributors` y fallback al renderer de densidad si el snapshot local no carga.
- UI/runtime P0.32; cache-bust `app.js?v=50`, `styles.css?v=43`, spatial snapshot `?v=1`.

## P0.32.1 — foco local y lectura 2.5D (2026-09-09)
- El selector enfoca el restaurante activo a escala de barrio (~3.45 de radio de cámara en desktop), conservando pan/zoom hasta el municipio completo.
- Se eliminan etiquetas inferidas por clusters de restaurantes (`COLONIAS`, `CENTRO / PLAYA`, `MANGLAR / CORREDOR`) del renderer OSM: el sustrato espacial manda.
- Huellas OSM pasan a volúmenes 2.5D con altura visual por `building:levels`; calles residenciales se renderizan con ancho físico al acercarse.
- Clusters `N AQUÍ` se reservan para zoom lejano y nunca compiten con el restaurante activo; calles locales y edificios usan LOD.
- Runtime P0.32.1; cache-bust `app.js?v=51`.


## P0.32.2 — cámara local, zoom profundo y giro controlado (2026-09-09)
- Amplía el sustrato visual alrededor de los bounds navegables para que el borde rectangular no aparezca durante el foco local ni al rotar.
- El snapshot OSM se dibuja con margen de contexto adicional; los restaurantes siguen anclados a sus coordenadas métricas y el clamp de navegación no cambia sus posiciones.
- Zoom de mapa: mínimo desktop 1.55 / mobile 2.05, con LOD de marcadores reducido en acercamiento extremo.
- Foco al seleccionar restaurante: radio objetivo 2.95 desktop / 3.75 mobile.
- Restaura giro como cámara controlada: VISTA LIBRE, Shift+arrastrar o botón derecho en desktop; giro de dos dedos durante pinch en touch.
- Botón `N ↑` restablece norte arriba y pitch canónico. Drag normal continúa siendo pan por default.
- Runtime P0.32.2; cache-bust `app.js?v=53`, `styles.css?v=44`.


## P0.32.3 — neighborhood focus / LOD local (2026-09-09)
- El zoom cercano cambia de gramática: la retícula métrica desaparece debajo de radio 3.55 para que el barrio deje de leerse como tablero.
- Edificios OSM y calles locales se recortan por distancia al restaurante activo en zoom local/profundo; las vías estructurales permanecen como referencia.
- Los restaurantes vecinos reducen radio de relevancia y tamaño conforme aumenta el zoom; el activo conserva su ancla exacta.
- Añade escala contextual de pantalla (100 m / 250 m / 500 m / 1 km / 2 km / 5 km según cámara), sin alterar la escala métrica del mundo.
- Runtime P0.32.3; cache-bust `app.js?v=54`, `styles.css?v=45`.


## P0.32.4 — deep neighborhood zoom (2026-09-09)
- Zoom local ampliado: radio mínimo desktop 0.72 y mobile 1.05; near plane 0.025.
- Nuevo LOD ultra-local por debajo de 1.25: edificios ~420 m, calles ~580 m y vecinos ~300 m alrededor del restaurante activo.
- Marcador activo y vecinos reducen escala en ultra-zoom; el pin vertical se oculta para no dominar la manzana.
- Escala contextual incorpora 25 m y 50 m.
- Runtime P0.32.4; cache-bust `app.js?v=55`.

## P0.32.5 — drive prototype sobre grafo OSM (2026-09-09)
- Spike reversible: botón `CONDUCIR` en Operación Rápida. No altera coordenadas, catálogo, economía ni simulación del restaurante.
- Construye un grafo vial local en runtime a partir del snapshot OSM y sólo usa vías motorizables (`trunk`/`primary`/`secondary`/`tertiary`/`residential`/`unclassified`/`service` y links).
- Vehículo low-poly con cámara aérea north-up: `W` acelera, `S` frena, `A/D` dejan elegido el siguiente giro en una intersección, rueda ajusta altura y `ESC` vuelve al mapa.
- `E` abre/selecciona la ficha del restaurante más cercano únicamente dentro de 120 m; el HUD muestra velocidad, giro pendiente y distancia real al establecimiento más próximo.
- El coche aparece proyectado al segmento vial más cercano al restaurante seleccionado y continúa sobre el grafo; no existe conducción libre fuera de calles en este spike.
- LOD local pasa a centrarse en la posición del vehículo mientras se conduce, para que edificios/calles/restaurantes acompañen el recorrido en vez de quedarse alrededor del escenario seleccionado.
- Validación del snapshot actual: 2,624 nodos, ~3,011 segmentos antes de dedupe de análisis; 12 componentes, componente mayor ~62% de nodos. Para las 100 fichas geolocalizadas, distancia mediana a una vía conducible ~9 m y máximo observado ~76 m.
- Desktop-first; control de conducción oculto en mobile hasta definir joystick/gestos.
- Runtime P0.32.5; cache-bust `app.js?v=56`, `styles.css?v=46`.

## P0.33 — diorama navegable sobre el mundo métrico (2026-09-09)
- El experimento P0.32.5 de conducción queda archivado y sin superficie pública; el road-graph ya no se construye en runtime.
- Nuevo control `DIORAMA` en el selector de restaurantes: baja la cámara a una vista 3/4 alrededor de la ficha activa sin modificar sus coordenadas.
- Diorama conserva el mismo `eastKm/northKm` y LOD OSM: arrastrar orbita, Shift+arrastrar desplaza, rueda/pinch controla zoom y `↺` recupera la orientación canónica.
- La presentación usa FOV más estrecho, fog local y vignette suave para sensación de maqueta sin deformar la métrica real.
- El selector se compacta automáticamente en diorama para dejar más territorio visible y navegar entre fichas sin salir del modo.
- `MAPA` vuelve a la lectura cartográfica normal; entrar a operación limpia por completo el estado visual del diorama.
- Runtime P0.33; cache-bust `app.js?v=57`, `styles.css?v=47`.

## P0.33.1 — diorama geometry pass (2026-09-09)
- Curvatura visual local reversible: hasta ~280 m el entorno permanece prácticamente plano; después calles, costa y edificios descienden progresivamente respecto al restaurante activo. Las coordenadas eastKm/northKm y lat/lng no cambian.
- Edificios OSM permanecen verticales y sólo ajustan su elevación visual; alturas por defecto se reducen a una escala 2.5D más moderada (`.005 + levels*.0045`).
- Calles pasan de vigas gruesas a cintas mucho más finas; `service`/paths estrechos se dibujan como líneas y la geometría vial usa ~0.0026 de espesor visual.
- Costa/plataforma litoral reduce ancho en modo diorama y se curva por segmentos, evitando el aspecto de placas sobredimensionadas.
- Marcador activo en diorama baja a ~22% de la escala anterior y oculta el poste vertical; vecinos se minimizan todavía más.
- Selector de restaurante se compacta a ~340 px en desktop para liberar territorio durante la inspección del diorama.
- Runtime P0.33.1; cache-bust `app.js?v=58`, `styles.css?v=48`.

## P0.33.2 — diorama continuity / cleanup (2026-09-09)
- Se elimina la curvatura física por objeto introducida en P0.33.1 porque podía desacoplar edificios y segmentos viales del suelo.
- El diorama vuelve a una superficie métrica continua: ninguna coordenada ni elevación base cambia al entrar/salir del modo.
- Se conserva la presentación que sí aportó valor: cámara 3/4, FOV/fog local, marcador compacto, edificios más bajos y vías/costa visualmente más finas.
- `applyDioramaPresentation()` sólo interpola escalas visuales de ancho; no modifica posiciones Y. Una futura curvatura deberá implementarse como transformación compartida de superficie/shader, nunca por objeto.
- Se elimina del runtime el prototipo de conducción archivado: road graph, vehículo, estados, listeners, HUD y CSS asociado. No quedan feature flags ni ramas muertas de drive en `app.js`.
- Runtime P0.33.2; cache-bust `app.js?v=59`, `styles.css?v=49`.


## P0.33.2.1 — syntax hotfix / cleanup guard (2026-09-09)
- Corrige residuo sintáctico de la eliminación del prototipo Drive que bloqueaba el módulo ES en navegador (`Unexpected token '}'`).
- El runtime permanece sin Drive y sin curvatura física por objeto.
- Añade guard de release contra símbolos muertos de Drive/curvatura y valida también el JS servido públicamente.
- Runtime P0.33.2.1; cache-bust `app.js?v=60`.

## P0.33.3 — unified grounding contract (2026-09-09)
- Introduce una única superficie autoritativa `worldSurfaceY()` para el mundo OSM; terreno, landuse, costa, vías, edificios y marcadores comparten la misma referencia vertical.
- El sustrato termina exactamente en `WORLD_GROUND_Y`; las capas sólo usan offsets submilimétricos de render para evitar z-fighting, no alturas de composición.
- Las vías dejan los antiguos Y absolutos `.038/.050`: su base queda en la superficie y su espesor visual es 0.0012.
- Los edificios extruyen desde la misma base que las vías; el marcador de restaurante se ancla a `WORLD_LAYER_Y.marker` en vez de flotar a Y=.065.
- Agua, playa, wetland y landuse quedan pegados al mismo sustrato. No se introduce curvatura física.
- `window.__rpmxGroundingDebug()` expone errores de base para QA. En DIORAMA se oculta el control redundante `ÓRBITA ACTIVA`.
- Runtime P0.33.3; cache-bust `app.js?v=61`, `styles.css?v=50`.

## P0.33.4 — Contact Rings / Selection Semantics
- Selection halos are now real ground-bound Three.js contact rings, not depth-disabled overlays.
- Active restaurant ring encloses the proxy footprint instead of intersecting the cube.
- Table rings enclose table + chairs; person rings remain foot-contact selectors.
- All contact-ring materials use depthTest=true and depthWrite=false so selected objects occlude the ring naturally.
- `window.__rpmxSelectionDebug()` reports ring semantics, depth contract, and footprint clearances.

## P0.33.5 — Entry / Identity Cleanup (2026-09-09)
- `MI RESTAURANTE` is the deterministic default chooser pane on every fresh load; Operación Rápida loads in the background without stealing camera focus or hiding the story restaurant.
- Catalog synchronization is data-only in both Three.js and Cesium. Active mode owns visibility, removing the previous coupling where loading real listings could hide the story placeholder.
- Playable identity contract added: `real_listing` vs no listing, and scenario kinds `real_reference`, `community`, `fictional`, `story`. Ownership/verification state is separate; `official` is only accepted when ownership and verification are both verified.
- Real RPM listings render as `FICHA RPM · ESCENARIO SIMULADO` with an explicit non-endorsement note. Community/fictitious/story labels are reserved by the same contract.
- Story entry now explains the boundaries between real listings, community/fictitious scenarios and the private Story restaurant. The existing career runtime is explicitly labeled as a demo until Story Core persistence/economy lands.
- Debug contracts: `window.__rpmxIdentityContract`, `window.__rpmxStoryIdentity`, `window.__rpmxEntryDebug()`.

## P0.35.37 — Action-First Signal System v1 (2026-09-13)
- `Operational Task Engine` remains the task authority; presentation is derived through the additive `action-signal-engine.js` layer.
- Executable owner actions use RPM coral `#e74745`; accepted/in-progress intent remains mint; covered/blocked work is neutral and does not pulse.
- Repeating attention animations are removed from owner actions. Only the current primary newly-available action gets a short transition burst.
- Concrete labels are derived from real candidates (`TOMAR PEDIDO M#`, `SERVIR N · M#`, `LLEVAR CUENTA M#`, `COBRAR M#`, `LIMPIAR M#`, `LAVAR N`); aggregation appears only when multiple executable candidates exist.
- Party seating is surfaced through the action-first task HUD as `SENTAR PARTY ×N` when a fitting table is actually available.
- Accepting an owner task switches the signal to `EN CAMINO / EN CURSO` in the same interaction frame and reuses the existing mint actor halo, target ring, arrow and dashed route.
- Criticality remains secondary metadata/static emphasis; it does not replace the action color or create a separate permanent alarm state.
- Discriminating five-pressure fixture and all existing Node smoke suites PASS. Server has no headless browser, so pixel-level desktop/mobile visual QA remains external/device-based.

## P0.35.37.1 — Guest Exit Intervention v1 (2026-09-13)

- Adds deterministic per-guest service walkout intent only while a seated table is still waiting for its order to be taken.
- Uses a pure `guest-exit-intervention-engine.js` policy layer; no `Math.random()` runtime decisions.
- A recoverable walkout is coral `#e74745` and pulses only while `REGRESAR A M#` is actionable.
- Selection remains mint; selecting the guest exposes `REGRESAR A M# · TOCA M#`.
- The guest walks toward the exit and hesitates at the exit approach until the recoverable window closes.
- Clicking the original table changes the guest to `returning`; the existing navigation system physically returns them to the reserved seat.
- Once committed, the pulse stops and the guest can no longer be recalled.
- Paid departures remain non-actionable and show `✓ PAGÓ · SE RETIRA` without a warning halo.
- V1 deliberately limits walkouts to pre-order service pressure. Cooking, eating, billing and payment are unchanged.
- If a walkout completes, only the departing cover is lost; remaining table members continue service and future workload derives from active members.
- `guest-exit-intervention-smoke.mjs` protects deterministic profile, pressure trigger, phase scope, recoverable pulse, returning, committed and paid-exit contracts.

## P0.36.8 — Release Authority (2026-09-16)
- `main` is the canonical release authority for RPMX. The legacy production alias `character/galaxy-modular-look-v1-prod` must point to the same commit at release time.
- `tools/release_authority_gate.mjs` fails if `main` and the production alias diverge, either worktree is dirty, or the deployed runtime differs from source.
- The gate compares `app.js`, route dispatch, wall bar, seat facing, service surface, `index.html`, `styles.css`, `.htaccess`, and Story Zero config against the Apache docroot.
- With `RPM_PUBLIC_URL` set, the same gate also verifies HTTP 200 and byte-identical public assets for every web-readable authority file.
- The pre-authority `main` baseline is preserved as tag `release-authority/pre-main-p0368-20260916`.
- This repository currently has no Git remote configured. P0.36.8 intentionally does not invent or infer an upstream; remote authority remains a separate infrastructure task.


## P0.36.10 — Galaxy Robot v1 Field Test (2026-09-16)

- Adds `rpm34` / `galaxy-robot-v1` as a reversible visual provider beside `rpm33`; it does not replace the existing Galaxy avatar.
- Robot v1 reuses the exact RPM v3.3 GLB, skeleton, 32 animation clips, hand rig and prop sockets; only the visible shell/visor/role presentation changes.
- Robot avatars are hairless by contract, use a dark visor with cyan eye expressions, and preserve the same fixed body proportions and four role presets.
- Character Lab exposes `Galaxy Robot v1` and `PROBAR EQUIPO ROBOT`; runtime diagnostics expose `visualVariant=galaxy-robot-v1` and `skeletonPreserved=true`.
- QA: Lab E2E PASS, 180 animation cases PASS, 540 prop cases / 8,640 frames PASS, headwear PASS, four-role restaurant runtime PASS.
- App cache revision advances to `app.js?v=184`.

## P0.36.9 — Staff Assignment Authority v1 (2026-09-16)
- `waiter`, `busser` and `dishwasher` operational jobs now live in one `staffJobs` authority created by `staff-assignment-engine.js`; the three independent runtime singleton variables were removed.
- Existing public/debug keys `waiterJob`, `busserJob` and `dishwasherJob` remain compatibility projections only.
- `staff-roster-engine.js` reports `staff-assignment-runtime` as operational authority when assignment diagnostics are present; the owner/operator remains a separate authority because its job model also covers prep, rest and manual operator actions.
- `window.__rpmxStaffAssignments()` exposes assignment invariants and active role jobs; `window.__rpmxStaffRoster()` is the canonical roster diagnostic alias while `__rpmxStaffRosterShadow` remains compatible.
- Browser release QA verifies waiter cleaning ownership and waiter→busser takeover against the same assignment authority.
- App cache revision advances to `app.js?v=183`; Release Authority Gate now includes `staff-assignment-engine.js` and `staff-roster-engine.js`.

## P0.36.12 — Staff Home Semantics (2026-09-16)
- `home/spawn` is a preferred idle anchor, not a furniture/navigation blocker.
- Furniture may cover a preferred HOME; staff resolve the nearest reachable idle point and relocate out of the footprint during preopen/build.
- Preferred HOME remains persisted, while reload, next-day recovery, hiring, dishwasher completion and navigation recovery use resolved idle semantics.
- Browser release QA covers a table placed directly over the waiter HOME and requires allowed placement, a clear resolved idle point, and staff displacement.
- `staff-home-semantics-smoke.mjs` guards the non-blocking HOME contract and the new QA probe.
- App cache revision advances to `app.js?v=185`.

## P0.36.13 — Bar Seating Semantics (2026-09-16)
- Shared bars use four bilateral seating slots: two front and two back, with visual stool positions separated from occupant targets.
- Bar stools render as a seat top, post and base instead of a single solid cylinder; seated guests use a dedicated elevated occupant offset and return to floor height on departure.
- Bar facing follows the slot side and surface rotation so guests on opposite sides face the counter.
- Bar top depth increases to `0.50` and navigation obstacles use the stool visual positions rather than occupant targets.
- Shared-bar tableware is projected per seat slot: independent plate, cup, food and bill meshes follow each visit's `seatSlots` and service state.
- `service-surface-engine.js` remains the visit/state authority; P0.36.13 adds presentation semantics without changing its persisted contract.
- QA adds bilateral topology, dual-side facing, seat-height and per-slot tableware smokes plus Browser Release Gate assertions for opposite-side dirty settings.
- App cache revision advances to `app.js?v=186`.

## P0.36.14 — Collectible Costumes v1 (2026-09-16)
- Character Lab adds a real collectible costume inventory/gallery for `Galaxy Robot v1`; the avatar DNA, skeleton, animations and role presets remain the same underlying character.
- Adds a generic `CollectibleItem` catalog contract (`costume`, `furniture`, `prop`, `world_item`) so costume inventory can converge with the existing furniture/catalog pattern instead of becoming a separate economy.
- Adds `CostumeDefinition` registry semantics with stable IDs, compatibility, slots and cosmetic-only policy. `costume.jaguar-warrior.v1` is the first renderable costume.
- Jaguar is modular: hood, collar, claws, paw boots, tail and round shield mount on presentation bones without duplicating the base avatar.
- Lab gallery ships six catalog entries and three states (`available`, `locked`, `coming_soon`); only Jaguar is owned/unlocked/renderable in v1.
- Costume inventory separates owned/unlocked/equipped state and persists locally under `rpmx.character.costumeInventory.v1`.
- Headwear editing is disabled while a costume that owns headwear is equipped; unequip restores the underlying modular controls.
- QA: collectible/registry smoke PASS; dedicated browser costume gate PASS for gallery, equip/unequip/reequip and animation persistence; full Galaxy Robot Lab E2E remains PASS for four roles × idle/walk/interact/sit, carry props, cast and game view.
- Character Lab cache advances to `character-lab.js?v=33`, `character-lab.css?v=6`; its shared character pipeline import advances to `character-asset-pipeline.js?v=29`.

## P0.36.15 — Wall Bar Surface Semantics (2026-09-17)
- Wall-attached bars no longer keep stools or guest capacity on the wall side: a four-stool island resolves to two effective open-side seats while attached.
- Assigned stool ownership is preserved separately from effective runtime seats, so detaching the bar restores the original island capacity automatically.
- Wall bars reflow available stools to front/open slots instead of depending on the stored seat-slot IDs; one owned stool yields one open seat, two or more yield at most two wall seats.
- Placement, rotation and saved-layout restoration reconcile surface seat semantics before navigation validation, so hidden wall-side stools are also removed from collision/path obstacles.
- Island bars remain bilateral 2+2 with per-slot tableware from P0.36.13; wall bars retain the same service-surface authority with only effective seat topology changing.
- QA adds `wall-bar-seat-semantics-smoke.mjs` and Browser Release Gate coverage for island → lateral wall → back wall → island capacity restoration.
- `wall-bar-engine.js` cache advances to `v=2`; app cache advances to `app.js?v=187`.

## P0.36.16 — Galaxy Robot Visual Consistency v2 (2026-09-17)
- Galaxy Robot v1 adopts one explicit rounded-toy visual contract shared by Lab and restaurant runtime; DNA, skeleton, animation clips and role semantics are unchanged.
- The black visor is now near-flush with the head shell and sits behind a thin bezel lip instead of projecting like a snout; cyan eyes remain inside the same depth envelope.
- Robot torso, hands, legs and feet are slightly rounder/chunkier so the real 3D avatar reads closer to gallery/card art without changing gameplay proportions.
- Jaguar Warrior moves to visual style v2: shallow upper muzzle, thin face frame, five readable spots, five rounded-leaf feathers, simplified collar and the same modular hood/claws/paws/tail/shield slots.
- Adds `character-visual-style.js` as the visual token authority and exposes robot/costume visual profiles through Character Lab diagnostics.
- QA adds a structural visual-consistency smoke plus a browser gate that verifies near-flush visor geometry, Jaguar style v2, and costume persistence through idle/walk/interact/sit.
- Full Galaxy Robot Lab E2E and four-role restaurant runtime browser tests remain PASS after the visual change.
- Runtime cache advances to `character-runtime.js?v=17`, shared pipeline to `character-asset-pipeline.js?v=30`, Character Lab to `character-lab.js?v=34`, and app cache to `app.js?v=188`.

## P0.36.17 — Jaguar Integrated Face Plate (2026-09-17)
- Galaxy Robot black facial surface is now the robot face itself, not a separate visor accessory: `robot-face-plate` is a curved patch mapped directly onto the head shell.
- The face plate follows the head ellipsoid surface (`curved-shell-patch`) with only a 0.00045 shell offset; the previous separate torus/donut face frame is removed.
- Cyan eyes are projected onto the same curved face surface and remain the only facial features rendered inside the black plate; Galaxy mouth remains disabled.
- Jaguar no longer builds a full cream ring around the robot face. The costume uses only partial cheek framing plus a shallow muzzle above the plate, preserving the robot's own face identity.
- Jaguar v4 keeps six readable hood spots, five rounded feathers, chunkier paw modules and a slightly larger shield without changing CharacterDNA, skeleton, animation clips or gameplay.
- `character-visual-style.js` v4 records `integrated=true`, `role=face`, `eyeContainer=inside-face-plate`, `border=shell-reveal`, and Jaguar `notSeparateFace=true` to prevent semantic regressions.
- QA: visual consistency smoke PASS; dedicated Jaguar face-plate smoke PASS; Browser front/3-4/side gate PASS; Galaxy Robot Lab E2E PASS across four roles × idle/walk/interact/sit; restaurant runtime browser test PASS.
- Cache graph advances to `character-asset-pipeline.js?v=31`, `character-costume-renderer.js?v=3`, `character-lab.js?v=35`, `character-runtime.js?v=18`, and `app.js?v=189`.
## P0.36.15.1 — Wall Bar Visual Seats Hotfix (2026-09-17)
- Wall bars now reproject stool visuals when switching between island and wall modes instead of only toggling slot visibility.
- Wall mode uses an explicit open-side visual layout: two stools are moved farther from the counter and remain visibly separated from the wall/counter silhouette.
- Seat occupant targets follow the wall layout while retaining facing and service-surface semantics; returning to island restores the 2+2 bilateral layout.
- Browser QA reproduces the reported 3/4 assigned-stool case and requires exactly two visible open-side stools in wall mode, then four visible stools in island mode.
- Adds `wall-bar-visual-seats-smoke.mjs`; app cache advances to `app.js?v=190`.
## P0.36.15.2 — Wall Bar Interior-Side Projection (2026-09-17)
- Wall-bar open-side geometry is now derived from the restaurant interior, not from a fixed local `-Z` assumption.
- `resolveWallBarOpenSign()` compares both local sides against the room build bounds and chooses the side with greater interior clearance.
- Stool visuals, occupant targets, per-seat tableware, collision footprint and waiter service point all use the same resolved `openSign`.
- This prevents stools/service targets from appearing beyond the visible room wall when a persisted or rotated wall bar presents the opposite local orientation.
- QA now records world-space stool positions and requires every visible wall-bar stool to remain inside the room bounds; engine smokes cover both `openSign=-1` and `openSign=+1`.
- `wall-bar-engine.js` cache advances to `v=3`; app cache advances to `app.js?v=191`.

## P0.36.15.3 — Four-Seat Wall Bar Capacity (2026-09-17)
- Wall bars can now use all four owned stools on the open side when the wall segment has enough physical length.
- The bar expands with capacity: 1–2 wall seats keep the 1.70 m footprint, 3 seats use 2.05 m, and 4 seats use 2.40 m; island bars remain 1.70 m with bilateral 2+2 seating.
- Four-seat wall layout uses four open-side stool positions at realistic spacing; occupant targets and per-slot plate/cup/food/bill positions follow the expanded layout.
- Collision geometry expands with the rendered bar. Wall attachment now accounts for tangent length, so a long bar cannot extend through the end of a wall or into fixed equipment.
- Adding a third/fourth stool validates the expanded footprint before persistence and rejects the assignment if that wall segment cannot physically support it.
- Builder UI reports owned/active stools and the effective wall-bar length.
- Browser QA covers a valid 4-seat lateral wall bar, a valid 2-seat short back-wall bar, and a rejected 4-seat back-wall configuration where caja/cocina consume the available span.
- `wall-bar-engine.js` cache advances to `v=4`; app cache advances to `app.js?v=192`.

## P0.36.18C — Premium Galaxy Runtime Mount (2026-09-17)

- Adds Blender-authored `character-assets/rpm/galaxy-robot-v1-premium-base.glb` to provider `rpm34` behind `rpmx.character.galaxyPremiumBase.v1`.
- Character Lab may opt in with `?asset=rpm34&galaxyPremium=1`; `galaxyPremium=0` explicitly selects the procedural baseline.
- Default remains OFF, so existing Galaxy runtime behavior is unchanged until the premium flag is enabled.
- Premium mount preserves the shared 11-bone carrier, 32 animations, CharacterDNA, presentation presets and costume slots.
- Premium mesh materials are cloned per part before role recoloring so uniforms cannot recolor the white head shell.
- Runtime normalizes the Blender GLB forward axis at the adapter boundary; face features and modular overlays receive the matching correction.
- Baked Blender eye meshes are hidden and runtime emotion eyes remain authoritative.
- Failed premium asset loads fall back to the existing procedural Galaxy shell and expose fallback/error diagnostics.
- Cache graph: `app.js?v=193` → `character-runtime.js?v=19` → `character-asset-pipeline.js?v=32`; Character Lab `v=36`.
- Release authority includes the premium GLB.
- Guerrero Jaguar remains procedural in this checkpoint; its rear hood clearance defect remains scheduled for the next structural costume pass.

## P0.36.18D — Premium Jaguar Structural Pass (2026-09-17)

- Adds Blender-authored `character-assets/rpm/galaxy-jaguar-v1-premium-costume.glb` as the premium renderer for `costume.jaguar-warrior.v1`.
- Structural costume has 50 runtime parts, true hood-shell rear clearance, six spots, five feathers, partial-cheek framing, claws, paw boots, tail and shield.
- Premium Jaguar parts bind rigidly to the existing carrier bones; CharacterDNA, skeleton and animation clips remain unchanged.
- The costume owns head/hands/feet/soles while active, eliminating the rear white-head leak and base-part bleed-through; ownership is restored on unequip.
- `CharacterPresentation` now preserves optional `costumeId`; Runtime resolves the equipped costume from the existing costume inventory and retains it across role/activity/emotion updates.
- Premium Jaguar asset failure degrades to the existing procedural Jaguar without dropping the premium Galaxy base.
- Release Authority protects both premium Galaxy and premium Jaguar GLBs.
- QA covers four Lab angles, idle/walk/interact/sit, unequip/re-equip, failed-GLB fallback, targeted restaurant runtime, static visual/runtime smokes and production browser gates.

## P0.36.18E — Premium Material & Lighting Pass (2026-09-17)

- Adds `character-render-standard.js` as the shared Character Lab/restaurant render authority: sRGB, ACES Filmic exposure `1.05`, PCF soft shadows and one controlled character key-shadow rig.
- Desktop/Lab uses a `1024²` shadow map; mobile uses `512²`; intensity is limited to `0.45` to preserve soft toy-like grounding rather than dramatic black shadows.
- Galaxy premium and procedural roots cast/receive character shadows; Lab/restaurant floors receive them without converting unrelated world geometry into global shadow casters.
- Browser and Blender audits prove premium Galaxy PBR values already survive GLB export, so premium GLB bytes remain unchanged; no unnecessary binary re-export is introduced.
- Procedural Galaxy/Jaguar fallback materials are aligned with the same PBR families, including Galaxy clearcoat and Jaguar yellow/cream/dark/gold roughness/metalness.
- Blender 3.6.23 audit verifies base/Jaguar Principled materials and KEY/FILL/RIM soft/contact shadows, with fresh three-quarter approval renders.
- QA adds a static material-lighting smoke and a browser gate covering actual renderer state, PBR values, shadows, Jaguar 50-piece activation and all four restaurant roles.
- Cache graph advances to `app.js?v=195`, `character-runtime.js?v=22`, `character-asset-pipeline.js?v=34`, `character-costume-renderer.js?v=5`, Character Lab `v=38`; Release Authority adds `character-render-standard.js`.

## P0.36.18F — Jaguar Rear Closure (2026-09-17)
- Fixes the white rear-head bleed visible in default Character Lab Galaxy Robot + Jaguar views.
- Root cause was incomplete costume ownership in the non-premium procedural path, not the premium Jaguar GLB.
- Jaguar now owns robot head shell, hands, feet and soles in both procedural and premium paths while preserving the black robot face plate.
- Base visibility is snapshotted/restored on unequip; re-equip reacquires ownership deterministically.
- Adds non-premium front/3-4/profile/back browser coverage and explicit ownership/restoration smoke.
- Cache graph advances to costume renderer `v=6`, shared pipeline `v=35`, runtime `v=23`, Character Lab `v=39`, and app `v=196`.

### P0.36.18G — Jaguar Hood Sculpt / 360° Readability

- Replaces spherical Jaguar rear silhouette with `asymmetric-forward-volume-v1`.
- Procedural hood: 0.4583 m wide, 0.3887 m high, 0.1840 m front depth, 0.1551 m rear depth, ratio 0.8431.
- Premium Blender hood: rear/front ratio 0.8435; 54 pieces; 10 spots; 5 feathers.
- Keeps P0.36.18F head ownership: underlying robot head remains hidden while Jaguar is equipped.
- Adds dedicated Chrome hood-sculpt gate and measurable debug metrics.
- Cache chain: visual style v3, costume renderer v7, asset pipeline v36, runtime v24, Character Lab v40, app v197.
- No gameplay, economy, navigation, DNA, rig or animation semantics changed.

## P0.36.19 — NIM Canon Base (Lab-only)
- Adds NIM Base v1 as an opt-in Character Lab provider.
- Preserves the existing 11-bone carrier and 32 animation actions.
- NIM remains runtimeReady=false; restaurant gameplay default is unchanged.
- Adds Blender/GLB/Chrome evidence and NIM asset to release authority.

## P0.36.19F — NIM Canon Match v3 (Lab-only)
- Replaces the NIM Lab candidate morphology with `nim-base-v3` while retaining NIM v1 as rollback authority.
- Matches the approved sheet more closely: smaller head/body ratio, longer organic body, reduced head depth, restrained feet, buried shoulder/leg roots.
- Exact carrier contract remains 11 bones / 32 inherited actions; no gameplay or restaurant-runtime activation.
- NIM remains `runtimeReady=false` and presentation `Base` only.
- Blender roundtrip, four-angle Chrome, idle/walk/interact/sit, eye expressions, and Galaxy/Jaguar regressions pass.
- Cache chain advances Character Lab to `v=42` and its asset-pipeline import to `v=38`.

## P0.36.19G — NIM Organic v4 (2026-09-17)
- Replaces NIM v3's assembled visual regions in the Character Lab with a single continuous `BODY_SKIN` candidate.
- Preserves the exact existing 11-bone carrier and all 32 inherited actions.
- Head and two eye meshes remain separate; body includes neck, torso, arms, pelvis, legs and feet.
- Fixes arm/leg weight ownership ordering for the unified mesh.
- NIM remains Lab-only (`runtimeReady=false`); restaurant gameplay provider is unchanged.
- Cache graph: Character Lab module v43; asset pipeline import v39.
- Runtime GLB: `character-assets/rpm/nim-base-v4.glb`.
