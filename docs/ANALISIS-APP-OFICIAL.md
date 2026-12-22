# App oficial FreedConn (com.mobile.luyi 1.1.2): cómo está hecha

Análisis estático del 22-12-2026. No se inició sesión ni se probó con un intercomunicador.
SHA-256 del APK: `ddd958561078fecf244fb0f596d06cec5ccd18bd6ac4dfbc1efe0f6ee25385a5`

## Resumen
- Flutter (Dart 3.4.4) con un plugin Java propio, `ble_connect_helper`, para el Bluetooth.
- Sus grupos son salas de voz por internet (Tencent TRTC). No son el intercom del casco.
- No aparecen comandos para agrupar, leer el número #1 a #6 ni compartir música.

## Inicio de sesión
El aviso «por ahora solo se admiten números de China continental» no está en el APK: lo envía el servidor.
La web habla de entrar con correo, pero en esta versión no se encontró esa pantalla.

## Bluetooth
Usa GAIA (Qualcomm/CSR) sobre BLE. Servicio `00001100-d102-11e1-9b23-00025b00a5a5`:
1101 comandos, 1102 respuestas, 1103 datos (mismo sufijo). Fabricante GAIA: 10.

| Código | Sentido | Uso |
|---|---|---|
| 0x0187 | app → equipo | pedir versión de firmware |
| 0x021F | app → equipo | control multimedia, 1 byte |
| 0x0640, 0x0641, 0x0642 | app → equipo | actualización de firmware: NO TOCAR |
| 0x022E | app → equipo | modo de transferencia de la actualización |
| 0x4001, 0x4002 | app → equipo | activar y cancelar notificaciones |
| 0x0112 | equipo → app | alerta SOS |

El código incluye nombres de muchos otros comandos GAIA porque trae la librería genérica de Qualcomm.
Eso no demuestra que el equipo los acepte.

## Funciones
Modos de charla libre, líder y por turnos de micrófono; permisos por miembro; rutas y kilómetros con GPS;
clasificaciones; SOS con ubicación; catálogo con PDF y videos; servicio técnico; grabadores por Wi-Fi.

## Qué aprovechar como idea
1. Charla por turnos y modo líder, si algún día hacemos voz por internet.
2. SOS con ubicación.
3. Recorrido guardado en el celular cuando no hay señal.

## Qué evitar
Registro obligatorio, permiso a todos los archivos y ubicación permanente para funciones básicas.

## Sin comprobar
Si el T-Max expone GAIA. En el Hero no apareció (ver los informes de abajo).

## Informe del Hero real (2026-12-22, Laboratorio 0.2.0)
- Bluetooth dual. Servicios clásicos: HSP, A2DP, AVRCP, HFP y Batería (0x180f).
- BLE: sin respuesta en 15 s. GAIA queda sin confirmar ni descartar; faltaba probar GATT por Bluetooth clásico (añadido en 0.5.0).
- Botones recibidos: MEDIA_NEXT, MEDIA_PREVIOUS, MEDIA_PAUSE; volumen 8 → 22. No apareció ningún evento del botón intercom.

### Segundo informe (2026-12-22, app 0.6.0)
- GATT por Bluetooth clásico: solo Acceso genérico, Atributos genéricos y Batería (0x2a19 dio 0 % mientras Android indicaba 100 %: ese valor no es fiable). Sin GAIA. BLE sin respuesta y sin anuncios propios.
- Subir = MEDIA_NEXT, bajar = MEDIA_PREVIOUS (al revés que el manual). Volumen de 2 en 2 sobre 30.
- Botón de adelante, un toque: ninguna tecla y ningún corte de enlace. En la prueba se oyeron tonos cortos a los 0, 10 y 20 s y uno largo a los 40 s, y volvió la música. Interpretación sin confirmar: busca al compañero y se rinde.
