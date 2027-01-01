// Pintu Claude: satu akun satu tempat, dan file plugin yang hanya keluar dari server untuk kode member. Halaman Claude sengaja tidak dimuat.
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pasang, PKG, adb, sh, tidur, buka, gagal, cek, js, DAFTAR} from './bantu.mjs';
const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
// Server tiruan: [] = belum disiapkan atau kodenya tidak aktif.
const BESAR = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), (await import('node:crypto')).randomBytes(9.5e6)]);
const ZIP = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(60000, 7)]), minta = []; let jawab = [], status = 200; const loker = {};
const simpanan = {};
createServer((q, r) => { if (q.method === 'GET') { minta.push(q.url); const b = simpanan[q.url.split('/').pop()]; r.writeHead(b ? 200 : 404); return r.end(b); } let t = ''; q.on('data', x => t += x); q.on('end', () => { minta.push(q.url + ' ' + t); r.writeHead(status, {'Content-Type': 'application/json'}); const n = JSON.parse(t).n; r.end(JSON.stringify(/-/.test(n) ? loker[n] ? [{isi: typeof loker[n] === 'string' ? loker[n] : JSON.stringify(loker[n])}] : [] : jawab)); }); }).listen(8787);
sh('logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]); adb('reverse', 'tcp:8787', 'tcp:8787');
const siap = async () => { for (let i = 0; i < 30; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
const depan = () => (sh('dumpsys activity activities').match(/topResumedActivity=.*/) || [''])[0];
const adaChrome = sh('pm list packages com.android.chrome').includes('chrome');
console.log(`OK    Chrome ${adaChrome ? 'tersedia' : 'TIDAK tersedia, hanya pesannya yang diuji'}`);
if (adaChrome) sh(`am set-debug-app --persistent com.android.chrome; echo 'chrome --disable-fre --no-default-browser-check --no-first-run --host-resolver-rules="MAP claude.ai 127.0.0.1"' > /data/local/tmp/chrome-command-line`);
/** Alamat tab yang benar-benar diterima Chrome, lewat alat pengembangnya. */
async function tabChrome(awal = 'https://chatgpt.com/?q=') {
  let info = '';
  for (let i = 0; i < 30; i++) {
    try {
      adb('forward', 'tcp:9444', 'localabstract:chrome_devtools_remote');
      const tab = (await (await fetch('http://127.0.0.1:9444/json')).json()).map(x => x.url); info = tab.map(x => x.slice(0, 60)).join(' | ');
      const u = tab.find(x => x.startsWith(awal)); if (u) return {u, info};
    } catch (e) { info = String(e).slice(0, 200); }
    await tidur(1);
  }
  return {u: '', info};
}
const pasangTiruan = (paket, saringan) => {
  const d = mkdtempSync(join(tmpdir(), 'tiru-')), sdk = process.env.ANDROID_HOME, bt = readdirSync(`${sdk}/build-tools`).sort().pop(), alat = n => `${sdk}/build-tools/${bt}/${n}`, pf = readdirSync(`${sdk}/platforms`).filter(x => /^android-\d+$/.test(x)).sort().pop();
  writeFileSync(`${d}/m.xml`, `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package=\"${paket}\" android:versionCode="1" android:versionName="1"><uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/><application android:hasCode="false"><activity android:name="android.app.Activity" android:exported="true"><intent-filter>${saringan}</intent-filter></activity></application></manifest>`);
  execFileSync(alat('aapt2'), ['link', '-o', `${d}/a.apk`, '-I', `${sdk}/platforms/${pf}/android.jar`, '--manifest', `${d}/m.xml`]);
  execFileSync(alat('zipalign'), ['-f', '4', `${d}/a.apk`, `${d}/b.apk`]);
  // Kunci sekali pakai untuk aplikasi tiruan, hilang bersama mesin ujinya. Tidak ada hubungannya dengan kunci Sugi Paralel.
  execFileSync('keytool', ['-genkeypair', '-keystore', `${d}/k`, '-storepass', 'android', '-alias', 'tiru', '-keyalg', 'RSA', '-dname', 'CN=uji']);
  execFileSync(alat('apksigner'), ['sign', '--ks', `${d}/k`, '--ks-pass', 'pass:android', `${d}/b.apk`]);
  adb('install', `${d}/b.apk`);
};
const ikon = '<action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/><category android:name="android.intent.category.DEFAULT"/>';
const ketuk = async x => { await js(DAFTAR, `document.querySelector(${JSON.stringify(x)}).click();1`); await tidur(1); };
const akun = () => js(DAFTAR, 'C.map(a=>[a.nama,a.tempat,a.plugin].join("/")).join()');
const tutup = () => js(DAFTAR, 'if($("dlg").open)$("dlg").close();1');
const diChrome = async (n, alamat) => { await tidur(4); if (adaChrome) { const {u, info} = await tabChrome(alamat); cek(n, u && depan().includes('com.android.chrome'), info); } buka(); await tidur(2); };
buka(); cek('aplikasi siap', await siap());
cek('pintu menyebut jumlah akun', await js(DAFTAR, '$("nClaude").textContent') === '1 akun'); await js(DAFTAR, '$("pintuClaude").scrollIntoView();1'); await tidur(1); potret('pintuclaude');
await ketuk('#pintuClaude'); cek('layar Claude terbuka', await js(DAFTAR, 'layar') === 'claude' && await akun() === 'Claude 1/app/false', await akun());
await ketuk('#akunClaude [data-buka]'); await diChrome('aplikasi Claude belum ada: claude.ai terbuka di Chrome', 'https://claude.ai/');
for (const t of ['chrome', 'edge']) { await ketuk('#tambahClaude'); if (t === 'chrome') potret('claudetambah'); await ketuk(`[data-a=${t}]`); await tutup(); }
cek('tiga akun, tiga tempat', await akun() === 'Claude 1/app/false,Claude 2/chrome/false,Claude 3/edge/false', await akun());
cek('akun keempat tidak bisa ditambah', await js(DAFTAR, '$("tambahClaude").closest(".lantai").hidden')); potret('claudeakun');
await js(DAFTAR, 'bukaAkunClaude(C[2].id);1'); await diChrome('Edge belum terpasang: diarahkan ke Play Store', 'https://play.google.com/store/apps/details?id=com.microsoft.emmx');
pasangTiruan('com.anthropic.claude', ikon); pasangTiruan('com.microsoft.emmx', '<action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="https"/>');
for (const [i, n, paket] of [[0, 'aplikasi Claude', 'com.anthropic.claude'], [1, 'Chrome', 'com.android.chrome'], [2, 'Edge', 'com.microsoft.emmx']]) {
  if (i === 1 && !adaChrome) continue;
  await js(DAFTAR, `bukaAkunClaude(C[${i}].id);1`); await tidur(4); cek(`akun ${i + 1} terbuka di ${n}`, depan().includes(paket), depan().slice(0, 120)); buka(); await tidur(2);
}
// Menu tema dari loker
const TEMA = {versi: '1', gambar: 'g1', tema: [{id: 'horor', judul: 'Cerita horor', ringkas: 'Seram dengan akhir mengejutkan', kategori: 'Cerita', stiker: '👻', kalimat: 'Sugi Studio, mulai tema 1: Cerita horor & misteri'}, {id: 'produk', judul: 'Iklan produk', ringkas: 'Produk jadi bintangnya', kategori: 'Iklan', stiker: '🛍️', kalimat: 'Sugi Studio, mulai tema 2: Iklan produk'}]}, GAMBAR = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
const tema = () => js(DAFTAR, '[...document.querySelectorAll("#daftarTema .k b")].map(x=>x.textContent).join()');
const ulangTema = async () => { await js(DAFTAR, 'waktuTema=0;perbaruiTema();1'); await tidur(3); };
await ketuk('#temaClaude'); await ulangTema(); cek('loker kosong: diberi tahu', /belum tersedia/.test(await js(DAFTAR, '$("daftarTema").textContent')));
loker['claude-tema'] = TEMA; loker['claude-gambar'] = 'berkas:gambar-uji.json'; simpanan['gambar-uji.json'] = JSON.stringify({versi: 'g1', isi: {horor: GAMBAR}}); await ulangTema();
cek('tema muncul sesuai isi loker', await tema() === 'Cerita horor,Iklan produk', await tema()); cek('kartu gaya di tengah menyala', await js(DAFTAR, 'document.querySelectorAll("#daftarTema .pusat").length') === 1 && await js(DAFTAR, '!!document.querySelector("#daftarTema .k").style.transform')); potret('claudetema');
cek('gambar tampil, yang belum ada memakai emoji', await js(DAFTAR, '[...document.querySelectorAll("#daftarTema .st")].map(x=>(x.querySelector("img")?.naturalWidth||0)+x.textContent).join()') === '1👻,0🛍️');
const nGambar = () => minta.filter(x => x.includes('claude-gambar')).length, g0 = nGambar(); await ulangTema(); cek('gambar tidak diambil ulang bila sama', nGambar() === g0);
await js(DAFTAR, '$("cariTema").value="seram";$("cariTema").oninput();1'); cek('pencarian tema', await tema() === 'Cerita horor', await tema()); await js(DAFTAR, '$("cariTema").value="";$("cariTema").oninput();1');
status = 503; await ulangTema(); cek('server terganggu: tema lama tetap ada', await tema() === 'Cerita horor,Iklan produk'); status = 200;
await ketuk('[data-s=horor]'); potret('claudedetail'); await ketuk('[data-a=mulai]'); await ketuk('[data-a="1"]'); cek('akun tanpa plugin diingatkan', /belum memakai plugin/.test(await js(DAFTAR, '$("d").textContent')));
await ketuk('[data-a=ada]'); await tidur(4);
if (adaChrome) { const {u, info} = await tabChrome('https://claude.ai/new?q='); cek('kalimat tema terisi lewat alamat', u && new URL(u).searchParams.get('q') === TEMA.tema[0].kalimat, info + ' ' + u); } buka(); await tidur(2);
cek('masuk ke Terakhir dipakai', (await tema()).startsWith('Cerita horor,Cerita horor'), await tema());
TEMA.versi = '2'; TEMA.tema.push({...TEMA.tema[1], id: 'baru', judul: 'Tema baru'}); await ulangTema(); cek('tema baru muncul tanpa versi baru aplikasi', (await tema()).includes('Tema baru'));
await js(DAFTAR, 'kembali();1'); cek('akun diberi tanda plugin baru', /Ada plugin baru/.test(await js(DAFTAR, '$("akunClaude").textContent'))); await js(DAFTAR, 'ubahAkunClaude(C[1].id,{plugin:false});1');
// File plugin
await ketuk('#pluginClaude'); cek('bertanya akun yang mana', await js(DAFTAR, 'document.querySelectorAll("#d .r").length') === 3); await ketuk('[data-a="1"]'); potret('claudeplugin');
const simpan = async () => { await ketuk('[data-a=simpan]'); for (let i = 0; i < 20; i++) { const t = await js(DAFTAR, '$("statusPlugin").textContent'); if (t && !/Mengambil/.test(t)) return t; await tidur(1); } return ''; };
const berkas = () => sh('ls /sdcard/Download || true').split(/\s+/).filter(x => /^sugi-(gpt|claude)/i.test(x)).join();
let p = await simpan(); cek('belum disiapkan: diberi tahu', /belum tersedia/.test(p) && !berkas(), p);
cek('permintaan membawa kode member', minta.at(-1) === '/rest/v1/rpc/ambil_plugin {"k":"UJI","n":"claude"}', minta.at(-1));
status = 503; p = await simpan(); cek('server terganggu: diberi tahu', /belum bisa diambil/.test(p) && !berkas(), p); status = 200;
jawab = [{isi: Buffer.from('<html>').toString('base64')}]; p = await simpan(); cek('isi rusak ditolak', /belum bisa diambil/.test(p) && !berkas(), p);
jawab = [{isi: ZIP.toString('base64')}]; p = await simpan(); cek('tersimpan di Unduhan', /tersimpan/.test(p) && berkas() === 'Sugi-claude-video.zip', p + ' ' + berkas()); potret('claudesimpan');
cek('isinya utuh', sh('md5sum /sdcard/Download/Sugi-claude-video.zip').slice(0, 32) === (await import('node:crypto')).createHash('md5').update(ZIP).digest('hex'));
jawab = [{isi: 'berkas:tidak-ada.zip'}]; p = await simpan(); cek('berkas besar hilang: diberi tahu', /belum bisa diambil/.test(p), p);
jawab = [{isi: 'berkas:../rahasia'}]; p = await simpan(); cek('nama berkas aneh ditolak', /belum bisa diambil/.test(p) && !minta.at(-1).includes('rahasia'), p);
jawab = [{isi: 'berkas:sugi-uji.zip'}]; simpanan['sugi-uji.zip'] = BESAR; p = await simpan(); cek('berkas 9 MB tersimpan utuh', /tersimpan/.test(p) && sh('md5sum /sdcard/Download/Sugi-claude-video.zip').slice(0, 32) === (await import('node:crypto')).createHash('md5').update(BESAR).digest('hex'), p);
p = await simpan(); cek('disimpan lagi: tidak menjadi dua berkas', /tersimpan/.test(p) && berkas() === 'Sugi-claude-video.zip', berkas());
await ketuk('[data-a=buka]'); await diChrome('halaman Plugins Claude terbuka', 'https://claude.ai/customize/plugins');
await ketuk('[data-a=sudah]'); cek('ditandai hanya di akun itu', await akun() === 'Claude 1/app/false,Claude 2/chrome/true,Claude 3/edge/false', await akun());
await js(DAFTAR, 'panduanPlugin(P[0].id);1'); p = await simpan(); cek('plugin ChatGPT juga bisa disimpan', /tersimpan/.test(p) && berkas().includes('sugi-gpt.zip') && minta.filter(x => x.includes('ambil_plugin')).at(-1).includes('"n":"gpt"'), berkas()); await tutup();
await js(DAFTAR, 'pindahClaude(C[0].id,"chrome");1'); cek('bertukar tempat', await akun() === 'Claude 1/chrome/false,Claude 2/app/true,Claude 3/edge/false', await akun());
await js(DAFTAR, 'menuClaude(C[2].id);1'); potret('claudemenu'); await ketuk('[data-a=hapus]'); await ketuk('[data-a=ya]');
sh(`am force-stop ${PKG}`); buka(); await siap(); cek('daftar akun tetap ada setelah ditutup', await akun() === 'Claude 1/chrome/false,Claude 2/app/true', await akun());
await ketuk('#pintuClaude'); await js(DAFTAR, 'kembali();1'); cek('tombol kembali ke halaman awal', await js(DAFTAR, 'layar') === 'pintu');
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exit(gagal ? 1 : 0);
