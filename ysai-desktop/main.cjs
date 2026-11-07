'use strict';
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const { readFile, writeFile, mkdir } = require('node:fs/promises');

let baseUrl = 'http://127.0.0.1:3217';
let token = '';
let windowRef;

const ALLOWED_GET = new Set([
  '/health', '/health/providers', '/health/services', '/yui/system',
  '/yui/developer/console', '/projects', '/yui/changes', '/yui/memory'
]);
const ALLOWED_POST = new Set(['/yui/chat', '/yui/developer/chat', '/yui/memory']);
const ALLOWED_DEVELOPER_ACTIONS = new Set([
  'change_approve', 'change_reject', 'change_revise', 'change_create',
  'change_plan', 'workspace_create', 'workspace_inspect', 'change_diff',
  'change_request_approval', 'run_dev_command', 'repo_status',
  'repo_tree', 'repo_read_file', 'repo_search'
]);

function normalizedBase(value) {
  const url = new URL(value);
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback)) ||
      url.pathname !== '/') {
    throw new Error('Use a local HTTP address or an HTTPS Apex Core root URL.');
  }
  return url.origin;
}
function permitted(method, endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.startsWith('/') ||
      endpoint.startsWith('//') || endpoint.includes('..') ||
      endpoint.includes('?') || endpoint.includes('#')) return false;
  if (method === 'GET') return ALLOWED_GET.has(endpoint);
  if (method === 'POST') {
    if (ALLOWED_POST.has(endpoint)) return true;
    if (endpoint.startsWith('/yui/developer/')) {
      return ALLOWED_DEVELOPER_ACTIONS.has(endpoint.slice('/yui/developer/'.length));
    }
  }
  return false;
}
function settingsPath() { return path.join(app.getPath('userData'), 'connection.json'); }
async function loadSettings() {
  try {
    const json = JSON.parse(await readFile(settingsPath(), 'utf8'));
    baseUrl = normalizedBase(json.baseUrl);
  } catch { /* default to loopback */ }
}
async function saveSettings() {
  await mkdir(app.getPath('userData'), { recursive: true });
  await writeFile(settingsPath(), JSON.stringify({ baseUrl }, null, 2), { mode: 0o600 });
}
function registerIpc() {
  ipcMain.handle('ysai:settings', () => ({ baseUrl, hasToken: Boolean(token) }));
  ipcMain.handle('ysai:configure', async (_event, settings) => {
    if (!settings || typeof settings.baseUrl !== 'string' || typeof settings.token !== 'string') {
      throw new Error('Endpoint and bearer token required.');
    }
    const validated = normalizedBase(settings.baseUrl);
    if (!settings.token.trim() || settings.token.length > 16000) throw new Error('Invalid token.');
    baseUrl = validated;
    token = settings.token.trim();
    await saveSettings(); // never writes credentials to disk
    return { baseUrl, hasToken: true };
  });
  ipcMain.handle('ysai:clear', () => { token = ''; return { hasToken: false }; });
  ipcMain.handle('ysai:request', async (_event, endpoint, opts) => {
    const method = opts?.method === 'POST' ? 'POST' : 'GET';
    if (!permitted(method, endpoint)) throw new Error('Endpoint is not permitted in this desktop client.');
    if (!token) throw new Error('Connect with an owner credential first.');
    const target = new URL(endpoint, baseUrl);
    if (target.origin !== baseUrl) throw new Error('Cross-origin request refused.');
    const data = opts?.body;
    if (method === 'POST' && (data === null || typeof data !== 'object' ||
        Array.isArray(data) || JSON.stringify(data).length > 150000)) {
      throw new Error('Invalid request body.');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(target, {
        method, redirect: 'manual', signal: controller.signal,
        headers: {
          Authorization: 'Bearer ' + token,
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {})
        },
        ...(method === 'POST' ? { body: JSON.stringify(data) } : {})
      });
      if (response.status >= 300 && response.status < 400) throw new Error('Redirect refused.');
      const raw = await response.text();
      if (raw.length > 2000000) throw new Error('Response too large.');
      let body;
      try { body = JSON.parse(raw); } catch { body = { message: raw.slice(0, 500) }; }
      if (!response.ok) throw new Error(body.detail || body.error || 'HTTP ' + response.status);
      return body;
    } finally {
      clearTimeout(timeout);
    }
  });
}
async function createWindow() {
  windowRef = new BrowserWindow({
    width: 1280, height: 840, minWidth: 850, minHeight: 620,
    title: 'YSAI · Yui Super Artificial Intelligence',
    backgroundColor: '#0a1020',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true
    }
  });
  windowRef.setMenuBarVisibility(false);
  await windowRef.loadFile(path.join(__dirname, 'index.html'));
  windowRef.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  windowRef.webContents.on('will-navigate', event => event.preventDefault());
}
app.whenReady().then(async () => {
  await loadSettings();
  registerIpc();
  await createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) void createWindow();
  });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { token = ''; });
module.exports = { normalizedBase, permitted };
