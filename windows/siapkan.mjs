// Menyalin tampilan versi HP ke isi/, lalu mengganti kalimat yang khusus HP. Sumbernya tetap satu: app/src/main/assets.
// Setiap penggantian harus cocok tepat satu kali; kalau tampilan HP berubah, perakitan berhenti di sini, bukan diam-diam salah.
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const sini = dirname(fileURLToPath(import.meta.url)), asal = join(sini, '../app/src/main/assets'), isi = join(sini, 'isi');
rmSync(isi, {recursive: true, force: true});
mkdirSync(isi);
cpSync(asal, join(isi, 'tampilan'), {recursive: true});
cpSync(join(sini, 'src/pc.js'), join(isi, 'tampilan/pc.js'));
cpSync(join(sini, 'ikon.png'), join(isi, 'ikon.png'));
for (const n of ['katalog', 'kabar', 'gpt', 'windows']) cpSync(join(sini, `../konten/${n}.json`), join(isi, n + '.json'));

function ubah(nama, daftar) {
  const f = join(isi, 'tampilan', nama);
  let t = readFileSync(f, 'utf8');
  for (const [a, b] of daftar) {
    if (t.split(a).length !== 2) throw new Error(`${nama}: harus ada tepat satu "${a.slice(0, 80)}", ternyata ${t.split(a).length - 1}`);
    t = t.replace(a, () => b);
  }
  t = t.replace(/\bKetuk\b/g, 'Klik').replace(/\bketuk\b/g, 'klik').replace(/\bHP ini\b/g, 'PC ini');
  const sisa = t.replace(/^\s*\/\/.*$/gm, '').match(/.{30}(\bHP\b|[Tt]ekan lama|Play Store|Situs desktop|Samaran).{30}/g);
  if (sisa) throw new Error(`${nama}: masih ada kalimat khusus HP:\n` + sisa.join('\n'));
  writeFileSync(f, t);
}
ubah('index.html', [
  ['<script src="aplikasi.js"></script>', '<script src="aplikasi.js"></script><script src="pc.js"></script>'],
  ['muncul di HP tanpa', 'muncul di PC tanpa'],
  ['<small>Dibuka lewat Chrome</small>', '<small>Tiap akun punya jendela Chrome sendiri</small>'],
  ['<small>Maksimal 3 akun</small>', '<small>Tiap akun punya jendela Chrome sendiri</small>'],
  ['>Paling banyak 3 akun</small>', '>Tiap akun punya jendela Chrome sendiri</small>'],
  ['<button class="lebar" id="masukGoogle">🔑 Login akun Google di Chrome</button>', '<button id="masukGoogle" hidden></button>'],
]);
ubah('aplikasi.js', [
  ['`🔔 Versi baru v1.0.${D.terbaru} tersedia`', '`🔔 Versi baru v0.1.${D.terbaru} tersedia`'],
  ["const v = 'v1.0.' + Number(D.terbaru);", "const v = 'v0.1.' + Number(D.terbaru);"],
  ['<ol><li>Ketuk <b>Unduh</b>, lalu tunggu sampai selesai.</li><li>Buka file yang terunduh, lalu pilih <b>Pasang</b> atau <b>Update</b>.</li></ol><p><b>Jangan hapus aplikasi lama.</b> Dengan begitu akun dan login tetap ada.</p><button class="emas" data-a="unduh">⬇️ Unduh ${v}</button>', '<p>Aplikasi mengunduh dan memasang sendiri, menutup sebentar, lalu terbuka lagi. Akun dan login tetap ada.</p><button class="emas" data-a="unduh">⬇️ Perbarui sekarang</button>'],
  ['S.tautan(`https://github.com/elhabsyihauto-ai/sugi-hub/releases/download/${v}/SugiParalel-${v}.apk`);', 'S.perbarui();'],
  ['1. Login semua akun Google di Chrome, cukup sekali.<br>2. Ketuk Tambah akun Flow, lalu isi emailnya.<br>Setelah itu tinggal ketuk kartunya.', '1. Klik Tambah akun Flow, lalu isi emailnya.<br>2. Klik kartunya, lalu login akun Google itu di Chrome yang terbuka, cukup sekali.<br>Setelah itu tinggal klik kartunya.'],
  ['HP ini belum bisa memisahkan login tiap akun. Perbarui <b>Android System WebView</b> dan <b>Chrome</b> di Play Store, lalu buka lagi Sugi Paralel.', 'Pasang ulang Sugi Paralel.'],
  ['Akunnya harus sudah login di Chrome.', 'Loginnya nanti di jendela Chrome milik akun ini, cukup sekali.'],
  ["'Akun Google dan login di Chrome tidak berubah'", "'Akun Google aslinya tidak terhapus'"],
  ['Hanya hilang dari daftar ini. Akun Google dan login di Chrome tidak berubah.', 'Nama dan loginnya hilang dari PC ini. Akun Google aslinya tetap ada dan bisa ditambahkan lagi.'],
  ["'Akun ChatGPT dan loginnya tidak berubah'", "'Akun ChatGPT aslinya tidak terhapus'"],
  ['Hanya hilang dari daftar ini. Akun ChatGPT dan loginnya tidak berubah.', 'Nama dan loginnya hilang dari PC ini. Akun ChatGPT aslinya tetap ada dan bisa ditambahkan lagi.'],
  ["chrome: 'Chrome', edge", "chrome: 'Jendela Chrome sendiri', edge"],
  ["\n    + baris('tempat', '📍 Ganti tempat membuka', 'Sekarang: ' + TEMPAT[a.tempat])", ''],
  ['hidden = P.length >= 3;', 'hidden = P.length >= 20;'],
  // Di PC yang dikirim adalah nomor akunnya, karena tiap akun punya ruang Chrome sendiri.
  ['S.bukaGpt(skill, a.plugin && !lengkap, a.tempat)', 'S.bukaGpt(skill, a.plugin && !lengkap, a.id)'],
  ['S.pluginGpt(a.tempat)', 'S.pluginGpt(a.id)'],
  ["if (a.tempat !== 'chrome' || P.some(x => x.tempat === 'app')) return tutup();", 'return tutup();'],
  ["${a.tempat === 'app' ? ', dengan akun yang sama seperti di aplikasi ChatGPT. Kalau Chrome sudah memakai akun lain, buka <b>chatgpt.com/plugins</b> di tab Samaran' : ''}", ''],
  ['<li>Di menu ${br}, nyalakan <b>Situs desktop</b>. Tanpa ini, tempat mengunggahnya tidak muncul.</li>', ''],
  ['<li>Matikan lagi <b>Situs desktop</b>, lalu kembali ke sini.</li>', '<li>Kembali ke sini, lalu klik <b>Sudah terpasang</b>.</li>'],
  // Claude
  ["TC_AWAL = 'app'", "TC_AWAL = 'chrome'"],
  ["baris(t, TC[t], t === 'edge' ? 'Gratis di Play Store' : '')", 'baris(t, TC[t])'],
  ["\n    + baris('tempat', '📍 Ganti tempat membuka', 'Sekarang: ' + TC[a.tempat])", ''],
  ['hidden = C.length >= 3;', 'hidden = C.length >= 20;'],
  ['S.bukaClaude(a.tempat, kalimat)', 'S.bukaClaude(a.id, kalimat)'],
  ['Kalau kolomnya kosong, tekan lama di kolom itu dan pilih Tempel.', 'Kalau kolomnya kosong, klik kolomnya, lalu tekan <b>Ctrl + V</b>.'],
  ['S.halamanPluginClaude(a.tempat)', 'S.halamanPluginClaude(a.id)'],
  [' Kalau tidak ada, nyalakan <b>Situs desktop</b> di menu browser.', ''],
  ["'Akun Claude dan loginnya tidak berubah'", "'Akun Claude aslinya tidak terhapus'"],
  ['Hanya hilang dari daftar ini. Akun Claude dan loginnya tidak berubah.', 'Nama dan loginnya hilang dari PC ini. Akun Claude aslinya tetap ada dan bisa ditambahkan lagi.'],
  ['Kalau kolomnya kosong, tekan lama, pilih Tempel, lalu kirim.', 'Kalau kolomnya kosong, klik kolomnya, tekan <b>Ctrl + V</b>, lalu kirim.'],
]);
const e = process.env;
if (e.SUGI_SERVER_WAJIB && !(e.SUGI_SERVER?.startsWith('https://') && e.SUGI_SERVER_KUNCI)) throw new Error('SUGI_SERVER dan SUGI_SERVER_KUNCI belum diisi: tanpa itu tidak ada member yang bisa masuk');
writeFileSync(join(isi, 'server.json'), JSON.stringify({alamat: e.SUGI_SERVER || 'http://127.0.0.1:8787', kunci: e.SUGI_SERVER_KUNCI || 'uji'}));
console.log('isi/ siap');
