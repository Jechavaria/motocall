# MotoCall: contexto para Claude Code

App Android no oficial para intercomunicadores FreedConn (Hero, T-Max y T-COM). La interfaz es web (Three.js, sin framework) dentro de un WebView en Kotlin. Todo está en español: código, textos y documentación.

El objetivo es que alguien que nunca ha usado el equipo logre armar un grupo sin ayuda.

## Comandos
```sh
cd web && npm ci && npm run build && npm test
cd android && ./gradlew assembleDebug
```
- Tras cambiar algo en `web/src`, ejecuta `npm run build` antes de `npm test`: `pantallas.test.mjs` prueba los archivos ya empaquetados en `android/app/src/main/assets`.
- En Linux ARM, agrega a Gradle `-Pandroid.aapt2FromMavenOverride=/ruta/a/aapt2`.
- Vista previa del modelo sin tarjeta gráfica, desde `web/`: `node test/dibuja.mjs tmaxspro salida.ppm carpetaRGBA .08 -.2 0 intercom` (modelo, giro x, y, z y zona resaltada). El encabezado de ese archivo explica el formato de las texturas.
- La versión visible sale de `web/package.json`. En `android/app/build.gradle.kts` solo se sube `versionCode`.

## Cómo se conecta
- Los datos de cada equipo están en `web/src/hero.js`, `tmax.js` y `tcom.js`; `pasos.js` tiene lo que comparten y `equipos.js` los reúne. Un cambio de pasos, gestos o tiempos debería empezar y casi siempre terminar ahí.
- El 3D de cada equipo está en `modelo.js` (Hero), `tmax.3d.js` y `tcom.3d.js`, hechos con `piezas.js`. Los contornos van en sentido horario. Los calcos se dibujan con `herramientas/panel.py` y `calcos.py`.
- `main.js` guarda el equipo elegido en `mod` y `escena.js` en `eq`. Para agregar otro modelo: datos, 3D, una línea en `equipos.js` y otra en `FABRICA` de `escena.js`.
- La rueda del T-Max y del T-COM son dos botones virtuales, `derecha` e `izquierda`: toque = giro corto, sostener = girar y mantener.
- Puente: la web llama a `window.Nativo` (`equipos`, `inspeccionar(id)`, `botones(bool)`, `guardar(texto)`, `detener`). Kotlin responde con `window.motocallNativo(evento)`.
- Eventos: `equipos`, `dato`, `fin`, `error`, `guardado`, `escucha`, `tecla` (`siguiente`, `anterior`, `multi`), `volumen` (`sube`), `foco`, `enlace` (`conectado`). Llevan `t`, la hora real, porque se guardan mientras otra pantalla tapa la app.
- El 3D dibuja bajo demanda: si algo se anima, hay que pedir cuadros con `pide()`.
- Los botones de los lados y del panel son zonas transparentes sobre una sola pieza.

- La entrada animada (`entrada.js`) se dibuja en un lienzo, corre una sola vez, se salta con un toque y no aparece si el celular pide menos movimiento.

## Reglas del proyecto
1. **Cada paso lleva su `certeza`**: `probado` (visto en un equipo), `manual`, `conflicto` o `hipotesis`. No inventes gestos, voces ni luces, y no subas algo a `probado` sin evidencia.
2. **El laboratorio solo lee.** No envíes comandos GAIA desconocidos ni toques firmware (`0x0640` a `0x0642`): pueden dañar el equipo.
3. **Toda acción se confirma a la vista** (`avisa()` y el estado del botón). Sin eso, la gente presiona varias veces.
4. Al presionar, el modelo se hunde y se inclina hacia ese lado, se queda así mientras se sostiene y vuelve sin rebote ni inercia.
5. Cada modelo debe ser fiel al equipo real, no parecido. Lo que no sale en ninguna foto se deja liso, sin inventar.
6. Nada que obligue a mirar la pantalla en marcha.
7. No subas el APK oficial, fotos ni archivos de FreedConn.

## Fuentes de T-Max y T-COM
Manuales oficiales enlazados en `freedconns.com/support` (consultados el 22-12-2026). **Nada de esto está probado en un equipo real.**
- T-Max S Pro y T-Max Pro: mismos pasos. Emparejar 5 s, apagar 3 s, borrar 8 s. El grupo se arma por parejas en cadena (1 con 2, 2 con 3...) y luego cada uno, menos el último, da un toque en orden.
- En el S Pro el multifunción es el arco claro de la rueda; en el Pro, el botón blanco del panel.
- El manual del T-Max pide 3 s para apagar, pero no pasar de 2 s al apagar el equipo intermedio, o borra la pareja. Está marcado `conflicto`.
- T-COM: un manual para SC (pantalla), VB negro (hasta 3, se habla de a dos) y «VB gris» (hasta 6). Tratamos el V6 como ese VB gris porque la web los agrupa; el manual no lo dice con esas palabras.
- El manual no detalla en qué segundo sale cada luz: esos tiempos son aproximados.
- Sin foto pública de la espalda de estos equipos.

## Lo que se midió en un Hero real (22-12-2026)
Hero original ("Model: HERO"), no V2. Tiempos sacados de un video, ±0,3 s.
- **Encendido, sostener encendido/intercom:** a los 3 s, rojo durante 1 s y se apaga.
- **Apagado, sostenerlo:** destellos azules entre 1,3 y 3,7 s, unos 3,5 s sin luces y desde 7,3 s alterna azul (0,20 s) y rojo (0,17 s). Sigue al soltar: está emparejando.
- **Encendido en reposo:** los LED están apagados.
- **De dónde sale la luz:** en el Hero, de las cuatro barras (video); en los T-Max, solo del triángulo (manual: «LED indicator»), el manual no marca como luz las rayas del S Pro (falta confirmarlo en un equipo); en VB y V6, de dos puntos; en el SC, de la pantalla. Se dibuja con `resplandor()` de `piezas.js`; no uses focos (`PointLight`): dejan un reflejo redondo falso.
- **Mano que señala:** `mano.js`. No debe tapar las barras del Hero ni salirse del cuadro (hay prueba).
- **Un toque en encendido/intercom, sin compañero:** tonos cortos a los 0, 10 y 20 s, uno largo a los 40 s y vuelve la música. El celular no recibe teclas y el Bluetooth no se corta. Hipótesis: busca compañero y se rinde.
- **Subir:** un toque es `MEDIA_NEXT`; sostenido, volumen. **Bajar:** `MEDIA_PREVIOUS`. Es al revés que el manual.
- **Volumen:** va de 2 en 2 en un celular con escala de 30. El celular puede ir de 1 en 1; un salto grande no viene de los botones (causa sin confirmar).
- **Multifunción:** un toque es `MEDIA_PAUSE`; sostenido abre el asistente de voz, que tapa la app.
- **Bluetooth:** HSP, HFP, A2DP, AVRCP y Batería. El GATT por Bluetooth clásico solo mostró servicios genéricos y batería; dio 0 % cuando Android indicaba 100 %. Por BLE no respondió. **No apareció GAIA ni otro canal de control.**

## Lo que descartamos o corregimos
- Que la app oficial controle el grupo del casco: sus grupos son salas de voz por internet (Tencent TRTC). Ver `docs/ANALISIS-APP-OFICIAL.md`.
- Que el toque en intercom desconecte el celular: parecía eso porque se calla la música, pero el enlace sigue.
- Entrar a la app oficial con un número de fuera de China: el servidor lo rechaza.

## Sin resolver
- Grupo, compartir música y "volver al grupo": salen del manual, nadie los ha probado todavía.
- Hero con T-Max o T-COM: los manuales de T-Max y T-COM traen un modo para otras marcas (multifunción 8 s y un toque en encendido, con el otro equipo emparejando). Falta probarlo con un Hero.
- Qué expone el Hero con el intercom activo o en modo emparejamiento. El laboratorio solo lo revisó en reposo.
- El 3D no se ha probado aquí con una tarjeta gráfica real; `escena.test.mjs` usa un motor simulado.

## Por dónde seguir
1. Validar grupo y compartir música con dos Hero, grabando luces y tonos.
2. Asistente entre varios celulares: cada uno ve solo lo que le toca presionar.
3. Validar las guías del T-Max S Pro con dos equipos y pasarle la prueba guiada.
4. Rodada en vivo con GPS. La voz entre celulares permitiría mezclar modelos, pero es lo más difícil.
