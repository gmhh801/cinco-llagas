package com.pasionistasreg.cincollagas;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {

    private static WeakReference<MainActivity> sActiveInstance = new WeakReference<>(null);

    public static void dispatchPauseToWeb() {
        MainActivity activity = sActiveInstance.get();
        if (activity == null || activity.getBridge() == null || activity.getBridge().getWebView() == null) {
            return;
        }
        WebView webView = activity.getBridge().getWebView();
        webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new Event('native-pause-prayer'));",
                null
        ));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DeviceVolumePlugin.class);
        registerPlugin(WidgetSyncPlugin.class);
        super.onCreate(savedInstanceState);
        sActiveInstance = new WeakReference<>(this);
        dispatchWidgetIntent(getIntent());
    }

    @Override
    public void onPause() {
        super.onPause();
        keepWebViewAudioAliveIfPlaying();
    }

    @Override
    public void onStop() {
        super.onStop();
        keepWebViewAudioAliveIfPlaying();
    }

    private void keepWebViewAudioAliveIfPlaying() {
        if (!CincoLlagasMiniWidgetProvider.isPlayingLive()) {
            return;
        }
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    public void onDestroy() {
        if (isFinishing()) {
            CincoLlagasMiniWidgetProvider.syncPlaybackState(getApplicationContext(), false, -1);
        }
        if (sActiveInstance.get() == this) {
            sActiveInstance.clear();
        }
        super.onDestroy();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        dispatchWidgetIntent(intent);
    }

    private void dispatchWidgetIntent(Intent intent) {
        if (intent == null) {
            return;
        }
        boolean hasWound = intent.hasExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX);
        boolean freeMode = intent.getBooleanExtra(CincoLlagasPaintingWidgetProvider.EXTRA_FREE_MODE, false);
        if (!hasWound && !freeMode) {
            return;
        }
        int woundIndex = intent.getIntExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX, -1);
        boolean autoPlay = intent.getBooleanExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY, false);
        boolean askAction = intent.getBooleanExtra(CincoLlagasPaintingWidgetProvider.EXTRA_ASK_ACTION, false);
        boolean isResumeWound = intent.getBooleanExtra(CincoLlagasPaintingWidgetProvider.EXTRA_IS_RESUME_WOUND, false);

        intent.removeExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX);
        intent.removeExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY);
        intent.removeExtra(CincoLlagasPaintingWidgetProvider.EXTRA_ASK_ACTION);
        intent.removeExtra(CincoLlagasPaintingWidgetProvider.EXTRA_FREE_MODE);
        intent.removeExtra(CincoLlagasPaintingWidgetProvider.EXTRA_IS_RESUME_WOUND);

        final String js = "window.__WIDGET_LAUNCH__={"
                + "woundIndex:" + woundIndex
                + ",autoPlay:" + autoPlay
                + ",askAction:" + askAction
                + ",freeMode:" + freeMode
                + ",isResumeWound:" + isResumeWound
                + "};"
                + "window.dispatchEvent(new CustomEvent('widget-launch',{detail:window.__WIDGET_LAUNCH__}));";

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.postDelayed(() -> webView.evaluateJavascript(js, null), 600);
        }
    }
}
