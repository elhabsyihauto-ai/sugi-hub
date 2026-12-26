// Pintu Google Flow: daftar tersimpan, dan ketukan membuka Chrome dengan akun yang benar.
import {execFileSync} from 'node:child_process';
import {pasang, PKG, adb, sh, tidur, layar, buka, gagal, cek, js, DAFTAR} from './bantu.mjs';
const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
sh('logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]);
const siap = async () => { for (let i = 0; i < 30; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
// Chrome versi uji: lewati layar sambutan. Halaman Flow sengaja tidak dimuat: menggambarnya mematikan Android virtual, dan yang diuji hanya alamatnya.
sh('pm list packages com.android.chrome').includes('chrome') ? console.log('OK    Chrome tersedia') : console.log('OK    Chrome TIDAK tersedia, hanya pesannya yang diuji');
const adaChrome = sh('pm list packages com.android.chrome').includes('chrome');
if (adaChrome) sh(`am set-debug-app --persistent com.android.chrome; echo 'chrome --disable-fre --no-default-browser-check --no-first-run --host-resolver-rules="MAP labs.google 127.0.0.1, MAP flow.google.com 127.0.0.1"' > /data/local/tmp/chrome-command-line`);
buka(); cek('aplikasi siap', await siap());
await js(DAFTAR, '$("pintuFlow").click();1'); await tidur(1); cek('pintu Flow terbuka', await js(DAFTAR, 'layar') === 'flow'); potret('flowkosong');
const tambah = (n, e) => js(DAFTAR, `isianFlow();$("fNama").value=${JSON.stringify(n)};$("fEmail").value=${JSON.stringify(e)};document.querySelector("[data-a=simpan]").click();F.length+" "+$("dlg").open`);
cek('email salah ditolak', await tambah('x', 'bukan email') === '0 true');
cek('akun 1 tersimpan', await tambah('Akun Kantor', 'Satu.Uji+a@Example.com ') === '1 false');
cek('email kembar ditolak', await tambah('x', 'satu.uji+a@example.com') === '1 true'); await js(DAFTAR, 'tutup();1');
cek('akun 2 tersimpan', await tambah('', 'dua@example.com') === '2 false');
await tidur(1); potret('flow');
cek('email disamarkan', !(await js(DAFTAR, '$("akunFlow").textContent')).includes('satu.uji'));
let ke = -1, tab = 0;
for (const [n, e] of [[0, 'satu.uji%2Ba%40example.com'], [1, 'dua%40example.com'], [0, 'satu.uji%2Ba%40example.com']]) {
  ke++; await js(DAFTAR, `document.querySelectorAll("#akunFlow .buka")[${n}].click();1`); await tidur(5);
  const a = sh('dumpsys activity activities'), depan = (a.match(/topResumedActivity=.*/) || [''])[0];
  if (adaChrome) {
    cek(`akun ${n + 1}: Chrome tampil`, depan.includes('com.android.chrome'), depan.slice(0, 120));
    const h = await alamat();
    // Tanpa login, Flow mengalihkan ke halaman perkenalan, jadi alamat asal dibaca juga dari niat dan riwayat tab.
    if (ke < 2) cek(`akun ${n + 1}: alamat memuat email yang benar`, h.semua.some(u => u.includes(e) || u.includes(decodeURIComponent(e))), h.semua.join(' | ').slice(0, 400));
    else cek('buka ulang akun 1 memakai tab yang sama', h.tab === tab && tab === 2, `${tab} -> ${h.tab}`);
    tab = h.tab;
    if (n) potret('chrome');
  } else cek('tanpa Chrome: tetap di aplikasi', depan.includes(PKG));
  buka(); await tidur(2); cek('kembali ke daftar Flow', sh('dumpsys activity activities').match(/topResumedActivity=.*/)[0].includes(PKG) && await js(DAFTAR, 'layar') === 'flow');
}
/** Alamat semua tab Chrome beserta riwayatnya, lewat alat pengembangnya. */
async function alamat() {
  const niat = sh('dumpsys activity activities').match(/dat=https\S+/g) || [];
  for (let i = 0; i < 8; i++) {
    try {
      adb('forward', 'tcp:9444', 'localabstract:chrome_devtools_remote');
      const l = (await (await fetch('http://127.0.0.1:9444/json')).json()).filter(x => x.type === 'page');
      if (l.some(x => /google/.test(x.url))) {
        const r = await Promise.all(l.map(x => new Promise(ya => {
          const w = new WebSocket(x.webSocketDebuggerUrl); setTimeout(() => ya([]), 4000); w.onerror = () => ya([]);
          w.onopen = () => w.send(JSON.stringify({id: 1, method: 'Page.getNavigationHistory'}));
          w.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { w.close(); ya((d.result?.entries || []).flatMap(k => [k.url, k.userTypedURL])); } };
        })));
        return {tab: l.length, semua: [...new Set([...niat, ...l.map(x => x.url), ...r.flat()])]};
      }
    } catch { /* belum siap */ }
    await tidur(2);
  }
  return {tab: 0, semua: niat};
}
sh(`am force-stop ${PKG}`); buka(); await siap();
cek('daftar Flow tetap ada setelah aplikasi ditutup', await js(DAFTAR, 'F.map(a=>a.nama).join()') === 'Akun Kantor,Flow 1');
cek('dibuka mulai dari dua pintu', await js(DAFTAR, 'layar+" "+$("nFlow").textContent') === 'pintu 2 akun');
await js(DAFTAR, 'menuFlow(F[1].id);document.querySelector("[data-a=hapus]").click();document.querySelector("[data-a=ya]").click();1');
cek('hapus satu akun Flow', await js(DAFTAR, 'F.length') === 1);
await tambah('', 'tiga@example.com'); cek('nomor Flow yang kosong dipakai lagi', await js(DAFTAR, 'F.map(a=>a.nama).join()') === 'Akun Kantor,Flow 1');
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
