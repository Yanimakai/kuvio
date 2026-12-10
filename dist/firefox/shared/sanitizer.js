import { LIMITS, MEDIA_TYPES, VALID_MEDIA_TYPES } from './constants.js';

/**
 * Valide qu'une URL utilise uniquement http:// ou https://.
 * Bloque les schémas dangereux (javascript:, data:, file:, etc.).
 * @param {string} rawUrl
 * @returns {string|null} L'URL normalisée ou null si invalide.
 */
export function sanitizeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;

  const trimmed = rawUrl.trim();
  if (trimmed.length === 0 || trimmed.length > LIMITS.MAX_URL_LENGTH) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Nettoie une chaîne de texte (titre, nom de site) :
 * supprime les caractères de contrôle invisibles et plafonne la longueur.
 * @param {string} rawText
 * @param {number} [maxLength]
 * @returns {string}
 */
export function sanitizeText(rawText, maxLength = LIMITS.MAX_TITLE_LENGTH) {
  if (typeof rawText !== 'string') return '';

  return rawText
    // Supprime les caractères de contrôle ASCII/Unicode invisibles
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    // Normalise les espaces multiples en un seul espace
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalise un titre en clé de comparaison (minuscules, sans accents ni ponctuation)
 * pour détecter les doublons et alimenter le cache d'alias.
 * @param {string} title
 * @returns {string}
 */
export function normalizeTitleKey(title) {
  const clean = sanitizeText(title);
  if (!clean) return '';

  return clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Retire les accents
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]+/g, ' ')
    .trim();
}

/**
 * Valide et convertit un numéro de chapitre (accepte entiers et décimaux ex: 12.5).
 * @param {number|string} rawChapter
 * @returns {number|null}
 */
export function sanitizeChapter(rawChapter) {
  const num = typeof rawChapter === 'number'
    ? rawChapter
    : Number.parseFloat(String(rawChapter).replace(',', '.'));

  if (!Number.isFinite(num)) return null;
  if (num < LIMITS.MIN_CHAPTER_NUMBER || num > LIMITS.MAX_CHAPTER_NUMBER) {
    return null;
  }

  // Arrondit à 2 décimales max pour éviter les erreurs flottantes JS
  return Math.round(num * 100) / 100;
}

/**
 * Valide le type d'œuvre (retourne 'other' par défaut si inconnu).
 * @param {string} rawType
 * @returns {string}
 */
export function sanitizeMediaType(rawType) {
  if (typeof rawType === 'string' && VALID_MEDIA_TYPES.has(rawType)) {
    return rawType;
  }
  return MEDIA_TYPES.OTHER;
}

/**
 * Extrait proprement le nom de domaine d'une URL validée.
 * @param {string} validUrl
 * @returns {string}
 */
export function extractDomain(validUrl) {
  try {
    return new URL(validUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Valide une note entre 0 et 10 au dixième près (accepte virgule ou point).
 */
export function sanitizeRating(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const normalized = typeof raw === 'string' ? raw.replace(',', '.').trim() : raw;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0 || num > 10) return null;
  return Math.round(num * 10) / 10;
}

/**
 * Nettoie un avis personnel en conservant les retours à la ligne.
 */
export function sanitizeReview(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .trim()
    .slice(0, LIMITS.MAX_REVIEW_LENGTH);
}