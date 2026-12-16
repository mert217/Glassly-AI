'use strict';
const { BrowserWindow } = require('electron');

module.exports = function verify(parent, action, needsCode = false, origin = 'https://glassly.biz') {
  if (!['https://glassly.biz', 'https://ai.glassly.biz'].includes(origin)) {
    return Promise.reject(new Error('Glassly doğrulama adresi geçersiz.'));
  }
  const url = new URL('/desktop-verify/', origin);
  if (action) url.searchParams.set('action', action);
  if (needsCode) url.searchParams.set('email', '1');
  return new Promise((resolve, reject) => {
    const dialog = new BrowserWindow({
      parent, modal: true, width: 460, height: 450, autoHideMenuBar: true,
      backgroundColor: '#faf7f2', title: 'Glassly · Hesap doğrulama',
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, partition: 'glassly-verify' },
    });
    const contents = dialog.webContents;
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', event => event.preventDefault());
    dialog.on('closed', () => reject(new Error('Doğrulama iptal edildi.')));
    dialog.on('page-title-updated', async (event, title) => {
      if (title !== 'Glassly verification complete' || contents.getURL() !== url.href) return;
      event.preventDefault();
      try {
        const result = await contents.executeJavaScript('window.glasslyVerification');
        if ((action && !result?.turnstileToken) || (needsCode && !/^\d{6}$/.test(result?.code))) throw new Error('Doğrulama tamamlanamadı.');
        resolve(result);
      } catch (error) { reject(error); }
      finally { if (!dialog.isDestroyed()) dialog.close(); }
    });
    dialog.loadURL(url.href).catch(() => {
      reject(new Error('Glassly doğrulama sayfasına ulaşılamadı.'));
      if (!dialog.isDestroyed()) dialog.close();
    });
  });
};
