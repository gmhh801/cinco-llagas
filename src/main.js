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
import { CrucifixScene } from './scene/crucifixScene.js';
import {
  saveCustomGlb,
  loadCustomGlb,
  clearCustomGlb,
  saveWoundCalibration,
  loadWoundCalibration,
} from './storage/modelStore.js';

// ==========================================================================
// Estado persistente de preferencias, bienvenida y cuentas de la Corona
// ==========================================================================
const PREFS_KEY = 'cl3d_prefs_v2';
const BEADS_KEY = 'cl3d_beads_v1';
const ONBOARD_KEY = 'cl3d_onboarded_v1';

const SPEED_LIST = [0.85, 1.0, 1.15];
const AMBIENT_LABELS = {
  none: 'Silencio',
  capilla: 'Capilla',
  vigilia: 'Vigilia',
  lluvia: 'Lluvia',
};
const AMBIENT_ORDER = ['none', 'capilla', 'vigilia', 'lluvia'];

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return {
      variante: 'tradicional',
      dia: 'dia1',
      silencioSec: 15,
      ambient: 'capilla',
      rate: 1.0,
      chime: true,
      haptic: true,
      gyro: false,
      bloodMode: 'auto', // 'auto' (Viernes o Hora Nona 15h) | 'always' | 'off'
      ...(raw ? JSON.parse(raw) : {}),
    };
  } catch {
    return {
      variante: 'tradicional',
      dia: 'dia1',
      silencioSec: 15,
      ambient: 'capilla',
      rate: 1.0,
      chime: true,
      haptic: true,
      gyro: false,
      bloodMode: 'auto',
    };
  }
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
  btnOratorio: document.getElementById('btn-oratorio'),
  btnExitOratorio: document.getElementById('btn-exit-oratorio'),
  btnSettings: document.getElementById('btn-settings'),
  woundRail: document.getElementById('wound-rail'),

  // Bienvenida y Tutorial
  welcomeModal: document.getElementById('welcome-modal'),
  wOptSilencio: document.getElementById('w-opt-silencio'),
  wOptAmbient: document.getElementById('w-opt-ambient'),
  wOptGyro: document.getElementById('w-opt-gyro'),
  btnWelcomeTutorial: document.getElementById('btn-welcome-tutorial'),
  btnWelcomeStart: document.getElementById('btn-welcome-start'),

  tutorialBanner: document.getElementById('tutorial-banner'),
  tutorialStepBadge: document.getElementById('tutorial-step-badge'),
  tutorialTitle: document.getElementById('tutorial-title'),
  tutorialBody: document.getElementById('tutorial-body'),
  btnTutorialNext: document.getElementById('btn-tutorial-next'),
  btnTutorialSkip: document.getElementById('btn-tutorial-skip'),

  // Corona guiada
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

  // Contemplación libre
  panelLibre: document.getElementById('panel-libre'),
  libreKicker: document.getElementById('libre-kicker'),
  libreTitle: document.getElementById('libre-title'),
  libreContent: document.getElementById('libre-content'),
  btnLibreListen: document.getElementById('btn-libre-listen'),
  btnLibreAmbient: document.getElementById('btn-libre-ambient'),

  // Calibración
  calibBanner: document.getElementById('calibration-banner'),
  calibStepLabel: document.getElementById('calibration-step-label'),
  btnCalibSkip: document.getElementById('btn-calib-skip'),
  btnCalibDone: document.getElementById('btn-calib-done'),

  // Modales
  depthSheet: document.getElementById('depth-sheet'),
  depthKicker: document.getElementById('depth-kicker'),
  depthTitle: document.getElementById('depth-title'),
  depthBody: document.getElementById('depth-body'),

  settingsSheet: document.getElementById('settings-sheet'),
  advancedSheet: document.getElementById('advanced-sheet'),
  btnOpenAdvanced: document.getElementById('btn-open-advanced'),
  optVariante: document.getElementById('opt-variante'),
  optDia: document.getElementById('opt-dia'),
  optSilencio: document.getElementById('opt-silencio'),
  optAmbient: document.getElementById('opt-ambient'),
  optBlood: document.getElementById('opt-blood'),
  bloodStatusNote: document.getElementById('blood-status-note'),
  optGyro: document.getElementById('opt-gyro'),
  optHaptic: document.getElementById('opt-haptic'),
  optChime: document.getElementById('opt-chime'),
  btnReplayTutorial: document.getElementById('btn-replay-tutorial'),
  modelStatusText: document.getElementById('model-status-text'),
  inputGlbFile: document.getElementById('input-glb-file'),
  btnCalibrateWounds: document.getElementById('btn-calibrate-wounds'),
  btnRestoreCross: document.getElementById('btn-restore-cross'),
  btnResetBeads: document.getElementById('btn-reset-beads'),

  toast: document.getElementById('toast'),
};

// ==========================================================================
// Estado en memoria y háptico contemplativo
// ==========================================================================
const prefs = loadPrefs();
let beadMap = loadBeads();
let appMode = 'corona'; // 'corona' | 'libre'
let activeLibreWound = -1;
let calibrationIdx = -1;
let tutorialStep = -1;
let freeAudioEl = new Audio();
let toastTimer = null;

// Control de cortinilla de inicio sin afectar rendimiento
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
        // Pulso táctil claro tras cada cuenta de Gloria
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

function dismissSplash(force = false) {
  if (splashDismissed) return;
  if (!force && (!modelReadyFlag || !minSplashDone)) return;
  splashDismissed = true;
  el.splashScreen.classList.add('is-leaving');
  setTimeout(() => {
    el.splashScreen.hidden = true;
    maybeShowWelcome();
  }, 520);
}

// ==========================================================================
// Inicializar Escena 3D y Motor de Meditación
// ==========================================================================
const scene3D = new CrucifixScene(el.sceneCanvas, {
  onModelReady() {
    modelReadyFlag = true;
    dismissSplash(false);
  },
  onWoundTap(woundIndex) {
    triggerHaptic('double');
    playHeartbeatPulse();
    if (appMode === 'libre') {
      selectLibreWound(woundIndex);
    } else {
      const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
      if (!llaga) return;
      const cur = engine.getCurrentStep();
      if (cur && cur.woundIndex === woundIndex) {
        showToast(`${llaga.numero} · ${llaga.jaculatoriaSilencio}`, 3000);
      } else {
        const targetStepIdx = engine.steps.findIndex((s) => s.id === `llaga-${woundIndex + 1}-oracion`);
        if (targetStepIdx >= 0) {
          engine.jumpTo(targetStepIdx);
          showToast(`Contemplando ${llaga.numero}`, 2200);
        }
      }
    }
  },
  onCalibrationPlaced(woundIndex) {
    triggerHaptic('bead');
    const cal = scene3D.getWoundCalibration();
    saveWoundCalibration(cal);
    const llaga = LLAGAS_PROFUNDIZACION[woundIndex];
    showToast(`${llaga.numero} ubicada`, 1600);
    advanceCalibration();
  },
});

const engine = new MeditationEngine({
  onStepChange(step, index, total) {
    renderCoronaStep(step, index, total);
    if (appMode === 'corona' && step) {
      scene3D.focusTarget(step.cameraTarget, { duration: 1.65 });
      highlightRail(step.cameraTarget);
    }
  },
  onBeadComplete(beadId, step) {
    beadMap[beadId] = true;
    saveBeads(beadMap);
    // Respuesta háptica nativa tras cada cuenta (Gloria vs. Avemaría/Cierre)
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
    scene3D.setBreathing(active || appMode === 'libre');
  },
  onSilenceTick(info) {
    if (!info) {
      el.silenceOverlay.hidden = true;
      return;
    }
    el.silenceOverlay.hidden = false;
    el.silenceSeconds.textContent = String(info.remaining);
    el.silencePrompt.textContent = info.prompt || '';
    el.silenceQuote.textContent = info.quote ? `${info.quote} (${info.quoteRef})` : '';
    const circumference = 276.46;
    const ratio = Math.max(0, info.remaining / Math.max(1, info.total));
    el.silenceProgress.style.strokeDashoffset = String(circumference * (1 - ratio));
  },
  onFinished() {
    triggerHaptic('finish');
    showToast('Corona de las Cinco Llagas concluida. Que la Pasión de Jesús esté siempre en tu corazón.', 4200);
  },
});

// ==========================================================================
// Bienvenida y Mini-tutorial interactivo vivo (3 pasos)
// ==========================================================================
const TUTORIAL_STEPS = [
  {
    badge: 'Guía · 1 de 3',
    title: 'Contempla cada llaga en 3D',
    body: 'Observa cómo la cámara se acerca a la 1.ª Llaga. Puedes girar la Cruz suavemente con tu dedo o tocar cualquiera de las cinco luces.',
    action() {
      setMode('corona');
      scene3D.focusTarget('llaga-1', { duration: 1.5 });
      scene3D.triggerWoundPulse(0);
      highlightRail('llaga-1');
    },
  },
  {
    badge: 'Guía · 2 de 3',
    title: 'Oración, cuentas y profundización',
    body: 'Pulsa ▶ para rezar con audio sincronizado y pausa de silencio, toca las cuentas manualmente (con vibración háptica) o abre ✦ Profundizar para leer la Escritura.',
    focusEl: () => el.coronaPrayerCard,
    action() {
      const idx = engine.steps.findIndex((s) => s.id === 'llaga-1-oracion');
      if (idx >= 0) engine.jumpTo(idx, { autoPlay: false });
    },
  },
  {
    badge: 'Guía · 3 de 3',
    title: 'Modo Oratorio y Ajustes',
    body: 'Toca el ojo arriba a la derecha para ocultar los controles y orar solo frente a la Cruz. En ⚙ puedes activar el giroscopio o el signo de sangre de los viernes.',
    focusEl: () => el.btnOratorio,
    action() {
      engine.jumpTo(0, { autoPlay: false });
      scene3D.focusTarget('intro', { duration: 1.3 });
      highlightRail('intro');
    },
  },
];

function clearTourFocus() {
  document.querySelectorAll('.is-tour-focus').forEach((n) => n.classList.remove('is-tour-focus'));
}

function startTutorial() {
  closeSheet('welcome-modal');
  closeSheet('settings-sheet');
  tutorialStep = 0;
  renderTutorialStep();
}

function renderTutorialStep() {
  clearTourFocus();
  if (tutorialStep < 0 || tutorialStep >= TUTORIAL_STEPS.length) {
    finishTutorial();
    return;
  }
  const st = TUTORIAL_STEPS[tutorialStep];
  el.tutorialStepBadge.textContent = st.badge;
  el.tutorialTitle.textContent = st.title;
  el.tutorialBody.textContent = st.body;
  el.btnTutorialNext.textContent =
    tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Comenzar a orar ✓' : 'Siguiente →';
  el.tutorialBanner.hidden = false;
  st.action?.();
  const focusNode = st.focusEl?.();
  if (focusNode) focusNode.classList.add('is-tour-focus');
}

function finishTutorial() {
  tutorialStep = -1;
  clearTourFocus();
  el.tutorialBanner.hidden = true;
  localStorage.setItem(ONBOARD_KEY, '1');
}

function maybeShowWelcome() {
  if (localStorage.getItem(ONBOARD_KEY)) return;
  syncWelcomeUI();
  openSheet('welcome-modal');
}

function syncWelcomeUI() {
  el.wOptSilencio.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', Number(b.dataset.val) === prefs.silencioSec);
  });
  el.wOptAmbient.querySelectorAll('.pill-opt').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.val === prefs.ambient);
  });
  el.wOptGyro.checked = Boolean(prefs.gyro);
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

function renderBeadsForStep(step) {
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
  if (activeBtn) {
    activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

// ==========================================================================
// Calibración interactiva de las 5 Llagas (solo en Opciones Avanzadas)
// ==========================================================================
function startCalibration() {
  closeSheet('settings-sheet');
  closeSheet('advanced-sheet');
  calibrationIdx = 0;
  updateCalibrationBanner();
  scene3D.setCalibrationMode(calibrationIdx);
}

function updateCalibrationBanner() {
  if (calibrationIdx < 0 || calibrationIdx >= LLAGAS_PROFUNDIZACION.length) {
    finishCalibration();
    return;
  }
  const llaga = LLAGAS_PROFUNDIZACION[calibrationIdx];
  el.calibStepLabel.textContent = `Calibrar ${llaga.numero} (${llaga.tituloCorto})`;
  el.calibBanner.hidden = false;
  scene3D.setCalibrationMode(calibrationIdx);
}

function advanceCalibration() {
  calibrationIdx += 1;
  if (calibrationIdx >= LLAGAS_PROFUNDIZACION.length) {
    finishCalibration();
    showToast('Calibración de las 5 Llagas guardada', 2800);
  } else {
    updateCalibrationBanner();
  }
}

function finishCalibration() {
  calibrationIdx = -1;
  el.calibBanner.hidden = true;
  scene3D.setCalibrationMode(-1);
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
    el.wOptGyro.checked = false;
    if (notify) showToast('Giroscopio no disponible o sin permiso en este dispositivo.', 2800);
    return;
  }
  prefs.gyro = enable;
  savePrefs(prefs);
  el.optGyro.checked = enable;
  el.wOptGyro.checked = enable;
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
el.btnOpenAdvanced.addEventListener('click', () => {
  closeSheet('settings-sheet');
  openSheet('advanced-sheet');
});

document.querySelectorAll('[data-close-sheet]').forEach((node) => {
  node.addEventListener('click', () => closeSheet(node.dataset.closeSheet));
});

// Bienvenida la primera vez
el.wOptSilencio.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.silencioSec = Number(btn.dataset.val);
  savePrefs(prefs);
  syncWelcomeUI();
  syncSettingsUI();
  rebuildScript();
});

el.wOptAmbient.addEventListener('click', (e) => {
  const btn = e.target.closest('.pill-opt');
  if (!btn) return;
  prefs.ambient = btn.dataset.val;
  savePrefs(prefs);
  engine.setAmbient(prefs.ambient);
  syncWelcomeUI();
  syncSettingsUI();
});

el.wOptGyro.addEventListener('change', () => {
  applyGyroPref(el.wOptGyro.checked, false);
});

el.btnWelcomeTutorial.addEventListener('click', () => {
  localStorage.setItem(ONBOARD_KEY, '1');
  startTutorial();
});

el.btnWelcomeStart.addEventListener('click', () => {
  localStorage.setItem(ONBOARD_KEY, '1');
  closeSheet('welcome-modal');
});

// Mini-tutorial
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

// Controles de la Corona
el.btnPlay.addEventListener('click', () => engine.togglePlayPause());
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
    freeAudioEl.play();
    scene3D.triggerWoundPulse(activeLibreWound);
    playSoftChime(0.05);
  } catch {}
});

// Ajustes en modal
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
  showToast('Calibración finalizada', 1800);
});

el.btnRestoreCross.addEventListener('click', async () => {
  await clearCustomGlb();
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
// Arranque: cortinilla en paralelo con la carga del .glb + SW + Capacitor
// ==========================================================================
async function bootstrap() {
  // Mínimo 950 ms de cortinilla y máximo 3200 ms de seguridad
  setTimeout(() => {
    minSplashDone = true;
    dismissSplash(false);
  }, 950);
  setTimeout(() => dismissSplash(true), 3200);

  syncSettingsUI();
  rebuildScript();

  if (prefs.gyro) {
    applyGyroPref(true, false);
  }

  // Reevaluar cada minuto por si entra la Hora Nona (15:00) mientras ora
  setInterval(() => {
    if (prefs.bloodMode === 'auto') applyLiturgicalEffects();
  }, 60_000);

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

  // Integración con Capacitor Android (botón Atrás nativo)
  try {
    if (window.Capacitor?.isNativePlatform?.()) {
      const { App } = await import('@capacitor/app');
      App.addListener('backButton', () => {
        if (!el.advancedSheet.hidden) {
          closeSheet('advanced-sheet');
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
