package com.pasionistasreg.cincollagas;

import android.app.Activity;
import android.content.Context;
import android.database.ContentObserver;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DeviceVolume")
public class DeviceVolumePlugin extends Plugin {

    private ContentObserver volumeObserver;
    private int lastVolume = -1;
    private boolean lastMuted = false;

    private JSObject readVolumeState() {
        JSObject ret = new JSObject();
        Context ctx = getContext();
        if (ctx == null) {
            ret.put("available", false);
            ret.put("volume", 1);
            ret.put("maxVolume", 1);
            ret.put("percent", 1.0);
            ret.put("muted", false);
            return ret;
        }

        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            ret.put("available", false);
            ret.put("volume", 1);
            ret.put("maxVolume", 1);
            ret.put("percent", 1.0);
            ret.put("muted", false);
            return ret;
        }

        int volume = am.getStreamVolume(AudioManager.STREAM_MUSIC);
        int maxVolume = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
        boolean streamMuted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                && am.isStreamMute(AudioManager.STREAM_MUSIC);
        boolean muted = volume <= 0 || streamMuted;
        double percent = (double) volume / (double) maxVolume;

        ret.put("available", true);
        ret.put("volume", volume);
        ret.put("maxVolume", maxVolume);
        ret.put("percent", percent);
        ret.put("muted", muted);
        return ret;
    }

    private void emitIfChanged(boolean force) {
        JSObject state = readVolumeState();
        int vol = state.optInt("volume", -1);
        boolean muted = state.optBoolean("muted", false);
        if (force || vol != lastVolume || muted != lastMuted) {
            lastVolume = vol;
            lastMuted = muted;
            notifyListeners("volumeChange", state);
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        registerVolumeObserver();
        emitIfChanged(false);
    }

    @Override
    protected void handleOnPause() {
        unregisterVolumeObserver();
        super.handleOnPause();
    }

    @Override
    protected void handleOnDestroy() {
        unregisterVolumeObserver();
        super.handleOnDestroy();
    }

    private void registerVolumeObserver() {
        Context ctx = getContext();
        if (ctx == null || volumeObserver != null) {
            return;
        }
        JSObject initial = readVolumeState();
        lastVolume = initial.optInt("volume", -1);
        lastMuted = initial.optBoolean("muted", false);

        volumeObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
            @Override
            public void onChange(boolean selfChange) {
                super.onChange(selfChange);
                emitIfChanged(false);
            }
        };
        try {
            ctx.getContentResolver().registerContentObserver(
                    Settings.System.CONTENT_URI,
                    true,
                    volumeObserver
            );
        } catch (Exception ignored) {
            volumeObserver = null;
        }
    }

    private void unregisterVolumeObserver() {
        if (volumeObserver == null) {
            return;
        }
        Context ctx = getContext();
        if (ctx != null) {
            try {
                ctx.getContentResolver().unregisterContentObserver(volumeObserver);
            } catch (Exception ignored) {
            }
        }
        volumeObserver = null;
    }

    @PluginMethod
    public void getVolume(PluginCall call) {
        call.resolve(readVolumeState());
    }

    @PluginMethod
    public void openVolumePanel(PluginCall call) {
        Activity activity = getActivity();
        Context ctx = getContext();
        if (ctx != null) {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                Runnable showUi = () -> {
                    try {
                        am.adjustStreamVolume(
                                AudioManager.STREAM_MUSIC,
                                AudioManager.ADJUST_SAME,
                                AudioManager.FLAG_SHOW_UI
                        );
                    } catch (Exception ignored) {
                    }
                };
                if (activity != null) {
                    activity.runOnUiThread(showUi);
                } else {
                    showUi.run();
                }
            }
        }
        call.resolve(readVolumeState());
    }
}
