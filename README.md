# MotoCall

[![Versión](https://img.shields.io/github/v/release/Jechavaria/motocall?include_prereleases&label=versi%C3%B3n)](https://github.com/Jechavaria/motocall/releases) [![Pruebas](https://github.com/Jechavaria/motocall/actions/workflows/pruebas.yml/badge.svg)](https://github.com/Jechavaria/motocall/actions/workflows/pruebas.yml) [![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE) ![Android 8 o superior](https://img.shields.io/badge/Android-8%2B-3ddc84)

App Android no oficial para intercomunicadores de moto **FreedConn** (Hero, T-Max S Pro, T-Max Pro, T-COM SC, VB y V6): un manual interactivo con el equipo en 3D, guías paso a paso y un laboratorio Bluetooth de solo lectura.

Nació porque armar un grupo es enredado: el mismo botón enciende, empareja, busca compañero, apaga y borra todo, según cuánto lo sostengas.

> Proyecto personal, sin relación con FreedConn. La marca y el diseño del equipo son de sus dueños. Usa la app con la moto detenida.

![Hero, T-Max S Pro, T-Max Pro y T-COM SC en 3D, con la mano que señala cada botón](docs/img/equipos.png)

## Instalar
Descarga el APK de la [versión más reciente](https://github.com/Jechavaria/motocall/releases) y ábrelo en un Android 8 o superior. Es una versión de prueba: Android pedirá permiso para instalar apps de esa fuente. Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Qué hace
- **Guías:** hablar en grupo, compartir música, conectar el celular, unir con otro modelo, volver al grupo y borrar todo. Cada equipo tiene las suyas. Tienen modo práctica.
- **Modelo 3D:** los botones se presionan y la rueda gira. En el Hero, los LED siguen tiempos medidos en un equipo real; en los demás, lo que dice el manual oficial.
- **¿Dónde se cortó?:** ayuda a encontrar qué pareja de la fila falló.
- **Laboratorio Bluetooth:** lista servicios, detecta qué botones llegan al celular y guarda un informe en `Download/MotoCall/`.

## Compilar
Necesitas Node 22 o superior, JDK 17 o 21 y el SDK de Android con la plataforma 36.

```sh
cd web
npm ci
npm run build     # genera android/app/src/main/assets, que no está en git
npm test

cd ../android
./gradlew assembleDebug
```

Gradle busca el SDK en `ANDROID_HOME` o en `android/local.properties` (`sdk.dir=...`).
En Linux ARM (Termux, proot) agrega `-Pandroid.aapt2FromMavenOverride=/ruta/a/aapt2`, porque el aapt2 oficial es x86.

`web/src/index.html` necesita el empaquetado. Tras `npm run build` puedes abrir `android/app/src/main/assets/index.html` en un navegador; ahí funciona todo menos el laboratorio.

## Mapa del código
| Archivo | Qué contiene |
|---|---|
| `web/src/hero.js`, `tmax.js`, `tcom.js` | Datos de cada equipo: botones, gestos, luces, guías y prueba guiada. Para corregir un paso, empieza aquí. |
| `web/src/equipos.js`, `pasos.js` | Lista de equipos y pasos que comparten |
| `web/src/modelo.js`, `tmax.3d.js`, `tcom.3d.js` | Geometría de cada equipo |
| `web/src/escena.js`, `presion.js` | Escena Three.js, cámara, luces y hundimiento de los botones |
| `web/src/mano.js`, `entrada.js` | Mano que señala y entrada animada |
| `web/src/gestos.js` | Reconoce toque, doble toque y sostener |
| `web/src/main.js` | Pantallas |
| `android/.../Laboratorio.kt` | Bluetooth y puente `window.Nativo` ↔ `window.motocallNativo(evento)` |
| `docs/ANALISIS-APP-OFICIAL.md` | Cómo funciona la app oficial y qué respondió un Hero real |
| `docs/informes/` | Informes del Laboratorio tal como salieron |
| `docs/CONTEXTO-INICIAL.txt` | Investigación previa: manuales, otros modelos, niveles y experimentos |
| `CLAUDE.md` | Contexto para trabajar el proyecto con Claude Code |

## Qué sabemos del Hero
Probado con un equipo real (Hero original, no V2):

| Botón | Toque | Sostenido |
|---|---|---|
| Subir | Canción siguiente | Sube el volumen |
| Bajar | Canción anterior | Baja el volumen |
| Multifunción | Pausa o reproduce | Asistente de voz |
| Encendido / intercom | Tonos cortos y, a los 40 s, uno largo. No corta el Bluetooth ni avisa al celular | Unos 3 s: se apaga |

- El manual dice lo contrario sobre cuál botón adelanta la canción.
- Apagado, sostener encendido unos 7 s lo pone a emparejar: alterna rojo y azul.
- Por Bluetooth solo expuso audio, llamadas, control multimedia y batería. **No encontramos un canal para darle órdenes**, así que la app no puede armar el grupo.

Los pasos de grupo y de compartir música vienen del manual y **siguen sin probarse**. La app marca cada paso según su fuente.

## Con Claude Code
Abre Claude Code en la raíz del repo: lee `CLAUDE.md` solo. `.claude/settings.json` permite compilar, probar y ver registros sin pedir permiso cada vez; revísalo antes de aceptarlo.

## Ideas para probar
1. Seguir la guía de grupo con dos Hero y anotar en qué se equivoca.
2. Emparejar un Hero con un T-Max o un T-COM con la guía «Unir con otro modelo» y contar si funcionó.
3. Pasar el Laboratorio por otros modelos y compartir el informe. Revísalo antes: incluye el nombre Bluetooth del equipo.
4. Seguir las guías del T-Max y del T-COM con equipos reales: salen del manual y nadie las ha probado aquí.

## Cuidado
El laboratorio solo lee, y conviene que siga así. La app oficial tiene comandos de actualización de firmware (`0x0640` a `0x0642`): enviarlos a ciegas puede dañar un equipo.

## Participar
Cualquiera puede usar, copiar y mejorar este proyecto. Haz un fork y abre un pull request, o cuenta en un issue qué probaste, con qué modelo y qué pasó. Los videos de luces y tonos ayudan mucho; tapa el número de serie y no subas datos personales.

## Licencia
[MIT](LICENSE). No cubre la marca ni el logo de FreedConn, que son de sus dueños. Usa [Three.js](https://threejs.org) (MIT) y la fuente [Saira](https://fontsource.org/fonts/saira) (OFL 1.1).
