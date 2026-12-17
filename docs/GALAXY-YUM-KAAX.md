# Galaxy · Piloto gráfico de La Casa de Yum Kaax

La prueba parte de RC01, revisión `1b4e43e`. En Operación rápida, el diseño del salón y NIM se activan en la escena original `yum-kaax-quick-01` y en la ficha actual de K’aak (`rpm-live-36` con slug `kaak`). Se conservan el nombre y el menú de cada escenario. El enlace `/?restaurante=kaak` selecciona la ficha pública sin iniciar el turno. Las texturas de loseta, madera, mural y luz se generan localmente. La caja, las mesas, la cocina y el personal conservan sus puntos de interacción. El arte se carga al elegir el restaurante. El catálogo, el mapa y Story Zero quedan fuera del piloto.

## Mi restaurante

La ruta principal de «Mi restaurante» (`gameMode === 'career'` sin Story Zero) carga el mismo salón y los personajes NIM al entrar. El operador usa camisa amarilla y mandil azul. Su modelo visual acompaña al actor existente y queda fuera de la nómina. La entrada desde el mapa y el regreso usan la misma función. La URL de una ficha solo preselecciona la tarjeta del turno rápido.

El editor trabaja con la geometría original. Al cerrar el editor se regeneran sillas, mesas redondas instaladas y sombras según la distribución actual. El parámetro `?roomArt=classic&nim=classic` permite comparar con la presentación anterior. El estudio acepta `?rol=owner`. La prueba `personalRestaurant` de `tools/browser_timing_gate.mjs` comprueba el día y la caja al entrar, volver al mapa y regresar.

## Comparar en un navegador

Desde la raíz del proyecto, ejecutar `python3 tools/local_game.py`. Abrir una de estas vistas y elegir **Operación rápida → La Casa de Yum Kaax**. El servidor de prueba utiliza dos fichas locales y teselas de un solo color.

| Vista local | Comportamiento |
| --- | --- |
| [Automática](http://127.0.0.1:57980/) | Activa el piloto y ajusta la resolución de la escena según el tiempo de dibujo. |
| [Resolución completa](http://127.0.0.1:57980/?roomArt=full) | Mantiene el límite de resolución de RC01 durante todo el turno. |
| [Clásica](http://127.0.0.1:57980/?roomArt=classic) | Conserva el aspecto anterior y omite la descarga del módulo visual. |

En una pantalla vertical estrecha el piloto abre la vista frontal con mayor distancia para que se vea al personal. En 390 × 844 el indicador inicial es 80 %. Para comparar encuadres, igualar la distancia antes de capturar. Las vistas frontal y cenital se controlan con los botones habituales.

## Alcance y límites

- Las sillas y los detalles fijos se agrupan en geometrías con colores por vértice. Las mallas interactivas originales permanecen disponibles para la selección. Las sombras de los muebles quedan integradas en el suelo. Los elementos decorativos se generan al entrar en el salón y al salir del editor.
- Las personas conservan la animación y la lógica del juego. Los detalles añadidos a los personajes básicos se ocultan junto con ellos cuando se activa un modelo de personaje completo.
- La luz responde al reloj simulado. El anochecer se interpola entre el 52 % y el 81 % del turno. La calidad automática ajusta la resolución de WebGL entre el 74 % y el 100 % de la escala inicial por eje. La interfaz HTML mantiene su resolución.
- La estimación de calidad usa ventanas de al menos 1.5 segundos y ocho intervalos de dibujo. La recuperación requiere tres ventanas rápidas consecutivas. Un cambio de pestaña prolongado reinicia la muestra. Se puede inspeccionar el perfil con `window.__rpmxRoomRendering()`.

## Repetir las pruebas

Con [el entorno de RC01](GALAXY-RC01.md) configurado, ejecutar desde la raíz del repositorio.

~~~sh
node yum-kaax-room-smoke.mjs
python3 tools/local_game.py --check
~~~

Para comparar perfiles, mantener activo el servidor local sin `--check` y ejecutar en otra terminal con las mismas variables de Chromium y Puppeteer.

~~~sh
node tools/browser_room_art_gate.mjs
~~~

La prueba verifica que La Petita y el modo clásico omitan la descarga. En cada perfil toma ocho segundos de muestras tras los cuatro segundos iniciales del turno. Cuenta cuadros dibujados por Three.js, calcula el percentil 95 del intervalo entre cuadros e informa la mediana de llamadas de dibujo, triángulos y relación de píxeles. El perfil móvil emula tamaño, densidad y entrada táctil. Para evaluar un teléfono físico hace falta repetir la prueba en su propio navegador.
