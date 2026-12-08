// Browser locale loader — defaults to zh-CN (PolariScope default), supports ?lang=en.
(() => {
  const requested = new URLSearchParams(location.search).get('lang');
  const lang = requested === 'en' ? 'en' : 'zh-CN';
  document.documentElement.lang = lang;

  window.GAI18n = fetch(new URL(`i18n/${lang}.json`, document.currentScript.src))
    .then((response) => {
      if (!response.ok) throw new Error(`Cannot load locale ${lang}: HTTP ${response.status}`);
      return response.json();
    })
    .then((table) => {
      function t(key, vars = {}) {
        if (!Object.hasOwn(table, key)) return key;
        return table[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? `{${name}}`));
      }
      function applyDom() {
        for (const el of document.querySelectorAll('[data-i18n]')) {
          el.textContent = t(el.dataset.i18n);
        }
        for (const el of document.querySelectorAll('[data-i18n-label]')) {
          el.setAttribute('aria-label', t(el.dataset.i18nLabel));
        }
      }
      applyDom();
      t.lang = lang;
      t.applyDom = applyDom;
      return t;
    });
})();
