package com.pasionistasreg.cincollagas;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Servicio en primer plano (mediaPlayback) ligero y silencioso que mantiene viva
 * la reproducción de la Corona de las Cinco Llagas al minimizar o apagar la pantalla,
 * impidiendo que Android / Samsung One UI congele el proceso de audio.
 */
public class PrayerPlaybackService extends Service {

    public static final String CHANNEL_ID = "cinco_llagas_playback";
    public static final int NOTIFICATION_ID = 5001;

    public static final String ACTION_START_OR_UPDATE = "com.pasionistasreg.cincollagas.ACTION_PLAYBACK_UPDATE";
    public static final String ACTION_STOP = "com.pasionistasreg.cincollagas.ACTION_PLAYBACK_STOP";
    public static final String ACTION_PAUSE_FROM_NOTIF = "com.pasionistasreg.cincollagas.ACTION_PAUSE_FROM_NOTIF";
    public static final String EXTRA_WOUND_INDEX = "wound_index";

    private static final String[] WOUND_LABELS = {
            "Primera Llaga · Pie izquierdo",
            "Segunda Llaga · Pie derecho",
            "Tercera Llaga · Mano izquierda",
            "Cuarta Llaga · Mano derecha",
            "Quinta Llaga · Sagrado Costado"
    };

    private PowerManager.WakeLock wakeLock;

    public static void syncService(Context context, boolean playing, int woundIndex) {
        if (context == null) return;
        Context appCtx = context.getApplicationContext();
        try {
            if (playing) {
                Intent intent = new Intent(appCtx, PrayerPlaybackService.class);
                intent.setAction(ACTION_START_OR_UPDATE);
                intent.putExtra(EXTRA_WOUND_INDEX, woundIndex);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    appCtx.startForegroundService(intent);
                } else {
                    appCtx.startService(intent);
                }
            } else {
                Intent stopIntent = new Intent(appCtx, PrayerPlaybackService.class);
                appCtx.stopService(stopIntent);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
        acquireWakeLock();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START_OR_UPDATE;

        if (ACTION_PAUSE_FROM_NOTIF.equals(action)) {
            MainActivity.dispatchPauseToWeb();
            CincoLlagasMiniWidgetProvider.syncPlaybackState(getApplicationContext(), false, -1);
            stopSelfCleanly();
            return START_NOT_STICKY;
        }

        if (ACTION_STOP.equals(action)) {
            stopSelfCleanly();
            return START_NOT_STICKY;
        }

        int woundIndex = intent != null ? intent.getIntExtra(EXTRA_WOUND_INDEX, -1) : -1;
        Notification notification = buildNotification(woundIndex);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception ignored) {
            stopSelfCleanly();
        }

        return START_NOT_STICKY;
    }

    private Notification buildNotification(int woundIndex) {
        String contentText = (woundIndex >= 0 && woundIndex < WOUND_LABELS.length)
                ? WOUND_LABELS[woundIndex]
                : "Corona de las Cinco Llagas en curso";

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setAction(Intent.ACTION_MAIN);
        openIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                this,
                5010,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent pauseIntent = new Intent(this, PrayerPlaybackService.class);
        pauseIntent.setAction(ACTION_PAUSE_FROM_NOTIF);
        PendingIntent pausePi = PendingIntent.getService(
                this,
                5011,
                pauseIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_wound_symbol_daily)
                .setContentTitle("Cinco Llagas · Contemplación")
                .setContentText(contentText)
                .setContentIntent(openPi)
                .setOngoing(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .addAction(0, "Pausar", pausePi)
                .build();
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Reproducción contemplativa",
                    NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Mantiene activa la oración de las Cinco Llagas en segundo plano.");
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private void acquireWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && wakeLock == null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "cincoLlagas:prayerAudio");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire(45 * 60 * 1000L); // máx. 45 min por seguridad
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {
        }
        wakeLock = null;
    }

    private void stopSelfCleanly() {
        releaseWakeLock();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        releaseWakeLock();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
