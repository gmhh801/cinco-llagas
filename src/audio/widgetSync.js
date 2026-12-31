// ==========================================================================
// Sincronización en vivo del estado de contemplación con los Widgets de Android
// (Widget simbólico de 5 elementos + Widget pictórico de Velázquez)
// ==========================================================================
import { Capacitor, registerPlugin } from '@capacitor/core';

const NativeWidgetSync = registerPlugin('WidgetSync');

let lastSentKey = '';

export function isWidgetSyncAvailable() {
  return Boolean(
    Capacitor?.isNativePlatform?.() && Capacitor?.isPluginAvailable?.('WidgetSync')
  );
}

/**
 * Envía a los widgets nativos el estado de reproducción y el progreso de hoy.
 */
export function syncMiniWidgetState({
  playing = false,
  woundIndex = -1,
  activeWoundIndex = -1,
  lastActivityAt = 0,
  smartReset24h = true,
  finished = false,
} = {}) {
  if (!isWidgetSyncAvailable()) return;
  const normalizedPlaying = Boolean(playing);
  const normalizedWound =
    normalizedPlaying && typeof woundIndex === 'number' && woundIndex >= 0 && woundIndex <= 4
      ? woundIndex
      : -1;
  const normalizedActive =
    typeof activeWoundIndex === 'number' && activeWoundIndex >= 0 && activeWoundIndex <= 4
      ? activeWoundIndex
      : -1;
  const ts = typeof lastActivityAt === 'number' && lastActivityAt > 0 ? Math.floor(lastActivityAt) : 0;
  const reset24 = Boolean(smartReset24h);
  const isDone = Boolean(finished);

  const key = `${normalizedPlaying ? 1 : 0}:${normalizedWound}:${normalizedActive}:${ts}:${reset24 ? 1 : 0}:${isDone ? 1 : 0}`;
  if (key === lastSentKey) return;
  lastSentKey = key;

  NativeWidgetSync.updatePlaybackState({
    playing: normalizedPlaying,
    woundIndex: normalizedWound,
    activeWoundIndex: normalizedActive,
    lastActivityAt: ts,
    smartReset24h: reset24,
    finished: isDone,
  }).catch(() => {});
}
