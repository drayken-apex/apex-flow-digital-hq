'use strict';
// Only used in GitHub Actions' temporary build working copy.
// Keep the existing YSAI package and production app unchanged in git.
const fs = require('node:fs');
const path = require('node:path');
const manifest = path.resolve(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
pkg.name = 'sai-browser';
pkg.description = 'Standalone SAI Browser early-access Windows application';
pkg.main = 'sai-standalone-main.cjs';
pkg.build = {
  appId: 'org.ysai.saibrowser',
  productName: 'SAI Browser',
  asar: true,
  files: [
    'sai-standalone-main.cjs',
    'sai-browser.cjs',
    'sai-browser-preload.cjs',
    'sai-browser.html',
    'sai-browser-ui.js',
    'sai-url.cjs',
    'package.json'
  ],
  directories: { output: 'dist-sai' },
  win: { target: ['nsis', 'portable'] },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    artifactName: 'SAI-Browser-Setup-${version}-${arch}.${ext}'
  },
  portable: {
    artifactName: 'SAI-Browser-Portable-${version}-${arch}.${ext}'
  },
  publish: null
};
pkg.scripts = {start: 'electron .', dist: 'electron-builder --win nsis portable'};
fs.writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n');
// Hide the integration-only button without changing source under review.
// It remains in the DOM so the existing UI initialization won't fail.
const htmlFile = path.resolve(__dirname, '..', 'sai-browser.html');
let html = fs.readFileSync(htmlFile, 'utf8');
html = html.replace('<title>SAI Browser · YSAI</title>', '<title>SAI Browser</title>');
html = html.replace('<button id="capture">Send page to Yui</button>', '<button id="capture" hidden disabled title="Requires YSAI">Send page to Yui</button>');
fs.writeFileSync(htmlFile, html);
console.log('Prepared independent SAI Browser build without YSAI Core.');
