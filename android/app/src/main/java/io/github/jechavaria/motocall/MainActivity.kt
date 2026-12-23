package io.github.jechavaria.motocall

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var lab: Laboratorio
    private var alPermitir: (() -> Unit)? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        web = WebView(this).apply {
            setBackgroundColor(0xFF060A12.toInt())
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowContentAccess = false
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            }
        }
        lab = Laboratorio(this, ::emitir)
        web.addJavascriptInterface(lab, "Nativo")
        web.isVerticalScrollBarEnabled = false; web.isHorizontalScrollBarEnabled = false
        // La app dibuja detrás de la barra de estado; la web deja libre ese espacio con --arriba y --abajo.
        @Suppress("DEPRECATION") if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        else window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        @Suppress("DEPRECATION") web.setOnApplyWindowInsetsListener { _, i ->
            val e = resources.displayMetrics.density; lab.bordes = "${(i.systemWindowInsetTop / e).toInt()},${(i.systemWindowInsetBottom / e).toInt()}"
            web.evaluateJavascript("window.motocallMargen && motocallMargen()", null); i
        }
        setContentView(web)
        web.loadUrl("file:///android_asset/index.html")
    }

    // Con la app tapada, los eventos esperan con su hora real y se entregan al volver.
    private val espera = ArrayList<JSONObject>()
    private var tapada = false
    private fun emitir(e: JSONObject) { e.put("t", System.currentTimeMillis()); runOnUiThread { if (tapada) espera.add(e) else entrega(e) } }
    private fun entrega(e: JSONObject) {
        if (!isDestroyed) web.evaluateJavascript("window.motocallNativo && window.motocallNativo($e)", null)
    }

    /** Ejecuta [f] en el hilo principal cuando haya permiso de Bluetooth. */
    fun conBluetooth(f: () -> Unit) = runOnUiThread {
        val p = arrayOf(Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN)
        if (Build.VERSION.SDK_INT < 31 || p.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }) f()
        else { alPermitir = f; requestPermissions(p, 1) }
    }

    override fun onRequestPermissionsResult(c: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(c, p, r)
        val f = alPermitir; alPermitir = null
        if (r.firstOrNull() == PackageManager.PERMISSION_GRANTED) f?.invoke()
        else emitir(JSONObject().put("tipo", "error").put("texto", "Falta el permiso de dispositivos cercanos. Actívalo en los ajustes de la app."))
    }

    @Deprecated("Suficiente para targetSdk 34")
    override fun onBackPressed() {
        web.evaluateJavascript("window.motocallAtras ? window.motocallAtras() : false") { if (it != "true") finish() }
    }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.keyCode == KeyEvent.KEYCODE_VOLUME_UP || e.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) lab.teclaPropia = SystemClock.uptimeMillis()
        return super.dispatchKeyEvent(e)
    }

    override fun onResume() {
        super.onResume(); web.onResume(); lab.visible(); tapada = false
        espera.toList().also { espera.clear() }.forEach { entrega(it) }
    }
    override fun onPause() { tapada = true; lab.tapada(); web.onPause(); super.onPause() }
    override fun onDestroy() { lab.cerrar(); web.destroy(); super.onDestroy() }
}
