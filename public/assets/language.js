(() => {
  const KEY = 'glassly.lang';
  const L = [['tr','Türkçe'],['en','English'],['de','Deutsch'],['es','Español'],['fr','Français'],['it','Italiano'],['pt','Português'],['ru','Русский'],['uk','Українська'],['pl','Polski'],['nl','Nederlands'],['sv','Svenska'],['cs','Čeština'],['ro','Română'],['hu','Magyar'],['el','Ελληνικά'],['az','Azərbaycanca'],['ar','العربية'],['fa','فارسی'],['he','עברית'],['hi','हिन्दी'],['bn','বাংলা'],['id','Bahasa Indonesia'],['ms','Bahasa Melayu'],['vi','Tiếng Việt'],['th','ไทย'],['ja','日本語'],['ko','한국어'],['zh-CN','简体中文'],['zh-TW','繁體中文']];
  const STATIC = document.documentElement.dataset.static || '';
  // Ülke koduna göre varsayılan dil (konum, sunucudan IP ile alınır; izin istemez)
  const C = { TR:'tr', CY:'tr', AZ:'az', DE:'de', AT:'de', CH:'de', LI:'de', ES:'es', MX:'es', AR:'es', CO:'es', CL:'es', PE:'es', VE:'es', EC:'es', UY:'es', PY:'es', BO:'es', CR:'es', PA:'es', GT:'es', DO:'es', CU:'es', HN:'es', NI:'es', SV:'es', FR:'fr', LU:'fr', MC:'fr', SN:'fr', CI:'fr', IT:'it', SM:'it', PT:'pt', BR:'pt', AO:'pt', MZ:'pt', RU:'ru', BY:'ru', KZ:'ru', UA:'uk', PL:'pl', NL:'nl', BE:'nl', SE:'sv', CZ:'cs', RO:'ro', MD:'ro', HU:'hu', GR:'el', SA:'ar', AE:'ar', EG:'ar', IQ:'ar', JO:'ar', KW:'ar', QA:'ar', BH:'ar', OM:'ar', YE:'ar', SY:'ar', LB:'ar', LY:'ar', DZ:'ar', MA:'ar', TN:'ar', SD:'ar', IR:'fa', AF:'fa', IL:'he', IN:'hi', BD:'bn', ID:'id', MY:'ms', BN:'ms', VN:'vi', TH:'th', JP:'ja', KR:'ko', CN:'zh-CN', SG:'zh-CN', TW:'zh-TW', HK:'zh-TW', MO:'zh-TW', US:'en', GB:'en', CA:'en', AU:'en', NZ:'en', IE:'en' };
  // Konumdan dil bul; olmazsa (hata, zaman aşımı, listede yok) null döner
  const detect = () => new Promise((ok) => {
    const t = setTimeout(() => ok(null), 3000);
    fetch('/api/geo', { cache: 'no-store' }).then((r) => r.json()).then((j) => { clearTimeout(t); ok(C[j.country] || null); }).catch(() => { clearTimeout(t); ok(null); });
  });
  let lang = ''; try { lang = localStorage.getItem(KEY) || ''; } catch {}
  const set = (c) => { try { localStorage.setItem(KEY, c); } catch {} };
  const css = document.createElement('style');
  css.textContent = `.gl-lang{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(34,29,27,.6);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);font-family:inherit}
.gl-lang>div{width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;gap:12px;padding:20px;border-radius:22px;background:var(--paper,#fff);color:var(--text);border:1px solid var(--stroke)}
.gl-lang h2{margin:0;font-size:20px}.gl-lang p{margin:0;opacity:.7;font-size:14px}
.gl-lang input{padding:11px 14px;border-radius:12px;border:1px solid var(--stroke);background:var(--bg);color:inherit;font:inherit}
.gl-lang .g{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:8px}
.gl-lang button{padding:11px 12px;border-radius:12px;border:1px solid var(--stroke);background:var(--bg);color:inherit;font:inherit;cursor:pointer;text-align:start}
.gl-lang button:hover,.gl-lang button.on{background:color-mix(in srgb,var(--accent) 14%,var(--bg));border-color:var(--accent)}
.gl-globe{position:fixed;top:10px;inset-inline-end:10px;z-index:9000;width:34px;height:34px;border-radius:50%;border:1px solid rgba(128,128,128,.35);background:rgba(128,128,128,.18);backdrop-filter:blur(8px);cursor:pointer;font-size:16px;line-height:1}
.gl-globe.in-nav{position:static;flex:none;margin-inline:4px;width:auto;height:34px;padding:0 9px;border-radius:999px;font-size:13px;color:inherit;font-family:inherit;white-space:nowrap}`;
  document.head.appendChild(css);

  function picker(first) {
    const guess = (navigator.language || 'en'); const pre = (L.find(([c]) => c.toLowerCase() === guess.toLowerCase()) || L.find(([c]) => c === guess.split('-')[0]) || ['en'])[0];
    const o = document.createElement('div'); o.className = 'gl-lang'; o.setAttribute('role', 'dialog');
    o.innerHTML = '<div><h2>Choose your language · Dil seç</h2><p>Glassly answers in your language. · Glassly seçtiğin dilde cevap verir.</p><input type="search" placeholder="Search · Ara" aria-label="Search" /><div class="g"></div></div>';
    const g = o.querySelector('.g'), q = o.querySelector('input');
    const draw = () => { g.textContent = ''; const f = q.value.trim().toLowerCase(); for (const [c, n] of L) { if (f && !(n.toLowerCase().includes(f) || c.toLowerCase().includes(f))) continue; const b = document.createElement('button'); b.type = 'button'; b.textContent = n; if (c === (STATIC || lang || pre)) b.className = 'on'; b.onclick = () => { o.remove(); selectLanguage(c); }; g.appendChild(b); } };
    q.oninput = draw; draw(); document.body.appendChild(o);
    if (!first) o.addEventListener('click', (e) => { if (e.target === o) o.remove(); });
  }

  function addGlobe() {
    if (document.querySelector('.gl-globe')) return;
    const b = document.createElement('button'); b.className = 'gl-globe'; b.type = 'button'; b.textContent = '🌐'; b.title = 'Language'; b.setAttribute('aria-label', 'Language'); b.onclick = () => picker(false);
    // Tanıtım sayfasında menünün içine, uygulamada sağ üste koy
    const nav = document.querySelector('header.nav nav');
    if (nav) { b.classList.add('in-nav'); b.textContent = (STATIC || lang || document.documentElement.lang || 'tr').toUpperCase(); b.title = 'Dil / Language'; nav.insertBefore(b, nav.lastElementChild); } else document.body.appendChild(b);
  }
  function selectLanguage(code) {
    if (!L.some(([c]) => c === code)) return;
    lang = code; set(code);
    const path = code === 'tr' ? '/' : '/' + code.toLowerCase() + '/';
    if (location.pathname !== path) location.replace(path + location.search + location.hash);
  }

  addGlobe();
  if (STATIC) set(STATIC);
  else if (lang) selectLanguage(lang);
  else if (!/bot|crawl|spider|slurp|mediapartners|adsbot|lighthouse|headless/i.test(navigator.userAgent)) {
    detect().then(code => {
      if (lang) return;
      if (code) selectLanguage(code);
      else picker(true);
    });
  }
})();
