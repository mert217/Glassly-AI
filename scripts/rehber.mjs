import fs from 'node:fs';
import path from 'node:path';

export const guides = [
  ['metin-bolucu', 'Uzun metinleri TXT dosyalarına böl', 'Metni tarayıcında parçalara ayır, karakter sayılarını kontrol et ve bölümleri ayrı ayrı indir.'],
  ['pdf-okuma', 'PDF’de eksik sayfaları nasıl fark edersin?', 'Taranmış sayfaları ayırt et, belge sınırlarını kontrol et ve fiyat tablosunu bir örnekle doğrula.'],
  ['karar-notu', 'Toplantı notundan takip e-postasına', 'Örnek bir toplantı notunda önerileri kararlardan ayır. Hazırladığın özeti cevap anahtarıyla karşılaştır.']
];

export function writeGuides(pub, site) {
  for (const [slug, title, desc] of guides) {
    const dir = path.join(pub, 'rehber', slug);
    fs.mkdirSync(dir, { recursive: true });
    const content = fs.readFileSync(path.join(pub, '..', 'guides', slug + '.html'), 'utf8');
    const links = guides.filter(([s]) => s !== slug).map(([s,t]) =>
      `<a href="/rehber/${s}/">${t} →</a>`).join('\n');
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="tr" data-theme="frost">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Glassly</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${site}/rehber/${slug}/">
<link rel="stylesheet" href="/assets/glass.css">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png" />
<link rel="stylesheet" href="/assets/guide.css">
</head>
<body>
<header><a href="/"><img width="32" height="32" alt="" src="/assets/logo.svg">Glassly</a><a href="https://glassly.biz/app/">Uygulamayı aç ↗</a></header>
<main><article><small>Glassly rehberleri · <time datetime="2026-12-14">14 Aralık 2026</time></small>
<h1>${title}</h1>
${content}
</article>
<aside><h2>Diğer rehberler</h2>${links}</aside>
</main>
<footer><a href="/">Ana sayfa</a><a href="/gizlilik/">Gizlilik</a><a href="mailto:destek@glassly.biz">destek@glassly.biz</a></footer>
</body></html>
`);
  }
}
