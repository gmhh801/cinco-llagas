package com.pasionistasreg.cincollagas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/**
 * Widget mínimo (1x1 redimensionable), completamente transparente y sin texto,
 * formado únicamente por 5 elementos gráficos simbólicos de las Cinco Llagas:
 * - Si la app está reproduciendo en segundo plano: ilumina con anillo dorado vivo
 *   la llaga que se está contemplando (o las 5 en invocación/cierre).
 * - En reposo: ilumina serenamente la llaga correspondiente al día.
 */
public class CincoLlagasMiniWidgetProvider extends AppWidgetProvider {

    private static final int[] WOUND_VIEW_IDS = {
            R.id.mini_wound_0, // I · Pie izquierdo
            R.id.mini_wound_1, // II · Pie derecho
            R.id.mini_wound_2, // III · Mano izquierda
            R.id.mini_wound_3, // IV · Mano derecha
            R.id.mini_wound_4  // V · Sagrado Costado
    };

    private static volatile boolean sProcessPlaying = false;
    private static volatile int sProcessWoundIndex = -1;

    public static boolean isPlayingLive() {
        return sProcessPlaying;
    }

    public static int getLiveWoundIndex() {
        return sProcessWoundIndex;
    }

    public static void syncPlaybackState(Context context, boolean playing, int woundIndex) {
        if (context == null) return;
        sProcessPlaying = playing;
        sProcessWoundIndex = playing ? woundIndex : -1;
        PrayerPlaybackService.syncService(context, playing, sProcessWoundIndex);
        updateAllWidgets(context.getApplicationContext());
        CincoLlagasPaintingWidgetProvider.updateAllWidgets(context.getApplicationContext());
    }

    public static void updateAllWidgets(Context context) {
        if (context == null) return;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(
                new ComponentName(context, CincoLlagasMiniWidgetProvider.class)
        );
        if (ids == null || ids.length == 0) return;
        for (int id : ids) {
            updateWidget(context, manager, id);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        boolean isPlaying = sProcessPlaying;
        int liveWound = sProcessWoundIndex;
        int dailyWound = CincoLlagasWidgetProvider.getDailyWoundIndex();

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cinco_llagas_mini);

        for (int i = 0; i < WOUND_VIEW_IDS.length; i++) {
            boolean isSide = (i == 4);
            int drawableRes;
            if (isPlaying) {
                boolean active = (liveWound < 0) || (liveWound == i);
                if (active) {
                    drawableRes = isSide ? R.drawable.ic_wound_side_playing : R.drawable.ic_wound_symbol_playing;
                } else {
                    drawableRes = isSide ? R.drawable.ic_wound_side_dim : R.drawable.ic_wound_symbol_dim;
                }
            } else {
                if (dailyWound == i) {
                    drawableRes = isSide ? R.drawable.ic_wound_side_daily : R.drawable.ic_wound_symbol_daily;
                } else {
                    drawableRes = isSide ? R.drawable.ic_wound_side_dim : R.drawable.ic_wound_symbol_dim;
                }
            }
            views.setImageViewResource(WOUND_VIEW_IDS[i], drawableRes);
        }

        // Al tocar el widget:
        // - Si está reproduciendo en segundo plano: trae la app al frente sin interrumpir la oración.
        // - Si está en reposo: abre la app enfocada en la llaga del día.
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction("com.pasionistasreg.cincollagas.MINI_WIDGET_" + appWidgetId);
        if (!isPlaying) {
            openIntent.putExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX, dailyWound);
            openIntent.putExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY, false);
        }
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        PendingIntent openPi = PendingIntent.getActivity(
                context,
                5000 + appWidgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.mini_widget_root, openPi);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
