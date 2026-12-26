package com.panchito.pot;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

/** Android adapter: one full-screen WebView running the bundled offline game. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF067977);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setBlockNetworkLoads(true); // the game page never touches the network
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
        });
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        FrameLayout root = new FrameLayout(this); // keeps the game clear of camera cutouts
        root.setBackgroundColor(0xFF067977);
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 28) root.setOnApplyWindowInsetsListener((v, in) -> {
            DisplayCutout d = in.getDisplayCutout();
            if (d == null) v.setPadding(0, 0, 0, 0);
            else v.setPadding(d.getSafeInsetLeft(), d.getSafeInsetTop(), d.getSafeInsetRight(), d.getSafeInsetBottom());
            return in.consumeDisplayCutout();
        });
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }


    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override
    protected void onPause() { web.evaluateJavascript("window.panchitoPot?.pause()", null); web.onPause(); super.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); } // Android 12 and older

    private void back() {
        web.evaluateJavascript("window.panchitoPot ? window.panchitoPot.back() : false", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
