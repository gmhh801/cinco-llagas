package com.pasionistasreg.cincollagas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import java.util.Calendar;

/**
 * Widget contemplativo 4x2 redimensionable para el escritorio de Android.
 * Muestra la llaga sugerida del día (y destaca la 5.ª Llaga los viernes y a la Hora Nona 15:00)
 * con acceso directo a contemplar u orar en Cinco Llagas 3D.
 */
public class CincoLlagasWidgetProvider extends AppWidgetProvider {

    public static final String EXTRA_WOUND_INDEX = "extra_wound_index";
    public static final String EXTRA_AUTOPLAY = "extra_autoplay";

    private static final String[] WOUND_TITLES = {
            "Primera Llaga · Pie izquierdo",
            "Segunda Llaga · Pie derecho",
            "Tercera Llaga · Mano izquierda",
            "Cuarta Llaga · Mano derecha",
            "Quinta Llaga · Sagrado Costado"
    };

    private static final String[] WOUND_PROMPTS = {
            "«Señor, aparta mis pasos de todo lo que me separa de ti.»",
            "«Jesús, afirma mis pasos en tu camino y dame perseverancia.»",
            "«En tus manos abiertas encomiendo mi fragilidad y mi esperanza.»",
            "«Bendice mi vida, Señor, y haz de mis manos instrumento de tu paz.»",
            "«Corazón traspasado de Jesús, enciende en mí el fuego de tu amor.»"
    };

    private static final String[] WOUND_CITATIONS = {
            "Salmo 22, 17 · Apartarse del mal",
            "Isaías 52, 7 · Salmo 119, 105",
            "Isaías 49, 16 · Misericordia",
            "Lucas 24, 39–40 · Bendición",
            "Juan 19, 34 · Zacarías 12, 10"
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static int getDailyWoundIndex() {
        Calendar cal = Calendar.getInstance();
        int dow = cal.get(Calendar.DAY_OF_WEEK);
        int hour = cal.get(Calendar.HOUR_OF_DAY);
        if (dow == Calendar.FRIDAY || hour == 15) {
            return 4; // Quinta Llaga · Sagrado Costado
        }
        switch (dow) {
            case Calendar.MONDAY:
                return 0;
            case Calendar.TUESDAY:
                return 1;
            case Calendar.WEDNESDAY:
                return 2;
            case Calendar.THURSDAY:
            case Calendar.SUNDAY:
                return 3;
            case Calendar.SATURDAY:
            default:
                return 4;
        }
    }

    static void updateWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        Calendar cal = Calendar.getInstance();
        int dow = cal.get(Calendar.DAY_OF_WEEK);
        int hour = cal.get(Calendar.HOUR_OF_DAY);
        boolean isFriday = (dow == Calendar.FRIDAY);
        boolean isHoraNona = (hour == 15);
        boolean liturgical = isFriday || isHoraNona;
        int woundIdx = getDailyWoundIndex();

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_cinco_llagas);
        views.setInt(
                R.id.widget_root,
                "setBackgroundResource",
                liturgical ? R.drawable.widget_bg_liturgical : R.drawable.widget_bg_default
        );

        String kicker;
        if (isFriday && isHoraNona) {
            kicker = "VIERNES · HORA NONA (15:00)";
        } else if (isFriday) {
            kicker = "VIERNES DE PASIÓN · CINCO LLAGAS";
        } else if (isHoraNona) {
            kicker = "HORA NONA (15:00) · CINCO LLAGAS";
        } else {
            kicker = "CINCO LLAGAS · LLAGA DEL DÍA";
        }

        views.setTextViewText(R.id.widget_kicker, kicker);
        views.setTextViewText(R.id.widget_title, WOUND_TITLES[woundIdx]);
        views.setTextViewText(R.id.widget_jaculatoria, WOUND_PROMPTS[woundIdx]);
        views.setTextViewText(R.id.widget_citation, WOUND_CITATIONS[woundIdx]);

        // Tocar la tarjeta: abre la app directo en la llaga sugerida
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction("com.pasionistasreg.cincollagas.OPEN_WOUND_" + appWidgetId);
        openIntent.putExtra(EXTRA_WOUND_INDEX, woundIdx);
        openIntent.putExtra(EXTRA_AUTOPLAY, false);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                context,
                appWidgetId * 2,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPi);

        // Tocar "▶ Orar": abre directo en esa llaga e inicia el audio sincronizado
        Intent prayIntent = new Intent(context, MainActivity.class);
        prayIntent.setAction("com.pasionistasreg.cincollagas.PRAY_WOUND_" + appWidgetId);
        prayIntent.putExtra(EXTRA_WOUND_INDEX, woundIdx);
        prayIntent.putExtra(EXTRA_AUTOPLAY, true);
        prayIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent prayPi = PendingIntent.getActivity(
                context,
                appWidgetId * 2 + 1,
                prayIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_pray, prayPi);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
