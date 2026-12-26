// Kuvio Studio Web - Centralized Store & External Links Config
// Update chromeStore and firefoxStore as soon as store reviews are approved.
export const KUVIO_CONFIG = {
  version: '1.3.3',
  links: {
    chromeStore: 'https://chromewebstore.google.com/detail/apkkickolefmcojahompepmfmnoiidej',
    firefoxStore: 'https://addons.mozilla.org/firefox/addon/kuvio/',
    github: 'https://github.com/Yanimakai/kuvio',
    issues: 'https://github.com/Yanimakai/kuvio/issues',
    privacy: 'https://github.com/Yanimakai/kuvio/blob/main/PRIVACY.md',
    license: 'https://github.com/Yanimakai/kuvio/blob/main/LICENSE',
    kofi: 'https://ko-fi.com/kuvio'
  }
};

export function detectBrowser() {
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isFirefox = /Firefox|FxiOS/i.test(ua);
  const isEdge = /Edg\//i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/i.test(ua);

  if (isFirefox) {
    return { family: 'firefox', label: isAndroid ? 'Firefox Android' : 'Firefox', isAndroid };
  }
  if (isEdge) {
    return { family: 'chrome', label: 'Edge / Chrome', isAndroid };
  }
  if (isSafari) {
    return { family: 'chrome', label: 'Chrome / Firefox', isAndroid: false };
  }
  return { family: 'chrome', label: 'Chrome / Edge / Brave', isAndroid };
}
