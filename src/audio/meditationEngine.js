// ==========================================================================
// Motor Contemplativo de Audio, Atmósferas Web Audio y Silencio Programable
// Reutiliza los clips neuronales Opus offline del Devocionario Pasionista y
// sincroniza cada paso con la cámara 3D y las cuentas de la Corona.
// ==========================================================================

let sharedAudioCtx = null;

function getAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playSoftChime(volume = 0.085) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(volume, now + 0.03);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
    master.connect(ctx.destination);

    [528, 1056].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(i === 0 ? 1 : 0.28, now);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 2.05);
    });
  } catch {
    // Ignorar si Web Audio no está disponible
  }
}

export function playHeartbeatPulse() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  } catch {
    // Ignorar
  }
}

function createPinkNoiseBuffer(ctx, seconds = 4.5) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
  }
  const fade = Math.min(2048, Math.floor(length * 0.05));
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    out[i] = out[i] * k + out[length - fade + i] * (1 - k);
  }
  return buffer;
}

class AmbientSoundscape {
  constructor() {
    this.nodes = [];
    this.masterGain = null;
    this.mode = 'none';
  }

  stop(fadeSec = 0.65) {
    const oldNodes = this.nodes;
    const oldGain = this.masterGain;
    this.nodes = [];
    this.masterGain = null;
    this.mode = 'none';
    if (!oldGain) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx ? ctx.currentTime : 0;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
      oldGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => {
        oldNodes.forEach((n) => {
          try {
            if (typeof n.stop === 'function') n.stop();
            n.disconnect?.();
          } catch {}
        });
        try { oldGain.disconnect(); } catch {}
      }, Math.round((fadeSec + 0.15) * 1000));
    } catch {}
  }

  start(mode) {
    if (!mode || mode === 'none') {
      this.stop(0.45);
      return;
    }
    if (this.mode === mode && this.masterGain) return;
    this.stop(0.35);

    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.connect(ctx.destination);
      const nodes = [];

      if (mode === 'capilla') {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(320, now);
        lp.Q.setValueAtTime(0.7, now);
        lp.connect(master);
        nodes.push(lp);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.075, now);
        lfoGain.gain.setValueAtTime(75, now);
        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        lfo.start(now);
        nodes.push(lfo, lfoGain);

        const voices = [
          { freq: 146.83, type: 'sine', vol: 0.44 },
          { freq: 147.2, type: 'triangle', vol: 0.13 },
          { freq: 174.61, type: 'sine', vol: 0.16 },
          { freq: 220.0, type: 'sine', vol: 0.29 },
          { freq: 293.66, type: 'sine', vol: 0.10 },
        ];
        voices.forEach((v) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = v.type;
          osc.frequency.setValueAtTime(v.freq, now);
          g.gain.setValueAtTime(v.vol, now);
          osc.connect(g);
          g.connect(lp);
          osc.start(now);
          nodes.push(osc, g);
        });
        master.gain.linearRampToValueAtTime(0.072, now + 1.5);
      } else if (mode === 'vigilia') {
        const src = ctx.createBufferSource();
        src.buffer = createPinkNoiseBuffer(ctx, 5);
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(55, now);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(260, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.06, now);
        lfoGain.gain.setValueAtTime(80, now);
        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        lfo.start(now);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(master);
        src.start(now);

        const hum = ctx.createOscillator();
        const humGain = ctx.createGain();
        hum.type = 'sine';
        hum.frequency.setValueAtTime(110, now);
        humGain.gain.setValueAtTime(0.14, now);
        hum.connect(humGain);
        humGain.connect(master);
        hum.start(now);

        nodes.push(src, hp, lp, lfo, lfoGain, hum, humGain);
        master.gain.linearRampToValueAtTime(0.12, now + 1.5);
      } else if (mode === 'lluvia') {
        const src = ctx.createBufferSource();
        src.buffer = createPinkNoiseBuffer(ctx, 4.5);
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(160, now);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(950, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.11, now);
        lfoGain.gain.setValueAtTime(135, now);
        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        lfo.start(now);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(master);
        src.start(now);
        nodes.push(src, hp, lp, lfo, lfoGain);
        master.gain.linearRampToValueAtTime(0.09, now + 1.3);
      }

      this.nodes = nodes;
      this.masterGain = master;
      this.mode = mode;
    } catch {}
  }
}

function pickSpanishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const list = window.speechSynthesis.getVoices() || [];
  const esVoices = list.filter((v) => /^es([-_]|$)/i.test(v.lang));
  if (!esVoices.length) return null;
  const score = (v) => {
    let s = 0;
    const lang = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    if (lang.includes('mx')) s += 40;
    else if (lang.includes('co') || lang.includes('do') || lang.includes('419') || lang.includes('us')) s += 30;
    else if (lang.startsWith('es')) s += 15;
    if (/jorge|gonzalo|emilio|alonso|diego|carlos|juan|pablo|male|hombre/i.test(name)) s += 25;
    if (/neural|natural|google|enhanced/i.test(name)) s += 20;
    return s;
  };
  return esVoices.slice().sort((a, b) => score(b) - score(a))[0];
}

export class MeditationEngine {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.steps = [];
    this.index = 0;
    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'silence' | 'finished'
    this.rate = 1.0;
    this.chimeEnabled = true;
    this.ambientMode = 'capilla';
    this.ambientAlwaysOn = false;

    this.ambient = new AmbientSoundscape();
    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';

    this._runToken = 0;
    this._pauseTimer = null;
    this._silenceInterval = null;
    this._silenceRemaining = 0;
    this._silenceTotal = 0;
    this._wakeLock = null;
  }

  setSteps(steps, startIndex = 0) {
    this.stop();
    this.steps = steps || [];
    this.index = Math.max(0, Math.min(startIndex, Math.max(0, this.steps.length - 1)));
    this._emitStep();
  }

  setRate(rate) {
    this.rate = rate;
    this.audioEl.playbackRate = rate;
  }

  setChime(enabled) {
    this.chimeEnabled = Boolean(enabled);
  }

  setAmbient(mode, { keepActive = false } = {}) {
    this.ambientMode = mode || 'none';
    this.ambientAlwaysOn = keepActive;
    if (this.state === 'playing' || this.state === 'silence' || keepActive) {
      this.ambient.start(this.ambientMode);
    } else if (this.ambientMode === 'none') {
      this.ambient.stop();
    }
  }

  toggleFreeAmbient(enable) {
    this.ambientAlwaysOn = enable;
    if (enable && this.ambientMode !== 'none') {
      this.ambient.start(this.ambientMode);
    } else if (!enable && this.state !== 'playing' && this.state !== 'silence') {
      this.ambient.stop();
    }
  }

  getCurrentStep() {
    return this.steps[this.index] || null;
  }

  async _acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !this._wakeLock) {
        this._wakeLock = await navigator.wakeLock.request('screen');
        this._wakeLock.addEventListener('release', () => {
          this._wakeLock = null;
        });
      }
    } catch {}
  }

  _releaseWakeLock() {
    try {
      this._wakeLock?.release?.();
    } catch {}
    this._wakeLock = null;
  }

  _clearTimers() {
    if (this._pauseTimer) {
      clearTimeout(this._pauseTimer);
      this._pauseTimer = null;
    }
    if (this._silenceInterval) {
      clearInterval(this._silenceInterval);
      this._silenceInterval = null;
    }
  }

  _cancelSpeechAndAudio() {
    this._clearTimers();
    this.audioEl.onended = null;
    this.audioEl.onerror = null;
    try {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    } catch {}
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  play(fromIndex = null) {
    if (!this.steps.length) return;
    if (typeof fromIndex === 'number') {
      this.index = Math.max(0, Math.min(fromIndex, this.steps.length - 1));
    } else if (this.state === 'finished') {
      this.index = 0;
    }

    if (this.state === 'paused' && fromIndex === null) {
      this.resume();
      return;
    }

    this._runToken += 1;
    this._cancelSpeechAndAudio();
    this.state = 'playing';
    this._acquireWakeLock();
    if (this.ambientMode !== 'none') {
      this.ambient.start(this.ambientMode);
    }
    this._emitState();
    this._playCurrentStep(this._runToken);
  }

  pause() {
    if (this.state !== 'playing' && this.state !== 'silence') return;
    this._runToken += 1;
    this._clearTimers();
    try {
      this.audioEl.pause();
    } catch {}
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (!this.ambientAlwaysOn) {
      this.ambient.stop(0.6);
    }
    this.state = 'paused';
    this.cb.onSilenceTick?.(null);
    this._emitState();
  }

  resume() {
    if (this.state !== 'paused') return;
    this._runToken += 1;
    this.state = 'playing';
    this._acquireWakeLock();
    if (this.ambientMode !== 'none') {
      this.ambient.start(this.ambientMode);
    }
    this._emitState();

    // Si estábamos en medio de un clip de audio, reanudar
    if (this.audioEl.src && this.audioEl.currentTime > 0 && !this.audioEl.ended) {
      const token = this._runToken;
      const step = this.getCurrentStep();
      this.audioEl.playbackRate = this.rate;
      this.audioEl.onended = () => {
        if (token !== this._runToken) return;
        this._handleStepCompleted(step, token);
      };
      this.audioEl.play().catch(() => {
        this._playCurrentStep(token);
      });
    } else {
      this._playCurrentStep(this._runToken);
    }
  }

  togglePlayPause() {
    if (this.state === 'playing' || this.state === 'silence') {
      this.pause();
    } else {
      this.play();
    }
  }

  stop() {
    this._runToken += 1;
    this._cancelSpeechAndAudio();
    this.state = 'idle';
    this._releaseWakeLock();
    if (!this.ambientAlwaysOn) {
      this.ambient.stop(0.5);
    }
    this.cb.onSilenceTick?.(null);
    this._emitState();
  }

  resetToStart({ autoPlay = false } = {}) {
    if (!this.steps.length) return;
    this._runToken += 1;
    this._cancelSpeechAndAudio();
    this.cb.onSilenceTick?.(null);
    this.index = 0;

    if (autoPlay) {
      this.state = 'playing';
      this._acquireWakeLock();
      if (this.ambientMode !== 'none') {
        this.ambient.start(this.ambientMode);
      }
      this._emitState();
      this._playCurrentStep(this._runToken);
    } else {
      this.state = 'idle';
      this._releaseWakeLock();
      if (!this.ambientAlwaysOn) {
        this.ambient.stop(0.5);
      }
      this._emitState();
      this._emitStep();
    }
  }

  jumpTo(stepIndex, { autoPlay = false } = {}) {
    if (!this.steps.length) return;
    const clamped = Math.max(0, Math.min(stepIndex, this.steps.length - 1));
    const wasActive = this.state === 'playing' || this.state === 'silence';
    this._runToken += 1;
    this._cancelSpeechAndAudio();
    this.cb.onSilenceTick?.(null);
    this.index = clamped;
    this._emitStep();
    if (autoPlay || wasActive) {
      this.state = 'playing';
      this._emitState();
      this._playCurrentStep(this._runToken);
    } else {
      this.state = 'paused';
      this._emitState();
    }
  }

  next() {
    if (this.index < this.steps.length - 1) {
      const fromStep = this.steps[this.index];
      const toStep = this.steps[this.index + 1];
      this.cb.onStepNavigate?.('next', fromStep, toStep);
      this.jumpTo(this.index + 1);
    } else {
      const fromStep = this.steps[this.index];
      this.cb.onStepNavigate?.('next', fromStep, null);
      this.stop();
    }
  }

  prev() {
    if (this.index > 0) {
      const fromStep = this.steps[this.index];
      const toStep = this.steps[this.index - 1];
      this.cb.onStepNavigate?.('prev', fromStep, toStep);
      this.jumpTo(this.index - 1);
    }
  }

  skipSilence() {
    if (this.state !== 'silence') return;
    const token = this._runToken;
    this._clearTimers();
    this.cb.onSilenceTick?.(null);
    this.state = 'playing';
    this._emitState();
    this._advanceNext(token);
  }

  _playCurrentStep(token) {
    if (token !== this._runToken) return;
    const step = this.getCurrentStep();
    if (!step) {
      this._finish();
      return;
    }

    this._emitStep();

    if (step.audioSrc) {
      this.audioEl.src = step.audioSrc;
      this.audioEl.playbackRate = this.rate;
      this.audioEl.onended = () => {
        if (token !== this._runToken) return;
        this._handleStepCompleted(step, token);
      };
      this.audioEl.onerror = () => {
        if (token !== this._runToken) return;
        this._speakFallback(step, token);
      };
      this.audioEl.play().catch(() => {
        if (token !== this._runToken) return;
        this._speakFallback(step, token);
      });
    } else {
      this._speakFallback(step, token);
    }
  }

  _speakFallback(step, token) {
    if (token !== this._runToken) return;
    if (!('speechSynthesis' in window)) {
      // Sin síntesis de voz: avanzar tras un tiempo de lectura serena
      const words = (step.text || '').split(/\s+/).length;
      const readMs = Math.max(2600, Math.round((words / 2.2) * 1000 / this.rate));
      this._pauseTimer = setTimeout(() => {
        if (token !== this._runToken) return;
        this._handleStepCompleted(step, token);
      }, readMs);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(step.text);
      const voice = pickSpanishVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || 'es-MX';
      utter.rate = Math.max(0.75, Math.min(1.25, this.rate * 0.94));
      utter.pitch = 0.96;
      utter.onend = () => {
        if (token !== this._runToken) return;
        this._handleStepCompleted(step, token);
      };
      utter.onerror = () => {
        if (token !== this._runToken) return;
        this._handleStepCompleted(step, token);
      };
      window.speechSynthesis.speak(utter);
    } catch {
      this._handleStepCompleted(step, token);
    }
  }

  _handleStepCompleted(step, token) {
    if (token !== this._runToken) return;

    if (step.beadId) {
      this.cb.onBeadComplete?.(step.beadId, step);
    }
    if (step.chimeAfter && this.chimeEnabled) {
      playSoftChime();
    }

    // Silencio contemplativo tras proclamar la llaga
    if (step.silenceAfterSec && step.silenceAfterSec > 0) {
      this._startContemplativeSilence(step, token);
      return;
    }

    const waitMs = Math.round((step.pauseMs || 450) / Math.max(0.85, this.rate));
    this._pauseTimer = setTimeout(() => {
      if (token !== this._runToken) return;
      this._advanceNext(token);
    }, waitMs);
  }

  _startContemplativeSilence(step, token) {
    if (this.chimeEnabled) {
      playSoftChime(0.065);
    }
    this.state = 'silence';
    this._silenceTotal = step.silenceAfterSec;
    this._silenceRemaining = step.silenceAfterSec;
    this._emitState();
    this.cb.onSilenceTick?.({
      remaining: this._silenceRemaining,
      total: this._silenceTotal,
      prompt: step.silencePrompt,
      quote: step.silenceQuote,
      quoteRef: step.silenceQuoteRef,
    });

    this._silenceInterval = setInterval(() => {
      if (token !== this._runToken) return;
      this._silenceRemaining -= 1;
      if (this._silenceRemaining <= 0) {
        this._clearTimers();
        this.cb.onSilenceTick?.(null);
        this.state = 'playing';
        this._emitState();
        this._advanceNext(token);
      } else {
        this.cb.onSilenceTick?.({
          remaining: this._silenceRemaining,
          total: this._silenceTotal,
          prompt: step.silencePrompt,
          quote: step.silenceQuote,
          quoteRef: step.silenceQuoteRef,
        });
      }
    }, 1000);
  }

  _advanceNext(token) {
    if (token !== this._runToken) return;
    if (this.index < this.steps.length - 1) {
      this.index += 1;
      this._playCurrentStep(token);
    } else {
      this._finish();
    }
  }

  _finish() {
    this._clearTimers();
    this.state = 'finished';
    this._releaseWakeLock();
    if (!this.ambientAlwaysOn) {
      setTimeout(() => {
        if (this.state === 'finished' && !this.ambientAlwaysOn) {
          this.ambient.stop(2.2);
        }
      }, 3200);
    }
    this._emitState();
    this.cb.onFinished?.();
  }

  _emitStep() {
    this.cb.onStepChange?.(this.getCurrentStep(), this.index, this.steps.length);
  }

  _emitState() {
    this.cb.onStateChange?.(this.state, this.index, this.steps.length);
  }
}
