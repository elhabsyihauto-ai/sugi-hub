// Login tiap akun harus terpisah dan tetap tersimpan setelah aplikasi ditutup paksa, diperbarui, dan HP dinyalakan ulang.
// Login asli diganti penanda: cookie tetap, cookie sesi (tanpa tanggal akhir), dan localStorage.
import {pasang, PKG, adb, sh, tidur, buka, rumah, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';
const N = 5, apk = process.argv[2];
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(apk);
const siap = async () => { for (let i = 0; i < 40; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
const muse = async kode => { for (let i = 0; i < 20; i++) { if (await js(MUSE, 'location.origin+document.readyState', true) === 'https://muse.aicomplete') return js(MUSE, kode, true); await tidur(1); } return 'halaman tidak siap'; };
const isi = n => `document.cookie="sugi_tetap=${n};max-age=9999999;path=/;secure";document.cookie="sugi_sesi=${n};path=/;secure";localStorage.sugi_lokal="${n}";1`;
const BACA = '[/sugi_tetap=(\\w+)/,/sugi_sesi=(\\w+)/].map(r=>(document.cookie.match(r)||[])[1]).concat(localStorage.sugi_lokal).join()';
const tulis = async (n, t) => { let h; for (let i = 0; i < 5; i++) { await muse(isi(t)); h = await muse(BACA); if (h === `${t},${t},${t}`) return; await tidur(1); } cek(`penanda tertulis di akun ${n + 1}`, false, h); };
const pilih = async n => { await js(DAFTAR, `S.buka(D.akun[${n}].id);1`); await tidur(2); await diAkun(); };
const periksa = async (n, ket, tanda) => { await pilih(n); const h = await muse(BACA), t = tanda || `a${n}`; cek(`${ket}: akun ${n + 1}`, h === `${t},${t},${t}`, h); };

buka(); cek('aplikasi siap', await siap());
for (let i = 0; i < N; i++) { await js(DAFTAR, 'S.tambah();1'); await tidur(3); await js(DAFTAR, 'segar();1'); await tulis(i, 'a' + i); }
cek('jumlah akun', await js(DAFTAR, 'D.akun.length') === N);
for (let i = 0; i < N; i++) await periksa(i, 'terpisah');

rumah(); await tidur(2); sh(`am force-stop ${PKG}`); buka(); await siap(); await tidur(2);
for (let i = 0; i < N; i++) await periksa(i, 'setelah ditutup paksa');

rumah(); await tidur(2); adb('install', '-r', apk); buka(); await siap(); await tidur(2);
for (let i = 0; i < N; i++) await periksa(i, 'setelah diperbarui');

// Kunci login berganti di akun 1, lalu akun lain dibuka sampai akun 1 dilepas dari memori, lalu aplikasi segera ditutup.
await pilih(0); await tulis(0, 'baru'); for (let i = 1; i <= 3; i++) { await js(DAFTAR, `S.buka(D.akun[${i}].id);1`); await tidur(.5); }
rumah(); await tidur(1); sh(`am force-stop ${PKG}`); buka(); await siap(); await tidur(2);
await periksa(0, 'login baru, pindah akun, lalu ditutup', 'baru');
// Ditutup mendadak saat aplikasi masih di layar (baterai habis, aplikasi macet).
for (const n of [1, 3, 4]) {
  await pilih(n); await tulis(n, 'dadakan'); await tidur(3); sh(`am force-stop ${PKG}`); buka(); await siap(); await tidur(2);
  await periksa(n, 'login baru, 3 detik, ditutup mendadak', 'dadakan');
}

rumah(); await tidur(2); adb('reboot'); await tidur(5); adb('wait-for-device'); for (let i = 0; i < 90; i++) { try { if (sh('getprop sys.boot_completed') === '1') break; } catch { /* belum */ } await tidur(2); }
await tidur(15); buka(); await siap(); await tidur(2);
for (let i = 0; i < N; i++) await periksa(i, 'setelah HP dinyalakan ulang', ['baru', 'dadakan', 'a2', 'dadakan', 'dadakan'][i]);

// Daftar akun rusak: data login tidak boleh dianggap sampah lalu terhapus.
for (const [ket, perintah] of [['hilang', 'rm shared_prefs/akun.xml'], ['tidak terbaca', 'sh -c "echo rusak > shared_prefs/akun.xml"']]) {
  sh(`am force-stop ${PKG}`); sh(`run-as ${PKG} ${perintah}`); buka(); await siap(); await tidur(2);
  const n = await js(DAFTAR, 'segar();D.akun.length'), ada = [];
  for (let i = 0; i < n; i++) { await pilih(i); ada.push(await muse(BACA)); }
  cek(`daftar akun ${ket}: semua login kembali`, n === N && ada.map(x => String(x).split(',')[0]).sort().join() === 'a2,baru,dadakan,dadakan,dadakan', JSON.stringify(ada));
}
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
