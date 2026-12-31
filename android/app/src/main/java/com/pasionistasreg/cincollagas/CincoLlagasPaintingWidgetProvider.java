package com.pasionistasreg.cincollagas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;

/**
 * Widget pictórico sin fondo con viñeta radial transparente usando detalles del
 * "Cristo crucificado" de Diego Velázquez (c. 1632, Museo del Prado · Dominio Público):
 * - En reproducción en segundo plano: muestra la llaga contemplada en vivo (con halo sutil).
 * - Si se oró hoy (dentro de 24 h si el reinicio inteligente está activo): muestra la llaga activa
 *   y al pulsar pregunta si continuar esa llaga o empezar toda la Corona.
 * - Si no se ha abierto hoy: los domingos muestra el Rostro de Cristo (y al pulsar abre
 *   directamente contemplación libre); de lunes a sábado muestra la llaga recomendada del día
 *   y al pulsar pregunta si meditar esa llaga o empezar toda la Corona.
 */
public class CincoLlagasPaintingWidgetProvider extends AppWidgetProvider {

    public static final String EXTRA_ASK_ACTION = "extra_ask_action";
    public static final String EXTRA_FREE_MODE = "extra_free_mode";
    public static final String EXTRA_IS_RESUME_WOUND = "extra_is_resume_wound";

    private static final String PREFS_NAME = "cinco_llagas_widget_state";
    private static final String KEY_ACTIVE_WOUND = "active_wound_index";
    private static final String KEY_LAST_ACTIVITY = "last_activity_at";
    private static final String KEY_SMART_RESET_24H = "smart_reset_24h";
    private static final String KEY_FINISHED = "session_finished";
    private static final long RESET_24H_MS = 24L * 60L * 60L * 1000L;

    private static final int[] VELAZQUEZ_WOUND_DRAWABLES = {
            R.drawable.velazquez_llaga_0, // I · Pie izquierdo
            R.drawable.velazquez_llaga_1, // II · Pie derecho
            R.drawable.velazquez_llaga_2, // III · Mano izquierda
            R.drawable.velazquez_llaga_3, // IV · Mano derecha
            R.drawable.velazquez_llaga_4  // V · Sagrado Costado
    };

    public static void saveProgressState(
            Context context,
            int activeWoundIndex,
            long lastActivityAt,
            boolean smartReset24h,
            boolean finished
    ) {
        if (context == null) return;
        SharedPreferences prefs = context.getApplicationContext()
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putInt(KEY_ACTIVE_WOUND, activeWoundIndex)
                .putLong(KEY_LAST_ACTIVITY, lastActivityAt)
                .putBoolean(KEY_SMART_RESET_24H, smartReset24h)
                .putBoolean(KEY_FINISHED, finished)
                .apply();
    }

    public static void updateAllWidgets(Context context) {
        if (context == null) return;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(
                new ComponentName(context, CincoLlagasPaintingWidgetProvider.class)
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

    private static boolean isSameCalendarDay(long tsA, long tsB) {
        if (tsA <= 0 || tsB <= 0) return false;
        Calendar calA = Calendar.getInstance();
        calA.setTimeInMillis(tsA);
        Calendar calB = Calendar.getInstance();
        calB.setTimeInMillis(tsB);
        return calA.get(Calendar.YEAR) == calB.get(Calendar.YEAR)
                && calA.get(Calendar.DAY_OF_YEAR) == calB.get(Calendar.DAY_OF_YEAR);
    }

    static void updateWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        boolean isPlaying = CincoLlagasMiniWidgetProvider.isPlayingLive();
        int liveWound = CincoLlagasMiniWidgetProvider.getLiveWoundIndex();

        SharedPreferences prefs = context.getApplicationContext()
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int savedActiveWound = prefs.getInt(KEY_ACTIVE_WOUND, -1);
        long lastActivityAt = prefs.getLong(KEY_LAST_ACTIVITY, 0L);
        boolean smartReset24h = prefs.getBoolean(KEY_SMART_RESET_24H, true);
        boolean sessionFinished = prefs.getBoolean(KEY_FINISHED, false);

        long now = System.currentTimeMillis();
        boolean expired24h = smartReset24h && lastActivityAt > 0 && (now - lastActivityAt) >= RESET_24H_MS;
        boolean hasTodayActiveWound =
                !sessionFinished
                        && !expired24h
                        && savedActiveWound >= 0
                        && savedActiveWound < VELAZQUEZ_WOUND_DRAWABLES.length
                        && isSameCalendarDay(lastActivityAt, now);

        Calendar cal = Calendar.getInstance();
        boolean isSunday = cal.get(Calendar.DAY_OF_WEEK) == Calendar.SUNDAY;
        int dailyWound = CincoLlagasWidgetProvider.getDailyWoundIndex();

        int drawableRes;
        boolean showLiveHalo = false;
        boolean openFreeMode = false;
        boolean askAction = false;
        boolean isResumeWound = false;
        int targetWound = -1;

        if (isPlaying) {
            showLiveHalo = true;
            if (liveWound >= 0 && liveWound < VELAZQUEZ_WOUND_DRAWABLES.length) {
                drawableRes = VELAZQUEZ_WOUND_DRAWABLES[liveWound];
            } else {
                drawableRes = R.drawable.velazquez_rostro;
            }
        } else if (hasTodayActiveWound) {
            drawableRes = VELAZQUEZ_WOUND_DRAWABLES[savedActiveWound];
            askAction = true;
            isResumeWound = true;
            targetWound = savedActiveWound;
        } else if (isSunday) {
            drawableRes = R.drawable.velazquez_rostro;
            openFreeMode = true;
        } else {
            drawableRes = VELAZQUEZ_WOUND_DRAWABLES[dailyWound];
            askAction = true;
            isResumeWound = false;
            targetWound = dailyWound;
        }

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cinco_llagas_painting);
        views.setImageViewResource(R.id.painting_widget_image, drawableRes);
        views.setViewVisibility(R.id.painting_widget_live_halo, showLiveHalo ? View.VISIBLE : View.GONE);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction("com.pasionistasreg.cincollagas.PAINTING_WIDGET_" + appWidgetId);
        if (!isPlaying) {
            if (openFreeMode) {
                openIntent.putExtra(EXTRA_FREE_MODE, true);
            } else if (askAction && targetWound >= 0) {
                openIntent.putExtra(CincoLlagasWidgetProvider.EXTRA_WOUND_INDEX, targetWound);
                openIntent.putExtra(CincoLlagasWidgetProvider.EXTRA_AUTOPLAY, false);
                openIntent.putExtra(EXTRA_ASK_ACTION, true);
                openIntent.putExtra(EXTRA_IS_RESUME_WOUND, isResumeWound);
            }
        }
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        PendingIntent openPi = PendingIntent.getActivity(
                context,
                6000 + appWidgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.painting_widget_root, openPi);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
