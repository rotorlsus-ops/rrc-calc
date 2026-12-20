package com.rotorlsus.totocalc;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * 인터넷이 되면 최신 토토 계산기(GitHub Pages)를 열고,
 * 안 되면 전에 열었던 저장본 → 그것도 없으면 앱 안에 든 계산기를 연다.
 * 그래서 계산기 화면이 바뀌어도 앱을 다시 깔 필요가 없다.
 */
public class MainActivity extends Activity {
    private static final String ONLINE = "https://rotorlsus-ops.github.io/rrc-calc/toto/";
    private static final String BUNDLED = "file:///android_asset/index.html";
    private WebView web;
    private int stage = 0; // 0 = 인터넷, 1 = 저장본, 2 = 앱 안 파일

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
                return false;
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(ONLINE);
    }

    @Override
    public void onBackPressed() {
        // 화면 안에서 이동한 곳(분석·조합 등)이 있으면 그 전으로, 없으면 앱 닫기
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}
