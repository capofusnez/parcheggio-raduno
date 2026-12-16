// © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE.
// Motore delle lingue (solo pagine partecipanti). Lo staff resta in italiano.
(function () {
  var LINGUE = { it: 'Italiano', en: 'English', de: 'Deutsch', es: 'Español' };
  var LOCALE = { it: 'it-IT', en: 'en-GB', de: 'de-DE', es: 'es-ES' };

  function scelta() {
    try { var s = localStorage.getItem('rur-lang'); if (s && LINGUE[s]) return s; } catch (x) {}
    var n = (navigator.language || navigator.userLanguage || 'it').slice(0, 2).toLowerCase();
    return LINGUE[n] ? n : 'en';   // se la lingua del telefono non è tra le nostre, parte in inglese
  }
  var LANG = scelta();

  // dizionario: riempito da i18n-dati.js (RUR_T[lingua][chiave])
  var T = window.RUR_T || {};
  function t(k, vars) {
    var s = (T[LANG] && T[LANG][k]);
    if (s == null) s = (T.it && T.it[k]);
    if (s == null) s = k;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (_, n) { return vars[n] != null ? vars[n] : '{' + n + '}'; });
    return s;
  }

  function applica(root) {
    (root || document).querySelectorAll('[data-t]').forEach(function (el) {
      var v = t(el.getAttribute('data-t'));
      if (el.hasAttribute('data-t-html')) el.innerHTML = v; else el.textContent = v;
    });
    (root || document).querySelectorAll('[data-t-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-t-ph'))); });
    (root || document).querySelectorAll('[data-t-al]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-t-al'))); });
    document.documentElement.lang = LANG;
  }

  // selettore 🌐 in alto a destra (fisso), uguale su tutte le pagine
  function selettore() {
    if (document.getElementById('rurLang')) return;
    var wrap = document.createElement('div'); wrap.id = 'rurLang';
    // a sinistra del pulsante "Aa" (dimensione testo), per non coprirlo
    wrap.style.cssText = 'position:fixed;top:calc(12px + env(safe-area-inset-top));right:calc(max(3vw,10px) + 62px);z-index:80';
    var btn = document.createElement('button'); btn.type = 'button';
    btn.setAttribute('aria-label', 'Lingua / Language');
    btn.style.cssText = 'display:flex;align-items:center;gap:5px;background:rgba(20,20,22,.82);color:#f3efe9;border:1px solid #44434a;border-radius:99px;padding:6px 11px;font:700 14px Barlow,system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(6px)';
    btn.innerHTML = '🌐 <span>' + LANG.toUpperCase() + '</span>';
    var menu = document.createElement('div');
    menu.style.cssText = 'position:absolute;top:44px;right:0;background:#1f1f23;border:1px solid #44434a;border-radius:12px;overflow:hidden;min-width:148px;box-shadow:0 10px 30px #000a;display:none';
    Object.keys(LINGUE).forEach(function (k) {
      var o = document.createElement('button'); o.type = 'button';
      o.textContent = LINGUE[k];
      o.style.cssText = 'display:block;width:100%;text-align:left;background:' + (k === LANG ? '#e3262f' : 'none') + ';color:' + (k === LANG ? '#fff' : '#f3efe9') + ';border:0;padding:12px 14px;font:700 16px Barlow,system-ui,sans-serif;cursor:pointer';
      o.onclick = function () { try { localStorage.setItem('rur-lang', k); } catch (x) {} location.reload(); };
      menu.appendChild(o);
    });
    btn.onclick = function (e) { e.stopPropagation(); menu.style.display = menu.style.display === 'none' ? 'block' : 'none'; };
    document.addEventListener('click', function () { menu.style.display = 'none'; });
    wrap.appendChild(btn); wrap.appendChild(menu); document.body.appendChild(wrap);
  }

  window.RURLang = {
    code: LANG, locale: LOCALE[LANG] || 'it-IT', t: t, applica: applica,
    // data localizzata nella lingua scelta
    data: function (d, opt) { try { return d.toLocaleDateString(LOCALE[LANG] || 'it-IT', opt); } catch (x) { return d.toLocaleDateString('it-IT', opt); } },
    eur: function (n) { try { return (+n || 0).toLocaleString(LOCALE[LANG] || 'it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).replace(/[.,]00/, ''); } catch (x) { return (+n || 0) + ' €'; } }
  };

  function via() { applica(); selettore(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
})();
