// Tanıtım sayfasının (public/index.html) her dil için hazır kopyasını üretir: public/<dil>/index.html
// Arama motorları dili sayfanın kendi HTML'inden okur; bu sayede her ülkeden arayan kişi sonuçlarda
// kendi dilinde başlık ve açıklama görür (hreflang ile birbirine bağlı). Sitemap de güncellenir.
// Çeviriler lang/<dil>.json dosyalarından gelir (önce: node scripts/dil-uret.mjs).
// Kullanım: node scripts/sayfalar-uret.mjs     (index.html veya çeviri değişince tekrar çalıştır)
import { guides, writeGuides } from './rehber.mjs';
import fs from 'node:fs';
import path from 'node:path';

const PUB = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public');
const SITE = 'https://glassly.biz';
// kod, klasör, og:locale, yön
const LANGS = [
  ['en', 'en', 'en_US'], ['de', 'de', 'de_DE'], ['es', 'es', 'es_ES'], ['fr', 'fr', 'fr_FR'], ['it', 'it', 'it_IT'], ['pt', 'pt', 'pt_BR'], ['ru', 'ru', 'ru_RU'],
  ['uk', 'uk', 'uk_UA'], ['pl', 'pl', 'pl_PL'], ['nl', 'nl', 'nl_NL'], ['sv', 'sv', 'sv_SE'], ['cs', 'cs', 'cs_CZ'], ['ro', 'ro', 'ro_RO'], ['hu', 'hu', 'hu_HU'],
  ['el', 'el', 'el_GR'], ['az', 'az', 'az_AZ'], ['ar', 'ar', 'ar_AR', 'rtl'], ['fa', 'fa', 'fa_IR', 'rtl'], ['he', 'he', 'he_IL', 'rtl'], ['hi', 'hi', 'hi_IN'],
  ['bn', 'bn', 'bn_BD'], ['id', 'id', 'id_ID'], ['ms', 'ms', 'ms_MY'], ['vi', 'vi', 'vi_VN'], ['th', 'th', 'th_TH'], ['ja', 'ja', 'ja_JP'], ['ko', 'ko', 'ko_KR'],
  ['zh-CN', 'zh-cn', 'zh_CN'], ['zh-TW', 'zh-tw', 'zh_TW'],
];

const loadDict = (code) => {
  const f = path.join(PUB, '..', 'lang', code + '.json');
  if (!fs.existsSync(f)) return null;
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};

const escHtml = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const escJs = (v) => v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, ' ');
const unHtml = (v) => v.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");

// 1) Hangi dillerin çevirisi var?
const have = LANGS.map((l) => ({ l, dict: loadDict(l[0]) })).filter((x) => x.dict);
const skipped = LANGS.filter((l) => !have.some((x) => x.l[0] === l[0])).map((l) => l[0]);

// 2) hreflang bloğunu index.html ve sitemap'te güncelle
const urlOf = (l) => `${SITE}/${l[1]}/`;
const hreflang = ['<!-- hreflang:start -->', `<link rel="alternate" hreflang="tr" href="${SITE}/" />`,
  ...have.map(({ l }) => `<link rel="alternate" hreflang="${l[0]}" href="${urlOf(l)}" />`),
  `<link rel="alternate" hreflang="x-default" href="${urlOf(LANGS[0])}" />`, '<!-- hreflang:end -->'].join('\n');
const indexPath = path.join(PUB, 'index.html');
let source = fs.readFileSync(indexPath, 'utf8');
if (!/<!-- hreflang:start -->/.test(source)) throw new Error('index.html içinde hreflang işaretleri yok.');
source = source.replace(/<!-- hreflang:start -->[\s\S]*?<!-- hreflang:end -->/, () => hreflang);
writeGuides(PUB, SITE);
const cards = guides.map(([slug, title, desc]) =>
  `<a class="card glass" href="/rehber/${slug}/"><h3>${title}</h3><p>${desc}</p></a>`).join('\n');
source = source.replace(/<!-- guides:start -->[\s\S]*?<!-- guides:end -->/, `<!-- guides:start -->
<section id="rehberler"><div class="wrap">
  <div class="kicker">Araçlar ve rehberler</div>
  <h2>Bir belgeyle çalışmaya başla</h2>
  <p class="sub">Üye olmadan kullanabileceğin araçlar ve adım adım örnekler.</p>
  <div class="grid">${cards}</div>
</div></section>
<!-- guides:end -->`);
fs.writeFileSync(indexPath, source);

const today = new Date().toISOString().slice(0, 10);
const xl = ['tr', SITE + '/', ...have.flatMap(({ l }) => [l[0], urlOf(l)])];
const alt = [];
for (let i = 0; i < xl.length; i += 2) alt.push(`    <xhtml:link rel="alternate" hreflang="${xl[i]}" href="${xl[i + 1]}" />`);
alt.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(LANGS[0])}" />`);
const home = (loc) => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>\n${alt.join('\n')}\n  </url>`;
fs.writeFileSync(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[SITE + '/', ...have.map(({ l }) => urlOf(l))].map(home).join('\n')}
${guides.map(([slug]) => `  <url><loc>${SITE}/rehber/${slug}/</loc></url>`).join('\n')}
  <url><loc>${SITE}/gizlilik</loc><lastmod>${today}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>
  <url><loc>${SITE}/kvkk/</loc></url>
  <url><loc>${SITE}/kosullar</loc><lastmod>${today}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>
</urlset>
`);

// 3) Her dil için sayfayı üret
function build(dict, [code, dir, locale, textDir]) {
  const used = new Set();
  let html = source
    .replace(/  <!-- guides:start -->[\s\S]*?<!-- guides:end -->\n/, '')
    .replace('<a class="link" href="#rehberler">Rehberler</a>', '')
    .split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/).map((seg) => {
    if (/^<script[^>]*application\/ld\+json/.test(seg)) {
      return seg.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/, (_, a, body, c) => {
        const walk = (n) => {
          if (Array.isArray(n)) return n.map(walk);
          if (n && typeof n === 'object') { for (const k of Object.keys(n)) n[k] = k === 'inLanguage' ? code : k === 'url' && n[k] === SITE + '/' ? `${SITE}/${dir}/` : walk(n[k]); return n; }
          if (typeof n === 'string' && dict[n]) { used.add(n); return dict[n]; }
          return n;
        };
        return a + '\n' + JSON.stringify(walk(JSON.parse(body)), null, 2) + '\n' + c;
      });
    }
    if (/^<script/.test(seg)) return seg.replace(/(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g, (m, q, body) => { const v = dict[body]; if (!v) return m; used.add(body); return q + escJs(v) + q; });
    if (/^<style/.test(seg)) return seg;
    seg = seg.replace(/>([^<>]+)</g, (m, t) => { const k = unHtml(t.trim()); const v = k && dict[k]; if (!v) return m; used.add(k); return '>' + t.replace(t.trim(), () => escHtml(v)) + '<'; });
    return seg.replace(/(\s(?:alt|title|aria-label|placeholder|content)=")([^"]*)(")/g, (m, a, v, c) => { const t = dict[unHtml(v)]; if (!t) return m; used.add(unHtml(v)); return a + escHtml(t) + c; });
  }).join('');
  const sub = (re, to, label) => { if (!re.test(html)) throw new Error('Bulunamadı: ' + label); html = html.replace(re, to); };
  sub(/<html lang="tr"/, `<html lang="${code}"${textDir ? ` dir="${textDir}"` : ''} data-static="${code}"`, 'html lang');
  sub(/(<link rel="canonical" href=")https:\/\/glassly\.biz\/(")/, `$1${SITE}/${dir}/$2`, 'canonical');
  sub(/(<meta property="og:url" content=")https:\/\/glassly\.biz\/(")/, `$1${SITE}/${dir}/$2`, 'og:url');
  sub(/(<meta property="og:locale" content=")tr_TR(")/, `$1${locale}$2`, 'og:locale');
  // Çevrilmeden Türkçe kalan metin (Azericede bu harfler normal olduğundan atlanır)
  const left = new Set();
  if (code !== 'az') for (const m of html.split(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/).join('').matchAll(/>([^<>]*[ğşıİĞŞ][^<>]*)</g)) left.add(m[1].trim());
  fs.mkdirSync(path.join(PUB, dir), { recursive: true });
  fs.writeFileSync(path.join(PUB, dir, 'index.html'), html);
  return { used: used.size, left };
}

for (const { l, dict } of have) {
  const r = build(dict, l);
  console.log(`${l[0].padEnd(6)} -> /${l[1]}/  (${r.used} metin çevrildi)` + (r.left.size ? `  DİKKAT Türkçe kalan: ${[...r.left].slice(0, 3).join(' | ')}` : ''));
}
if (skipped.length) console.log(`\nÇeviri dosyası olmadığı için atlanan diller: ${skipped.join(', ')}\n(önce: npm run dil)`);
console.log('\npublic/index.html (hreflang) ve public/sitemap.xml güncellendi.');
