'use strict';
const fs = require('node:fs'), path = require('node:path');
const {app, net} = require('electron');
const SUMBER = 'https://raw.githubusercontent.com/elhabsyihauto-ai/sugi-hub/main/konten/', BATAS = 6 * 1024 * 1024;
const bekal = n => path.join(__dirname, '../isi', n), unduhan = n => path.join(app.getPath('userData'), `${n}-${app.getVersion()}`);
const isi = x => typeof x === 'string' && x.length > 0;

function sah(nama, t) {
  try {
    const o = JSON.parse(t);
    if (nama === 'kabar.json') return Array.isArray(o.kabar);
    if (nama === 'windows.json') return Number.isInteger(o.nomor) && o.nomor >= 0 && (o.sha256 === undefined || /^[a-f0-9]{64}$/.test(o.sha256));
    if (!Array.isArray(o.skill) || !o.skill.length) return false;
    if (nama === 'gpt.json') return o.skill.every(x => isi(x.id) && isi(x.teks));
    return isi(o.aturan.teks) && o.skill.every(x => isi(x.id) && isi(x.teks) && isi(x.judul));
  } catch { return false; }
}
function baca(nama) {
  try { const t = fs.readFileSync(unduhan(nama), 'utf8'); if (sah(nama, t)) return t; } catch { /* pakai bekal */ }
  return fs.readFileSync(bekal(nama), 'utf8');
}
/** true bila isinya berubah. */
async function perbarui(nama) {
  try {
    const r = await net.fetch(SUMBER + nama, {signal: AbortSignal.timeout(20000), cache: 'no-cache'});
    if (r.status !== 200) return false;
    const t = await r.text();
    if (t.length > BATAS || !sah(nama, t) || t === baca(nama)) return false;
    fs.writeFileSync(unduhan(nama) + '.baru', t);
    fs.renameSync(unduhan(nama) + '.baru', unduhan(nama));
    return true;
  } catch { return false; }
}
/** Skill atau aturan untuk Muse: {judul, versi, teks}, atau null. */
function cari(id) {
  const k = JSON.parse(baca('katalog.json')), a = k.aturan;
  if (id === 'aturan') return {versi: a.versi, judul: 'Semua aturan Sugi', teks: a.teks};
  if (id === 'aturan-1' || id === 'aturan-2') { const n = +id.slice(-1); return {versi: a.versi, judul: `Aturan Sugi, pesan ${n} dari 2`, teks: a.cadangan[n - 1]}; }
  return k.skill.find(x => x.id === id) || null;
}
/** Alamat Canvas Sugi Studio AI. Hanya alamat Gemini yang diterima. */
function studio() {
  const u = JSON.parse(baca('gpt.json')).studio;
  return isi(u) && u.startsWith('https://gemini.google.com/') ? u : 'https://gemini.google.com/share/7357bcc38138';
}
/** Baris pertama tiap teks selalu "Mulai skill N: judul". */
function teksGpt(id, singkat) {
  const x = JSON.parse(baca('gpt.json')).skill.find(s => s.id === id);
  return !x ? null : singkat ? 'Sugi Studio, m' + x.teks.split('\n', 1)[0].trim().slice(1) : x.teks;
}
/** {nomor, sha256} versi Windows terbaru untuk member (nomor 5 untuk v0.1.5). Diubah di konten/windows.json hanya setelah versinya disetujui pemilik. */
const terbaru = () => JSON.parse(baca('windows.json'));
/** Kabar teratas yang berlaku untuk PC; kabar tentang APK dilewati. */
const kabarAtas = () => JSON.parse(baca('kabar.json')).kabar.find(x => !/\.apk$/.test(x.tautan || '')) || null;
module.exports = {terbaru, kabarAtas, baca, perbarui, cari, studio, teksGpt};
