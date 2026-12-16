# Privacy Policy — Kuvio

*Last updated: December 2026*

**Kuvio** is a browser extension designed to automatically track and organize your reading and watching progress (manga, webtoons, anime, movies, TV series, books, comics, and YouTube playlists). Your privacy is a core principle of Kuvio.

---

## 1. Local-First Storage
By default, **all your data stays strictly on your device** inside your browser's local storage (`chrome.storage.local` / `chrome.storage.session`):
- Bookmarks (titles, chapters/episodes, URLs, scroll positions, video timestamps, personal ratings, reviews, pins, folders, and custom cover images).
- Reading and watching activity logs (used solely to compute your local statistics and streaks).
- Extension preferences (language, theme, enabled categories, Cinema Mode, and Auto-Scroll settings).

Kuvio does **not** require an account, contains **no advertisements**, and uses **no third-party analytics or tracking scripts**.

## 2. How Page Content Is Used
To detect chapters, episodes, movies, or playlists and offer features such as exact scroll/timestamp resume, Auto-Scroll, and Cinema Mode, Kuvio reads the title, URL, and basic layout structure of the pages you visit.
- This analysis runs **locally inside your browser**.
- Your browsing history is **never** collected, sold, or sent to any analytics server.

## 3. Public Metadata & Media Services
When an item is detected or when you open the Release Calendar, Adaptation Bridge, or Cover lookup, Kuvio may query public APIs strictly with the **title or media ID** of that work to fetch official artwork, airing dates, or adaptation details:
- **AniList** (`graphql.anilist.co`) — manga, light novel, and anime metadata & release schedules.
- **TVMaze** (`api.tvmaze.com`) — TV series metadata & airing schedules.
- **IMDb Public Suggestions** (`v3.sg.media-imdb.com`, `m.media-amazon.com`) — official movie posters.
- **Open Library** (`openlibrary.org`, `covers.openlibrary.org`) — official book covers.

When you manually enable the optional **Cinema Mode Reading Radio**, your browser connects directly to public, ad-free HTTPS audio streams (SomaFM, Radio France, Nightride FM, Rainwave, Radio Swiss Classic, Nightwave Plaza) solely to play audio.

## 4. Optional Account & External Tracker Sync
You may optionally connect external services from **Settings → Sync**:
- **AniList, MyAnimeList, or Trakt**: uses OAuth 2.0 authentication (`chrome.identity`) strictly to import/sync your library progress at your request. Access tokens are stored locally in your browser.
- **Optional Cloud Sync (Supabase)**: if you voluntarily create an account, your bookmarks and settings are synchronized to your private account so you can restore them across devices.

None of these services are active unless you explicitly opt in.

## 5. Data Sharing & Sale
Kuvio **never** sells, rents, or shares your personal data with third parties, data brokers, or advertising networks.

## 6. Your Control & Deletion
- You can export your entire library to JSON or delete all local bookmarks at any time from **Settings → General**.
- You can disconnect AniList, MyAnimeList, Trakt, or Cloud Sync at any time from **Settings → Sync**.
- Uninstalling the extension removes all locally stored extension data.

## 7. Contact
For any privacy question or request, please open an issue on the project repository:
https://github.com/Yanimakai/manga-tracker

---

# Politique de confidentialité — Kuvio (Français)

*Dernière mise à jour : décembre 2026*

**Kuvio** est une extension navigateur permettant de suivre et organiser automatiquement ta progression de lecture et de visionnage (mangas, webtoons, animés, films, séries, livres, BD et playlists YouTube).

## 1. Stockage local par défaut
Par défaut, **toutes tes données restent sur ton appareil** dans le stockage local du navigateur (`chrome.storage.local` / `chrome.storage.session`) : favoris, chapitres/épisodes, positions de scroll et timecodes vidéo, notes, avis, épingles, dossiers, couvertures personnalisées, statistiques d'activité et préférences.

Aucun compte n'est requis, l'extension ne contient **aucune publicité** et n'intègre **aucun outil de pistage ou d'analytique**.

## 2. Lecture des pages visitées
Pour détecter les chapitres, épisodes, films ou playlists et activer la reprise au pixel/à la seconde, l'Auto-Scroll et le Mode Cinéma, Kuvio analyse le titre, l'URL et la structure basique des pages consultées **uniquement en local dans ton navigateur**. Ton historique de navigation n'est jamais collecté ni revendu.

## 3. Métadonnées publiques & Radio lecture
Pour récupérer les couvertures officielles, l'agenda des sorties ou le pont Animé → Manga/LN, Kuvio envoie uniquement le **titre ou l'identifiant** de l'œuvre aux API publiques concernées (**AniList**, **TVMaze**, **IMDb**, **Open Library**).
Lorsque tu lances manuellement une station radio sans pub dans le Mode Cinéma, le navigateur lit directement le flux audio HTTPS public sélectionné.

## 4. Synchronisations optionnelles
Depuis **Paramètres → Synchro**, tu peux choisir de connecter **AniList**, **MyAnimeList**, **Trakt** (via OAuth 2.0) ou un **compte Cloud optionnel (Supabase)** afin d'importer ou sauvegarder ta bibliothèque. Rien n'est envoyé tant que tu n'actives pas explicitement ces options.

## 5. Aucune revente de données
Kuvio ne vend, ne loue et ne partage aucune donnée personnelle à des tiers ou à des régies publicitaires.

## 6. Contrôle & suppression
Tu peux exporter tes données en JSON, délier tes trackers ou supprimer l'intégralité de tes favoris à tout moment depuis les **Paramètres**. Désinstaller l'extension supprime toutes les données locales associées.

## 7. Contact
Pour toute question relative à la confidentialité : https://github.com/Yanimakai/manga-tracker
