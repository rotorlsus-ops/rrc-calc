package com.rotorlsus.kitchen;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;

/**
 * KMS 快樂小鎮 (夜市·醫院·遊樂場·幼稚園·動物園·時鐘)
 * 인터넷이 되면 최신 게임(GitHub Pages)을 열고, 안 되면 저장본 → 앱 안에 든 게임을 연다.
 * 중국어 발음은 휴대폰에 깔린 TTS(대만 중국어)로 읽어 준다.
 */
public class MainActivity extends Activity {
    private static final String ONLINE = "https://rotorlsus-ops.github.io/rrc-calc/kitchen/";
    private static final String BUNDLED = "file:///android_asset/index.html";
    private WebView web;
    private int stage = 0;
    private TextToSpeech tts;
    private volatile boolean ttsOk = false;
    private volatile boolean ttsReady = false;

    public class Voice {
        @JavascriptInterface public boolean ok() { return ttsOk; }
        /** lang: "zh" = 대만 중국어, "en" = 영어 */
        @JavascriptInterface public boolean okLang(String lang) {
            if (tts == null || !ttsReady) return false;
            Locale l = "en".equals(lang) ? Locale.US : Locale.TAIWAN;
            int r = tts.isLanguageAvailable(l);
            if (r < 0 && !"en".equals(lang)) r = tts.isLanguageAvailable(Locale.CHINESE);
            return r >= 0;
        }
        @JavascriptInterface public void speak(String text) {
            if (ttsOk && text != null) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kms");
        }
        @JavascriptInterface public void speakLang(String text, String lang) {
            if (tts == null || !ttsReady || text == null) return;
            if ("en".equals(lang)) tts.setLanguage(Locale.US);
            else if (tts.setLanguage(Locale.TAIWAN) < 0 && tts.setLanguage(Locale.TRADITIONAL_CHINESE) < 0) tts.setLanguage(Locale.CHINESE);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kms");
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.parseColor("#1b1f48"));
        getWindow().setNavigationBarColor(Color.parseColor("#1b1f48"));
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) return;
            ttsReady = true;
            int r = tts.setLanguage(Locale.TAIWAN);
            if (r < 0) r = tts.setLanguage(Locale.TRADITIONAL_CHINESE);
            if (r < 0) r = tts.setLanguage(Locale.CHINESE);
            tts.setSpeechRate(0.9f);
            tts.setPitch(1.2f);
            ttsOk = r >= 0;
        });
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#1b1f48"));
        final WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Voice(), "KMSTTS");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) {
                if (!req.isForMainFrame()) return;
                if (stage == 0) {
                    stage = 1;
                    s.setCacheMode(WebSettings.LOAD_CACHE_ONLY);
                    v.loadUrl(ONLINE);
                } else if (stage == 1) {
                    stage = 2;
                    v.loadUrl(BUNDLED);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true; // 아이 앱: 게임 밖으로 나가는 링크는 열지 않음
            }
        });
        setContentView(web);
        hideBars();
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(ONLINE);
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @SuppressLint("MissingSuperCall")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.kmsBack&&window.kmsBack())?'1':'0'", v -> {
            if (v == null || !v.contains("1")) finish();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
