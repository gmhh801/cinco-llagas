package com.pasionistasreg.cincollagas;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetSync")
public class WidgetSyncPlugin extends Plugin {

    @PluginMethod
    public void updatePlaybackState(PluginCall call) {
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        Integer woundObj = call.getInt("woundIndex", -1);
        int woundIndex = woundObj != null ? woundObj : -1;

        Integer activeObj = call.getInt("activeWoundIndex", -1);
        int activeWoundIndex = activeObj != null ? activeObj : -1;

        Long lastActivityObj = call.getLong("lastActivityAt", 0L);
        long lastActivityAt = lastActivityObj != null ? lastActivityObj : 0L;

        boolean smartReset24h = Boolean.TRUE.equals(call.getBoolean("smartReset24h", true));
        boolean finished = Boolean.TRUE.equals(call.getBoolean("finished", false));

        CincoLlagasPaintingWidgetProvider.saveProgressState(
                getContext(),
                activeWoundIndex,
                lastActivityAt,
                smartReset24h,
                finished
        );
        CincoLlagasMiniWidgetProvider.syncPlaybackState(getContext(), playing, woundIndex);

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }
}
