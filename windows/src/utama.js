'use strict';
const {app, BrowserWindow, WebContentsView, Menu, Notification, Tray, clipboard, dialog, ipcMain, nativeImage, net, protocol, session, shell} = require('electron');
const fs = require('node:fs'), path = require('node:path'), {randomUUID} = require('node:crypto'), {pathToFileURL} = require('node:url');
const Simpanan = require('./simpanan'), Konten = require('./konten'), Chrome = require('./chrome'), Pemasang = require('./pemasang');

const MUSE = 'https://muse.ai/', FLOW = 'https://labs.google/fx/tools/flow', CHATGPT = 'https://chatgpt.com/', BATAS_ALAMAT = 7900;
/** Situs yang dibuka di dalam aplikasi. Selain ini dibuka di browser. */
const DALAM = ['muse.ai', 'meta.com', 'meta.ai', 'facebook.com', 'instagram.com'];
const TINGGI_BILAH = 87, MAKS_HIDUP = 3, JARAK_KODE = 12 * 3600e3;

if (!app.isPackaged && process.env.SUGI_DATA) app.setPath('userData', process.env.SUGI_DATA);
if (!app.requestSingleInstanceLock()) app.exit();
app.setAppUserModelId('com.suhudigital.sugiparalel');
protocol.registerSchemesAsPrivileged([{scheme: 'sugi', privileges: {standard: true, secure: true}}]);

let catatan, jendela, bilah, aktif = null, giliran = 0, periksaJalan = false, baki = null, bukaKabar = false;
/** Halaman akun yang sedang hidup, urut dari yang paling lama dipakai. */
const hidup = new Map(), jejak = new Map();

const js = k => jendela && !jendela.isDestroyed() && jendela.webContents.executeJavaScript(k + ';0').catch(() => {});
function pesan(t) { if (aktif && bilah) bilah.webContents.send('bilah-pesan', t); else js(`window.pcPesan&&pcPesan(${JSON.stringify(t)})`); }
const tanya = o => dialog.showMessageBox(jendela, {type: 'info', title: 'Sugi Paralel', noLink: true, ...o});

// ---------- Akun Muse ----------
const akun = () => catatan.baca('akun', []);
const cariAkun = id => akun().find(a => a.id === id);
function ubahAkun(id, x) { catatan.tulis('akun', akun().map(a => a.id === id ? {...a, ...x} : a)); }
function segar() { js('segar()'); gambarTab(); }
function tambahAkun() {
  let n = 1; while (akun().some(a => a.nama.toLowerCase() === 'muse ' + n)) n++;
  const id = 'akun-' + randomUUID();
  catatan.tulis('akun', [...akun(), {id, nama: 'Muse ' + n, catatan: '', kuota: false, dibuka: 0, pasang: {}}]);
  buka(id);
}
const sesi = id => session.fromPartition('persist:' + id);
async function hapusAkun(id) {
  if (!cariAkun(id)) return;
  lepas(id); jejak.delete(id);
  catatan.tulis('akun', akun().filter(a => a.id !== id));
  catatan.tulis('hapusSesi', [...catatan.baca('hapusSesi', []), id]);
  js('segar()');
  await bersihkan();
}
/** Menghapus login milik akun yang sudah dihapus. Yang masih terpakai dicoba lagi saat aplikasi dibuka berikutnya. */
async function bersihkan() {
  for (const id of catatan.baca('hapusSesi', [])) {
    if (!cariAkun(id)) try { await sesi(id).clearStorageData(); await sesi(id).clearCache(); } catch { continue; }
    catatan.tulis('hapusSesi', catatan.baca('hapusSesi', []).filter(x => x !== id));
  }
  const dipakai = r => [...JSON.parse(catatan.baca('flow', '[]')), ...JSON.parse(catatan.baca('gpt', '[]') || '[]')].some(a => a.id === r);
  for (const r of catatan.baca('hapusRuang', [])) if (dipakai(r) || await Chrome.buang(r)) catatan.tulis('hapusRuang', catatan.baca('hapusRuang', []).filter(x => x !== r));
}
/** Menyimpan daftar akun Flow atau ChatGPT. Ruang Chrome akun yang hilang dari daftar ikut dihapus. */
function simpanDaftar(kunci, teks) {
  const baru = JSON.parse(teks);
  if (!Array.isArray(baru)) return;
  const hilang = JSON.parse(catatan.baca(kunci, '[]')).map(a => a.id).filter(id => !baru.some(a => a.id === id));
  catatan.tulis(kunci, teks);
  if (hilang.length) { catatan.tulis('hapusRuang', [...catatan.baca('hapusRuang', []), ...hilang]); bersihkan(); }
}

// ---------- Layar akun Muse ----------
const cocok = (h, s) => h === s || h.endsWith('.' + s);
function boleh(u) {
  try { const x = new URL(u); return x.protocol === 'https:' ? DALAM.some(s => cocok(x.hostname, s)) : ['about:', 'blob:'].includes(x.protocol); } catch { return false; }
}
function bukaLuar(u) { if (/^(https?|mailto):/i.test(u)) shell.openExternal(u).catch(() => {}); }

/** Di luar daftar situs dalam, halaman dibuka di browser, bukan di dalam aplikasi. */
function jaga(wc) {
  const cek = e => { if (e.isMainFrame !== false && !boleh(e.url)) { e.preventDefault(); bukaLuar(e.url); } };
  wc.on('will-navigate', cek);
  wc.on('will-redirect', cek);
  wc.setWindowOpenHandler(({url}) => {
    if (boleh(url)) return {action: 'allow', overrideBrowserWindowOptions: {parent: jendela, autoHideMenuBar: true, width: 620, height: 760}};
    bukaLuar(url);
    return {action: 'deny'};
  });
  wc.on('did-create-window', w => jaga(w.webContents));
  menuKlikKanan(wc);
}
function menuKlikKanan(wc) {
  wc.on('context-menu', (_, p) => {
    const m = [];
    if (p.isEditable) m.push({label: 'Potong', role: 'cut', enabled: p.editFlags.canCut});
    if (p.isEditable || p.selectionText) m.push({label: 'Salin', role: 'copy', enabled: p.editFlags.canCopy});
    if (p.isEditable) m.push({label: 'Tempel', role: 'paste', enabled: p.editFlags.canPaste});
    if (p.mediaType === 'image') m.push({label: 'Simpan gambar', click: () => wc.downloadURL(p.srcURL)});
    if (m.length) Menu.buildFromTemplate(m).popup();
  });
}
const disiapkan = new Set();
function siapkanSesi(id) {
  const s = sesi(id);
  if (disiapkan.has(id)) return s;
  disiapkan.add(id);
  // Mikrofon: hanya suara, hanya https://muse.ai, hanya akun yang sedang terbuka. Selain itu ditolak.
  const suara = asal => { try { return new URL(asal).origin === 'https://muse.ai' && id === aktif && jendela.isVisible() && !jendela.isMinimized(); } catch { return false; } };
  const ringan = ['fullscreen', 'clipboard-sanitized-write'];
  s.setPermissionRequestHandler((wc, izin, jawab, d) => jawab(izin === 'media' ? d.mediaTypes?.length === 1 && d.mediaTypes[0] === 'audio' && suara(d.securityOrigin || d.requestingUrl) : ringan.includes(izin) && boleh(d.requestingUrl)));
  s.setPermissionCheckHandler((wc, izin, asal, d) => izin === 'media' ? d.mediaType === 'audio' && suara(asal) : ringan.includes(izin) && boleh(asal));
  s.on('will-download', (_, d) => {
    const f = namaBebas(app.getPath('downloads'), d.getFilename());
    d.setSavePath(f);
    pesan('Mengunduh ' + path.basename(f) + '…');
    d.once('done', (_, hasil) => {
      pesan(hasil === 'completed' ? `Tersimpan di folder Downloads: ${path.basename(f)}` : 'Unduhan gagal. Coba lagi.');
      if (hasil === 'completed' && process.platform === 'win32') shell.showItemInFolder(f);
    });
  });
  return s;
}
function namaBebas(folder, nama) {
  const {name, ext} = path.parse(path.basename(nama || 'unduhan'));
  for (let n = 0; ; n++) { const f = path.join(folder, name + (n ? ` (${n})` : '') + ext); if (!fs.existsSync(f)) return f; }
}
function buatMuse(id) {
  siapkanSesi(id);
  const v = new WebContentsView({webPreferences: {partition: 'persist:' + id, preload: path.join(__dirname, 'mikrofon.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false}});
  const wc = v.webContents;
  v.setBackgroundColor('#0e0b07');
  jaga(wc);
  for (const n of ['did-navigate', 'did-navigate-in-page', 'did-start-loading', 'did-stop-loading']) wc.on(n, () => { if (id === aktif) tulisAlamat(); });
  wc.on('did-fail-load', (_, kode, __, ___, utama) => { if (utama && kode !== -3 && id === aktif) pesan('Muse tidak bisa dibuka. Periksa internet, lalu klik Muat ulang.'); });
  wc.on('render-process-gone', (_, d) => {
    if (hidup.get(id) !== v || d.reason === 'clean-exit') return;
    const ini = id === aktif;
    lepas(id);
    if (ini) { keDaftar(); pesan('Halaman akun tertutup sendiri. Buka lagi akunnya.'); }
  });
  wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F5') { e.preventDefault(); muatUlang(); } });
  return v;
}
const kini = () => aktif ? hidup.get(aktif) : null;
const hentikanMik = v => v.webContents.executeJavaScript('window.__sugiMik&&window.__sugiMik();0').catch(() => {});

function buka(id) {
  if (!cariAkun(id)) return;
  if (id !== aktif) { giliran++; const l = kini(); if (l) hentikanMik(l); }
  aktif = id;
  let v = hidup.get(id);
  if (v) hidup.delete(id);
  else {
    v = buatMuse(id);
    const u = jejak.get(id);
    v.webContents.loadURL(u && boleh(u) ? u : MUSE).catch(() => {});
    jendela.contentView.addChildView(v);
  }
  hidup.set(id, v);
  for (const x of [...hidup.keys()].slice(0, -MAKS_HIDUP)) lepas(x);
  ubahAkun(id, {dibuka: Date.now()});
  perlihatkan(true);
  gambarTab(); tulisAlamat();
}
function lepas(id) {
  const v = hidup.get(id);
  if (!v) return;
  hidup.delete(id);
  const u = v.webContents.getURL();
  if (boleh(u)) jejak.set(id, u);
  sesi(id).cookies.flushStore().catch(() => {});
  if (!jendela.isDestroyed()) jendela.contentView.removeChildView(v);
  v.webContents.close();
}
function perlihatkan(ya) {
  bilah.setVisible(ya);
  for (const [id, v] of hidup) v.setVisible(ya && id === aktif);
  tata();
  (ya ? kini() : jendela).webContents.focus();
}
function tata() {
  if (jendela.isDestroyed()) return;
  const {width, height} = jendela.getContentBounds();
  bilah.setBounds({x: 0, y: 0, width, height: TINGGI_BILAH});
  for (const v of hidup.values()) v.setBounds({x: 0, y: TINGGI_BILAH, width, height: Math.max(0, height - TINGGI_BILAH)});
}
function gambarTab() { if (bilah) bilah.webContents.send('bilah-tab', akun().map(a => ({id: a.id, nama: a.nama, kuota: a.kuota, ini: a.id === aktif}))); }
function tulisAlamat() {
  const v = kini(); if (!v) return;
  let h = 'muse.ai'; try { h = new URL(v.webContents.getURL()).hostname || h; } catch { /* belum ada */ }
  bilah.webContents.send('bilah-alamat', (v.webContents.isLoading() ? '⏳ Memuat ' : '🔒 ') + h);
}
function muatUlang() { const v = kini(); if (!v) return; if (v.webContents.getURL()) v.webContents.reload(); else v.webContents.loadURL(MUSE).catch(() => {}); }
function keDaftar() {
  giliran++;
  const v = kini(); if (v) hentikanMik(v);
  aktif = null;
  if (!jendela) return;
  js('keAwal()');
  perlihatkan(false);
}

// ---------- Memasang skill ke kolom chat ----------
const jeda = ms => new Promise(y => setTimeout(y, ms));
async function pasang(id, skill) {
  const x = Konten.cari(skill);
  if (!x) return pesan('Skill tidak ditemukan.');
  buka(id);
  const g = ++giliran, batal = () => g !== giliran || id !== aktif || !kini();
  const jalan = k => kini().webContents.executeJavaScript(k, true).catch(() => null);
  const diMuse = () => { try { return cocok(new URL(kini().webContents.getURL()).hostname, 'muse.ai'); } catch { return false; } };
  let r, ganti = false;
  for (let ke = 0; ke <= 20 && !batal(); ke++) {
    r = diMuse() && !kini().webContents.isLoadingMainFrame() ? await jalan(Pemasang.isi(x.teks, ganti)) : null;
    if (batal()) return;
    if (r === 'OK') break;
    if (r === 'ADA_ISI') {
      const {response} = await tanya({message: 'Kolom chat sudah berisi tulisan', detail: `Ganti tulisan itu dengan ${x.judul}?`, buttons: ['Ganti', 'Batal'], cancelId: 1});
      if (response !== 0) return;
      ganti = true; continue;
    }
    if (ke === 0) pesan('Menunggu kolom chat Muse…');
    await jeda(1000);
  }
  if (batal()) return;
  if (r !== 'OK') {
    clipboard.writeText(x.teks);
    return tanya({message: 'Kolom chat belum ditemukan', detail: 'Teksnya sudah disalin. Pastikan akun ini sudah login, buka chat baru, klik kolom chat, lalu tekan Ctrl + V.', buttons: ['Mengerti']});
  }
  const harus = Pemasang.hitung(x.teks);
  for (let paksa = false; ; paksa = true) {
    await jeda(paksa ? 1200 : 900);
    if (batal()) return;
    const n = await jalan(Pemasang.cek);
    if (batal()) return;
    if (n >= harus * .98 && n <= harus * 1.02 + 4) {
      ubahAkun(id, {pasang: {...cariAkun(id).pasang, [skill]: x.versi, ...(skill === 'aturan-2' ? {aturan: x.versi} : {})}});
      return pesan(`${x.judul} sudah terisi. Tekan kirim di Muse.`);
    }
    if (n > 0 || paksa) break;
    await jalan(Pemasang.paksa(x.teks));
  }
  clipboard.writeText(x.teks);
  tanya({message: 'Teks belum masuk utuh', detail: 'Jangan dikirim dulu. ' + (skill === 'aturan' ? 'Hapus isi kolom chat, lalu pakai tombol Pesan 1 dan Pesan 2 di menu Aktifkan semua aturan.' : 'Teksnya sudah disalin. Hapus isi kolom chat, lalu tekan Ctrl + V.'), buttons: ['Mengerti']});
}

// ---------- Kode member ----------
const server = JSON.parse(fs.readFileSync(path.join(__dirname, '../isi/server.json'), 'utf8'));
/** 1 benar, 0 salah, -1 gangguan. Salah hanya bila server benar-benar menjawab kodenya tidak ada. */
async function tanyaKode(kode) {
  try {
    const r = await net.fetch(server.alamat + '/rest/v1/rpc/cek_kode', {method: 'POST', headers: {apikey: server.kunci, 'Content-Type': 'application/json'}, body: JSON.stringify({k: kode}), signal: AbortSignal.timeout(20000)});
    if (r.status !== 200) return -1;
    const j = await r.json();
    return Array.isArray(j) ? +(j.length > 0) : -1;
  } catch { return -1; }
}
const terbuka = () => !!catatan.baca('kode', '');
const simpanKode = k => { catatan.tulis('kode', k); catatan.tulis('kodeWaktu', Date.now()); };
async function masukKode(isi) {
  const k = String(isi).replace(/\s/g, '').toUpperCase(), r = k ? await tanyaKode(k) : 0;
  if (r === 1) simpanKode(k);
  js(`hasilKode(${r})`);
}
/** Kode yang dihapus admin menutup aplikasi lagi. Tanpa internet, aplikasi tetap terbuka. Akun di PC tidak dihapus. */
async function periksaKode() {
  const lama = Date.now() - catatan.baca('kodeWaktu', 0), k = catatan.baca('kode', '');
  if (periksaJalan || !k || (lama >= 0 && lama <= JARAK_KODE)) return;
  periksaJalan = true;
  const r = await tanyaKode(k);
  periksaJalan = false;
  if (r === 1) simpanKode(k);
  if (r === 0) { catatan.tulis('kode', ''); keDaftar(); }
}

// ---------- Jembatan ke tampilan ----------
const potong = (t, n) => String(t).trim().slice(0, n);
async function keChrome(alamat, ruang) {
  if (!await Chrome.buka(alamat, ruang)) { pesan('Chrome belum terpasang. Pasang Google Chrome dulu, lalu coba lagi.'); return false; }
  return true;
}
function salinGpt(skill, singkat) { const t = Konten.teksGpt(skill, singkat); if (t) clipboard.writeText(t); return t; }
const BISA = {
  data: () => JSON.stringify({akun: akun(), didukung: true, versi: app.getVersion(), nomor: +app.getVersion().split('.')[2], terbaru: Konten.terbaru()}),
  katalog: () => Konten.baca('katalog.json'), kabar: () => Konten.baca('kabar.json'), gpt: () => Konten.baca('gpt.json'),
  tambah: tambahAkun, buka, hapus: hapusAkun, pasang,
  nama: (id, t) => { t = potong(t, 30); if (t) ubahAkun(id, {nama: t}); segar(); },
  catatan: (id, t) => { ubahAkun(id, {catatan: potong(t, 120)}); segar(); },
  kuota: (id, y) => { ubahAkun(id, {kuota: !!y}); segar(); },
  salin: id => { const x = Konten.cari(id); if (x) { clipboard.writeText(x.teks); pesan('Teks disalin.'); } },
  terkunci: () => !terbuka(), masukKode,
  notifikasiAktif, mintaNotifikasi: () => aturNotifikasi(true), kabarDibaca() {},
  /** true satu kali saja, bila aplikasi dibuka dari notifikasi. */
  dariNotifikasi: () => { const y = bukaKabar; bukaKabar = false; return y; },
  tutup: () => { if (aktif) perlihatkan(true); },
  tautan: u => { if (/^https:\/\//.test(u)) bukaLuar(u); },
  flow: () => catatan.baca('flow', '[]'), simpanFlow: t => simpanDaftar('flow', t),
  akunGpt: () => catatan.baca('gpt', '[]'), simpanAkunGpt: t => simpanDaftar('gpt', t),
  bukaFlow: (id, email) => keChrome(`${FLOW}?authuser=${encodeURIComponent(email)}`, id),
  salinGpt: (id, singkat) => { if (salinGpt(id, singkat)) pesan('Teks disalin.'); },
  /** Teks skill diisikan lewat alamatnya dan disalin sebagai cadangan. Menekan Kirim tetap oleh pengguna. */
  bukaGpt: async (skill, singkat, id) => {
    let alamat = CHATGPT, terisi = false;
    if (skill) {
      const t = salinGpt(skill, singkat);
      if (!t) return;
      const isi = CHATGPT + '?q=' + encodeURIComponent(t);
      if (terisi = isi.length <= BATAS_ALAMAT) alamat = isi;
    }
    if (await keChrome(alamat, id) && skill) pesan(terisi ? 'Tekan Kirim di ChatGPT. Kalau kolomnya kosong, tekan Ctrl + V di sana.' : 'Skill disalin. Klik kolom chat di ChatGPT, tekan Ctrl + V, lalu kirim.');
  },
  pluginGpt: id => keChrome(CHATGPT + 'plugins', id),
  bukaStudio: () => { pesan('Pakai kode Sugi Studio, bukan kode Sugi Paralel.'); keChrome(Konten.studio()); },
  bukaCapcut: async () => { if (!await Chrome.capcut()) { pesan('CapCut belum terpasang di PC ini. Situsnya dibuka.'); keChrome('https://www.capcut.com/'); } },
  bukaClaude: () => keChrome('https://claude.ai/'), bukaSuno: () => keChrome('https://suno.com/'), bukaEleven: () => keChrome('https://elevenlabs.io/'),
  masukGoogle() {},
};
ipcMain.on('sugi', (e, n, a) => {
  let r = null;
  try {
    // Hanya tampilan milik aplikasi yang didengar.
    if (e.sender === jendela?.webContents && e.senderFrame?.url.startsWith('sugi://tampilan/') && Object.hasOwn(BISA, n)) r = BISA[n](...a);
  } catch (x) { console.error(n, x); }
  if (r instanceof Promise) { r.catch(x => console.error(n, x)); r = null; }
  e.returnValue = r ?? null;
});
ipcMain.on('bilah', (e, n, id) => {
  if (e.sender !== bilah?.webContents) return;
  if (n === 'siap') { gambarTab(); tulisAlamat(); }
  if (n === 'daftar') keDaftar();
  if (n === 'buka') buka(id);
  if (n === 'tambah') tambahAkun();
  if (n === 'ulang') muatUlang();
  if (n === 'mundur') { const h = kini()?.webContents.navigationHistory; if (h?.canGoBack()) h.goBack(); else keDaftar(); }
  if (n === 'skill' && aktif) { js(`bukaSkill(${JSON.stringify(aktif)})`); perlihatkan(false); }
});

// ---------- Notifikasi kabar ----------
// Hanya bila pengguna menyalakannya: aplikasi ikut menyala bersama Windows tanpa jendela, lalu menunggu di pojok kanan bawah layar.
function notifikasiAktif() { return catatan.baca('notif', false) === true; }
function aturNotifikasi(ya) {
  catatan.tulis('notif', ya);
  terapkanNotifikasi();
  if (ya) pesan('Notifikasi aktif. Sugi Paralel tetap menunggu di pojok kanan bawah layar walaupun jendelanya ditutup.');
  else if (jendela) js('segar()'); else app.quit();
}
function terapkanNotifikasi() {
  const ya = notifikasiAktif();
  if (app.isPackaged) app.setLoginItemSettings({openAtLogin: ya, args: ['--senyap']});
  if (!ya) { baki?.destroy(); baki = null; return; }
  if (baki) return;
  baki = new Tray(nativeImage.createFromPath(path.join(__dirname, '../isi/ikon.png')).resize({width: 32, height: 32}));
  baki.setToolTip('Sugi Paralel');
  baki.setContextMenu(Menu.buildFromTemplate([{label: 'Buka Sugi Paralel', click: tampilkan}, {label: 'Matikan notifikasi kabar', click: () => aturNotifikasi(false)}, {type: 'separator'}, {label: 'Keluar', click: () => app.quit()}]));
  baki.on('click', tampilkan);
}
let pemberitahuan;
function kabari() {
  const k = Konten.kabarAtas(), lama = catatan.baca('kabarTerakhir');
  if (!k || k.id === lama) return;
  catatan.tulis('kabarTerakhir', k.id);
  // Pertama kali dipasang: kabar lama tidak perlu diberitahukan.
  if (lama === undefined || !notifikasiAktif() || !terbuka() || jendela?.isFocused()) return;
  // Disimpan di luar fungsi, supaya kliknya tetap didengar.
  pemberitahuan = new Notification({title: k.judul, body: String(k.isi).slice(0, 180), icon: path.join(__dirname, '../isi/ikon.png')});
  pemberitahuan.on('click', () => {
    if (jendela) { tampilkan(); keDaftar(); js("terkunciAtauKabar()"); } else { bukaKabar = true; tampilkan(); }
  });
  pemberitahuan.show();
}

// ---------- Jendela ----------
function tampilkan() {
  if (!jendela) return buatJendela();
  if (jendela.isMinimized()) jendela.restore();
  jendela.show(); jendela.focus();
}
function buatJendela() {
  jendela = new BrowserWindow({width: 1180, height: 820, minWidth: 380, minHeight: 520, backgroundColor: '#0e0b07', title: 'Sugi Paralel', show: false, webPreferences: {preload: path.join(__dirname, 'jembatan.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false}});
  const tetap = wc => { wc.on('will-navigate', e => e.preventDefault()); wc.setWindowOpenHandler(() => ({action: 'deny'})); };
  tetap(jendela.webContents); menuKlikKanan(jendela.webContents);
  bilah = new WebContentsView({webPreferences: {preload: path.join(__dirname, 'bilah-jembatan.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false}});
  tetap(bilah.webContents);
  bilah.setVisible(false);
  jendela.contentView.addChildView(bilah);
  bilah.webContents.loadURL('sugi://tampilan/bilah.html');
  jendela.on('resize', tata);
  jendela.on('focus', periksaKode);
  jendela.on('minimize', () => { const v = kini(); if (v) hentikanMik(v); });
  jendela.once('ready-to-show', () => jendela.show());
  jendela.on('close', () => { giliran++; aktif = null; for (const id of [...hidup.keys()]) lepas(id); });
  jendela.on('closed', () => { bilah.webContents?.close(); jendela = bilah = null; if (!notifikasiAktif()) app.quit(); });
  jendela.loadURL('sugi://tampilan/index.html');
}
async function perbaruiKonten() {
  const r = await Promise.all(['katalog.json', 'kabar.json', 'gpt.json', 'windows.json'].map(Konten.perbarui));
  if (r.some(Boolean)) js('muatUlangKonten()');
  kabari();
}
if (!app.isPackaged) globalThis.sugiUji = {perbaruiKonten, baki: () => baki};
app.on('second-instance', (_, a) => { if (catatan && !a.includes('--senyap')) tampilkan(); });
// Setelah jendela ditutup, yang menentukan lanjut atau keluar ada di buatJendela.
app.on('window-all-closed', () => {});
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  catatan = new Simpanan(app.getPath('userData'));
  const akar = path.join(__dirname, '../isi/tampilan');
  protocol.handle('sugi', r => {
    const u = new URL(r.url), n = decodeURIComponent(u.pathname).slice(1), f = /^bilah\.(html|js)$/.test(n) ? path.join(__dirname, n) : path.join(akar, n);
    if (u.host !== 'tampilan' || (!f.startsWith(akar + path.sep) && path.dirname(f) !== __dirname)) return new Response('', {status: 404});
    return net.fetch(pathToFileURL(f).href).catch(() => new Response('', {status: 404}));
  });
  bersihkan();
  terapkanNotifikasi();
  if (!(process.argv.includes('--senyap') && notifikasiAktif())) buatJendela();
  perbaruiKonten(); periksaKode();
  setInterval(perbaruiKonten, 3 * 3600e3);
  setInterval(periksaKode, 3600e3);
  // Login akun yang terbuka disimpan ke PC tiap 2 detik, supaya tidak hilang bila listrik padam.
  setInterval(() => { if (aktif) sesi(aktif).cookies.flushStore().catch(() => {}); }, 2000);
});
