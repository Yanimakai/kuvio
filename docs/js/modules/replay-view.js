// Kuvio Studio Web - Kuvio Replay (Annual Wrapped Story Slides + HD 1080x1920 PNG Export)
// Mounted as 3rd tab inside #/affinity -> Kuvio Replay.

import { computeYearlyReplay } from '../../data/affinity-engine.js?v=19';
import { getLang } from '../i18n.js?v=19';

const MONTHS = {
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
};

const COPY = {
  fr: {
    needProfile: 'Charge ton profil ci-dessus (AniList, MAL XML, Kuvio Extension ou JSON) pour générer ton Kuvio Replay annuel !',
    allTime: 'Tout temps',
    title: (y) => (y === 'ALL' ? 'Ton Replay Intégral' : `Ton Replay ${y}`),
    works: 'œuvres vues / lues',
    progress: (isManga) => (isManga ? 'chapitres' : 'épisodes'),
    hours: 'heures',
    days: (d) => `${d} jours complets`,
    slide1Sub: 'Voici tout ce que tu as dévoré sur cette période.',
    slide2Title: 'Ton rythme mois par mois',
    slide2Peak: (m, c) => `Mois record : ${m} (${c} œuvre${c > 1 ? 's' : ''})`,
    slide2Avg: (s) => `Note moyenne : ${s}/10`,
    slide3Title: 'Ta signature de l\'année',
    topGenre: 'Genre #1',
    topStudio: 'Studio #1',
    shareOf: (c, p) => `${c} œuvres (${p} %)`,
    slide4Title: 'Les grands extrêmes',
    best: '🏆 Meilleure découverte',
    worst: '💀 Pire déception',
    niche: '💎 Pépite la plus niche',
    slide5Title: 'Ton Podium Officiel',
    dlStory: 'Télécharger Story (1080×1920)',
    dlWide: 'Télécharger Carte (1200×675)',
    copyTxt: 'Copier pour Discord',
    copied: 'Résumé Kuvio Replay copié !',
    downloaded: 'Image PNG HD téléchargée !',
    prev: '← Précédent',
    next: 'Suivant →',
    noData: 'Aucune œuvre trouvée pour cette année.'
  },
  en: {
    needProfile: 'Load your profile above (AniList, MAL XML, Kuvio Extension or JSON) to generate your annual Kuvio Replay!',
    allTime: 'All-Time',
    title: (y) => (y === 'ALL' ? 'Your All-Time Replay' : `Your ${y} Replay`),
    works: 'works watched / read',
    progress: (isManga) => (isManga ? 'chapters' : 'episodes'),
    hours: 'hours',
    days: (d) => `${d} full days`,
    slide1Sub: 'Everything you tracked during this period, distilled into one studio recap.',
    slide2Title: 'Your month-by-month pace',
    slide2Peak: (m, c) => `Peak month: ${m} (${c} work${c > 1 ? 's' : ''})`,
    slide2Avg: (s) => `Average rating: ${s}/10`,
    slide3Title: 'Your signature of the year',
    topGenre: '#1 Genre',
    topStudio: '#1 Studio',
    shareOf: (c, p) => `${c} works (${p}%)`,
    slide4Title: 'The biggest highs & lows',
    best: '🏆 Best Discovery',
    worst: '💀 Biggest Letdown',
    niche: '💎 Most Niche Gem',
    slide5Title: 'Your Official Podium',
    dlStory: 'Download Story (1080×1920)',
    dlWide: 'Download Card (1200×675)',
    copyTxt: 'Copy for Discord',
    copied: 'Kuvio Replay summary copied!',
    downloaded: 'HD PNG downloaded!',
    prev: '← Previous',
    next: 'Next →',
    noData: 'No works found for this year.'
  }
};

function rp(key, ...args) {
  const dict = COPY[getLang()] || COPY.en;
  const v = dict[key];
  return typeof v === 'function' ? v(...args) : v ?? key;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function downloadReplayPng(profile, data, format = 'story') {
  const isStory = format === 'story';
  const W = isStory ? 1080 : 1200;
  const H = isStory ? 1920 : 675;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const loc = getLang() === 'fr' ? 'fr-FR' : 'en-US';
  const mLabels = MONTHS[getLang()] || MONTHS.en;
  const yLbl = data.year === 'ALL' ? rp('allTime') : String(data.year);

  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, W, H);
  const g1 = ctx.createRadialGradient(W * 0.5, H * 0.12, 30, W * 0.5, H * 0.12, W * 0.85);
  g1.addColorStop(0, 'rgba(245, 184, 65, 0.25)');
  g1.addColorStop(1, 'rgba(11, 12, 16, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(245, 184, 65, 0.38)';
  ctx.lineWidth = isStory ? 3 : 2;
  roundRect(ctx, isStory ? 44 : 26, isStory ? 44 : 26, W - (isStory ? 88 : 52), H - (isStory ? 88 : 52), 34);
  ctx.stroke();

  if (isStory) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5b841';
    ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(`KUVIO REPLAY · ${yLbl.toUpperCase()}`, W / 2, 150);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(profile.name.slice(0, 18), W / 2, 240);

    ctx.fillStyle = '#f5b841';
    ctx.font = '800 176px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(data.count.toLocaleString(loc), W / 2, 440);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '700 34px Inter, sans-serif';
    ctx.fillText(rp('works').toUpperCase(), W / 2, 496);

    // 2x2 stat cards
    const isManga = profile.mediaType === 'MANGA';
    const cards = [
      { l: rp('progress', isManga), v: data.totalProgress.toLocaleString(loc) },
      { l: rp('hours'), v: `${data.totalHours.toLocaleString(loc)}h` },
      { l: rp('topGenre'), v: data.topGenre?.name || '-' },
      { l: rp('topStudio'), v: (data.topStudio?.name || '-').slice(0, 14) }
    ];
    ctx.textAlign = 'left';
    cards.forEach((kd, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 96 + col * 462;
      const y = 570 + row * 190;
      ctx.fillStyle = '#131621';
      roundRect(ctx, x, y, 426, 160, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#8b95a9';
      ctx.font = '700 22px Inter, sans-serif';
      ctx.fillText(kd.l.toUpperCase(), x + 32, y + 54);
      ctx.fillStyle = idx >= 2 ? '#f5b841' : '#ffffff';
      ctx.font = '800 44px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(kd.v, x + 32, y + 122);
    });

    // Peak month + avg
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a1a8b8';
    ctx.font = '700 28px Inter, sans-serif';
    if (data.peakMonthCount > 0) {
      ctx.fillText(rp('slide2Peak', mLabels[data.peakMonthIdx], data.peakMonthCount), W / 2, 1020);
    }
    if (data.avgScore > 0) {
      ctx.fillStyle = '#fcd34d';
      ctx.font = '800 32px Inter, sans-serif';
      ctx.fillText(rp('slide2Avg', data.avgScore), W / 2, 1072);
    }

    // Top 3 podium
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5b841';
    ctx.font = '800 26px Inter, sans-serif';
    ctx.fillText(rp('slide5Title').toUpperCase(), 96, 1180);
    const medals = ['#1', '#2', '#3'];
    data.top3.forEach((it, idx) => {
      const y = 1216 + idx * 136;
      ctx.fillStyle = '#151824';
      roundRect(ctx, 96, y, 888, 114, 20);
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? 'rgba(245,184,65,0.55)' : 'rgba(255,255,255,0.09)';
      ctx.stroke();
      ctx.fillStyle = idx === 0 ? '#f5b841' : '#8b95a9';
      ctx.font = '800 42px "JetBrains Mono", monospace';
      ctx.fillText(medals[idx], 130, y + 72);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 34px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(it.title.slice(0, 28), 220, y + 70);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fcd34d';
      ctx.font = '800 34px "JetBrains Mono", monospace';
      ctx.fillText(`${it.userScore}/10`, 950, y + 70);
      ctx.textAlign = 'left';
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6f7990';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText('yanimakai.github.io/kuvio/#/affinity', W / 2, 1810);
  } else {
    ctx.fillStyle = '#f5b841';
    ctx.font = '800 20px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(`KUVIO REPLAY · ${yLbl.toUpperCase()}`, 68, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 48px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(`${profile.name.slice(0, 20)}`, 68, 148);
    ctx.fillStyle = '#a1a8b8';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(`${data.count} ${rp('works')} · ${data.totalHours.toLocaleString(loc)}h · ${data.avgScore ? `${data.avgScore}/10` : ''}`, 68, 190);

    const kpis = [
      { l: rp('topGenre'), v: data.topGenre?.name || '-' },
      { l: rp('topStudio'), v: (data.topStudio?.name || '-').slice(0, 16) },
      { l: rp('best').replace(/^[^\w#]+/, ''), v: (data.bestDiscovery?.title || '-').slice(0, 20) }
    ];
    kpis.forEach((k, i) => {
      const x = 68 + i * 362;
      ctx.fillStyle = '#131621';
      roundRect(ctx, x, 232, 342, 126, 16);
      ctx.fill();
      ctx.fillStyle = '#8b95a9';
      ctx.font = '700 14px Inter, sans-serif';
      ctx.fillText(k.l.toUpperCase(), x + 22, 270);
      ctx.fillStyle = i === 0 ? '#f5b841' : '#ffffff';
      ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(k.v, x + 22, 322);
    });

    ctx.fillStyle = '#f5b841';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(rp('slide5Title').toUpperCase(), 68, 412);
    data.top3.forEach((it, idx) => {
      const x = 68 + idx * 362;
      ctx.fillStyle = '#151824';
      roundRect(ctx, x, 432, 342, 120, 16);
      ctx.fill();
      ctx.fillStyle = '#f5b841';
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.fillText(`#${idx + 1} · ${it.userScore}/10`, x + 20, 474);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 21px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(it.title.slice(0, 24), x + 20, 518);
    });

    ctx.fillStyle = '#6f7990';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('yanimakai.github.io/kuvio/#/affinity', 68, 620);
  }

  const a = document.createElement('a');
  a.download = `kuvio-replay-${yLbl.toLowerCase()}-${format}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}

export function createReplayController(showToast) {
  let hostEl = null;
  let profileRef = null;
  let selectedYear = null;
  let slideIdx = 0;

  function renderSlideBody(data, profile) {
    const loc = getLang() === 'fr' ? 'fr-FR' : 'en-US';
    const mLabels = MONTHS[getLang()] || MONTHS.en;
    const isManga = profile.mediaType === 'MANGA';

    if (slideIdx === 0) {
      return `
        <span class="kicker"><span class="kicker-dot"></span>${esc(profile.name)} · ${data.year === 'ALL' ? rp('allTime') : data.year}</span>
        <h2 class="replay-h2">${rp('title', data.year)}</h2>
        <div class="replay-giant">${data.count.toLocaleString(loc)}</div>
        <div class="replay-giant-lbl">${rp('works')}</div>
        <div class="replay-mini-kpis">
          <div><strong>${data.totalProgress.toLocaleString(loc)}</strong><span>${rp('progress', isManga)}</span></div>
          <div><strong>${data.totalHours.toLocaleString(loc)}h</strong><span>${rp('days', data.totalDays)}</span></div>
          ${data.avgScore ? `<div><strong>${data.avgScore}/10</strong><span>Avg</span></div>` : ''}
        </div>
        <p class="replay-sub">${rp('slide1Sub')}</p>
      `;
    }

    if (slideIdx === 1) {
      const maxM = Math.max(1, ...data.monthlyCounts);
      return `
        <span class="kicker"><span class="kicker-dot"></span>02 / 05</span>
        <h2 class="replay-h2">${rp('slide2Title')}</h2>
        <div class="replay-months">
          ${data.monthlyCounts.map((c, i) => `
            <div class="replay-m-col ${i === data.peakMonthIdx && c > 0 ? 'peak' : ''}">
              <span class="replay-m-num">${c || ''}</span>
              <div class="replay-m-track"><div class="replay-m-bar" style="height:${c ? Math.max(10, Math.round((c / maxM) * 100)) : 4}%"></div></div>
              <span class="replay-m-lbl">${mLabels[i]}</span>
            </div>
          `).join('')}
        </div>
        <div style="margin-top:20px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
          ${data.peakMonthCount > 0 ? `<span class="badge badge-amber" style="font-size:0.86rem;padding:7px 14px;">🔥 ${rp('slide2Peak', mLabels[data.peakMonthIdx], data.peakMonthCount)}</span>` : ''}
          ${data.avgScore > 0 ? `<span class="badge" style="font-size:0.86rem;padding:7px 14px;">⭐ ${rp('slide2Avg', data.avgScore)}</span>` : ''}
        </div>
      `;
    }

    if (slideIdx === 2) {
      return `
        <span class="kicker"><span class="kicker-dot"></span>03 / 05</span>
        <h2 class="replay-h2">${rp('slide3Title')}</h2>
        <div class="replay-sig-grid">
          <div class="replay-sig-card">
            <span class="dna-kpi-lbl">${rp('topGenre')}</span>
            <div class="replay-sig-val">${esc(data.topGenre?.name || '-')}</div>
            ${data.topGenre ? `<div class="dna-kpi-sub">${rp('shareOf', data.topGenre.count, data.topGenre.pct)}</div>` : ''}
          </div>
          <div class="replay-sig-card">
            <span class="dna-kpi-lbl">${rp('topStudio')}</span>
            <div class="replay-sig-val">${esc(data.topStudio?.name || '-')}</div>
            ${data.topStudio ? `<div class="dna-kpi-sub">${rp('shareOf', data.topStudio.count, data.topStudio.pct)}</div>` : ''}
          </div>
        </div>
      `;
    }

    if (slideIdx === 3) {
      const card = (lbl, item, sub) => item ? `
        <div class="replay-ext-card">
          <div class="replay-ext-poster" style="background:${item.color || '#1e293b'}">
            ${item.coverUrl ? `<img src="${item.coverUrl}" alt="" />` : esc(item.title.slice(0, 2).toUpperCase())}
          </div>
          <div style="font-size:0.74rem;font-weight:800;color:var(--amber-300);text-transform:uppercase;letter-spacing:0.06em;">${lbl}</div>
          <div style="font-weight:800;font-size:0.96rem;margin-top:4px;line-height:1.25;">${esc(item.title)}</div>
          <div style="font-family:var(--font-mono);font-size:0.8rem;color:var(--text-secondary);margin-top:3px;">${sub}</div>
        </div>
      ` : '';
      return `
        <span class="kicker"><span class="kicker-dot"></span>04 / 05</span>
        <h2 class="replay-h2">${rp('slide4Title')}</h2>
        <div class="replay-ext-grid">
          ${card(rp('best'), data.bestDiscovery, data.bestDiscovery ? `⭐ ${data.bestDiscovery.userScore}/10` : '')}
          ${card(rp('worst'), data.biggestLetdown, data.biggestLetdown ? `⭐ ${data.biggestLetdown.userScore}/10` : '')}
          ${card(rp('niche'), data.mostNiche, data.mostNiche ? `${(data.mostNiche.popularity || 0).toLocaleString(loc)} fans` : '')}
        </div>
      `;
    }

    return `
      <span class="kicker"><span class="kicker-dot"></span>05 / 05</span>
      <h2 class="replay-h2">${rp('slide5Title')}</h2>
      <div class="replay-podium-list">
        ${data.top3.map((it, i) => `
          <div class="replay-podium-row ${i === 0 ? 'gold' : ''}">
            <span class="replay-podium-rank">#${i + 1}</span>
            <div class="rec-mini-poster" style="background:${it.color || '#1e293b'}">
              ${it.coverUrl ? `<img src="${it.coverUrl}" alt="" />` : ''}
            </div>
            <div style="flex:1;min-width:0;text-align:left;">
              <div style="font-weight:800;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.title)}</div>
              <div style="font-size:0.76rem;color:var(--text-muted);">${(it.genres || []).slice(0, 2).join(' · ')}</div>
            </div>
            <strong style="font-family:var(--font-mono);color:var(--amber-300);font-size:1.05rem;">${it.userScore}/10</strong>
          </div>
        `).join('')}
      </div>
      <div style="margin-top:22px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
        <button type="button" class="btn btn-amber-solid btn-sm" data-rp-dl="story">📱 ${rp('dlStory')}</button>
        <button type="button" class="btn btn-surface btn-sm" data-rp-dl="wide">🖼️ ${rp('dlWide')}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-rp-copy>📋 ${rp('copyTxt')}</button>
      </div>
    `;
  }

  function render() {
    if (!hostEl) return;
    if (!profileRef) {
      hostEl.innerHTML = `<div class="match-center-card"><p>${rp('needProfile')}</p></div>`;
      return;
    }

    const data = computeYearlyReplay(profileRef, selectedYear);
    if (!data.count) {
      hostEl.innerHTML = `<div class="match-center-card"><p>${rp('noData')}</p></div>`;
      return;
    }

    const yearPills = [...data.availableYears.slice(0, 5), 'ALL'];

    hostEl.innerHTML = `
      <div class="replay-wrap">
        <div class="replay-years">
          ${yearPills.map((y) => `
            <button type="button" class="match-chip ${String(data.year) === String(y) ? 'active' : ''}" data-rp-year="${y}">
              ${y === 'ALL' ? rp('allTime') : y}
            </button>
          `).join('')}
        </div>

        <div class="replay-stage spotlight-card">
          <div class="replay-bars">
            ${Array.from({ length: 5 }, (_, i) => `
              <button type="button" class="replay-bar ${i <= slideIdx ? 'done' : ''} ${i === slideIdx ? 'active' : ''}" data-rp-slide="${i}" aria-label="Slide ${i + 1}"></button>
            `).join('')}
          </div>

          <div class="replay-body">
            ${renderSlideBody(data, profileRef)}
          </div>

          <div class="replay-nav">
            <button type="button" class="btn btn-surface btn-sm" data-rp-prev ${slideIdx === 0 ? 'disabled' : ''}>${rp('prev')}</button>
            <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${slideIdx + 1} / 5</span>
            <button type="button" class="btn btn-amber btn-sm" data-rp-next ${slideIdx === 4 ? 'disabled' : ''}>${rp('next')}</button>
          </div>
        </div>
      </div>
    `;
  }

  function onClick(e) {
    if (!hostEl || !profileRef) return;
    const yBtn = e.target.closest('[data-rp-year]');
    if (yBtn) {
      selectedYear = yBtn.getAttribute('data-rp-year');
      slideIdx = 0;
      render();
      return;
    }
    const sBtn = e.target.closest('[data-rp-slide]');
    if (sBtn) { slideIdx = Number(sBtn.getAttribute('data-rp-slide')) || 0; render(); return; }
    if (e.target.closest('[data-rp-prev]') && slideIdx > 0) { slideIdx -= 1; render(); return; }
    if (e.target.closest('[data-rp-next]') && slideIdx < 4) { slideIdx += 1; render(); return; }
    const dlBtn = e.target.closest('[data-rp-dl]');
    if (dlBtn) {
      const data = computeYearlyReplay(profileRef, selectedYear);
      downloadReplayPng(profileRef, data, dlBtn.getAttribute('data-rp-dl'));
      showToast(rp('downloaded'));
      return;
    }
    if (e.target.closest('[data-rp-copy]')) {
      const data = computeYearlyReplay(profileRef, selectedYear);
      const yLbl = data.year === 'ALL' ? rp('allTime') : data.year;
      const lines = [
        `✨ Kuvio Replay ${yLbl} · ${profileRef.name}`,
        `📊 ${data.count} ${rp('works')} · ${data.totalHours}h${data.avgScore ? ` · ⭐ ${data.avgScore}/10` : ''}`,
        data.topGenre ? `🎭 ${rp('topGenre')}: ${data.topGenre.name} (${data.topGenre.pct}%)` : '',
        data.topStudio ? `🎬 ${rp('topStudio')}: ${data.topStudio.name}` : '',
        ...data.top3.map((it, i) => `${['🥇', '🥈', '🥉'][i]} ${it.title} (${it.userScore}/10)`),
        'https://yanimakai.github.io/kuvio/#/affinity?tab=replay'
      ].filter(Boolean);
      navigator.clipboard?.writeText(lines.join('\n')).then(() => showToast(rp('copied'))).catch(() => showToast(rp('copied')));
    }
  }

  return {
    mount(el, profile) {
      if (profileRef !== profile) {
        profileRef = profile;
        selectedYear = null;
        slideIdx = 0;
      }
      if (hostEl !== el) {
        if (hostEl) hostEl.removeEventListener('click', onClick);
        hostEl = el;
        hostEl.addEventListener('click', onClick);
      }
      render();
    },
    rerender() {
      if (hostEl && hostEl.isConnected) render();
    }
  };
}
