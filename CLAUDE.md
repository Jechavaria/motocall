# MotoCall: contexto para Claude Code

App Android no oficial para intercomunicadores FreedConn Hero. La interfaz es web (Three.js, sin framework) dentro de un WebView en Kotlin. Todo está en español: código, textos y documentación.

El objetivo es que alguien que nunca ha usado el equipo logre armar un grupo sin ayuda.

## Comandos
```sh
cd web && npm ci && npm run build && npm test
cd android && ./gradlew assembleDebug
```
- Tras cambiar algo en `web/src`, ejecuta `npm run build` antes de `npm test`: `pantallas.test.mjs` prueba los archivos ya empaquetados en `android/app/src/main/assets`.
- En Linux ARM, agrega a Gradle `-Pandroid.aapt2FromMavenOverride=/ruta/a/aapt2`.
- Vista previa del modelo sin tarjeta gráfica, desde `web/`: `node test/dibuja.mjs salida.ppm textura.ppm .08 -.2 .05 intercom` (giro x, y, z y botón presionado). La textura es `src/img/panel-azul.png` convertida a PPM.
- La versión visible sale de `web/package.json`. En `android/app/build.gradle.kts` solo se sube `versionCode`.

## Cómo se conecta
- `web/src/hero.js` son los datos. Un cambio de pasos, gestos o tiempos debería empezar y casi siempre terminar ahí.
- Puente: la web llama a `window.Nativo` (`equipos`, `inspeccionar(id)`, `botones(bool)`, `guardar(texto)`, `detener`). Kotlin responde con `window.motocallNativo(evento)`.
- Eventos: `equipos`, `dato`, `fin`, `error`, `guardado`, `escucha`, `tecla` (`siguiente`, `anterior`, `multi`), `volumen` (`sube`), `foco`, `enlace` (`conectado`). Llevan `t`, la hora real, porque se guardan mientras otra pantalla tapa la app.
- El 3D dibuja bajo demanda: si algo se anima, hay que pedir cuadros con `pide()`.
- Los botones de los lados y del panel son zonas transparentes sobre una sola pieza.

- La entrada animada (`#intro`) corre una sola vez, se salta con un toque y no aparece si el celular pide menos movimiento.

## Reglas del proyecto
1. **Cada paso lleva su `certeza`**: `probado` (visto en un equipo), `manual`, `conflicto` o `hipotesis`. No inventes gestos, voces ni luces, y no subas algo a `probado` sin evidencia.
2. **El laboratorio solo lee.** No envíes comandos GAIA desconocidos ni toques firmware (`0x0640` a `0x0642`): pueden dañar el equipo.
3. **Toda acción se confirma a la vista** (`avisa()` y el estado del botón). Sin eso, la gente presiona varias veces.
4. Al presionar, el modelo se hunde y se inclina hacia ese lado, se queda así mientras se sostiene y vuelve sin rebote ni inercia.
5. El modelo debe ser fiel al Hero real, no parecido.
6. Nada que obligue a mirar la pantalla en marcha.
7. No subas el APK oficial, fotos ni archivos de FreedConn.

## Lo que se midió en un Hero real (22-12-2026)
Hero original ("Model: HERO"), no V2. Tiempos sacados de un video, ±0,3 s.
- **Encendido, sostener encendido/intercom:** a los 3 s, rojo durante 1 s y se apaga.
- **Apagado, sostenerlo:** destellos azules entre 1,3 y 3,7 s, unos 3,5 s sin luces y desde 7,3 s alterna azul (0,20 s) y rojo (0,17 s). Sigue al soltar: está emparejando.
- **Encendido en reposo:** los LED están apagados.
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
- Hero con T-Max (o T-COM): no hay fuente que diga si se emparejan. Prueba propuesta: los dos apagados, sostener unos 8 s en cada uno hasta que alternen rojo y azul, un toque en uno solo y esperar un minuto.
- Qué expone el Hero con el intercom activo o en modo emparejamiento. El laboratorio solo lo revisó en reposo.
- Otros modelos: datos en `docs/CONTEXTO-INICIAL.txt`. El T-Max arma el grupo por parejas y tiene un botón giratorio, así que las guías del Hero no le sirven.
- `main.js` y `escena.js` suponen un solo modelo (`hero`). Para agregar otro habrá que recibirlo como parámetro.
- El 3D no se ha probado aquí con una tarjeta gráfica real; `escena.test.mjs` usa un motor simulado.

## Por dónde seguir
1. Validar grupo y compartir música con dos Hero, grabando luces y tonos.
2. Asistente entre varios celulares: cada uno ve solo lo que le toca presionar.
3. T-Max como segundo modelo.
4. Rodada en vivo con GPS. La voz entre celulares permitiría mezclar modelos, pero es lo más difícil.
