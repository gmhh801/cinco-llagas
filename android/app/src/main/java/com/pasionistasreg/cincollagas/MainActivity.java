package com.pasionistasreg.cincollagas;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        dispatchWidgetIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        dispatchWidgetIntent(intent);
    }

    private void dispatchWidgetIntent(Intent intent) {
        if (intent == null || !intent.hasExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX)) {
            return;
        }
        int woundIndex = intent.getIntExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX, -1);
        boolean autoPlay = intent.getBooleanExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY, false);
        intent.removeExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX);
        intent.removeExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY);

        final String js = "window.__WIDGET_LAUNCH__={woundIndex:" + woundIndex + ",autoPlay:" + autoPlay + "};"
                + "window.dispatchEvent(new CustomEvent('widget-launch',{detail:window.__WIDGET_LAUNCH__}));";

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.postDelayed(() -> webView.evaluateJavascript(js, null), 600);
        }
    }
}
