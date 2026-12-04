// Dil seçimi ve arayüz çevirisi. Kaynak metin Türkçe; sözlük yoksa İngilizceye düşer.
(() => {
  const KEY = 'glassly.lang';
  const L = [['tr','Türkçe'],['en','English'],['de','Deutsch'],['es','Español'],['fr','Français'],['it','Italiano'],['pt','Português'],['ru','Русский'],['uk','Українська'],['pl','Polski'],['nl','Nederlands'],['sv','Svenska'],['cs','Čeština'],['ro','Română'],['hu','Magyar'],['el','Ελληνικά'],['az','Azərbaycanca'],['ar','العربية'],['fa','فارسی'],['he','עברית'],['hi','हिन्दी'],['bn','বাংলা'],['id','Bahasa Indonesia'],['ms','Bahasa Melayu'],['vi','Tiếng Việt'],['th','ไทย'],['ja','日本語'],['ko','한국어'],['zh-CN','简体中文'],['zh-TW','繁體中文']];
  const RTL = ['ar', 'fa', 'he'];
  let lang = ''; try { lang = localStorage.getItem(KEY) || ''; } catch {}
  const set = (c) => { try { localStorage.setItem(KEY, c); } catch {} };

  // Sohbet isteklerine dil bilgisini ekle: yapay zeka bu dilde cevap verir
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (u, o = {}) => {
    try {
      if (lang && lang !== 'tr' && String(u).includes('/api/chat')) {
        const h = new Headers(o.headers || {}); h.set('x-glassly-lang', lang); o = { ...o, headers: h };
      }
    } catch {}
    return nativeFetch(u, o);
  };

  function loadDict(code) {
    const tryLoad = (c) => new Promise((ok) => {
      if (window.GLASSLY_I18N?.[c]) return ok(window.GLASSLY_I18N[c]);
      const s = document.createElement('script'); s.src = `/app/lang/${c}.js`;
      s.onload = () => ok(window.GLASSLY_I18N?.[c] || null); s.onerror = () => ok(null);
      document.head.appendChild(s);
    });
    return tryLoad(code).then((d) => d || (code.includes('-') ? tryLoad(code.split('-')[0]) : null)).then((d) => d || tryLoad('en'));
  }

  function translate(dict) {
    const tx = (s) => { const k = s.trim(); const v = k && dict[k]; return v ? s.replace(k, v) : s; };
    const attrs = ['placeholder', 'title', 'aria-label'];
    const fixText = (n) => { const v = tx(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; };
    const fixEl = (el) => { for (const a of attrs) { const v = el.getAttribute?.(a); if (v) { const t = tx(v); if (t !== v) el.setAttribute(a, t); } } };
    const walk = (root) => {
      if (root.nodeType === 3) return fixText(root);
      if (root.nodeType !== 1 || /^(SCRIPT|STYLE|CODE|PRE)$/.test(root.tagName)) return;
      fixEl(root);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (n.nodeType === 3) { if (!n.parentElement?.closest('code,pre,script,style')) fixText(n); } else fixEl(n);
      }
    };
    walk(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') { if (!m.target.parentElement?.closest('code,pre')) fixText(m.target); }
        else if (m.type === 'attributes') fixEl(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: attrs });
  }

  function apply() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    if (lang !== 'tr') loadDict(lang).then((d) => d && translate(d));
  }

  const css = document.createElement('style');
  css.textContent = `.gl-lang{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,12,22,.78);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);font-family:inherit}
.gl-lang>div{width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;gap:12px;padding:20px;border-radius:22px;background:rgba(30,34,52,.92);color:#fff;border:1px solid rgba(255,255,255,.14)}
.gl-lang h2{margin:0;font-size:20px}.gl-lang p{margin:0;opacity:.7;font-size:14px}
.gl-lang input{padding:11px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:inherit;outline:0}
.gl-lang .g{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.gl-lang button{padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;font:inherit;cursor:pointer;text-align:start}
.gl-lang button:hover,.gl-lang button.on{background:rgba(120,140,255,.35);border-color:rgba(160,175,255,.7)}
.gl-globe{position:fixed;top:10px;inset-inline-end:10px;z-index:9000;width:34px;height:34px;border-radius:50%;border:1px solid rgba(128,128,128,.35);background:rgba(128,128,128,.18);backdrop-filter:blur(8px);cursor:pointer;font-size:16px;line-height:1}`;
  document.head.appendChild(css);

  function picker(first) {
    const guess = (navigator.language || 'en'); const pre = (L.find(([c]) => c.toLowerCase() === guess.toLowerCase()) || L.find(([c]) => c === guess.split('-')[0]) || ['en'])[0];
    const o = document.createElement('div'); o.className = 'gl-lang'; o.setAttribute('role', 'dialog');
    o.innerHTML = '<div><h2>Choose your language · Dil seç</h2><p>Glassly answers in your language. · Glassly seçtiğin dilde cevap verir.</p><input type="search" placeholder="Search · Ara" aria-label="Search" /><div class="g"></div></div>';
    const g = o.querySelector('.g'), q = o.querySelector('input');
    const draw = () => { g.textContent = ''; const f = q.value.trim().toLowerCase(); for (const [c, n] of L) { if (f && !(n.toLowerCase().includes(f) || c.toLowerCase().includes(f))) continue; const b = document.createElement('button'); b.type = 'button'; b.textContent = n; if (c === (lang || pre)) b.className = 'on'; b.onclick = () => { set(c); if (first && c === 'tr' && !lang) { lang = c; o.remove(); apply(); } else location.reload(); }; g.appendChild(b); } };
    q.oninput = draw; draw(); document.body.appendChild(o);
    if (!first) o.addEventListener('click', (e) => { if (e.target === o) o.remove(); });
  }

  function boot() {
    if (!lang) { picker(true); lang = 'tr'; return; }
    apply();
    const b = document.createElement('button'); b.className = 'gl-globe'; b.type = 'button'; b.textContent = '🌐'; b.title = 'Language'; b.setAttribute('aria-label', 'Language'); b.onclick = () => picker(false); document.body.appendChild(b);
  }
  window.GlasslyLang = { open: () => picker(false), get: () => lang };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
