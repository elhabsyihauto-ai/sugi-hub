// Pintu Google Flow: daftar tersimpan, dan ketukan membuka Chrome dengan akun yang benar.
import {execFileSync} from 'node:child_process';
import {PKG, adb, sh, tidur, layar, buka, gagal, cek, js, DAFTAR} from './bantu.mjs';
const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
sh('logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
adb('install', process.argv[2]);
const siap = async () => { for (let i = 0; i < 30; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
// Chrome versi uji: lewati layar sambutan supaya alamatnya langsung terbuka.
sh('pm list packages com.android.chrome').includes('chrome') ? console.log('OK    Chrome tersedia') : console.log('OK    Chrome TIDAK tersedia, hanya pesannya yang diuji');
const adaChrome = sh('pm list packages com.android.chrome').includes('chrome');
if (adaChrome) sh(`am set-debug-app --persistent com.android.chrome; echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line`);
buka(); cek('aplikasi siap', await siap());
await js(DAFTAR, '$("pintuFlow").click();1'); await tidur(1); cek('pintu Flow terbuka', await js(DAFTAR, 'layar') === 'flow'); potret('flowkosong');
const tambah = (n, e) => js(DAFTAR, `isianFlow();$("fNama").value=${JSON.stringify(n)};$("fEmail").value=${JSON.stringify(e)};document.querySelector("[data-a=simpan]").click();F.length+" "+$("dlg").open`);
cek('email salah ditolak', await tambah('x', 'bukan email') === '0 true');
cek('akun 1 tersimpan', await tambah('Akun Kantor', 'Satu.Uji+a@Example.com ') === '1 false');
cek('email kembar ditolak', await tambah('x', 'satu.uji+a@example.com') === '1 true'); await js(DAFTAR, 'tutup();1');
cek('akun 2 tersimpan', await tambah('', 'dua@example.com') === '2 false');
await tidur(1); potret('flow');
cek('email disamarkan', !(await js(DAFTAR, '$("akunFlow").textContent')).includes('satu.uji'));
for (const [n, e] of [[0, 'satu.uji%2Ba%40example.com'], [1, 'dua%40example.com'], [0, 'satu.uji%2Ba%40example.com']]) {
  sh('logcat -c'); await js(DAFTAR, `document.querySelectorAll("#akunFlow .buka")[${n}].click();1`); await tidur(5);
  const a = sh('dumpsys activity activities'), depan = (a.match(/topResumedActivity=.*/) || [''])[0];
  if (adaChrome) {
    cek(`akun ${n + 1}: Chrome tampil`, depan.includes('com.android.chrome'), depan.slice(0, 120));
    const h = await alamat(); cek(`akun ${n + 1}: alamat memuat email yang benar`, h.some(u => u.includes(e) || u.includes(decodeURIComponent(e)) || u.includes(encodeURIComponent(e))), h.join(' | ').slice(0, 400));
    if (n) potret('chrome');
  } else cek('tanpa Chrome: tetap di aplikasi', depan.includes(PKG));
  buka(); await tidur(2); cek('kembali ke daftar Flow', sh('dumpsys activity activities').match(/topResumedActivity=.*/)[0].includes(PKG) && await js(DAFTAR, 'layar') === 'flow');
}
/** Alamat semua tab Chrome lewat alat pengembangnya. */
async function alamat() {
  for (let i = 0; i < 8; i++) {
    try { adb('forward', 'tcp:9444', 'localabstract:chrome_devtools_remote'); const l = (await (await fetch('http://127.0.0.1:9444/json')).json()).filter(x => x.type === 'page').map(x => x.url); if (l.some(u => /google/.test(u))) return l; } catch { /* belum siap */ }
    await tidur(2);
  }
  return ['intent: ' + (sh('dumpsys activity activities').match(/dat=\S+/g) || []).join(' ')];
}
sh(`am force-stop ${PKG}`); buka(); await siap();
cek('daftar Flow tetap ada setelah aplikasi ditutup', await js(DAFTAR, 'F.map(a=>a.nama).join()') === 'Akun Kantor,Flow 2');
cek('dibuka mulai dari dua pintu', await js(DAFTAR, 'layar+" "+$("nFlow").textContent') === 'pintu 2 akun');
await js(DAFTAR, 'menuFlow(F[1].id);document.querySelector("[data-a=hapus]").click();document.querySelector("[data-a=ya]").click();1');
cek('hapus satu akun Flow', await js(DAFTAR, 'F.length') === 1);
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
