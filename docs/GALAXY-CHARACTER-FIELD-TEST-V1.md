# Galaxy Character System — Field Test v1

## Estado

RPM v3.3 entra a field test con un único avatar base compartido: `rpm-shared-base-v1`.
Los cuatro roles visibles consumen la misma geometría corporal canónica y el mismo DNA corporal.
Las diferencias de rol se expresan mediante módulos de apariencia, no mediante cuerpos distintos.

El proveedor de runtime es `rpm33`. RPM v3.2 permanece disponible de forma independiente para comparación y rollback.

## Invariantes

- `height`, `shoulders`, `torso`, `legs` y `head` se renderizan en `1.0` para rpm33.
- CharacterDNA v1, PRNG y semántica de animación existentes se conservan.
- Gameplay, economía, navegación y estados de empleados no dependen de la apariencia.
- El actor root existente se conserva; el visual humanoide sólo sustituye los nodos primitive.
- Los cuatro roles usan `CHARACTER_CAST_BASE_SEED` + `CHARACTER_CAST_BASE_OVERRIDES`.
- El runtime puede volver a primitive mediante el feature flag existente.

## Módulos visuales

`character-look.js` define slots independientes para cabello, headwear, top, mandil, accesorio y guantes.
Los presets de cocinero, mesero, garrotero y lavaplatos son composiciones de esos módulos.
El cabello Galaxy usa shells derivados del perfil medido de la cabeza para evitar huecos y z-fighting.
El toque chef v2 y la gorra de lavado v2 son headwear separado del cuerpo base.
## Gates demostrados

- Contratos Node: look, game, DNA, emoción, presentación y asset: PASS.
- Animación rpm33: 180 casos, `Sit` estable 30 s, cero pose accumulation: PASS.
- Props: 540 casos / 8,640 frames / 5 props: PASS.
- Headwear: 6 combinaciones de head scale/animación × 144 rayos: PASS.
- Character Lab: 16 combinaciones rol/animación, 8 cargas, Cast de 4, FOV 47: PASS.
- Runtime real: cook, waiter, busser y dishwasher montados con `providerResolved=rpm33`: PASS.
- Operación Rápida: entrada real a La Casa de Yum Kaax y render de sala: PASS.

## Activación

Character Lab identifica el proveedor como `RPM · FIELD TEST`.
`PROBAR EQUIPO GALAXY` persiste los targets `cook`, `waiter`, `busser`, `dishwasher` y el provider `rpm33`.
La activación es opt-in por almacenamiento local; no cambia el estado global de otros usuarios.

## Evidencia local

- Lab final: `/tmp/galaxy-final-lab/result.json`
- Runtime: `/tmp/galaxy-character-game-local.png.json`
- Sala real: `/tmp/galaxy-character-game-local-room.png`
- Modular look: `/tmp/galaxy-modular-look-v1-r3b/`

La publicación debe conservar v3.2, desplegar dependencias antes de HTML y ejecutar nuevamente los smoke tests contra HTTPS público.