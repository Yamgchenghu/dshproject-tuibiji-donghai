package com.dsh.donghai;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiConfiguration;
import android.os.Handler;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Looper;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window win = getWindow();
        win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        win.setStatusBarColor(0xFF040711);
        win.setNavigationBarColor(0xFF040711);
        hideSystemUi();

        web = new WebView(this);
        web.setBackgroundColor(0xFF040711);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient());
        setContentView(web);
        String start = "file:///android_asset/index.html";
        try { getAssets().open("online.mode").close(); start = "file:///android_asset/online/index.html"; } catch (Exception ignored) {}
        web.loadUrl(start);
    }

    private void hideSystemUi() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(window.donghaiBack?window.donghaiBack():false)", value -> {
                    if (!"true".equals(value)) MainActivity.super.onBackPressed();
                });
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.donghaiPause&&window.donghaiPause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUi();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.donghaiResume&&window.donghaiResume()", null);
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("Android");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private WifiManager.LocalOnlyHotspotReservation hotspotReservation;
    private static final int REQ_HOTSPOT = 42;
    private boolean pendingHotspot = false;
    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == REQ_HOTSPOT) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                new Bridge().startHotspot();
            } else if (web != null) {
                web.evaluateJavascript("window.onHotspotError && window.onHotspotError('需要定位/附近设备权限才能开热点')", null);
            }
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private class Bridge {
        @JavascriptInterface
        public void startHotspot() {
            if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                pendingHotspot = true;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION}, REQ_HOTSPOT);
                return;
            }
            startHotspotNow();
        }
        private void startHotspotNow() {
            if (Build.VERSION.SDK_INT < 26) {
                web.evaluateJavascript("window.onHotspotError && window.onHotspotError('Android 8.0+ required')", null);
                return;
            }
            try {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
                if (wm == null) return;
                wm.startLocalOnlyHotspot(new WifiManager.LocalOnlyHotspotCallback() {
                    @Override public void onStarted(WifiManager.LocalOnlyHotspotReservation reservation) {
                        hotspotReservation = reservation;
                        try {
                            WifiConfiguration cfg = reservation.getWifiConfiguration();
                            JSONObject o = new JSONObject();
                            o.put("ssid", cfg.SSID);
                            o.put("password", cfg.preSharedKey);
                            web.evaluateJavascript("window.onHotspotReady && window.onHotspotReady(" + o.toString() + ")", null);
                        } catch (Exception e) {
                            web.evaluateJavascript("window.onHotspotError && window.onHotspotError('hotspot config error')", null);
                        }
                    }
                    @Override public void onStopped() {}
                    @Override public void onFailed(int reason) {
                        web.evaluateJavascript("window.onHotspotError && window.onHotspotError('hotspot failed: " + reason + "')", null);
                    }
                }, new Handler(Looper.getMainLooper()));
            } catch (Exception e) {
                web.evaluateJavascript("window.onHotspotError && window.onHotspotError('hotspot start exception')", null);
            }
        }
        @JavascriptInterface
        public void stopHotspot() {
            if (hotspotReservation != null) { hotspotReservation.close(); hotspotReservation = null; }
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                int d = Math.max(1, Math.min(240, ms));
                if (Build.VERSION.SDK_INT >= 26) {
                    v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    v.vibrate(d);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void hapticPattern() {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                long[] pattern = {0, 55, 45, 110, 35, 180};
                if (Build.VERSION.SDK_INT >= 26) {
                    v.vibrate(VibrationEffect.createWaveform(pattern, -1));
                } else {
                    v.vibrate(pattern, -1);
                }
            } catch (Exception ignored) {}
        }
    }
}
