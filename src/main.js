import './styles.css';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import {
  LLAGAS_PROFUNDIZACION,
  CORONA_META,
  buildCincoLlagasScript,
} from './data/cincoLlagasData.js';
import {
  MeditationEngine,
  playSoftChime,
  playHeartbeatPulse,
} from './audio/meditationEngine.js';
import {
  isNativeVolumeAvailable,
  getDeviceVolume,
  openDeviceVolumePanel,
  subscribeDeviceVolume,
} from './audio/deviceVolume.js';
import { syncMiniWidgetState } from './audio/widgetSync.js';
import { CrucifixScene } from './scene/crucifixScene.js';
import {
  saveCustomGlb,
  loadCustomGlb,
  clearCustomGlb,
  saveWoundCalibration,
  loadWoundCalibration,
  clearWoundCalibration,
} from './storage/modelStore.js';

// ==========================================================================
// Estado persistente de preferencias (v3: Nivel Esencial + Giroscopio + Háptico por defecto)
// ==========================================================================
const PREFS_KEY = 'cl3d_prefs_v4';
const BEADS_KEY = 'cl3d_beads_v1';
const PROGRESS_KEY = 'cl3d_progress_v1';
const SMART_RESET_MS = 24 * 60 * 60 * 1000;

const SPEED_LIST = [0.85, 1.0, 1.15];
const AMBIENT_LABELS = {
  none: 'Silencio',
  capilla: 'Capilla',
  vigilia: 'Vigilia',
  lluvia: 'Lluvia',
};
const AMBIENT_ORDER = ['none', 'capilla', 'vigilia', 'lluvia'];

const UI_LEVEL_ORDER = ['esencial', 'oracion', 'profundo'];
const UI_LEVEL_LABELS = {
  esencial: 'Esencial',
  oracion: 'Oración',
  profundo: 'Profundo',
};

const UI_LEVEL_NOTES = {
  esencial:
    'Esencial (predeterminado): solo el Crucificado 3D y el botón translúcido de Play/Pausa, sin texto.',
  oracion:
    'Oración: muestra el texto de la oración actual, las cuentas interactivas y el selector superior de las 5 Llagas.',
  profundo:
    'Profundo: interfaz completa con profundización bíblica, citas de San Pablo de la Cruz, Modo Libre y Modo Oratorio.',
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return {
      uiLevel: 'esencial', // 'esencial' | 'oracion' | 'profundo'
      variante: 'tradicional',
      dia: 'dia1',
      silencioSec: 0,
      ambient: 'capilla',
      rate: 1.0,
      chime: true,
      haptic: true,
      gyro: true,
      bloodMode: 'auto', // 'auto' (Viernes o Hora Nona 15h) | 'always' | 'off'
      smartReset24h: true,
      ...(raw ? JSON.parse(raw) : {}),
    };
  } catch {
    return {
      uiLevel: 'esencial',
      variante: 'tradicional',
      dia: 'dia1',
      silencioSec: 0,
      ambient: 'capilla',
      rate: 1.0,
      chime: true,
      haptic: true,
      gyro: true,
      bloodMode: 'auto',
      smartReset24h: true,
    };
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return {
      stepIndex: 0,
      woundIndex: -1,
      lastActivityAt: 0,
      finished: false,
      ...(raw ? JSON.parse(raw) : {}),
    };
  } catch {
    return { stepIndex: 0, woundIndex: -1, lastActivityAt: 0, finished: false };
  }
}

function saveProgress(p) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {}
}

function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {}
}

function loadBeads() {
  try {
    const raw = localStorage.getItem(BEADS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveBeads(map) {
  try {
    localStorage.setItem(BEADS_KEY, JSON.stringify(map));
  } catch {}
}

function isLiturgicalBloodTime(date = new Date()) {
  const isFriday = date.getDay() === 5;
  const isHoraNona = date.getHours() === 15; // 15:00–15:59
  return { isFriday, isHoraNona, active: isFriday || isHoraNona };
}

function shouldShowBlood(mode) {
  if (mode === 'always') return true;
  if (mode === 'off') return false;
  return isLiturgicalBloodTime().active;
}

// ==========================================================================
// Referencias del DOM
// ==========================================================================
const el = {
  splashScreen: document.getElementById('splash-screen'),
  sceneCanvas: document.getElementById('scene-canvas'),
  tabCorona: document.getElementById('tab-corona'),
  tabLibre: document.getElementById('tab-libre'),
  btnEssentialFree: document.getElementById('btn-essential-free'),
  btnOratorio: document.getElementById('btn-oratorio'),
  btnExitOratorio: document.getElementById('btn-exit-oratorio'),
  btnSettings: document.getElementById('btn-settings'),
  woundRail: document.getElementById('wound-rail'),

  // Nivel Esencial (Play/Pausa translúcido + anillo de 5 Glorias + silencio + botones ↺ y ⏭)
  essentialDock: document.getElementById('essential-dock'),
  btnRestartEssential: document.getElementById('btn-restart-essential'),
  btnPlayEssential: document.getElementById('btn-play-essential'),
  btnNextEssential: document.getElementById('btn-next-essential'),
  essentialBeadsSvg: document.getElementById('essential-beads-svg'),
  essentialSilenceSvg: document.getElementById('essential-silence-svg'),
  essentialSilenceCircle: document.getElementById('essential-silence-circle'),

  // Mini-tutorial bajo demanda
  tutorialBanner: document.getElementById('tutorial-banner'),
  tutorialStepBadge: document.getElementById('tutorial-step-badge'),
  tutorialTitle: document.getElementById('tutorial-title'),
  tutorialBody: document.getElementById('tutorial-body'),
  btnTutorialNext: document.getElementById('btn-tutorial-next'),
  btnTutorialSkip: document.getElementById('btn-tutorial-skip'),

  // Corona guiada (Niveles Oración y Profundo)
  panelCorona: document.getElementById('panel-corona'),
  coronaPrayerCard: document.getElementById('corona-prayer-card'),
  stepKicker: document.getElementById('step-kicker'),
  stepTitle: document.getElementById('step-title'),
  stepText: document.getElementById('step-text'),
  btnOpenDepth: document.getElementById('btn-open-depth'),
  btnKissWound: document.getElementById('btn-kiss-wound'),
  beadsRow: document.getElementById('beads-row'),
  beadsLabel: document.getElementById('beads-label'),
  beadsDots: document.getElementById('beads-dots'),
  btnSpeed: document.getElementById('btn-speed'),
  btnAmbientQuick: document.getElementById('btn-ambient-quick'),
  btnPrev: document.getElementById('btn-prev'),
  btnPlay: document.getElementById('btn-play'),
  btnNext: document.getElementById('btn-next'),
  progressCounter: document.getElementById('progress-counter'),

  // Silencio contemplativo
  silenceOverlay: document.getElementById('silence-overlay'),
  silenceProgress: document.getElementById('silence-progress-circle'),
  silenceSeconds: document.getElementById('silence-seconds'),
  silencePrompt: document.getElementById('silence-prompt'),
  silenceQuote: document.getElementById('silence-quote'),
  btnSkipSilence: document.getElementById('btn-skip-silence'),

  // Contemplación libre (Nivel Profundo)
  panelLibre: document.getElementById('panel-libre'),
  libreKicker: document.getElementById('libre-kicker'),
  libreTitle: document.getElementById('libre-title'),
  libreContent: document.getElementById('libre-content'),
  btnLibreListen: document.getElementById('btn-libre-listen'),
  btnLibreAmbient: document.getElementById('btn-libre-ambient'),

  // Calibración de precisión X, Y
  calibBanner: document.getElementById('calibration-banner'),
  calibStepLabel: document.getElementById('calibration-step-label'),
  calibCoords: document.getElementById('calibration-coords'),
  calibWounds: document.getElementById('calibration-wounds'),
  calibPad: document.getElementById('calibration-pad'),
  btnCalibFocus: document.getElementById('btn-calib-focus'),
  btnCalibStep: document.getElementById('btn-calib-step'),
  btnCalibBlood: document.getElementById('btn-calib-blood'),
  btnCalibResetOne: document.getElementById('btn-calib-reset-one'),
  btnCalibSkip: document.getElementById('btn-calib-skip'),
  btnCalibDone: document.getElementById('btn-calib-done'),

  // Modales
  depthSheet: document.getElementById('depth-sheet'),
  depthKicker: document.getElementById('depth-kicker'),
  depthTitle: document.getElementById('depth-title'),
  depthBody: document.getElementById('depth-body'),

  settingsSheet: document.getElementById('settings-sheet'),
  creditsSheet: document.getElementById('credits-sheet'),
  advancedSheet: document.getElementById('advanced-sheet'),
  btnOpenCredits: document.getElementById('btn-open-credits'),
  btnOpenAdvanced: document.getElementById('btn-open-advanced'),
  optUiLevel: document.getElementById('opt-ui-level'),
  optUiLevelSlider: document.getElementById('opt-ui-level-slider'),
  uiLevelBadge: document.getElementById('ui-level-badge'),
  uiLevelNote: document.getElementById('ui-level-note'),
  optVariante: document.getElementById('opt-variante'),
  optDia: document.getElementById('opt-dia'),
  optSilencio: document.getElementById('opt-silencio'),
  optAmbient: document.getElementById('opt-ambient'),
  optBlood: document.getElementById('opt-blood'),
  bloodStatusNote: document.getElementById('blood-status-note'),
  optGyro: document.getElementById('opt-gyro'),
  optHaptic: document.getElementById('opt-haptic'),
  optChime: document.getElementById('opt-chime'),
  optSmartReset: document.getElementById('opt-smart-reset'),
  btnReplayTutorial: document.getElementById('btn-replay-tutorial'),
  modelStatusText: document.getElementById('model-status-text'),
  inputGlbFile: document.getElementById('input-glb-file'),
  btnCalibrateWounds: document.getElementById('btn-calibrate-wounds'),
  btnRestoreCross: document.getElementById('btn-restore-cross'),
  btnResetBeads: document.getElementById('btn-reset-beads'),

  widgetChoiceSheet: document.getElementById('widget-choice-sheet'),
  widgetChoiceKicker: document.getElementById('widget-choice-kicker'),
  widgetChoiceTitle: document.getElementById('widget-choice-title'),
  widgetChoiceDesc: document.getElementById('widget-choice-desc'),
  btnWidgetMeditateWound: document.getElementById('btn-widget-meditate-wound'),
  btnWidgetStartFull: document.getElementById('btn-widget-start-full'),

  restartConfirmSheet: document.getElementById('restart-confirm-sheet'),
  btnRestartCancel: document.getElementById('btn-restart-cancel'),
  btnRestartConfirm: document.getElementById('btn-restart-confirm'),

  volumeAlert: document.getElementById('volume-alert'),
  btnVolumeAlertAction: document.getElementById('btn-volume-alert-action'),
  volumeAlertText: document.getElementById('volume-alert-text'),
  btnVolumeAlertClose: document.getElementById('btn-volume-alert-close'),

  toast: document.getElementById('toast'),
};

// ==========================================================================
// Estado en memoria y háptico contemplativo nativo
// ==========================================================================
const prefs = loadPrefs();
let beadMap = loadBeads();
let sessionProgress = loadProgress();
let pendingWidgetWound = -1;
let appMode = 'corona'; // 'corona' | 'libre'
let essentialFreeCamera = false;
let activeLibreWound = -1;
let calibrationIdx = -1;
let calibStepFine = true; // true = 0.003 (Fino) | false = 0.010 (Normal)
let calibBloodPreview = true;
let tutorialStep = -1;
let freeAudioEl = new Audio();
let toastTimer = null;
let volumeAlertTimer = null;
let volumeDismissedManually = false;
let lastKnownMuted = false;
let wasEngineActive = false;

// Control de cortinilla de inicio sin bloquear la experiencia
let splashDismissed = false;
let modelReadyFlag = false;
let minSplashDone = false;

function triggerHaptic(kind = 'bead') {
  if (!prefs.haptic) return;
  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
  if (isNative) {
    try {
      if (kind === 'light') {
        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      } else if (kind === 'double') {
        Haptics.vibrate({ duration: 32 }).catch(() => {});
        setTimeout(() => {
          Haptics.vibrate({ duration: 52 }).catch(() => {});
        }, 95);
      } else if (kind === 'finish') {
        Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      } else {
        Haptics.vibrate({ duration: 38 }).catch(() => {});
      }
      return;
    } catch {}
  }
  try {
    const pattern =
      kind === 'double'
        ? [28, 70, 44]
        : kind === 'finish'
          ? [30, 80, 30, 80, 50]
          : kind === 'light'
            ? 15
            : 28;
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}

function showToast(msg, ms = 2600) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, ms);
}

function hideVolumeAlert() {
  clearTimeout(volumeAlertTimer);
  volumeAlertTimer = null;
  if (el.volumeAlert) {
    el.volumeAlert.hidden = true;
    el.volumeAlert.classList.remove('is-pulse');
  }
}

function showVolumeAlert({ autoHideMs = 0, pulse = true } = {}) {
  if (!el.volumeAlert) return;
  el.volumeAlertText.textContent = isNativeVolumeAvailable()
    ? 'Sin volumen · Toca para subir'
    : 'Audio silenciado · Sube el volumen';
  el.volumeAlert.hidden = false;
  if (pulse) {
    el.volumeAlert.classList.remove('is-pulse');
    void el.volumeAlert.offsetWidth;
    el.volumeAlert.classList.add('is-pulse');
  }
  clearTimeout(volumeAlertTimer);
  volumeAlertTimer = null;
  if (autoHideMs > 0) {
    volumeAlertTimer = setTimeout(() => {
      hideVolumeAlert();
    }, autoHideMs);
  }
}

async function checkVolumeNotice({ onPlaybackStart = false, autoHideMs = 0, audioEl = engine.audioEl } = {}) {
  const info = await getDeviceVolume(audioEl);
  lastKnownMuted = info.muted;
  if (info.muted) {
    if (onPlaybackStart) {
      volumeDismissedManually = false;
    }
    if (!volumeDismissedManually) {
      showVolumeAlert({ autoHideMs, pulse: true });
      if (onPlaybackStart) triggerHaptic('light');
    }
  } else {
    volumeDismissedManually = false;
    hideVolumeAlert();
  }
}

function dismissSplash(force = false) {
  if (splashDismissed) return;
  if (!force && (!modelReadyFlag || !minSplashDone)) return;
  splashDismissed = true;
  el.splashScreen.classList.add('is-leaving');
  setTimeout(() => {
    el.splashScreen.hidden = true;
    if (isNativeVolumeAvailable()) {
      checkVolumeNotice({ onPlaybackStart: false, autoHideMs: 6500 });
    }
  }, 520);
}

// ==========================================================================
// Nivel de interfaz modular (Esencial · Oración · Profundo)
// ==========================================================================
function pushWidgetSyncState({ playing = null, woundIndex = null } = {}) {
  const isPlaying =
    playing !== null
      ? Boolean(playing)
      : engine.state === 'playing' || engine.state === 'silence' || (!freeAudioEl.paused && !freeAudioEl.ended);
  const curStep = engine.getCurrentStep();
  const liveWound =
    woundIndex !== null
      ? woundIndex
      : isPlaying && typeof curStep?.woundIndex === 'number'
        ? curStep.woundIndex
        : -1;
  syncMiniWidgetState({
    playing: isPlaying,
    woundIndex: liveWound,
    activeWoundIndex: sessionProgress.finished ? -1 : sessionProgress.woundIndex,
    lastActivityAt: sessionProgress.lastActivityAt,
    smartReset24h: Boolean(prefs.smartReset24h),
    finished: Boolean(sessionProgress.finished),
  });
}

function recordSessionActivity(step, index, { finished = false } = {}) {
  const wIdx = typeof step?.woundIndex === 'number' ? step.woundIndex : -1;
  sessionProgress = {
    stepIndex: Math.max(0, index || 0),
    woundIndex: wIdx >= 0 ? wIdx : sessionProgress.woundIndex,
    lastActivityAt: Date.now(),
    finished: Boolean(finished),
  };
  if (index === 0 && !finished) {
    sessionProgress.woundIndex = -1;
  }
  saveProgress(sessionProgress);
}

function applySmart24hResetIfExpired() {
  if (!prefs.smartReset24h) return false;
  if (!sessionProgress.lastActivityAt || sessionProgress.finished) return false;
  const elapsed = Date.now() - sessionProgress.lastActivityAt;
  if (elapsed < SMART_RESET_MS) return false;

  beadMap = {};
  saveBeads(beadMap);
  sessionProgress = { stepIndex: 0, woundIndex: -1, lastActivityAt: 0, finished: false };
  saveProgress(sessionProgress);
  return true;
}

function setEssentialFreeCamera(enabled, { refocus = true } = {}) {
  essentialFreeCamera = Boolean(enabled);
  scene3D.setFreeExploreMode(essentialFreeCamera);
  if (el.btnEssentialFree) {
    el.btnEssentialFree.classList.toggle('is-active', essentialFreeCamera);
    el.btnEssentialFree.setAttribute('aria-pressed', String(essentialFreeCamera));
    el.btnEssentialFree.title = essentialFreeCamera
      ? 'Salir de modo libre y volver al enfoque guiado'
      : 'Centrar modelo y activar modo libre';
  }
  if (essentialFreeCamera) {
    scene3D.focusTarget('intro', { duration: 1.05 });
  } else if (refocus) {
    const cur = engine.getCurrentStep();
    scene3D.focusTarget(cur?.cameraTarget || 'intro', { duration: 1.15 });
  }
}

function applyUiLevel(level) {
  const valid = ['esencial', 'oracion', 'profundo'].includes(level) ? level : 'esencial';
  prefs.uiLevel = valid;
  document.documentElement.dataset.uiLevel = valid;
  scene3D.setCompactFraming(valid === 'esencial');

  if (valid !== 'esencial' && essentialFreeCamera) {
    setEssentialFreeCamera(false, { refocus: false });
  }

  // Si baja desde Profundo mientras estaba en Modo Libre, volver a Corona
  if (valid !== 'profundo' && appMode === 'libre') {
    setMode('corona');
  }
  if (valid !== 'profundo' && document.body.classList.contains('is-oratorio')) {
    document.body.classList.remove('is-oratorio');
    el.btnExitOratorio.hidden = true;
  }

  // Ocultar tarjeta de texto de silencio si pasa a Esencial
  if (valid === 'esencial') {
    el.silenceOverlay.hidden = true;
  }
}

// ==========================================================================
// Inicializar Escena 3D y Motor de Meditación
// ==========================================================================
const scene3D = new CrucifixScene(el.sceneCanvas, {
  onModelReady() {
    modelReadyFlag = true;
    dismissSplash(false);
    consumePendingWidgetLaunch();
  },
  onWoundTap(woundIndex) {
    triggerHaptic('double');
    playHeartbeatPulse();
    if (prefs.uiLevel === 'esencial' && essentialFreeCamera) {
      const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
      if (llaga) {
        scene3D.focusTarget(llaga.id, { duration: 1.2 });
      }
      return;
    }
    if (prefs.uiLevel === 'profundo' && appMode === 'libre') {
      selectLibreWound(woundIndex);
      return;
    }
    const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
    if (!llaga) return;
    const cur = engine.getCurrentStep();
    if (cur && cur.woundIndex === woundIndex) {
      if (prefs.uiLevel !== 'esencial') {
        showToast(`${llaga.numero} · ${llaga.jaculatoriaSilencio}`, 3000);
      }
    } else {
      const targetStepIdx = engine.steps.findIndex((s) => s.id === `llaga-${woundIndex + 1}-oracion`);
      if (targetStepIdx >= 0) {
        engine.jumpTo(targetStepIdx);
        if (prefs.uiLevel !== 'esencial') {
          showToast(`Contemplando ${llaga.numero}`, 2200);
        }
      }
    }
  },
  onCalibrationPlaced(woundIndex) {
    triggerHaptic('light');
    const cal = scene3D.getWoundCalibration();
    saveWoundCalibration(cal);
    updateCalibrationCoords();
    const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
    showToast(`${llaga.numero} reubicada · afina con las flechas X, Y`, 1700);
  },
});

const engine = new MeditationEngine({
  onStepChange(step, index, total) {
    renderCoronaStep(step, index, total);
    if (appMode === 'corona' && step) {
      if (!essentialFreeCamera) {
        scene3D.focusTarget(step.cameraTarget, { duration: 1.65 });
      }
      highlightRail(step.cameraTarget);
    }
    const isPlaying = engine.state === 'playing' || engine.state === 'silence';
    if (isPlaying || index > 0) {
      recordSessionActivity(step, index, { finished: false });
    }
    pushWidgetSyncState({
      playing: isPlaying,
      woundIndex: isPlaying && typeof step?.woundIndex === 'number' ? step.woundIndex : -1,
    });
  },
  onBeadComplete(beadId, step) {
    beadMap[beadId] = true;
    saveBeads(beadMap);
    if (step?.beadKind === 'avemaria' || step?.beadKind === 'cierre') {
      triggerHaptic('double');
    } else {
      triggerHaptic('bead');
    }
    if (typeof step?.woundIndex === 'number' && step.woundIndex >= 0) {
      scene3D.triggerWoundPulse(step.woundIndex);
    }
    renderBeadsForStep(engine.getCurrentStep());
  },
  onStepNavigate(direction, fromStep, toStep) {
    let changed = false;
    if (direction === 'next') {
      if (fromStep?.beadId) {
        beadMap[fromStep.beadId] = true;
        changed = true;
        triggerHaptic(fromStep.beadKind === 'avemaria' || fromStep.beadKind === 'cierre' ? 'double' : 'bead');
        if (typeof fromStep.woundIndex === 'number' && fromStep.woundIndex >= 0) {
          scene3D.triggerWoundPulse(fromStep.woundIndex);
        }
      }
    } else if (direction === 'prev') {
      if (fromStep?.beadId && beadMap[fromStep.beadId]) {
        delete beadMap[fromStep.beadId];
        changed = true;
      }
      if (toStep?.beadId && beadMap[toStep.beadId]) {
        delete beadMap[toStep.beadId];
        changed = true;
      }
      if (changed) {
        triggerHaptic('light');
      }
    }
    if (changed) {
      saveBeads(beadMap);
    }
  },
  onStateChange(state) {
    const active = state === 'playing' || state === 'silence';
    el.btnPlay.classList.toggle('is-playing', active);
    el.btnPlay.setAttribute('aria-pressed', String(active));
    el.btnPlayEssential.classList.toggle('is-playing', active);
    el.btnPlayEssential.setAttribute('aria-pressed', String(active));
    el.btnRestartEssential.classList.toggle('is-playing', active);
    el.btnNextEssential.classList.toggle('is-playing', active);
    el.essentialBeadsSvg.classList.toggle('is-playing', active);
    scene3D.setBreathing(active || appMode === 'libre');
    if (state === 'playing' && !wasEngineActive) {
      checkVolumeNotice({ onPlaybackStart: true, autoHideMs: 0 });
    } else if (!active && !volumeAlertTimer) {
      hideVolumeAlert();
    }
    wasEngineActive = active;

    const curStep = engine.getCurrentStep();
    if (active) {
      recordSessionActivity(curStep, engine.index, { finished: false });
    }
    pushWidgetSyncState({
      playing: active,
      woundIndex: active && typeof curStep?.woundIndex === 'number' ? curStep.woundIndex : -1,
    });
  },
  onSilenceTick(info) {
    if (!info) {
      el.silenceOverlay.hidden = true;
      el.essentialSilenceSvg.classList.remove('is-visible');
      el.essentialBeadsSvg.classList.remove('is-obscured');
      return;
    }
    const ratio = Math.max(0, info.remaining / Math.max(1, info.total));
    if (prefs.uiLevel === 'esencial') {
      // Nivel Esencial: línea dorada perimetral alrededor del círculo disminuyendo hasta 0
      el.silenceOverlay.hidden = true;
      el.essentialBeadsSvg.classList.add('is-obscured');
      el.essentialSilenceSvg.classList.add('is-visible');
      const essentialCirc = 219.91;
      el.essentialSilenceCircle.style.strokeDashoffset = String(essentialCirc * (1 - ratio));
      return;
    }
    el.essentialSilenceSvg.classList.remove('is-visible');
    el.essentialBeadsSvg.classList.remove('is-obscured');
    el.silenceOverlay.hidden = false;
    el.silenceSeconds.textContent = String(info.remaining);
    el.silencePrompt.textContent = info.prompt || '';
    el.silenceQuote.textContent = info.quote ? `${info.quote} (${info.quoteRef})` : '';
    const circumference = 276.46;
    el.silenceProgress.style.strokeDashoffset = String(circumference * (1 - ratio));
  },
  onFinished() {
    triggerHaptic('finish');
    sessionProgress = {
      stepIndex: 0,
      woundIndex: -1,
      lastActivityAt: Date.now(),
      finished: true,
    };
    saveProgress(sessionProgress);
    pushWidgetSyncState({ playing: false, woundIndex: -1 });
    if (prefs.uiLevel !== 'esencial') {
      showToast('Corona de las Cinco Llagas concluida. Que la Pasión de Jesús esté siempre en tu corazón.', 4200);
    }
  },
});

// ==========================================================================
// Enlace directo desde los Widgets de Android (Llaga del día, Pictórico o Rostro dominical)
// ==========================================================================
function openWidgetChoiceDialog(woundIndex, isResumeWound = false) {
  const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
  if (!llaga) return;
  pendingWidgetWound = woundIndex;
  el.widgetChoiceKicker.textContent = `${llaga.numero} · ${llaga.tituloCorto}`;
  el.widgetChoiceTitle.textContent = isResumeWound ? '¿Continuar tu oración?' : '¿Cómo deseas orar?';
  el.widgetChoiceDesc.textContent = isResumeWound
    ? 'Puedes retomar directamente esta llaga o empezar la Corona completa desde el principio.'
    : 'Puedes meditar directamente la llaga recomendada de hoy o comenzar toda la Corona.';
  el.btnWidgetMeditateWound.textContent = isResumeWound
    ? `Continuar ${llaga.numero.toLowerCase()}`
    : 'Meditar esta llaga';
  openSheet('widget-choice-sheet');
}

function handleWidgetLaunch(detail) {
  if (!detail) return;

  // Domingo (Rostro de Velázquez): entra directamente en contemplación libre
  if (detail.freeMode) {
    if (prefs.uiLevel === 'profundo') {
      setMode('libre');
      selectLibreWound(-1);
    } else if (prefs.uiLevel === 'esencial') {
      setEssentialFreeCamera(true);
    } else {
      scene3D.focusTarget('intro', { duration: 1.3 });
      highlightRail('intro');
    }
    return;
  }

  const wIdx = typeof detail.woundIndex === 'number' ? detail.woundIndex : -1;
  const autoPlay = Boolean(detail.autoPlay);
  const askAction = Boolean(detail.askAction);
  const isResumeWound = Boolean(detail.isResumeWound);

  if (askAction && wIdx >= 0 && wIdx < LLAGAS_PROFUNDIZACION.length) {
    setMode('corona');
    openWidgetChoiceDialog(wIdx, isResumeWound);
    return;
  }

  if (wIdx >= 0 && wIdx < LLAGAS_PROFUNDIZACION.length) {
    const stepIdx = engine.steps.findIndex((s) => s.id === `llaga-${wIdx + 1}-oracion`);
    if (stepIdx >= 0) {
      setMode('corona');
      engine.jumpTo(stepIdx, { autoPlay });
      scene3D.triggerWoundPulse(wIdx);
      return;
    }
  }
  if (autoPlay) {
    engine.play();
  }
}

function consumePendingWidgetLaunch() {
  if (window.__WIDGET_LAUNCH__) {
    const detail = window.__WIDGET_LAUNCH__;
    window.__WIDGET_LAUNCH__ = null;
    handleWidgetLaunch(detail);
  }
}

window.addEventListener('widget-launch', (e) => {
  handleWidgetLaunch(e.detail);
});

window.addEventListener('native-pause-prayer', () => {
  engine.pause();
  try { freeAudioEl.pause(); } catch {}
});

// ==========================================================================
// Guía rápida bajo demanda (adaptada al nivel actual)
// ==========================================================================
function getTutorialSteps() {
  if (prefs.uiLevel === 'esencial') {
    return [
      {
        badge: 'Guía · 1 de 2',
        title: 'Toca la Cruz y escucha',
        body: 'Inclina suavemente el celular (giroscopio activo), toca cualquier llaga para acercarte o pulsa ▶ abajo para iniciar la Corona con audio y respuesta háptica.',
        focusEl: () => el.btnPlayEssential,
        action() {
          scene3D.focusTarget('llaga-1', { duration: 1.4 });
          scene3D.triggerWoundPulse(0);
        },
      },
      {
        badge: 'Guía · 2 de 2',
        title: 'Niveles de interfaz en ⚙',
        body: 'Estás en Nivel Esencial (sin texto). Si deseas ver las oraciones, las cuentas o la profundización bíblica, toca ⚙ arriba y cambia a Nivel Oración o Profundo.',
        focusEl: () => el.btnSettings,
        action() {
          scene3D.focusTarget('intro', { duration: 1.3 });
        },
      },
    ];
  }
  return [
    {
      badge: 'Guía · 1 de 3',
      title: 'Contempla cada llaga en 3D',
      body: 'Gira la Cruz suavemente con tu dedo, inclina el celular con el giroscopio o toca cualquiera de las cinco luces para acercarte.',
      action() {
        setMode('corona');
        scene3D.focusTarget('llaga-1', { duration: 1.4 });
        scene3D.triggerWoundPulse(0);
        highlightRail('llaga-1');
      },
    },
    {
      badge: 'Guía · 2 de 3',
      title: 'Oración, cuentas y silencio',
      body: 'Pulsa ▶ para rezar con audio sincronizado, cuentas con vibración háptica y pausa de silencio tras cada llaga.',
      focusEl: () => el.coronaPrayerCard,
      action() {
        const idx = engine.steps.findIndex((s) => s.id === 'llaga-1-oracion');
        if (idx >= 0) engine.jumpTo(idx, { autoPlay: false });
      },
    },
    {
      badge: 'Guía · 3 de 3',
      title: 'Personaliza tu experiencia en ⚙',
      body: 'En ⚙ puedes alternar entre los niveles Esencial, Oración y Profundo, ajustar el silencio, el fondo sonoro o el signo de sangre de los viernes.',
      focusEl: () => el.btnSettings,
      action() {
        engine.jumpTo(0, { autoPlay: false });
        scene3D.focusTarget('intro', { duration: 1.3 });
        highlightRail('intro');
      },
    },
  ];
}

function clearTourFocus() {
  document.querySelectorAll('.is-tour-focus').forEach((n) => n.classList.remove('is-tour-focus'));
}

function startTutorial() {
  closeSheet('settings-sheet');
  tutorialStep = 0;
  renderTutorialStep();
}

function renderTutorialStep() {
  clearTourFocus();
  const steps = getTutorialSteps();
  if (tutorialStep < 0 || tutorialStep >= steps.length) {
    finishTutorial();
    return;
  }
  const st = steps[tutorialStep];
  el.tutorialStepBadge.textContent = st.badge;
  el.tutorialTitle.textContent = st.title;
  el.tutorialBody.textContent = st.body;
  el.btnTutorialNext.textContent =
    tutorialStep === steps.length - 1 ? 'Entendido ✓' : 'Siguiente →';
  el.tutorialBanner.hidden = false;
  st.action?.();
  const focusNode = st.focusEl?.();
  if (focusNode) focusNode.classList.add('is-tour-focus');
}

function finishTutorial() {
  tutorialStep = -1;
  clearTourFocus();
  el.tutorialBanner.hidden = true;
}

// ==========================================================================
// Renderizado de Corona Guiada
// ==========================================================================
function rebuildScript(keepStepId = null) {
  const steps = buildCincoLlagasScript({
    variante: prefs.variante,
    dia: prefs.dia,
    silencioSec: prefs.silencioSec,
  });
  let startIdx = 0;
  if (keepStepId) {
    const found = steps.findIndex((s) => s.id === keepStepId);
    if (found >= 0) startIdx = found;
  }
  engine.setSteps(steps, startIdx);
  engine.setRate(prefs.rate);
  engine.setChime(prefs.chime);
  engine.setAmbient(prefs.ambient, { keepActive: appMode === 'libre' && engine.ambientAlwaysOn });
}

function renderCoronaStep(step, index, total) {
  if (!step) return;
  el.stepKicker.textContent = step.kicker;
  el.stepTitle.textContent = step.title;
  el.progressCounter.textContent = `${index + 1} / ${total}`;

  if (step.versos && step.versos.length) {
    el.stepText.innerHTML = step.versos.map((v) => `<span class="verse-line">${v}</span>`).join('');
  } else {
    el.stepText.textContent = step.text;
  }

  const hasWound = typeof step.woundIndex === 'number' && step.woundIndex >= 0;
  el.btnOpenDepth.hidden = !hasWound;
  el.btnKissWound.hidden = !hasWound;

  renderBeadsForStep(step);
}

function buildSegmentedArcPaths(count, radius = 35, cx = 40, cy = 40, padDeg = 5.5) {
  const stepDeg = 360 / count;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const paths = [];
  for (let i = 0; i < count; i++) {
    const a1 = toRad(-90 + i * stepDeg + padDeg);
    const a2 = toRad(-90 + (i + 1) * stepDeg - padDeg);
    const x1 = (cx + radius * Math.cos(a1)).toFixed(2);
    const y1 = (cy + radius * Math.sin(a1)).toFixed(2);
    const x2 = (cx + radius * Math.cos(a2)).toFixed(2);
    const y2 = (cy + radius * Math.sin(a2)).toFixed(2);
    paths.push(`M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`);
  }
  return paths;
}

const ARC_PATHS_5 = buildSegmentedArcPaths(5, 35, 40, 40, 5.5);
const ARC_PATHS_3 = buildSegmentedArcPaths(3, 35, 40, 40, 6.5);

function renderEssentialBeadRing(step) {
  const svg = el.essentialBeadsSvg;
  if (!svg) return;
  if (!step) {
    svg.classList.remove('is-visible');
    return;
  }

  const isWoundPhase = step.woundIndex >= 0;
  const isCierrePhase =
    step.phase === 'cierre' || step.phase === 'cierre-cuenta' || step.phase === 'cierre-final';

  if (!isWoundPhase && !isCierrePhase) {
    svg.classList.remove('is-visible');
    return;
  }

  svg.classList.add('is-visible');

  if (isWoundPhase) {
    const mIdx = step.woundIndex;
    const isAveMariaNow = step.beadKind === 'avemaria';
    svg.innerHTML = ARC_PATHS_5.map((d, i) => {
      const g = i + 1;
      const id = `m${mIdx}_g${g}`;
      const isCurrent = step.beadId === id;
      const isDone = Boolean(beadMap[id]);
      const cls = [
        'essential-bead-seg',
        isAveMariaNow ? 'is-avemaria-phase' : isCurrent ? 'is-current' : isDone ? 'is-done' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<path class="${cls}" d="${d}" />`;
    }).join('');
  } else {
    const isFinalDone = step.phase === 'cierre-final';
    svg.innerHTML = ARC_PATHS_3.map((d, i) => {
      const n = i + 1;
      const id = `cierre_am${n}`;
      const isCurrent = step.beadId === id;
      const isDone = isFinalDone || Boolean(beadMap[id]);
      const cls = [
        'essential-bead-seg',
        'is-gold-bead',
        isCurrent ? 'is-current' : isDone ? 'is-done' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<path class="${cls}" d="${d}" />`;
    }).join('');
  }
}

function renderBeadsForStep(step) {
  renderEssentialBeadRing(step);
  if (!step) {
    el.beadsRow.hidden = true;
    return;
  }

  const isWoundPhase = step.woundIndex >= 0;
  const isCierrePhase = step.phase === 'cierre' || step.phase === 'cierre-cuenta' || step.phase === 'cierre-final';

  if (!isWoundPhase && !isCierrePhase) {
    el.beadsRow.hidden = true;
    return;
  }

  el.beadsRow.hidden = false;
  el.beadsDots.innerHTML = '';

  if (isWoundPhase) {
    const mIdx = step.woundIndex;
    el.beadsLabel.textContent = '5 Glorias · 1 Avemaría';
    for (let g = 1; g <= 5; g++) {
      const id = `m${mIdx}_g${g}`;
      const btn = document.createElement('button');
      btn.className = `bead-btn${beadMap[id] ? ' is-done' : ''}${step.beadId === id ? ' is-current' : ''}`;
      btn.textContent = String(g);
      btn.title = `Gloria ${g} de 5`;
      btn.addEventListener('click', () => toggleManualBead(id, mIdx, false));
      el.beadsDots.appendChild(btn);
    }
    const amId = `m${mIdx}_am`;
    const amBtn = document.createElement('button');
    amBtn.className = `bead-btn is-avemaria${beadMap[amId] ? ' is-done' : ''}${step.beadId === amId ? ' is-current' : ''}`;
    amBtn.textContent = 'M';
    amBtn.title = 'Avemaría';
    amBtn.addEventListener('click', () => toggleManualBead(amId, mIdx, true));
    el.beadsDots.appendChild(amBtn);
  } else {
    el.beadsLabel.textContent = '3 Avemarías a la Dolorosa';
    for (let i = 1; i <= 3; i++) {
      const id = `cierre_am${i}`;
      const btn = document.createElement('button');
      btn.className = `bead-btn is-avemaria${beadMap[id] ? ' is-done' : ''}${step.beadId === id ? ' is-current' : ''}`;
      btn.textContent = String(i);
      btn.title = `Avemaría ${i} de 3`;
      btn.addEventListener('click', () => toggleManualBead(id, -1, true));
      el.beadsDots.appendChild(btn);
    }
  }
}

function toggleManualBead(beadId, woundIndex, isAveMaria = false) {
  beadMap[beadId] = !beadMap[beadId];
  saveBeads(beadMap);
  triggerHaptic(isAveMaria ? 'double' : 'bead');
  if (beadMap[beadId] && woundIndex >= 0) {
    scene3D.triggerWoundPulse(woundIndex);
    playHeartbeatPulse();
  }
  renderBeadsForStep(engine.getCurrentStep());
}

// ==========================================================================
// Profundización Contemplativa & Modo Libre
// ==========================================================================
function buildDepthMarkup(llaga) {
  return `
    <div class="depth-section">
      <span class="depth-label">Palabra de Dios · ${llaga.escritura.cita}</span>
      <blockquote class="depth-quote">${llaga.escritura.texto}</blockquote>
    </div>
    <div class="depth-section">
      <span class="depth-label">Sentido espiritual</span>
      <p class="depth-prose">${llaga.simbolismo}</p>
    </div>
    <div class="depth-section">
      <span class="depth-label">En la escuela de San Pablo de la Cruz</span>
      <blockquote class="depth-quote">${llaga.sanPablo.texto}</blockquote>
      <span class="depth-cite">${llaga.sanPablo.fuente}</span>
    </div>
    <div class="depth-section">
      <span class="depth-label">Jaculatoria para el silencio</span>
      <p class="depth-prose"><em>«${llaga.jaculatoriaSilencio}»</em></p>
    </div>
  `;
}

function openDepthSheet(woundIndex) {
  const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
  if (!llaga) return;
  el.depthKicker.textContent = `${llaga.numero} · ${llaga.lema}`;
  el.depthTitle.textContent = llaga.titulo;
  el.depthBody.innerHTML = buildDepthMarkup(llaga);
  el.depthSheet.hidden = false;
  el.depthSheet.setAttribute('aria-hidden', 'false');
}

function selectLibreWound(woundIndex) {
  activeLibreWound = woundIndex;
  try { freeAudioEl.pause(); } catch {}

  if (woundIndex < 0) {
    scene3D.focusTarget('libre', { duration: 1.4 });
    highlightRail('intro');
    el.libreKicker.textContent = 'Contemplación libre';
    el.libreTitle.textContent = 'El Crucificado en el silencio';
    el.btnLibreListen.hidden = true;
    el.libreContent.innerHTML = `
      <p class="libre-hint">${CORONA_META.rubricaContemplativa}</p>
      <p class="libre-hint mt-8">Toca cualquiera de las cinco luces en la Cruz (o los botones superiores) para acercarte a esa llaga y meditar su significado.</p>
    `;
    return;
  }

  const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
  scene3D.focusTarget(llaga.id, { duration: 1.5 });
  scene3D.triggerWoundPulse(woundIndex);
  highlightRail(llaga.id);

  el.libreKicker.textContent = `${llaga.numero} · ${llaga.lema}`;
  el.libreTitle.textContent = llaga.titulo;
  el.btnLibreListen.hidden = false;
  el.libreContent.innerHTML = buildDepthMarkup(llaga);
}

function setMode(mode) {
  if (appMode === mode) return;
  appMode = mode;
  try { freeAudioEl.pause(); } catch {}

  el.tabCorona.classList.toggle('is-active', mode === 'corona');
  el.tabCorona.setAttribute('aria-selected', String(mode === 'corona'));
  el.tabLibre.classList.toggle('is-active', mode === 'libre');
  el.tabLibre.setAttribute('aria-selected', String(mode === 'libre'));

  el.panelCorona.hidden = mode !== 'corona';
  el.panelLibre.hidden = mode !== 'libre';

  if (mode === 'libre') {
    engine.pause();
    selectLibreWound(activeLibreWound);
  } else {
    engine.toggleFreeAmbient(false);
    const step = engine.getCurrentStep();
    if (step) {
      scene3D.focusTarget(step.cameraTarget, { duration: 1.4 });
      highlightRail(step.cameraTarget);
    }
  }
}

function highlightRail(focusKey) {
  let activeBtn = null;
  el.woundRail.querySelectorAll('.wound-pill').forEach((btn) => {
    const key = btn.dataset.focus;
    const isMatch = key === focusKey || (focusKey === 'cierre' && key === 'intro');
    btn.classList.toggle('is-active', isMatch);
    if (isMatch) activeBtn = btn;
  });
  if (activeBtn && prefs.uiLevel !== 'esencial') {
    activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

// ==========================================================================
// Calibración de precisión X, Y de las 5 Llagas (círculos + sangre)
// ==========================================================================
function updateCalibrationCoords() {
  if (calibrationIdx < 0) return;
  const cal = scene3D.getWoundCalibration();
  const pt = cal[calibrationIdx];
  if (!pt) return;
  el.calibCoords.textContent = `X ${pt[0].toFixed(3)} · Y ${pt[1].toFixed(3)} · Z ${pt[2].toFixed(3)}`;
}

function syncCalibToolButtons() {
  el.btnCalibStep.textContent = calibStepFine ? 'Paso: Fino' : 'Paso: Normal';
  el.btnCalibBlood.textContent = calibBloodPreview ? 'Sangre: Sí' : 'Sangre: No';
  el.btnCalibBlood.classList.toggle('is-crimson', calibBloodPreview);
  el.btnCalibBlood.classList.toggle('is-subtle', !calibBloodPreview);
}

function selectCalibrationWound(idx, { refocus = true } = {}) {
  calibrationIdx = Math.max(0, Math.min(LLAGAS_PROFUNDIZACION.length - 1, idx));
  const llaga = LLAGAS_PROFUNDIZACION[calibrationIdx];
  el.calibStepLabel.textContent = `${llaga.numero} · ${llaga.tituloCorto}`;
  el.calibWounds.querySelectorAll('.calib-wound-pill').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.calibIdx) === calibrationIdx);
  });
  scene3D.setCalibrationMode(calibrationIdx, { refocus });
  scene3D.setBloodPreviewOverride(calibBloodPreview);
  updateCalibrationCoords();
}

function startCalibration() {
  closeSheet('settings-sheet');
  closeSheet('advanced-sheet');
  engine.pause();
  document.body.classList.add('is-calibrating');
  el.calibBanner.hidden = false;
  el.calibPad.hidden = false;
  calibBloodPreview = true;
  syncCalibToolButtons();
  selectCalibrationWound(0, { refocus: true });
}

function advanceCalibration() {
  const next = (calibrationIdx + 1) % LLAGAS_PROFUNDIZACION.length;
  selectCalibrationWound(next, { refocus: true });
}

function finishCalibration() {
  calibrationIdx = -1;
  document.body.classList.remove('is-calibrating');
  el.calibBanner.hidden = true;
  el.calibPad.hidden = true;
  scene3D.setCalibrationMode(-1);
  applyLiturgicalEffects();
  const curStep = engine.getCurrentStep();
  scene3D.focusTarget(curStep?.cameraTarget || 'intro', { duration: 1.0 });
}

function applyCalibNudge(dirX, dirY) {
  if (calibrationIdx < 0) return;
  const delta = calibStepFine ? 0.003 : 0.010;
  scene3D.nudgeWoundXY(calibrationIdx, dirX * delta, dirY * delta);
  saveWoundCalibration(scene3D.getWoundCalibration());
  updateCalibrationCoords();
}

// ==========================================================================
// Ajustes y Hojas Modales
// ==========================================================================
function openSheet(id) {
  const sheet = document.getElementById(id);
  if (!sheet) return;
  sheet.hidden = false;
  sheet.setAttribute('aria-hidden', 'false');
}

function closeSheet(id) {
  const sheet = document.getElementById(id);
  if (!sheet) return;
  sheet.hidden = true;
  sheet.setAttribute('aria-hidden', 'true');
}

function applyLiturgicalEffects() {
  const active = shouldShowBlood(prefs.bloodMode);
  scene3D.setBloodEffectEnabled(active);
  const { isFriday, isHoraNona } = isLiturgicalBloodTime();
  if (prefs.bloodMode === 'always') {
    el.bloodStatusNote.textContent =
      'Activo de forma permanente (gotas de sangre en las 5 llagas, y sangre y agua en el Costado).';
  } else if (prefs.bloodMode === 'off') {
    el.bloodStatusNote.textContent = 'Efecto desactivado.';
  } else if (isFriday || isHoraNona) {
    const motivo = isFriday && isHoraNona ? 'Viernes · Hora Nona (15:00)' : isFriday ? 'Viernes' : 'Hora Nona (15:00)';
    el.bloodStatusNote.textContent = `Activo ahora automáticamente (${motivo}).`;
  } else {
    el.bloodStatusNote.textContent =
      'Se activará automáticamente los viernes y todos los días a la Hora Nona (15:00).';
  }
}

function syncSettingsUI() {
  const levelIdx = Math.max(0, UI_LEVEL_ORDER.indexOf(prefs.uiLevel));
  el.optUiLevel.style.setProperty('--level-pct', `${levelIdx * 50}%`);
  if (el.optUiLevelSlider) {
    el.optUiLevelSlider.value = String(levelIdx);
  }
  if (el.uiLevelBadge) {
    el.uiLevelBadge.textContent = UI_LEVEL_LABELS[prefs.uiLevel] || 'Esencial';
  }
  el.optUiLevel.querySelectorAll('.level-stop-label').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.uiLevel);
  });
  el.optUiLevel.querySelectorAll('.level-tick').forEach((t) => {
    t.classList.toggle('is-passed', Number(t.dataset.step) <= levelIdx);
  });
  el.uiLevelNote.textContent = UI_LEVEL_NOTES[prefs.uiLevel] || UI_LEVEL_NOTES.esencial;

  el.optVariante.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.variante);
  });
  el.optDia.hidden = prefs.variante !== 'tres-dias';
  el.optDia.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.dia);
  });
  el.optSilencio.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', Number(b.dataset.val) === prefs.silencioSec);
  });
  el.optAmbient.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.ambient);
  });
  el.optBlood.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.bloodMode);
  });
  el.optGyro.checked = Boolean(prefs.gyro);
  el.optHaptic.checked = Boolean(prefs.haptic);
  el.optChime.checked = Boolean(prefs.chime);
  if (el.optSmartReset) {
    el.optSmartReset.checked = Boolean(prefs.smartReset24h);
  }
  el.btnSpeed.textContent = `${prefs.rate.toFixed(2).replace(/\.00$/, '.0')}×`;
  el.btnAmbientQuick.textContent = `♪ ${AMBIENT_LABELS[prefs.ambient] || 'Silencio'}`;
  el.btnLibreAmbient.textContent = `♪ ${AMBIENT_LABELS[prefs.ambient] || 'Silencio'}`;
  applyLiturgicalEffects();
}

async function applyGyroPref(enable, notify = true) {
  const ok = await scene3D.setGyroEnabled(enable);
  if (enable && !ok) {
    prefs.gyro = false;
    savePrefs(prefs);
    el.optGyro.checked = false;
    if (notify) showToast('Giroscopio no disponible o sin permiso en este dispositivo.', 2800);
    return;
  }
  prefs.gyro = enable;
  savePrefs(prefs);
  el.optGyro.checked = enable;
  if (notify) {
    showToast(enable ? 'Giroscopio contemplativo activado' : 'Giroscopio desactivado', 2000);
  }
}

// ==========================================================================
// Eventos de Interfaz
// ==========================================================================
el.splashScreen.addEventListener('click', () => dismissSplash(true));

el.tabCorona.addEventListener('click', () => setMode('corona'));
el.tabLibre.addEventListener('click', () => setMode('libre'));

el.btnEssentialFree.addEventListener('click', () => {
  triggerHaptic('light');
  setEssentialFreeCamera(!essentialFreeCamera);
});

el.btnOratorio.addEventListener('click', () => {
  document.body.classList.add('is-oratorio');
  el.btnExitOratorio.hidden = false;
});
el.btnExitOratorio.addEventListener('click', () => {
  document.body.classList.remove('is-oratorio');
  el.btnExitOratorio.hidden = true;
});

el.btnSettings.addEventListener('click', () => {
  syncSettingsUI();
  openSheet('settings-sheet');
});
el.btnOpenCredits.addEventListener('click', () => {
  closeSheet('settings-sheet');
  openSheet('credits-sheet');
});
el.btnOpenAdvanced.addEventListener('click', () => {
  closeSheet('settings-sheet');
  openSheet('advanced-sheet');
});

document.querySelectorAll('[data-close-sheet]').forEach((node) => {
  node.addEventListener('click', () => closeSheet(node.dataset.closeSheet));
});

// Mini-tutorial bajo demanda
el.btnTutorialNext.addEventListener('click', () => {
  tutorialStep += 1;
  renderTutorialStep();
});
el.btnTutorialSkip.addEventListener('click', finishTutorial);
el.btnReplayTutorial.addEventListener('click', startTutorial);

// Carril superior de las 5 Llagas
el.woundRail.querySelectorAll('.wound-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const focus = btn.dataset.focus;
    const wIdx = btn.dataset.wound !== undefined ? Number(btn.dataset.wound) : -1;
    if (appMode === 'libre') {
      selectLibreWound(wIdx);
    } else if (wIdx >= 0) {
      const idx = engine.steps.findIndex((s) => s.id === `llaga-${wIdx + 1}-oracion`);
      if (idx >= 0) engine.jumpTo(idx);
    } else {
      scene3D.focusTarget(focus || 'intro', { duration: 1.4 });
      highlightRail('intro');
    }
  });
});

// Controles de la Corona (tanto en Nivel Esencial como en Oración/Profundo)
function restartCoronaFromBeginning({ autoPlay = null } = {}) {
  const wasActive =
    autoPlay !== null ? Boolean(autoPlay) : engine.state === 'playing' || engine.state === 'silence';
  if (essentialFreeCamera) {
    setEssentialFreeCamera(false, { refocus: false });
  }
  beadMap = {};
  saveBeads(beadMap);
  sessionProgress = { stepIndex: 0, woundIndex: -1, lastActivityAt: 0, finished: false };
  saveProgress(sessionProgress);
  engine.resetToStart({ autoPlay: wasActive });
  renderBeadsForStep(engine.getCurrentStep());
  scene3D.focusTarget('intro', { duration: 1.4 });
  highlightRail('intro');
  pushWidgetSyncState({ playing: wasActive, woundIndex: -1 });
  triggerHaptic('light');
  if (prefs.uiLevel !== 'esencial') {
    showToast('Oración reiniciada desde el principio', 2200);
  }
}

el.btnPlay.addEventListener('click', () => engine.togglePlayPause());
el.btnPlayEssential.addEventListener('click', () => {
  triggerHaptic('light');
  engine.togglePlayPause();
});
el.btnRestartEssential.addEventListener('click', () => {
  triggerHaptic('light');
  openSheet('restart-confirm-sheet');
});
el.btnRestartCancel.addEventListener('click', () => {
  closeSheet('restart-confirm-sheet');
});
el.btnRestartConfirm.addEventListener('click', () => {
  closeSheet('restart-confirm-sheet');
  restartCoronaFromBeginning();
});
el.btnWidgetMeditateWound.addEventListener('click', () => {
  closeSheet('widget-choice-sheet');
  const wIdx = pendingWidgetWound;
  pendingWidgetWound = -1;
  if (wIdx >= 0 && wIdx < LLAGAS_PROFUNDIZACION.length) {
    if (essentialFreeCamera) setEssentialFreeCamera(false, { refocus: false });
    const stepIdx = engine.steps.findIndex((s) => s.id === `llaga-${wIdx + 1}-oracion`);
    if (stepIdx >= 0) {
      setMode('corona');
      engine.jumpTo(stepIdx, { autoPlay: true });
      scene3D.triggerWoundPulse(wIdx);
    }
  }
});
el.btnWidgetStartFull.addEventListener('click', () => {
  closeSheet('widget-choice-sheet');
  pendingWidgetWound = -1;
  setMode('corona');
  restartCoronaFromBeginning({ autoPlay: true });
});
el.btnNextEssential.addEventListener('click', () => {
  triggerHaptic('light');
  if (engine.state === 'silence') {
    engine.skipSilence();
  } else {
    engine.next();
  }
});

// Aviso interactivo de volumen del dispositivo
el.btnVolumeAlertAction.addEventListener('click', async () => {
  triggerHaptic('light');
  if (isNativeVolumeAvailable()) {
    await openDeviceVolumePanel();
    setTimeout(() => checkVolumeNotice({ onPlaybackStart: false, autoHideMs: 0 }), 400);
  } else {
    try {
      engine.audioEl.muted = false;
      if (engine.audioEl.volume === 0) engine.audioEl.volume = 1;
      freeAudioEl.muted = false;
      if (freeAudioEl.volume === 0) freeAudioEl.volume = 1;
    } catch {}
    hideVolumeAlert();
  }
});
el.btnVolumeAlertClose.addEventListener('click', () => {
  volumeDismissedManually = true;
  hideVolumeAlert();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!el.widgetChoiceSheet.hidden) closeSheet('widget-choice-sheet');
    else if (!el.restartConfirmSheet.hidden) closeSheet('restart-confirm-sheet');
  }
});
el.btnPrev.addEventListener('click', () => engine.prev());
el.btnNext.addEventListener('click', () => engine.next());
el.btnSkipSilence.addEventListener('click', () => engine.skipSilence());

el.btnOpenDepth.addEventListener('click', () => {
  const step = engine.getCurrentStep();
  if (step && step.woundIndex >= 0) {
    openDepthSheet(step.woundIndex);
  }
});

el.btnKissWound.addEventListener('click', () => {
  const step = engine.getCurrentStep();
  if (step && step.woundIndex >= 0) {
    const llaga = LLAGAS_PROFUNDIZACION[step.woundIndex];
    triggerHaptic('double');
    playHeartbeatPulse();
    scene3D.triggerWoundPulse(step.woundIndex);
    showToast(`«${llaga.jaculatoriaSilencio}»`, 3200);
  }
});

el.btnSpeed.addEventListener('click', () => {
  const idx = SPEED_LIST.indexOf(prefs.rate);
  prefs.rate = SPEED_LIST[(idx + 1) % SPEED_LIST.length];
  savePrefs(prefs);
  engine.setRate(prefs.rate);
  syncSettingsUI();
  showToast(`Velocidad ${prefs.rate}×`, 1400);
});

function cycleAmbient(forceActivate = false) {
  const idx = AMBIENT_ORDER.indexOf(prefs.ambient);
  prefs.ambient = AMBIENT_ORDER[(idx + 1) % AMBIENT_ORDER.length];
  savePrefs(prefs);
  engine.setAmbient(prefs.ambient, { keepActive: forceActivate && prefs.ambient !== 'none' });
  syncSettingsUI();
  showToast(`Fondo: ${AMBIENT_LABELS[prefs.ambient]}`, 1600);
}

el.btnAmbientQuick.addEventListener('click', () => cycleAmbient(false));
el.btnLibreAmbient.addEventListener('click', () => cycleAmbient(true));

el.btnLibreListen.addEventListener('click', () => {
  if (activeLibreWound < 0) return;
  const llaga = LLAGAS_PROFUNDIZACION[activeLibreWound];
  if (!llaga?.audioSrc) return;
  try {
    freeAudioEl.pause();
    freeAudioEl.src = llaga.audioSrc;
    freeAudioEl.playbackRate = prefs.rate;
    freeAudioEl.onended = () => {
      const engineActive = engine.state === 'playing' || engine.state === 'silence';
      if (!engineActive) pushWidgetSyncState({ playing: false, woundIndex: -1 });
    };
    freeAudioEl.onpause = () => {
      const engineActive = engine.state === 'playing' || engine.state === 'silence';
      if (!engineActive) pushWidgetSyncState({ playing: false, woundIndex: -1 });
    };
    freeAudioEl.play();
    sessionProgress = {
      stepIndex: sessionProgress.stepIndex,
      woundIndex: activeLibreWound,
      lastActivityAt: Date.now(),
      finished: false,
    };
    saveProgress(sessionProgress);
    pushWidgetSyncState({ playing: true, woundIndex: activeLibreWound });
    checkVolumeNotice({ onPlaybackStart: true, autoHideMs: 0, audioEl: freeAudioEl });
    scene3D.triggerWoundPulse(activeLibreWound);
    playSoftChime(0.05);
  } catch {}
});

// Ajustes en modal: medidor deslizable de 3 niveles
function handleUiLevelSelection(nextLevel) {
  if (!UI_LEVEL_ORDER.includes(nextLevel) || nextLevel === prefs.uiLevel) return;
  triggerHaptic('light');
  applyUiLevel(nextLevel);
  savePrefs(prefs);
  syncSettingsUI();
}

el.optUiLevelSlider.addEventListener('input', (e) => {
  const idx = Math.max(0, Math.min(2, Number(e.target.value) || 0));
  handleUiLevelSelection(UI_LEVEL_ORDER[idx]);
});

el.optUiLevel.addEventListener('click', (e) => {
  const btn = e.target.closest('.level-stop-label');
  if (!btn) return;
  handleUiLevelSelection(btn.dataset.val);
});

el.optVariante.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.variante = btn.dataset.val;
  savePrefs(prefs);
  syncSettingsUI();
  rebuildScript();
});

el.optDia.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.dia = btn.dataset.val;
  savePrefs(prefs);
  syncSettingsUI();
  rebuildScript();
});

el.optSilencio.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.silencioSec = Number(btn.dataset.val);
  savePrefs(prefs);
  syncSettingsUI();
  const curId = engine.getCurrentStep()?.id;
  rebuildScript(curId);
});

el.optAmbient.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.ambient = btn.dataset.val;
  savePrefs(prefs);
  engine.setAmbient(prefs.ambient, { keepActive: appMode === 'libre' && prefs.ambient !== 'none' });
  syncSettingsUI();
});

el.optBlood.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.bloodMode = btn.dataset.val;
  savePrefs(prefs);
  syncSettingsUI();
});

el.optGyro.addEventListener('change', () => {
  applyGyroPref(el.optGyro.checked, true);
});

el.optHaptic.addEventListener('change', () => {
  prefs.haptic = el.optHaptic.checked;
  savePrefs(prefs);
  if (prefs.haptic) triggerHaptic('bead');
});

el.optChime.addEventListener('change', () => {
  prefs.chime = el.optChime.checked;
  savePrefs(prefs);
  engine.setChime(prefs.chime);
});

el.optSmartReset?.addEventListener('change', () => {
  prefs.smartReset24h = el.optSmartReset.checked;
  savePrefs(prefs);
  pushWidgetSyncState();
  showToast(
    prefs.smartReset24h
      ? 'Reinicio inteligente cada 24 h activado'
      : 'Reinicio automático de 24 h desactivado',
    2200
  );
});

// Importar y calibrar modelo 3D .glb (en Opciones Avanzadas)
el.inputGlbFile.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    showToast('Cargando crucifijo 3D…', 2000);
    const buf = await file.arrayBuffer();
    await scene3D.loadCustomGlbArrayBuffer(buf);
    await saveCustomGlb(file.name, buf);
    el.modelStatusText.textContent = `Modelo activo offline: ${file.name}. Usa «Calibrar 5 llagas» para ubicar cada llaga sobre tu crucifijo.`;
    el.btnRestoreCross.hidden = false;
    showToast('Modelo 3D guardado offline. Ahora puedes calibrar las 5 llagas.', 3400);
  } catch (err) {
    console.error(err);
    showToast('No se pudo leer el archivo .glb. Verifica que sea un GLB válido.', 3500);
  } finally {
    e.target.value = '';
  }
});

el.btnCalibrateWounds.addEventListener('click', startCalibration);
el.btnCalibSkip.addEventListener('click', advanceCalibration);
el.btnCalibDone.addEventListener('click', () => {
  finishCalibration();
  showToast('Ubicación de las 5 Llagas guardada', 2000);
});

el.calibWounds.addEventListener('click', (e) => {
  const btn = e.target.closest('.calib-wound-pill');
  if (!btn) return;
  selectCalibrationWound(Number(btn.dataset.calibIdx), { refocus: true });
});

el.btnCalibFocus.addEventListener('click', () => {
  if (calibrationIdx >= 0) {
    scene3D.focusTarget(`llaga-${calibrationIdx + 1}`, { duration: 0.7 });
  }
});

el.btnCalibStep.addEventListener('click', () => {
  calibStepFine = !calibStepFine;
  syncCalibToolButtons();
});

el.btnCalibBlood.addEventListener('click', () => {
  calibBloodPreview = !calibBloodPreview;
  scene3D.setBloodPreviewOverride(calibBloodPreview);
  syncCalibToolButtons();
});

el.btnCalibResetOne.addEventListener('click', () => {
  if (calibrationIdx < 0) return;
  scene3D.resetWoundToDefault(calibrationIdx);
  saveWoundCalibration(scene3D.getWoundCalibration());
  updateCalibrationCoords();
  triggerHaptic('light');
  showToast('Llaga restaurada a su posición base', 1600);
});

// Soporte de toque único y pulsación mantenida en las flechas X, Y
document.querySelectorAll('.calib-arrow-btn').forEach((btn) => {
  const dx = Number(btn.dataset.dx || 0);
  const dy = Number(btn.dataset.dy || 0);
  let holdTimeout = null;
  let holdInterval = null;

  const stopHold = () => {
    clearTimeout(holdTimeout);
    clearInterval(holdInterval);
    holdTimeout = null;
    holdInterval = null;
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    applyCalibNudge(dx, dy);
    triggerHaptic('light');
    stopHold();
    holdTimeout = setTimeout(() => {
      holdInterval = setInterval(() => applyCalibNudge(dx, dy), 75);
    }, 280);
  });

  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
    btn.addEventListener(ev, stopHold);
  });
});

el.btnRestoreCross.addEventListener('click', async () => {
  await clearCustomGlb();
  clearWoundCalibration();
  await scene3D.restoreDefaultCross();
  el.modelStatusText.textContent =
    'Modelo activo: Crucifijo italiano barroco en palisandro y boj (The Hunt Museum, CC BY 4.0).';
  el.btnRestoreCross.hidden = true;
  showToast('Crucifijo integrado restaurado', 2200);
});

el.btnResetBeads.addEventListener('click', () => {
  beadMap = {};
  saveBeads(beadMap);
  renderBeadsForStep(engine.getCurrentStep());
  closeSheet('settings-sheet');
  showToast('Cuentas de la Corona reiniciadas', 2000);
});

// ==========================================================================
// Arranque inmediato: Nivel Esencial + Giroscopio + Háptico por defecto
// ==========================================================================
async function bootstrap() {
  setTimeout(() => {
    minSplashDone = true;
    dismissSplash(false);
  }, 850);
  setTimeout(() => dismissSplash(true), 3000);

  applyUiLevel(prefs.uiLevel);
  syncSettingsUI();
  const autoResetDone = applySmart24hResetIfExpired();
  rebuildScript();

  if (!autoResetDone && !sessionProgress.finished && sessionProgress.stepIndex > 0 && sessionProgress.stepIndex < engine.steps.length) {
    engine.index = sessionProgress.stepIndex;
    renderCoronaStep(engine.getCurrentStep(), engine.index, engine.steps.length);
    const restoredStep = engine.getCurrentStep();
    if (restoredStep) {
      scene3D.focusTarget(restoredStep.cameraTarget, { duration: 1.0 });
      highlightRail(restoredStep.cameraTarget);
    }
  }
  pushWidgetSyncState({ playing: false, woundIndex: -1 });

  if (prefs.gyro) {
    applyGyroPref(true, false);
  }

  setInterval(() => {
    if (prefs.bloodMode === 'auto') applyLiturgicalEffects();
  }, 60_000);

  // Escucha en tiempo real de cambios de volumen del dispositivo
  subscribeDeviceVolume(
    (info) => {
      const wasMuted = lastKnownMuted;
      lastKnownMuted = info.muted;
      if (!info.muted) {
        volumeDismissedManually = false;
        hideVolumeAlert();
        return;
      }
      const isAudioPlaying =
        engine.state === 'playing' || (!freeAudioEl.paused && !freeAudioEl.ended);
      if (isAudioPlaying && (!wasMuted || !volumeDismissedManually)) {
        volumeDismissedManually = false;
        showVolumeAlert({ autoHideMs: 0, pulse: true });
      }
    },
    [engine.audioEl, freeAudioEl]
  );

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const isAudioPlaying =
        engine.state === 'playing' || (!freeAudioEl.paused && !freeAudioEl.ended);
      if (isAudioPlaying) {
        checkVolumeNotice({ onPlaybackStart: false, autoHideMs: 0 });
      } else if (applySmart24hResetIfExpired()) {
        engine.resetToStart({ autoPlay: false });
        renderBeadsForStep(engine.getCurrentStep());
        scene3D.focusTarget('intro', { duration: 1.0 });
        pushWidgetSyncState({ playing: false, woundIndex: -1 });
      }
    }
  });

  const savedCal = loadWoundCalibration();
  const storedModel = await loadCustomGlb();
  if (storedModel?.buffer) {
    try {
      await scene3D.loadCustomGlbArrayBuffer(storedModel.buffer, savedCal);
      el.modelStatusText.textContent = `Modelo activo offline: ${storedModel.name}.`;
      el.btnRestoreCross.hidden = false;
    } catch {
      await clearCustomGlb();
    }
  } else {
    const loadedBundled = await scene3D.tryLoadBundledGlb('./modelos/crucifijo.glb', savedCal);
    if (loadedBundled) {
      el.modelStatusText.textContent =
        'Modelo activo: Crucifijo italiano barroco en palisandro y boj, atr. Andrea Fantoni c. 1700 (The Hunt Museum, CC BY 4.0).';
      el.btnRestoreCross.hidden = true;
    } else {
      modelReadyFlag = true;
      dismissSplash(false);
    }
  }

  // Integración con Capacitor Android (botón Atrás nativo + pausa GPU en segundo plano)
  try {
    if (window.Capacitor?.isNativePlatform?.()) {
      const { App } = await import('@capacitor/app');
      App.addListener('appStateChange', ({ isActive }) => {
        scene3D.setAppActive(isActive);
      });
      App.addListener('backButton', () => {
        if (!el.widgetChoiceSheet.hidden) {
          closeSheet('widget-choice-sheet');
        } else if (!el.restartConfirmSheet.hidden) {
          closeSheet('restart-confirm-sheet');
        } else if (calibrationIdx >= 0) {
          finishCalibration();
        } else if (!el.advancedSheet.hidden) {
          closeSheet('advanced-sheet');
        } else if (!el.creditsSheet.hidden) {
          closeSheet('credits-sheet');
        } else if (!el.settingsSheet.hidden) {
          closeSheet('settings-sheet');
        } else if (!el.depthSheet.hidden) {
          closeSheet('depth-sheet');
        } else if (!el.tutorialBanner.hidden) {
          finishTutorial();
        } else if (document.body.classList.contains('is-oratorio')) {
          document.body.classList.remove('is-oratorio');
          el.btnExitOratorio.hidden = true;
        } else {
          App.minimizeApp();
        }
      });
    }
  } catch {}

  if ('serviceWorker' in navigator && !window.Capacitor?.isNativePlatform?.()) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

bootstrap();
