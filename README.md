# Glassly — glassly.biz

Glassly'nin internetteki evi. Tek bir Cloudflare Worker şunların hepsini sunar:

- **Tanıtım sayfası** (`/`) — uygulama indirme bağlantılarıyla
- **Web uygulaması** (`/app/`) — tarayıcıdan sohbet, hesap, ayarlar, geliştirici paneli
- **Hesaplar** (`/auth/*`) — e-posta + şifre ya da Google; web ve masaüstü aynı hesabı kullanır
- **Glassly Bulut** (`/v1/*`) — masaüstü uygulamasının bağlandığı OpenAI uyumlu model havuzu
- Veriler **Cloudflare D1** veritabanında durur (ilk yayında kendiliğinden oluşur)

Masaüstü uygulamasının kaynak kodu `desktop/` klasöründedir. Yeni bir sürüm etiketi (`v0.2.0` gibi) gönderildiğinde GitHub Actions Windows, Linux ve macOS kurulum dosyalarını derleyip **Releases** sayfasına koyar; tanıtım sayfasındaki indirme düğmeleri her zaman en son sürümü gösterir.

## Yayına alma (GitHub → Cloudflare)

1. Cloudflare paneli → **Workers & Pages** → **Create application** → **Import a repository** → GitHub hesabını bağla → `Glassly-AI` deposunu seç.
   - Project name: `glassly-ai`
   - Build command: boş
   - Deploy command: `npx wrangler deploy`
   - **Create and deploy**'a bas.
2. Worker → **Settings** → **Variables and Secrets** → **Add** → Type: **Secret**
   - Name: `GLASSLY_DEVELOPER`
   - Value: `e-posta|şifre-özeti` (şifre özeti `node scripts/sifre-ozeti.mjs 'ŞİFREN'` ile üretilir)
   - **Deploy**'a bas.
3. Alan adı: Worker → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `glassly.biz` (aynısını `www.glassly.biz` için de yap). Alan adında eski DNS kaydı varsa önce **DNS → Records** bölümünden sil.
4. Kontrol: `https://glassly.biz/health` → `{"ok":true,...}`

Bundan sonra GitHub'a her gönderimde Cloudflare siteyi kendiliğinden yeniden yayınlar.

## Model kaynakları

Anahtar şart değil: `cloudflare` (Workers AI, günlük ücretsiz kota) ve anahtarsız sağlayıcılar kendiliğinden çalışır. Daha fazla kapasite için aşağıdaki ücretsiz anahtarları **Secret** olarak ekleyebilirsin; eklemediğin sağlayıcı sessizce atlanır.

   | Secret adı | Sağlayıcı | Alınacağı yer |
   | --- | --- | --- |
   | `GROQ_KEY` | Groq | console.groq.com |
   | `GEMINI_KEY_1`, `GEMINI_KEY_2` | Google Gemini | aistudio.google.com |
   | `OPENROUTER_KEY` | OpenRouter (:free modeller) | openrouter.ai |
   | `CEREBRAS_KEY` | Cerebras | cloud.cerebras.ai |
   | `MISTRAL_KEY` | Mistral | console.mistral.ai |
   | `NVIDIA_KEY` | NVIDIA NIM | build.nvidia.com |
   | `HF_TOKEN` | Hugging Face | huggingface.co/settings/tokens |
   | `OLLAMA_KEY` | Ollama Cloud | ollama.com |
   | `UNOROUTER_KEY` | UnoRouter (:free rotalar) | unorouter.com |
   | `REQUESTY_KEY` | Requesty (ücretsiz modeller) | requesty.ai |
   | `OPENFERENCE_KEY` | Openference (Free rotalar) | openference.com |
   | `NOUS_KEY` | Nous Portal (:free modeller) | portal.nousresearch.com |
   | `ORCAROUTER_KEY` | OrcaRouter (ücretsiz rotalar) | orcarouter.ai |
   | `SAMBANOVA_KEY` | SambaNova | cloud.sambanova.ai |
   | `ZAI_KEY` | Z.ai (GLM) | z.ai |
   | `COHERE_KEY` | Cohere (deneme anahtarı) | dashboard.cohere.com |
   | `DEEPSEEK_KEY` | DeepSeek | platform.deepseek.com (kullanım ücretli olabilir) |


## Bağlantılar: Gmail, Drive, GitHub (web)

Kullanıcılar **Ayarlar → Bağlantılar** bölümünden hesaplarını bağlar; sohbette "Ali'ye toplantı özetini mail at" gibi isteklerde Glassly işlemi hazırlar ve **onay kartı** gösterir. E-posta gönderme, Drive dosyası oluşturma, issue açma ve yorum yazma yalnızca kullanıcı onaylayınca çalışır; okuma/arama işlemleri doğrudan yapılır. Kimlik bilgileri D1'de AES-GCM ile şifrelenir.

Kurulum (Worker → Settings → Variables and Secrets):

1. **Google:** `GLASSLY_GOOGLE_CLIENT_SECRET` (Secret) = web istemcisinin gizli anahtarı. Google Cloud'da aynı istemciye **Authorized redirect URI** olarak `https://glassly.biz/connect/google/callback` ekle; Gmail API ve Drive API'yi etkinleştir. Varsayılan izinler hafiftir (`gmail.send`, `drive.file`). `GLASSLY_GOOGLE_PROFILE=tam` gelen kutusunu okuma ve tüm Drive'ı ekler (Google doğrulaması gerekir).
2. **GitHub:** Ek kurulum gerekmez; kullanıcı erişim belirteci (PAT) yapıştırır. Tek tık için bir GitHub OAuth uygulaması açıp **Device Flow**'u etkinleştir ve `GLASSLY_GITHUB_CLIENT_ID` değişkenini ekle.
3. İsteğe bağlı: `GLASSLY_SECRET_KEY` (Secret) şifreleme anahtarıdır; yoksa Google gizli anahtarından türetilir.

## Ayarlar (`wrangler.jsonc` → `vars`, ya da panelden)

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `GLASSLY_DAILY_LIMIT` | `50` | Günlük mesaj hakkı (geliştirici sınırsız); `0` = herkes sınırsız |
| `GLASSLY_TIMEZONE` | `Europe/Istanbul` | Günlük hakkın sıfırlandığı saat dilimi |
| `GLASSLY_GOOGLE_CLIENT_IDS` | masaüstü istemcisi | Kabul edilen Google istemci kimlikleri (virgüllü) |
| `GLASSLY_GOOGLE_WEB_CLIENT_ID` | boş | Doluysa web uygulamasında "Google ile devam et" görünür (Google Cloud'da **Web application** türünde istemci, Authorized JavaScript origins: `https://glassly.biz`) |
| `GLASSLY_GOOGLE_REDIRECT` | boş | `1` ise telefonda/ana ekran uygulamasında Google girişi açılır pencere yerine tam sayfa yönlendirmeyle yapılır (beyaz ekran sorununu çözer). Google Cloud'da Web istemcisine **Authorized redirect URIs** olarak `https://ai.glassly.biz/auth/google/redirect` (ve glassly.biz kullanılıyorsa onun adresi) eklenmeli |
| `GLASSLY_ADMINS` | boş | Ek geliştirici e-postaları (virgüllü) |
| `GLASSLY_REGISTRATION` | `true` | İlk açılışta kayıt açık mı (sonra geliştirici panelinden değiştirilir) |
| `GLASSLY_SESSION_DAYS` | `90` | Oturum süresi |
| `GLASSLY_PBKDF2_ITER` | `100000` | Yeni şifreler için özet turu; ücretsiz planda CPU sınırına takılırsa düşür |
| `GLASSLY_OPEN_PROXY` | `false` | `true` olursa `/v1` giriş yapmadan da kullanılabilir |
| `GLASSLY_CONFIG_JSON` | yok | `src/config.json` yerine tüm model yapılandırması |

## Yerelde deneme

```bash
npm install
npx wrangler dev
```

## Uç noktalar

- Hesap: `POST /auth/register`, `/auth/login`, `/auth/google`, `/auth/logout`, `/auth/password` · `GET|PATCH|DELETE /auth/me` · `GET|POST /auth/usage`
- Geliştirici: `GET /admin/users`, `DELETE /admin/users/:id`, `GET /admin/stats`, `POST /admin/settings`
- Web: `GET /api/config`, `GET|DELETE /api/chats`, `GET|PATCH|DELETE /api/chats/:id`, `POST /api/chat` (akışlı)
- Bulut: `GET /v1/models`, `POST /v1/chat/completions`, `GET /health`
