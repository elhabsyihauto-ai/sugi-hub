'use strict';
const fs = require('node:fs'), path = require('node:path'), {spawn} = require('node:child_process');
const {app, shell} = require('electron');
const ada = l => l.find(f => f && fs.existsSync(f)) || null;
const di = (akar, ...x) => process.env[akar] && path.join(process.env[akar], ...x);
const semua = (...x) => [di('ProgramFiles', ...x), di('ProgramW6432', ...x), di('ProgramFiles(x86)', ...x), di('LOCALAPPDATA', ...x)];
/** Chrome dulu. Edge selalu ada di Windows dan bekerja dengan cara yang sama. SUGI_BROWSER hanya untuk uji. */
const browser = () => (!app.isPackaged && process.env.SUGI_BROWSER) || ada(semua('Google', 'Chrome', 'Application', 'chrome.exe')) || ada(semua('Microsoft', 'Edge', 'Application', 'msedge.exe'));
const folder = () => path.join(app.getPath('userData'), 'ruang');
const sahRuang = r => /^(flow|gpt|claude)-[a-z0-9]{1,40}$/.test(r);

function jalankan(f, a) {
  return new Promise(y => {
    const p = spawn(f, a, {detached: true, stdio: 'ignore'});
    p.once('error', () => y(false)); p.once('spawn', () => { p.unref(); y(true); });
  });
}
/** ruang = tempat login tersendiri milik satu akun; tanpa ruang memakai Chrome sehari-hari pengguna. Chrome-nya asli, tanpa pengendali apa pun. */
async function buka(alamat, ruang) {
  if (!/^https:\/\//.test(alamat) || (ruang && !sahRuang(ruang))) return false;
  const b = browser();
  if (b && await jalankan(b, [...(ruang ? [`--user-data-dir=${path.join(folder(), ruang)}`, '--no-first-run', '--no-default-browser-check'] : []), alamat])) return true;
  // Tanpa ruang sendiri, akun-akun akan tercampur. Lebih baik menolak.
  if (ruang) return false;
  await shell.openExternal(alamat);
  return true;
}
/** false bila masih dipakai Chrome; dicoba lagi saat aplikasi dibuka berikutnya. */
async function buang(ruang) {
  if (!sahRuang(ruang)) return true;
  try { await fs.promises.rm(path.join(folder(), ruang), {recursive: true, force: true, maxRetries: 3, retryDelay: 300}); return true; } catch { return false; }
}
async function capcut() {
  const f = ada([di('LOCALAPPDATA', 'CapCut', 'Apps', 'CapCut.exe'), ...semua('CapCut', 'CapCut.exe')]);
  return !!f && jalankan(f, []);
}
module.exports = {buka, buang, capcut, browser};
