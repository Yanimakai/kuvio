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
  LN: 'ln',
  OTHER: 'other',
});

export const VALID_MEDIA_TYPES = new Set(Object.values(MEDIA_TYPES));

export const LIMITS = Object.freeze({
  MAX_TITLE_LENGTH: 200,
  MAX_URL_LENGTH: 2048,
  MAX_ALIASES_PER_BOOKMARK: 30,
  MAX_CHAPTER_NUMBER: 100000,
  MIN_CHAPTER_NUMBER: 0,
  MAX_REVIEW_LENGTH: 1000,
});

export const DEFAULT_SETTINGS = Object.freeze({
  minReadTimeSeconds: 15,
  minScrollPercent: 30,
  missclickJumpThreshold: 5,
});