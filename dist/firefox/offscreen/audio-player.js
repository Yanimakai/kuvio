import { getStationById } from '../shared/radio-stations.js';

let audioEl = null;
let currentStationId = 'lofi';
let currentStreamIndex = 0;
let isPlaying = false;
let isLoading = false;
let volumePct = 55;
let rainEnabled = false;
let lastError = null;

// Layer Pluie douce stéréo superposable (Web Audio API)
let rainCtx = null;
let rainGain = null;
let rainSource = null;

function broadcastState() {
  chrome.runtime
    .sendMessage({
      type: 'OFFSCREEN_AUDIO_STATE',
      state: {
        playing: isPlaying,
        loading: isLoading,
        stationId: currentStationId,
        volume: volumePct,
        rain: rainEnabled,
        error: lastError,
      },
    })
    .catch(() => {});
}

function createPinkNoiseBuffer(ctx, durationSec = 6) {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.042;
      b6 = white * 0.115926;
    }
  }
  return buffer;
}

function setRainOverlay(enabled) {
  rainEnabled = Boolean(enabled);
  if (rainEnabled) {
    try {
      if (!rainCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        rainCtx = new Ctx();
      }
      if (rainCtx.state === 'suspended') rainCtx.resume().catch(() => {});
      if (!rainSource) {
        const src = rainCtx.createBufferSource();
        src.buffer = createPinkNoiseBuffer(rainCtx, 6);
        src.loop = true;

        const lowpass = rainCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 1050;

        const highpass = rainCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 180;

        rainGain = rainCtx.createGain();
        rainGain.gain.value = Math.max(0.05, volumePct / 100) * 0.34;

        src.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(rainGain);
        rainGain.connect(rainCtx.destination);
        src.start();
        rainSource = src;
      }
    } catch {
      rainEnabled = false;
    }
  } else if (rainSource) {
    try {
      rainSource.stop();
      rainSource.disconnect();
    } catch {
      // Silencieux
    }
    rainSource = null;
  }
  broadcastState();
}

function applyVolume(pct) {
  volumePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 55)));
  if (audioEl) {
    audioEl.volume = volumePct / 100;
  }
  if (rainGain && rainCtx) {
    rainGain.gain.setTargetAtTime(Math.max(0.04, volumePct / 100) * 0.34, rainCtx.currentTime, 0.05);
  }
  broadcastState();
}

function ensureAudioElement() {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.preload = 'none';
  audioEl.volume = volumePct / 100;

  audioEl.addEventListener('playing', () => {
    isPlaying = true;
    isLoading = false;
    lastError = null;
    broadcastState();
  });

  audioEl.addEventListener('waiting', () => {
    if (isPlaying) {
      isLoading = true;
      broadcastState();
    }
  });

  audioEl.addEventListener('error', () => {
    if (!isPlaying && !isLoading) return;
    const station = getStationById(currentStationId);
    if (currentStreamIndex + 1 < station.streams.length) {
      currentStreamIndex++;
      startStreamUrl(station.streams[currentStreamIndex]);
    } else {
      isPlaying = false;
      isLoading = false;
      lastError = 'stream_unavailable';
      broadcastState();
    }
  });

  return audioEl;
}

function startStreamUrl(url) {
  const el = ensureAudioElement();
  el.pause();
  el.src = url;
  el.volume = volumePct / 100;
  el.load();
  el.play().catch(() => {
    if (!isPlaying && !isLoading) return;
    const station = getStationById(currentStationId);
    if (currentStreamIndex + 1 < station.streams.length) {
      currentStreamIndex++;
      startStreamUrl(station.streams[currentStreamIndex]);
    } else {
      isPlaying = false;
      isLoading = false;
      lastError = 'playback_failed';
      broadcastState();
    }
  });
}

function playStation(stationId, vol) {
  if (vol !== undefined) volumePct = Math.max(0, Math.min(100, Math.round(Number(vol) || 55)));
  const station = getStationById(stationId || currentStationId);
  currentStationId = station.id;
  currentStreamIndex = 0;
  isLoading = true;
  isPlaying = false;
  lastError = null;
  broadcastState();
  startStreamUrl(station.streams[0]);
}

function stopPlayback() {
  isPlaying = false;
  isLoading = false;
  lastError = null;
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
    audioEl.load();
  }
  broadcastState();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== 'offscreen-audio') return false;

  if (message.type === 'AUDIO_PLAY') {
    playStation(message.stationId, message.volume);
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === 'AUDIO_STOP') {
    stopPlayback();
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === 'AUDIO_VOLUME') {
    applyVolume(message.volume);
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === 'AUDIO_RAIN') {
    setRainOverlay(message.enabled);
    sendResponse({ ok: true });
    return false;
  }
  if (message.type === 'AUDIO_GET_STATE') {
    sendResponse({
      ok: true,
      state: {
        playing: isPlaying,
        loading: isLoading,
        stationId: currentStationId,
        volume: volumePct,
        rain: rainEnabled,
        error: lastError,
      },
    });
    return false;
  }
  return false;
});
