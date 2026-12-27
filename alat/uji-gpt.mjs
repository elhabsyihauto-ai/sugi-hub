// Pintu ChatGPT: Chrome membuka chatgpt.com dengan teks skill utuh di alamatnya, dan teksnya juga tersalin. Halamannya sengaja tidak dimuat.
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
const G = JSON.parse(readFileSync('konten/gpt.json', 'utf8')).skill;
sh('logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]);
const siap = async () => { for (let i = 0; i < 30; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
const depan = () => (sh('dumpsys activity activities').match(/topResumedActivity=.*/) || [''])[0];
const adaChrome = sh('pm list packages com.android.chrome').includes('chrome');
console.log(`OK    Chrome ${adaChrome ? 'tersedia' : 'TIDAK tersedia, hanya pesannya yang diuji'}`);
if (adaChrome) sh(`am set-debug-app --persistent com.android.chrome; echo 'chrome --disable-fre --no-default-browser-check --no-first-run --host-resolver-rules="MAP chatgpt.com 127.0.0.1"' > /data/local/tmp/chrome-command-line`);
buka(); cek('aplikasi siap', await siap());
cek('pintu menyebut jumlah akun', await js(DAFTAR, '$("nGpt").textContent') === '1 akun');
await js(DAFTAR, '$("pintuGpt").click();$("skillGpt").click();1'); await tidur(1); potret('gpt');
cek('daftar skill ChatGPT', await js(DAFTAR, 'layar+gpt+document.querySelectorAll("#daftar .k").length') === 'skilltrue' + G.length);
/** Menempel sungguhan ke kolom sementara. Mengetik "uji" dulu membuktikan kolomnya benar-benar menerima papan ketik. */
async function tempelan() {
  await js(DAFTAR, 'document.getElementById("uji")?.remove();window.t=document.createElement("textarea");t.id="uji";t.style="position:fixed;top:40%;left:0;height:120px;z-index:9";document.body.append(t);1');
  const [x, y] = (await js(DAFTAR, '(()=>{const r=t.getBoundingClientRect();return [(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio].map(Math.round).join()})()')).split(',').map(Number);
  const atas = Number(await js(DAFTAR, 'Math.round((screen.height-innerHeight)*devicePixelRatio)'));
  sh(`input tap ${x} ${y + Math.min(atas, 150)}`); await tidur(2); sh('input text uji'); await tidur(1);
  const kontrol = await js(DAFTAR, 't.value+" "+(document.activeElement===t)');
  await js(DAFTAR, 't.value="";1');
  let cara = 'Ctrl+V'; sh('input keycombination 113 50'); await tidur(2);
  let isi = await js(DAFTAR, 't.value');
  if (!isi) { cara = 'tombol tempel'; sh('input keyevent 279'); await tidur(2); isi = await js(DAFTAR, 't.value'); }
  await js(DAFTAR, 't.remove();1'); return {isi, info: `ketikan percobaan: ${kontrol}, cara: ${cara}`};
}
/** Alamat tab yang benar-benar diterima Chrome, lewat alat pengembangnya. */
async function tabChrome(awal = 'https://chatgpt.com/?q=') {
  let info = '';
  for (let i = 0; i < 10; i++) {
    try {
      adb('forward', 'tcp:9444', 'localabstract:chrome_devtools_remote');
      const tab = (await (await fetch('http://127.0.0.1:9444/json')).json()).map(x => x.url); info = tab.map(x => x.slice(0, 60)).join(' | ');
      const u = tab.find(x => x.startsWith(awal)); if (u) return {u, info};
    } catch (e) { info = String(e).slice(0, 200); }
    await tidur(1);
  }
  return {u: '', info};
}
const akun = () => js(DAFTAR, 'P.map(a=>[a.nama,a.tempat,a.plugin].join("/")).join()');
const ketuk = async x => { await js(DAFTAR, `document.querySelector(${JSON.stringify(x)}).click();1`); await tidur(1); };
cek('awalnya satu akun di Chrome tanpa plugin', await akun() === 'ChatGPT 1/chrome/false', await akun());
await js(DAFTAR, 'kembali();1'); cek('kembali ke daftar akun ChatGPT', await js(DAFTAR, 'layar') === 'gpt');
await ketuk('#pasangPlugin'); potret('gptplugin'); await ketuk('[data-a=buka]'); await tidur(4);
if (adaChrome) { const {u, info} = await tabChrome('https://chatgpt.com/plugins'); cek('halaman Plugins terbuka di Chrome', u && depan().includes('com.android.chrome'), info); }
buka(); await tidur(2); await js(DAFTAR, 'if($("dlg").open)$("dlg").close();$("skillGpt").click();1');
for (const [id, singkat] of [['sugi-horor', ''], ['sugi-model-baju', ''], ['sugi-model-baju', 'Sugi Studio, mulai skill 3: Model memakai baju'], ['sugi-horor', 'Sugi Studio, mulai skill 8: Cerita horor']]) {
  // Tempatnya aplikasi ChatGPT yang belum terpasang: harus jatuh ke Chrome.
  if (singkat) await js(DAFTAR, 'ubahAkunGpt("gpt-1",{plugin:true,tempat:"app"});1');
  await js(DAFTAR, `detailGpt("${id}");1`); await tidur(1); if (id === 'sugi-horor') potret('gptskill');
  await js(DAFTAR, 'document.querySelector("[data-a=buka]").click();1'); await tidur(5);
  const d = depan(), niat = sh('dumpsys activity activities').match(/dat=https\S+/g) || [];
  if (adaChrome) {
    cek(`${id}: Chrome tampil`, d.includes('com.android.chrome'), d.slice(0, 120));
    cek(`${id}: alamat ChatGPT`, niat.some(x => x.includes('chatgpt.com')), niat.join(' ').slice(0, 200));
    const {u, info} = await tabChrome(), q = u && new URL(u).searchParams.get('q'), harus = singkat || G.find(x => x.id === id).teks;
    cek(`${id}: teks terisi utuh lewat alamat`, q === harus, `${(q || '').length} dari ${harus.length} huruf, alamat ${u.length} huruf, tab: ${info}`);
  } else cek(`${id}: tanpa Chrome tetap di aplikasi`, d.includes(PKG));
  buka(); await tidur(2);
  cek(`${id}: kembali ke daftar skill`, depan().includes(PKG) && await js(DAFTAR, 'layar+gpt') === 'skilltrue');
  const {isi, info} = await tempelan(), asli = singkat || G.find(x => x.id === id).teks;
  cek(`${id}: teks tersalin utuh`, isi === asli, `${(isi || '').length} dari ${asli.length} huruf, ${info}`);
}
// Aplikasi ChatGPT tiruan: hanya layar kosong yang menerima alamat chatgpt.com. Sebelum ini terpasang, mode plugin di atas sudah membuktikan jatuhnya ke Chrome.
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
pasangTiruan('com.openai.chatgpt', '<action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="https" android:host="chatgpt.com"/>');
const mulai = async (id, tombol = 'buka') => { await js(DAFTAR, `detailGpt("${id}");1`); await tidur(1); await ketuk(`[data-a=${tombol}]`); await tidur(3); };
const alamatGpt = () => (sh('dumpsys activity activities').match(/dat=https:\/\/chatgpt\.com\S*/g) || []).join(' ');
await mulai('sugi-horor');
cek('aplikasi ChatGPT tampil', depan().includes('com.openai.chatgpt'), depan().slice(0, 120));
cek('aplikasi menerima kalimat pendek', alamatGpt().includes('?q=Sugi%20Studio,%20mulai%20skill%208:%20Cerita%20horor'), alamatGpt().slice(0, 300));
buka(); await tidur(2); cek('kembali dari aplikasi ChatGPT', depan().includes(PKG));
await mulai('sugi-horor', 'lengkap'); cek('aturan lengkap: aplikasi ChatGPT tampil', depan().includes('com.openai.chatgpt'), depan().slice(0, 120));
buka(); await tidur(2); { const {isi} = await tempelan(); cek('aturan lengkap tersalin untuk ditempel', isi === G.find(x => x.id === 'sugi-horor').teks); }
// Tiga akun
await js(DAFTAR, 'kembali();1');
await ketuk('#tambahGpt'); await ketuk('[data-a=chrome]'); await ketuk('[data-a=tutup]'); await ketuk('#tambahGpt'); await ketuk('[data-a=edge]'); await ketuk('[data-a=tutup]'); potret('gptakun');
cek('tiga akun, tiga tempat', await akun() === 'ChatGPT 1/app/true,ChatGPT 2/chrome/false,ChatGPT 3/edge/false', await akun());
cek('akun keempat tidak bisa ditambah', await js(DAFTAR, '$("tambahGpt").closest(".lantai").hidden'));
if (adaChrome) { await ketuk('#akunGpt [data-buka]:not([data-buka=gpt-1])'); await tidur(4); cek('kartu ChatGPT 2 membuka Chrome', depan().includes('com.android.chrome'), depan().slice(0, 120)); buka(); await tidur(2); }
await js(DAFTAR, 'bukaAkunGpt(P[2].id);1'); await tidur(4); if (adaChrome) { const {u, info} = await tabChrome('https://play.google.com/store/apps/details?id=com.microsoft.emmx'); cek('Edge belum terpasang: diarahkan ke Play Store', u, info); } buka(); await tidur(2);
await js(DAFTAR, 'pindahTempat("gpt-1","chrome");1'); cek('bertukar tempat', await akun() === 'ChatGPT 1/chrome/true,ChatGPT 2/app/false,ChatGPT 3/edge/false', await akun());
sh(`am force-stop ${PKG}`); buka(); cek('aplikasi siap lagi', await siap()); cek('akun ChatGPT tetap ada setelah ditutup', await akun() === 'ChatGPT 1/chrome/true,ChatGPT 2/app/false,ChatGPT 3/edge/false', await akun());
await js(DAFTAR, '$("pintuGpt").click();$("skillGpt").click();detailGpt("sugi-horor");1'); await ketuk('[data-a=buka]'); cek('bertanya akun yang mana', await js(DAFTAR, 'document.querySelectorAll("#d .r").length') === 3); potret('gptpilih'); await ketuk('[data-a=tutup]');
await js(DAFTAR, 'pindah("pintu");$("pintuStudio").click();1'); await tidur(4); if (adaChrome) { const {u, info} = await tabChrome('https://gemini.google.com/share/7357bcc38138'); cek('pintu Sugi Studio membuka Canvas di Chrome', u, info); } buka(); await tidur(2);
// CapCut, Suno, ElevenLabs, dan Claude belum terpasang di Android virtual ini.
await js(DAFTAR, 'S.bukaCapcut();1'); await tidur(4); if (adaChrome) { const {u, info} = await tabChrome('https://play.google.com/store/apps/details?id=com.lemon.lvoverseas'); cek('CapCut belum ada: diarahkan ke Play Store', u, info); } buka(); await tidur(2);
await js(DAFTAR, 'S.bukaClaude();1'); await tidur(4); if (adaChrome) { const {u, info} = await tabChrome('https://claude.ai/'); cek('Claude belum ada: claude.ai terbuka', u, info); } buka(); await tidur(2);
for (const [n, u0] of [['Suno', 'https://suno.com/'], ['Eleven', 'https://elevenlabs.io/']]) { await js(DAFTAR, `S.buka${n}();1`); await tidur(4); if (adaChrome) { const {u, info} = await tabChrome(u0); cek(`${n} belum ada: situsnya terbuka`, u, info); } buka(); await tidur(2); }
const ikon = '<action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/><category android:name="android.intent.category.DEFAULT"/>';
for (const [n, paket] of [['Capcut', 'com.lemon.lvoverseas'], ['Suno', 'com.suno.android'], ['Eleven', 'io.elevenlabs.coreapp'], ['Claude', 'com.anthropic.claude']]) { pasangTiruan(paket, ikon); await js(DAFTAR, `$("pintu${n}").click();1`); await tidur(3); cek(`${n} terpasang: aplikasinya terbuka`, depan().includes(paket), depan().slice(0, 120)); buka(); await tidur(2); }
cek('masuk ke Terakhir dipakai', await js(DAFTAR, 'JSON.stringify(ingat("terakhir-gpt"))') === '["sugi-horor","sugi-model-baju"]');
await js(DAFTAR, '$("gptKeFlow").click();1'); cek('tombol ke Google Flow', await js(DAFTAR, 'layar') === 'flow');
await js(DAFTAR, 'kembali();keAwal();bukaSkill("");1');
cek('skill Muse tidak berubah', await js(DAFTAR, 'gpt+" "+document.querySelectorAll("#daftar .k").length+" "+$("aturan").hidden+" "+$("caraGpt").hidden') === 'false 35 false true');
await js(DAFTAR, 'detail("sugi-horor");1'); cek('detail Muse tetap memasang ke Muse', (await js(DAFTAR, '$("d").textContent')).includes('Pasang ke'));
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
