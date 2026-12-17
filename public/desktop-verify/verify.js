const params = new URLSearchParams(location.search);
const form = document.querySelector('form');
const button = form.querySelector('button');
const statusText = document.querySelector('#status');
const action = params.get('action');
const needsCode = params.has('email');
document.querySelector('#emailCode').hidden = !needsCode;
form.elements.code.required = needsCode;
let token = '';
function update(value = '') {
  token = value;
  button.disabled = Boolean(action && !token);
}
async function init() {
  if (!action) { update(); return; }
  statusText.textContent = 'Robot doğrulaması yükleniyor…';
  const config = await (await fetch('/api/config')).json();
  if (!config.turnstileSiteKey) throw new Error();
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  statusText.textContent = '';
  turnstile.render('#robot', {
    sitekey: config.turnstileSiteKey, action, size: 'flexible', callback: update,
    'expired-callback': () => update(),
    'error-callback': () => { update(); statusText.textContent = 'Doğrulama başarısız. Pencereyi kapatıp tekrar dene.'; },
  });
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (action && !token) return;
  window.glasslyVerification = { turnstileToken: token, code: form.elements.code.value };
  document.title = 'Glassly verification complete';
});
init().catch(() => { statusText.textContent = 'Doğrulama yüklenemedi. Pencereyi kapatıp tekrar dene.'; });
