package com.pasionistasreg.cincollagas;

import android.content.Context;
import android.util.AttributeSet;
import android.view.View;

import com.getcapacitor.CapacitorWebView;

/**
 * Subclase de CapacitorWebView que evita que Chromium WebView suspenda el audio HTML5
 * y los temporizadores JS al minimizar la app mientras la Corona se reproduce en segundo plano.
 */
public class BackgroundAudioWebView extends CapacitorWebView {

    public BackgroundAudioWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        if (visibility != View.VISIBLE && CincoLlagasMiniWidgetProvider.isPlayingLive()) {
            super.onWindowVisibilityChanged(View.VISIBLE);
            return;
        }
        super.onWindowVisibilityChanged(visibility);
    }
}
