/**
 * Stations radio HTTPS 24/7 gratuites, vérifiées et sans coupure pour le Mode Cinéma.
 * Chaque ambiance dispose de plusieurs miroirs de secours automatiques.
 */
export const RADIO_STATIONS = [
  {
    id: 'lofi',
    streams: [
      'https://0nlineradio.radioho.st/0r-lo-fi',
      'https://streams.ilovemusic.de/iloveradio17.mp3',
      'https://ice1.somafm.com/fluid-128-mp3',
      'https://ice4.somafm.com/fluid-128-mp3',
    ],
  },
  {
    id: 'epic',
    streams: [
      'https://strm112.1.fm/moviesoundtracks_mobile_mp3',
      'https://stream.nightride.fm/darksynth.mp3',
    ],
  },
  {
    id: 'action',
    streams: [
      'https://stream.nightride.fm/darksynth.mp3',
      'https://stream.nightride.fm/nightride.mp3',
    ],
  },
  {
    id: 'sad',
    streams: [
      'https://stream.epic-piano.com/solo-piano',
      'https://ice1.somafm.com/n5md-128-mp3',
      'https://ice6.somafm.com/n5md-128-mp3',
    ],
  },
  {
    id: 'mystic',
    streams: [
      'https://ice1.somafm.com/thistle-128-mp3',
      'https://ice4.somafm.com/dronezone-128-mp3',
      'https://ice1.somafm.com/groovesalad-128-mp3',
    ],
  },
  {
    id: 'tension',
    streams: [
      'https://ice5.somafm.com/darkzone-128-mp3',
      'https://stream.nightride.fm/horrorsynth.mp3',
      'https://ice4.somafm.com/dronezone-128-mp3',
    ],
  },
];

export function getStationById(id) {
  return RADIO_STATIONS.find((s) => s.id === id) || RADIO_STATIONS[0];
}
