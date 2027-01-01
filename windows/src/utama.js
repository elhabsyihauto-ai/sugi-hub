'use strict';
const {app, BrowserWindow, WebContentsView, Menu, Notification, Tray, clipboard, dialog, ipcMain, nativeImage, net, protocol, session, shell, systemPreferences, View} = require('electron');
const fs = require('node:fs'), path = require('node:path'), {randomUUID} = require('node:crypto'), {pathToFileURL} = require('node:url');
const Simpanan = require('./simpanan'), Konten = require('./konten'), Chrome = require('./chrome'), Pemasang = require('./pemasang'), Pembaruan = require('./pembaruan');

const MUSE = 'https://muse.ai/', FLOW = 'https://labs.google/fx/tools/flow', CHATGPT = 'https://chatgpt.com/', BATAS_ALAMAT = 7900;
/** Situs yang dibuka di dalam aplikasi. Selain ini dibuka di browser. */
const DALAM = ['muse.ai', 'meta.com', 'meta.ai', 'facebook.com', 'instagram.com'];
const TINGGI_BILAH = 87, MAKS_HIDUP = 3, JARAK_KODE = 12 * 3600e3;
/** Akun yang sedang dibuka saat aplikasi tertutup dibuka lagi, selama belum lewat dari ini. Sama dengan versi Android. */
const BATAS_PULIH = 15 * 60e3;

if (!app.isPackaged && process.env.SUGI_DATA) app.setPath('userData', process.env.SUGI_DATA);
if (!app.requestSingleInstanceLock()) app.exit();
app.setAppUserModelId('com.suhudigital.sugiparalel');
protocol.registerSchemesAsPrivileged([{scheme: 'sugi', privileges: {standard: true, secure: true}}]);

let catatan, jendela, bilah, aktif = null, giliran = 0, periksaJalan = false, baki = null, bukaKabar = false;
/** Halaman akun yang sedang hidup, urut dari yang paling lama dipakai. */
const hidup = new Map(), jejak = new Map();
/** [kiri, kanan] saat dua akun berdampingan, atau null. aktif = yang terakhir diklik di antara keduanya. */
let pasangan = null, pembatas;
const tampak = () => pasangan || (aktif ? [aktif] : []);
/** Unduhan yang sedang berjalan: butir unduhan -> id akunnya. */
const unduhan = new Map();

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
  const dipakai = r => [...JSON.parse(catatan.baca('flow', '[]')), ...JSON.parse(catatan.baca('gpt', '[]') || '[]'), ...JSON.parse(catatan.baca('claude', '[]'))].some(a => a.id === r);
  for (const r of catatan.baca('hapusRuang', [])) if (dipakai(r) || await Chrome.buang(r)) catatan.tulis('hapusRuang', catatan.baca('hapusRuang', []).filter(x => x !== r));
}
/** Menyimpan daftar akun Flow, ChatGPT, atau Claude. Ruang Chrome akun yang hilang dari daftar ikut dihapus. */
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
const mikDiblokir = () => ['denied', 'restricted'].includes(systemPreferences.getMediaAccessStatus?.('microphone'));
let menunjukkanMik = false;
async function petunjukMik() {
  if (menunjukkanMik) return;
  menunjukkanMik = true;
  const {response} = await tanya({message: 'Mikrofon diblokir oleh Windows', detail: 'Klik Buka Pengaturan, lalu nyalakan "Microphone access" dan "Let desktop apps access your microphone". Setelah itu klik lagi tombol mikrofon di Muse.', buttons: ['Buka Pengaturan', 'Nanti'], cancelId: 1});
  menunjukkanMik = false;
  if (response === 0) shell.openExternal('ms-settings:privacy-microphone').catch(() => {});
}
const disiapkan = new Set();
function siapkanSesi(id) {
  const s = sesi(id);
  if (disiapkan.has(id)) return s;
  disiapkan.add(id);
  // Mikrofon: hanya suara, hanya https://muse.ai, hanya akun yang sedang terbuka. Selain itu ditolak.
  const suara = asal => { try { return new URL(asal).origin === 'https://muse.ai' && tampak().includes(id) && jendela.isVisible() && !jendela.isMinimized(); } catch { return false; } };
  const ringan = ['fullscreen', 'clipboard-sanitized-write'];
  s.setPermissionRequestHandler((wc, izin, jawab, d) => {
    if (izin !== 'media') return jawab(ringan.includes(izin) && boleh(d.requestingUrl));
    const ya = d.mediaTypes?.length === 1 && d.mediaTypes[0] === 'audio' && suara(d.securityOrigin || d.requestingUrl);
    jawab(ya);
    // Hanya memberi petunjuk. Yang memblokir tetap Windows sendiri, jadi laporan yang keliru tidak mematikan mikrofon yang sebenarnya bisa.
    if (ya && mikDiblokir()) petunjukMik();
  });
  s.setPermissionCheckHandler((wc, izin, asal, d) => izin === 'media' ? d.mediaType === 'audio' && suara(asal) : ringan.includes(izin) && boleh(asal));
  s.on('will-download', (_, d) => {
    const f = namaBebas(app.getPath('downloads'), d.getFilename());
    d.setSavePath(f);
    unduhan.set(d, id);
    pesan('Mengunduh ' + path.basename(f) + '…');
    d.once('done', (_, hasil) => {
      unduhan.delete(d);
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
    const ini = id === aktif, lain = pasangan?.find(x => x !== id);
    if (tampak().includes(id)) pasangan = null;
    lepas(id);
    if (lain) { aktif = null; buka(lain); pesan('Halaman akun sebelahnya tertutup sendiri. Klik namanya untuk membuka lagi.'); }
    else if (ini) { keDaftar(); pesan('Halaman akun tertutup sendiri. Buka lagi akunnya.'); }
  });
  wc.on('focus', () => { if (pasangan?.includes(id) && id !== aktif) { aktif = id; ubahAkun(id, {dibuka: Date.now()}); gambarTab(); tulisAlamat(); } });
  wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F5') { e.preventDefault(); muatUlang(); } });
  return v;
}
const kini = () => aktif ? hidup.get(aktif) : null;
const hentikanMik = v => v.webContents.executeJavaScript('window.__sugiMik&&window.__sugiMik();0').catch(() => {});

function buka(id) {
  if (!cariAkun(id)) return;
  const lama = tampak();
  if (pasangan && !pasangan.includes(id)) pasangan = pasangan.map(x => x === aktif ? id : x);
  aktif = id;
  if (!lama.includes(id)) giliran++;
  tinggalkan(lama);
  let v = hidup.get(id);
  if (v) hidup.delete(id);
  else {
    v = buatMuse(id);
    const u = jejak.get(id);
    v.webContents.loadURL(u && boleh(u) ? u : MUSE).catch(() => {});
    jendela.contentView.addChildView(v);
  }
  hidup.set(id, v);
  // Yang sedang tampak atau masih mengunduh tidak dilepas.
  for (const x of [...hidup.keys()]) if (hidup.size > MAKS_HIDUP && !tampak().includes(x) && ![...unduhan.values()].includes(x)) lepas(x);
  ubahAkun(id, {dibuka: Date.now()});
  perlihatkan(true);
  gambarTab(); tulisAlamat();
}
/** Menghentikan rekaman di akun yang tidak tampak lagi. */
function tinggalkan(lama) { for (const x of lama) if (!tampak().includes(x) && hidup.has(x)) hentikanMik(hidup.get(x)); }
/** Dua akun Muse kiri dan kanan. Yang kedua adalah akun lain yang terakhir dipakai. */
function dampingkan() {
  if (!aktif) return;
  if (pasangan) { const lama = tampak(); pasangan = null; tinggalkan(lama); perlihatkan(true); gambarTab(); tulisAlamat(); return; }
  const lain = akun().filter(a => a.id !== aktif).sort((a, b) => b.dibuka - a.dibuka)[0], kiri = aktif;
  if (!lain) return pesan('Tambah satu akun lagi dulu, lalu klik Berdampingan.');
  pasangan = [kiri, lain.id];
  buka(lain.id);
  pesan('Klik salah satu sisi untuk memakainya. Klik nama akun lain untuk menggantinya.');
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
  for (const [id, v] of hidup) v.setVisible(ya && tampak().includes(id));
  pembatas.setVisible(ya && !!pasangan);
  tata();
  (ya ? kini() : jendela).webContents.focus();
}
function tata() {
  if (jendela.isDestroyed()) return;
  const {width, height} = jendela.getContentBounds();
  bilah.setBounds({x: 0, y: 0, width, height: TINGGI_BILAH});
  const y = TINGGI_BILAH, tinggi = Math.max(0, height - y), kiri = Math.floor(width / 2) - 2;
  for (const [id, v] of hidup) {
    if (pasangan?.includes(id)) v.setBounds(id === pasangan[0] ? {x: 0, y, width: kiri, height: tinggi} : {x: kiri + 4, y, width: width - kiri - 4, height: tinggi});
    else v.setBounds({x: 0, y, width, height: tinggi});
  }
  pembatas.setBounds({x: kiri, y, width: 4, height: tinggi});
}
function gambarTab() { if (bilah) bilah.webContents.send('bilah-tab', akun().map(a => ({id: a.id, nama: a.nama, kuota: a.kuota, ini: a.id === aktif, samping: !!pasangan?.includes(a.id) && a.id !== aktif}))); }
function tulisAlamat() {
  const v = kini(); if (!v) return;
  let h = 'muse.ai'; try { h = new URL(v.webContents.getURL()).hostname || h; } catch { /* belum ada */ }
  bilah.webContents.send('bilah-alamat', (pasangan ? cariAkun(aktif)?.nama + ' · ' : '') + (v.webContents.isLoading() ? '⏳ Memuat ' : '🔒 ') + h);
}
function muatUlang() { const v = kini(); if (!v) return; if (v.webContents.getURL()) v.webContents.reload(); else v.webContents.loadURL(MUSE).catch(() => {}); }
/** Mencatat akun dan halaman yang sedang dibuka. Tidak ditulis ulang bila tidak ada yang berubah. */
function titipkan() {
  if (!aktif) return;
  const t = {aktif, pasangan, halaman: Object.fromEntries(tampak().filter(x => hidup.has(x)).map(x => [x, hidup.get(x).webContents.getURL()]))}, l = catatan.baca('titipan');
  if (l && Date.now() - l.waktu < 60e3 && JSON.stringify({...l, waktu: 0}) === JSON.stringify({...t, waktu: 0})) return;
  catatan.tulis('titipan', {...t, waktu: Date.now()});
}
function pulihkan() {
  const t = catatan.baca('titipan');
  if (!t || aktif || !terbuka() || !cariAkun(t.aktif) || !(Math.abs(Date.now() - t.waktu) < BATAS_PULIH)) return;
  for (const [x, u] of Object.entries(t.halaman)) jejak.set(x, u);
  if (t.pasangan?.every(cariAkun)) {
    pasangan = t.pasangan;
    aktif = pasangan.find(x => x !== t.aktif);
    buka(aktif);
  }
  buka(t.aktif);
}
function keDaftar() {
  giliran++;
  const lama = tampak();
  aktif = pasangan = null;
  if (catatan.baca('titipan')) catatan.tulis('titipan', null);
  tinggalkan(lama);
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
  const g = ++giliran, batal = () => g !== giliran || !tampak().includes(id) || !hidup.has(id);
  const jalan = k => hidup.get(id).webContents.executeJavaScript(k, true).catch(() => null);
  const diMuse = () => { try { return cocok(new URL(hidup.get(id).webContents.getURL()).hostname, 'muse.ai'); } catch { return false; } };
  let r, ganti = false;
  for (let ke = 0; ke <= 20 && !batal(); ke++) {
    r = diMuse() && !hidup.get(id).webContents.isLoadingMainFrame() ? await jalan(Pemasang.isi(x.teks, ganti)) : null;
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
/** Isi loker member. null = belum disiapkan admin atau kodenya tidak aktif. Gangguan dilempar. */
async function loker(n) {
  const r = await net.fetch(server.alamat + '/rest/v1/rpc/ambil_plugin', {method: 'POST', headers: {apikey: server.kunci, 'Content-Type': 'application/json'}, body: JSON.stringify({k: catatan.baca('kode', ''), n}), signal: AbortSignal.timeout(30000)});
  const j = r.status === 200 ? await r.json() : null;
  if (!Array.isArray(j)) throw new Error('server menjawab ' + r.status);
  return j.length ? String(j[0].isi) : null;
}
/** Isi yang terlalu besar untuk tabel disimpan sebagai berkas bernama acak. Namanya hanya diberikan kepada kode member yang aktif. */
async function berkasLoker(isi) {
  const nama = isi.slice(7).trim();
  if (!/^[A-Za-z0-9][\w.-]*$/.test(nama)) throw new Error('nama berkas salah');
  const r = await net.fetch(server.alamat + '/storage/v1/object/public/loker/' + nama, {signal: AbortSignal.timeout(600000)});
  if (r.status !== 200) throw new Error('berkas menjawab ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}
const berkasTema = n => path.join(app.getPath('userData'), n);
function simpananTema(n) { try { return fs.readFileSync(berkasTema(n), 'utf8'); } catch { return '{}'; } }
/** Daftar tema Claude, disimpan di PC. Gambarnya besar, jadi hanya diambil bila versinya berubah. */
async function perbaruiTema() {
  let hasil = 0;
  try {
    const baru = await loker('claude-tema');
    if (baru !== null) {
      const t = JSON.parse(baru);
      if (!Array.isArray(t.tema)) throw new Error('daftar tema rusak');
      if (baru !== simpananTema('tema-claude.json')) { await fs.promises.writeFile(berkasTema('tema-claude.json'), baru); hasil = 1; }
      if (t.gambar && t.gambar !== JSON.parse(simpananTema('gambar-claude.json')).versi) {
        let g = await loker('claude-gambar'); if (g?.startsWith('berkas:')) g = (await berkasLoker(g)).toString('utf8');
        if (g !== null && JSON.parse(g).isi) { await fs.promises.writeFile(berkasTema('gambar-claude.json'), g); hasil = 1; }
      }
    }
  } catch (x) { console.error('tema', x); hasil = -1; }
  js(`hasilTema(${hasil})`);
}
/** File plugin hanya ada di server dan hanya untuk kode member yang aktif. */
async function simpanPlugin(n) {
  const nama = {gpt: 'sugi-gpt.zip', claude: 'Sugi-claude-video.zip'}[n];
  if (!nama) return;
  let hasil = -1;
  try {
    const isi = await loker(n);
    if (isi === null) hasil = 0;
    else {
      const b = isi.startsWith('berkas:') ? await berkasLoker(isi) : Buffer.from(isi, 'base64');
      if (b.subarray(0, 2).toString() !== 'PK') throw new Error('isi plugin rusak');
      await fs.promises.writeFile(path.join(app.getPath('downloads'), nama), b);
      hasil = 1;
    }
  } catch (x) { console.error('plugin', x); }
  js(`hasilPlugin(${hasil})`);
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
  data: () => JSON.stringify({akun: akun(), didukung: true, versi: app.getVersion(), nomor: +app.getVersion().split('.')[2], terbaru: Konten.terbaru().nomor}),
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
  akunClaude: () => catatan.baca('claude', '[]'), simpanAkunClaude: t => simpanDaftar('claude', t),
  bukaClaude: async (id, kalimat) => {
    if (kalimat) clipboard.writeText(kalimat);
    if (await keChrome('https://claude.ai/' + (kalimat ? 'new?q=' + encodeURIComponent(kalimat) : ''), id) && kalimat) pesan('Tekan Kirim di Claude. Kalau kolomnya kosong, tekan Ctrl + V di sana.');
  },
  tema: () => simpananTema('tema-claude.json'), gambarTema: () => simpananTema('gambar-claude.json'), perbaruiTema,
  halamanPluginClaude: id => keChrome('https://claude.ai/customize/plugins', id), simpanPlugin,
  bukaSuno: () => keChrome('https://suno.com/'), bukaEleven: () => keChrome('https://elevenlabs.io/'),
  masukGoogle() {}, perbarui,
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
  if (n === 'samping') dampingkan();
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

// ---------- Memperbarui aplikasi ----------
let memperbarui = false;
async function perbarui() {
  if (memperbarui) return;
  memperbarui = true;
  const v = Konten.terbaru();
  let akhir = -1;
  try {
    pesan('Mengunduh versi baru…');
    const f = await Pembaruan.unduh(v, n => { if (n >= akhir + 2) { akhir = n; pesan(`Mengunduh versi baru… ${n}%`); } });
    if (unduhan.size && !await relakanUnduhan()) return pesan('Pembaruan ditunda. Klik lagi tombol versi baru setelah unduhan selesai.');
    pesan('Memasang versi baru. Aplikasi menutup sebentar, lalu terbuka lagi.');
    if (app.isPackaged) await Pembaruan.pasang(f); else globalThis.sugiUji.pemasang = f;
    if (app.isPackaged) { relakan = true; app.quit(); }
  } catch (e) {
    console.error('perbarui', e);
    pesan('Pembaruan otomatis belum berhasil. Pemasangnya dibuka lewat browser: unduh, lalu buka filenya.');
    bukaLuar(Pembaruan.alamat(v.nomor));
  } finally { memperbarui = false; }
}

// ---------- Jendela ----------
/** Menutup aplikasi saat unduhan berjalan akan memutusnya, jadi ditanyakan dulu. */
let relakan = false, bertanya = false, mauKeluar = false;
async function relakanUnduhan() {
  const {response} = await tanya({type: 'warning', message: 'Unduhan belum selesai', detail: `Masih ada ${unduhan.size} berkas yang sedang diunduh. Kalau ditutup sekarang, unduhannya terputus.`, buttons: ['Tunggu selesai', 'Tutup saja'], defaultId: 0, cancelId: 0});
  return response === 1;
}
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
  pembatas = new View(); pembatas.setBackgroundColor('#e0a83a'); pembatas.setVisible(false);
  jendela.contentView.addChildView(pembatas);
  bilah.webContents.loadURL('sugi://tampilan/bilah.html');
  jendela.on('resize', tata);
  jendela.on('focus', periksaKode);
  jendela.on('minimize', () => { for (const x of tampak()) if (hidup.has(x)) hentikanMik(hidup.get(x)); });
  jendela.once('ready-to-show', () => jendela.show());
  jendela.on('close', e => {
    if (unduhan.size && !relakan) {
      e.preventDefault();
      const keluar = mauKeluar; mauKeluar = false;
      if (bertanya) return;
      bertanya = true;
      relakanUnduhan().then(y => { bertanya = false; if (!y) return; relakan = true; if (keluar) app.quit(); else jendela?.close(); });
      return;
    }
    if (relakan) for (const d of unduhan.keys()) d.cancel();
    relakan = false;
    if (aktif) { catatan.d.titipan = null; titipkan(); }
    giliran++; aktif = pasangan = null; for (const id of [...hidup.keys()]) lepas(id);
  });
  jendela.on('closed', () => { bilah.webContents?.close(); jendela = bilah = null; if (!notifikasiAktif()) app.quit(); });
  // Dibuka dari notifikasi: yang ditampilkan kabarnya, bukan akun terakhir.
  if (!bukaKabar) jendela.webContents.once('did-finish-load', pulihkan);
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
app.on('before-quit', () => { mauKeluar = true; });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  catatan = new Simpanan(app.getPath('userData'));
  const akar = path.join(__dirname, '../isi/tampilan');
  protocol.handle('sugi', r => {
    const u = new URL(r.url), n = decodeURIComponent(u.pathname).slice(1), f = /^bilah\.(html|js)$/.test(n) ? path.join(__dirname, n) : path.join(akar, n);
    if (u.host !== 'tampilan' || (!f.startsWith(akar + path.sep) && path.dirname(f) !== __dirname)) return new Response('', {status: 404});
    return net.fetch(pathToFileURL(f).href).catch(() => new Response('', {status: 404}));
  });
  bersihkan(); Pembaruan.bersihkan();
  terapkanNotifikasi();
  if (!(process.argv.includes('--senyap') && notifikasiAktif())) buatJendela();
  perbaruiKonten(); periksaKode();
  setInterval(perbaruiKonten, 3 * 3600e3);
  setInterval(periksaKode, 3600e3);
  // Login akun yang terbuka disimpan ke PC tiap 2 detik, supaya tidak hilang bila listrik padam.
  setInterval(() => { titipkan(); for (const x of tampak()) sesi(x).cookies.flushStore().catch(() => {}); }, 2000);
});
