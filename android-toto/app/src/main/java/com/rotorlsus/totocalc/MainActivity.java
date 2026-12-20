package com.rotorlsus.totocalc;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * 인터넷이 되면 최신 토토 계산기(GitHub Pages)를 열고,
 * 안 되면 전에 열었던 저장본 → 그것도 없으면 앱 안에 든 계산기를 연다.
 * 국내 경기(네이버 스포츠 일정·결과)는 서버에서 막혀 있어서
 * 휴대폰이 직접 받아 화면에 넘겨 준다(정해진 주소만, 읽기만).
 */
public class MainActivity extends Activity {
    private static final String ONLINE = "https://rotorlsus-ops.github.io/rrc-calc/toto/";
    private static final String BUNDLED = "file:///android_asset/index.html";
    private static final Set<String> HOSTS = new HashSet<>(Arrays.asList(
            "api-gw.sports.naver.com", "m.sports.naver.com", "sports.naver.com"));
    private WebView web;
    private int stage = 0; // 0 = 인터넷, 1 = 저장본, 2 = 앱 안 파일

    /** 화면(자바스크립트)에서 부르는 창구: 정해진 주소만 GET으로 읽어 결과를 돌려준다. */
    public class Native {
        @JavascriptInterface
        public String version() { return "2"; }

        @JavascriptInterface
        public void get(final String id, final String url) {
            new Thread(() -> {
                int code = 0;
                String body = "";
                try {
                    Uri u = Uri.parse(url);
                    if (!"https".equals(u.getScheme()) || !HOSTS.contains(u.getHost())) throw new Exception("host");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(20000);
                    c.setRequestMethod("GET");
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36");
                    c.setRequestProperty("Referer", "https://m.sports.naver.com/");
                    c.setRequestProperty("Accept", "application/json");
                    code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (in != null) {
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n, total = 0;
                        while ((n = in.read(buf)) > 0 && total < 4_000_000) { out.write(buf, 0, n); total += n; }
                        in.close();
                        body = out.toString("UTF-8");
                    }
                    c.disconnect();
                } catch (Exception e) {
                    body = "";
                }
                final String js = "window.__totoCb&&window.__totoCb(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(body) + ")";
                web.post(() -> web.evaluateJavascript(js, null));
            }).start();
        }
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.parseColor("#0d4a35"));
        getWindow().setNavigationBarColor(Color.parseColor("#0d4a35"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0d4a35"));
        final WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Native(), "TotoNative");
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
                // 계산기 밖 주소는 앱 안에서 열지 않는다
                Uri u = req.getUrl();
                String h = u.getHost();
                return !(("file".equals(u.getScheme())) || "rotorlsus-ops.github.io".equals(h));
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(ONLINE);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}
