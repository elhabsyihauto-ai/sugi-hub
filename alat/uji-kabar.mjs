// Notifikasi kabar: muncul saat aplikasi ditutup, tidak berulang, membuka layar Kabar, dan jadwalnya tetap ada setelah HP dinyalakan ulang.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {pasang, PKG, adb, sh, tidur, pid, layar, buka, rumah, gagal, cek, js, DAFTAR} from './bantu.mjs';
const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
sh('logcat -c'); pasang(process.argv[2]);
const siap = async () => { for (let i = 0; i < 40; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
const tekan = n => { const m = layar().match(new RegExp(`text="${n}"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); if (m) sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); return !!m; };
const prefs = () => { try { return sh(`run-as ${PKG} cat shared_prefs/kabar.xml`); } catch { return ''; } };
const notif = () => sh('dumpsys notification --noredact').split('NotificationRecord(').slice(1).filter(x => x.includes(`pkg=${PKG}`) && x.includes('channel=kabar'));
const periksa = async () => { sh(`cmd jobscheduler run -f ${PKG} 7`); await tidur(10); };
/** Menutup aplikasi tanpa memaksa, seperti saat HP membersihkan memori. */
const matikan = async () => { rumah(); for (let i = 0; i < 20 && pid(); i++) { await tidur(1); sh(`am kill ${PKG}`); } return !pid(); };
const samarkan = id => sh(`run-as ${PKG} sh -c "sed -i 's#name=.terakhir.>[^<]*<#name=\\"terakhir\\">${id}<#' shared_prefs/kabar.xml"`);

buka(); cek('aplikasi siap', await siap());
if (gagal) { console.log(sh('logcat -d -b crash | tail -40')); process.exit(1); }
for (let i = 0; i < 40 && !/terakhir/.test(prefs()); i++) await tidur(1);
const id = await js(DAFTAR, 'KB[0].id'), judul = await js(DAFTAR, 'KB[0].judul');
cek('kabar yang ada ditandai sudah tampil', prefs().includes(id), id);
cek('pemeriksaan terjadwal', sh(`dumpsys jobscheduler ${PKG}`).includes('Pemberitahu'));
cek('tawaran tampil di halaman awal', await js(DAFTAR, '!$("ajakNotif").hidden')); potret('tawaran');
await js(DAFTAR, '$("ajakNotif").click();1'); await tidur(2);
cek('ketuk Tolak', tekan("Don(?:'|’|&apos;)t allow")); await tidur(2);
cek('ditolak: tidak ditawarkan lagi di halaman awal', await js(DAFTAR, '$("ajakNotif").hidden'));
await js(DAFTAR, 'keKabar("pintu");1'); cek('ditolak: tombolnya tetap ada di Kabar', await js(DAFTAR, '!$("notifKabar").hidden'));

cek('aplikasi tertutup', await matikan()); samarkan('lama'); await periksa();
cek('tanpa izin: tidak ada notifikasi', notif().length === 0); cek('tanpa izin: kabarnya belum ditandai', prefs().includes('>lama<'), prefs().slice(0, 200));

buka(); await siap(); await js(DAFTAR, 'keKabar("pintu");$("notifKabar").click();1'); await tidur(2);
cek('ketuk Izinkan', tekan('Allow')); await tidur(2);
cek('diizinkan: tombol hilang', await js(DAFTAR, '$("notifKabar").hidden')); await tidur(5);
cek('aplikasi tertutup lagi', await matikan()); samarkan('lama'); await periksa();
const n = notif(); cek('notifikasi muncul saat aplikasi tertutup', n.length === 1 && n[0].includes(judul), `${n.length} notifikasi`);
cek('kabar ditandai', prefs().includes(id));
sh('cmd statusbar expand-notifications'); await tidur(2); potret('notifikasi'); cek('ketuk notifikasi', tekan(judul.split(/[^\x20-\x7e]/)[0].trim() + '[^"]*')); await tidur(3);
cek('aplikasi siap dari notifikasi', await siap()); cek('langsung ke layar Kabar', await js(DAFTAR, 'layar') === 'kabar'); potret('kabar');
cek('notifikasi hilang setelah dibaca', notif().length === 0);
cek('kembali ke halaman awal', await js(DAFTAR, 'kembali();layar') === 'pintu');
await matikan(); await periksa(); cek('kabar yang sama tidak diberitahukan lagi', notif().length === 0);

sh(`am set-debug-app --persistent com.android.chrome; echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line`);
// Kabar video contoh. Nama berkas sementaranya dipakai folder, supaya kabar asli gagal ditulis dan contoh ini tidak tertimpa.
const versi = sh(`dumpsys package ${PKG}`).match(/versionCode=(\d+)/)[1];
writeFileSync('/tmp/video.json', JSON.stringify({kabar: [{id: 'uji-video', tanggal: 'Hari ini', judul: 'Video baru contoh', isi: 'Cara memakai pintu CapCut.', tautan: 'https://example.com/video', tombol: '▶️ Tonton video'}, {id, tanggal: '', judul, isi: '', tautan: ''}]}));
adb('push', '/tmp/video.json', '/data/local/tmp/video.json'); sh(`run-as ${PKG} sh -c "cat > files/kabar.json-${versi}" < /data/local/tmp/video.json`);
sh(`run-as ${PKG} mkdir -p files/kabar.json.baru`); await periksa();
console.log('  berkas:', sh(`run-as ${PKG} ls -l files`).replace(/\n/g, ' | ').slice(0, 500)); console.log('  isi:', sh(`run-as ${PKG} cat files/kabar.json-${versi}`).slice(0, 160)); console.log('  tanda:', prefs().replace(/\n/g, ' ').slice(0, 300));
const v = notif(); cek('kabar video diberitahukan', v.length === 1 && v[0].includes('Video baru contoh'), `${v.length} notifikasi`);
sh('cmd statusbar expand-notifications'); await tidur(2); potret('video'); cek('tombol Tonton video ada', tekan('[^"]*Tonton video')); await tidur(4);
let alamat = '';
for (let i = 0; i < 15 && !alamat.includes('https://example.com/video'); i++) { try { adb('forward', 'tcp:9444', 'localabstract:chrome_devtools_remote'); alamat = (await (await fetch('http://127.0.0.1:9444/json')).json()).map(x => x.url).join(' | '); } catch (e) { alamat = String(e); } await tidur(1); }
cek('tombol membuka tautan', alamat.includes('https://example.com/video'), alamat.slice(0, 200));
buka(); await siap(); await js(DAFTAR, 'pindah("pintu");1'); sh('cmd statusbar expand-notifications'); await tidur(2); cek('ketuk notifikasi saat aplikasi terbuka', tekan('Video baru contoh')); await tidur(2);
cek('aplikasi terbuka: pindah ke Kabar', await js(DAFTAR, 'layar') === 'kabar'); cek('tombol video ada di Kabar', /Tonton video/.test(await js(DAFTAR, '$("isiKabar").textContent')));
await js(DAFTAR, 'pindah("pintu");1'); rumah(); await tidur(1); buka(); await tidur(2); cek('dibuka biasa: tidak dipaksa ke Kabar', await js(DAFTAR, 'layar') === 'pintu');

rumah(); await tidur(2); adb('reboot'); await tidur(5); adb('wait-for-device'); for (let i = 0; i < 90; i++) { try { if (sh('getprop sys.boot_completed') === '1') break; } catch { /* belum */ } await tidur(2); } await tidur(10);
cek('jadwal tetap ada setelah HP dinyalakan ulang', sh(`dumpsys jobscheduler ${PKG}`).includes('Pemberitahu'));
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
