package io.github.gunsougit.elevetor;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** アプリに同梱したゲームを表示する画面。通信するのは広告だけ。 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private Ads ads;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.wall));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new Client());

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.wall));
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            // ステータスバーやカメラ穴に重ならないようにする
            root.setOnApplyWindowInsetsListener((v, in) -> {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        ads = new Ads(this, new Ads.Listener() {
            @Override public void onReady() { js("window.onAdReady && window.onAdReady()"); }
            @Override public void onResult(boolean earned) { js("window.onAdResult && window.onAdResult(" + earned + ")"); }
        });
        ads.start();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private void js(String code) { if (!isDestroyed()) web.evaluateJavascript(code, null); }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.onAppBack && window.onAppBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath();
            try {
                return new WebResourceResponse(mime(path), path.endsWith(".woff2") ? null : "utf-8", getAssets().open("www" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            if (HOST.equals(req.getUrl().getHost())) return false;
            if (req.hasGesture() && "https".equals(req.getUrl().getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, req.getUrl())); } catch (android.content.ActivityNotFoundException e) { /* ブラウザがない */ }
            }
            return true;
        }
        private String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".woff2")) return "font/woff2";
            return "application/octet-stream";
        }
    }

    private class Bridge {
        @JavascriptInterface public boolean adReady() { return ads != null && ads.ready(); }
        @JavascriptInterface public void showAd() { runOnUiThread(() -> ads.show()); }
        @JavascriptInterface public boolean adPrivacyNeeded() { return ads != null && ads.privacyOptionsRequired(); }
        @JavascriptInterface public void adPrivacy() { runOnUiThread(() -> ads.privacyOptions()); }

        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, null));
        }
    }
}
