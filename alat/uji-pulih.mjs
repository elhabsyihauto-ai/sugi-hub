// Meniru pengguna yang keluar mengambil kode login lalu kembali. Butuh adb dan Android yang menyala.
import {execFileSync} from 'node:child_process';
const PKG = 'com.suhudigital.sugihub.uji', AKT = `${PKG}/com.suhudigital.sugihub.MainActivity`;
const adb = (...a) => execFileSync('adb', a, {encoding: 'utf8', maxBuffer: 5e7});
const sh = c => adb('shell', c).trim();
const tidur = d => new Promise(r => setTimeout(r, d * 1000));
const pid = () => { try { return sh(`pidof ${PKG}`); } catch { return ''; } };
const layar = () => { try { return adb('exec-out', 'uiautomator', 'dump', '/dev/tty'); } catch { return ''; } };
const buka = () => sh(`am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${AKT}`);
const rumah = () => sh('input keyevent HOME');
const layanan = () => sh(`dumpsys activity services ${PKG}`).includes('isForeground=true');
let gagal = 0;
const cek = (n, ok, info = '') => { console.log(`${ok ? 'OK   ' : 'GAGAL'} ${n} ${info}`); if (!ok) gagal++; };

/** Menjalankan kode di halaman lewat alat pengembang (hanya ada di versi uji). */
async function js(cocok, kode) {
  let salah;
  for (let i = 0; i < 20; i++) {
    try {
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid()}`);
      const h = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => cocok.test(x.url));
      if (h) return await new Promise((ya, tidak) => {
        const w = new WebSocket(h.webSocketDebuggerUrl); setTimeout(() => tidak(new Error('lama')), 8000);
        w.onerror = () => tidak(new Error('ws'));
        w.onopen = () => w.send(JSON.stringify({id: 1, method: 'Runtime.evaluate', params: {expression: kode, returnByValue: true, userGesture: true}}));
        w.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { w.close(); ya(d.result.result.value); } };
      });
    } catch (e) { salah = e; }
    await tidur(1);
  }
  if (salah) console.log('  alat pengembang:', String(salah).slice(0, 200));
  return undefined;
}
const DAFTAR = /appassets/, MUSE = /muse\.ai/;
const diAkun = async () => { for (let i = 0; i < 10; i++) { if (/Muat ulang/.test(layar())) return true; await tidur(1); } return false; };

sh('settings put global hidden_api_policy 1; logcat -c');
adb('install', '-r', process.argv[2]);
console.log('WebView', sh('dumpsys package com.google.android.webview | grep -m1 versionName'));
buka();
const siap = await js(DAFTAR, 'S.data()');
cek('daftar akun tampil dan akun terpisah didukung', /"didukung":true/.test(siap || ''), siap);
if (gagal) { console.log(layar().slice(0, 1500)); try { console.log(await (await fetch('http://127.0.0.1:9333/json')).text()); } catch (e) { console.log(String(e), sh('grep -a devtools /proc/net/unix || true')); } process.exit(1); }
await js(DAFTAR, 'S.tambah()');
cek('akun terbuka', await diAkun());
cek('halaman Muse termuat', !!(await js(MUSE, 'location.href')), await js(MUSE, 'location.href+" | "+document.title'));
await tidur(5);
await js(MUSE, 'window.tanda="masih"; history.pushState({}, "", "#uji-kode"); 1');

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
let u = await js(MUSE, 'location.href'); cek('dibuka lagi: halaman terakhir', /#uji-kode/.test(u || ''), u);

rumah(); await tidur(3); sh(`am force-stop ${PKG}`); await tidur(2);
buka(); cek('ditutup paksa: kembali ke akun terakhir', await diAkun());
u = await js(MUSE, 'location.href'); cek('ditutup paksa: halaman terakhir', /#uji-kode/.test(u || ''), u);

await js(MUSE, '1'); const m = layar().match(/Daftar akun"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
if (m) sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`);
await tidur(2); rumah(); await tidur(3); sh(`am force-stop ${PKG}`); buka(); await tidur(5);
cek('keluar lewat Daftar akun: tetap di daftar', !!m && !/Muat ulang/.test(layar()) && await js(DAFTAR, 'D.akun.length') === 1);
const crash = adb('logcat', '-d').split('\n').filter(l => /FATAL EXCEPTION|ANR in com\.suhu|ForegroundServiceDid|Process: com\.suhu/.test(l));
cek('tidak ada crash', !crash.length, crash.slice(0, 5).join('\n'));
if (gagal) { console.log(adb('logcat', '-d', '-t', '400', '*:E').slice(-6000)); process.exit(1); }
