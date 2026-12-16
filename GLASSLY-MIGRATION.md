# Glassly: tek repo ve apex geçişi

Bu değişiklik bir hazırlık sürümüdür. Canlıya uygulanmadı. Yeni uygulama Worker’ı
`glassly-app-next`, ana sitenin `APP` bağlantısı üzerinden hizmet verir.
`app-worker/wrangler.jsonc` içindeki sıfır UUID yer tutucudur; canlı D1 kimliği
değildir. Gerçek bir veritabanı oluşturulup veriler doğrulanmadan dağıtım yapılmaz.

## Yerel doğrulama

- Node.js 24: `node --test routes.test.js split.test.js app-worker/tests/*.test.js`.
- Local Workers: `npx wrangler dev -c wrangler.jsonc -c app-worker/wrangler.jsonc`.
  `--remote` kullanma. Canlı veritabanı ve kimlik doğrulama anahtarlarını test ortamına
  bağlama. Ayrı test yapılandırmasında Workers AI, model sağlayıcıları ve canlı e-posta
  gönderimini kapat.
- Yerel testler adres, sorgu, statik dosyalar, POST/yetkilendirme, akış yanıtları ve
  iki alan adı için Turnstile eşlemesini kontrol eder. Bunlar üretim OAuth veya mail
  teslimatı kanıtı değildir.

## Onay alındıktan sonra: test, veri ve geçiş

1. İki mevcut Worker’ın dağıtım sürümlerini, gerçek D1 bağlantısını, alan adı
   eşlemelerini ve kullanılan gizli değişkenlerin **adlarını** kaydet. Repo geçmişinin
   erişim kontrollü bir Git yedeğini hazırla. Onaydan önce dağıtım, üretim D1 dışa
   aktarımı ya da ayar değişikliği yapma.
2. Uygulama için ayrı bir test Worker’ı ve yalnızca sentetik kayıt içeren D1 kullan.
   D1 yedeğini ayrı veritabanına geri yükleme yöntemini prova et ve sonuçları sayım
   ve test hesabı geçmişiyle karşılaştır. D1 SQL dışa aktarımı sorguları geçici olarak
   durdurabilir. Üretim yedeğini repo, sohbet veya herkese açık depoya koyma.
3. Google Cloud’da yeni `https://glassly.biz` JavaScript origin’ini ve gerçekten
   kullanılan tam callback adreslerini doğrula: `/auth/google/redirect`,
   `/connect/google/callback`. Turnstile’da yeni alan adını yetkilendir; eski
   adresi uyumluluk süresi boyunca bırak. Mevcut şifreli bağlantıları açan aynı
   anahtarları yeni Worker’a güvenli şekilde aktar; anahtarları veya değerlerini
   dışarı çıkarıp loglama. Resend gönderici doğrulamasını kontrol et.
4. Üretim geçişinden hemen önce **her iki giriş noktasında** yazan istekleri aynı
   bakım aralığında durdur ve çalışan işleri boşalt. Eski D1’den son tutarlı
   anlık kopyayı al, yeni D1’e yükle, tablo bazında kayıt sayılarını karşılaştır.
   İki veritabanına aynı anda bağımsız yazma açma. Yeni D1’i doğru UUID ile
   bağla; uygulama Worker’ı hazır ve doğrulanmış olmadan ana siteyi yönlendirme.
5. Apex ile eski `ai.glassly.biz` adresini aynı yeni veri kaynağına yönlendir;
   eski hosta gelen API çağrılarını HTTP yönlendirmesine zorlamadan taşı.
   Onaylı bir test hesabıyla yeni adreste Google/e-posta girişi, eski sohbetler ve
   yeni mesajı; eski masaüstü sürümüyle yetkilendirmeli streaming; eski Android
   sürümüyle açılış; Chit ile apex `/auth/learn/` değişimini doğrula. Repo
   dışındaki Glassly Browser’ın eski adres referanslarını da kontrol et.
6. Geri dönüş: Yeni veritabanına yazma açılmadan sorun çıkarsa eski Worker
   eşlemesini ve kurulumu geri al. Yeni tarafta yazma başladıysa yeni yazmaları
   koruyup uzlaştırmadan eski D1’e dönme. İki eski erişim noktasını aynı
   geri dönüş planına dahil et.
7. Ayrı son onaydan önce hiçbir şeyi silme. Test edilmiş güncellemeler çıkmadan
   ve eski adresi kullanan istemciler taşınmadan alt alan adını kaldırma, ya da
   hangi eski sürümlerin bozulacağını gösterip açıkça onay al. Eski **repo,
   Worker, D1 ve sadece ai.glassly.biz bağlantısını** tek tek doğrula.
   `glassly.biz`, yeni Worker ve yeni D1 bu silmenin kapsamı dışında.
