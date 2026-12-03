/* Statistiques Her Process (PostHog, serveurs européens).
   - Sans accord : comptage des visites sans cookie ni identifiant conservé, pas d'enregistrement de visite.
   - Avec accord : visites reconnues d'une page à l'autre + enregistrements de visites (champs du questionnaire masqués).
   - hpTrack('nom_evenement', {…}) envoie un événement personnalisé. */
(function () {
  var KEY = 'phc_oQhSVGbUCe73oxUZdNYGCLzkvxz85DUfrJozaqM5AM7Q';
  var CONSENT = 'hp_consent'; // 'yes' | 'no'
  var choice = null;
  try { choice = localStorage.getItem(CONSENT); } catch (e) {}

  window.hpTrack = function (event, props) {
    if (window.posthog && window.posthog.__loaded) window.posthog.capture(event, props || {});
  };

  function accept() {
    try { localStorage.setItem(CONSENT, 'yes'); } catch (e) {}
    if (window.posthog && window.posthog.__loaded) {
      window.posthog.set_config({ persistence: 'localStorage+cookie' });
      window.posthog.startSessionRecording();
      window.posthog.capture('consent_given');
    }
  }
  function refuse() {
    try { localStorage.setItem(CONSENT, 'no'); } catch (e) {}
    hpTrack('consent_refused');
  }

  var s = document.createElement('script');
  s.src = 'https://eu-assets.i.posthog.com/static/array.js';
  s.async = true;
  s.onload = function () {
    window.posthog.init(KEY, {
      api_host: 'https://eu.i.posthog.com',
      defaults: '2026-08-30',
      person_profiles: 'identified_only',
      persistence: choice === 'yes' ? 'localStorage+cookie' : 'memory',
      disable_session_recording: choice !== 'yes',
      session_recording: { maskAllInputs: true, maskTextSelector: '[data-ph-mask]' },
      respect_dnt: false
    });
  };
  document.head.appendChild(s);

  if (choice) return;
  function banner() {
    var css = document.createElement('style');
    css.textContent =
      '.hp-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:520px;margin:0 auto;background:#3E070C;color:#F7F1EA;border-radius:16px;padding:14px 16px;font:14px/1.45 Figtree,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}' +
      '.hp-consent p{margin:0;flex:1 1 220px}' +
      '.hp-consent div{display:flex;gap:8px}' +
      '.hp-consent button{font:600 14px Figtree,system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer;min-height:40px}' +
      '.hp-consent .ok{background:#F7F1EA;color:#3E070C;border:0}' +
      '.hp-consent .no{background:transparent;color:#F7F1EA;border:1.5px solid rgba(247,241,234,.5)}';
    document.head.appendChild(css);
    var box = document.createElement('div');
    box.className = 'hp-consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookies');
    box.innerHTML = '<p>J’utilise des statistiques pour améliorer le site. Tu acceptes les cookies de mesure ?</p>' +
      '<div><button type="button" class="no">Refuser</button><button type="button" class="ok">Accepter</button></div>';
    box.querySelector('.ok').addEventListener('click', function () { accept(); box.remove(); });
    box.querySelector('.no').addEventListener('click', function () { refuse(); box.remove(); });
    document.body.appendChild(box);
  }
  if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
})();
