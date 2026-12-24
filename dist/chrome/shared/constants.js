/**
 * Constantes globales et règles de sécurité de l'extension.
 */

export const STORAGE_KEYS = Object.freeze({
  BOOKMARKS: 'bookmarks_v1',
  ALIAS_CACHE: 'alias_cache_v1',
  SETTINGS: 'settings_v1',
  ACTIVITY_LOG: 'activity_log_v1',
});

export const MEDIA_TYPES = Object.freeze({
  MANGA: 'manga',
  MANHWA: 'manhwa',
  MANHUA: 'manhua',
  ANIME: 'anime',
  SERIES: 'series',
  MOVIE: 'movie',
  BOOK: 'book',
  LN: 'ln',
  YOUTUBE: 'youtube',
  OTHER: 'other',
});

export const VALID_MEDIA_TYPES = new Set(Object.values(MEDIA_TYPES));

export const USER_PROFILES = Object.freeze([
  {
    id: 'otaku',
    categories: ['manga', 'manhwa', 'manhua', 'anime', 'ln'],
  },
  {
    id: 'cine',
    categories: ['movie', 'series', 'anime'],
  },
  {
    id: 'reader',
    categories: ['book', 'manga', 'manhwa', 'ln'],
  },
  {
    id: 'all',
    categories: ['manga', 'manhwa', 'manhua', 'anime', 'series', 'movie', 'book', 'ln', 'youtube'],
  },
]);

export const LIMITS = Object.freeze({
  MAX_TITLE_LENGTH: 200,
  MAX_URL_LENGTH: 2048,
  MAX_ALIASES_PER_BOOKMARK: 30,
  MAX_CHAPTER_NUMBER: 100000,
  MIN_CHAPTER_NUMBER: 0,
  MAX_REVIEW_LENGTH: 1000,
});

export const DEFAULT_SETTINGS = Object.freeze({
  minReadTimeSeconds: 10,
  minScrollPercent: 15,
  missclickJumpThreshold: 5,
  skipIntroEnabled: true,
  skipIntroSeconds: 85,
  bingeFlowEnabled: true,
  spoilerShieldEnabled: false,
  spoilerExcludedIds: [],
  ignoredDomains: [],
});