/* ClimaClue: Google Analytics 4 with Google consent mode, and the cookie choice for visitors in Europe (24 Nov 2026).
 *
 * - Analytics cookies are off by default in the EEA, the UK and Switzerland (Google applies the region by IP address) and
 *   on elsewhere. Advertising cookies are off everywhere (no ads yet).
 * - The banner shows only to visitors whose time zone is in Europe and who haven't chosen yet; the choice is kept in
 *   this browser (localStorage) and can be changed from the Privacy page (any element with data-cookie-settings).
 * - Google's script loads after the page has finished loading and the browser is idle, so it never slows the first view.
 * - Nothing loads off climaclue.com (local previews and tests) or inside the embeddable chart.
 */
(function () {
  var ID = 'G-3YBNHQBFFM', KEY = 'climaclue.consent.v1';
  var live = /(^|\.)climaclue\.com$/.test(location.hostname) && !/^\/embed\//.test(location.pathname);
  var EUROPE = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function remember(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  var off = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', region: EUROPE, wait_for_update: 500 });
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  var choice = stored();
  if (choice === 'yes') gtag('consent', 'update', { analytics_storage: 'granted' });
  if (choice === 'no') gtag('consent', 'update', off);
  gtag('js', new Date());
  gtag('config', ID);

  if (live) {
    // Google's script loads on the visitor's first touch, scroll, key or mouse move, or 8 s after the page has loaded,
    // whichever comes first (6 Dec 2026: it was 1.5 s, and its work then landed in the phone's busy start-up).
    // Events from before it loads wait in dataLayer and are sent when it arrives. Trade-off: a visitor who leaves within
    // 8 s without touching the page at all is not counted.
    var loaded = false, ACTS = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
    var go = function () {
      if (loaded) return; loaded = true;
      ACTS.forEach(function (t) { removeEventListener(t, go, true); });
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.appendChild(s);
    };
    ACTS.forEach(function (t) { addEventListener(t, go, { capture: true, passive: true, once: true }); });
    var start = function () { setTimeout(function () { window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : go(); }, 8000); };
    document.readyState === 'complete' ? start() : addEventListener('load', start);
  }

  // ---- Usage events (1 Dec 2026): globe_open, game_play, game_complete, chat_question. Counts only: no question
  // text, names or anything personal is ever sent. The app calls window.ccTrack; the static pages use the click
  // handler below. Each event is also kept in window.__ccEvents so it can be checked without Google (tests, DebugView).
  function pageType(p) {
    p = p || location.pathname;
    var lm = p.match(/^\/(es|pt|fr|de)(\/|$)/), lang = lm ? lm[1] : 'en', q = p.replace(/^\/(es|pt|fr|de)\/?$/, '/climate/').replace(/^\/(es|pt|fr|de)\//, '/').replace(/^\/(clima|climat|klima)\//, '/climate/').replace(/^\/donde-hace-calor\//, '/where-to-go/');
    var t = q === '/' ? 'globe'
      : /^\/climate\/?$/.test(q) ? 'country-index'
      : /^\/climate\/[^/]+\/?$/.test(q) ? 'country'
      : /^\/climate\/[^/]+\/[^/]+\/sea\/?$/.test(q) ? 'sea'
      : /^\/climate\/[^/]+\/[^/]+\/?$/.test(q) ? 'town'
      : /^\/climate\/[^/]+\/[^/]+\/[^/]+\/?$/.test(q) ? 'month'
      : /^\/rankings\//.test(q) ? 'ranking' : /^\/climates\//.test(q) ? 'theme' : /^\/compare\//.test(q) ? 'compare'
      : /^\/where-to-go\//.test(q) ? 'where-to-go' : /^\/climate-type\//.test(q) ? 'climate-type' : /^\/games\//.test(q) ? 'game'
      : /^\/climate-map\//.test(q) ? 'map' : /^\/(climate-)?matchmaker\//.test(q) ? 'matchmaker' : /^\/extremes\//.test(q) ? 'extremes' : 'other';
    return { page_type: t, site_language: lang };
  }
  window.ccPageType = pageType;
  window.ccTrack = function (name, params) {
    var p = {}; params = params || {};
    // GA4 reads event parameters named source/medium/campaign/term/content as where the visit came from: a globe_open
    // with source "homepage" showed up as a new "homepage / (not set)" visit (7 Dec 2026). Never send those names.
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k) && !/^(source|medium|campaign|term|content)$/.test(k)) p[k] = params[k];
    if (!p.page_type) { var pt = pageType(); p.page_type = pt.page_type; p.site_language = pt.site_language; }
    try { (window.__ccEvents = window.__ccEvents || []).push([name, p]); } catch (e) {}
    gtag('event', name, p);
  };
  // globe_open, at most once per page view.
  var globeOpened = false;
  window.ccGlobeOpen = function (source) { if (globeOpened) return; globeOpened = true; window.ccTrack('globe_open', { from: source }); };
  // Static pages: "Open … on the globe" buttons and the explore panel at the foot of every page. They lead to the
  // interactive globe ("/" or "/#…"), so the event goes with the beacon transport (sent even as the page changes).
  if (location.pathname !== '/') addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!(h === '/' || h.indexOf('/#') === 0)) return;
    if (!(a.classList.contains('cta') || a.closest('.explore-band') || a.closest('.hero'))) return;
    if (globeOpened) return; globeOpened = true;
    var pt = pageType();
    try { (window.__ccEvents = window.__ccEvents || []).push(['globe_open', { from: 'button', page_type: pt.page_type, site_language: pt.site_language }]); } catch (err) {}
    gtag('event', 'globe_open', { from: 'button', page_type: pt.page_type, site_language: pt.site_language, transport_type: 'beacon' });
  }, true);

  // Quick-game card on town and month pages: one count per answer (right or wrong), no names.
  addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('pq')) window.ccTrack('teaser_answer', { game_name: 'higher-lower', correct: t.getAttribute('data-right') === '1' });
  });

  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var european = /^Europe\//.test(tz) || /^Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)$/.test(tz) || tz === 'Arctic/Longyearbyen';

  function banner() {
    if (document.getElementById('cc-consent')) return;
    var css = document.createElement('style');
    css.textContent = '#cc-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;max-width:560px;margin:0 auto;background:#11232f;color:#edf2f2;border:1px solid #2c4757;border-radius:12px;padding:14px 16px;font:14px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}'
      + '#cc-consent p{margin:0 0 10px}#cc-consent a{color:#efb875}#cc-consent .cc-b{display:flex;gap:8px;flex-wrap:wrap}'
      + '#cc-consent button{font:inherit;font-weight:600;border-radius:8px;padding:8px 16px;cursor:pointer;border:1px solid #efb875}'
      + '#cc-consent .cc-y{background:#efb875;color:#11232f}#cc-consent .cc-n{background:transparent;color:#efb875}';
    var box = document.createElement('div');
    box.id = 'cc-consent'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Cookie choice');
    box.innerHTML = '<p>May we use Google Analytics cookies to count visits and see which pages are useful? No ads, nothing sold. <a href="/privacy/#analytics">Privacy</a></p>'
      + '<div class="cc-b"><button type="button" class="cc-y">Accept</button><button type="button" class="cc-n">No thanks</button></div>';
    box.querySelector('.cc-y').onclick = function () { remember('yes'); gtag('consent', 'update', { analytics_storage: 'granted' }); box.remove(); };
    box.querySelector('.cc-n').onclick = function () { remember('no'); gtag('consent', 'update', off); box.remove(); };
    document.head.appendChild(css); document.body.appendChild(box);
  }
  function ready(f) { document.body ? f() : addEventListener('DOMContentLoaded', f); }
  if (european && !choice && !/^\/embed\//.test(location.pathname)) ready(banner);
  // "Cookie settings" buttons (Privacy page) reopen the choice anywhere.
  addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-cookie-settings]');
    if (t) { e.preventDefault(); ready(banner); }
  });
})();
