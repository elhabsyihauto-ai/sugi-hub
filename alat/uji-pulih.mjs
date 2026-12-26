// Meniru pengguna yang keluar mengambil kode login lalu kembali. Butuh adb dan Android yang menyala.
import {pasang, PKG, adb, sh, tidur, pid, layar, buka, rumah, layanan, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';

sh('settings put global hidden_api_policy 1; logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]);
console.log('WebView', sh('dumpsys package com.google.android.webview | grep -m1 versionName'));
buka();
let siap; for (let i = 0; i < 30 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"?S.data():""'); await tidur(1); }
cek('daftar akun tampil dan akun terpisah didukung', /"didukung":true/.test(siap || ''), siap);
if (gagal) { console.log(layar().slice(0, 1500)); try { console.log(await (await fetch('http://127.0.0.1:9333/json')).text()); } catch (e) { console.log(String(e), sh('grep -a devtools /proc/net/unix || true')); } process.exit(1); }
await js(DAFTAR, 'S.tambah()');
cek('akun terbuka', await diAkun());
cek('halaman Muse termuat', !!(await js(MUSE, 'location.href')), await js(MUSE, 'location.href+" | "+document.title'));
await tidur(5);
await js(MUSE, 'window.tanda="masih"; history.pushState({}, "", "#uji-kode"); 1');

/** Menunggu halaman selesai berpindah dari about:blank sebelum membaca alamatnya. */
const alamat = async () => { let a; for (let i = 0; i < 15; i++) { a = await js(MUSE, 'location.href'); if (a && a !== 'about:blank') break; await tidur(1); } return a; };

const awal = pid();
rumah(); await tidur(4);
cek('penahan menyala saat ditinggal', layanan());
sh(`am kill ${PKG}`); await tidur(3);
cek('tidak ikut tertutup saat HP membersihkan memori', pid() === awal && !!awal);
buka(); await tidur(2);
cek('kembali ke akun, halaman tidak dimuat ulang', await diAkun() && await js(MUSE, 'window.tanda') === 'masih');
cek('penahan berhenti setelah kembali', !layanan());

for (let i = 0; i < 4; i++) { rumah(); await tidur(.4); buka(); await tidur(.4); }
await tidur(2); cek('keluar masuk cepat aman', pid() === awal);

rumah(); await tidur(180);
cek('penahan berhenti sendiri sebelum batas 3 menit', !layanan() && pid() === awal);
sh(`am kill ${PKG}`); await tidur(3);
const mati = pid() === ''; cek('aplikasi benar-benar ditutup', mati);
buka(); cek('dibuka lagi: langsung ke akun terakhir', await diAkun());
let u = await alamat(); cek('dibuka lagi: halaman terakhir', /#uji-kode/.test(u || ''), u);

rumah(); await tidur(3); sh(`am force-stop ${PKG}`); await tidur(2);
buka(); cek('ditutup paksa: kembali ke akun terakhir', await diAkun());
u = await alamat(); cek('ditutup paksa: halaman terakhir', /#uji-kode/.test(u || ''), u);

await js(MUSE, '1'); const m = layar().match(/Daftar akun"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
if (m) sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`);
await tidur(2); rumah(); await tidur(3); sh(`am force-stop ${PKG}`); buka(); await tidur(5);
cek('keluar lewat Daftar akun: tetap di daftar', !!m && !/Muat ulang/.test(layar()) && await js(DAFTAR, 'D.akun.length') === 1);
const crash = adb('logcat', '-d').split('\n').filter(l => /FATAL EXCEPTION: (?!UiAutomation)|ANR in com\.suhu|ForegroundServiceDid|Process: com\.suhu/.test(l));
cek('tidak ada crash', !crash.length, crash.slice(0, 5).join('\n'));
if (gagal) { console.log(adb('logcat', '-d', '-t', '400', '*:E').slice(-6000)); process.exit(1); }
