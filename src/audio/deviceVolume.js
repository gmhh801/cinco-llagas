// ==========================================================================
// Detección de volumen del dispositivo (Android Capacitor nativo + fallback Web)
// ==========================================================================
import { Capacitor, registerPlugin } from '@capacitor/core';

const NativeDeviceVolume = registerPlugin('DeviceVolume');

export function isNativeVolumeAvailable() {
  return Boolean(
    Capacitor?.isNativePlatform?.() && Capacitor?.isPluginAvailable?.('DeviceVolume')
  );
}

/**
 * Consulta el volumen actual de multimedia.
 * - En Android (Capacitor): lee AudioManager.STREAM_MUSIC y su estado de silencio.
 * - En Web/PWA: comprueba si el elemento de audio está silenciado o en volumen 0.
 */
export async function getDeviceVolume(audioEl = null) {
  if (isNativeVolumeAvailable()) {
    try {
      const res = await NativeDeviceVolume.getVolume();
      return {
        available: Boolean(res?.available),
        muted: Boolean(res?.muted || (typeof res?.volume === 'number' && res.volume <= 0)),
        volume: typeof res?.volume === 'number' ? res.volume : 1,
        maxVolume: typeof res?.maxVolume === 'number' ? res.maxVolume : 1,
        percent: typeof res?.percent === 'number' ? res.percent : 1,
        source: 'native',
      };
    } catch {
      // Continuar al fallback web
    }
  }

  const webMuted = Boolean(audioEl && (audioEl.muted || audioEl.volume === 0));
  return {
    available: false,
    muted: webMuted,
    volume: audioEl ? audioEl.volume : 1,
    maxVolume: 1,
    percent: audioEl ? audioEl.volume : 1,
    source: 'web',
  };
}

/**
 * Abre el control deslizante nativo de volumen multimedia en Android (si está disponible).
 */
export async function openDeviceVolumePanel() {
  if (!isNativeVolumeAvailable()) return false;
  try {
    await NativeDeviceVolume.openVolumePanel();
    return true;
  } catch {
    return false;
  }
}

/**
 * Suscribe un callback a los cambios de volumen del dispositivo (y de los elementos HTMLAudio).
 */
export function subscribeDeviceVolume(callback, audioElements = []) {
  const cleanups = [];

  if (isNativeVolumeAvailable()) {
    const handlePromise = NativeDeviceVolume.addListener('volumeChange', (res) => {
      callback({
        available: Boolean(res?.available),
        muted: Boolean(res?.muted || (typeof res?.volume === 'number' && res.volume <= 0)),
        volume: typeof res?.volume === 'number' ? res.volume : 1,
        maxVolume: typeof res?.maxVolume === 'number' ? res.maxVolume : 1,
        percent: typeof res?.percent === 'number' ? res.percent : 1,
        source: 'native',
      });
    });
    cleanups.push(() => {
      Promise.resolve(handlePromise)
        .then((h) => h?.remove?.())
        .catch(() => {});
    });
  }

  audioElements.forEach((audio) => {
    if (!audio?.addEventListener) return;
    const onVol = () => {
      if (isNativeVolumeAvailable()) return;
      callback({
        available: false,
        muted: Boolean(audio.muted || audio.volume === 0),
        volume: audio.volume,
        maxVolume: 1,
        percent: audio.volume,
        source: 'web',
      });
    };
    audio.addEventListener('volumechange', onVol);
    cleanups.push(() => audio.removeEventListener('volumechange', onVol));
  });

  return () => cleanups.forEach((fn) => fn());
}
