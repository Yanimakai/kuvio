import { getSettings, saveSettings } from '../shared/storage.js';
import { applyTranslations, LANGUAGES, setLanguage } from '../shared/i18n.js';

const langSelect = document.getElementById('welcome-lang');
const catContainer = document.getElementById('welcome-categories');
const btnStart = document.getElementById('btn-start');

const WELCOME_COPY = {
  en: {
    lang: 'Language:',
    title: 'Welcome to Manga Tracker',
    subtitle: 'Track your reading automatically across all your favorite sites — 100% local, zero account required.',
    s1Title: 'Pin the extension',
    s1Desc: 'Click the <strong>puzzle icon 🧩</strong> at the top-right of Chrome, then click the <strong>pin 📌</strong> next to Manga Tracker to keep it one click away.',
    s2Title: 'Read as usual',
    s2Desc: 'Open any chapter on your favorite scan site. Your progress is saved automatically, and a floating button lets you <strong>continue right where you left off</strong>.',
    s3Title: 'Auto-Scroll, Stats & Tier List',
    s3Desc: 'Press <strong>Alt + S</strong> for hands-free auto-scroll. Rate your reads out of 10 to generate shareable <strong>Tier Lists</strong> and <strong>Stats cards</strong> in PNG.',
    catTitle: 'What do you read?',
    catHint: 'You can change this anytime in Settings.',
    cta: 'Get Started',
  },
  fr: {
    lang: 'Langue :',
    title: 'Bienvenue sur Manga Tracker',
    subtitle: 'Suis ta lecture automatiquement sur tous tes sites préférés — 100 % local, sans aucun compte requis.',
    s1Title: "Épingle l'extension",
    s1Desc: "Clique sur l'icône <strong>puzzle 🧩</strong> en haut à droite de Chrome, puis sur l'<strong>épingle 📌</strong> à côté de Manga Tracker pour l'avoir sous la main.",
    s2Title: 'Lis comme d’habitude',
    s2Desc: 'Ouvre un chapitre sur ton site habituel. Ta progression est sauvée automatiquement, avec un bouton flottant pour <strong>reprendre exactement où tu t’es arrêté</strong>.',
    s3Title: 'Auto-Scroll, Stats & Tier List',
    s3Desc: 'Appuie sur <strong>Alt + S</strong> pour activer le défilement automatique. Note tes lectures sur 10 pour générer ta <strong>Tier List</strong> et ta <strong>carte de Stats</strong> en PNG.',
    catTitle: 'Qu’est-ce que tu lis ?',
    catHint: 'Tu pourras modifier ce choix à tout moment dans les Paramètres.',
    cta: 'C’est parti !',
  },
};

function renderWelcomeCopy(langCode) {
  const copy = WELCOME_COPY[langCode] || WELCOME_COPY.en;
  document.getElementById('lbl-lang').textContent = copy.lang;
  document.getElementById('w-title').textContent = copy.title;
  document.getElementById('w-subtitle').textContent = copy.subtitle;
  document.getElementById('w-step1-title').textContent = copy.s1Title;
  document.getElementById('w-step1-desc').innerHTML = copy.s1Desc;
  document.getElementById('w-step2-title').textContent = copy.s2Title;
  document.getElementById('w-step2-desc').innerHTML = copy.s2Desc;
  document.getElementById('w-step3-title').textContent = copy.s3Title;
  document.getElementById('w-step3-desc').innerHTML = copy.s3Desc;
  document.getElementById('w-cat-title').textContent = copy.catTitle;
  document.getElementById('w-cat-hint').textContent = copy.catHint;
  btnStart.textContent = copy.cta;
}

async function init() {
  langSelect.replaceChildren();
  for (const lang of LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = lang.code;
    opt.textContent = lang.label;
    langSelect.appendChild(opt);
  }

  const settings = await getSettings();
  const currentLang = settings.language || 'en';
  langSelect.value = currentLang;
  setLanguage(currentLang);
  applyTranslations();
  renderWelcomeCopy(currentLang);

  const enabled = settings.enabledCategories || ['manga', 'manhwa', 'manhua', 'other'];
  catContainer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.checked = enabled.includes(cb.value);
  });
}

langSelect.addEventListener('change', async () => {
  const nextLang = langSelect.value;
  await saveSettings({ language: nextLang });
  setLanguage(nextLang);
  applyTranslations();
  renderWelcomeCopy(nextLang);
});

catContainer.addEventListener('change', async () => {
  const checked = Array.from(
    catContainer.querySelectorAll('input[type="checkbox"]:checked')
  ).map((cb) => cb.value);

  if (checked.length === 0) {
    const first = catContainer.querySelector('input[type="checkbox"]');
    if (first) first.checked = true;
    return;
  }

  await saveSettings({ enabledCategories: checked });
});

btnStart.addEventListener('click', () => {
  window.close();
});

init();