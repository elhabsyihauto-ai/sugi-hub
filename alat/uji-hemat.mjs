// Hanya akun yang dipakai yang hidup, dan akun yang ditinggal dibuka lagi di halaman terakhirnya.
import {pasang, PKG, adb, sh, tidur, pid, buka, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
sh('logcat -c'); pasang(process.argv[2]);
buka(); let siap; for (let i = 0; i < 40 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"'); await tidur(1); } cek('aplikasi siap', !!siap);
const hidup = async () => { adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid()}`); return (await (await fetch('http://127.0.0.1:9333/json')).json()).filter(x => x.type === 'page' && !DAFTAR.test(x.url)); };
const muse = async k => { for (let i = 0; i < 20; i++) { if (await js(MUSE, 'location.origin+document.readyState', true) === 'https://muse.aicomplete') return js(MUSE, k, true); await tidur(1); } return 'halaman tidak siap'; };
const pilih = async n => { await js(DAFTAR, `S.buka(D.akun[${n}].id);1`); await tidur(3); };
const memori = () => sh(`dumpsys meminfo ${PKG} | grep -m1 -E "TOTAL PSS|TOTAL"`).replace(/\s+/g, ' ');
for (let i = 0; i < 4; i++) {
  await js(DAFTAR, 'S.tambah();1'); await diAkun(); await tidur(3); await js(DAFTAR, 'segar();1');
  await muse(`history.pushState({}, "", "#jejak-${i}");1`); await tidur(1);
  const h = await hidup(); cek(`${i + 1} akun dibuka, hanya 1 yang hidup`, h.length === 1, h.map(x => x.url).join(' | ')); console.log('OK    memori', memori());
}
for (const i of [0, 2, 1]) { await pilih(i); const u = await muse('location.hash'); cek(`akun ${i + 1} kembali ke halaman terakhirnya`, u === `#jejak-${i}`, u); }
for (let i = 0; i < 12; i++) { await js(DAFTAR, `S.buka(D.akun[${i % 4}].id);1`); await tidur(.2); }
await tidur(3); cek('pindah cepat 12 kali: tetap 1 yang hidup', (await hidup()).length === 1); cek('akun terakhir tetap tampil', await diAkun());
await js(DAFTAR, 'S.hapus(D.akun[3].id);1'); await tidur(2); cek('hapus akun aman', await js(DAFTAR, 'segar();D.akun.length') === 3);
const nama = () => js(DAFTAR, 'segar();D.akun.map(a=>a.nama).join()');
const tambah = async () => { await js(DAFTAR, 'S.tambah();1'); await tidur(2); };
await js(DAFTAR, 'S.hapus(D.akun[1].id);1'); await tidur(1); await tambah(); let n = await nama(); cek('nomor yang kosong diisi lagi', n === 'Muse 1,Muse 3,Muse 2', n);
await js(DAFTAR, 'D.akun.forEach(a=>S.hapus(a.id));1'); await tidur(2); await tambah(); await tambah(); n = await nama(); cek('semua dihapus: nomor mulai dari 1', n === 'Muse 1,Muse 2', n);
cek('akun baru tidak mewarisi halaman akun lama', !/jejak/.test(await muse('location.hash') || ''));
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
