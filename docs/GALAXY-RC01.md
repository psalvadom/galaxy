# Galaxy RC01

Esta revisión separa la duración del servicio de la frecuencia de dibujo. Conserva la partida local, el catálogo de RPM y los recursos de personajes.

## Probar el juego en una copia local

Con Python 3.9 o posterior, desde la raíz del repositorio, ejecutar lo siguiente.

~~~sh
python3 tools/local_game.py
~~~

Abrir [el juego local](http://127.0.0.1:57980/) o [Story Zero](http://127.0.0.1:57980/?storyzero=1). La prueba usa las dos fichas incluidas y un mapa con teselas lisas. El servidor sólo escucha en la máquina local, sustituye las consultas de catálogo y limita el acceso a recursos del mismo origen. Con la opción `--count 222` agrega 220 establecimientos sintéticos. El puerto estable permite recuperar la partida en el mismo perfil del navegador.

## Comprobaciones

Usar un clon con el historial completo. La prueba de integración de barra compara dos commits históricos.

~~~sh
node game-timing-smoke.mjs
for test in *-smoke.mjs; do node "$test" || exit 1; done
~~~

Para las pruebas de navegador se requiere Chromium, Node 24 y Puppeteer Core. Establecer CHROME_BIN y PUPPETEER_MODULE con las rutas absolutas del ejecutable de Chromium y del módulo JavaScript de Puppeteer Core. Otra opción es instalar Puppeteer Core en .qa-libs. Usar un entorno de pruebas aislado. Los controles existentes de Chromium desactivan el aislamiento interno del navegador. Para el nuevo control se conserva por defecto. Sólo en un contenedor de pruebas aislado que lo requiera, RPM_QA_CONTAINER=1 utiliza la misma configuración de los controles existentes.

~~~sh
python3 tools/local_game.py --check
~~~

La orden inicia un servidor efímero local y ejecuta tres controles.

- Arranque con las reglas de contenido y sin errores de ejecución.
- Partida de prueba de Story Zero, apertura, limpieza, cierre anticipado, día 2 y recarga. Antes de abrir y al recuperar se comprueban la fase preopen y el botón visible.
- Operación rápida a 960 y 390 píxeles. Se retiene la descarga de Cesium para probar selección, diorama, entrada al restaurante y llegada tardía. Se comprueba la pausa de ayuda y se simula un cambio de visibilidad del documento.

## Decisiones técnicas

- El reloj procesa pasos de 1/60 s con un máximo de 15 pasos por llamada. Un bloqueo de más de 250 ms descarta el exceso. La pestaña oculta no acumula deuda. El diagnóstico de tiempos queda en `window.__rpmxOperationalFeedback().timing`. El contador ticks incluye las comprobaciones de pausa. Usar simTime para medir el avance del servicio.
- El dibujo mantiene plazos acumulados de 60 o 45 Hz según el ancho inicial. La tolerancia de 0.5 ms absorbe redondeos. El acercamiento rápido dura 260 ms. Con la espera y el fundido previos, el tiempo programado pasa de 1,320 a 680 ms. El trabajo del navegador se suma a estas esperas.
- Se solicita Cesium después del primer dibujo, si la escena aún lo necesita. El visor reconstruye los marcadores con el catálogo disponible. Si el usuario ya entró al restaurante, se aplaza la creación del visor hasta volver. Se suspende el bucle del visor al ocultarlo.
- Apache negocia Brotli o gzip sólo para JavaScript, CSS, JSON y SVG estáticos si están habilitados los módulos correspondientes. La prueba local de Python se sirve sin compresión. Los archivos nuevos de ejecución incluyen game-timing.js y las claves de carga actualizadas en index.html.

El rendimiento gráfico en teléfonos y GPU físicas y la estabilidad de una sesión larga requieren pruebas independientes. Las mediciones con SwiftShader orientan la comparación local.
