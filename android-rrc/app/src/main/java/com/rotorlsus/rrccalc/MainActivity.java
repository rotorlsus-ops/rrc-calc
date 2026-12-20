package com.rotorlsus.rrccalc;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 손익비 계산기 앱.
 * 인터넷이 되면 최신 계산기(GitHub Pages)를 열고, 안 되면 전에 열었던 저장본, 그것도 없으면 앱 안에 든 계산기를 연다.
 * 그래서 계산기를 고쳐도 앱을 다시 깔 필요가 없다.
 * 앱이 페이지에 주는 것(RRCApp): 백업 파일을 다운로드 폴더에 저장, 화면 알림, 화면 켜 두기. 주문·거래소 연결은 없다.
 */
public class MainActivity extends Activity {
    private static final String HOST = "rotorlsus-ops.github.io";
    private static final String ONLINE = "https://" + HOST + "/rrc-calc/";
    private static final String BUNDLED = "file:///android_asset/index.html";
    private static final String CH = "rrc_alerts";
    private static final int PICK = 41;
    private WebView web;
    private int stage = 0; // 0 = 인터넷, 1 = 저장본, 2 = 앱 안 파일
    private ValueCallback<Uri[]> pickCb;
    private int nid = 100;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        int bg = Color.parseColor("#120d0b");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CH, "롱·숏 신호 알림", NotificationManager.IMPORTANCE_HIGH);
            c.enableVibration(true);
            getSystemService(NotificationManager.class).createNotificationChannel(c);
        }
        web = new WebView(this);
        web.setBackgroundColor(bg);
        final WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Bridge(), "RRCApp");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pickCb != null) pickCb.onReceiveValue(null);
                pickCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "파일 고르기"), PICK);
                } catch (Exception e) {
                    pickCb = null;
                    return false;
                }
                return true;
            }
        });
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
            public void onPageFinished(WebView v, String url) {
                if (stage == 1) s.setCacheMode(WebSettings.LOAD_DEFAULT);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                String sc = u.getScheme();
                if ("file".equals(sc) || HOST.equals(u.getHost())) return false;
                // 바이낸스 앱, 논문 링크 같은 바깥 주소는 휴대폰의 다른 앱(브라우저 등)으로 연다
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) { /* 열 앱이 없으면 그냥 둔다 */ }
                return true;
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(ONLINE);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || pickCb == null) return;
        Uri[] r = null;
        if (res == RESULT_OK && data != null && data.getData() != null) r = new Uri[]{data.getData()};
        pickCb.onReceiveValue(r);
        pickCb = null;
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else moveTaskToBack(true); // 닫지 않고 뒤로 보내서 알림 감시가 이어지게
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private class Bridge {
        @JavascriptInterface
        public String saveText(String name, String text) {
            String nm = (name == null ? "rrc_backup.json" : name).replaceAll("[^A-Za-z0-9._-]", "_");
            if (nm.length() > 80) nm = nm.substring(0, 80);
            byte[] b = (text == null ? "" : text).getBytes(StandardCharsets.UTF_8);
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, nm);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) return "error: 저장할 곳을 만들지 못했어요";
                    try (OutputStream o = getContentResolver().openOutputStream(u)) {
                        o.write(b);
                    }
                    return "ok";
                }
                File d = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 2));
                    return "error: 저장 권한을 허용한 뒤 다시 눌러 주세요";
                }
                d.mkdirs();
                try (FileOutputStream o = new FileOutputStream(new File(d, nm))) {
                    o.write(b);
                }
                return "ok";
            } catch (Exception e) {
                return "error: " + e.getMessage();
            }
        }

        @JavascriptInterface
        public void askNotify() {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1));
            }
        }

        @JavascriptInterface
        public void notify(String title, String body) {
            try {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
                Intent open = new Intent(MainActivity.this, MainActivity.class);
                open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                Notification.Builder nb;
                if (Build.VERSION.SDK_INT >= 26) {
                    nb = new Notification.Builder(MainActivity.this, CH);
                    nb.setTimeoutAfter(3 * 60 * 1000);
                } else {
                    nb = new Notification.Builder(MainActivity.this);
                    nb.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
                }
                nb.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText(body)
                        .setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true).setContentIntent(pi);
                getSystemService(NotificationManager.class).notify(nid++, nb.build());
            } catch (Exception e) { /* 알림이 안 되면 화면 안 알림만 남는다 */ }
        }

        @JavascriptInterface
        public void keepScreen(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
}
