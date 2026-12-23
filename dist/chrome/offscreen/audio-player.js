import { getStationById } from '../shared/radio-stations.js';
import { sanitizeUrl } from '../shared/sanitizer.js';

let audioEl = null;
let currentStationId = 'lofi';
let currentStreamIndex = 0;
let failoverAttempts = 0;
let isPlaying = false;
let isLoading = false;
let volumePct = 55;
let lastError = null;

function getCurrentStreamInfo() {
  const station = getStationById(currentStationId);
  const entry = station.streams[currentStreamIndex] || station.streams[0];
  return {
    station,
    url: entry.url,
    label: entry.label,
    count: station.streams.length,
  };
}

function buildState() {
  const info = getCurrentStreamInfo();
  return {
    playing: isPlaying,
    loading: isLoading,
    stationId: currentStationId,
    streamIndex: currentStreamIndex,
    streamCount: info.count,
    streamLabel: info.label,
    volume: volumePct,
    error: lastError,
  };
}

function broadcastState() {
  chrome.runtime
    .sendMessage({
      type: 'OFFSCREEN_AUDIO_STATE',
      state: buildState(),
    })
    .catch(() => {});
}

function clampVolume(pct, fallback = 55) {
  const num = Number(pct);
  const safe = Number.isFinite(num) ? num : fallback;
  return Math.max(0, Math.min(100, Math.round(safe)));
}

function applyVolume(pct) {
  volumePct = clampVolume(pct, volumePct);
  if (audioEl) {
    audioEl.volume = volumePct / 100;
  }
  broadcastState();
}

function tryFailover(errCode) {
  if (!isPlaying && !isLoading) return;
  const station = getStationById(currentStationId);
  failoverAttempts++;
  if (failoverAttempts < station.streams.length) {
    currentStreamIndex = (currentStreamIndex + 1) % station.streams.length;
    broadcastState();
    startCurrentStream();
  } else {
    isPlaying = false;
    isLoading = false;
    lastError = errCode;
    broadcastState();
  }
}

function ensureAudioElement() {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.preload = 'none';
  audioEl.volume = volumePct / 100;

  audioEl.addEventListener('playing', () => {
    failoverAttempts = 0;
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
    tryFailover('stream_unavailable');
  });

  return audioEl;
}

function startCurrentStream() {
  const el = ensureAudioElement();
  const { url } = getCurrentStreamInfo();
  const safeUrl = sanitizeUrl(url);
  if (!safeUrl) {
    tryFailover('invalid_stream_url');
    return;
  }
  el.pause();
  el.src = safeUrl;
  el.volume = volumePct / 100;
  el.load();
  el.play().catch(() => {
    tryFailover('playback_failed');
  });
}

function playStation(stationId, vol, streamIdx = 0) {
  if (vol !== undefined) volumePct = clampVolume(vol, volumePct);
  const station = getStationById(stationId || currentStationId);
  currentStationId = station.id;
  currentStreamIndex = ((Number(streamIdx) || 0) % station.streams.length + station.streams.length) % station.streams.length;
  failoverAttempts = 0;
  isLoading = true;
  isPlaying = false;
  lastError = null;
  broadcastState();
  startCurrentStream();
}

function nextStream() {
  const station = getStationById(currentStationId);
  const nextIdx = (currentStreamIndex + 1) % station.streams.length;
  playStation(currentStationId, volumePct, nextIdx);
}

function stopPlayback() {
  isPlaying = false;
  isLoading = false;
  failoverAttempts = 0;
  lastError = null;
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
    audioEl.load();
  }
  broadcastState();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender?.id !== chrome.runtime.id) return false;
  if (message?.target !== 'offscreen-audio') return false;

  if (message.type === 'AUDIO_PLAY') {
    playStation(message.stationId, message.volume, message.streamIndex || 0);
    sendResponse({ ok: true, state: buildState() });
    return false;
  }
  if (message.type === 'AUDIO_NEXT_STREAM') {
    nextStream();
    sendResponse({ ok: true, state: buildState() });
    return false;
  }
  if (message.type === 'AUDIO_STOP') {
    stopPlayback();
    sendResponse({ ok: true, state: buildState() });
    return false;
  }
  if (message.type === 'AUDIO_VOLUME') {
    applyVolume(message.volume);
    sendResponse({ ok: true, state: buildState() });
    return false;
  }
  if (message.type === 'AUDIO_GET_STATE') {
    sendResponse({ ok: true, state: buildState() });
    return false;
  }
  return false;
});
