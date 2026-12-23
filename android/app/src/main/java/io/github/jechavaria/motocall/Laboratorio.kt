package io.github.jechavaria.motocall

import android.annotation.SuppressLint
import android.bluetooth.*
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.*
import android.media.*
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.*
import android.provider.MediaStore
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * Inspección de solo lectura: servicios SDP, servicios GATT y botones multimedia.
 * No escribe en ninguna característica ni abre canales de control.
 */
@SuppressLint("MissingPermission", "DiscouragedPrivateApi", "SoonBlockedPrivateApi")
class Laboratorio(private val act: MainActivity, private val emitir: (JSONObject) -> Unit) {
    private val hilo = Handler(Looper.getMainLooper())
    private var equipos: List<BluetoothDevice> = emptyList()
    private var gatt: BluetoothGatt? = null
    private var alUuid: BroadcastReceiver? = null
    private var alVolumen: BroadcastReceiver? = null
    private var sesion: MediaSession? = null
    private var pista: AudioTrack? = null
    private var foco: AudioFocusRequest? = null
    private var turno = 0
    private var escaner: BluetoothLeScanner? = null
    private var escucha: ScanCallback? = null
    private var guardado = ""
    private var alEnlace: BroadcastReceiver? = null
    private var enlazado: Boolean? = null
    private val porAbandono = Runnable { callar() }
    /** Momento de la última tecla de volumen del propio celular, para no confundirla con el casco. */
    var teclaPropia = 0L
    @Volatile var bordes = "0,0"
    /** Alto de la barra de estado y de la de gestos, en píxeles de la web. */
    @JavascriptInterface fun margenes() = bordes
    private var gaia = false

    private fun di(tipo: String, texto: String) = emitir(JSONObject().put("tipo", tipo).put("texto", texto))
    private fun dato(t: String) = di("dato", t)
    private fun oculto(d: BluetoothDevice, metodo: String): Any? = runCatching { BluetoothDevice::class.java.getMethod(metodo).invoke(d) }.getOrNull()

    private fun registrar(r: BroadcastReceiver, vararg acciones: String) {
        val f = IntentFilter().apply { acciones.forEach { addAction(it) } }
        if (Build.VERSION.SDK_INT >= 33) act.registerReceiver(r, f, Context.RECEIVER_EXPORTED) else act.registerReceiver(r, f)
    }
    private fun soltar(r: BroadcastReceiver?) { if (r != null) runCatching { act.unregisterReceiver(r) } }

    @JavascriptInterface fun equipos() = act.conBluetooth {
        val a = act.getSystemService(BluetoothManager::class.java)?.adapter
        if (a == null || !a.isEnabled) { di("error", "Enciende el Bluetooth e inténtalo otra vez."); return@conBluetooth }
        equipos = a.bondedDevices.sortedByDescending { oculto(it, "isConnected") == true }
        val l = JSONArray()
        equipos.forEachIndexed { i, d ->
            l.put(JSONObject().put("id", i).put("nombre", d.name ?: "Sin nombre")
                .put("conectado", oculto(d, "isConnected") == true).put("bateria", oculto(d, "getBatteryLevel") as? Int ?: -1))
        }
        emitir(JSONObject().put("tipo", "equipos").put("lista", l))
    }

    @JavascriptInterface fun inspeccionar(id: Int) = act.conBluetooth {
        val d = equipos.getOrNull(id) ?: return@conBluetooth
        pararInspeccion(); gaia = false
        val yo = turno
        val tipo = when (d.type) { 1 -> "clásico"; 2 -> "solo BLE"; 3 -> "dual"; else -> "desconocido" }
        dato("Tipo de Bluetooth: $tipo")
        var hecho = false
        fun sigue(u: Array<out Parcelable>?, origen: String) {
            if (hecho || yo != turno) return
            hecho = true; soltar(alUuid); alUuid = null
            if (u.isNullOrEmpty()) dato("Servicios clásicos: ninguno ($origen)")
            else u.forEach { dato("Servicio clásico ($origen): ${nombre((it as ParcelUuid).uuid)}") }
            leerGatt(d, yo)
        }
        alUuid = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                @Suppress("DEPRECATION") val de = i.getParcelableExtra<BluetoothDevice>(BluetoothDevice.EXTRA_DEVICE)
                @Suppress("DEPRECATION") val u = i.getParcelableArrayExtra(BluetoothDevice.EXTRA_UUID)
                if (de?.address == d.address && !u.isNullOrEmpty()) sigue(u, "en vivo")
            }
        }
        registrar(alUuid!!, BluetoothDevice.ACTION_UUID)
        if (!d.fetchUuidsWithSdp()) sigue(d.uuids, "guardado por Android")
        else hilo.postDelayed({ sigue(d.uuids, "guardado por Android") }, 12_000)
    }

    /** Prueba GATT por Bluetooth clásico, luego por BLE y al final escucha anuncios BLE. Solo lee. */
    private fun leerGatt(d: BluetoothDevice, yo: Int) {
        dato("Conectado al celular: ${if (oculto(d, "isConnected") == true) "sí" else "no"}")
        porCanal(d, yo, BluetoothDevice.TRANSPORT_BREDR, "GATT clásico") {
            porCanal(d, yo, BluetoothDevice.TRANSPORT_LE, "BLE") { anuncios(yo) }
        }
    }

    private fun porCanal(d: BluetoothDevice, yo: Int, canal: Int, etiqueta: String, luego: () -> Unit) {
        if (yo != turno) return
        dato("Buscando por $etiqueta…")
        var hecho = false
        val pendientes = ArrayDeque<BluetoothGattCharacteristic>()
        fun sigue(motivo: String?) = hilo.post {
            if (hecho || yo != turno) return@post
            hecho = true
            if (motivo != null) dato(motivo)
            gatt?.let { it.disconnect(); it.close() }; gatt = null
            hilo.postDelayed({ if (yo == turno) luego() }, 600)
        }
        fun leeOtra(g: BluetoothGatt) {
            while (pendientes.isNotEmpty()) @Suppress("DEPRECATION") if (g.readCharacteristic(pendientes.removeFirst())) return
            sigue(null)
        }
        gatt = d.connectGatt(act, false, object : BluetoothGattCallback() {
            override fun onConnectionStateChange(g: BluetoothGatt, s: Int, n: Int) {
                if (n == BluetoothProfile.STATE_CONNECTED) { if (!g.discoverServices()) sigue("$etiqueta: no dejó ver los servicios") }
                else if (n == BluetoothProfile.STATE_DISCONNECTED) sigue("$etiqueta: conexión cerrada (código $s)")
            }
            override fun onServicesDiscovered(g: BluetoothGatt, s: Int) {
                val l = g.services
                hilo.post {
                    if (hecho || yo != turno) return@post
                    l.forEach { x ->
                        dato("Servicio por $etiqueta: ${nombre(x.uuid)}")
                        x.characteristics.forEach { c ->
                            dato("  ${nombre(c.uuid)} [${permisos(c.properties)}]")
                            // Solo datos estándar: batería, modelo, firmware, hardware, software y fabricante.
                            if (c.uuid.toString().substring(4, 8) in LEGIBLES && nombre(c.uuid).endsWith("(0x${c.uuid.toString().substring(4, 8)})") && c.properties and 2 != 0) pendientes.add(c)
                        }
                    }
                    if (l.isEmpty()) sigue("$etiqueta: sin servicios (código $s)") else leeOtra(g)
                }
            }
            @Deprecated("Cubre también versiones antiguas")
            override fun onCharacteristicRead(g: BluetoothGatt, c: BluetoothGattCharacteristic, s: Int) {
                @Suppress("DEPRECATION") val v = c.value?.copyOf()
                hilo.post {
                    if (hecho || yo != turno) return@post
                    val t = when { s != 0 || v == null || v.isEmpty() -> "sin dato (código $s)"; c.uuid.toString().startsWith("00002a19") -> "${v[0].toInt() and 255} %"; else -> String(v).trim('\u0000', ' ') }
                    dato("  Valor de ${nombre(c.uuid)}: $t"); leeOtra(g)
                }
            }
        }, canal)
        if (gatt == null) sigue("$etiqueta: no disponible")
        hilo.postDelayed({ sigue("$etiqueta: sin respuesta en 15 segundos") }, 15_000)
    }

    /** Escucha anuncios 12 s y anota solo los que parecen un intercomunicador, no los equipos de otras personas. */
    private fun anuncios(yo: Int) {
        fun fin() { if (yo == turno) { pararInspeccion(); emitir(JSONObject().put("tipo", "fin").put("gaia", gaia)) } }
        val e = act.getSystemService(BluetoothManager::class.java)?.adapter?.bluetoothLeScanner
        if (e == null || Build.VERSION.SDK_INT < 31) { fin(); return }
        dato("Escuchando anuncios BLE…")
        val vistos = HashSet<String>()
        val oido = object : ScanCallback() {
            override fun onScanResult(t: Int, r: ScanResult) {
                val n = r.scanRecord?.deviceName ?: r.device.name ?: ""
                val u = r.scanRecord?.serviceUuids?.map { it.uuid } ?: emptyList()
                val mio = PROPIOS.containsMatchIn(n) || u.any { it.toString().endsWith(GAIA) }
                if (yo == turno && mio && vistos.add(r.device.address)) dato("Anuncio BLE: ${n.ifEmpty { "sin nombre" }}, señal ${r.rssi} dBm${u.joinToString("") { ", " + nombre(it) }}")
            }
            override fun onScanFailed(c: Int) { if (yo == turno) dato("Anuncios BLE: no se pudo escuchar (código $c)") }
        }
        escaner = e; escucha = oido
        runCatching { e.startScan(null, ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), oido) }.onFailure { dato("Anuncios BLE: falta permiso") }
        hilo.postDelayed({ if (yo == turno) { if (vistos.isEmpty()) dato("Anuncios BLE: ningún intercomunicador"); fin() } }, 12_000)
    }

    private fun permisos(p: Int) = listOf(2 to "leer", 4 to "escribir sin respuesta", 8 to "escribir", 16 to "notificar", 32 to "indicar")
        .filter { p and it.first != 0 }.joinToString { it.second }

    private fun nombre(u: UUID): String {
        val s = u.toString()
        if (s.endsWith(GAIA)) { gaia = true; return "GAIA de Qualcomm ($s)" }
        if (!s.endsWith("-0000-1000-8000-00805f9b34fb")) return "propio del fabricante ($s)"
        val c = s.substring(4, 8)
        return (CONOCIDOS[c] ?: "estándar") + " (0x$c)"
    }

    private fun pararInspeccion() { turno++; soltar(alUuid); alUuid = null; gatt?.let { it.disconnect(); it.close() }; gatt = null
        escucha?.let { x -> runCatching { escaner?.stopScan(x) } }; escucha = null; escaner = null
    }

    @JavascriptInterface fun botones(activar: Boolean) = if (activar) act.conBluetooth { escuchar() } else act.runOnUiThread { callar() }

    /** El asistente de voz tapa la app sin cerrarla: eso delata al botón multifunción sostenido. */
    fun tapada() {
        if (sesion == null) return
        emitir(JSONObject().put("tipo", "foco").put("tiene", false)); dato("Otra pantalla tapó la app (puede ser el asistente de voz)")
        hilo.postDelayed(porAbandono, 90_000)
    }
    fun visible() {
        hilo.removeCallbacks(porAbandono)
        if (sesion == null) return
        foco?.let { act.getSystemService(AudioManager::class.java).requestAudioFocus(it) }; runCatching { pista?.play() }
    }

    /** Anota cambios del enlace. En un Hero real, un toque al botón de adelante no lo corta ni manda teclas. */
    private fun vigilarEnlace() {
        enlazado = null
        alEnlace = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                @Suppress("DEPRECATION") val d = i.getParcelableExtra<BluetoothDevice>(BluetoothDevice.EXTRA_DEVICE) ?: return
                if (!PROPIOS.containsMatchIn(runCatching { d.name }.getOrNull() ?: "")) return
                val e = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1)
                val (que, ahora) = when (i.action) {
                    BluetoothDevice.ACTION_ACL_DISCONNECTED -> "Enlace cortado" to false
                    BluetoothDevice.ACTION_ACL_CONNECTED -> "Enlace abierto" to null
                    BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED -> when (e) { 2 -> "Audio conectado" to true; 0 -> "Audio desconectado" to false; else -> return }
                    BluetoothA2dp.ACTION_PLAYING_STATE_CHANGED -> (if (e == BluetoothA2dp.STATE_PLAYING) "Audio sonando" else "Audio en pausa") to null
                    else -> when (e) { 2 -> "Llamadas conectadas" to null; 0 -> "Llamadas desconectadas" to null; else -> return }
                }
                dato("Bluetooth del casco: $que")
                if (ahora != null && ahora != enlazado) { enlazado = ahora; emitir(JSONObject().put("tipo", "enlace").put("conectado", ahora)) }
            }
        }
        registrar(alEnlace!!, BluetoothDevice.ACTION_ACL_CONNECTED, BluetoothDevice.ACTION_ACL_DISCONNECTED,
            BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED, BluetoothA2dp.ACTION_PLAYING_STATE_CHANGED, BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED)
    }

    private fun escuchar() {
        callar(false)
        val am = act.getSystemService(AudioManager::class.java)
        val at = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()
        foco = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(at).setOnAudioFocusChangeListener { }.build().also { am.requestAudioFocus(it) }
        sesion = MediaSession(act, "MotoCall").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onMediaButtonEvent(i: Intent): Boolean {
                    @Suppress("DEPRECATION") val k = i.getParcelableExtra<KeyEvent>(Intent.EXTRA_KEY_EVENT) ?: return true
                    if (k.repeatCount == 0 && k.action == KeyEvent.ACTION_DOWN) TECLAS[k.keyCode]?.let { emitir(JSONObject().put("tipo", "tecla").put("tecla", it)) }
                    if (k.repeatCount == 0) dato("Botón ${KeyEvent.keyCodeToString(k.keyCode).removePrefix("KEYCODE_")}: ${if (k.action == KeyEvent.ACTION_DOWN) "presionado" else "suelto"}")
                    return true
                }
            }, hilo)
            setPlaybackState(PlaybackState.Builder().setState(PlaybackState.STATE_PLAYING, 0, 1f)
                .setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS).build())
            isActive = true
        }
        // Silencio en bucle: Android entrega los botones a la última app que reproduce audio.
        val n = 44100
        pista = AudioTrack.Builder().setAudioAttributes(at).setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(n * 2)
            .setAudioFormat(AudioFormat.Builder().setSampleRate(n).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build()).build()
            .apply { write(ShortArray(n), 0, n); setLoopPoints(0, n, -1); play() }
        var ultimo = am.getStreamVolume(AudioManager.STREAM_MUSIC)
        val tope = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC); val paso = maxOf(1, tope / 15)
        alVolumen = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                val v = am.getStreamVolume(AudioManager.STREAM_MUSIC)
                if (v == ultimo) return
                val propia = SystemClock.uptimeMillis() - teclaPropia < 1200
                // Visto en un Hero real: en una escala de 30 el casco va de 2 en 2; el celular puede ir de 1 en 1.
                // Un salto grande es el celular cambiando de salida de audio.
                val salto = kotlin.math.abs(v - ultimo); val borde = v == 0 || v == tope
                val casco = !propia && salto <= paso * 3 && (salto >= paso || borde)
                dato("Volumen: $ultimo → $v de $tope (${when { casco -> "paso del casco"; salto > paso * 3 -> "salto: cambio de salida de audio"; else -> "desde el celular" }})")
                if (casco) emitir(JSONObject().put("tipo", "volumen").put("sube", v > ultimo))
                ultimo = v
            }
        }
        registrar(alVolumen!!, "android.media.VOLUME_CHANGED_ACTION")
        vigilarEnlace()
        dato("Escuchando botones.")
        emitir(JSONObject().put("tipo", "escucha").put("activo", true))
    }

    private fun callar(avisar: Boolean = true) {
        hilo.removeCallbacks(porAbandono)
        soltar(alVolumen); alVolumen = null; soltar(alEnlace); alEnlace = null
        pista?.release(); pista = null
        foco?.let { act.getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }; foco = null
        val habia = sesion != null
        sesion?.release(); sesion = null
        if (avisar && habia) { dato("Dejé de escuchar botones."); emitir(JSONObject().put("tipo", "escucha").put("activo", false)) }
    }

    @JavascriptInterface fun guardar(texto: String) = act.runOnUiThread {
        if (texto == guardado) { di("guardado", "Este informe ya está guardado en Descargas/MotoCall."); return@runOnUiThread }
        val nombre = "motocall-informe-${System.currentTimeMillis() / 1000}.txt"
        val r = runCatching {
            check(Build.VERSION.SDK_INT >= 29)
            val v = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, nombre); put(MediaStore.Downloads.MIME_TYPE, "text/plain")
                put(MediaStore.Downloads.RELATIVE_PATH, "Download/MotoCall")
            }
            val u = act.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
            act.contentResolver.openOutputStream(u)!!.use { it.write(texto.toByteArray()) }
        }
        if (r.isSuccess) { guardado = texto; di("guardado", "Guardado en Descargas/MotoCall/$nombre") }
        else act.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto), "Compartir informe"))
    }

    @JavascriptInterface fun detener() = act.runOnUiThread { cerrar() }
    fun cerrar() { pararInspeccion(); callar() }

    private companion object {
        const val GAIA = "-d102-11e1-9b23-00025b00a5a5"
        val PROPIOS = Regex("hero|freed ?conn|fdc|t-?max|t-?com", RegexOption.IGNORE_CASE)
        val LEGIBLES = setOf("2a19", "2a24", "2a26", "2a27", "2a28", "2a29")
        val TECLAS = mapOf(KeyEvent.KEYCODE_MEDIA_NEXT to "siguiente", KeyEvent.KEYCODE_MEDIA_PREVIOUS to "anterior", KeyEvent.KEYCODE_MEDIA_PLAY to "multi",
            KeyEvent.KEYCODE_MEDIA_PAUSE to "multi", KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE to "multi", KeyEvent.KEYCODE_HEADSETHOOK to "multi")
        val CONOCIDOS = mapOf("1101" to "Puerto serie SPP", "1108" to "Auricular HSP", "110a" to "Fuente de audio A2DP", "110b" to "Audio A2DP", "110c" to "Control remoto AVRCP (destino)",
            "110d" to "Audio avanzado", "110e" to "Control remoto AVRCP", "110f" to "Controlador AVRCP", "111e" to "Manos libres HFP", "111f" to "Manos libres HFP (teléfono)",
            "1200" to "Identificación PnP", "1800" to "Acceso genérico", "1801" to "Atributos genéricos", "180a" to "Información del equipo", "180f" to "Batería",
            "2a00" to "Nombre", "2a01" to "Apariencia", "2a19" to "Nivel de batería", "2a24" to "Modelo", "2a27" to "Versión de hardware", "2a28" to "Versión de software", "2a26" to "Versión de firmware", "2a29" to "Fabricante")
    }
}
