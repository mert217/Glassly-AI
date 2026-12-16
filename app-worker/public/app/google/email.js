export function verifyGoogleEmail(challenge) {
  const dialog = document.createElement('dialog');
  dialog.className = 'glass';
  dialog.innerHTML = `<form>
    <h2>Google girişini doğrula</h2>
    <p>Google hesabının e-posta adresine gönderilen 6 haneli kodu gir.</p>
    <label>E-posta kodu <input class="field" name="code" autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required></label>
    <p role="alert"></p>
    <button class="btn primary" type="submit">Kodu doğrula</button>
    <button class="btn" type="button">Vazgeç</button>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const submit = form.querySelector('[type=submit]');
  dialog.showModal();
  form.elements.code.focus();
  return new Promise((resolve, reject) => {
    form.querySelector('[type=button]').onclick = () => dialog.close();
    dialog.onclose = () => { dialog.remove(); reject(new Error('Google girişi iptal edildi.')); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      try {
        const response = await fetch('/auth/google/verify', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ challenge, code: form.elements.code.value }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message || 'Kod doğrulanamadı.');
        resolve(result);
        dialog.close();
      } catch (error) {
        form.querySelector('[role=alert]').textContent = error.message;
        submit.disabled = false;
      }
    };
  });
}
