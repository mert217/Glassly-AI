# Glassly — glassly.biz

Bu depo tanıtım sitesini (`public/`), Electron masaüstü istemcisini (`desktop/`) ve Capacitor Android istemcisini (`mobile/`) içerir.
Web uygulaması ve tüm API’ler [glassly-app](https://github.com/mert217/glassly-app) deposundadır.

## Geliştirme

- `npm ci` ve `npm run dev` ile siteyi aç.
- Türkçe ana sayfayı ve `lang/` altındaki tanıtım metinlerini düzenledikten sonra `npm run sayfalar` çalıştır. `npm run dil` İngilizce sözlükten diğer dilleri üretir ve ai.glassly.biz üzerindeki çeviri hizmetini kullanır.
- Yerel API denemeleri için aynı hesaba ait glassly-app projesinde de Wrangler dev çalıştır.
- `node --test routes.test.js` eski bağlantıları ve istemci adreslerini denetler.

## Yayın sırası

1. Önce aynı Cloudflare hesabında `glassly-app` Worker’ını yayınla. Mevcut D1 bağlantısını, model ve giriş ayarlarını, Google dönüş adreslerini ve `https://ai.glassly.biz/health` yanıtını doğrula.
2. Bu depoyu `npm run deploy` ile `glassly-ai` olarak yayınla. Site yalnızca statik dosyalar ve APP servis bağlantısı kullanır. D1 ve Workers AI bağlantıları glassly-app üzerinde kalır. Mevcut veritabanını silme.
3. Eski `/app/` bağlantıları ai.glassly.biz adresine gider. Önceki istemcilerin API isteklerini `routes.js` doğrudan glassly-app’e iletir. Alan adı değişince web kullanıcılarının yeniden giriş yapması gerekebilir.
4. Masaüstü ve Android paketleri için GitHub Actions iş akışlarını kullan. Yeni sürümler doğrudan ai.glassly.biz adresine bağlanır. Masaüstü bulut adresi `desktop/resources/cloud.json` içinde tanımlıdır.

### Canlı adres geçişi: uyumluluk aşaması

Web arayüzü `/app/` üzerinden yayınlanır. Hesaplar ve API mevcut Glassly
uygulama Worker’ı ve mevcut D1 üzerinde kalır. Eski adres, Google girişi
ve mevcut kurulumlar için korunur. Yeni D1’e veri aktarımı bu aşamanın
kapsamında değildir.
