/* Español: a 🌐 button (any element with data-lang-toggle) turns Google's page translator on or off.
   The choice is a cookie (googtrans), so it stays on for the exam and the study guide on this device.
   Changing it reloads the page, so the exam only offers it before a student starts.
   Numbers stay the same; code, keys and calculator buttons are not translated. */
(function () {
  "use strict";
  const ES = /(^|;\s*)googtrans=\/en\/es(;|$)/.test(document.cookie);
  function set(es) {
    const host = location.hostname, parts = host.split("."), base = parts.length > 1 ? "." + parts.slice(-2).join(".") : host;
    const kill = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
    [";path=/", `;path=/;domain=${host}`, `;path=/;domain=.${host}`, `;path=/;domain=${base}`].forEach((d) => (document.cookie = `googtrans=;${kill}${d}`));
    if (es) { document.cookie = "googtrans=/en/es;path=/"; document.cookie = `googtrans=/en/es;path=/;domain=${host}`; }
    location.reload();
  }
  window.QLSLang = { es: ES, set };
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-lang-toggle]"); if (b) set(!ES); });
  function label() {
    document.querySelectorAll("[data-lang-toggle]").forEach((b) => { b.textContent = ES ? "🌐 English" : "🌐 Español"; b.setAttribute("translate", "no"); b.classList.add("notranslate"); });
    document.querySelectorAll("[data-lang-note]").forEach((n) => { n.setAttribute("translate", "no"); n.classList.add("notranslate"); n.textContent = ES ? "Traducción automática de Google: puede tener errores. Los números no cambian." : ""; });
    document.querySelectorAll("code, kbd, .calc-panel, .calc-keys").forEach((el) => el.setAttribute("translate", "no"));
    // student privacy (Illinois SOPPA): the printout (it has the student ID) and save codes are never sent to Google Translate
    document.querySelectorAll("#printSheet, textarea, input").forEach((el) => { el.setAttribute("translate", "no"); el.classList.add("notranslate"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", label); else label();
  if (!ES) return;
  document.documentElement.lang = "es";
  const css = document.createElement("style");
  css.textContent = ".goog-te-banner-frame,.skiptranslate>iframe,#goog-gt-tt,.goog-te-balloon-frame,.goog-tooltip,#gtHolder{display:none!important}body{top:0!important;position:static!important}.goog-text-highlight{background:none!important;box-shadow:none!important}";
  document.head.appendChild(css);
  window.googleTranslateElementInit = function () {
    try { new window.google.translate.TranslateElement({ pageLanguage: "en", includedLanguages: "es", autoDisplay: false }, "gtHolder"); } catch (e) { /* translator not reachable */ }
  };
  const go = () => {
    const holder = document.createElement("div"); holder.id = "gtHolder"; document.body.appendChild(holder);
    const sc = document.createElement("script"); sc.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"; sc.async = true; document.body.appendChild(sc);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
