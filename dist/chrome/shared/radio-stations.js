/**
 * Stations radio HTTPS 24/7 100% SANS PUBLICITÉ (radios publiques & communautaires vérifiées).
 * Chaque ambiance dispose de plusieurs flux sans pub commutables en 1 clic ou en secours auto.
 */
export const RADIO_STATIONS = [
  {
    id: 'lofi',
    streams: [
      { url: 'https://ice1.somafm.com/fluid-128-mp3', label: 'SomaFM Fluid' },
      { url: 'https://radio.plaza.one/mp3', label: 'Nightwave Plaza' },
      { url: 'https://ice4.somafm.com/fluid-128-mp3', label: 'SomaFM Fluid #2' },
    ],
  },
  {
    id: 'epic',
    streams: [
      { url: 'https://icecast.radiofrance.fr/francemusiquelabo-midfi.mp3', label: 'France Musique BO' },
      { url: 'https://relay.rainwave.cc/covers.mp3', label: 'Rainwave OST' },
      { url: 'https://relay.rainwave.cc/game.mp3', label: 'Rainwave Game' },
    ],
  },
  {
    id: 'action',
    streams: [
      { url: 'https://stream.nightride.fm/darksynth.mp3', label: 'Nightride Darksynth' },
      { url: 'https://stream.nightride.fm/nightride.mp3', label: 'Nightride Synth' },
      { url: 'https://relay.rainwave.cc/game.mp3', label: 'Rainwave Game' },
    ],
  },
  {
    id: 'sad',
    streams: [
      { url: 'https://icecast.radiofrance.fr/francemusiqueeasyclassique-midfi.mp3', label: 'Classique Doux' },
      { url: 'https://stream.srg-ssr.ch/m/rsc_fr/mp3_128', label: 'Swiss Classic' },
      { url: 'https://ice1.somafm.com/n5md-128-mp3', label: 'SomaFM n5MD' },
    ],
  },
  {
    id: 'mystic',
    streams: [
      { url: 'https://ice1.somafm.com/thistle-128-mp3', label: 'SomaFM Celtic' },
      { url: 'https://relay.rainwave.cc/all.mp3', label: 'Rainwave RPG' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' },
    ],
  },
  {
    id: 'tension',
    streams: [
      { url: 'https://ice5.somafm.com/darkzone-128-mp3', label: 'SomaFM Dark Zone' },
      { url: 'https://stream.nightride.fm/horrorsynth.mp3', label: 'Nightride Horror' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' },
    ],
  },
  {
    id: 'zen',
    streams: [
      { url: 'https://ice1.somafm.com/groovesalad-128-mp3', label: 'Groove Salad' },
      { url: 'https://ice1.somafm.com/lush-128-mp3', label: 'SomaFM Lush' },
      { url: 'https://ice4.somafm.com/dronezone-128-mp3', label: 'SomaFM Drone' },
    ],
  },
];

export function getStationById(id) {
  return RADIO_STATIONS.find((s) => s.id === id) || RADIO_STATIONS[0];
}
