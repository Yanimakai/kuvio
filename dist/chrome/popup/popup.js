import {
  clearAllBookmarks,
  deleteBookmark,
  getAllBookmarks,
  getSettings,
  prepareBookmark,
  removeFolderFromAllBookmarks,
  restoreBookmark,
  saveBookmarksMap,
  saveSettings,
  updateBookmarkReview,
  upsertBookmark,
} from '../shared/storage.js';
import {
  normalizeTitleKey,
  sanitizeCoverUrl,
  sanitizeFolders,
  sanitizeUrl,
} from '../shared/sanitizer.js';
import { STORAGE_KEYS } from '../shared/constants.js';
import {
  computeActivityStats,
  getActivityLog,
  mergeImportedActivityLog,
  recordReadingActivity,
} from '../shared/activity.js';
import {
  fetchSeasonalAnime,
  getCurrentAndNextSeason,
  getOrBuildTasteProfile,
  rankSeasonalForUser,
} from '../shared/discover.js';
import {
  hasVerifiedBridgeSync,
  loadCustomBridgesMap,
  resolveAdaptationBridge,
  saveCustomBridgePoint,
} from '../shared/bridge.js';
import {
  buildLocalProfileSnapshot,
  computeAffinity,
  decodeProfileCode,
  encodeProfileCode,
  generateAffinityCardBlob,
  generateProfileCardBlob,
  generateRecommendationCardBlob,
} from '../shared/social.js';
import { USER_PROFILES } from '../shared/constants.js';
import { applyTranslations, getLanguage, LANGUAGES, setLanguage, t } from '../shared/i18n.js';
import {
  fetchConnectedAniListEntries,
  fetchConnectedMalEntries,
  fetchConnectedTraktEntries,
  fetchAniListEntries,
  fetchMalEntriesByUsername,
  fetchTraktEntriesByUsername,
  importEntriesIntoStorage,
  parseImdbCsvFile,
  parseMalXmlFile,
} from '../shared/importer.js';

const CATEGORY_ORDER = ['manga', 'manhwa', 'manhua', 'anime', 'series', 'movie', 'book', 'ln', 'youtube', 'other'];
const READING_CATEGORIES = new Set(['manga', 'manhwa', 'manhua', 'ln', 'book']);
const VIDEO_CATEGORIES = new Set(['anime', 'series', 'movie', 'youtube']);
const COMMA_DECIMAL_LANGS = new Set(['fr', 'es', 'pt', 'de', 'it', 'ru', 'id']);
const CATEGORY_I18N_KEY = {
  manga: 'catManga',
  manhwa: 'catManhwa',
  manhua: 'catManhua',
  anime: 'catAnime',
  series: 'catSeries',
  movie: 'catMovie',
  book: 'catBook',
  ln: 'catLn',
  youtube: 'catYoutube',
  other: 'catOther',
};

const PROFILE_NAME_KEY = {
  otaku: 'profileOtaku',
  cine: 'profileCine',
  reader: 'profileReader',
  all: 'profileAll',
};

// Éléments DOM
const listEl = document.getElementById('bookmark-list');
const countBadge = document.getElementById('count-badge');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const statusFilterSelect = document.getElementById('status-filter');
const filterBar = document.getElementById('filter-bar');
const folderBar = document.getElementById('folder-bar');
const btnToggleFolders = document.getElementById('btn-toggle-folders');
const btnSettingsOpenFolders = document.getElementById('btn-settings-open-folders');
const statusMsg = document.getElementById('status-msg');

const editPanel = document.getElementById('edit-panel');
const btnCloseEdit = document.getElementById('btn-close-edit');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const editForm = document.getElementById('edit-form');
const editCoverPreview = document.getElementById('edit-cover-preview');
const btnEditCoverUpload = document.getElementById('btn-edit-cover-upload');
const btnEditCoverAuto = document.getElementById('btn-edit-cover-auto');
const btnEditCoverClear = document.getElementById('btn-edit-cover-clear');
const editCoverFile = document.getElementById('edit-cover-file');
const editCoverUrlInput = document.getElementById('edit-cover-url');
const editTitleInput = document.getElementById('edit-title');
const editTypeSelect = document.getElementById('edit-type');
const editStatusSelect = document.getElementById('edit-status');
const editChapterInput = document.getElementById('edit-chapter');
const editSeasonInput = document.getElementById('edit-season');
const editUrlInput = document.getElementById('edit-url');
const editFoldersField = document.getElementById('edit-folders-field');
const editFoldersChips = document.getElementById('edit-folders-chips');

const foldersPanel = document.getElementById('folders-panel');
const btnCloseFolders = document.getElementById('btn-close-folders');
const folderCreateForm = document.getElementById('folder-create-form');
const folderNewName = document.getElementById('folder-new-name');
const folderColorPicker = document.getElementById('folder-color-picker');
const foldersListEl = document.getElementById('folders-list');
const foldersEmptyEl = document.getElementById('folders-empty');

const manualPanel = document.getElementById('manual-panel');
const manualForm = document.getElementById('manual-form');
const manualTitle = document.getElementById('manual-title');
const manualChapter = document.getElementById('manual-chapter');
const manualType = document.getElementById('manual-type');
const manualUrl = document.getElementById('manual-url');

const mergePanel = document.getElementById('merge-panel');
const mergeInfo = document.getElementById('merge-info');
const mergeTarget = document.getElementById('merge-target');

const bridgePanel = document.getElementById('bridge-panel');
const btnCloseBridge = document.getElementById('btn-close-bridge');
const bridgeAnimeHeader = document.getElementById('bridge-anime-header');
const bridgeContentEl = document.getElementById('bridge-content');

const reviewPanel = document.getElementById('review-panel');
const reviewTargetTitle = document.getElementById('review-target-title');
const reviewViewMode = document.getElementById('review-view-mode');
const reviewViewRating = document.getElementById('review-view-rating');
const reviewViewText = document.getElementById('review-view-text');
const btnCloseReview = document.getElementById('btn-close-review');
const btnReviewRecoCard = document.getElementById('btn-review-reco-card');
const btnEditReview = document.getElementById('btn-edit-review');

const recoPanel = document.getElementById('reco-panel');
const btnCloseReco = document.getElementById('btn-close-reco');
const recoPreviewWrap = document.getElementById('reco-preview-wrap');
const btnRecoDownload = document.getElementById('btn-reco-download');
const btnRecoCopy = document.getElementById('btn-reco-copy');
const btnRecoShare = document.getElementById('btn-reco-share');

const btnOpenSocial = document.getElementById('btn-open-social');
const socialPanel = document.getElementById('social-panel');
const btnCloseSocial = document.getElementById('btn-close-social');
const btnSocialTabProfile = document.getElementById('btn-social-tab-profile');
const btnSocialTabAffinity = document.getElementById('btn-social-tab-affinity');
const socialPaneProfile = document.getElementById('social-pane-profile');
const socialPaneAffinity = document.getElementById('social-pane-affinity');
const socialPseudoInput = document.getElementById('social-pseudo-input');
const socialProfileSummary = document.getElementById('social-profile-summary');
const btnCopyProfileCode = document.getElementById('btn-copy-profile-code');
const btnProfilePng = document.getElementById('btn-profile-png');
const btnProfileCopyImg = document.getElementById('btn-profile-copy-img');
const affinityCodeInput = document.getElementById('affinity-code-input');
const btnComputeAffinity = document.getElementById('btn-compute-affinity');
const affinityResultEl = document.getElementById('affinity-result');

const reviewEditMode = document.getElementById('review-edit-mode');
const ratingInput = document.getElementById('rating-input');
const ratingLiveStars = document.getElementById('rating-live-stars');
const btnClearRating = document.getElementById('btn-clear-rating');
const reviewText = document.getElementById('review-text');
const reviewCount = document.getElementById('review-count');
const btnCancelReview = document.getElementById('btn-cancel-review');
const btnSaveReview = document.getElementById('btn-save-review');

let activeReviewBookmark = null;

const btnToggleManual = document.getElementById('btn-toggle-manual');
const btnToggleDiscover = document.getElementById('btn-toggle-discover');
const discoverAvailDot = document.getElementById('discover-avail-dot');
const discoverPanel = document.getElementById('discover-panel');
const btnCloseDiscover = document.getElementById('btn-close-discover');
const btnDiscoverRefresh = document.getElementById('btn-discover-refresh');
const btnDiscoverTabCalendar = document.getElementById('btn-discover-tab-calendar');
const btnDiscoverTabSeasonal = document.getElementById('btn-discover-tab-seasonal');
const discoverPaneCalendar = document.getElementById('discover-pane-calendar');
const discoverPaneSeasonal = document.getElementById('discover-pane-seasonal');
const calendarTypeFilterEl = document.getElementById('calendar-type-filter');
const calendarDayStrip = document.getElementById('calendar-day-strip');
const calendarListEl = document.getElementById('calendar-list');
const btnSeasonCurrent = document.getElementById('btn-season-current');
const btnSeasonNext = document.getElementById('btn-season-next');
const discoverStatusFilter = document.getElementById('discover-status-filter');
const discoverTasteBox = document.getElementById('discover-taste-box');
const discoverTasteChips = document.getElementById('discover-taste-chips');
const discoverTipEl = document.getElementById('discover-tip');
const discoverListEl = document.getElementById('discover-list');
const btnCancelManual = document.getElementById('btn-cancel-manual');
const btnCancelMerge = document.getElementById('btn-cancel-merge');
const btnConfirmMerge = document.getElementById('btn-confirm-merge');
const btnExport = document.getElementById('btn-export');
const btnImport = document.getElementById('btn-import');
const fileImport = document.getElementById('file-import');

const btnToggleStats = document.getElementById('btn-toggle-stats');
const statsPanel = document.getElementById('stats-panel');
const btnCloseStats = document.getElementById('btn-close-stats');
const statsKpis = document.getElementById('stats-kpis');
const statsBreakdown = document.getElementById('stats-breakdown');
const statsTopSection = document.getElementById('stats-top-section');
const statsTopList = document.getElementById('stats-top-list');
const statsPanelTitle = document.getElementById('stats-panel-title');
const btnStatsModeReading = document.getElementById('btn-stats-mode-reading');
const btnStatsModeVideo = document.getElementById('btn-stats-mode-video');
const statsCatFilters = document.getElementById('stats-cat-filters');
const statsWatchTimeEl = document.getElementById('stats-watchtime');
const statsStreakPill = document.getElementById('stats-streak-pill');
const statsActivityGrid = document.getElementById('stats-activity-grid');
const statsActivityChart = document.getElementById('stats-activity-chart');

const btnToggleTierlist = document.getElementById('btn-toggle-tierlist');
const tierlistPanel = document.getElementById('tierlist-panel');
const btnCloseTierlist = document.getElementById('btn-close-tierlist');
const tlCategories = document.getElementById('tl-categories');
const btnTlAdvanced = document.getElementById('btn-tl-advanced');
const btnTlReset = document.getElementById('btn-tl-reset');
const tlAdvancedBox = document.getElementById('tl-advanced-box');
const tlTiersList = document.getElementById('tl-tiers-list');
const btnTlAddTier = document.getElementById('btn-tl-add-tier');
const btnGenerateTierlist = document.getElementById('btn-generate-tierlist');

const btnToggleSettings = document.getElementById('btn-toggle-settings');
const settingsPanel = document.getElementById('settings-panel');
const btnCloseSettings = document.getElementById('btn-close-settings');
const settingsCategories = document.getElementById('settings-categories');
const settingResumeScroll = document.getElementById('setting-resume-scroll');
const settingAutoScroll = document.getElementById('setting-auto-scroll');
const settingBingeFlow = document.getElementById('setting-binge-flow');
const settingSpoilerShield = document.getElementById('setting-spoiler-shield');
const spoilerExcludedRow = document.getElementById('spoiler-excluded-row');
const spoilerExcludedCount = document.getElementById('spoiler-excluded-count');
const btnSpoilerResetExclusions = document.getElementById('btn-spoiler-reset-exclusions');
const settingCinemaMode = document.getElementById('setting-cinema-mode');
const settingYtLongVideos = document.getElementById('setting-yt-long-videos');
const settingMisclickGuard = document.getElementById('setting-misclick-guard');
const settingVideoSpeed = document.getElementById('setting-video-speed');
const settingSkipIntro = document.getElementById('setting-skip-intro');
const settingSkipIntroSec = document.getElementById('setting-skip-intro-sec');
const btnSkipIntroDec = document.getElementById('btn-skip-intro-dec');
const btnSkipIntroInc = document.getElementById('btn-skip-intro-inc');
const settingIgnoreSiteRow = document.getElementById('setting-ignore-site-row');
const settingIgnoreSiteHost = document.getElementById('setting-ignore-site-host');
const settingIgnoreCurrentSite = document.getElementById('setting-ignore-current-site');
const ignoredDomainsListEl = document.getElementById('ignored-domains-list');
const ignoredDomainsEmptyEl = document.getElementById('ignored-domains-empty');
const btnReportSite = document.getElementById('btn-report-site');
const storageMeterValueEl = document.getElementById('storage-meter-value');
const storageMeterFillEl = document.getElementById('storage-meter-fill');
const btnOpenWelcome = document.getElementById('btn-open-welcome');
let activeTabHostForRules = '';
let activeTabPathForRules = '';
const settingLanguage = document.getElementById('setting-language');
const settingTheme = document.getElementById('setting-theme');
const btnOpenImport = document.getElementById('btn-open-import');
const importPanel = document.getElementById('import-panel');
const btnOpenClearAll = document.getElementById('btn-open-clear-all');
const clearAllPanel = document.getElementById('clear-all-panel');
const btnCloseClearAll = document.getElementById('btn-close-clear-all');
const clearAllWarning = document.getElementById('clear-all-warning');
const btnClearBackup = document.getElementById('btn-clear-backup');
const clearAllPromptLabel = document.getElementById('clear-all-prompt-label');
const clearAllInput = document.getElementById('clear-all-input');
const btnCancelClearAll = document.getElementById('btn-cancel-clear-all');
const btnConfirmClearAll = document.getElementById('btn-confirm-clear-all');
const btnCloseImport = document.getElementById('btn-close-import');
const importSource = document.getElementById('import-source');
const importUsernameField = document.getElementById('import-username-field');
const importUsername = document.getElementById('import-username');
const importFileField = document.getElementById('import-file-field');
const importMalFile = document.getElementById('import-mal-file');
const importTraktClientField = document.getElementById('import-trakt-client-field');
const importTraktClient = document.getElementById('import-trakt-client');
const importCsvField = document.getElementById('import-csv-field');
const importImdbFile = document.getElementById('import-imdb-file');
const importMediaField = document.getElementById('import-media-field');
const importStatusRowCurrent = document.getElementById('import-status-row-current');
const importStatusRowCompleted = document.getElementById('import-status-row-completed');
const importStatusRowOnHold = document.getElementById('import-status-row-onhold');
const importStatusRowDropped = document.getElementById('import-status-row-dropped');
const importIncAnime = document.getElementById('import-inc-anime');
const importIncManga = document.getElementById('import-inc-manga');
const importStatusCurrent = document.getElementById('import-status-current');
const importStatusCompleted = document.getElementById('import-status-completed');
const importStatusOnHold = document.getElementById('import-status-onhold');
const importStatusDropped = document.getElementById('import-status-dropped');
const importStatusPlanning = document.getElementById('import-status-planning');
const importProgress = document.getElementById('import-progress');
const btnRunImport = document.getElementById('btn-run-import');

const IS_FIREFOX = /\bFirefox\//i.test(navigator.userAgent);
const POPUP_URL_PARAMS = new URLSearchParams(window.location.search);
let IS_TAB_MODE = POPUP_URL_PARAMS.get('tab') === '1';

const firefoxPermBanner = document.getElementById('firefox-perm-banner');
const btnFfGrantPerm = document.getElementById('btn-ff-grant-perm');

const SUPPORTS_SIDE_PANEL = Boolean(chrome.sidePanel?.setPanelBehavior);
const settingSidePanelRow = document.getElementById('setting-sidepanel-row');
const settingSidePanel = document.getElementById('setting-sidepanel');
let currentWindowId = null;
let isSidePanelMode = false;

const settingsMergedList = document.getElementById('settings-merged-list');
const settingsMergeControls = document.getElementById('settings-merge-controls');
const settingsMergeEmpty = document.getElementById('settings-merge-empty');
const mergeCatA = document.getElementById('merge-cat-a');
const mergeCatB = document.getElementById('merge-cat-b');
const btnAddCatMerge = document.getElementById('btn-add-cat-merge');

const btnStatsDownload = document.getElementById('btn-stats-download');
const btnStatsCopy = document.getElementById('btn-stats-copy');
const btnStatsShare = document.getElementById('btn-stats-share');

let appSettings = {
  enabledCategories: ['manga', 'manhwa', 'manhua', 'anime', 'series', 'ln'],
  mergedCategories: [],
  resumeScrollEnabled: true,
  autoScrollEnabled: true,
  cinemaModeEnabled: true,
  language: 'en',
  theme: 'dark',
};

// État local de l'interface
let allBookmarks = [];
let activeFilter = 'all';

function saveSessionFilter(val) {
  chrome.storage.session?.set({ mt_active_filter: val }).catch(() => {});
}
let activeSort = localStorage.getItem('mt_active_sort') || 'recent';
let searchQuery = '';
let activeStatusFilter = 'all';
let activeFolderFilter = null;
let mergeSourceId = null;

const FOLDER_COLORS = [
  '#f5b841',
  '#f472b6',
  '#60a5fa',
  '#34d399',
  '#a78bfa',
  '#fb923c',
  '#f87171',
  '#94a3b8',
];
let selectedNewFolderColor = FOLDER_COLORS[0];
let activeEditBookmark = null;
let editDraftCoverUrl = null;
let editDraftCustomCover = false;
let activityLogCache = null;
let customBridgesCache = {};

function getFoldersList() {
  return Array.isArray(appSettings.folders) ? appSettings.folders : [];
}

function renderFolderBar() {
  if (!folderBar) return;
  const folders = getFoldersList();

  if (activeFolderFilter && !folders.some((f) => f.id === activeFolderFilter)) {
    activeFolderFilter = null;
  }

  btnToggleFolders?.classList.toggle('has-active-folder', Boolean(activeFolderFilter));

  if (folders.length === 0) {
    folderBar.classList.add('hidden');
    folderBar.replaceChildren();
    return;
  }

  const enabled = appSettings.enabledCategories || [];
  const counts = new Map();
  for (const bm of allBookmarks) {
    if (enabled.length > 0 && !enabled.includes(bm.type)) continue;
    if (!Array.isArray(bm.folders)) continue;
    for (const fid of bm.folders) {
      counts.set(fid, (counts.get(fid) || 0) + 1);
    }
  }

  folderBar.classList.remove('hidden');
  folderBar.replaceChildren();

  for (const folder of folders) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `folder-chip${activeFolderFilter === folder.id ? ' active' : ''}`;

    const dot = document.createElement('span');
    dot.className = 'folder-dot';
    dot.style.background = folder.color || '#f5b841';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = folder.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'folder-chip-count';
    countSpan.textContent = String(counts.get(folder.id) || 0);

    btn.append(dot, nameSpan, countSpan);
    btn.addEventListener('click', () => {
      activeFolderFilter = activeFolderFilter === folder.id ? null : folder.id;
      renderFolderBar();
      renderList();
    });
    folderBar.appendChild(btn);
  }
}

function getCategoryLabel(cat) {
  return t(CATEGORY_I18N_KEY[cat] || 'catOther');
}

function getGroupLabel(cats) {
  return cats.map(getCategoryLabel).join(' / ');
}

function getActiveFilterTypes() {
  if (!activeFilter || activeFilter === 'all') return null;
  const types = activeFilter.split(',').filter(Boolean);
  return types.length > 0 ? types : null;
}

function getSortCountMode() {
  const types = getActiveFilterTypes();
  if (!types) return null;
  if (types.every((type) => READING_CATEGORIES.has(type))) return 'chapters';
  if (types.every((type) => VIDEO_CATEGORIES.has(type))) return 'episodes';
  return null;
}

function updateSortOptions() {
  const mode = getSortCountMode();
  const options = [
    { value: 'recent', label: t('sortRecent') },
    { value: 'rating_desc', label: t('sortRating') },
    { value: 'rating_asc', label: t('sortRatingAsc') },
  ];

  if (mode === 'chapters') {
    options.push(
      { value: 'chapter_desc', label: t('sortChapters') },
      { value: 'chapter_asc', label: t('sortChaptersAsc') }
    );
  } else if (mode === 'episodes') {
    options.push(
      { value: 'chapter_desc', label: t('sortEpisodesDesc') },
      { value: 'chapter_asc', label: t('sortEpisodesAsc') }
    );
  }

  options.push(
    { value: 'status_watching', label: t('sortStatusWatching') },
    { value: 'status_completed', label: t('sortStatusCompleted') },
    { value: 'title_asc', label: t('sortTitle') }
  );

  if (!options.some((o) => o.value === activeSort)) {
    activeSort = 'recent';
  }

  sortSelect.replaceChildren();
  for (const optData of options) {
    const opt = document.createElement('option');
    opt.value = optData.value;
    opt.textContent = optData.label;
    sortSelect.appendChild(opt);
  }
  sortSelect.value = activeSort;
}

function getEnabledTabs() {
  const enabled = appSettings.enabledCategories || [];
  const merged = appSettings.mergedCategories || [];
  const emitted = new Set();
  const tabs = [];

  for (const cat of CATEGORY_ORDER) {
    if (!enabled.includes(cat) || emitted.has(cat)) continue;
    if (cat === 'other' && !allBookmarks.some((bm) => bm.type === 'other')) continue;

    const group = merged.find((g) => g.includes(cat));
    if (group && group.length >= 2) {
      const validGroup = CATEGORY_ORDER.filter((c) => group.includes(c) && enabled.includes(c));
      if (validGroup.length >= 2) {
        validGroup.forEach((c) => emitted.add(c));
        tabs.push({
          key: validGroup.join(','),
          types: validGroup,
          label: getGroupLabel(validGroup),
        });
        continue;
      }
    }

    emitted.add(cat);
    tabs.push({
      key: cat,
      types: [cat],
      label: getCategoryLabel(cat),
    });
  }

  return tabs;
}

function renderFilterBar() {
  const tabs = getEnabledTabs();
  const validKeys = new Set(['all', ...tabs.map((tab) => tab.key)]);

  if (!validKeys.has(activeFilter)) {
    activeFilter = 'all';
    saveSessionFilter('all');
  }

  filterBar.replaceChildren();

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `chip${activeFilter === 'all' ? ' active' : ''}`;
  allBtn.dataset.type = 'all';
  allBtn.textContent = t('filterAll');
  filterBar.appendChild(allBtn);

  for (const tab of tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${activeFilter === tab.key ? ' active' : ''}`;
    btn.dataset.type = tab.key;
    btn.textContent = tab.label;
    filterBar.appendChild(btn);
  }

  updateSortOptions();
}

function pruneMergedCategories(enabledCategories, mergedCategories) {
  const used = new Set();
  const cleaned = [];
  for (const group of mergedCategories || []) {
    if (!Array.isArray(group)) continue;
    const valid = [];
    for (const cat of CATEGORY_ORDER) {
      if (group.includes(cat) && enabledCategories.includes(cat) && !used.has(cat)) {
        used.add(cat);
        valid.push(cat);
      }
    }
    if (valid.length >= 2) {
      cleaned.push(valid);
    }
  }
  return cleaned;
}

function syncMergeSelectB() {
  if (mergeCatA.value && mergeCatB.value === mergeCatA.value) {
    const otherOpt = Array.from(mergeCatB.options).find((o) => o.value !== mergeCatA.value);
    if (otherOpt) mergeCatB.value = otherOpt.value;
  }
}

function renderCategoryMergeSettings() {
  if (!settingsMergedList || !settingsMergeControls) return;

  const merged = appSettings.mergedCategories || [];
  settingsMergedList.replaceChildren();

  merged.forEach((group, idx) => {
    const row = document.createElement('div');
    row.className = 'merged-item';

    const label = document.createElement('span');
    label.textContent = getGroupLabel(group);

    const btnUnmerge = document.createElement('button');
    btnUnmerge.type = 'button';
    btnUnmerge.className = 'btn-small btn-danger';
    btnUnmerge.textContent = '✕';
    btnUnmerge.addEventListener('click', async () => {
      const nextMerged = merged.filter((_, i) => i !== idx);
      appSettings = await saveSettings({ mergedCategories: nextMerged });
      applySettingsToUI();
      renderList();
      showStatus(t('settingsSaved'));
    });

    row.append(label, btnUnmerge);
    settingsMergedList.appendChild(row);
  });

  const tabs = getEnabledTabs();
  if (tabs.length < 2) {
    settingsMergeControls.classList.add('hidden');
    settingsMergeEmpty?.classList.remove('hidden');
    return;
  }

  settingsMergeControls.classList.remove('hidden');
  settingsMergeEmpty?.classList.add('hidden');

  mergeCatA.replaceChildren();
  mergeCatB.replaceChildren();

  for (const tab of tabs) {
    const optA = document.createElement('option');
    optA.value = tab.key;
    optA.textContent = tab.label;
    mergeCatA.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = tab.key;
    optB.textContent = tab.label;
    mergeCatB.appendChild(optB);
  }

  mergeCatA.selectedIndex = 0;
  mergeCatB.selectedIndex = 1;
}

let statusTimeoutId = null;

function showStatus(text, isError = false, options = {}) {
  const { actionLabel = null, onAction = null, duration = actionLabel ? 5500 : 3500 } = options;

  if (statusTimeoutId) {
    clearTimeout(statusTimeoutId);
    statusTimeoutId = null;
  }

  statusMsg.replaceChildren();

  const textSpan = document.createElement('span');
  textSpan.className = 'status-msg-text';
  textSpan.textContent = text;
  statusMsg.appendChild(textSpan);

  if (actionLabel && typeof onAction === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'btn-status-undo';
    actionBtn.textContent = actionLabel;
    actionBtn.addEventListener('click', async () => {
      actionBtn.disabled = true;
      if (statusTimeoutId) {
        clearTimeout(statusTimeoutId);
        statusTimeoutId = null;
      }
      await onAction();
    });
    statusMsg.appendChild(actionBtn);
  }

  statusMsg.classList.toggle('error', Boolean(isError));
  statusMsg.classList.remove('hidden');

  statusTimeoutId = setTimeout(() => {
    statusMsg.classList.add('hidden');
    statusTimeoutId = null;
  }, duration);
}

function formatRelativeDate(timestamp) {
  if (!timestamp) return '';
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) return t('relJustNow');
  if (diffMin < 60) return t('relMinutesAgo').replace('{n}', String(diffMin));
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t('relHoursAgo').replace('{n}', String(diffHours));
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return t('relDaysAgo').replace('{n}', String(diffDays));
  return new Date(timestamp).toLocaleDateString(appSettings.language || 'en');
}

function formatTimecode(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

function formatEpisodePill(bm) {
  const isVideo = VIDEO_CATEGORIES.has(bm.type);
  const lang = getLanguage();

  // Films : affiche "Vu ✓" ou le timecode (jamais "Ép. 1")
  if (bm.type === 'movie') {
    const totalSec = Number(bm.duration) > 0 ? Number(bm.duration) : 0;
    const isMovieDone =
      Boolean(bm.episodeCompleted) ||
      bm.status === 'completed' ||
      (totalSec > 0 && Number(bm.timestamp) / totalSec >= 0.9);
    if (isMovieDone) {
      return { text: `${t('unitWatched')} ✓`, done: true };
    }
    if (bm.timestamp > 10) {
      const durPart = totalSec > 60 ? ` / ${formatTimecode(totalSec)}` : '';
      return { text: `${formatTimecode(bm.timestamp)}${durPart}`, done: false };
    }
    return { text: t('unitMovie'), done: false };
  }

  // YouTube : playlist (#N · mm:ss) ou vidéo longue (mm:ss / hh:mm:ss)
  if (bm.type === 'youtube') {
    const isPlaylist = String(bm.id || '').startsWith('yt_pl_') || Number(bm.chapter) > 1;
    const totalSec = Number(bm.duration) > 0 ? Number(bm.duration) : 0;
    const isDone =
      Boolean(bm.episodeCompleted) ||
      bm.status === 'completed' ||
      (totalSec > 0 && Number(bm.timestamp) / totalSec >= 0.9);
    if (isPlaylist) {
      const base = `${t('unitVideoShort')} ${bm.chapter || 1}`;
      if (isDone) return { text: `${base} ✓`, done: true };
      if (bm.timestamp > 10) return { text: `${base} · ${formatTimecode(bm.timestamp)}`, done: false };
      return { text: base, done: false };
    }
    if (isDone) return { text: `${t('unitWatched')} ✓`, done: true };
    if (bm.timestamp > 10) {
      const durPart = totalSec > 60 ? ` / ${formatTimecode(totalSec)}` : '';
      return { text: `${formatTimecode(bm.timestamp)}${durPart}`, done: false };
    }
    return { text: t('catYoutube'), done: false };
  }

  if (isVideo) {
    const seasonPrefix = bm.season ? `S${bm.season} ` : '';
    const epBase = lang === 'zh' ? `第${bm.chapter}集` : `${t('unitEpShort')} ${bm.chapter}`;
    const epLabel = `${seasonPrefix}${epBase}`;

    const totalSec =
      Number(bm.duration) > 0
        ? Number(bm.duration)
        : Number(bm.episodeDuration) > 0
          ? Number(bm.episodeDuration) * 60
          : 0;

    const isEpDone =
      Boolean(bm.episodeCompleted) ||
      bm.status === 'completed' ||
      (totalSec > 0 && Number(bm.timestamp) / totalSec >= 0.9);

    if (isEpDone) {
      return { text: `${epLabel} ✓`, done: true };
    }
    if (bm.timestamp > 10) {
      return { text: `${epLabel} · ${formatTimecode(bm.timestamp)}`, done: false };
    }
    return { text: epLabel, done: false };
  }

  // Mangas / Manhwas / Livres / LN
  const chBase = lang === 'zh' ? `第${bm.chapter}话` : `${t('unitChShort')} ${bm.chapter}`;
  const pct = Math.max(0, Math.min(100, Math.round(Number(bm.chapterProgress) || 0)));
  const displayPct = pct >= 95 ? 100 : pct;
  if (displayPct >= 100 || bm.status === 'completed') {
    return { text: `${chBase} ✓`, done: true };
  }
  const pctSuffix = displayPct >= 5 ? ` · ${displayPct}%` : '';
  return { text: `${chBase}${pctSuffix}`, done: false };
}

function getStatusOptions() {
  return [
    { value: 'watching', label: t('statusWatching') },
    { value: 'completed', label: t('statusCompleted') },
    { value: 'on_hold', label: t('statusOnHold') },
    { value: 'dropped', label: t('statusDropped') },
    { value: 'planning', label: t('statusPlanning') },
  ];
}

function getEffectiveStatus(bm) {
  if (['watching', 'completed', 'on_hold', 'dropped', 'planning'].includes(bm.status)) {
    return bm.status;
  }
  if (bm.timestamp > 0 || Number(bm.chapter) > 0) return 'watching';
  return 'none';
}

function closeAllStatusMenus() {
  document.querySelectorAll('.status-menu, .chapter-menu, .card-more-menu, .rewatch-popover').forEach((menu) => menu.remove());
}

document.addEventListener('click', closeAllStatusMenus);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const openMenus = document.querySelectorAll('.status-menu, .chapter-menu, .card-more-menu, .rewatch-popover');
  if (openMenus.length > 0) {
    closeAllStatusMenus();
    return;
  }
  const hasOpenPanel =
    typeof ALL_PANELS !== 'undefined' &&
    ALL_PANELS.some((p) => p && p !== welcomePanel && !p.classList.contains('hidden'));
  if (hasOpenPanel) {
    closeAllPanels();
  }
});

function notifyTrackerSync(bookmark, options = {}) {
  if (!bookmark?.id) return;
  chrome.runtime
    .sendMessage({
      type: 'TRACKER_SYNC_BOOKMARK',
      bookmark,
      allowAutoComplete: options.allowAutoComplete !== false,
    })
    .catch(() => {});
}
function createStatusBadgeEl(bm) {
  const effective = getEffectiveStatus(bm);
  if (effective === 'none') return null;

  const statusOptions = getStatusOptions();
  const currentOpt =
    statusOptions.find((opt) => opt.value === effective) || statusOptions[0];

  const wrapper = document.createElement('div');
  wrapper.className = 'status-picker';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `status-badge status-${currentOpt.value}`;
  btn.textContent = currentOpt.label;
  btn.title = t('tooltipChangeStatus');

  btn.addEventListener('click', (e) => {
    e.stopPropagation();

    const existingMenu = wrapper.querySelector('.status-menu');
    closeAllStatusMenus();
    if (existingMenu) return;

    const menu = document.createElement('div');
    menu.className = 'status-menu';

    for (const opt of statusOptions) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `status-menu-item${opt.value === effective ? ' is-active' : ''}`;
      item.textContent = opt.label;

      item.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        if (opt.value === effective) return;

        try {
          const updated = await upsertBookmark({ ...bm, status: opt.value });
          Object.assign(bm, updated);
          notifyTrackerSync(updated, { allowAutoComplete: false });
          renderList();
        } catch (err) {
          showStatus(err?.message || t('errStatusUpdate'), true);
        }
      });

      menu.appendChild(item);
    }

    wrapper.appendChild(menu);

    const listTop = listEl ? listEl.getBoundingClientRect().top : 0;
    if (menu.getBoundingClientRect().top < listTop + 4) {
      menu.classList.add('status-menu--down');
    }
  });

  wrapper.appendChild(btn);
  return wrapper;
}

function createChapterPillEl(bm) {
  
  const wrapper = document.createElement('div');
  wrapper.className = 'chapter-picker';

  const pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'chapter-pill';
  const pillInfo = formatEpisodePill(bm);
  pill.textContent = pillInfo.text;
  if (pillInfo.done) pill.classList.add('pill-completed');
  pill.title = VIDEO_CATEGORIES.has(bm.type)
    ? t('tooltipEditEpisode')
    : t('tooltipEditChapter');

  pill.addEventListener('click', (e) => {
    e.stopPropagation();

    const existingMenu = wrapper.querySelector('.chapter-menu');
    closeAllStatusMenus();
    if (existingMenu) return;

    const menu = document.createElement('div');
    menu.className = 'chapter-menu';
    menu.addEventListener('click', (ev) => ev.stopPropagation());

    const btnMinus = document.createElement('button');
    btnMinus.type = 'button';
    btnMinus.className = 'chapter-menu-btn';
    btnMinus.textContent = '−';

    

    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.step = 'any';
    input.className = 'chapter-menu-input';
    input.value = String(Number(bm.chapter) || 0);

    const btnPlus = document.createElement('button');
    btnPlus.type = 'button';
    btnPlus.className = 'chapter-menu-btn';
    btnPlus.textContent = '+';

    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.className = 'chapter-menu-btn chapter-menu-ok';
    btnOk.textContent = '✓';

    btnMinus.addEventListener('click', () => {
      const cur = Number(input.value) || 0;
      input.value = String(Math.max(0, Math.floor(cur) - 1));
    });

    btnPlus.addEventListener('click', () => {
      const cur = Number(input.value) || 0;
      input.value = String(Math.floor(cur) + 1);
    });

    const applyValue = async () => {
      const nextVal = Number(input.value);
      if (!Number.isFinite(nextVal) || nextVal < 0) return;
      closeAllStatusMenus();
      if (nextVal === (Number(bm.chapter) || 0)) return;

      const prevChapter = Number(bm.chapter) || 0;
      const nextStatus = bm.status === 'planning' && nextVal > 0 ? 'watching' : bm.status;
      try {
        const updated = await upsertBookmark({
          ...bm,
          chapter: nextVal,
          timestamp: 0,
          chapterProgress: 0,
          episodeCompleted: false,
          status: nextStatus,
        });
        if (!VIDEO_CATEGORIES.has(updated.type) && nextVal > prevChapter) {
          await recordReadingActivity({
            bookmarkId: updated.id,
            type: updated.type,
            previousChapter: prevChapter,
            newChapter: nextVal,
          });
        }
        Object.assign(bm, updated);
        notifyTrackerSync(updated);
        renderList();
      } catch (err) {
        showStatus(err?.message || t('errUpdate'), true);
      }
    };

    btnOk.addEventListener('click', applyValue);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') applyValue();
    });

    menu.append(btnMinus, input, btnPlus, btnOk);
    wrapper.appendChild(menu);

    const listTop = listEl ? listEl.getBoundingClientRect().top : 0;
    if (menu.getBoundingClientRect().top < listTop + 4) {
      menu.classList.add('chapter-menu--down');
    }

    input.focus();
    input.select();
  });

  wrapper.appendChild(pill);
  return wrapper;
}

async function loadBookmarks() {
  const dict = await getAllBookmarks();
  allBookmarks = Object.values(dict).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const enabled = appSettings.enabledCategories || [];
  const visibleCount = allBookmarks.filter((bm) => enabled.includes(bm.type)).length;
  countBadge.textContent = String(visibleCount);
  updateDiscoverLiveDot();
  renderFilterBar();
  renderFolderBar();
  renderList();
  if (!statsPanel.classList.contains('hidden')) {
    renderStats();
  }
  if (discoverPanel && !discoverPanel.classList.contains('hidden')) {
    if (activeDiscoverTab === 'calendar') renderCalendarPane();
    else renderDiscoverCards();
  }
  if (foldersPanel && !foldersPanel.classList.contains('hidden')) {
    renderFoldersManager();
  }
}

function isValidFirstChapterUrl(bm) {
  if (!bm?.firstUrl) return false;
  const fc = Number(bm.firstChapter);
  if (!Number.isFinite(fc) || fc < 0 || fc > 1) return false;
  try {
    const u = new URL(bm.firstUrl);
    const epParam = u.searchParams.get('episode_no');
    if (epParam && Number(epParam) > 1.5) return false;
    const m = u.pathname.match(
      /(?:chapter|chapitre|cap[íi]tulo|kapitel|capitolo|episode|ep|ch)[-_/.=]?0*(\d+(?:[.,]\d{1,2})?)\b/i
    );
    if (m?.[1] && Number.parseFloat(m[1].replace(',', '.')) > 1.5) return false;
  } catch {
    return false;
  }
  return true;
}

function buildRestartUrl(bm) {
  if (!bm?.url) return bm?.url || '';
  if (bm.type === 'movie') return bm.url;

  // Niveau 1 : URL du Ch. 1 / Ép. 1 (ou Prologue ch. 0) déjà mémorisée et vérifiée
  if (isValidFirstChapterUrl(bm)) {
    return bm.firstUrl;
  }

  // Niveau 2 : réécriture prudente uniquement sur les motifs explicites sûrs (sans ID opaque)
  const curCh = Number(bm.chapter) || 0;
  if (bm.type !== 'youtube' && curCh > 1) {
    try {
      const u = new URL(bm.url);
      const isOpaqueHost =
        /(?:^|\.)(netflix|disneyplus|primevideo|crunchyroll|mangadex|comick|scan-manga)\./i.test(u.hostname);
      const hasOpaquePathId =
        /_\d{4,}(?:\.html?)?$/i.test(u.pathname) ||
        /[0-9a-f]{8}-[0-9a-f]{4}-/i.test(u.pathname);

      if (!isOpaqueHost && !hasOpaquePathId) {
        const chStr = String(curCh);
        const escaped = chStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        if (u.searchParams.has('episode_no') && Number(u.searchParams.get('episode_no')) === curCh) {
          u.searchParams.set('episode_no', '1');
          return u.toString();
        }

        const safePathRe = new RegExp(
          `((?:chapter|chapitre|cap[íi]tulo|kapitel|capitolo|episode|ep|ch|c)[-_/.]?)0*${escaped}((?:[-_](?:vf|vostfr|fr|en|eng|raw|sub|dub|hd))?(?:\\.html?)?/?$)`,
          'i'
        );
        if (safePathRe.test(u.pathname)) {
          u.pathname = u.pathname.replace(safePathRe, '$11$2');
          return u.toString();
        }
      }
    } catch {
      // Garde l'URL d'origine si non parsable
    }
  }

  // Niveau 3 : page fiche de la série si connue, sinon repli sûr (jamais de 404 ni d'ancien ch. 425 empoisonné)
  return bm.seriesUrl || (isValidFirstChapterUrl(bm) ? bm.firstUrl : null) || bm.url;
}

async function clearSavedResumeForUrl(rawUrl) {
  if (!rawUrl) return;
  let normKey = '';
  try {
    const u = new URL(rawUrl);
    u.hash = '';
    ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'ref'].forEach((p) =>
      u.searchParams.delete(p)
    );
    u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    normKey = `${u.origin.toLowerCase()}${u.pathname}${u.search}`;
  } catch {
    normKey = String(rawUrl).split('#')[0].replace(/\/+$/, '');
  }
  if (!normKey) return;

  try {
    const keysToCheck = ['scroll_positions_v1', 'video_resume_v1'];
    const data = await chrome.storage.local.get(keysToCheck);
    const updates = {};
    for (const storeKey of keysToCheck) {
      const map = data?.[storeKey];
      if (!map || typeof map !== 'object') continue;
      let changed = false;
      for (const candidate of [normKey, `${normKey}/`]) {
        if (Object.prototype.hasOwnProperty.call(map, candidate)) {
          delete map[candidate];
          changed = true;
        }
      }
      if (changed) updates[storeKey] = map;
    }
    if (Object.keys(updates).length > 0) {
      await chrome.storage.local.set(updates);
    }
  } catch {
    // Silencieux si storage indisponible
  }
}

function formatPreviousPosition(bm) {
  if (!bm) return '';
  if (bm.type === 'movie') {
    const ts = Number(bm.previousTimestamp) || 0;
    if (ts <= 0) return '';
    const h = Math.floor(ts / 3600);
    const m = Math.floor((ts % 3600) / 60);
    const s = Math.floor(ts % 60);
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  }
  const ch = Number(bm.previousChapter) || 0;
  if (ch <= 0) return '';
  if (bm.type === 'anime' || bm.type === 'series' || bm.type === 'youtube') {
    const season = Number(bm.previousSeason) || 0;
    return season > 0 ? `S${season} · Ep. ${ch}` : `Ep. ${ch}`;
  }
  return `Ch. ${ch}`;
}

function createRewatchIconSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'card-rewatch-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.4');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p1 = document.createElementNS(NS, 'path');
  p1.setAttribute('d', 'M3 12a9 9 0 1 0 3-6.7L3 8');
  const p2 = document.createElementNS(NS, 'path');
  p2.setAttribute('d', 'M3 3v5h5');
  svg.append(p1, p2);
  return svg;
}

function renderList() {
  listEl.replaceChildren();

  const enabled = appSettings.enabledCategories || [];
  const activeTypes = getActiveFilterTypes();
  const queryKey = normalizeTitleKey(searchQuery);
  const foldersById = new Map(getFoldersList().map((f) => [f.id, f]));

  const filtered = allBookmarks.filter((bm) => {
    if (activeTypes) {
      if (!activeTypes.includes(bm.type)) return false;
    } else if (enabled.length > 0 && !enabled.includes(bm.type)) {
      return false;
    }

    if (activeStatusFilter !== 'all') {
      if (getEffectiveStatus(bm) !== activeStatusFilter) return false;
    }

    if (activeFolderFilter) {
      if (!Array.isArray(bm.folders) || !bm.folders.includes(activeFolderFilter)) return false;
    }

    if (!queryKey) return true;
    const haystack = [bm.title, bm.domain, ...(bm.aliases || [])]
      .map(normalizeTitleKey)
      .join(' ');
    return haystack.includes(queryKey);
  });

  

  filtered.sort((a, b) => {
    const aPin = Boolean(a.pinned);
    const bPin = Boolean(b.pinned);
    if (aPin !== bPin) return aPin ? -1 : 1;

    if (activeSort === 'rating_desc' || activeSort === 'rating_asc') {
      const aHas = a.rating !== null && a.rating !== undefined;
      const bHas = b.rating !== null && b.rating !== undefined;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (aHas && bHas && a.rating !== b.rating) {
        return activeSort === 'rating_desc' ? b.rating - a.rating : a.rating - b.rating;
      }
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    }

    if (activeSort === 'chapter_desc' || activeSort === 'chapter_asc') {
      const diff = (Number(b.chapter) || 0) - (Number(a.chapter) || 0);
      if (diff !== 0) return activeSort === 'chapter_desc' ? diff : -diff;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    }

    if (activeSort === 'status_watching' || activeSort === 'status_completed') {
      const rank =
        activeSort === 'status_watching'
          ? { watching: 0, on_hold: 1, planning: 2, completed: 3, dropped: 4, none: 5 }
          : { completed: 0, watching: 1, on_hold: 2, planning: 3, dropped: 4, none: 5 };
      const diff = rank[getEffectiveStatus(a)] - rank[getEffectiveStatus(b)];
      if (diff !== 0) return diff;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    }

    if (activeSort === 'title_asc') {
      return (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' });
    }

    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('class', 'empty-state-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', 'M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17l-6-4-6 4V4z');
    svg.appendChild(path);

    const msg = document.createElement('span');
    msg.textContent =
      allBookmarks.length === 0
        ? t('emptyNoBookmarks')
        : t('emptyNoResults');

    empty.append(svg, msg);
    listEl.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const bm of filtered) {
    const card = document.createElement('article');
    card.className = 'card';

    const layout = document.createElement('div');
    layout.className = 'card-layout';

    const safeCover = sanitizeCoverUrl(bm.coverUrl);
    if (safeCover) {
      const img = document.createElement('img');
      img.className = 'card-cover';
      img.src = safeCover;
      img.alt = bm.title;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        const fallback = document.createElement('div');
        fallback.className = 'card-cover-placeholder';
        fallback.textContent = bm.title.charAt(0) || '?';
        img.replaceWith(fallback);
      });
      layout.appendChild(img);
    } else {
      const fallback = document.createElement('div');
      fallback.className = 'card-cover-placeholder';
      fallback.textContent = bm.title.charAt(0) || '?';
      layout.appendChild(fallback);
    }

    const content = document.createElement('div');
    content.className = 'card-content';

    const top = document.createElement('div');
    top.className = 'card-top';

    const title = document.createElement('div');
    title.className = 'card-title';
    if (bm.pinned) {
      card.classList.add('card--pinned');
      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'card-pin-badge';
      pinBtn.title = t('unpinBookmark');
      pinBtn.setAttribute('aria-label', t('unpinBookmark'));
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'currentColor');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M16 3a1 1 0 0 1 .7 1.7L15 6.4V11l2.7 2.7a1 1 0 0 1-.7 1.7H13v5.6a1 1 0 0 1-2 0V15.4H7a1 1 0 0 1-.7-1.7L9 11V6.4L7.3 4.7A1 1 0 0 1 8 3h8z');
      svg.appendChild(path);
      pinBtn.appendChild(svg);
      pinBtn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        await upsertBookmark({ id: bm.id, title: bm.title, chapter: bm.chapter, url: bm.url, pinned: false });
        await loadBookmarks();
        showStatus(t('unpinnedToast').replace('{title}', bm.title));
      });
      title.appendChild(pinBtn);
    }
    title.appendChild(document.createTextNode(bm.title));

    top.append(title, createChapterPillEl(bm));

    const meta = document.createElement('div');
    meta.className = 'card-meta';

    const siteSpan = document.createElement('span');
    siteSpan.textContent = `${getCategoryLabel(bm.type).toUpperCase()} · ${bm.domain || t('metaSiteFallback')}`;

    const dateSpan = document.createElement('span');
    dateSpan.textContent = formatRelativeDate(bm.updatedAt);

    meta.append(siteSpan, dateSpan);

    const statusBadge = createStatusBadgeEl(bm);
    const releaseBadge = createReleaseBadgeElement(bm);
    const hasRating = bm.rating !== null && bm.rating !== undefined;
    const effectiveStatus = getEffectiveStatus(bm);

    if (releaseBadge?.classList.contains('release-badge--available')) {
      card.classList.add('card--releasing');
    } else if (effectiveStatus === 'completed') {
      card.classList.add('card--completed');
    } else if (effectiveStatus === 'watching') {
      card.classList.add('card--watching');
    }

    content.append(top, meta);

    const bmFolders = (Array.isArray(bm.folders) ? bm.folders : [])
      .map((fid) => foldersById.get(fid))
      .filter(Boolean);
    const showBridgePill =
      bm.type === 'anime' &&
      effectiveStatus === 'completed' &&
      hasVerifiedBridgeSync(bm, customBridgesCache);

    const showRewatchBadge = Number(bm.rewatchCount) > 0;

    if (statusBadge || releaseBadge || hasRating || bmFolders.length > 0 || showBridgePill || showRewatchBadge) {
      const badgesRow = document.createElement('div');
      badgesRow.className = 'card-badges';
      if (statusBadge) badgesRow.appendChild(statusBadge);
      if (releaseBadge) badgesRow.appendChild(releaseBadge);
      if (showRewatchBadge) {
        const rwWrap = document.createElement('div');
        rwWrap.className = 'card-rewatch-wrap';

        const rwBadge = document.createElement('button');
        rwBadge.type = 'button';
        rwBadge.className = 'card-rewatch-badge';
        const cycleNum = Number(bm.rewatchCount) + 1;
        const prevPosLabel = formatPreviousPosition(bm);
        const runTitle = t('rewatchBadgeTooltip').replace('{n}', String(cycleNum));
        const prevLine = prevPosLabel ? t('rewatchPrevLabel').replace('{pos}', prevPosLabel) : '';
        rwBadge.title = prevLine ? `${runTitle} · ${prevLine}` : runTitle;
        rwBadge.setAttribute('aria-label', rwBadge.title);

        const rwCountSpan = document.createElement('span');
        rwCountSpan.textContent = `×${cycleNum}`;
        rwBadge.append(createRewatchIconSvg(), rwCountSpan);

        rwBadge.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const alreadyOpen = rwWrap.querySelector('.rewatch-popover');
          closeAllStatusMenus();
          if (alreadyOpen) return;

          const pop = document.createElement('div');
          pop.className = 'rewatch-popover';
          pop.addEventListener('click', (pe) => pe.stopPropagation());

          const popTitle = document.createElement('div');
          popTitle.className = 'rewatch-popover-title';
          popTitle.textContent = runTitle;
          pop.appendChild(popTitle);

          if (prevLine) {
            const popPrev = document.createElement('div');
            popPrev.className = 'rewatch-popover-prev';
            popPrev.textContent = prevLine;
            pop.appendChild(popPrev);
          }

          const canJumpBack =
            bm.type === 'movie'
              ? (Number(bm.previousTimestamp) || 0) > (Number(bm.timestamp) || 0)
              : (Number(bm.previousChapter) || 0) > (Number(bm.chapter) || 0);

          if (canJumpBack && prevPosLabel) {
            const restoreBtn = document.createElement('button');
            restoreBtn.type = 'button';
            restoreBtn.className = 'btn-small btn-primary rewatch-popover-btn';
            restoreBtn.textContent = t('rewatchRestoreBtn').replace('{pos}', prevPosLabel);
            restoreBtn.addEventListener('click', async () => {
              closeAllStatusMenus();
              const snapshot = JSON.parse(JSON.stringify(bm));
              await upsertBookmark({
                ...bm,
                chapter: bm.previousChapter || bm.chapter,
                season: bm.previousSeason ?? bm.season ?? null,
                url: bm.previousUrl || bm.url,
                timestamp: bm.previousTimestamp || 0,
                resetAt: Date.now(),
              });
              await loadBookmarks();
              showStatus(
                t('rewatchRestoredToast')
                  .replace('{title}', bm.title)
                  .replace('{pos}', prevPosLabel),
                false,
                {
                  actionLabel: t('btnUndo'),
                  duration: 5000,
                  onAction: async () => {
                    await restoreBookmark(snapshot);
                    await loadBookmarks();
                  },
                }
              );
            });
            pop.appendChild(restoreBtn);
          }

          rwWrap.appendChild(pop);
        });

        rwWrap.appendChild(rwBadge);
        badgesRow.appendChild(rwWrap);
      }

      if (showBridgePill) {
        const bridgeBtn = document.createElement('button');
        bridgeBtn.type = 'button';
        bridgeBtn.className = 'card-bridge-pill';
        bridgeBtn.textContent = t('bridgeCardPill');
        bridgeBtn.title = t('bridgeHeading');
        bridgeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openBridgePanel(bm);
        });
        badgesRow.appendChild(bridgeBtn);
      }

      for (const folder of bmFolders.slice(0, 3)) {
        const tag = document.createElement('button');
        tag.type = 'button';
        tag.className = 'card-folder-tag';
        tag.title = t('folderRemoveTooltip').replace('{name}', folder.name);

        const dot = document.createElement('span');
        dot.className = 'folder-dot';
        dot.style.background = folder.color || '#f5b841';

        const txt = document.createElement('span');
        txt.className = 'card-folder-tag-label';
        txt.textContent = folder.name;

        const xIcon = document.createElement('span');
        xIcon.className = 'card-folder-tag-x';
        xIcon.setAttribute('aria-hidden', 'true');
        xIcon.textContent = '×';

        tag.append(dot, txt, xIcon);
        tag.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          const prevFolders = Array.isArray(bm.folders) ? [...bm.folders] : [];
          const nextFolders = prevFolders.filter((id) => id !== folder.id);
          try {
            const updated = await upsertBookmark({ ...bm, folders: nextFolders });
            Object.assign(bm, updated);
            await loadBookmarks();
            showStatus(t('folderRemovedFromCard').replace('{name}', folder.name), false, {
              actionLabel: t('btnUndo'),
              duration: 4500,
              onAction: async () => {
                const restored = await upsertBookmark({ ...bm, folders: prevFolders });
                Object.assign(bm, restored);
                await loadBookmarks();
              },
            });
          } catch (err) {
            showStatus(err?.message || t('errUpdate'), true);
          }
        });
        badgesRow.appendChild(tag);
      }

      if (hasRating) {
        const ratingRow = document.createElement('div');
        ratingRow.className =
          statusBadge || releaseBadge || bmFolders.length > 0 || showBridgePill
            ? 'card-rating-row card-rating-inline'
            : 'card-rating-row';

        const stars = createStarsElement(bm.rating);
        const score = document.createElement('span');
        score.className = 'card-rating-value';
        score.textContent = formatRating(bm.rating);

        ratingRow.append(stars, score);
        badgesRow.appendChild(ratingRow);
      }

      content.appendChild(badgesRow);
    }

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const openBookmark = () => {
      const safeUrl = sanitizeUrl(bm.url);
      if (safeUrl) {
        chrome.tabs.create({ url: safeUrl });
      } else {
        showStatus(t('errInvalidUrl'), true);
      }
    };

    card.classList.add('card--clickable');
    card.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, select, .status-picker, .chapter-picker, .card-more-picker, .card-rewatch-wrap')) {
        return;
      }
      if (window.getSelection()?.toString()) return;
      openBookmark();
    });

    const btnResume = document.createElement('button');
    btnResume.type = 'button';
    btnResume.className = 'btn-resume';
    btnResume.textContent = t('btnResume');
    btnResume.addEventListener('click', openBookmark);

    const hasReviewData = (bm.rating !== null && bm.rating !== undefined) || Boolean(bm.review);
    const btnReview = document.createElement('button');
    btnReview.type = 'button';
    btnReview.className = 'btn-small has-icon';
    btnReview.append(
      createStarIconSvg(hasReviewData),
      document.createTextNode(hasReviewData ? t('btnReview') : t('btnRate'))
    );
    btnReview.addEventListener('click', () => openReviewPanel(bm));

    const moreWrapper = document.createElement('div');
    moreWrapper.className = 'card-more-picker';

    const btnMore = document.createElement('button');
    btnMore.type = 'button';
    btnMore.className = 'btn-small btn-more';
    btnMore.textContent = '···';
    btnMore.title = t('tooltipMoreOptions');

    btnMore.addEventListener('click', (e) => {
      e.stopPropagation();

      const existingMenu = moreWrapper.querySelector('.card-more-menu');
      closeAllStatusMenus();
      if (existingMenu) return;

      const menu = document.createElement('div');
      menu.className = 'card-more-menu';

      const itemPin = document.createElement('button');
      itemPin.type = 'button';
      itemPin.className = 'status-menu-item';
      itemPin.textContent = bm.pinned ? t('unpinBookmark') : t('pinBookmark');
      itemPin.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        const nextPinned = !bm.pinned;
        await upsertBookmark({ id: bm.id, title: bm.title, chapter: bm.chapter, url: bm.url, pinned: nextPinned });
        await loadBookmarks();
        showStatus(
          t(nextPinned ? 'pinnedToast' : 'unpinnedToast').replace('{title}', bm.title)
        );
      });
      menu.appendChild(itemPin);

      const itemEdit = document.createElement('button');
      itemEdit.type = 'button';
      itemEdit.className = 'status-menu-item';
      itemEdit.textContent = t('btnEdit');
      itemEdit.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        openEditPanel(bm);
      });
      menu.appendChild(itemEdit);

      const canRestart =
        Number(bm.chapter) > 1 ||
        getEffectiveStatus(bm) === 'completed' ||
        Number(bm.timestamp || 0) > 60;
      if (canRestart) {
        const isVideoBm = ['anime', 'series', 'movie', 'youtube'].includes(bm.type);
        const itemRestart = document.createElement('button');
        itemRestart.type = 'button';
        itemRestart.className = 'status-menu-item';
        itemRestart.textContent = isVideoBm ? t('btnRewatch') : t('btnReread');
        itemRestart.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          closeAllStatusMenus();
          const snapshot = JSON.parse(JSON.stringify(bm));
          const nextRewatchCount = (Number(bm.rewatchCount) || 0) + 1;
          const curCh = Number(bm.chapter) || 0;
          const oldPrevCh = Number(bm.previousChapter) || 0;
          const curTs = Number(bm.timestamp) || 0;
          const oldPrevTs = Number(bm.previousTimestamp) || 0;
          const curIsHigher =
            bm.type === 'movie'
              ? curTs >= oldPrevTs
              : curCh >= oldPrevCh;
          const nextPrevCh = Math.max(curCh, oldPrevCh);
          const nextPrevTs = Math.max(curTs, oldPrevTs);
          let enrichedBm = { ...bm };
          if (!isValidFirstChapterUrl(enrichedBm) && !enrichedBm.seriesUrl) {
            try {
              const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
              if (activeTab?.id && activeTab.url && enrichedBm.url) {
                const tabOrigin = new URL(activeTab.url).origin;
                const bmOrigin = new URL(enrichedBm.url).origin;
                if (tabOrigin === bmOrigin) {
                  const res = await chrome.tabs.sendMessage(activeTab.id, {
                    action: 'GET_RESTART_LINKS',
                    title: enrichedBm.title,
                  });
                  if (res?.ok) {
                    if (res.firstUrl && res.firstChapter !== null && res.firstChapter !== undefined) {
                      enrichedBm.firstChapter = res.firstChapter;
                      enrichedBm.firstUrl = res.firstUrl;
                    }
                    if (res.seriesUrl) {
                      enrichedBm.seriesUrl = res.seriesUrl;
                    }
                  }
                }
              }
            } catch {
              // Silencieux si l'onglet n'a pas le content script
            }
          }
          const cleanFirst = isValidFirstChapterUrl(enrichedBm);
          const restartUrl = buildRestartUrl(enrichedBm);
          await upsertBookmark({
            ...enrichedBm,
            chapter: 1,
            season: bm.season ? 1 : null,
            url: restartUrl || bm.url,
            ...(!cleanFirst ? { firstChapter: null, firstUrl: null } : {}),
            chapterProgress: 0,
            timestamp: 0,
            episodeCompleted: false,
            status: 'watching',
            rewatchCount: nextRewatchCount,
            previousChapter: nextPrevCh > 0 ? nextPrevCh : null,
            previousSeason: curIsHigher ? (bm.season ?? null) : (bm.previousSeason ?? null),
            previousUrl: curIsHigher ? (bm.url || null) : (bm.previousUrl || null),
            previousTimestamp: nextPrevTs > 0 ? nextPrevTs : null,
            resetAt: Date.now(),
          });
          await clearSavedResumeForUrl(bm.url);
          if (restartUrl && restartUrl !== bm.url) {
            await clearSavedResumeForUrl(restartUrl);
          }
          await loadBookmarks();
          showStatus(
            t('rewatchStartedToast')
              .replace('{title}', bm.title)
              .replace('{n}', String(nextRewatchCount + 1)),
            false,
            {
              actionLabel: t('btnUndo'),
              duration: 5500,
              onAction: async () => {
                await restoreBookmark(snapshot);
                await loadBookmarks();
                showStatus(t('bookmarkRestored').replace('{title}', snapshot.title));
              },
            }
          );
        });
        menu.appendChild(itemRestart);
      }

      if (bm.type === 'anime') {
        const itemBridge = document.createElement('button');
        itemBridge.type = 'button';
        itemBridge.className = 'status-menu-item';
        itemBridge.textContent = t('bridgeMenuBtn');
        itemBridge.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeAllStatusMenus();
          openBridgePanel(bm);
        });
        menu.appendChild(itemBridge);
      }

      const itemShare = document.createElement('button');
      itemShare.type = 'button';
      itemShare.className = 'status-menu-item';
      itemShare.textContent = t('statsShare');
      itemShare.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        openRecoPanel(bm);
      });
      menu.appendChild(itemShare);

      const availableFolders = getFoldersList();
      if (availableFolders.length > 0) {
        const divTop = document.createElement('div');
        divTop.className = 'card-more-divider';
        menu.appendChild(divTop);

        const currentFolders = new Set(Array.isArray(bm.folders) ? bm.folders : []);
        for (const folder of availableFolders.slice(0, 8)) {
          const isIn = currentFolders.has(folder.id);
          const fItem = document.createElement('button');
          fItem.type = 'button';
          fItem.className = 'status-menu-item folder-menu-item';

          const dot = document.createElement('span');
          dot.className = 'folder-dot';
          dot.style.background = folder.color || '#f5b841';

          const lbl = document.createElement('span');
          lbl.className = 'folder-menu-label';
          lbl.textContent = folder.name;

          fItem.append(dot, lbl);
          if (isIn) {
            const chk = document.createElement('span');
            chk.className = 'folder-menu-check';
            chk.textContent = '✓';
            fItem.appendChild(chk);
          }

          fItem.addEventListener('click', async (ev) => {
            ev.stopPropagation();
            closeAllStatusMenus();
            const nextSet = new Set(Array.isArray(bm.folders) ? bm.folders : []);
            if (nextSet.has(folder.id)) nextSet.delete(folder.id);
            else nextSet.add(folder.id);
            try {
              const updated = await upsertBookmark({ ...bm, folders: Array.from(nextSet) });
              Object.assign(bm, updated);
              await loadBookmarks();
            } catch (err) {
              showStatus(err?.message || t('errUpdate'), true);
            }
          });
          menu.appendChild(fItem);
        }

        const divBot = document.createElement('div');
        divBot.className = 'card-more-divider';
        menu.appendChild(divBot);
      }

      const itemMerge = document.createElement('button');
      itemMerge.type = 'button';
      itemMerge.className = 'status-menu-item';
      itemMerge.textContent = t('btnMerge');
      itemMerge.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        openMergePanel(bm);
      });

      const itemDel = document.createElement('button');
      itemDel.type = 'button';
      itemDel.className = 'status-menu-item is-danger';
      itemDel.textContent = t('btnDelete');
      itemDel.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        closeAllStatusMenus();
        const snapshot = JSON.parse(JSON.stringify(bm));
        await deleteBookmark(bm.id);
        await loadBookmarks();
        showStatus(t('bookmarkDeleted').replace('{title}', bm.title), false, {
          actionLabel: t('btnUndo'),
          duration: 5500,
          onAction: async () => {
            await restoreBookmark(snapshot);
            await loadBookmarks();
            showStatus(t('bookmarkRestored').replace('{title}', snapshot.title));
          },
        });
      });

      menu.append(itemMerge, itemDel);
      moreWrapper.appendChild(menu);

      const listTop = listEl ? listEl.getBoundingClientRect().top : 0;
      if (menu.getBoundingClientRect().top < listTop + 4) {
        menu.classList.add('card-more-menu--down');
      }
    });

    moreWrapper.appendChild(btnMore);
    actions.append(btnResume, btnReview, moreWrapper);

    content.appendChild(actions);
    layout.appendChild(content);
    card.appendChild(layout);
    fragment.appendChild(card);
  }
  listEl.appendChild(fragment);
}

const welcomePanel = document.getElementById('welcome-panel');
const ALL_PANELS = [
  welcomePanel,
  manualPanel,
  discoverPanel,
  bridgePanel,
  recoPanel,
  socialPanel,
  editPanel,
  foldersPanel,
  mergePanel,
  reviewPanel,
  statsPanel,
  tierlistPanel,
  settingsPanel,
  importPanel,
  clearAllPanel,
];

function syncHeaderActiveState() {
  const isVisible = (el) => Boolean(el && !el.classList.contains('hidden'));
  btnToggleManual?.classList.toggle('is-active', isVisible(manualPanel));
  btnToggleDiscover?.classList.toggle('is-active', isVisible(discoverPanel));
  btnToggleStats?.classList.toggle('is-active', isVisible(statsPanel));
  btnToggleTierlist?.classList.toggle('is-active', isVisible(tierlistPanel));
  btnToggleFolders?.classList.toggle('is-active', isVisible(foldersPanel));
  btnToggleSettings?.classList.toggle(
    'is-active',
    isVisible(settingsPanel) || isVisible(importPanel) || isVisible(clearAllPanel)
  );
}

const panelActiveObserver = new MutationObserver(syncHeaderActiveState);
for (const panel of ALL_PANELS) {
  if (panel) panelActiveObserver.observe(panel, { attributes: true, attributeFilter: ['class'] });
}

function closeAllPanels(exceptPanel = null) {
  for (const panel of ALL_PANELS) {
    if (panel && panel !== exceptPanel) {
      panel.classList.add('hidden');
    }
  }
  syncHeaderActiveState();
}

// --- Éditeur complet d'œuvre + Couverture personnalisée ---

function renderEditCoverPreview(coverUrl, fallbackTitle = '') {
  if (!editCoverPreview) return;
  editCoverPreview.replaceChildren();
  const safe = sanitizeCoverUrl(coverUrl);
  if (safe) {
    const img = document.createElement('img');
    img.src = safe;
    img.alt = fallbackTitle || '';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      editCoverPreview.replaceChildren();
      editCoverPreview.textContent = (fallbackTitle || '?').slice(0, 2).toUpperCase();
    });
    editCoverPreview.appendChild(img);
  } else {
    editCoverPreview.textContent = (fallbackTitle || '?').slice(0, 2).toUpperCase();
  }
}

/**
 * Redimensionne et compresse une image locale au format poster 260×390 (WebP / JPEG)
 * afin de garder le storage ultra-léger (~15-25 Ko).
 */
function compressCoverImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t('errCoverInvalid')));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(t('errCoverInvalid')));
      img.onload = () => {
        const targetW = 260;
        const targetH = 390;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        // Recadrage centré (object-fit: cover)
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (targetW - drawW) / 2;
        const dy = (targetH - drawH) / 2;
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, dx, dy, drawW, drawH);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > 260000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        }
        resolve(dataUrl);
      };
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        img.src = reader.result;
      } else {
        reject(new Error('Invalid image data'));
      }
    };
    reader.readAsDataURL(file);
  });
}

function renderEditFolderChips(selectedIds = []) {
  if (!editFoldersField || !editFoldersChips) return;
  const folders = getFoldersList();
  if (folders.length === 0) {
    editFoldersField.classList.add('hidden');
    editFoldersChips.replaceChildren();
    return;
  }

  editFoldersField.classList.remove('hidden');
  editFoldersChips.replaceChildren();
  const selectedSet = new Set(selectedIds);

  for (const folder of folders) {
    const label = document.createElement('label');
    label.className = 'cat-chip';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = folder.id;
    cb.checked = selectedSet.has(folder.id);

    const span = document.createElement('span');
    const dot = document.createElement('span');
    dot.className = 'folder-dot';
    dot.style.background = folder.color || '#f5b841';
    dot.style.display = 'inline-block';
    dot.style.marginRight = '5px';
    dot.style.verticalAlign = 'middle';

    span.append(dot, document.createTextNode(folder.name));
    label.append(cb, span);
    editFoldersChips.appendChild(label);
  }
}

function openEditPanel(bm) {
  if (!bm || !editPanel) return;
  closeAllPanels();
  activeEditBookmark = bm;
  editDraftCoverUrl = bm.coverUrl || null;
  editDraftCustomCover = Boolean(bm.customCover);

  editTitleInput.value = bm.title || '';
  const targetType = bm.type || 'manga';
  editTypeSelect.value = Array.from(editTypeSelect.options).some((o) => o.value === targetType)
    ? targetType
    : 'manga';
  editStatusSelect.value = getEffectiveStatus(bm);
  editChapterInput.value = bm.chapter ?? 0;
  editSeasonInput.value = bm.season ?? '';
  editUrlInput.value = bm.url || '';
  editCoverUrlInput.value = bm.coverUrl && !bm.coverUrl.startsWith('data:') ? bm.coverUrl : '';

  renderEditCoverPreview(editDraftCoverUrl, bm.title);
  renderEditFolderChips(Array.isArray(bm.folders) ? bm.folders : []);

  editPanel.classList.remove('hidden');
  editTitleInput.focus();
}

function closeEditPanel() {
  activeEditBookmark = null;
  editDraftCoverUrl = null;
  editDraftCustomCover = false;
  editPanel?.classList.add('hidden');
}

btnCloseEdit?.addEventListener('click', closeEditPanel);
btnCancelEdit?.addEventListener('click', closeEditPanel);

btnEditCoverUpload?.addEventListener('click', () => editCoverFile?.click());

editCoverFile?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressCoverImageFile(file);
    editDraftCoverUrl = dataUrl;
    editDraftCustomCover = true;
    editCoverUrlInput.value = '';
    renderEditCoverPreview(dataUrl, editTitleInput.value);
    showStatus(t('coverUploaded'));
  } catch (err) {
    showStatus(err?.message || t('errCoverInvalid'), true);
  } finally {
    editCoverFile.value = '';
  }
});

editCoverUrlInput?.addEventListener('input', () => {
  const raw = editCoverUrlInput.value.trim();
  if (!raw) {
    if (editDraftCoverUrl && !editDraftCoverUrl.startsWith('data:')) {
      editDraftCoverUrl = null;
      renderEditCoverPreview(null, editTitleInput.value);
    }
    return;
  }
  const safe = sanitizeCoverUrl(raw);
  if (safe) {
    editDraftCoverUrl = safe;
    editDraftCustomCover = true;
    renderEditCoverPreview(safe, editTitleInput.value);
  }
});

btnEditCoverAuto?.addEventListener('click', async () => {
  const title = editTitleInput.value.trim();
  if (!title) return;
  btnEditCoverAuto.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'FETCH_COVER',
      title,
      mediaType: editTypeSelect.value,
    });
    if (res?.ok && res.coverUrl) {
      editDraftCoverUrl = res.coverUrl;
      editDraftCustomCover = true;
      editCoverUrlInput.value = res.coverUrl;
      renderEditCoverPreview(res.coverUrl, title);
      showStatus(t('coverAutoFound'));
    } else {
      showStatus(t('coverAutoNotFound'), true);
    }
  } catch {
    showStatus(t('coverAutoNotFound'), true);
  } finally {
    btnEditCoverAuto.disabled = false;
  }
});

btnEditCoverClear?.addEventListener('click', () => {
  editDraftCoverUrl = null;
  editDraftCustomCover = false;
  editCoverUrlInput.value = '';
  renderEditCoverPreview(null, editTitleInput.value);
});

editForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!activeEditBookmark) return;

  const selectedFolderIds = Array.from(
    editFoldersChips?.querySelectorAll('input[type="checkbox"]:checked') || []
  ).map((cb) => cb.value);

  const rawCoverInput = editCoverUrlInput.value.trim();
  const finalCover = rawCoverInput ? sanitizeCoverUrl(rawCoverInput) : editDraftCoverUrl;
  const seasonVal = editSeasonInput.value.trim() ? Number(editSeasonInput.value) : null;

  try {
    const updated = await upsertBookmark({
      ...activeEditBookmark,
      title: editTitleInput.value,
      type: editTypeSelect.value,
      status: editStatusSelect.value,
      chapter: editChapterInput.value,
      season: seasonVal,
      url: editUrlInput.value,
      coverUrl: finalCover || null,
      customCover: Boolean(finalCover && editDraftCustomCover),
      folders: selectedFolderIds,
    });
    notifyTrackerSync(updated);
    closeEditPanel();
    await loadBookmarks();
    showStatus(t('msgBookmarkUpdated'));
  } catch (err) {
    showStatus(err?.message || t('errUpdate'), true);
  }
});

// --- Dossiers / Collections personnalisées ---

function renderFolderColorPicker() {
  if (!folderColorPicker) return;
  folderColorPicker.replaceChildren();
  for (const hex of FOLDER_COLORS) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `folder-color-dot${selectedNewFolderColor === hex ? ' is-selected' : ''}`;
    dot.style.background = hex;
    dot.setAttribute('aria-label', hex);
    dot.addEventListener('click', () => {
      selectedNewFolderColor = hex;
      renderFolderColorPicker();
    });
    folderColorPicker.appendChild(dot);
  }
}

function renderFoldersManager() {
  if (!foldersListEl) return;
  const folders = getFoldersList();
  foldersListEl.replaceChildren();

  if (folders.length === 0) {
    foldersEmptyEl?.classList.remove('hidden');
    return;
  }
  foldersEmptyEl?.classList.add('hidden');

  const counts = new Map();
  for (const bm of allBookmarks) {
    if (!Array.isArray(bm.folders)) continue;
    for (const fid of bm.folders) {
      counts.set(fid, (counts.get(fid) || 0) + 1);
    }
  }

  for (const folder of folders) {
    const row = document.createElement('div');
    row.className = 'folder-row';

    const dotBtn = document.createElement('button');
    dotBtn.type = 'button';
    dotBtn.className = 'folder-row-dot-btn';
    dotBtn.style.background = folder.color || '#f5b841';
    dotBtn.title = t('folderCycleColor');
    dotBtn.addEventListener('click', async () => {
      const idx = FOLDER_COLORS.indexOf((folder.color || '').toLowerCase());
      const nextColor = FOLDER_COLORS[(idx + 1) % FOLDER_COLORS.length];
      const nextFolders = getFoldersList().map((f) =>
        f.id === folder.id ? { ...f, color: nextColor } : f
      );
      appSettings = await saveSettings({ folders: nextFolders });
      renderFoldersManager();
      renderFolderBar();
      renderList();
    });

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'folder-row-name';
    nameInput.maxLength = 40;
    nameInput.value = folder.name;
    const commitRename = async () => {
      const nextName = nameInput.value.trim();
      if (!nextName || nextName === folder.name) {
        nameInput.value = folder.name;
        return;
      }
      const nextFolders = getFoldersList().map((f) =>
        f.id === folder.id ? { ...f, name: nextName } : f
      );
      appSettings = await saveSettings({ folders: nextFolders });
      renderFoldersManager();
      renderFolderBar();
      renderList();
    };
    nameInput.addEventListener('blur', commitRename);
    nameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') nameInput.blur();
    });

    const countEl = document.createElement('span');
    countEl.className = 'folder-row-count';
    countEl.textContent = String(counts.get(folder.id) || 0);

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'folder-row-actions';

    const btnFilter = document.createElement('button');
    btnFilter.type = 'button';
    btnFilter.className = 'btn-small';
    btnFilter.textContent = t('folderOpenBtn');
    btnFilter.addEventListener('click', () => {
      activeFolderFilter = folder.id;
      foldersPanel.classList.add('hidden');
      renderFolderBar();
      renderList();
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-small btn-danger';
    btnDel.textContent = '✕';
    btnDel.title = t('btnDelete');
    btnDel.addEventListener('click', async () => {
      const nextFolders = getFoldersList().filter((f) => f.id !== folder.id);
      if (activeFolderFilter === folder.id) activeFolderFilter = null;
      appSettings = await saveSettings({ folders: nextFolders });
      await removeFolderFromAllBookmarks(folder.id);
      await loadBookmarks();
      renderFoldersManager();
      showStatus(t('folderDeleted'));
    });

    actionsWrap.append(btnFilter, btnDel);
    row.append(dotBtn, nameInput, countEl, actionsWrap);
    foldersListEl.appendChild(row);
  }
}

function openFoldersPanel() {
  const isOpening = foldersPanel.classList.contains('hidden');
  closeAllPanels();
  if (!isOpening) return;
  renderFolderColorPicker();
  renderFoldersManager();
  foldersPanel.classList.remove('hidden');
  folderNewName?.focus();
}

btnToggleFolders?.addEventListener('click', openFoldersPanel);
btnSettingsOpenFolders?.addEventListener('click', () => {
  closeAllPanels();
  renderFolderColorPicker();
  renderFoldersManager();
  foldersPanel.classList.remove('hidden');
  folderNewName?.focus();
});
btnCloseFolders?.addEventListener('click', () => foldersPanel.classList.add('hidden'));

folderCreateForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = (folderNewName.value || '').trim();
  if (!name) return;
  const current = getFoldersList();
  if (current.length >= 30) {
    showStatus(t('errFolderLimit'), true);
    return;
  }
  const newFolder = {
    id: `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    color: selectedNewFolderColor,
  };
  appSettings = await saveSettings({ folders: [...current, newFolder] });
  folderNewName.value = '';
  renderFoldersManager();
  renderFolderBar();
  showStatus(t('folderCreated'));
});

// --- Calendrier des sorties & Découverte saisonnière (0 €) ---
const SEEN_RELEASES_KEY = 'seen_releases_v1';
let seenReleasesMap = {};
let activeDiscoverTab = 'calendar';
let selectedCalendarType = 'all'; // 'all' | 'anime' | 'series'
let selectedCalendarDay = 'all'; // 'all' ou 0..6 (0 = Lundi, 6 = Dimanche)
let selectedSeasonSlot = 'current'; // 'current' | 'next'
let selectedDiscoverGenre = null;
let selectedDiscoverStatus = 'all';
let cachedTasteProfile = null;
let cachedSeasonalMap = new Map();

async function loadSeenReleases() {
  try {
    const res = await chrome.storage.local.get(SEEN_RELEASES_KEY);
    seenReleasesMap = res?.[SEEN_RELEASES_KEY] && typeof res[SEEN_RELEASES_KEY] === 'object'
      ? { ...res[SEEN_RELEASES_KEY] }
      : {};
  } catch {
    seenReleasesMap = {};
  }
}

async function markReleasesSeen(pairs) {
  let changed = false;
  for (const [bmId, epNum] of pairs) {
    const num = Number(epNum) || 0;
    if (bmId && num > (Number(seenReleasesMap[bmId]) || 0)) {
      seenReleasesMap[bmId] = num;
      changed = true;
    }
  }
  if (changed) {
    await chrome.storage.local.set({ [SEEN_RELEASES_KEY]: seenReleasesMap }).catch(() => {});
  }
  updateDiscoverLiveDot();
}

function isReleaseUnseen(bm, info) {
  if (!bm || !info || !info.isReleasing) return false;
  const latestAired = Number(info.latestAiredEpisode) || 0;
  const currentEp = Number(bm.chapter) || 0;
  if (latestAired <= currentEp) return false;
  const seenEp = Number(seenReleasesMap[bm.id]) || 0;
  return latestAired > seenEp;
}

function getIsoWeekdayIndex(dateObj) {
  // Convertit Date.getDay() (0=Dim..6=Sam) en 0=Lun..6=Dim
  return (dateObj.getDay() + 6) % 7;
}

function getSeasonLabel(seasonObj) {
  const keyMap = {
    WINTER: 'seasonWinter',
    SPRING: 'seasonSpring',
    SUMMER: 'seasonSummer',
    FALL: 'seasonFall',
  };
  return `${t(keyMap[seasonObj.season] || 'seasonWinter')} ${seasonObj.year}`;
}

function updateDiscoverLiveDot() {
  if (!discoverAvailDot) return;
  const enabled = appSettings.enabledCategories || [];
  const hasUnseen = allBookmarks.some((bm) => {
    if (bm.type !== 'anime' && bm.type !== 'series') return false;
    if (enabled.length > 0 && !enabled.includes(bm.type)) return false;
    if (bm.status === 'completed' || bm.status === 'dropped') return false;
    return isReleaseUnseen(bm, releaseCache[bm.id]);
  });
  discoverAvailDot.classList.toggle('hidden', !hasUnseen);
}

function formatLocalTimeHHMM(ts, locale) {
  try {
    return new Intl.DateTimeFormat(locale || 'en', { hour: '2-digit', minute: '2-digit' }).format(
      new Date(ts)
    );
  } catch {
    return '';
  }
}

function formatCalendarCountdown(airTs) {
  const diffMs = airTs - Date.now();
  if (diffMs <= 0) return t('discoverSoon');
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) {
    const remH = hours % 24;
    return remH > 0
      ? t('releaseInDaysHours').replace('{d}', String(days)).replace('{h}', String(remH))
      : t('releaseInDays').replace('{d}', String(days));
  }
  if (hours >= 1) {
    const remM = mins % 60;
    return remM > 0
      ? t('discoverInHoursMin').replace('{h}', String(hours)).replace('{m}', String(remM))
      : t('releaseInHours').replace('{h}', String(hours));
  }
  return t('discoverInMin').replace('{m}', String(Math.max(1, mins)));
}

function formatSeasonItemSchedule(item, locale) {
  if (item.nextAirDate && item.nextEpisode) {
    const d = new Date(item.nextAirDate);
    let dayLabel = '';
    try {
      dayLabel = new Intl.DateTimeFormat(locale || 'en', { weekday: 'short' }).format(d);
    } catch {
      dayLabel = '';
    }
    const timeStr = formatLocalTimeHHMM(item.nextAirDate, locale);
    const epStr = t('discoverEpNum').replace('{n}', String(item.nextEpisode));
    return `${dayLabel} ${timeStr} · ${epStr}`;
  }
  if (item.startDate?.year) {
    const { year, month, day } = item.startDate;
    if (month && day) {
      try {
        const formatted = new Intl.DateTimeFormat(locale || 'en', {
          day: 'numeric',
          month: 'short',
        }).format(new Date(year, month - 1, day));
        return t('discoverStartsOn').replace('{date}', formatted);
      } catch {
        // fallback below
      }
    }
    if (month) {
      try {
        const formatted = new Intl.DateTimeFormat(locale || 'en', { month: 'short', year: 'numeric' }).format(
          new Date(year, month - 1, 1)
        );
        return t('discoverStartsOn').replace('{date}', formatted);
      } catch {
        // fallback below
      }
    }
    return t('discoverStartsOn').replace('{date}', String(year));
  }
  return '';
}

function getCalendarWeekdayNames(locale) {
  // 2024-01-01 est un lundi
  const shortFmt = new Intl.DateTimeFormat(locale || 'en', { weekday: 'short' });
  const longFmt = new Intl.DateTimeFormat(locale || 'en', { weekday: 'long' });
  const names = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(2024, 0, 1 + i);
    names.push({
      short: shortFmt.format(d).replace(/\.$/, '').slice(0, 3),
      long: longFmt.format(d),
    });
  }
  return names;
}

function renderCalendarPane() {
  if (!calendarDayStrip || !calendarListEl) return;
  const locale = appSettings.language || 'en';
  const enabled = appSettings.enabledCategories || [];
  const hasAnimeEnabled = enabled.includes('anime');
  const hasSeriesEnabled = enabled.includes('series');

  // Affiche le filtre Animé / Séries uniquement si les deux catégories sont activées
  if (calendarTypeFilterEl) {
    const showTypeFilter = hasAnimeEnabled && hasSeriesEnabled;
    calendarTypeFilterEl.classList.toggle('hidden', !showTypeFilter);
    if (!showTypeFilter) {
      selectedCalendarType = hasAnimeEnabled ? 'anime' : (hasSeriesEnabled ? 'series' : 'all');
    }
    calendarTypeFilterEl.querySelectorAll('[data-cal-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.calType === selectedCalendarType);
    });
  }

  const todayIdx = getIsoWeekdayIndex(new Date());
  const weekdays = getCalendarWeekdayNames(locale);

  const buckets = Array.from({ length: 7 }, () => []);
  const availableNow = [];

  for (const bm of allBookmarks) {
    if (bm.type !== 'anime' && bm.type !== 'series') continue;
    if (enabled.length > 0 && !enabled.includes(bm.type)) continue;
    if (selectedCalendarType !== 'all' && bm.type !== selectedCalendarType) continue;
    if (bm.status === 'completed' || bm.status === 'dropped') continue;
    const info = releaseCache[bm.id];
    if (!info || !info.isReleasing) continue;

    const currentEp = Number(bm.chapter) || 0;
    const latestAired = Number(info.latestAiredEpisode) || 0;
    const hasNewAvailable = latestAired > currentEp;
    const unseen = isReleaseUnseen(bm, info);

    if (hasNewAvailable) {
      availableNow.push({ bm, info, latestAired, unseen });
    }

    if (info.nextAirDate && info.nextEpisode) {
      const airDate = new Date(info.nextAirDate);
      const dayIdx = getIsoWeekdayIndex(airDate);
      const minutesOfDay = airDate.getHours() * 60 + airDate.getMinutes();
      buckets[dayIdx].push({
        bm,
        info,
        airDate,
        minutesOfDay,
        hasNewAvailable,
        unseen,
        latestAired,
      });
    }
  }

  // Non-vus en vert en premier, puis déjà vus en neutre
  availableNow.sort((a, b) => Number(b.unseen) - Number(a.unseen));
  for (const list of buckets) {
    list.sort((a, b) => a.minutesOfDay - b.minutesOfDay);
  }

  const totalScheduled = buckets.reduce((sum, b) => sum + b.length, 0);

  // Barre des jours : Tout + Lun..Dim
  calendarDayStrip.replaceChildren();
  const makeDayBtn = (val, label, count, isToday = false) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = [
      'cal-day-btn',
      selectedCalendarDay === val ? 'active' : '',
      isToday ? 'is-today' : '',
      count > 0 ? 'has-items' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const lbl = document.createElement('span');
    lbl.textContent = label;
    const cnt = document.createElement('span');
    cnt.className = 'cal-day-count';
    cnt.textContent = String(count);

    btn.append(lbl, cnt);
    btn.addEventListener('click', () => {
      selectedCalendarDay = val;
      renderCalendarPane();
    });
    return btn;
  };

  calendarDayStrip.appendChild(makeDayBtn('all', t('filterAll'), totalScheduled, false));
  for (let i = 0; i < 7; i++) {
    calendarDayStrip.appendChild(makeDayBtn(i, weekdays[i].short, buckets[i].length, i === todayIdx));
  }

  // Rendu de la liste calendrier
  calendarListEl.replaceChildren();

  const createCalCard = ({ bm, info, isAvailableBanner = false, latestAired = 0, unseen = false }) => {
    const card = document.createElement('div');
    card.className = `cal-card${isAvailableBanner && unseen ? ' is-available' : ''}`;
    card.setAttribute('role', 'button');
    card.tabIndex = 0;

    const openAndAck = async () => {
      if (isAvailableBanner && unseen) {
        await markReleasesSeen([[bm.id, latestAired]]);
        renderCalendarPane();
      }
      const safeUrl = sanitizeUrl(bm.url);
      if (safeUrl) chrome.tabs.create({ url: safeUrl });
    };

    card.addEventListener('click', openAndAck);
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openAndAck();
      }
    });

    const safeCover = sanitizeCoverUrl(bm.coverUrl);
    if (safeCover) {
      const img = document.createElement('img');
      img.className = 'cal-cover';
      img.src = safeCover;
      img.alt = bm.title;
      img.referrerPolicy = 'no-referrer';
      card.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'cal-cover-ph';
      ph.textContent = (bm.title || '?').slice(0, 2).toUpperCase();
      card.appendChild(ph);
    }

    const body = document.createElement('div');
    body.className = 'cal-body';

    const title = document.createElement('div');
    title.className = 'cal-title';
    title.textContent = bm.title;

    const meta = document.createElement('div');
    meta.className = 'cal-meta';

    const epNum = isAvailableBanner ? latestAired : info.nextEpisode;
    const epPill = document.createElement('span');
    epPill.className = 'cal-ep-pill';
    epPill.textContent = t('discoverEpNum').replace('{n}', String(epNum));
    meta.appendChild(epPill);

    if (isAvailableBanner) {
      const avail = document.createElement('button');
      avail.type = 'button';
      avail.className = `cal-avail-badge${unseen ? '' : ' is-seen'}`;
      avail.textContent = t('discoverAvailableNow');
      if (unseen) {
        avail.title = t('calendarMarkSeenTooltip');
        avail.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          await markReleasesSeen([[bm.id, latestAired]]);
          renderCalendarPane();
        });
      }
      meta.appendChild(avail);
    } else if (info.nextAirDate) {
      const timeSpan = document.createElement('span');
      timeSpan.className = 'cal-time-badge';
      timeSpan.textContent = formatLocalTimeHHMM(info.nextAirDate, locale);

      const cdSpan = document.createElement('span');
      cdSpan.textContent = `· ${formatCalendarCountdown(info.nextAirDate)}`;

      meta.append(timeSpan, cdSpan);
    }

    body.append(title, meta);
    card.appendChild(body);
    return card;
  };

  if (selectedCalendarDay === 'all' && availableNow.length > 0) {
    const unseenItems = availableNow.filter((it) => it.unseen);
    const headerRow = document.createElement('div');
    headerRow.className = 'cal-group-row';

    const h = document.createElement('h4');
    h.className = `cal-group-title${unseenItems.length > 0 ? ' is-today' : ''}`;
    h.textContent = t('discoverAvailableGroup');
    headerRow.appendChild(h);

    if (unseenItems.length > 0) {
      const btnAllSeen = document.createElement('button');
      btnAllSeen.type = 'button';
      btnAllSeen.className = 'cal-mark-seen-btn';
      btnAllSeen.textContent = t('calendarMarkAllSeen');
      btnAllSeen.addEventListener('click', async () => {
        await markReleasesSeen(unseenItems.map((it) => [it.bm.id, it.latestAired]));
        renderCalendarPane();
      });
      headerRow.appendChild(btnAllSeen);
    }

    calendarListEl.appendChild(headerRow);
    for (const item of availableNow) {
      calendarListEl.appendChild(
        createCalCard({
          bm: item.bm,
          info: item.info,
          isAvailableBanner: true,
          latestAired: item.latestAired,
          unseen: item.unseen,
        })
      );
    }
  }

  // Ordre des jours en partant d'aujourd'hui si 'all', sinon uniquement le jour choisi
  const dayOrder =
    selectedCalendarDay === 'all'
      ? Array.from({ length: 7 }, (_, offset) => (todayIdx + offset) % 7)
      : [selectedCalendarDay];

  let renderedCount = selectedCalendarDay === 'all' ? availableNow.length : 0;

  for (const dayIdx of dayOrder) {
    const entries = buckets[dayIdx];
    if (entries.length === 0) continue;
    renderedCount += entries.length;

    const heading = document.createElement('h4');
    heading.className = `cal-group-title${dayIdx === todayIdx ? ' is-today' : ''}`;
    const label = weekdays[dayIdx].long;
    heading.textContent =
      dayIdx === todayIdx ? `${t('statsToday')} · ${label}` : label;
    calendarListEl.appendChild(heading);

    for (const entry of entries) {
      calendarListEl.appendChild(createCalCard({ bm: entry.bm, info: entry.info }));
    }
  }

  if (renderedCount === 0 && !renderSequelRadarSection()) {
    const box = document.createElement('div');
    box.className = 'discover-empty-box';
    const msg = document.createElement('span');
    msg.textContent =
      selectedCalendarDay === 'all'
        ? t('calendarEmptyAll')
        : t('calendarEmptyDay');
    box.appendChild(msg);

    if (selectedCalendarDay === 'all') {
      const btnExplore = document.createElement('button');
      btnExplore.type = 'button';
      btnExplore.className = 'btn-primary btn-small';
      btnExplore.textContent = t('calendarExploreSeasonBtn');
      btnExplore.addEventListener('click', () => switchDiscoverTab('seasonal'));
      box.appendChild(btnExplore);
    }
    calendarListEl.appendChild(box);
  } else if (renderedCount > 0) {
    renderSequelRadarSection();
  }
}

function updateSeasonButtonsLabels() {
  const { current, next } = getCurrentAndNextSeason();
  if (btnSeasonCurrent) {
    btnSeasonCurrent.textContent = getSeasonLabel(current);
    btnSeasonCurrent.classList.toggle('active', selectedSeasonSlot === 'current');
  }
  if (btnSeasonNext) {
    btnSeasonNext.textContent = getSeasonLabel(next);
    btnSeasonNext.classList.toggle('active', selectedSeasonSlot === 'next');
  }
}

function renderTasteDnaBar() {
  if (!discoverTasteBox || !discoverTasteChips) return;
  const topGenres = cachedTasteProfile?.topGenres || [];
  if (topGenres.length === 0) {
    discoverTasteBox.classList.add('hidden');
    return;
  }

  discoverTasteBox.classList.remove('hidden');
  discoverTasteChips.replaceChildren();

  for (const g of topGenres.slice(0, 6)) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `taste-chip${selectedDiscoverGenre === g.name ? ' active' : ''}`;
    chip.textContent = g.name;
    chip.addEventListener('click', () => {
      selectedDiscoverGenre = selectedDiscoverGenre === g.name ? null : g.name;
      renderTasteDnaBar();
      renderDiscoverCards();
    });
    discoverTasteChips.appendChild(chip);
  }
}

function renderDiscoverCards() {
  if (!discoverListEl) return;
  const locale = appSettings.language || 'en';
  const seasons = getCurrentAndNextSeason();
  const targetSeason = selectedSeasonSlot === 'next' ? seasons.next : seasons.current;
  const seasonKey = `${targetSeason.season}_${targetSeason.year}`;
  const rawItems = cachedSeasonalMap.get(seasonKey);

  if (!rawItems) return;

  if (discoverTipEl) {
    const needsRatings = cachedTasteProfile && !cachedTasteProfile.hasRatings;
    discoverTipEl.textContent = t('discoverRateTip');
    discoverTipEl.classList.toggle('hidden', !needsRatings);
  }

  const ranked = rankSeasonalForUser(rawItems, allBookmarks, cachedTasteProfile, {
    genreFilter: selectedDiscoverGenre,
    statusFilter: selectedDiscoverStatus,
  });

  discoverListEl.replaceChildren();

  if (ranked.length === 0) {
    const box = document.createElement('div');
    box.className = 'discover-empty-box';
    box.textContent = t('discoverEmptyResults');
    discoverListEl.appendChild(box);
    return;
  }

  for (const item of ranked.slice(0, 30)) {
    const card = document.createElement('div');
    card.className = 'discover-card';

    const safeCover = sanitizeCoverUrl(item.coverUrl);
    if (safeCover) {
      const img = document.createElement('img');
      img.className = 'discover-cover';
      img.src = safeCover;
      img.alt = item.title;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      card.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'cal-cover-ph';
      ph.style.width = '52px';
      ph.style.height = '76px';
      ph.textContent = item.title.slice(0, 2).toUpperCase();
      card.appendChild(ph);
    }

    const body = document.createElement('div');
    body.className = 'discover-body';

    const top = document.createElement('div');
    top.className = 'discover-top';

    const title = document.createElement('div');
    title.className = 'discover-title';
    title.textContent = item.title;
    top.appendChild(title);

    if (item.matchPercent !== null) {
      const matchPill = document.createElement('span');
      matchPill.className = 'discover-match-pill';
      matchPill.textContent = `${item.matchPercent}%`;
      matchPill.title = t('discoverMatchTooltip');
      top.appendChild(matchPill);
    }
    body.appendChild(top);

    const scheduleStr = formatSeasonItemSchedule(item, locale);
    if (scheduleStr) {
      const schedEl = document.createElement('div');
      schedEl.className = 'discover-schedule';
      schedEl.textContent = scheduleStr;
      body.appendChild(schedEl);
    }

    if (item.reasons?.length > 0) {
      const reasonsRow = document.createElement('div');
      reasonsRow.className = 'discover-reasons';
      for (const r of item.reasons.slice(0, 3)) {
        const tag = document.createElement('span');
        tag.className = 'discover-reason-tag';
        tag.textContent = r;
        reasonsRow.appendChild(tag);
      }
      body.appendChild(reasonsRow);
    }

    const actions = document.createElement('div');
    actions.className = 'discover-card-actions';

    const btnPlan = document.createElement('button');
    btnPlan.type = 'button';
    if (item.alreadyInLib) {
      btnPlan.className = 'btn-small btn-plan is-planned';
      btnPlan.textContent = `✓ ${t('discoverInLibrary')}`;
      btnPlan.disabled = true;
    } else {
      btnPlan.className = 'btn-primary btn-plan';
      btnPlan.textContent = `+ ${t('discoverPlanBtn')}`;
      btnPlan.addEventListener('click', async () => {
        btnPlan.disabled = true;
        try {
          const saved = await upsertBookmark({
            id: `anilist_anime_${item.id}`,
            anilistId: item.id,
            title: item.title,
            chapter: 0,
            type: 'anime',
            status: 'planning',
            url: item.siteUrl,
            coverUrl: item.coverUrl,
            aliases: item.allTitles,
            episodeDuration: item.duration || null,
          });
          notifyTrackerSync(saved, { allowAutoComplete: false });
          await loadBookmarks();
          loadReleaseCacheAndRefresh();
          showStatus(t('discoverPlannedToast').replace('{title}', item.title));
        } catch (err) {
          btnPlan.disabled = false;
          showStatus(err?.message || t('errSave'), true);
        }
      });
    }

    const btnExt = document.createElement('button');
    btnExt.type = 'button';
    btnExt.className = 'btn-small btn-ext';
    btnExt.textContent = 'AniList ↗';
    btnExt.addEventListener('click', () => {
      const safe = sanitizeUrl(item.siteUrl);
      if (safe) chrome.tabs.create({ url: safe });
    });

    actions.append(btnPlan, btnExt);
    body.appendChild(actions);
    card.appendChild(body);
    discoverListEl.appendChild(card);
  }
}

function createDiscoverSkeletons(count = 4) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const card = document.createElement('div');
    card.className = 'discover-skeleton-card';
    card.setAttribute('aria-hidden', 'true');

    const cover = document.createElement('div');
    cover.className = 'discover-skeleton-cover';

    const body = document.createElement('div');
    body.className = 'discover-skeleton-body';

    const l1 = document.createElement('div');
    l1.className = 'discover-skeleton-line discover-skeleton-line--title';
    const l2 = document.createElement('div');
    l2.className = 'discover-skeleton-line discover-skeleton-line--meta';
    const l3 = document.createElement('div');
    l3.className = 'discover-skeleton-line discover-skeleton-line--short';

    body.append(l1, l2, l3);
    card.append(cover, body);
    frag.appendChild(card);
  }
  return frag;
}

async function loadAndRenderSeasonalPane({ force = false } = {}) {
  if (!discoverListEl) return;
  updateSeasonButtonsLabels();
  const seasons = getCurrentAndNextSeason();
  const targetSeason = selectedSeasonSlot === 'next' ? seasons.next : seasons.current;
  const seasonKey = `${targetSeason.season}_${targetSeason.year}`;

  if (!force && cachedTasteProfile && cachedSeasonalMap.has(seasonKey)) {
    renderTasteDnaBar();
    renderDiscoverCards();
    return;
  }

  discoverListEl.replaceChildren(createDiscoverSkeletons(4));
  btnDiscoverRefresh?.classList.add('is-spinning');

  try {
    const [profile, seasonalItems] = await Promise.all([
      getOrBuildTasteProfile(allBookmarks, { force }),
      fetchSeasonalAnime(targetSeason.season, targetSeason.year, { force }),
    ]);
    cachedTasteProfile = profile;
    cachedSeasonalMap.set(seasonKey, seasonalItems);
    renderTasteDnaBar();
    renderDiscoverCards();
  } catch (err) {
    discoverListEl.replaceChildren();
    const errBox = document.createElement('div');
    errBox.className = 'discover-empty-box';
    errBox.textContent = err?.message || t('discoverLoadError');
    discoverListEl.appendChild(errBox);
  } finally {
    btnDiscoverRefresh?.classList.remove('is-spinning');
  }
}

function switchDiscoverTab(tab) {
  activeDiscoverTab = tab === 'seasonal' ? 'seasonal' : 'calendar';
  const isCal = activeDiscoverTab === 'calendar';
  btnDiscoverTabCalendar?.classList.toggle('active', isCal);
  btnDiscoverTabSeasonal?.classList.toggle('active', !isCal);
  discoverPaneCalendar?.classList.toggle('hidden', !isCal);
  discoverPaneSeasonal?.classList.toggle('hidden', isCal);

  if (isCal) {
    renderCalendarPane();
  } else {
    loadAndRenderSeasonalPane({ force: false });
  }
}

btnToggleDiscover?.addEventListener('click', () => {
  const isOpening = discoverPanel.classList.contains('hidden');
  closeAllPanels();
  if (!isOpening) return;
  updateSeasonButtonsLabels();
  discoverPanel.classList.remove('hidden');
  switchDiscoverTab(activeDiscoverTab);
});

btnCloseDiscover?.addEventListener('click', () => {
  discoverPanel?.classList.add('hidden');
});

calendarTypeFilterEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cal-type]');
  if (!btn) return;
  selectedCalendarType = btn.dataset.calType || 'all';
  renderCalendarPane();
});

btnDiscoverTabCalendar?.addEventListener('click', () => switchDiscoverTab('calendar'));
btnDiscoverTabSeasonal?.addEventListener('click', () => switchDiscoverTab('seasonal'));

btnSeasonCurrent?.addEventListener('click', () => {
  if (selectedSeasonSlot === 'current') return;
  selectedSeasonSlot = 'current';
  selectedDiscoverGenre = null;
  loadAndRenderSeasonalPane({ force: false });
});

btnSeasonNext?.addEventListener('click', () => {
  if (selectedSeasonSlot === 'next') return;
  selectedSeasonSlot = 'next';
  selectedDiscoverGenre = null;
  loadAndRenderSeasonalPane({ force: false });
});

discoverStatusFilter?.addEventListener('change', (e) => {
  selectedDiscoverStatus = e.target.value || 'all';
  renderDiscoverCards();
});

btnDiscoverRefresh?.addEventListener('click', async () => {
  if (activeDiscoverTab === 'calendar') {
    btnDiscoverRefresh.classList.add('is-spinning');
    try {
      const [reply, seqReply] = await Promise.all([
        chrome.runtime.sendMessage({ type: 'REFRESH_RELEASE_CACHE', force: true }),
        chrome.runtime.sendMessage({ type: 'REFRESH_SEQUEL_RADAR', force: true }),
      ]);
      if (reply?.ok && reply.cache) {
        releaseCache = reply.cache;
        updateDiscoverLiveDot();
        renderList();
      }
      if (seqReply?.ok && seqReply.cache) {
        sequelRadarCache = seqReply.cache;
      }
      renderCalendarPane();
    } catch {
      // Silencieux
    } finally {
      btnDiscoverRefresh.classList.remove('is-spinning');
    }
  } else {
    await loadAndRenderSeasonalPane({ force: true });
  }
});

// --- Pont Fin de saison Animé -> Manga / Light Novel ---
let activeBridgeBookmark = null;
let activeBridgeSeasonOverride = null;

function findExistingSourceBookmark(source) {
  const sourceKeys = new Set(
    [source.title, ...(source.allTitles || [])].map(normalizeTitleKey).filter(Boolean)
  );
  return (
    allBookmarks.find((b) => {
      if (b.type === 'anime' || b.type === 'series') return false;
      if (source.anilistId && (Number(b.anilistId) === source.anilistId || b.id === `anilist_${source.anilistId}`)) {
        return true;
      }
      const bKeys = [b.title, ...(b.aliases || [])].map(normalizeTitleKey);
      return bKeys.some((k) => k && sourceKeys.has(k));
    }) || null
  );
}

function findExistingSequelBookmark(sequel) {
  if (!sequel) return null;
  const seqKey = normalizeTitleKey(sequel.title);
  return (
    allBookmarks.find((b) => {
      if (b.type !== 'anime') return false;
      if (sequel.id && (Number(b.anilistId) === sequel.id || b.id === `anilist_anime_${sequel.id}`)) {
        return true;
      }
      return normalizeTitleKey(b.title) === seqKey;
    }) || null
  );
}

function formatBridgePointLabel(source) {
  const hasCh = source.startChapter !== null && source.startChapter !== undefined;
  const hasVol = source.startVolume !== null && source.startVolume !== undefined;
  if (source.kind === 'ln' && hasVol && hasCh) {
    return t('bridgeResumeVolCh')
      .replace('{vol}', String(source.startVolume))
      .replace('{ch}', String(source.startChapter));
  }
  if (source.kind === 'ln' && hasVol) {
    return t('bridgeResumeVol').replace('{vol}', String(source.startVolume));
  }
  if (hasCh) {
    return t('bridgeResumeCh').replace('{ch}', String(source.startChapter));
  }
  return t('bridgeUnknownPoint');
}

async function renderBridgePanel(bm, { force = false } = {}) {
  if (!bm || !bridgePanel || !bridgeAnimeHeader || !bridgeContentEl) return;

  const workingBm = activeBridgeSeasonOverride
    ? { ...bm, season: activeBridgeSeasonOverride }
    : bm;

  // En-tête de l'animé
  bridgeAnimeHeader.replaceChildren();
  const safeCover = sanitizeCoverUrl(bm.coverUrl);
  if (safeCover) {
    const img = document.createElement('img');
    img.className = 'bridge-anime-cover';
    img.src = safeCover;
    img.alt = bm.title;
    img.referrerPolicy = 'no-referrer';
    bridgeAnimeHeader.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'cal-cover-ph';
    ph.textContent = (bm.title || '?').slice(0, 2).toUpperCase();
    bridgeAnimeHeader.appendChild(ph);
  }

  const metaWrap = document.createElement('div');
  metaWrap.className = 'bridge-anime-meta';
  const titleEl = document.createElement('div');
  titleEl.className = 'bridge-anime-title';
  titleEl.textContent = bm.title;
  const subRow = document.createElement('div');
  subRow.className = 'bridge-anime-sub';

  const epTxt = document.createElement('span');
  epTxt.textContent = `${t('unitEpShort')} ${bm.chapter ?? 0}`;
  subRow.appendChild(epTxt);

  metaWrap.append(titleEl, subRow);
  bridgeAnimeHeader.appendChild(metaWrap);

  bridgeContentEl.replaceChildren();
  const loadingBox = document.createElement('div');
  loadingBox.className = 'discover-empty-box';
  loadingBox.textContent = t('bridgeLoading');
  bridgeContentEl.appendChild(loadingBox);

  const data = await resolveAdaptationBridge(workingBm, { force });
  if (activeBridgeBookmark?.id !== bm.id) return; // Panneau changé entre-temps

  // Ajoute le sélecteur de saison adapté exactement au nombre de saisons existantes de l'animé
  const seasonsList = Array.isArray(data.availableSeasons) && data.availableSeasons.length > 0
    ? data.availableSeasons
    : [data.animeSeason || 1];

  if (seasonsList.length > 1) {
    const seasonSelect = document.createElement('select');
    seasonSelect.className = 'bridge-season-select';
    for (const s of seasonsList) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = t('bridgeSeasonOption').replace('{n}', String(s));
      if (s === data.animeSeason) opt.selected = true;
      seasonSelect.appendChild(opt);
    }
    seasonSelect.addEventListener('change', () => {
      activeBridgeSeasonOverride = Number(seasonSelect.value) || 1;
      renderBridgePanel(bm);
    });
    subRow.prepend(seasonSelect);
  } else {
    const seasonBadge = document.createElement('span');
    seasonBadge.className = 'bridge-origin-pill';
    seasonBadge.textContent = t('bridgeSeasonOption').replace('{n}', String(seasonsList[0]));
    subRow.prepend(seasonBadge);
  }

  bridgeContentEl.replaceChildren();

  // 1. Suite animé (Sequel) si existante / annoncée
  if (data.sequelAnime) {
    const seq = data.sequelAnime;
    const seqCard = document.createElement('div');
    seqCard.className = 'bridge-sequel-card';

    const seqBody = document.createElement('div');
    seqBody.className = 'bridge-sequel-body';
    const kicker = document.createElement('span');
    kicker.className = 'bridge-sequel-kicker';
    kicker.textContent = seq.startYear
      ? `${t('bridgeSequelAnime')} · ${seq.startYear}`
      : t('bridgeSequelAnime');
    const seqTitle = document.createElement('div');
    seqTitle.className = 'bridge-sequel-title';
    seqTitle.textContent = seq.title;
    seqBody.append(kicker, seqTitle);

    const existingSeq = findExistingSequelBookmark(seq);
    const btnSeq = document.createElement('button');
    btnSeq.type = 'button';
    btnSeq.className = existingSeq ? 'btn-small' : 'btn-primary btn-small';
    btnSeq.textContent = existingSeq ? `✓ ${t('discoverInLibrary')}` : `+ ${t('discoverPlanBtn')}`;
    if (existingSeq) {
      btnSeq.disabled = true;
    } else {
      btnSeq.addEventListener('click', async () => {
        btnSeq.disabled = true;
        try {
          const saved = await upsertBookmark({
            id: `anilist_anime_${seq.id}`,
            anilistId: seq.id,
            title: seq.title,
            chapter: 0,
            type: 'anime',
            status: 'planning',
            url: seq.siteUrl,
            coverUrl: seq.coverUrl,
          });
          notifyTrackerSync(saved, { allowAutoComplete: false });
          await loadBookmarks();
          btnSeq.textContent = `✓ ${t('discoverInLibrary')}`;
          btnSeq.className = 'btn-small';
          showStatus(t('discoverPlannedToast').replace('{title}', seq.title));
        } catch (err) {
          btnSeq.disabled = false;
          showStatus(err?.message || t('errSave'), true);
        }
      });
    }

    seqCard.append(seqBody, btnSeq);
    bridgeContentEl.appendChild(seqCard);
  }

  // 2. Adaptations sources : Manga / Manhwa / Manhua / Light Novel
  if (data.sources.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'discover-empty-box';
    const msg = document.createElement('span');
    msg.textContent = t('bridgeOriginalAnime');
    const btnMu = document.createElement('button');
    btnMu.type = 'button';
    btnMu.className = 'btn-secondary btn-small';
    btnMu.textContent = `${t('bridgeCheckMangaUpdates')} ↗`;
    btnMu.addEventListener('click', () => {
      const safe = sanitizeUrl(data.mangaUpdatesUrl);
      if (safe) chrome.tabs.create({ url: safe });
    });
    emptyBox.append(msg, btnMu);
    bridgeContentEl.appendChild(emptyBox);
    return;
  }

  for (const src of data.sources) {
    const card = document.createElement('div');
    card.className = 'bridge-source-card';

    // Top row : poster + titre + badges
    const topRow = document.createElement('div');
    topRow.className = 'bridge-source-top';

    const safeCover = sanitizeCoverUrl(src.coverUrl);
    if (safeCover) {
      const img = document.createElement('img');
      img.className = 'bridge-source-cover';
      img.src = safeCover;
      img.alt = src.title;
      img.referrerPolicy = 'no-referrer';
      topRow.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'cal-cover-ph';
      ph.style.width = '52px';
      ph.style.height = '76px';
      ph.textContent = src.title.slice(0, 2).toUpperCase();
      topRow.appendChild(ph);
    }

    const infoCol = document.createElement('div');
    infoCol.className = 'bridge-source-info';

    const badges = document.createElement('div');
    badges.className = 'bridge-source-badges';
    const kindPill = document.createElement('span');
    kindPill.className = 'bridge-kind-pill';
    kindPill.textContent = getCategoryLabel(src.kind);
    badges.appendChild(kindPill);

    const originPill = document.createElement('span');
    originPill.className = 'bridge-origin-pill';
    originPill.textContent = src.relationType === 'SOURCE' ? t('bridgeOriginSource') : t('bridgeOriginAdaptation');
    badges.appendChild(originPill);

    const srcTitle = document.createElement('div');
    srcTitle.className = 'bridge-source-title';
    srcTitle.textContent = src.title;

    const counts = [];
    if (src.totalChapters) counts.push(`${src.totalChapters} ${t('statsActivityChUnit')}`);
    if (src.totalVolumes) counts.push(`${src.totalVolumes} vol.`);
    if (src.status === 'FINISHED') counts.push(t('statusCompleted'));
    else if (src.status === 'RELEASING') counts.push(t('statusWatching'));

    infoCol.append(badges, srcTitle);
    if (counts.length > 0) {
      const countsEl = document.createElement('div');
      countsEl.className = 'bridge-source-counts';
      countsEl.textContent = counts.join(' · ');
      infoCol.appendChild(countsEl);
    }
    topRow.appendChild(infoCol);
    card.appendChild(topRow);

    // Callout point de reprise
    const hasPoint = src.startChapter !== null || src.startVolume !== null;
    const callout = document.createElement('div');
    callout.className = `bridge-callout${hasPoint ? '' : ' is-unknown'}`;

    const calloutMain = document.createElement('div');
    calloutMain.className = 'bridge-callout-main';
    const calloutVal = document.createElement('span');
    calloutVal.className = 'bridge-callout-value';
    calloutVal.textContent = formatBridgePointLabel(src);
    calloutMain.appendChild(calloutVal);

    if (src.arcName) {
      const arcEl = document.createElement('span');
      arcEl.className = 'bridge-callout-sub';
      arcEl.textContent = src.arcName;
      calloutMain.appendChild(arcEl);
    }

    const calloutRight = document.createElement('div');
    calloutRight.className = 'bridge-callout-right';
    if (src.confidence === 'verified' || src.confidence === 'user') {
      const vBadge = document.createElement('span');
      vBadge.className = 'bridge-verified-badge';
      vBadge.textContent = src.confidence === 'user' ? t('bridgeBadgeCustom') : t('bridgeBadgeVerified');
      calloutRight.appendChild(vBadge);
    }

    const btnEditPoint = document.createElement('button');
    btnEditPoint.type = 'button';
    btnEditPoint.className = 'btn-small';
    btnEditPoint.textContent = hasPoint ? '✎' : t('bridgeSetPointBtn');
    btnEditPoint.title = t('bridgeSetPointBtn');
    calloutRight.appendChild(btnEditPoint);

    callout.append(calloutMain, calloutRight);
    card.appendChild(callout);

    // Mini éditeur inline (caché par défaut)
    const editRow = document.createElement('div');
    editRow.className = 'bridge-edit-row hidden';

    const chInput = document.createElement('input');
    chInput.type = 'number';
    chInput.step = '0.5';
    chInput.min = '0';
    chInput.placeholder = t('statsActivityChUnit');
    chInput.value = src.startChapter ?? '';

    const volInput = document.createElement('input');
    volInput.type = 'number';
    volInput.step = '1';
    volInput.min = '1';
    volInput.placeholder = 'Vol.';
    volInput.value = src.startVolume ?? '';

    const btnSavePoint = document.createElement('button');
    btnSavePoint.type = 'button';
    btnSavePoint.className = 'btn-primary btn-small';
    btnSavePoint.textContent = t('btnSave');
    btnSavePoint.addEventListener('click', async () => {
      await saveCustomBridgePoint(bm.id, src.sourceKey, {
        chapter: chInput.value.trim() ? Number(chInput.value) : null,
        volume: src.kind === 'ln' && volInput.value.trim() ? Number(volInput.value) : null,
        arc: src.arcName || '',
      });
      customBridgesCache = await loadCustomBridgesMap();
      renderList();
      showStatus(t('bridgePointSaved'));
      await renderBridgePanel(bm);
    });

    if (src.kind === 'ln') editRow.append(volInput, chInput, btnSavePoint);
    else editRow.append(chInput, btnSavePoint);
    card.appendChild(editRow);

    btnEditPoint.addEventListener('click', () => {
      editRow.classList.toggle('hidden');
      if (!editRow.classList.contains('hidden')) {
        (src.kind === 'ln' ? volInput : chInput).focus();
      }
    });

    // Boutons d'action : + Reprendre dans ma liste | AniList | MangaUpdates
    const actionsRow = document.createElement('div');
    actionsRow.className = 'bridge-actions';

    const existingSrc = findExistingSourceBookmark(src);
    const targetChapter = src.startChapter ?? src.startVolume ?? 1;

    const btnTransfer = document.createElement('button');
    btnTransfer.type = 'button';
    btnTransfer.className = existingSrc ? 'btn-secondary btn-small' : 'btn-primary';
    if (existingSrc) {
      btnTransfer.textContent = `✓ ${t('bridgeAlreadyTracking').replace('{ch}', String(existingSrc.chapter ?? 0))}`;
      btnTransfer.addEventListener('click', () => {
        const safe = sanitizeUrl(existingSrc.url);
        if (safe) chrome.tabs.create({ url: safe });
      });
    } else {
      btnTransfer.textContent = hasPoint
        ? t('bridgeAddAtBtn').replace('{ch}', String(targetChapter))
        : t('bridgeAddListBtn');
      btnTransfer.addEventListener('click', async () => {
        btnTransfer.disabled = true;
        try {
          const saved = await upsertBookmark({
            id: src.anilistId ? `anilist_${src.anilistId}` : undefined,
            anilistId: src.anilistId || undefined,
            title: src.title,
            chapter: targetChapter,
            type: src.kind,
            status: 'watching',
            url: src.siteUrl,
            coverUrl: src.coverUrl,
            aliases: src.allTitles,
          });
          notifyTrackerSync(saved, { allowAutoComplete: false });
          await loadBookmarks();
          showStatus(t('bridgeAddedToast').replace('{title}', src.title).replace('{ch}', String(targetChapter)));
          await renderBridgePanel(bm);
        } catch (err) {
          btnTransfer.disabled = false;
          showStatus(err?.message || t('errSave'), true);
        }
      });
    }

    const btnAni = document.createElement('button');
    btnAni.type = 'button';
    btnAni.className = 'btn-small';
    btnAni.textContent = 'AniList ↗';
    btnAni.addEventListener('click', () => {
      const safe = sanitizeUrl(src.siteUrl);
      if (safe) chrome.tabs.create({ url: safe });
    });

    const btnMu = document.createElement('button');
    btnMu.type = 'button';
    btnMu.className = 'btn-small';
    btnMu.textContent = 'MU ↗';
    btnMu.title = t('bridgeCheckMangaUpdates');
    btnMu.addEventListener('click', () => {
      const safe = sanitizeUrl(src.mangaUpdatesUrl);
      if (safe) chrome.tabs.create({ url: safe });
    });

    actionsRow.append(btnTransfer, btnAni, btnMu);
    card.appendChild(actionsRow);
    bridgeContentEl.appendChild(card);
  }
}

function openBridgePanel(bm) {
  if (!bm || !bridgePanel) return;
  closeAllPanels();
  activeBridgeBookmark = bm;
  activeBridgeSeasonOverride = null;
  bridgePanel.classList.remove('hidden');
  renderBridgePanel(bm);
}

btnCloseBridge?.addEventListener('click', () => {
  activeBridgeBookmark = null;
  activeBridgeSeasonOverride = null;
  bridgePanel?.classList.add('hidden');
});

// --- Social Studio : Carte de Recommandation PNG, Profil Partageable & Affinité ---
let activeRecoBookmark = null;
let activeRecoBlob = null;
let activeRecoPreviewUrl = null;
let activeSocialTab = 'profile';
let lastAffinityResult = null;
let lastFriendProfile = null;

function getDisplayPseudo() {
  const custom = (appSettings.profileName || '').trim();
  if (custom) return custom;
  const alTxt = anilistStatusText?.textContent || '';
  const malTxt = malStatusText?.textContent || '';
  for (const raw of [alTxt, malTxt]) {
    const m = raw.match(/:\s*(.+)$/);
    if (m && m[1] && !/non connect|not connect/i.test(m[1])) {
      return m[1].trim().slice(0, 28);
    }
  }
  return t('socialDefaultPseudo');
}

function getBookmarkStatusLabelForCard(bm) {
  const map = {
    watching: 'statusWatching',
    completed: 'statusCompleted',
    on_hold: 'statusOnHold',
    dropped: 'statusDropped',
    planning: 'statusPlanning',
  };
  return t(map[getEffectiveStatus(bm)] || 'statusWatching');
}

async function openRecoPanel(bm) {
  if (!bm || !recoPanel || !recoPreviewWrap) return;
  closeAllPanels();
  activeRecoBookmark = bm;
  activeRecoBlob = null;
  if (activeRecoPreviewUrl) {
    URL.revokeObjectURL(activeRecoPreviewUrl);
    activeRecoPreviewUrl = null;
  }

  recoPreviewWrap.textContent = t('socialGeneratingCard');
  recoPanel.classList.remove('hidden');

  const isVideo = VIDEO_CATEGORIES.has(bm.type);
  const progressLabel = `${isVideo ? t('unitEpShort') : t('unitChShort')} ${bm.chapter ?? 0}`;

  try {
    const blob = await generateRecommendationCardBlob(bm, {
      pseudo: getDisplayPseudo(),
      categoryLabel: getCategoryLabel(bm.type),
      statusLabel: getBookmarkStatusLabelForCard(bm),
      progressLabel,
      ratingText: bm.rating !== null && bm.rating !== undefined ? formatRating(bm.rating) : '',
      fallbackQuote: t('socialRecoFallbackQuote'),
      recommendedByText: t('socialRecommendedBy'),
      watermark: t('watermark'),
    });
    if (activeRecoBookmark?.id !== bm.id) return;
    activeRecoBlob = blob;
    activeRecoPreviewUrl = URL.createObjectURL(blob);
    recoPreviewWrap.replaceChildren();
    const img = document.createElement('img');
    img.src = activeRecoPreviewUrl;
    img.alt = bm.title;
    recoPreviewWrap.appendChild(img);
  } catch {
    recoPreviewWrap.textContent = t('statsGenerateErr');
  }
}

btnCloseReco?.addEventListener('click', () => {
  activeRecoBookmark = null;
  recoPanel?.classList.add('hidden');
});

btnReviewRecoCard?.addEventListener('click', () => {
  if (activeReviewBookmark) openRecoPanel(activeReviewBookmark);
});

btnRecoDownload?.addEventListener('click', () => {
  if (!activeRecoBlob || !activeRecoBookmark) return;
  const url = URL.createObjectURL(activeRecoBlob);
  const a = document.createElement('a');
  const slug = normalizeTitleKey(activeRecoBookmark.title).replace(/\s+/g, '-') || 'recommendation';
  a.href = url;
  a.download = `reco-${slug}.png`;
  a.click();
  URL.revokeObjectURL(url);
  showStatus(t('statsDownloaded'));
});

btnRecoCopy?.addEventListener('click', async () => {
  if (!activeRecoBlob) return;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': activeRecoBlob })]);
    showStatus(t('statsCopied'));
  } catch {
    showStatus(t('statsCopyErr'), true);
  }
});

btnRecoShare?.addEventListener('click', async () => {
  if (!activeRecoBlob || !activeRecoBookmark) return;
  try {
    const file = new File([activeRecoBlob], 'recommendation.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: activeRecoBookmark.title,
        text: t('socialRecommendedBy').replace('{name}', getDisplayPseudo()),
        files: [file],
      });
    } else {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': activeRecoBlob })]);
      showStatus(t('statsShareFallback'));
    }
  } catch (err) {
    if (err?.name !== 'AbortError') showStatus(t('statsShareErr'), true);
  }
});

async function buildCurrentUserProfileSnapshot() {
  const videoItems = allBookmarks.filter((bm) => VIDEO_CATEGORIES.has(bm.type));
  const watchInfo = computeVideoWatchTime(videoItems);
  const watchHours = Math.round((watchInfo?.totalMinutes || 0) / 60);
  const act = computeActivityStats(activityLogCache, 'reading', []);

  // Réutilise les genres en cache s'ils existent (0 requête réseau bloquante)
  let topGenres = (cachedTasteProfile?.topGenres || []).map((g) => g.name);
  if (topGenres.length === 0) {
    try {
      const res = await chrome.storage.local.get('taste_profile_v1');
      topGenres = (res?.taste_profile_v1?.topGenres || []).map((g) => g.name);
    } catch {
      topGenres = [];
    }
  }

  return buildLocalProfileSnapshot({
    pseudo: getDisplayPseudo(),
    bookmarks: allBookmarks,
    genres: topGenres,
    streak: act.currentStreak || 0,
    watchHours,
  });
}

async function renderSocialProfilePane() {
  if (!socialProfileSummary) return;
  if (socialPseudoInput) {
    socialPseudoInput.value = appSettings.profileName || '';
  }
  const snap = await buildCurrentUserProfileSnapshot();

  socialProfileSummary.replaceChildren();
  const kpis = document.createElement('div');
  kpis.className = 'social-mini-kpis';
  const entries = [
    [String(snap.stats.works), t('statsWorks')],
    [String(snap.stats.chapters), t('statsChapters')],
    [String(snap.stats.episodes), t('statsEpisodes')],
    [`${snap.stats.watchHours}h`, t('socialHoursShort')],
  ];
  for (const [val, lbl] of entries) {
    const cell = document.createElement('div');
    cell.className = 'social-mini-kpi';
    const v = document.createElement('span');
    v.className = 'social-mini-kpi-val';
    v.textContent = val;
    const l = document.createElement('span');
    l.className = 'social-mini-kpi-lbl';
    l.textContent = lbl;
    cell.append(v, l);
    kpis.appendChild(cell);
  }
  socialProfileSummary.appendChild(kpis);

  if (snap.genres.length > 0) {
    const chips = document.createElement('div');
    chips.className = 'discover-reasons';
    for (const g of snap.genres) {
      const tag = document.createElement('span');
      tag.className = 'discover-reason-tag';
      tag.textContent = g;
      chips.appendChild(tag);
    }
    socialProfileSummary.appendChild(chips);
  }
}

function getAffinityTierLabel(tier) {
  const map = {
    soulmates: 'affinityTierSoulmates',
    synergy: 'affinityTierSynergy',
    complementary: 'affinityTierComplementary',
    different: 'affinityTierDifferent',
  };
  return t(map[tier] || 'affinityTierComplementary');
}

function renderAffinityResults(mySnap, friendSnap, affinity) {
  if (!affinityResultEl) return;
  lastAffinityResult = affinity;
  lastFriendProfile = friendSnap;

  affinityResultEl.classList.remove('hidden');
  affinityResultEl.replaceChildren();

  // Hero card avec jauge SVG circulaire
  const hero = document.createElement('div');
  hero.className = 'affinity-hero-card';

  const ringWrap = document.createElement('div');
  ringWrap.className = 'affinity-ring-wrap';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'affinity-ring-svg');
  svg.setAttribute('viewBox', '0 0 68 68');
  const r = 28;
  const circ = 2 * Math.PI * r;

  const bgC = document.createElementNS(ns, 'circle');
  bgC.setAttribute('class', 'affinity-ring-bg');
  bgC.setAttribute('cx', '34');
  bgC.setAttribute('cy', '34');
  bgC.setAttribute('r', String(r));

  const fgC = document.createElementNS(ns, 'circle');
  fgC.setAttribute('class', `affinity-ring-fg${affinity.score >= 80 ? ' is-high' : ''}`);
  fgC.setAttribute('cx', '34');
  fgC.setAttribute('cy', '34');
  fgC.setAttribute('r', String(r));
  fgC.setAttribute('stroke-dasharray', String(circ));
  fgC.setAttribute('stroke-dashoffset', String(circ * (1 - affinity.score / 100)));
  svg.append(bgC, fgC);

  const pct = document.createElement('span');
  pct.className = 'affinity-ring-pct';
  pct.textContent = `${affinity.score}%`;
  ringWrap.append(svg, pct);

  const heroBody = document.createElement('div');
  heroBody.className = 'affinity-hero-body';
  const names = document.createElement('div');
  names.className = 'affinity-names';
  names.textContent = `${mySnap.name} × ${friendSnap.name}`;
  const tierEl = document.createElement('div');
  tierEl.className = 'affinity-tier';
  tierEl.textContent = getAffinityTierLabel(affinity.tier);
  const sub = document.createElement('div');
  sub.className = 'affinity-sub';
  sub.textContent = t('affinitySharedCount').replace('{n}', String(affinity.sharedCount));
  heroBody.append(names, tierEl, sub);

  if (affinity.sharedGenres.length > 0) {
    const gRow = document.createElement('div');
    gRow.className = 'discover-reasons';
    for (const g of affinity.sharedGenres.slice(0, 4)) {
      const pill = document.createElement('span');
      pill.className = 'discover-reason-tag';
      pill.textContent = g;
      gRow.appendChild(pill);
    }
    heroBody.appendChild(gRow);
  }

  hero.append(ringWrap, heroBody);
  affinityResultEl.appendChild(hero);

  // Boutons export Carte Duel PNG
  const exportRow = document.createElement('div');
  exportRow.className = 'social-dual-row';

  const makeAffinityBlob = () =>
    generateAffinityCardBlob(mySnap.name, friendSnap.name, affinity, {
      tierLabel: getAffinityTierLabel(affinity.tier),
      labels: {
        affinityTitle: t('socialTabAffinity'),
        sharedSummary: t('affinitySharedCount'),
        sharedWorks: t('affinitySharedWorks'),
      },
      formatRatingFn: formatRating,
      watermark: t('watermark'),
    });

  const btnDuelPng = document.createElement('button');
  btnDuelPng.type = 'button';
  btnDuelPng.className = 'btn-secondary';
  btnDuelPng.textContent = t('affinityExportPng');
  btnDuelPng.addEventListener('click', async () => {
    try {
      const blob = await makeAffinityBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `affinity-${affinity.score}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showStatus(t('statsDownloaded'));
    } catch {
      showStatus(t('statsGenerateErr'), true);
    }
  });

  const btnDuelCopy = document.createElement('button');
  btnDuelCopy.type = 'button';
  btnDuelCopy.className = 'btn-secondary';
  btnDuelCopy.textContent = t('statsCopy');
  btnDuelCopy.addEventListener('click', async () => {
    try {
      const blob = await makeAffinityBlob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showStatus(t('statsCopied'));
    } catch {
      showStatus(t('statsCopyErr'), true);
    }
  });

  exportRow.append(btnDuelPng, btnDuelCopy);
  affinityResultEl.appendChild(exportRow);

  // Œuvres en commun
  if (affinity.sharedWorks.length > 0) {
    const h = document.createElement('h4');
    h.className = 'affinity-section-title';
    h.textContent = t('affinitySharedWorks');
    affinityResultEl.appendChild(h);

    const list = document.createElement('div');
    list.className = 'affinity-shared-list';
    for (const w of affinity.sharedWorks.slice(0, 6)) {
      const row = document.createElement('div');
      row.className = 'affinity-row';
      const titleEl = document.createElement('span');
      titleEl.className = 'affinity-row-title';
      titleEl.textContent = w.title;
      const sc = document.createElement('span');
      sc.className = 'affinity-row-scores';
      const r1 = w.myRating !== null ? formatRating(w.myRating) : '-';
      const r2 = w.friendRating !== null ? formatRating(w.friendRating) : '-';
      sc.textContent = `${r1} · ${r2}`;
      sc.title = `${mySnap.name}: ${r1} / ${friendSnap.name}: ${r2}`;
      row.append(titleEl, sc);
      list.appendChild(row);
    }
    affinityResultEl.appendChild(list);
  }

  // Pépites de l'ami que tu n'as pas encore vues
  if (affinity.friendGems.length > 0) {
    const h2 = document.createElement('h4');
    h2.className = 'affinity-section-title';
    h2.textContent = t('affinityFriendGems').replace('{name}', friendSnap.name);
    affinityResultEl.appendChild(h2);

    const list2 = document.createElement('div');
    list2.className = 'affinity-shared-list';
    for (const gem of affinity.friendGems.slice(0, 5)) {
      const row = document.createElement('div');
      row.className = 'affinity-row';
      const titleEl = document.createElement('span');
      titleEl.className = 'affinity-row-title';
      titleEl.textContent = gem.rating !== null
        ? `${gem.title} (★ ${formatRating(gem.rating)})`
        : gem.title;

      const btnAdd = document.createElement('button');
      btnAdd.type = 'button';
      btnAdd.className = 'btn-primary btn-small';
      btnAdd.textContent = `+ ${t('discoverPlanBtn')}`;
      btnAdd.addEventListener('click', async () => {
        btnAdd.disabled = true;
        try {
          const searchUrl = `https://anilist.co/search/${gem.type === 'anime' ? 'anime' : 'manga'}?search=${encodeURIComponent(gem.title)}`;
          const saved = await upsertBookmark({
            title: gem.title,
            chapter: 0,
            type: gem.type || 'other',
            status: 'planning',
            url: searchUrl,
          });
          notifyTrackerSync(saved, { allowAutoComplete: false });
          await loadBookmarks();
          btnAdd.textContent = `✓ ${t('discoverInLibrary')}`;
          btnAdd.className = 'btn-small';
          showStatus(t('discoverPlannedToast').replace('{title}', gem.title));
        } catch (err) {
          btnAdd.disabled = false;
          showStatus(err?.message || t('errSave'), true);
        }
      });

      row.append(titleEl, btnAdd);
      list2.appendChild(row);
    }
    affinityResultEl.appendChild(list2);
  }
}

function switchSocialTab(tab) {
  activeSocialTab = tab === 'affinity' ? 'affinity' : 'profile';
  const isProf = activeSocialTab === 'profile';
  btnSocialTabProfile?.classList.toggle('active', isProf);
  btnSocialTabAffinity?.classList.toggle('active', !isProf);
  socialPaneProfile?.classList.toggle('hidden', !isProf);
  socialPaneAffinity?.classList.toggle('hidden', isProf);
  if (isProf) renderSocialProfilePane();
}

btnOpenSocial?.addEventListener('click', () => {
  closeAllPanels();
  socialPanel?.classList.remove('hidden');
  switchSocialTab(activeSocialTab);
});

btnCloseSocial?.addEventListener('click', () => socialPanel?.classList.add('hidden'));
btnSocialTabProfile?.addEventListener('click', () => switchSocialTab('profile'));
btnSocialTabAffinity?.addEventListener('click', () => switchSocialTab('affinity'));

socialPseudoInput?.addEventListener('change', async () => {
  const val = socialPseudoInput.value.trim().slice(0, 28);
  appSettings = await saveSettings({ profileName: val });
});

btnCopyProfileCode?.addEventListener('click', async () => {
  try {
    const val = (socialPseudoInput?.value || '').trim().slice(0, 28);
    if (val !== (appSettings.profileName || '')) {
      appSettings = await saveSettings({ profileName: val });
    }
    const snap = await buildCurrentUserProfileSnapshot();
    const code = await encodeProfileCode(snap);
    await navigator.clipboard.writeText(code);
    showStatus(t('socialCodeCopied'));
  } catch {
    showStatus(t('statsCopyErr'), true);
  }
});

async function createCurrentProfileBlob() {
  const snap = await buildCurrentUserProfileSnapshot();
  return generateProfileCardBlob(snap, {
    labels: {
      passportKicker: t('socialPassportKicker'),
      works: t('statsWorks'),
      chapters: t('statsChapters'),
      episodes: t('statsEpisodes'),
      hours: t('socialHoursShort'),
      topFavorites: t('statsTopRated'),
    },
    formatRatingFn: formatRating,
    watermark: t('watermark'),
  });
}

btnProfilePng?.addEventListener('click', async () => {
  try {
    const blob = await createCurrentProfileBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profile-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus(t('statsDownloaded'));
  } catch {
    showStatus(t('statsGenerateErr'), true);
  }
});

btnProfileCopyImg?.addEventListener('click', async () => {
  try {
    const blob = await createCurrentProfileBlob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showStatus(t('statsCopied'));
  } catch {
    showStatus(t('statsCopyErr'), true);
  }
});

btnComputeAffinity?.addEventListener('click', async () => {
  const raw = (affinityCodeInput?.value || '').trim();
  if (!raw) {
    showStatus(t('affinityInvalidCode'), true);
    return;
  }
  try {
    const friendSnap = await decodeProfileCode(raw);
    const mySnap = await buildCurrentUserProfileSnapshot();
    const affinity = computeAffinity(mySnap, friendSnap);
    renderAffinityResults(mySnap, friendSnap, affinity);
  } catch {
    showStatus(t('affinityInvalidCode'), true);
  }
});

function guessManualPrefill(rawTitle = '', rawUrl = '') {
  const url = String(rawUrl || '');
  const lower = `${url} ${rawTitle}`.toLowerCase();

  let type = '';
  if (/youtube\.com|youtu\.be/.test(lower)) type = 'youtube';
  else if (/webtoon|manhwa|asura|reaper|flame/.test(lower)) type = 'manhwa';
  else if (/manhua/.test(lower)) type = 'manhua';
  else if (/novelfrance|royalroad|wuxiaworld|lightnovel|webnovel|novelbin|\/novel\//.test(lower)) type = 'ln';
  else if (/wattpad|openlibrary|readcomiconline|gutenberg|book/.test(lower)) type = 'book';
  else if (/\/movie\/|\/film\//.test(lower)) type = 'movie';
  else if (/crunchyroll|anime-sama|voiranime|hianime|aniwatch|miruro/.test(lower)) type = 'anime';
  else if (/netflix|disneyplus|primevideo|\/series?\/|\/tv\//.test(lower)) type = 'series';
  else if (/mangadex|comick|scan|manga/.test(lower)) type = 'manga';

  let chapter = '';
  const chMatch = `${rawTitle} ${url}`.match(
    /(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|chap\.?|ch\.?|épisode|episode|ep\.?)\s*[:#/_-]?\s*(\d+(?:[.,]\d{1,2})?)/i
  );
  if (chMatch?.[1]) {
    chapter = chMatch[1].replace(',', '.');
  }

  let title = String(rawTitle || '')
    .replace(/\s*[-|–—·•]\s*(crunchyroll|mangadex|comick|webtoons?|netflix|disney\+?|prime video|youtube|anime-sama|voiranime|hianime|movix|scan-manga|novelfrance|royal road|read online|watch online|vostfr|vf).*$/i, '')
    .replace(/\s*[-|–—·•:]?\s*(?:chapitre|chapter|cap[íi]tulo|kapitel|capitolo|chap\.?|ch\.?|épisode|episode|ep\.?)\s*[:#-]?\s*\d+(?:[.,]\d{1,2})?.*$/i, '')
    .trim()
    .slice(0, 120);

  return { title, chapter, type };
}

// --- Ajout manuel ---
btnToggleManual.addEventListener('click', async () => {
  const isOpening = manualPanel.classList.contains('hidden');
  closeAllPanels();
  if (!isOpening) return;
  manualPanel.classList.remove('hidden');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url && sanitizeUrl(tab.url)) {
      manualUrl.value = tab.url;
    }
    const guess = guessManualPrefill(tab?.title || '', tab?.url || '');
    if (guess.title && !manualTitle.value) {
      manualTitle.value = guess.title;
    } else if (tab?.title && !manualTitle.value) {
      manualTitle.value = tab.title.slice(0, 120);
    }
    if (guess.chapter && !manualChapter.value) {
      manualChapter.value = guess.chapter;
    }
    if (guess.type && manualType) {
      manualType.value = guess.type;
    }
  } catch {
    // Silencieux si aucun onglet web actif
  }
  manualTitle.focus();
});

btnCancelManual.addEventListener('click', () => {
  manualPanel.classList.add('hidden');
  manualForm.reset();
});

manualForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const saved = await upsertBookmark({
      title: manualTitle.value,
      chapter: manualChapter.value,
      type: manualType.value,
      url: manualUrl.value,
    });
    notifyTrackerSync(saved);
    manualForm.reset();
    manualPanel.classList.add('hidden');
    showStatus(t('msgBookmarkSaved'));
    await loadBookmarks();
  } catch (err) {
    showStatus(err.message || t('errSave'), true);
  }
});

// --- Fusion manuelle de bookmarks ---
function openMergePanel(sourceBookmark) {
  if (allBookmarks.length < 2) {
    showStatus(t('mergeNeedTwo'), true);
    return;
  }
  closeAllPanels();
  mergeSourceId = sourceBookmark.id;
  mergeInfo.textContent = t('mergeInfoText').replace('{title}', sourceBookmark.title);

  mergeTarget.replaceChildren();
  for (const bm of allBookmarks) {
    if (bm.id === sourceBookmark.id) continue;
    const opt = document.createElement('option');
    opt.value = bm.id;
    const unit = VIDEO_CATEGORIES.has(bm.type) ? t('unitEpShort') : t('unitChShort');
    const prog = getLanguage() === 'zh'
      ? `第${bm.chapter}${VIDEO_CATEGORIES.has(bm.type) ? '集' : '话'}`
      : `${unit} ${bm.chapter}`;
    opt.textContent = `${bm.title} (${prog})`;
    mergeTarget.appendChild(opt);
  }

  mergePanel.classList.remove('hidden');
}

btnCancelMerge.addEventListener('click', () => {
  mergeSourceId = null;
  mergePanel.classList.add('hidden');
});

btnConfirmMerge.addEventListener('click', async () => {
  const targetId = mergeTarget.value;
  if (!mergeSourceId || !targetId || mergeSourceId === targetId) return;

  const source = allBookmarks.find((b) => b.id === mergeSourceId);
  const target = allBookmarks.find((b) => b.id === targetId);
  if (!source || !target) return;

  const sourceSeason = Number(source.season) || 0;
  const targetSeason = Number(target.season) || 0;
  const keepSourceProgress =
    target.type === 'series' && sourceSeason !== targetSeason
      ? sourceSeason > targetSeason
      : (Number(source.chapter) || 0) > (Number(target.chapter) || 0);

  const progressHolder = keepSourceProgress ? source : target;
  await upsertBookmark({
    id: target.id,
    title: target.title,
    chapter: progressHolder.chapter,
    season: progressHolder.season ?? target.season ?? source.season ?? null,
    url: keepSourceProgress ? source.url : target.url,
    type: target.type,
    coverUrl: target.coverUrl || source.coverUrl || null,
    aliases: [...(target.aliases || []), source.title, ...(source.aliases || [])],
    rating: target.rating ?? source.rating ?? null,
    review: target.review || source.review || '',
    status: target.status ?? source.status ?? null,
    episodeDuration: target.episodeDuration || source.episodeDuration || null,
    timestamp: progressHolder.timestamp ?? 0,
    duration: progressHolder.duration ?? 0,
    episodeCompleted: Boolean(progressHolder.episodeCompleted),
    chapterProgress: progressHolder.chapterProgress ?? 0,
    ...(target.anilistId || source.anilistId ? { anilistId: target.anilistId || source.anilistId } : {}),
    ...(target.malId || source.malId ? { malId: target.malId || source.malId } : {}),
    ...(target.traktId || source.traktId ? { traktId: target.traktId || source.traktId } : {}),
  });

  await deleteBookmark(source.id);
  mergeSourceId = null;
  mergePanel.classList.add('hidden');
  showStatus(t('mergeSuccess').replace('{title}', target.title));
  await loadBookmarks();
});

// --- Notes et avis (sur 10 avec étoiles proportionnelles) ---
function formatRating(rating) {
  return COMMA_DECIMAL_LANGS.has(appSettings.language) ? String(rating).replace('.', ',') : String(rating);
}

function createStarIconSvg(filled = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'ui-icon ui-icon--sm');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', filled ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z');
  svg.appendChild(p);
  return svg;
}

function createStarsElement(rating) {
  const safeRating = Math.max(0, Math.min(10, Number(rating) || 0));
  const percent = safeRating * 10;

  const wrapper = document.createElement('span');
  wrapper.className = 'stars-display';
  wrapper.setAttribute('aria-label', `${formatRating(safeRating)} / 10`);

  const bg = document.createElement('span');
  bg.className = 'stars-bg';
  bg.textContent = '★★★★★';

  const fg = document.createElement('span');
  fg.className = 'stars-fg';
  fg.textContent = '★★★★★';
  fg.style.width = `${percent}%`;

  wrapper.append(bg, fg);
  return wrapper;
}

function updateLiveStars() {
  ratingLiveStars.replaceChildren();
  const raw = ratingInput.value.trim();
  if (raw === '') return;
  const val = Number(raw.replace(',', '.'));
  if (Number.isFinite(val) && val >= 0 && val <= 10) {
    ratingLiveStars.appendChild(createStarsElement(val));
  }
}

function updateReviewCounter() {
  reviewCount.textContent = `${reviewText.value.length} / 1000`;
}

function showReviewViewMode(bm) {
  reviewViewRating.replaceChildren();

  if (bm.rating !== null && bm.rating !== undefined) {
    reviewViewRating.appendChild(createStarsElement(bm.rating));
    const score = document.createElement('span');
    score.className = 'review-view-score';
    score.textContent = `${formatRating(bm.rating)} / 10`;
    reviewViewRating.appendChild(score);
  } else {
    const emptyRating = document.createElement('span');
    emptyRating.className = 'review-view-empty';
    emptyRating.textContent = t('reviewNoRating');
    reviewViewRating.appendChild(emptyRating);
  }

  if (bm.review) {
    reviewViewText.textContent = bm.review;
    reviewViewText.classList.remove('review-view-empty');
  } else {
    reviewViewText.textContent = t('reviewNoReview');
    reviewViewText.classList.add('review-view-empty');
  }

  reviewEditMode.classList.add('hidden');
  reviewViewMode.classList.remove('hidden');
}

function showReviewEditMode(bm) {
  ratingInput.value = bm.rating !== null && bm.rating !== undefined ? String(bm.rating) : '';
  reviewText.value = bm.review || '';
  updateLiveStars();
  updateReviewCounter();

  reviewViewMode.classList.add('hidden');
  reviewEditMode.classList.remove('hidden');
  ratingInput.focus();
}

function openReviewPanel(bm) {
  closeAllPanels();
  activeReviewBookmark = bm;
  reviewTargetTitle.textContent = `${bm.title}`;

  const hasData = (bm.rating !== null && bm.rating !== undefined) || Boolean(bm.review);
  if (hasData) {
    showReviewViewMode(bm);
  } else {
    showReviewEditMode(bm);
  }

  reviewPanel.classList.remove('hidden');
}

btnCloseReview.addEventListener('click', () => {
  activeReviewBookmark = null;
  reviewPanel.classList.add('hidden');
});

btnEditReview.addEventListener('click', () => {
  if (!activeReviewBookmark) return;
  showReviewEditMode(activeReviewBookmark);
});

ratingInput.addEventListener('input', updateLiveStars);

btnClearRating.addEventListener('click', () => {
  ratingInput.value = '';
  updateLiveStars();
});

reviewText.addEventListener('input', updateReviewCounter);

btnCancelReview.addEventListener('click', () => {
  if (!activeReviewBookmark) {
    reviewPanel.classList.add('hidden');
    return;
  }
  const hasData =
    (activeReviewBookmark.rating !== null && activeReviewBookmark.rating !== undefined) ||
    Boolean(activeReviewBookmark.review);
  if (hasData) {
    showReviewViewMode(activeReviewBookmark);
  } else {
    activeReviewBookmark = null;
    reviewPanel.classList.add('hidden');
  }
});

btnSaveReview.addEventListener('click', async () => {
  if (!activeReviewBookmark) return;
  try {
    const updated = await updateBookmarkReview(activeReviewBookmark.id, {
      rating: ratingInput.value,
      review: reviewText.value,
    });
    activeReviewBookmark = updated;
    notifyTrackerSync(updated);
    showStatus(t('reviewSaved'));
    await loadBookmarks();

    const hasData =
      (updated.rating !== null && updated.rating !== undefined) || Boolean(updated.review);
    if (hasData) {
      showReviewViewMode(updated);
    } else {
      activeReviewBookmark = null;
      reviewPanel.classList.add('hidden');
    }
  } catch (err) {
    showStatus(err.message || t('errSave'), true);
  }
});

// --- Statistiques (Lecture vs Vidéo + filtres + temps passé) ---
const STATS_READING_ORDER = ['manga', 'manhwa', 'manhua', 'ln', 'book', 'other'];
const STATS_VIDEO_ORDER = ['anime', 'series', 'movie', 'youtube'];
const STATS_CATEGORY_COLORS = {
  manga: '#60a5fa',
  manhwa: '#34d399',
  manhua: '#a78bfa',
  ln: '#f5b841',
  book: '#14b8a6',
  anime: '#f472b6',
  series: '#fb923c',
  movie: '#f43f5e',
  youtube: '#ef4444',
  other: '#8b93a7',
};

let statsMode = 'reading';
let statsSelectedCats = new Set();

function getAvailableStatsCategories(mode) {
  const enabled = appSettings.enabledCategories || CATEGORY_ORDER;
  const base = mode === 'video' ? STATS_VIDEO_ORDER : STATS_READING_ORDER;
  const hasOther = allBookmarks.some((bm) => bm.type === 'other');
  return base.filter((cat) => enabled.includes(cat) && (cat !== 'other' || hasOther));
}

function pickDefaultStatsMode() {
  const readingCats = getAvailableStatsCategories('reading');
  const videoCats = getAvailableStatsCategories('video');

  if (readingCats.length === 0 && videoCats.length > 0) return 'video';
  if (videoCats.length === 0) return 'reading';

  const readingCount = allBookmarks.filter((bm) => readingCats.includes(bm.type)).length;
  const videoCount = allBookmarks.filter((bm) => videoCats.includes(bm.type)).length;
  return videoCount > readingCount ? 'video' : 'reading';
}

function setStatsMode(mode, resetSelection = true) {
  const available = getAvailableStatsCategories(mode);
  if (available.length === 0) {
    const fallback = mode === 'video' ? 'reading' : 'video';
    statsMode = fallback;
    statsSelectedCats = new Set(getAvailableStatsCategories(fallback));
  } else {
    statsMode = mode;
    if (resetSelection) {
      statsSelectedCats = new Set(available);
    } else {
      const kept = available.filter((c) => statsSelectedCats.has(c));
      statsSelectedCats = new Set(kept.length > 0 ? kept : available);
    }
  }
  renderStatsControls();
  renderStats();
}

function renderStatsControls() {
  const readingCats = getAvailableStatsCategories('reading');
  const videoCats = getAvailableStatsCategories('video');

  if (btnStatsModeReading) {
    btnStatsModeReading.disabled = readingCats.length === 0;
    btnStatsModeReading.classList.toggle('active', statsMode === 'reading');
  }
  if (btnStatsModeVideo) {
    btnStatsModeVideo.disabled = videoCats.length === 0;
    btnStatsModeVideo.classList.toggle('active', statsMode === 'video');
  }

  if (!statsCatFilters) return;
  statsCatFilters.replaceChildren();

  const available = getAvailableStatsCategories(statsMode);
  for (const cat of available) {
    const label = document.createElement('label');
    label.className = 'tl-check';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = cat;
    cb.checked = statsSelectedCats.has(cat);
    cb.addEventListener('change', () => {
      if (!cb.checked && statsSelectedCats.size <= 1) {
        cb.checked = true;
        showStatus(t('keepOneCategory'), true);
        return;
      }
      if (cb.checked) statsSelectedCats.add(cat);
      else statsSelectedCats.delete(cat);
      renderStats();
    });

    const span = document.createElement('span');
    span.textContent = getCategoryLabel(cat);

    label.append(cb, span);
    statsCatFilters.appendChild(label);
  }
}

function computeVideoWatchTime(items) {
  let totalMinutes = 0;
  let isApprox = false;

  for (const bm of items) {
    if (bm.type === 'movie') {
      const durMin = Number(bm.duration) >= 120 ? Math.round(Number(bm.duration) / 60) : 0;
      const isDone = Boolean(bm.episodeCompleted) || bm.status === 'completed';
      if (isDone) {
        totalMinutes += durMin || 110;
        if (!durMin) isApprox = true;
      } else if (Number(bm.timestamp) >= 60) {
        totalMinutes += Math.round(Number(bm.timestamp) / 60);
      }
      continue;
    }

    if (bm.type === 'youtube') {
      const durMin = Number(bm.duration) >= 120 ? Math.round(Number(bm.duration) / 60) : 0;
      const idx = Math.max(0, Number(bm.chapter) || 0);
      const isPlaylist = String(bm.id || '').startsWith('yt_pl_') || idx > 1;
      if (isPlaylist && idx > 1) {
        totalMinutes += (idx - 1) * (durMin || 20) + Math.round((Number(bm.timestamp) || 0) / 60);
        if (!durMin) isApprox = true;
      } else if (Number(bm.timestamp) >= 60) {
        totalMinutes += Math.round(Number(bm.timestamp) / 60);
      } else if (bm.status === 'completed' && durMin > 0) {
        totalMinutes += durMin;
      }
      continue;
    }

    const episodes = Math.max(0, Number(bm.chapter) || 0);
    let minsPerEp = Number(bm.episodeDuration) || 0;

    if (minsPerEp <= 0 && Number(bm.duration) >= 120) {
      minsPerEp = Math.round(Number(bm.duration) / 60);
    }
    if (minsPerEp <= 0) {
      minsPerEp = bm.type === 'series' ? 45 : 24;
      if (episodes > 0) isApprox = true;
    }

    if (episodes > 0) {
      totalMinutes += episodes * minsPerEp;
    } else if (Number(bm.timestamp) >= 60) {
      totalMinutes += Math.round(Number(bm.timestamp) / 60);
    }
  }

  return { totalMinutes, isApprox };
}

function formatWatchTime(totalMinutes, isApprox) {
  const prefix = isApprox && totalMinutes > 0 ? '~' : '';
  const locale = appSettings.language || 'en';

  if (totalMinutes <= 0) return '0 h';
  if (totalMinutes < 60) return `${prefix}${Math.round(totalMinutes)} min`;

  const totalHours = Math.round(totalMinutes / 60);
  if (totalMinutes < 1440) {
    const h = Math.floor(totalMinutes / 60);
    const m = Math.round(totalMinutes % 60);
    return m > 0 ? `${prefix}${h} h ${m} min` : `${prefix}${h} h`;
  }

  const days = (totalMinutes / 1440).toFixed(1);
  const formattedDays = COMMA_DECIMAL_LANGS.has(locale) ? days.replace('.', ',') : days;
  return `${prefix}${totalHours.toLocaleString(locale)} h (${formattedDays} ${t('statsDaysShort')})`;
}

function getStatsScopeData() {
  const available = getAvailableStatsCategories(statsMode);
  const selectedCats = available.filter((cat) => statsSelectedCats.has(cat));
  const activeCats = selectedCats.length > 0 ? selectedCats : available;
  const items = allBookmarks.filter((bm) => activeCats.includes(bm.type));
  return { activeCats, items };
}

function createKpiCard(valueText, labelText, extraEl = null) {
  const card = document.createElement('div');
  card.className = 'kpi-card';

  const val = document.createElement('div');
  val.className = 'kpi-value';
  val.textContent = valueText;

  const lbl = document.createElement('div');
  lbl.className = 'kpi-label';
  lbl.textContent = labelText;

  card.append(val, lbl);
  if (extraEl) card.appendChild(extraEl);
  return card;
}

function formatActivityDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec < 60) return '0 min';
  const totalMin = Math.round(sec / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

function formatActivityMetric(value, isVideoMode, isAverage = false) {
  const num = Number(value) || 0;
  if (isVideoMode) {
    return formatActivityDuration(num);
  }
  const locale = appSettings.language || 'en';
  const unit = t('statsActivityChUnit');
  if (isAverage) {
    const rounded = Math.round(num * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : formatRating(rounded.toFixed(1));
    return `${text} ${unit}`;
  }
  return `${Math.round(num).toLocaleString(locale)} ${unit}`;
}

function formatActivityShortDate(dateKey, locale) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  try {
    return new Intl.DateTimeFormat(locale || 'en', { day: 'numeric', month: 'short' }).format(
      new Date(y, (m || 1) - 1, d || 1)
    );
  } catch {
    return dateKey;
  }
}

function createActivitySvgIcon(kind) {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('class', kind === 'flame' ? 'streak-icon' : 'record-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  if (kind === 'flame') {
    const p = document.createElementNS(svgNs, 'path');
    p.setAttribute(
      'd',
      'M12 2c.5 3.2 3.2 4.6 4.8 7.2 1.2 2 1.4 4.8 0 7.2A6.5 6.5 0 0 1 6.5 18a6.2 6.2 0 0 1-.4-6.4c.8-1.6 2-2.6 2.9-3.9 0 1.4.7 2.2 1.5 2.5C10.5 7.4 10.9 4.5 12 2Z'
    );
    svg.appendChild(p);
  } else {
    const p1 = document.createElementNS(svgNs, 'path');
    p1.setAttribute('d', 'M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4');
    const p2 = document.createElementNS(svgNs, 'path');
    p2.setAttribute('d', 'M6 4h12v6a6 6 0 0 1-12 0V4Z');
    const p3 = document.createElementNS(svgNs, 'path');
    p3.setAttribute('d', 'M12 16v4M8 20h8');
    svg.append(p1, p2, p3);
  }
  return svg;
}

function renderActivityStats(isVideoMode, activeCats) {
  if (!statsActivityGrid || !statsActivityChart || !statsStreakPill) return;
  const locale = appSettings.language || 'en';
  const act = computeActivityStats(activityLogCache, isVideoMode ? 'video' : 'reading', activeCats);

  // Pastille Streak
  statsStreakPill.replaceChildren();
  statsStreakPill.classList.toggle('is-hot', act.currentStreak > 0);
  statsStreakPill.appendChild(createActivitySvgIcon('flame'));
  const streakTxt = document.createElement('span');
  streakTxt.textContent = t('statsStreakDays').replace('{n}', String(act.currentStreak));
  statsStreakPill.appendChild(streakTxt);
  statsStreakPill.title = t('statsBestStreakTooltip').replace('{n}', String(act.bestStreak));

  // Grille 2×2 : Aujourd'hui, Moy. / jour, 30 derniers jours, Journée record
  statsActivityGrid.replaceChildren();
  const makeCard = ({ label, value, sub = '', isRecord = false }) => {
    const card = document.createElement('div');
    card.className = `activity-metric-card${isRecord ? ' is-record' : ''}`;

    const lbl = document.createElement('span');
    lbl.className = 'activity-metric-label';
    if (isRecord) lbl.appendChild(createActivitySvgIcon('trophy'));
    lbl.appendChild(document.createTextNode(label));

    const val = document.createElement('span');
    val.className = 'activity-metric-value';
    val.textContent = value;

    card.append(lbl, val);
    if (sub) {
      const subEl = document.createElement('span');
      subEl.className = 'activity-metric-sub';
      subEl.textContent = sub;
      card.appendChild(subEl);
    }
    return card;
  };

  statsActivityGrid.append(
    makeCard({
      label: t('statsToday'),
      value: formatActivityMetric(act.todayValue, isVideoMode, false),
    }),
    makeCard({
      label: t('statsDailyAvg'),
      value: formatActivityMetric(act.dailyAvg, isVideoMode, true),
    }),
    makeCard({
      label: t('statsLast30Days'),
      value: formatActivityMetric(act.last30Total, isVideoMode, false),
    }),
    makeCard({
      label: t('statsRecordDay'),
      value: act.bestDay ? formatActivityMetric(act.bestDay.value, isVideoMode, false) : '-',
      sub: act.bestDay ? formatActivityShortDate(act.bestDay.date, locale) : '',
      isRecord: true,
    })
  );

  // Graphique 14 derniers jours
  statsActivityChart.replaceChildren();
  if (!act.hasActivity) {
    const hint = document.createElement('p');
    hint.className = 'activity-empty-hint';
    hint.textContent = t('statsActivityEmpty');
    statsActivityChart.appendChild(hint);
    return;
  }

  const head = document.createElement('div');
  head.className = 'activity-chart-head';
  const headLeft = document.createElement('span');
  headLeft.textContent = t('statsLast14Days');
  const headRight = document.createElement('span');
  headRight.textContent = act.max14 > 0 ? formatActivityMetric(act.max14, isVideoMode, false) : '';
  head.append(headLeft, headRight);

  const bars = document.createElement('div');
  bars.className = 'activity-bars';
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });

  for (const day of act.last14Days) {
    const col = document.createElement('div');
    col.className = `activity-bar-col${day.isToday ? ' is-today' : ''}`;
    const prettyDate = formatActivityShortDate(day.date, locale);
    const prettyVal = formatActivityMetric(day.value, isVideoMode, false);
    col.title = `${prettyDate} · ${prettyVal}`;

    const fill = document.createElement('div');
    const ratio = act.max14 > 0 && day.value > 0 ? Math.max(0.14, day.value / act.max14) : 0;
    fill.className = [
      'activity-bar-fill',
      day.value > 0 ? 'has-value' : '',
      day.isToday && day.value > 0 ? 'is-today' : '',
      day.isRecord ? 'is-record' : '',
    ]
      .filter(Boolean)
      .join(' ');
    fill.style.height = day.value > 0 ? `${Math.round(ratio * 34)}px` : '3px';

    const lbl = document.createElement('span');
    lbl.className = 'activity-bar-day';
    lbl.textContent = weekdayFmt.format(day.dateObj);

    col.append(fill, lbl);
    bars.appendChild(col);
  }

  statsActivityChart.append(head, bars);
}

function renderStats() {
  statsKpis.replaceChildren();
  statsBreakdown.replaceChildren();
  statsTopList.replaceChildren();

  const isVideoMode = statsMode === 'video';
  if (statsPanelTitle) {
    statsPanelTitle.textContent = isVideoMode ? t('statsVideoTitle') : t('statsReadingTitle');
  }

  const { activeCats, items } = getStatsScopeData();
  const locale = appSettings.language || 'en';

  const totalWorks = items.length;
  const totalUnits = items.reduce((sum, bm) => sum + (Number(bm.chapter) || 0), 0);
  const ratedWorks = items.filter(
    (bm) => bm.rating !== null && bm.rating !== undefined && Number.isFinite(Number(bm.rating))
  );

  const avgRating =
    ratedWorks.length > 0
      ? Math.round(
          (ratedWorks.reduce((sum, bm) => sum + Number(bm.rating), 0) / ratedWorks.length) * 10
        ) / 10
      : null;

  statsKpis.appendChild(createKpiCard(String(totalWorks), t('statsWorks')));
  statsKpis.appendChild(
    createKpiCard(
      totalUnits.toLocaleString(locale),
      isVideoMode ? t('statsEpisodes') : t('statsChapters')
    )
  );

  if (avgRating !== null) {
    statsKpis.appendChild(
      createKpiCard(`${formatRating(avgRating)}/10`, t('statsAverage'), createStarsElement(avgRating))
    );
  } else {
    statsKpis.appendChild(createKpiCard('-', t('statsAverage')));
  }

  // Temps total de visionnage (mode Vidéo uniquement)
  if (statsWatchTimeEl) {
    if (isVideoMode) {
      const { totalMinutes, isApprox } = computeVideoWatchTime(items);
      statsWatchTimeEl.replaceChildren();

      const lbl = document.createElement('span');
      lbl.className = 'stats-watchtime-label';

      const svgNs = 'http://www.w3.org/2000/svg';
      const clockSvg = document.createElementNS(svgNs, 'svg');
      clockSvg.setAttribute('class', 'watchtime-icon');
      clockSvg.setAttribute('viewBox', '0 0 24 24');
      clockSvg.setAttribute('fill', 'none');
      clockSvg.setAttribute('stroke', 'currentColor');
      clockSvg.setAttribute('stroke-width', '2');
      clockSvg.setAttribute('stroke-linecap', 'round');
      clockSvg.setAttribute('stroke-linejoin', 'round');
      const circle = document.createElementNS(svgNs, 'circle');
      circle.setAttribute('cx', '12');
      circle.setAttribute('cy', '12');
      circle.setAttribute('r', '9');
      const hands = document.createElementNS(svgNs, 'path');
      hands.setAttribute('d', 'M12 7v5l3 2');
      clockSvg.append(circle, hands);

      const lblText = document.createElement('span');
      lblText.textContent = t('statsWatchTime');
      lbl.append(clockSvg, lblText);

      const val = document.createElement('span');
      val.className = 'stats-watchtime-value';
      val.textContent = formatWatchTime(totalMinutes, isApprox);

      statsWatchTimeEl.append(lbl, val);
      statsWatchTimeEl.classList.remove('hidden');
    } else {
      statsWatchTimeEl.classList.add('hidden');
    }
  }

  renderActivityStats(isVideoMode, activeCats);

  for (const key of activeCats) {
    const count = items.filter((bm) => bm.type === key).length;
    if (key === 'other' && count === 0 && activeCats.length > 1) continue;

    const percent = totalWorks > 0 ? Math.round((count / totalWorks) * 100) : 0;

    const row = document.createElement('div');
    row.className = 'breakdown-row';

    const labelRow = document.createElement('div');
    labelRow.className = 'breakdown-label-row';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = getCategoryLabel(key);

    const countSpan = document.createElement('span');
    countSpan.className = 'breakdown-count';
    countSpan.textContent = `${count} (${percent}%)`;

    labelRow.append(nameSpan, countSpan);

    const track = document.createElement('div');
    track.className = 'breakdown-track';

    const fill = document.createElement('div');
    fill.className = `breakdown-fill type-${key}`;
    fill.style.width = `${percent}%`;

    track.appendChild(fill);
    row.append(labelRow, track);
    statsBreakdown.appendChild(row);
  }

  if (ratedWorks.length > 0) {
    const top3 = [...ratedWorks]
      .sort((a, b) => Number(b.rating) - Number(a.rating) || (b.chapter || 0) - (a.chapter || 0))
      .slice(0, 3);

    top3.forEach((bm, index) => {
      const item = document.createElement('div');
      item.className = 'top-item';

      const title = document.createElement('span');
      title.className = 'top-item-title';
      title.textContent = `${index + 1}. ${bm.title}`;

      const score = document.createElement('span');
      score.className = 'top-item-score';
      score.textContent = `★ ${formatRating(bm.rating)} / 10`;

      item.append(title, score);
      statsTopList.appendChild(item);
    });

    statsTopSection.classList.remove('hidden');
  } else {
    statsTopSection.classList.add('hidden');
  }
}

btnStatsModeReading?.addEventListener('click', () => setStatsMode('reading', true));
btnStatsModeVideo?.addEventListener('click', () => setStatsMode('video', true));

btnToggleStats.addEventListener('click', async () => {
  const isOpening = statsPanel.classList.contains('hidden');
  closeAllPanels();
  if (isOpening) {
    activityLogCache = await getActivityLog();
    setStatsMode(pickDefaultStatsMode(), true);
    statsPanel.classList.remove('hidden');
  }
});

btnCloseStats.addEventListener('click', () => {
  statsPanel.classList.add('hidden');
});
// --- Configuration Tier List ---
const DEFAULT_TIERS = [
  { name: 'S+', min: 10, color: '#ff4d4d' },
  { name: 'S', min: 9, color: '#ff7f50' },
  { name: 'A', min: 8, color: '#ffb347' },
  { name: 'B', min: 7, color: '#ffd700' },
  { name: 'C', min: 6, color: '#9acd32' },
  { name: 'D', min: 4, color: '#4db8ff' },
  { name: 'E', min: 2, color: '#a78bfa' },
  { name: 'F', min: 0, color: '#6b7280' },
];

let customTiers = DEFAULT_TIERS.map((tier) => ({ ...tier }));

function renderTierEditor() {
  tlTiersList.replaceChildren();

  customTiers.forEach((tier, index) => {
    const row = document.createElement('div');
    row.className = 'tl-tier-row';

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'tl-tier-color';
    colorInput.value = tier.color;
    colorInput.addEventListener('input', (e) => {
      customTiers[index].color = e.target.value;
    });

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'tl-tier-name';
    nameInput.maxLength = 20;
    nameInput.value = tier.name;
    nameInput.placeholder = t('tierNamePlaceholder');
    nameInput.addEventListener('input', (e) => {
      customTiers[index].name = e.target.value;
    });

    const prefix = document.createElement('span');
    prefix.className = 'tl-tier-prefix';
    prefix.textContent = '≥';

    const minInput = document.createElement('input');
    minInput.type = 'number';
    minInput.className = 'tl-tier-min';
    minInput.min = '0';
    minInput.max = '10';
    minInput.step = '0.1';
    minInput.value = String(tier.min);
    minInput.addEventListener('input', (e) => {
      const val = Number(String(e.target.value).replace(',', '.'));
      if (Number.isFinite(val) && val >= 0 && val <= 10) {
        customTiers[index].min = Math.round(val * 10) / 10;
      }
    });

    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'btn-small btn-danger';
    btnRemove.textContent = '✕';
    btnRemove.addEventListener('click', () => {
      if (customTiers.length <= 1) return;
      customTiers.splice(index, 1);
      renderTierEditor();
    });

    row.append(colorInput, nameInput, prefix, minInput, btnRemove);
    tlTiersList.appendChild(row);
  });
}

btnToggleTierlist.addEventListener('click', () => {
  const isOpening = tierlistPanel.classList.contains('hidden');
  closeAllPanels();
  if (isOpening) {
    renderTierEditor();
    tierlistPanel.classList.remove('hidden');
  }
});

btnCloseTierlist.addEventListener('click', () => {
  tierlistPanel.classList.add('hidden');
});

btnTlAdvanced.addEventListener('click', () => {
  const isOpening = tlAdvancedBox.classList.contains('hidden');
  tlAdvancedBox.classList.toggle('hidden');
  btnTlReset.classList.toggle('hidden', !isOpening);
});

btnTlReset.addEventListener('click', () => {
  customTiers = DEFAULT_TIERS.map((tier) => ({ ...tier }));
  renderTierEditor();
});

btnTlAddTier.addEventListener('click', () => {
  customTiers.push({ name: t('tierNewName'), min: 0, color: '#64748b' });
  renderTierEditor();
});

btnGenerateTierlist.addEventListener('click', async () => {
  const selectedCategories = Array.from(
    tlCategories.querySelectorAll('input[type="checkbox"]:checked')
  ).map((cb) => cb.value);

  if (selectedCategories.length === 0) {
    showStatus(t('keepOneCategory'), true);
    return;
  }

  const validTiers = customTiers
    .map((tier) => ({
      name: (tier.name || '').trim() || 'Tier',
      min: Math.max(0, Math.min(10, Number(tier.min) || 0)),
      color: tier.color || '#64748b',
    }))
    .sort((a, b) => b.min - a.min);

  await chrome.storage.local.set({
    tierlist_config_v1: {
      categories: selectedCategories,
      tiers: validTiers,
      createdAt: Date.now(),
    },
  });

  chrome.tabs.create({ url: chrome.runtime.getURL('tierlist/tierlist.html') });
});

// --- Recherche et filtres ---
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderList();
});

sortSelect.addEventListener('change', (e) => {
  activeSort = e.target.value || 'recent';
  localStorage.setItem('mt_active_sort', activeSort);
  renderList();
});

statusFilterSelect?.addEventListener('change', (e) => {
  activeStatusFilter = e.target.value || 'all';
  renderList();
});

filterBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  activeFilter = btn.dataset.type || 'all';
  saveSessionFilter(activeFilter);
  filterBar.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  btn.classList.add('active');
  updateSortOptions();
  renderList();
});

// --- Export / Import JSON ---
btnExport.addEventListener('click', async () => {
  const [dict, activityLog] = await Promise.all([getAllBookmarks(), getActivityLog()]);
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    folders: getFoldersList(),
    activityLog,
    bookmarks: Object.values(dict),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `manga-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(blobUrl);
  showStatus(t('msgBackupDownloaded'));
});

btnImport.addEventListener('click', () => fileImport.click());

fileImport.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    if (file.size > 15 * 1024 * 1024) {
      showStatus(t('errInvalidJson'), true);
      return;
    }
    const text = await file.text();
    const data = JSON.parse(text);
    const items = Array.isArray(data?.bookmarks) ? data.bookmarks.slice(0, 5000) : [];
    const existingMap = await getAllBookmarks();
    const nextMap = { ...existingMap };
    const touchedIds = [];
    let importedCount = 0;

    for (const item of items) {
      try {
        const rawId = typeof item?.id === 'string' ? item.id : '';
        const isSafeId =
          rawId &&
          !['__proto__', 'constructor', 'prototype'].includes(rawId) &&
          Object.prototype.hasOwnProperty.call(nextMap, rawId);
        const existing = isSafeId ? nextMap[rawId] : null;
        const prepared = prepareBookmark(item, existing);
        nextMap[prepared.id] = prepared;
        touchedIds.push(prepared.id);
        importedCount++;
      } catch {
        // Ignore silencieusement les entrées invalides ou corrompues
      }
    }

    if (touchedIds.length > 0) {
      await saveBookmarksMap(nextMap, touchedIds);
    }

    if (Array.isArray(data?.folders) && data.folders.length > 0) {
      const mergedFolders = sanitizeFolders([...getFoldersList(), ...data.folders]);
      appSettings = await saveSettings({ folders: mergedFolders });
    }

    if (data?.activityLog && typeof data.activityLog === 'object') {
      await mergeImportedActivityLog(data.activityLog);
      activityLogCache = await getActivityLog();
    }

    showStatus(t('msgJsonImported').replace('{count}', String(importedCount)));
    await loadBookmarks();
  } catch {
    showStatus(t('errInvalidJson'), true);
  } finally {
    fileImport.value = '';
  }
});

const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: light)');

function resolveEffectiveTheme(theme) {
  if (theme === 'light') return 'light';
  if (theme === 'auto' || theme === 'system') {
    return colorSchemeMedia.matches ? 'light' : 'dark';
  }
  return 'dark';
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = resolveEffectiveTheme(theme);
}

colorSchemeMedia.addEventListener('change', () => {
  if (appSettings.theme === 'auto' || appSettings.theme === 'system') {
    applyTheme(appSettings.theme);
  }
});


// --- Paramètres ---
function applySettingsToUI() {

  if (settingSidePanelRow && settingSidePanel) {
    settingSidePanelRow.classList.toggle('hidden', !SUPPORTS_SIDE_PANEL);
    settingSidePanel.checked = Boolean(appSettings.openInSidePanel);
  }

  const enabled = appSettings.enabledCategories;

  renderFilterBar();
  renderFolderBar();
  renderCategoryMergeSettings();

  settingsCategories.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.checked = enabled.includes(cb.value);
  });
  syncProfileCardsHighlight();
  settingResumeScroll.checked = appSettings.resumeScrollEnabled;
  settingAutoScroll.checked = appSettings.autoScrollEnabled;
  if (settingBingeFlow) settingBingeFlow.checked = appSettings.bingeFlowEnabled !== false;
  if (settingSpoilerShield) settingSpoilerShield.checked = Boolean(appSettings.spoilerShieldEnabled);
  syncSpoilerExcludedUI();
  if (settingCinemaMode) settingCinemaMode.checked = appSettings.cinemaModeEnabled !== false;
  if (settingYtLongVideos) settingYtLongVideos.checked = Boolean(appSettings.youtubeLongVideosEnabled);
  if (settingMisclickGuard) settingMisclickGuard.checked = appSettings.misclickGuardEnabled !== false;
  if (settingVideoSpeed) settingVideoSpeed.checked = appSettings.videoSpeedEnabled !== false;
  if (settingSkipIntro) settingSkipIntro.checked = appSettings.skipIntroEnabled !== false;
  if (settingSkipIntroSec) {
    settingSkipIntroSec.value = String(appSettings.skipIntroSeconds || 85);
    syncSkipIntroState(appSettings.skipIntroEnabled !== false);
  }
  renderIgnoredDomainsUI();
  settingLanguage.value = appSettings.language || 'en';
  if (settingTheme) {
    settingTheme.value =
      appSettings.theme === 'system' || appSettings.theme === 'auto'
        ? 'auto'
        : appSettings.theme === 'light'
          ? 'light'
          : 'dark';
  }
  applyTheme(appSettings.theme);

  tlCategories.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    const isEnabled = enabled.includes(cb.value);
    cb.closest('.tl-check')?.classList.toggle('hidden', !isEnabled);
    cb.checked = isEnabled && cb.value !== 'other';
  });

  const visibleCount = allBookmarks.filter((bm) => enabled.includes(bm.type)).length;
  countBadge.textContent = String(visibleCount);
}

async function refreshStorageMeterUI() {
  if (!storageMeterValueEl || !storageMeterFillEl) return;
  try {
    let bytes = 0;
    if (typeof chrome.storage.local.getBytesInUse === 'function') {
      bytes = await chrome.storage.local.getBytesInUse(null);
    } else {
      const all = await chrome.storage.local.get(null);
      bytes = new Blob([JSON.stringify(all)]).size;
    }
    const maxBytes = 10 * 1024 * 1024;
    const mb = bytes / (1024 * 1024);
    const pct = Math.max(1, Math.min(100, (bytes / maxBytes) * 100));
    storageMeterValueEl.textContent = `${mb.toFixed(mb < 1 ? 2 : 1)} MB / 10 MB`;
    storageMeterFillEl.style.width = `${pct.toFixed(1)}%`;
  } catch {
    storageMeterValueEl.textContent = '— / 10 MB';
  }
}

function renderIgnoredDomainsUI() {
  const list = Array.isArray(appSettings.ignoredDomains) ? appSettings.ignoredDomains : [];
  if (settingIgnoreSiteRow && settingIgnoreCurrentSite && settingIgnoreSiteHost) {
    if (activeTabHostForRules) {
      settingIgnoreSiteRow.classList.remove('hidden');
      settingIgnoreSiteHost.textContent = activeTabHostForRules;
      settingIgnoreCurrentSite.checked = list.includes(activeTabHostForRules);
    } else {
      settingIgnoreSiteRow.classList.add('hidden');
    }
  }
  if (ignoredDomainsListEl && ignoredDomainsEmptyEl) {
    ignoredDomainsListEl.replaceChildren();
    if (list.length === 0) {
      ignoredDomainsListEl.classList.add('hidden');
      ignoredDomainsEmptyEl.classList.remove('hidden');
    } else {
      ignoredDomainsListEl.classList.remove('hidden');
      ignoredDomainsEmptyEl.classList.add('hidden');
      for (const domain of list) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ignored-domain-chip';
        chip.textContent = `${domain} ×`;
        chip.title = domain;
        chip.addEventListener('click', async () => {
          const next = (appSettings.ignoredDomains || []).filter((d) => d !== domain);
          appSettings = await saveSettings({ ignoredDomains: next });
          renderIgnoredDomainsUI();
          showStatus(t('settingsSaved'));
        });
        ignoredDomainsListEl.appendChild(chip);
      }
    }
  }
  if (btnReportSite) {
    const issueTitle = activeTabHostForRules
      ? `[Site] ${activeTabHostForRules}`
      : '[Site] Unsupported website';
    const issueBody =
      `Site: ${activeTabHostForRules || '...'}\n` +
      `URL: ${activeTabPathForRules || '...'}\n` +
      `Category (Manga / Webtoon / LN / Anime / Series / Movie): \n` +
      `What happened: `;
    const params = new URLSearchParams({ title: issueTitle, body: issueBody });
    btnReportSite.href = `https://github.com/Yanimakai/kuvio/issues/new?${params.toString()}`;
  }
}

async function refreshActiveTabHostForRules() {
  activeTabHostForRules = '';
  activeTabPathForRules = '';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url && /^https?:\/\//i.test(tab.url)) {
      const u = new URL(tab.url);
      const host = u.hostname.toLowerCase().replace(/^www\./, '');
      if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) {
        activeTabHostForRules = host;
        activeTabPathForRules = `${u.origin}${u.pathname}`.slice(0, 180);
      }
    }
  } catch {
    activeTabHostForRules = '';
    activeTabPathForRules = '';
  }
}

btnToggleSettings.addEventListener('click', async () => {
  const isOpening = settingsPanel.classList.contains('hidden');
  closeAllPanels();
  if (isOpening) {
    appSettings = await getSettings();
    await refreshActiveTabHostForRules();
    applySettingsToUI();
    refreshStorageMeterUI();
    if (chrome.sidePanel?.getPanelBehavior && settingSidePanel) {
      const behavior = await chrome.sidePanel.getPanelBehavior().catch(() => null);
      if (behavior && typeof behavior.openPanelOnActionClick === 'boolean') {
        settingSidePanel.checked = behavior.openPanelOnActionClick;
      }
    }
    settingsPanel.classList.remove('hidden');
  }
});

const settingsTabsEl = document.getElementById('settings-tabs');
if (settingsTabsEl) {
  settingsTabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-settings-tab]');
    if (!btn) return;
    const target = btn.dataset.settingsTab;
    settingsTabsEl.querySelectorAll('.settings-tab').forEach((tab) => {
      tab.classList.toggle('active', tab === btn);
    });
    settingsPanel.querySelectorAll('[data-settings-pane]').forEach((pane) => {
      pane.classList.toggle('hidden', pane.dataset.settingsPane !== target);
    });
  });
}

btnCloseSettings.addEventListener('click', () => {
  settingsPanel.classList.add('hidden');
});

settingsCategories.addEventListener('change', async () => {
  const checked = Array.from(
    settingsCategories.querySelectorAll('input[type="checkbox"]:checked')
  ).map((cb) => cb.value);

  if (checked.length === 0) {
    showStatus(t('keepOneCategory'), true);
    applySettingsToUI();
    return;
  }

  const nextMerged = pruneMergedCategories(checked, appSettings.mergedCategories);
  appSettings = await saveSettings({
    enabledCategories: checked,
    mergedCategories: nextMerged,
    userProfile: detectMatchingProfileId(checked),
    onboardingDone: true,
  });
  applySettingsToUI();
  renderList();
  showStatus(t('settingsSaved'));
});

// --- Profils rapides & Onboarding Studio (Ouverture Grand Public) ---
const welcomeProfilesGrid = document.getElementById('welcome-profiles-grid');
const btnWelcomeCustom = document.getElementById('btn-welcome-custom');

document.getElementById('manual-type')?.addEventListener('change', (e) => {
  const chInput = document.getElementById('manual-chapter');
  if (chInput && e.target.value === 'movie' && !chInput.value) {
    chInput.value = '1';
  }
});

function detectMatchingProfileId(enabledCats) {
  const set = new Set(enabledCats || []);
  for (const prof of USER_PROFILES) {
    if (prof.categories.length === set.size && prof.categories.every((c) => set.has(c))) {
      return prof.id;
    }
  }
  return '';
}

function syncProfileCardsHighlight() {
  const matchedId = detectMatchingProfileId(appSettings.enabledCategories);
  document.querySelectorAll('.profile-card[data-profile-id]').forEach((card) => {
    card.classList.toggle('is-active', card.dataset.profileId === matchedId);
  });
}

async function applyQuickProfile(profileId, { closeWelcome = false } = {}) {
  const prof = USER_PROFILES.find((p) => p.id === profileId);
  if (!prof) return;
  const nextCategories = [...prof.categories];
  const nextMerged = pruneMergedCategories(nextCategories, appSettings.mergedCategories);
  appSettings = await saveSettings({
    enabledCategories: nextCategories,
    mergedCategories: nextMerged,
    userProfile: prof.id,
    onboardingDone: true,
  });
  if (closeWelcome) welcomePanel?.classList.add('hidden');
  applySettingsToUI();
  renderList();
  const label = t(PROFILE_NAME_KEY[prof.id] || 'profileOtaku');
  showStatus(t('profileAppliedToast').replace('{name}', label));
}

function bindProfilesGrid(gridEl, closeWelcome = false) {
  gridEl?.addEventListener('click', (e) => {
    const card = e.target.closest('.profile-card[data-profile-id]');
    if (!card) return;
    applyQuickProfile(card.dataset.profileId, { closeWelcome });
  });
}

bindProfilesGrid(welcomeProfilesGrid, true);

btnWelcomeCustom?.addEventListener('click', async () => {
  welcomePanel?.classList.add('hidden');
  appSettings = await saveSettings({ onboardingDone: true });
  closeAllPanels();
  applySettingsToUI();
  settingsPanel.classList.remove('hidden');
  // Ouvre directement l'onglet Bibliothèque pour cocher ses catégories
  settingsTabsEl?.querySelectorAll('.settings-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.settingsTab === 'library');
  });
  settingsPanel?.querySelectorAll('[data-settings-pane]').forEach((pane) => {
    pane.classList.toggle('hidden', pane.dataset.settingsPane !== 'library');
  });
});

function maybeShowFirstTimeWelcome() {
  if (!welcomePanel) return;
  // Zéro gêne pour les utilisateurs existants qui ont déjà des œuvres
  if (allBookmarks.length > 0 || appSettings.onboardingDone) {
    welcomePanel.classList.add('hidden');
    return;
  }
  syncProfileCardsHighlight();
  welcomePanel.classList.remove('hidden');
}

mergeCatA?.addEventListener('change', syncMergeSelectB);

btnAddCatMerge?.addEventListener('click', async () => {
  const keyA = mergeCatA.value;
  const keyB = mergeCatB.value;
  if (!keyA || !keyB || keyA === keyB) {
    showStatus(t('settingsMergeSameError'), true);
    return;
  }

  const catsA = keyA.split(',').filter(Boolean);
  const catsB = keyB.split(',').filter(Boolean);
  const enabled = appSettings.enabledCategories || [];

  // Sécurité : vérifie que toutes les catégories sélectionnées sont bien cochées
  if (![...catsA, ...catsB].every((c) => enabled.includes(c))) {
    showStatus(t('settingsMergeNeedTwo'), true);
    return;
  }

  const combinedSet = new Set([...catsA, ...catsB]);
  const combinedGroup = CATEGORY_ORDER.filter((c) => combinedSet.has(c));

  const untouched = (appSettings.mergedCategories || []).filter(
    (group) => !group.some((c) => combinedSet.has(c))
  );
  const nextMerged = pruneMergedCategories(enabled, [...untouched, combinedGroup]);

  appSettings = await saveSettings({ mergedCategories: nextMerged });
  applySettingsToUI();
  renderList();
  showStatus(t('settingsSaved'));
});

settingResumeScroll.addEventListener('change', async () => {
  appSettings = await saveSettings({ resumeScrollEnabled: settingResumeScroll.checked });
  showStatus(t('settingsSaved'));
});

function syncSpoilerExcludedUI() {
  if (!spoilerExcludedRow || !spoilerExcludedCount) return;
  const count = Array.isArray(appSettings.spoilerExcludedIds) ? appSettings.spoilerExcludedIds.length : 0;
  spoilerExcludedRow.classList.toggle('hidden', count === 0);
  if (count > 0) {
    spoilerExcludedCount.textContent = t('settingsSpoilerExcludedCount').replace('{n}', String(count));
  }
}

settingAutoScroll.addEventListener('change', async () => {
  appSettings = await saveSettings({ autoScrollEnabled: settingAutoScroll.checked });
  showStatus(t('settingsSaved'));
});

settingBingeFlow?.addEventListener('change', async () => {
  appSettings = await saveSettings({ bingeFlowEnabled: settingBingeFlow.checked });
  showStatus(t('settingsSaved'));
});

settingSpoilerShield?.addEventListener('change', async () => {
  const on = settingSpoilerShield.checked;
  appSettings = await saveSettings({ spoilerShieldEnabled: on });
  if (on) {
    chrome.runtime.sendMessage({ type: 'SPOILER_INDEX_REFRESH', force: true }, () => void chrome.runtime.lastError);
  }
  showStatus(t('settingsSaved'));
});

btnSpoilerResetExclusions?.addEventListener('click', async () => {
  appSettings = await saveSettings({ spoilerExcludedIds: [] });
  syncSpoilerExcludedUI();
  if (appSettings.spoilerShieldEnabled) {
    chrome.runtime.sendMessage({ type: 'SPOILER_INDEX_REFRESH', force: true }, () => void chrome.runtime.lastError);
  }
  showStatus(t('settingsSaved'));
});

settingCinemaMode?.addEventListener('change', async () => {
  appSettings = await saveSettings({ cinemaModeEnabled: settingCinemaMode.checked });
  showStatus(t('settingsSaved'));
});

settingYtLongVideos?.addEventListener('change', async () => {
  appSettings = await saveSettings({ youtubeLongVideosEnabled: settingYtLongVideos.checked });
  showStatus(t('settingsSaved'));
});

settingMisclickGuard?.addEventListener('change', async () => {
  appSettings = await saveSettings({ misclickGuardEnabled: settingMisclickGuard.checked });
  showStatus(t('settingsSaved'));
});

settingVideoSpeed?.addEventListener('change', async () => {
  appSettings = await saveSettings({ videoSpeedEnabled: settingVideoSpeed.checked });
  showStatus(t('settingsSaved'));
});

function syncSkipIntroState(enabled) {
  if (settingSkipIntroSec) {
    settingSkipIntroSec.disabled = !enabled;
    settingSkipIntroSec.closest('.settings-skip-input-wrap')?.classList.toggle('is-disabled', !enabled);
  }
  if (btnSkipIntroDec) btnSkipIntroDec.disabled = !enabled;
  if (btnSkipIntroInc) btnSkipIntroInc.disabled = !enabled;
}

async function commitSkipIntroSeconds(nextVal) {
  const raw = Number(nextVal);
  const clamped = Number.isFinite(raw) ? Math.max(5, Math.min(300, Math.round(raw))) : 85;
  if (settingSkipIntroSec) settingSkipIntroSec.value = String(clamped);
  appSettings = await saveSettings({ skipIntroSeconds: clamped });
  showStatus(t('settingsSaved'));
}

settingSkipIntro?.addEventListener('change', async () => {
  const enabled = settingSkipIntro.checked;
  syncSkipIntroState(enabled);
  appSettings = await saveSettings({ skipIntroEnabled: enabled });
  showStatus(t('settingsSaved'));
});

settingSkipIntroSec?.addEventListener('change', () => {
  commitSkipIntroSeconds(settingSkipIntroSec.value);
});

btnSkipIntroDec?.addEventListener('click', () => {
  if (!settingSkipIntroSec || settingSkipIntroSec.disabled) return;
  commitSkipIntroSeconds((Number(settingSkipIntroSec.value) || 85) - 5);
});

btnSkipIntroInc?.addEventListener('click', () => {
  if (!settingSkipIntroSec || settingSkipIntroSec.disabled) return;
  commitSkipIntroSeconds((Number(settingSkipIntroSec.value) || 85) + 5);
});

settingIgnoreCurrentSite?.addEventListener('change', async () => {
  if (!activeTabHostForRules) return;
  const current = new Set(Array.isArray(appSettings.ignoredDomains) ? appSettings.ignoredDomains : []);
  if (settingIgnoreCurrentSite.checked) {
    current.add(activeTabHostForRules);
  } else {
    current.delete(activeTabHostForRules);
  }
  appSettings = await saveSettings({ ignoredDomains: Array.from(current) });
  renderIgnoredDomainsUI();
  showStatus(t('settingsSaved'));
});

btnOpenWelcome?.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
});

function populateLanguageSelect() {
  settingLanguage.replaceChildren();
  for (const lang of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = lang.code;
    opt.textContent = lang.label;
    settingLanguage.appendChild(opt);
  }
}

settingLanguage.addEventListener('change', async () => {
  const nextLang = settingLanguage.value;
  appSettings = await saveSettings({ language: nextLang });
  setLanguage(nextLang);
  applyTranslations();
  refreshAuthUI();
  refreshAniListUI();
  refreshMalUI();
  refreshTraktUI();
  applySettingsToUI();
  renderList();
  if (!statsPanel.classList.contains('hidden')) {
    renderStatsControls();
    renderStats();
  }
  showStatus(t('settingsSaved'));
});

settingTheme?.addEventListener('change', async () => {
  const nextTheme = ['light', 'dark', 'auto'].includes(settingTheme.value)
    ? settingTheme.value
    : 'dark';
  appSettings = await saveSettings({ theme: nextTheme });
  applyTheme(nextTheme);
  showStatus(t('settingsSaved'));
});

// --- Export / Partage de la carte Stats (Studio Wrapped PNG) ---
async function generateStatsCardBlob() {
  const isVideoMode = statsMode === 'video';
  const locale = appSettings.language || 'en';
  const { activeCats, items } = getStatsScopeData();
  const log = activityLogCache || (await getActivityLog());
  const act = computeActivityStats(log, isVideoMode ? 'video' : 'reading', activeCats);

  const totalWorks = items.length;
  const totalUnits = items.reduce((sum, bm) => sum + (Number(bm.chapter) || 0), 0);
  const rated = items.filter(
    (bm) => bm.rating !== null && bm.rating !== undefined && Number.isFinite(Number(bm.rating))
  );
  const avgRating =
    rated.length > 0
      ? formatRating((rated.reduce((sum, bm) => sum + Number(bm.rating), 0) / rated.length).toFixed(1))
      : '-';

  const top3 = [...rated]
    .sort((a, b) => Number(b.rating) - Number(a.rating) || (b.chapter || 0) - (a.chapter || 0))
    .slice(0, 3);

  const catMeta = activeCats
    .filter((key) => !(key === 'other' && activeCats.length > 1 && items.every((bm) => bm.type !== 'other')))
    .map((key) => ({
      key,
      label: getCategoryLabel(key),
      color: STATS_CATEGORY_COLORS[key] || '#8b93a7',
    }));

  const watchTimeInfo = isVideoMode ? computeVideoWatchTime(items) : null;
  const watchBlockH = isVideoMode ? 52 : 0;
  const activityBlockH = act.hasActivity ? 168 : 0;

  const W = 640;
  const pad = 28;
  const catBlockH = catMeta.length * 36 + 24;
  const topBlockH = top3.length > 0 ? top3.length * 42 + 34 : 0;
  const H = 198 + watchBlockH + activityBlockH + catBlockH + topBlockH + 40;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fond Obsidian Ink + léger halo ambre ambiant en haut à droite
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W - 70, 30, 10, W - 70, 30, 320);
  glow.addColorStop(0, 'rgba(245, 184, 65, 0.14)');
  glow.addColorStop(1, 'rgba(245, 184, 65, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 340);

  // Bordure cadre studio subtile
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);

  // Marque-page doré + Titre
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.roundRect(pad, 23, 18, 23, 4);
  ctx.fill();
  ctx.fillStyle = '#0b0c10';
  ctx.beginPath();
  ctx.moveTo(pad, 46);
  ctx.lineTo(pad + 9, 39);
  ctx.lineTo(pad + 18, 46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f4f4f6';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(isVideoMode ? t('statsVideoTitle') : t('statsReadingTitle'), pad + 28, 22);

  // Date + pastille Streak en haut à droite
  const dateLabel = new Date().toLocaleDateString(locale);
  ctx.fillStyle = '#8b93a7';
  ctx.font = '600 12.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel, W - pad, 28);

  if (act.currentStreak > 0) {
    const streakLabel = t('statsStreakDays').replace('{n}', String(act.currentStreak));
    ctx.font = '700 11.5px "Segoe UI", sans-serif';
    const textW = ctx.measureText(streakLabel).width;
    const pillW = textW + 22;
    const dateW = ctx.measureText(dateLabel).width + 14;
    const pillX = W - pad - dateW - pillW;
    const pillY = 23;

    ctx.fillStyle = 'rgba(245, 166, 35, 0.16)';
    ctx.strokeStyle = 'rgba(245, 166, 35, 0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 24, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(streakLabel, pillX + pillW / 2, pillY + 12.5);
    ctx.textBaseline = 'top';
  }
  ctx.textAlign = 'left';

  const kpiY = 68;
  const kpiGap = 12;
  const kpiW = (W - pad * 2 - kpiGap * 2) / 3;
  const kpiH = 84;
  const kpis = [
    { value: String(totalWorks), label: t('statsWorks').toUpperCase(), color: '#f4f4f6' },
    {
      value: totalUnits.toLocaleString(locale),
      label: (isVideoMode ? t('statsEpisodes') : t('statsChapters')).toUpperCase(),
      color: '#f5b841',
    },
    { value: avgRating === '-' ? '-' : `${avgRating}/10`, label: t('statsAverage').toUpperCase(), color: '#fcd34d' },
  ];

  kpis.forEach((k, i) => {
    const x = pad + i * (kpiW + kpiGap);
    ctx.fillStyle = '#14161d';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, kpiY, kpiW, kpiH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = k.color;
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k.value, x + kpiW / 2, kpiY + 34);

    ctx.fillStyle = '#6f7585';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText(k.label, x + kpiW / 2, kpiY + 62);
  });
  ctx.textAlign = 'left';

  let y = kpiY + kpiH + 14;
  const barW = W - pad * 2;

  // Bandeau temps de visionnage en mode Vidéo
  if (isVideoMode && watchTimeInfo) {
    ctx.fillStyle = '#14161d';
    ctx.strokeStyle = 'rgba(245, 166, 35, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pad, y, barW, 38, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a8adb9';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('statsWatchTime').toUpperCase(), pad + 14, y + 19);

    ctx.fillStyle = '#f5b841';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(formatWatchTime(watchTimeInfo.totalMinutes, watchTimeInfo.isApprox), W - pad - 14, y + 19);
    ctx.textAlign = 'left';

    y += 52;
  } else {
    y += 10;
  }

  // Bloc Wrapped : Activité, Records & Graphique 14 jours
  if (act.hasActivity) {
    ctx.fillStyle = '#6f7585';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(t('statsActivityTitle').toUpperCase(), pad, y);
    y += 20;

    const cardH = 132;
    ctx.fillStyle = '#14161d';
    ctx.strokeStyle = 'rgba(245, 166, 35, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pad, y, barW, cardH, 11);
    ctx.fill();
    ctx.stroke();

    const cols = [
      {
        label: t('statsRecordDay').toUpperCase(),
        value: act.bestDay ? formatActivityMetric(act.bestDay.value, isVideoMode, false) : '-',
        sub: act.bestDay ? formatActivityShortDate(act.bestDay.date, locale) : '',
        accent: true,
      },
      {
        label: t('statsDailyAvg').toUpperCase(),
        value: formatActivityMetric(act.dailyAvg, isVideoMode, true),
        sub: '',
        accent: false,
      },
      {
        label: t('statsLast30Days').toUpperCase(),
        value: formatActivityMetric(act.last30Total, isVideoMode, false),
        sub: '',
        accent: false,
      },
    ];

    const colW = (barW - 28) / 3;
    cols.forEach((c, idx) => {
      const cx = pad + 14 + idx * colW;
      ctx.fillStyle = c.accent ? '#f5b841' : '#6f7585';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(c.label, cx, y + 12);

      ctx.fillStyle = c.accent ? '#fcd34d' : '#f4f4f6';
      ctx.font = 'bold 17px "Segoe UI", sans-serif';
      ctx.fillText(c.value, cx, y + 27);

      if (c.sub) {
        ctx.fillStyle = '#8b93a7';
        ctx.font = '600 10.5px "Segoe UI", sans-serif';
        ctx.fillText(c.sub, cx, y + 48);
      }
    });

    // Mini sparkbar 14 jours sur le canvas
    const chartX = pad + 14;
    const chartW = barW - 28;
    const chartBottom = y + cardH - 12;
    const maxBarH = 44;
    const gap = 6;
    const singleW = (chartW - gap * 13) / 14;

    act.last14Days.forEach((day, i) => {
      const bx = chartX + i * (singleW + gap);
      const ratio = act.max14 > 0 && day.value > 0 ? Math.max(0.14, day.value / act.max14) : 0;
      const bh = day.value > 0 ? Math.round(ratio * maxBarH) : 4;

      if (day.isRecord) {
        ctx.fillStyle = '#fcd34d';
      } else if (day.isToday && day.value > 0) {
        ctx.fillStyle = '#f5b841';
      } else if (day.value > 0) {
        ctx.fillStyle = 'rgba(245, 184, 65, 0.45)';
      } else {
        ctx.fillStyle = '#242834';
      }

      ctx.beginPath();
      ctx.roundRect(bx, chartBottom - bh, singleW, bh, 3);
      ctx.fill();
    });

    y += cardH + 16;
  }

  ctx.fillStyle = '#6f7585';
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(t('statsBreakdown').toUpperCase(), pad, y);
  y += 22;

  for (const cat of catMeta) {
    const count = items.filter((bm) => bm.type === cat.key).length;
    const pct = totalWorks > 0 ? Math.round((count / totalWorks) * 100) : 0;

    ctx.fillStyle = '#f4f4f6';
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillText(cat.label, pad, y);

    ctx.fillStyle = '#8b93a7';
    ctx.textAlign = 'right';
    ctx.fillText(`${count} (${pct}%)`, W - pad, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1b1e27';
    ctx.beginPath();
    ctx.roundRect(pad, y + 20, barW, 8, 4);
    ctx.fill();

    if (pct > 0) {
      ctx.fillStyle = cat.color;
      ctx.beginPath();
      ctx.roundRect(pad, y + 20, Math.max(8, (barW * pct) / 100), 8, 4);
      ctx.fill();
    }

    y += 36;
  }

  if (top3.length > 0) {
    y += 10;
    ctx.fillStyle = '#6f7585';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillText(t('statsTopRated').toUpperCase(), pad, y);
    y += 22;

    top3.forEach((bm, idx) => {
      ctx.fillStyle = '#14161d';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pad, y, barW, 34, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f4f4f6';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      const titleText = `${idx + 1}. ${bm.title}`;
      ctx.fillText(
        titleText.length > 44 ? `${titleText.slice(0, 43)}…` : titleText,
        pad + 12,
        y + 17
      );

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      const score = formatRating(bm.rating);
      ctx.fillText(`★ ${score} / 10`, W - pad - 12, y + 17);
      ctx.textAlign = 'left';

      y += 42;
    });
  }

  ctx.fillStyle = '#6f7585';
  ctx.font = '600 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(t('watermark'), W - pad, H - 14);
  ctx.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

btnStatsDownload.addEventListener('click', async () => {
  try {
    const blob = await generateStatsCardBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stats-manga-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus(t('statsDownloaded'));
  } catch {
    showStatus(t('statsGenerateErr'), true);
  }
});

btnStatsCopy.addEventListener('click', async () => {
  try {
    const blob = await generateStatsCardBlob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showStatus(t('statsCopied'));
  } catch {
    showStatus(t('statsCopyErr'), true);
  }
});

btnStatsShare.addEventListener('click', async () => {
  try {
    const blob = await generateStatsCardBlob();
    const file = new File([blob], 'my-manga-stats.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: t('statsTitle'),
        text: t('watermark'),
        files: [file],
      });
    } else {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showStatus(t('statsShareFallback'));
    }
  } catch (err) {
    if (err?.name !== 'AbortError') {
      showStatus(t('statsShareErr'), true);
    }
  }
});

// --- Import AniList / MyAnimeList / IMDb / Trakt ---
function updateImportSourceFields() {
  const src = importSource?.value || 'anilist';
  const isMalXml = src === 'mal_xml';
  const isImdbCsv = src === 'imdb_csv';
  const isTrakt = src === 'trakt_user';
  const isSeriesSource = isImdbCsv || isTrakt;

  importUsernameField?.classList.toggle('hidden', isMalXml || isImdbCsv);
  importTraktClientField?.classList.toggle('hidden', !isTrakt);
  importFileField?.classList.toggle('hidden', !isMalXml);
  importCsvField?.classList.toggle('hidden', !isImdbCsv);

  // Anime / Manga checkboxes uniquement pour AniList & MAL
  importMediaField?.classList.toggle('hidden', isSeriesSource);

  // IMDb CSV n'a pas de statut En cours / Terminé / Pause / Abandonné (uniquement Notes vs Watchlist)
  importStatusRowCurrent?.classList.toggle('hidden', isImdbCsv);
  importStatusRowCompleted?.classList.toggle('hidden', isImdbCsv);
  importStatusRowOnHold?.classList.toggle('hidden', isImdbCsv || isTrakt);
  importStatusRowDropped?.classList.toggle('hidden', isImdbCsv || isTrakt);
}

btnOpenImport?.addEventListener('click', () => {
  closeAllPanels();
  if (importTraktClient && appSettings.traktClientId) {
    importTraktClient.value = appSettings.traktClientId;
  }
  updateImportSourceFields();
  importProgress?.classList.add('hidden');
  importPanel?.classList.remove('hidden');
  if (!['mal_xml', 'imdb_csv'].includes(importSource?.value)) {
    importUsername?.focus();
  }
});

btnCloseImport?.addEventListener('click', () => {
  importPanel?.classList.add('hidden');
});

importSource?.addEventListener('change', updateImportSourceFields);

btnRunImport?.addEventListener('click', async () => {
  const source = importSource.value;
  const isSeriesSource = source === 'imdb_csv' || source === 'trakt_user';
  const includeAnime = Boolean(importIncAnime.checked);
  const includeManga = Boolean(importIncManga.checked);
  const statuses = {
    current: Boolean(importStatusCurrent?.checked),
    completed: Boolean(importStatusCompleted?.checked),
    onHold: Boolean(importStatusOnHold?.checked),
    dropped: Boolean(importStatusDropped?.checked),
    planning: Boolean(importStatusPlanning?.checked),
  };

  if (!isSeriesSource && !includeAnime && !includeManga) {
    showStatus(t('keepOneCategory'), true);
    return;
  }

  if (source !== 'imdb_csv' && !Object.values(statuses).some(Boolean)) {
    showStatus(t('importSelectOneStatus'), true);
    return;
  }

  btnRunImport.disabled = true;
  importProgress.classList.remove('hidden');
  importProgress.textContent = t('importConnecting');

  try {
    let entries = [];
    const onStatus = (msg) => {
      importProgress.textContent = msg;
    };

    if (source === 'anilist') {
      entries = await fetchAniListEntries(
        importUsername.value,
        { includeAnime, includeManga, statuses },
        onStatus
      );
    } else if (source === 'mal_user') {
      entries = await fetchMalEntriesByUsername(
        importUsername.value,
        { includeAnime, includeManga, statuses },
        onStatus
      );
    } else if (source === 'mal_xml') {
      entries = await parseMalXmlFile(importMalFile.files?.[0], {
        includeAnime,
        includeManga,
        statuses,
      });
    } else if (source === 'imdb_csv') {
      entries = await parseImdbCsvFile(
        importImdbFile.files?.[0],
        { statuses },
        onStatus
      );
    } else if (source === 'trakt_user') {
      const clientId = (importTraktClient?.value || '').trim();
      if (clientId && clientId !== appSettings.traktClientId) {
        appSettings = await saveSettings({ traktClientId: clientId });
      }
      entries = await fetchTraktEntriesByUsername(
        importUsername.value,
        clientId,
        { statuses },
        onStatus
      );
    }

    if (entries.length === 0) {
      importProgress.textContent = '';
      importProgress.classList.add('hidden');
      showStatus(t('importNoEntries'), true);
      return;
    }

    importProgress.textContent = t('importImportingCount').replace('{count}', String(entries.length));
    const result = await importEntriesIntoStorage(entries, onStatus);

    await loadBookmarks();
    importProgress.textContent = t('importDoneShort')
      .replace('{added}', String(result.added))
      .replace('{updated}', String(result.updated));
    showStatus(
      t('importDoneToast')
        .replace('{added}', String(result.added))
        .replace('{updated}', String(result.updated))
    );
  } catch (err) {
    importProgress.textContent = '';
    importProgress.classList.add('hidden');
    showStatus(err?.message || t('importFailed'), true);
  } finally {
    btnRunImport.disabled = false;
  }
});

// --- Suppression totale sécurisée ---
function isClearKeywordValid(value) {
  const typed = String(value || '').trim().toUpperCase();
  const expected = t('clearAllKeyword').trim().toUpperCase();
  return typed === expected || typed === 'DELETE';
}

function closeClearAllPanel() {
  clearAllPanel?.classList.add('hidden');
  if (clearAllInput) clearAllInput.value = '';
  if (btnConfirmClearAll) btnConfirmClearAll.disabled = true;
}

btnOpenClearAll?.addEventListener('click', () => {
  if (allBookmarks.length === 0) {
    showStatus(t('clearAllEmpty'), true);
    return;
  }

  closeAllPanels();
  const keyword = t('clearAllKeyword');
  if (clearAllWarning) {
    clearAllWarning.textContent = t('clearAllWarning').replace('{count}', String(allBookmarks.length));
  }
  if (clearAllPromptLabel) {
    clearAllPromptLabel.textContent = t('clearAllPrompt').replace('{keyword}', keyword);
  }
  if (clearAllInput) {
    clearAllInput.value = '';
    clearAllInput.placeholder = keyword;
  }
  if (btnConfirmClearAll) {
    btnConfirmClearAll.disabled = true;
  }

  clearAllPanel?.classList.remove('hidden');
  clearAllInput?.focus();
});

btnCloseClearAll?.addEventListener('click', closeClearAllPanel);
btnCancelClearAll?.addEventListener('click', closeClearAllPanel);

btnClearBackup?.addEventListener('click', () => {
  btnExport?.click();
});

clearAllInput?.addEventListener('input', () => {
  if (btnConfirmClearAll) {
    btnConfirmClearAll.disabled = !isClearKeywordValid(clearAllInput.value);
  }
});

btnConfirmClearAll?.addEventListener('click', async () => {
  if (!isClearKeywordValid(clearAllInput?.value)) return;
  await clearAllBookmarks();
  closeClearAllPanel();
  activeFilter = 'all';
  saveSessionFilter('all');
  searchQuery = '';
  if (searchInput) searchInput.value = '';
  renderFilterBar();
  await loadBookmarks();
  showStatus(t('clearAllDone'));
});

// --- Compatibilité Firefox (permissions MV3 + sélecteur de fichiers dans un onglet) ---
async function checkFirefoxHostPermissions() {
  if (!IS_FIREFOX || !firefoxPermBanner || !chrome.permissions?.contains) return;
  try {
    const granted = await chrome.permissions.contains({ origins: ['<all_urls>'] });
    firefoxPermBanner.classList.toggle('hidden', Boolean(granted));
  } catch {
    firefoxPermBanner.classList.add('hidden');
  }
}

btnFfGrantPerm?.addEventListener('click', async () => {
  try {
    const granted = await chrome.permissions.request({ origins: ['<all_urls>'] });
    if (granted) {
      firefoxPermBanner?.classList.add('hidden');
      showStatus(t('ffPermGranted'));
    }
  } catch {
    // Ignore si annulé par l'utilisateur
  }
});

// Sur Firefox, un <input type="file"> dans un popup ferme immédiatement le popup :
// on ouvre la page dans un onglet dédié directement sur le bon panneau.
if (IS_FIREFOX && !IS_TAB_MODE) {
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || target.type !== 'file') return;

      e.preventDefault();
      e.stopPropagation();

      const params = new URLSearchParams({ tab: '1' });
      if (target.closest('#import-panel')) {
        params.set('panel', 'import');
        if (importSource?.value) params.set('source', importSource.value);
      }

      chrome.tabs.create({ url: chrome.runtime.getURL(`popup/popup.html?${params.toString()}`) });
      window.close();
    },
    true
  );
}

function applyTabModeOnInit() {
  const isAndroidMobile = /\bAndroid\b/i.test(navigator.userAgent);
  if (isAndroidMobile && !IS_TAB_MODE) {
    document.documentElement.classList.add('mobile-fluid');
    document.body.classList.add('mobile-mode');
  }
  if (!IS_TAB_MODE) {
    if (chrome.tabs?.getCurrent) {
      chrome.tabs
        .getCurrent()
        .then((tab) => {
          if (tab) {
            IS_TAB_MODE = true;
            document.documentElement.classList.remove('mobile-fluid');
            document.body.classList.remove('mobile-mode');
            document.documentElement.classList.add('is-fluid');
            document.body.classList.add('tab-mode');
          }
        })
        .catch(() => {});
    }
    return;
  }
  document.documentElement.classList.add('is-fluid');
  document.body.classList.add('tab-mode');

  const panel = POPUP_URL_PARAMS.get('panel');
  if (panel === 'import') {
    const source = POPUP_URL_PARAMS.get('source');
    if (source && importSource) importSource.value = source;
    closeAllPanels();
    if (importTraktClient && appSettings.traktClientId) {
      importTraktClient.value = appSettings.traktClientId;
    }
    updateImportSourceFields();
    importPanel?.classList.remove('hidden');
  }
}

// --- Panneau latéral Chrome + synchro temps réel ---
async function detectAndApplySidePanelMode() {
  if (IS_TAB_MODE || !SUPPORTS_SIDE_PANEL) return;

  try {
    const win = await chrome.windows.getCurrent();
    currentWindowId = win?.id ?? null;
  } catch {
    currentWindowId = null;
  }

  let detected = window.innerHeight > 605;
  if (!detected && chrome.runtime?.getContexts) {
    try {
      const [sidePanels, popups] = await Promise.all([
        chrome.runtime.getContexts({ contextTypes: ['SIDE_PANEL'] }),
        chrome.runtime.getContexts({ contextTypes: ['POPUP'] }),
      ]);
      if (sidePanels.length > 0 && popups.length === 0) {
        detected = true;
      }
    } catch {
      // Fallback sur la hauteur de fenêtre
    }
  }

  isSidePanelMode = detected;
  if (isSidePanelMode) {
    document.documentElement.classList.add('is-fluid');
    document.body.classList.add('sidepanel-mode');
  }
}

settingSidePanel?.addEventListener('change', async () => {
  if (!SUPPORTS_SIDE_PANEL) return;
  const enabled = Boolean(settingSidePanel.checked);

  // Envoie l'ordre au Service Worker AVANT d'ouvrir/fermer quoi que ce soit
  const persistPromise = chrome.runtime
    .sendMessage({ type: 'SET_SIDE_PANEL', enabled })
    .catch(() => {});

  if (enabled) {
    if (!isSidePanelMode && currentWindowId && chrome.sidePanel?.open) {
      // Doit être appelé dans le geste utilisateur
      chrome.sidePanel.open({ windowId: currentWindowId }).catch(() => {});
    }
    await persistPromise;
    appSettings = { ...appSettings, openInSidePanel: true };
    if (!isSidePanelMode) window.close();
  } else {
    await persistPromise;
    appSettings = { ...appSettings, openInSidePanel: false };

    if (isSidePanelMode) {
      try {
        if (chrome.action?.openPopup) {
          await chrome.action.openPopup();
        }
      } catch {
        // Si Chrome bloque openPopup(), le prochain clic sur l'icône ouvrira bien le popup classique
      }
      window.close();
    } else {
      showStatus(t('settingsSaved'));
    }
  }
});

function formatTrackerExportSummary(name, st) {
  const parts = [
    t('trackerExportDone')
      .replace('{name}', name)
      .replace('{exported}', String(st.exported || 0))
      .replace('{total}', String(st.total || 0)),
  ];
  if (st.skipped) parts.push(t('trackerExportSkipped').replace('{n}', String(st.skipped)));
  if (st.failed) parts.push(t('trackerExportFailed').replace('{n}', String(st.failed)));
  return parts.join(', ') + '.';
}

// Rafraîchit l'interface en direct quand le stockage local change (bookmarks, paramètres, exports trackers)
let liveRefreshTimer = null;
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;

  if (changes[STORAGE_KEYS.BOOKMARKS] && (isSidePanelMode || IS_TAB_MODE)) {
    clearTimeout(liveRefreshTimer);
    liveRefreshTimer = setTimeout(() => {
      loadBookmarks();
    }, 250);
  }

  if (changes[STORAGE_KEYS.ACTIVITY_LOG]?.newValue) {
    activityLogCache = changes[STORAGE_KEYS.ACTIVITY_LOG].newValue;
    if (!statsPanel.classList.contains('hidden')) {
      renderStats();
    }
  }

  if (changes[STORAGE_KEYS.SETTINGS]?.newValue) {
    const next = changes[STORAGE_KEYS.SETTINGS].newValue;
    const prevLang = appSettings.language;
    const prevTheme = appSettings.theme;
    appSettings = { ...appSettings, ...next };
    if (settingSidePanel) settingSidePanel.checked = Boolean(next.openInSidePanel);
    if (next.theme && next.theme !== prevTheme) {
      applyTheme(next.theme);
      if (settingTheme) {
        settingTheme.value =
          next.theme === 'system' || next.theme === 'auto'
            ? 'auto'
            : next.theme === 'light'
              ? 'light'
              : 'dark';
      }
    }
    if (next.language && next.language !== prevLang) {
      setLanguage(next.language);
      applyTranslations();
      applySettingsToUI();
      refreshAuthUI();
      refreshAniListUI();
      refreshMalUI();
      refreshTraktUI();
      renderList();
    }
  }

  if (changes.anilist_export_state_v1) {
    const st = changes.anilist_export_state_v1.newValue;
    renderAniListExportState(st);
    if (st && !st.running) {
      if (st.error) {
        showStatus(st.error, true);
      } else if (st.finishedAt) {
        showStatus(formatTrackerExportSummary('AniList', st));
      }
    }
  }

  if (changes.mal_export_state_v1) {
    const st = changes.mal_export_state_v1.newValue;
    renderMalExportState(st);
    if (st && !st.running) {
      if (st.error) {
        showStatus(st.error, true);
      } else if (st.finishedAt) {
        showStatus(formatTrackerExportSummary('MAL', st));
      }
    }
  }

  if (changes.trakt_export_state_v1) {
    const st = changes.trakt_export_state_v1.newValue;
    renderTraktExportState(st);
    if (st && !st.running) {
      if (st.error) {
        showStatus(st.error, true);
      } else if (st.finishedAt) {
        showStatus(formatTrackerExportSummary('Trakt', st));
      }
    }
  }
});

let releaseCache = {};
let sequelRadarCache = { items: [] };
let sequelDismissedIds = new Set();

function renderSequelRadarSection() {
  if (!calendarListEl || selectedCalendarDay !== 'all') return false;
  if (selectedCalendarType === 'series') return false;
  const items = Array.isArray(sequelRadarCache?.items) ? sequelRadarCache.items : [];
  const existingAnimeIds = new Set(
    allBookmarks
      .filter((b) => b.type === 'anime')
      .map((b) => Number(b.anilistId) || 0)
      .filter((n) => n > 0)
  );
  const visible = items.filter(
    (s) => s && s.id && !sequelDismissedIds.has(s.id) && !existingAnimeIds.has(Number(s.id))
  );
  if (visible.length === 0) return false;

  const heading = document.createElement('h4');
  heading.className = 'cal-group-title cal-sequel-heading';
  heading.textContent = t('sequelRadarGroup');
  calendarListEl.appendChild(heading);

  for (const seq of visible.slice(0, 12)) {
    const card = document.createElement('div');
    card.className = 'cal-card cal-sequel-card';

    const safeCover = sanitizeCoverUrl(seq.coverUrl);
    if (safeCover) {
      const img = document.createElement('img');
      img.className = 'cal-cover';
      img.src = safeCover;
      img.alt = seq.title;
      img.referrerPolicy = 'no-referrer';
      card.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'cal-cover-ph';
      ph.textContent = (seq.title || '?').slice(0, 2).toUpperCase();
      card.appendChild(ph);
    }

    const body = document.createElement('div');
    body.className = 'cal-body';
    const title = document.createElement('div');
    title.className = 'cal-title';
    title.textContent = seq.title;

    const sub = document.createElement('div');
    sub.className = 'cal-meta';
    const statusBadge = document.createElement('span');
    statusBadge.className = `cal-sequel-badge is-${String(seq.status || '').toLowerCase()}`;
    const statusLabel =
      seq.status === 'RELEASING'
        ? t('sequelStatusAiring')
        : seq.status === 'NOT_YET_RELEASED'
          ? t('sequelStatusUpcoming')
          : t('sequelStatusReleased');
    statusBadge.textContent = seq.year ? `${statusLabel} · ${seq.year}` : statusLabel;
    sub.appendChild(statusBadge);

    if (seq.sourceTitle) {
      const fromEl = document.createElement('span');
      fromEl.className = 'cal-sequel-from';
      fromEl.textContent = t('sequelFromTitle').replace('{title}', seq.sourceTitle);
      sub.appendChild(fromEl);
    }
    body.append(title, sub);

    const actions = document.createElement('div');
    actions.className = 'cal-sequel-actions';

    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'cal-sequel-add';
    btnAdd.textContent = t('sequelAddPlan');
    btnAdd.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      try {
        await upsertBookmark({
          id: `anilist_anime_${seq.id}`,
          anilistId: Number(seq.id),
          title: seq.title,
          type: 'anime',
          status: 'planning',
          chapter: 0,
          url: sanitizeUrl(seq.siteUrl) || `https://anilist.co/anime/${seq.id}`,
          ...(seq.coverUrl ? { coverUrl: seq.coverUrl } : {}),
        });
        btnAdd.textContent = t('sequelAdded');
        btnAdd.disabled = true;
        await refreshBookmarks();
        renderCalendarPane();
      } catch {
        // Silencieux
      }
    });

    const btnDismiss = document.createElement('button');
    btnDismiss.type = 'button';
    btnDismiss.className = 'cal-sequel-dismiss';
    btnDismiss.title = t('sequelDismissTip');
    btnDismiss.setAttribute('aria-label', t('sequelDismissTip'));
    btnDismiss.textContent = '×';
    btnDismiss.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      sequelDismissedIds.add(seq.id);
      try {
        await chrome.storage.local.set({
          sequel_dismissed_v1: Array.from(sequelDismissedIds).slice(-200),
        });
      } catch {
        // Silencieux
      }
      renderCalendarPane();
    });

    actions.append(btnAdd, btnDismiss);
    card.append(body, actions);
    calendarListEl.appendChild(card);
  }
  return true;
}

async function loadReleaseCacheAndRefresh() {
  const res = await chrome.storage.local.get(['release_cache_v1', 'sequel_radar_v1', 'sequel_dismissed_v1']);
  if (res?.release_cache_v1 && typeof res.release_cache_v1 === 'object') {
    releaseCache = res.release_cache_v1;
    updateDiscoverLiveDot();
    renderList();
  }
  if (res?.sequel_radar_v1 && typeof res.sequel_radar_v1 === 'object') {
    sequelRadarCache = res.sequel_radar_v1;
  }
  if (Array.isArray(res?.sequel_dismissed_v1)) {
    sequelDismissedIds = new Set(res.sequel_dismissed_v1.map(Number).filter((n) => n > 0));
  }
  if (discoverPanel && !discoverPanel.classList.contains('hidden') && activeDiscoverTab === 'calendar') {
    renderCalendarPane();
  }

  try {
    const [reply, seqReply] = await Promise.all([
      chrome.runtime.sendMessage({ type: 'REFRESH_RELEASE_CACHE' }),
      chrome.runtime.sendMessage({ type: 'REFRESH_SEQUEL_RADAR' }),
    ]);
    if (reply?.ok && reply.cache) {
      releaseCache = reply.cache;
      updateDiscoverLiveDot();
      renderList();
    }
    if (seqReply?.ok && seqReply.cache) {
      sequelRadarCache = seqReply.cache;
    }
    if (discoverPanel && !discoverPanel.classList.contains('hidden') && activeDiscoverTab === 'calendar') {
      renderCalendarPane();
    }
  } catch {
    // Ignore si le service worker est inactif
  }
}

function createReleaseBadgeElement(bm) {
  if (!bm || (bm.type !== 'anime' && bm.type !== 'series')) return null;
  const info = releaseCache[bm.id];
  if (!info || !info.isReleasing) return null;

  const currentEp = Number(bm.chapter) || 0;
  const latestAired = Number(info.latestAiredEpisode) || 0;
  const nextEp = Number(info.nextEpisode) || 0;
  const nextAirDate = Number(info.nextAirDate) || 0;
  const lang = getLanguage();

  const badge = document.createElement('span');
  badge.className = 'release-badge';

  // Cas 1 : œuvre en cours avec un nouvel épisode déjà sorti
  if (latestAired > currentEp) {
    badge.classList.add('release-badge--available');
    badge.textContent =
      lang === 'ja' || lang === 'zh'
        ? `${t('releaseEpShort')}${latestAired}${lang === 'ja' ? '話' : '集'} ${t('releaseOut')}`
        : `${t('releaseEpShort')} ${latestAired} ${t('releaseOut')}`;
    badge.title = `${t('releaseNewEp')} (${currentEp} → ${latestAired})`;
    return badge;
  }

  // Cas 2 : à jour sur une œuvre en cours, compte à rebours du prochain épisode
  if (nextEp > currentEp && nextAirDate > Date.now()) {
    const diffDays = Math.ceil((nextAirDate - Date.now()) / (24 * 60 * 60 * 1000));
    const whenText =
      diffDays <= 0
        ? t('releaseToday')
        : t('releaseInDays').replace('{d}', String(diffDays));

    badge.classList.add('release-badge--upcoming');
    badge.textContent =
      lang === 'ja' || lang === 'zh'
        ? `${t('releaseEpShort')}${nextEp}${lang === 'ja' ? '話' : '集'} · ${whenText}`
        : `${t('releaseEpShort')} ${nextEp} · ${whenText}`;
    badge.title = new Date(nextAirDate).toLocaleString();
    return badge;
  }

  return null;
}

// --- Compte & Synchro Cloud (Supabase) ---
const authLoggedOutBox = document.getElementById('auth-logged-out');
const authLoggedInBox = document.getElementById('auth-logged-in');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const btnAuthSignIn = document.getElementById('btn-auth-signin');
const btnAuthSignUp = document.getElementById('btn-auth-signup');
const authUserEmail = document.getElementById('auth-user-email');
const authSyncStatus = document.getElementById('auth-sync-status');
const btnSyncNow = document.getElementById('btn-sync-now');
const btnAuthSignOut = document.getElementById('btn-auth-signout');

function setAuthBusy(busy) {
  [btnAuthSignIn, btnAuthSignUp, btnSyncNow, btnAuthSignOut].forEach((btn) => {
    if (btn) btn.disabled = busy;
  });
}

async function refreshAuthUI() {
  if (!authLoggedOutBox || !authLoggedInBox) return;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'AUTH_GET_STATUS' });
    if (res?.ok && res.signedIn) {
      authLoggedOutBox.classList.add('hidden');
      authLoggedInBox.classList.remove('hidden');
      authUserEmail.textContent = res.email || '';

      if (res.lastError) {
        authSyncStatus.textContent = `${t('cloudErrorPrefix')} ${res.lastError}`;
      } else if (res.lastSyncAt) {
        authSyncStatus.textContent = `${t('cloudLastSync')} ${formatRelativeDate(res.lastSyncAt)}`;
      } else {
        authSyncStatus.textContent = t('cloudReady');
      }
    } else {
      authLoggedInBox.classList.add('hidden');
      authLoggedOutBox.classList.remove('hidden');
    }
  } catch {
    // Service worker indisponible
  }
}

const authErrorMsg = document.getElementById('auth-error-msg');

function setAuthError(msg = '') {
  if (authErrorMsg) authErrorMsg.textContent = msg;
}

btnAuthSignIn?.addEventListener('click', async () => {
  const email = authEmailInput?.value.trim();
  const password = authPasswordInput?.value || '';
  setAuthError('');

  if (!email || password.length < 6) {
    setAuthError(t('cloudFieldsRequired'));
    showStatus(t('cloudFieldsRequired'), true);
    return;
  }

  setAuthBusy(true);
  try {
    const res = await chrome.runtime.sendMessage({ type: 'AUTH_SIGN_IN', email, password });
    if (!res?.ok) {
      const msg = res?.error || 'Sign in failed.';
      setAuthError(msg);
      showStatus(msg, true);
      return;
    }
    authPasswordInput.value = '';
    await loadBookmarks();
    await refreshAuthUI();
    await refreshAniListUI();
    showStatus(t('cloudSignedInMsg'));
  } catch (err) {
    setAuthError(err?.message || 'Error');
  } finally {
    setAuthBusy(false);
  }
});

btnAuthSignUp?.addEventListener('click', async () => {
  const email = authEmailInput?.value.trim();
  const password = authPasswordInput?.value || '';
  setAuthError('');

  if (!email || password.length < 6) {
    setAuthError(t('cloudFieldsRequired'));
    showStatus(t('cloudFieldsRequired'), true);
    return;
  }

  setAuthBusy(true);
  try {
    const res = await chrome.runtime.sendMessage({ type: 'AUTH_SIGN_UP', email, password });
    if (!res?.ok) {
      const msg = res?.error || 'Sign up failed.';
      setAuthError(msg);
      showStatus(msg, true);
      return;
    }
    authPasswordInput.value = '';
    if (res.needsEmailConfirm) {
      showStatus(t('cloudConfirmEmailMsg'));
    } else {
      await loadBookmarks();
      await refreshAuthUI();
      await refreshAniListUI();
      showStatus(t('cloudCreatedMsg'));
    }
  } catch (err) {
    setAuthError(err?.message || 'Error');
  } finally {
    setAuthBusy(false);
  }
});

btnSyncNow?.addEventListener('click', async () => {
  setAuthBusy(true);
  const syncLabel = btnSyncNow.querySelector('[data-i18n="cloudSyncNow"]') || btnSyncNow;
  const originalText = syncLabel.textContent;
  syncLabel.textContent = t('cloudSyncing');

  try {
    const res = await chrome.runtime.sendMessage({ type: 'SYNC_NOW', full: true });
    if (!res?.ok) {
      syncLabel.textContent = t('cloudSyncErrShort');
      showStatus(res?.error || t('cloudErrorPrefix'), true);
    } else {
      await loadBookmarks();
      syncLabel.textContent = t('cloudUpToDate');
      showStatus(
        t('cloudSyncedStats')
          .replace('{pushed}', String(res.pushed || 0))
          .replace('{pulled}', String(res.pulled || 0))
      );
    }
    await refreshAuthUI();
  } catch (err) {
    syncLabel.textContent = t('cloudSyncErrShort');
    showStatus(err?.message || t('cloudErrorPrefix'), true);
  } finally {
    setTimeout(() => {
      syncLabel.textContent = originalText;
      setAuthBusy(false);
    }, 1200);
  }
});

btnAuthSignOut?.addEventListener('click', async () => {
  setAuthBusy(true);
  try {
    await chrome.runtime.sendMessage({ type: 'AUTH_SIGN_OUT' });
    setAuthError('');
    await refreshAuthUI();
    await refreshAniListUI();
    showStatus(t('cloudSignedOutMsg'));
  } finally {
    setAuthBusy(false);
  }
});

const anilistStatusText = document.getElementById('anilist-status-text');
const anilistDot = document.getElementById('anilist-dot');
const btnAnilistToggle = document.getElementById('btn-anilist-toggle');
const anilistActionsRow = document.getElementById('anilist-actions-row');
const btnAnilistExport = document.getElementById('btn-anilist-export');
let anilistConnected = false;

async function refreshAniListUI() {
  if (!anilistStatusText || !btnAnilistToggle) return;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'ANILIST_GET_STATUS' });
    anilistConnected = Boolean(res?.ok && res?.connected);
    anilistDot?.classList.toggle('is-connected', anilistConnected);
    if (anilistConnected) {
      anilistStatusText.textContent = `AniList : ${res.username || 'OK'}`;
      btnAnilistToggle.textContent = t('trackerUnlink');
      btnAnilistToggle.classList.add('btn-danger');
      anilistActionsRow?.classList.remove('hidden');
      if (btnAnilistExport && !btnAnilistExport.disabled) {
        btnAnilistExport.textContent = t('trackerExportAll').replace('{name}', 'AniList');
      }
    } else {
      anilistStatusText.textContent = t('trackerNotConnected').replace('{name}', 'AniList');
      btnAnilistToggle.textContent = t('trackerLink').replace('{name}', 'AniList');
      btnAnilistToggle.classList.remove('btn-danger');
      anilistActionsRow?.classList.add('hidden');
    }
  } catch {
    anilistStatusText.textContent = `${t('cloudErrorPrefix')} AniList`;
  }
}

btnAnilistToggle?.addEventListener('click', async () => {
  btnAnilistToggle.disabled = true;
  try {
    const type = anilistConnected ? 'ANILIST_DISCONNECT' : 'ANILIST_CONNECT';
    const res = await chrome.runtime.sendMessage({ type });
    if (!res?.ok) {
      showStatus(res?.error || t('trackerConnectErr').replace('{name}', 'AniList'), true);
    } else {
      showStatus(
        anilistConnected
          ? t('trackerUnlinked').replace('{name}', 'AniList')
          : t('trackerLinked').replace('{name}', 'AniList').replace('{username}', res.username || 'OK')
      );
    }
    await refreshAniListUI();
  } finally {
    btnAnilistToggle.disabled = false;
  }
});

function renderAniListExportState(state) {
  if (!btnAnilistExport) return;
  const isStale = state?.running && Date.now() - (state.updatedAt || 0) > 25000;

  if (state?.running && !isStale) {
    btnAnilistExport.disabled = true;
    btnAnilistExport.textContent = t('trackerExporting')
      .replace('{name}', 'AniList')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else if (isStale) {
    btnAnilistExport.disabled = false;
    btnAnilistExport.textContent = t('trackerExportResume')
      .replace('{name}', 'AniList')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else {
    btnAnilistExport.disabled = false;
    btnAnilistExport.textContent = t('trackerExportAll').replace('{name}', 'AniList');
  }
}

// Restaure l'état si un export est déjà en cours à l'ouverture du popup
chrome.storage.local.get('anilist_export_state_v1').then((res) => {
  if (res?.anilist_export_state_v1) renderAniListExportState(res.anilist_export_state_v1);
});

btnAnilistExport?.addEventListener('click', async () => {
  btnAnilistExport.disabled = true;
  btnAnilistExport.textContent = t('trackerExportStarting');
  const res = await chrome.runtime.sendMessage({ type: 'ANILIST_EXPORT_ALL' });
  if (!res?.ok) {
    btnAnilistExport.disabled = false;
    btnAnilistExport.textContent = t('trackerExportAll').replace('{name}', 'AniList');
    showStatus(res?.error || t('trackerExportErr').replace('{name}', 'AniList'), true);
  }
});

const malStatusText = document.getElementById('mal-status-text');
const malDot = document.getElementById('mal-dot');
const btnMalToggle = document.getElementById('btn-mal-toggle');
const malActionsRow = document.getElementById('mal-actions-row');
const btnMalExport = document.getElementById('btn-mal-export');
let malConnected = false;

async function refreshMalUI() {
  if (!malStatusText || !btnMalToggle) return;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'MAL_GET_STATUS' });
    malConnected = Boolean(res?.ok && res?.connected);
    malDot?.classList.toggle('is-connected', malConnected);
    if (malConnected) {
      malStatusText.textContent = `MAL : ${res.username || 'OK'}`;
      btnMalToggle.textContent = t('trackerUnlink');
      btnMalToggle.classList.add('btn-danger');
      malActionsRow?.classList.remove('hidden');
      if (btnMalExport && !btnMalExport.disabled) {
        btnMalExport.textContent = t('trackerExportAll').replace('{name}', 'MAL');
      }
    } else {
      malStatusText.textContent = t('trackerNotConnected').replace('{name}', 'MAL');
      btnMalToggle.textContent = t('trackerLink').replace('{name}', 'MAL');
      btnMalToggle.classList.remove('btn-danger');
      malActionsRow?.classList.add('hidden');
    }
  } catch {
    malStatusText.textContent = `${t('cloudErrorPrefix')} MAL`;
  }
}

btnMalToggle?.addEventListener('click', async () => {
  btnMalToggle.disabled = true;
  try {
    const type = malConnected ? 'MAL_DISCONNECT' : 'MAL_CONNECT';
    const res = await chrome.runtime.sendMessage({ type });
    if (!res?.ok) {
      showStatus(res?.error || t('trackerConnectErr').replace('{name}', 'MyAnimeList'), true);
    } else {
      showStatus(
        malConnected
          ? t('trackerUnlinked').replace('{name}', 'MAL')
          : t('trackerLinked').replace('{name}', 'MAL').replace('{username}', res.username || 'OK')
      );
    }
    await refreshMalUI();
  } finally {
    btnMalToggle.disabled = false;
  }
});

function renderMalExportState(state) {
  if (!btnMalExport) return;
  const isStale = state?.running && Date.now() - (state.updatedAt || 0) > 25000;

  if (state?.running && !isStale) {
    btnMalExport.disabled = true;
    btnMalExport.textContent = t('trackerExporting')
      .replace('{name}', 'MAL')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else if (isStale) {
    btnMalExport.disabled = false;
    btnMalExport.textContent = t('trackerExportResume')
      .replace('{name}', 'MAL')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else {
    btnMalExport.disabled = false;
    btnMalExport.textContent = t('trackerExportAll').replace('{name}', 'MAL');
  }
}

chrome.storage.local.get('mal_export_state_v1').then((res) => {
  if (res?.mal_export_state_v1) renderMalExportState(res.mal_export_state_v1);
});

btnMalExport?.addEventListener('click', async () => {
  btnMalExport.disabled = true;
  btnMalExport.textContent = t('trackerExportStarting');
  const res = await chrome.runtime.sendMessage({ type: 'MAL_EXPORT_ALL' });
  if (!res?.ok) {
    btnMalExport.disabled = false;
    btnMalExport.textContent = t('trackerExportAll').replace('{name}', 'MAL');
    showStatus(res?.error || t('trackerExportErr').replace('{name}', 'MAL'), true);
  }
});

const traktStatusText = document.getElementById('trakt-status-text');
const traktDot = document.getElementById('trakt-dot');
const btnTraktToggle = document.getElementById('btn-trakt-toggle');
const traktActionsRow = document.getElementById('trakt-actions-row');
const btnTraktExport = document.getElementById('btn-trakt-export');
let traktConnected = false;

async function refreshTraktUI() {
  if (!traktStatusText || !btnTraktToggle) return;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'TRAKT_GET_STATUS' });
    traktConnected = Boolean(res?.ok && res?.connected);
    traktDot?.classList.toggle('is-connected', traktConnected);
    if (traktConnected) {
      traktStatusText.textContent = `Trakt : ${res.username || 'OK'}`;
      btnTraktToggle.textContent = t('trackerUnlink');
      btnTraktToggle.classList.add('btn-danger');
      traktActionsRow?.classList.remove('hidden');
      if (btnTraktExport && !btnTraktExport.disabled) {
        btnTraktExport.textContent = t('trackerExportAll').replace('{name}', 'Trakt');
      }
    } else {
      traktStatusText.textContent = t('trackerNotConnected').replace('{name}', 'Trakt');
      btnTraktToggle.textContent = t('trackerLink').replace('{name}', 'Trakt');
      btnTraktToggle.classList.remove('btn-danger');
      traktActionsRow?.classList.add('hidden');
    }
  } catch {
    traktStatusText.textContent = `${t('cloudErrorPrefix')} Trakt`;
  }
}

btnTraktToggle?.addEventListener('click', async () => {
  btnTraktToggle.disabled = true;
  try {
    const type = traktConnected ? 'TRAKT_DISCONNECT' : 'TRAKT_CONNECT';
    const res = await chrome.runtime.sendMessage({ type });
    if (!res?.ok) {
      showStatus(res?.error || t('trackerConnectErr').replace('{name}', 'Trakt'), true);
    } else {
      showStatus(
        traktConnected
          ? t('trackerUnlinked').replace('{name}', 'Trakt')
          : t('trackerLinked').replace('{name}', 'Trakt').replace('{username}', res.username || 'OK')
      );
    }
    await refreshTraktUI();
  } finally {
    btnTraktToggle.disabled = false;
  }
});

function renderTraktExportState(state) {
  if (!btnTraktExport) return;
  const isStale = state?.running && Date.now() - (state.updatedAt || 0) > 25000;

  if (state?.running && !isStale) {
    btnTraktExport.disabled = true;
    btnTraktExport.textContent = t('trackerExporting')
      .replace('{name}', 'Trakt')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else if (isStale) {
    btnTraktExport.disabled = false;
    btnTraktExport.textContent = t('trackerExportResume')
      .replace('{name}', 'Trakt')
      .replace('{done}', String(state.done || 0))
      .replace('{total}', String(state.total || '?'));
  } else {
    btnTraktExport.disabled = false;
    btnTraktExport.textContent = t('trackerExportAll').replace('{name}', 'Trakt');
  }
}

chrome.storage.local.get('trakt_export_state_v1').then((res) => {
  if (res?.trakt_export_state_v1) renderTraktExportState(res.trakt_export_state_v1);
});

btnTraktExport?.addEventListener('click', async () => {
  btnTraktExport.disabled = true;
  btnTraktExport.textContent = t('trackerExportStarting');
  const res = await chrome.runtime.sendMessage({ type: 'TRAKT_EXPORT_ALL' });
  if (!res?.ok) {
    btnTraktExport.disabled = false;
    btnTraktExport.textContent = t('trackerExportAll').replace('{name}', 'Trakt');
    showStatus(res?.error || t('trackerExportErr').replace('{name}', 'Trakt'), true);
  }
});

const btnAniListImport = document.getElementById('btn-anilist-import');
const btnMalImport = document.getElementById('btn-mal-import');
const btnTraktImport = document.getElementById('btn-trakt-import');

const FULL_IMPORT_STATUSES = {
  current: true,
  completed: true,
  onHold: true,
  dropped: true,
  planning: true,
};

async function runConnectedTrackerImport(btn, fetcher, label) {
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = t('trackerImporting');
  try {
    const entries = await fetcher({ statuses: FULL_IMPORT_STATUSES }, (msg) => {
      btn.textContent = `⏳ ${msg}`;
    });
    if (!entries.length) {
      showStatus(t('trackerImportEmpty').replace('{name}', label));
      return;
    }
    const res = await importEntriesIntoStorage(entries, (msg) => {
      btn.textContent = t('trackerImportMerging').replace('{progress}', msg);
    });
    await loadBookmarks();
    showStatus(
      t('trackerImportDone')
        .replace('{name}', label)
        .replace('{added}', String(res.added))
        .replace('{updated}', String(res.updated))
    );
  } catch (err) {
    showStatus(err?.message || t('trackerImportErr').replace('{name}', label), true);
  } finally {
    btn.disabled = false;
    btn.textContent = t('trackerImport');
  }
}

btnAniListImport?.addEventListener('click', () =>
  runConnectedTrackerImport(btnAniListImport, fetchConnectedAniListEntries, 'AniList')
);
btnMalImport?.addEventListener('click', () =>
  runConnectedTrackerImport(btnMalImport, fetchConnectedMalEntries, 'MyAnimeList')
);
btnTraktImport?.addEventListener('click', () =>
  runConnectedTrackerImport(btnTraktImport, fetchConnectedTraktEntries, 'Trakt')
);

// --- Mini-barre Radio active dans la popup ---
const radioMiniBar = document.getElementById('radio-mini-bar');
const radioMiniLabel = document.getElementById('radio-mini-label');
const btnRadioMiniNext = document.getElementById('btn-radio-mini-next');
const btnRadioMiniStop = document.getElementById('btn-radio-mini-stop');

function renderRadioMiniBar(state) {
  if (!radioMiniBar || !radioMiniLabel) return;
  const active = Boolean(state?.playing || state?.loading);
  radioMiniBar.classList.toggle('hidden', !active);
  if (!active) return;
  const stationName = state.streamLabel || state.stationId || 'Radio';
  radioMiniLabel.textContent = state.loading
    ? `♪ ${stationName}…`
    : `♪ ${stationName}`;
}

btnRadioMiniNext?.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_NEXT_STREAM' }).catch(() => {});
});

btnRadioMiniStop?.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_STOP' }).catch(() => {});
  renderRadioMiniBar({ playing: false, loading: false });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.cinema_audio_state_v1?.newValue) {
    renderRadioMiniBar(changes.cinema_audio_state_v1.newValue);
  }
});

// Initialisation
async function initPopup() {
  populateLanguageSelect();
  appSettings = await getSettings();
  setLanguage(appSettings.language || 'en');
  applyTranslations();
  chrome.runtime.sendMessage({ type: 'CINEMA_AUDIO_GET_STATE' }).then((res) => {
    if (res?.ok && res.state) renderRadioMiniBar(res.state);
  }).catch(() => {});
  const sessionData = await chrome.storage.session?.get('mt_active_filter').catch(() => null);
  if (sessionData?.mt_active_filter) {
    activeFilter = sessionData.mt_active_filter;
  }
  applySettingsToUI();
  await loadSeenReleases();
  customBridgesCache = await loadCustomBridgesMap();
  activityLogCache = await getActivityLog();
  await loadBookmarks();
  maybeShowFirstTimeWelcome();
  await checkFirefoxHostPermissions();
  await detectAndApplySidePanelMode();
  applyTabModeOnInit();
  loadReleaseCacheAndRefresh();
  refreshAuthUI();
  refreshAniListUI();
  refreshMalUI();
  refreshTraktUI();
  chrome.runtime.sendMessage({ type: 'SYNC_NOW' }).then((res) => {
    if (res?.ok && res.pulled > 0) loadBookmarks();
    refreshAuthUI();
  }).catch(() => {});
}

initPopup();