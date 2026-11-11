'use strict';
// Standalone SAI Browser entry point. Does not start or depend on YSAI Core.
const {app, BrowserWindow, dialog} = require('electron');
const {openSaiBrowser} = require('./sai-browser.cjs');
const hasInstanceLock = app.requestSingleInstanceLock();
if (!hasInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });
  app.whenReady().then(async () => {
    try {
      await openSaiBrowser();
    } catch (error) {
      dialog.showErrorBox('SAI Browser failed to open', String(error && error.message || error));
      app.quit();
    }
  });
  app.on('window-all-closed', () => app.quit());
}
