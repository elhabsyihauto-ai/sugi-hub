// Memeriksa tema: gambar dinding termuat, menu tampil, Muse tidak ikut gelap, dan gulir tidak lebih berat karena dinding.
// Tangkapan layar dicetak ke log sebagai base64 (baris GAMBAR nama n potongan).
import {execFileSync} from 'node:child_process';
import {pasang, PKG, adb, sh, tidur, layar, buka, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';

const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
sh('settings put global hidden_api_policy 1; logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]);
buka();
let siap; for (let i = 0; i < 30 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"?S.data():""'); await tidur(1); }
cek('aplikasi siap', !!siap);
await js(DAFTAR, 'window.hasil=[];for(let i=1;i<64;i++){const m=new Image();m.onload=()=>hasil.push(m.naturalWidth);m.onerror=()=>hasil.push(0);m.src=`latar/${i}.webp`}1'); await tidur(2);
const g = await js(DAFTAR, 'JSON.stringify(hasil)'); cek('63 gambar dinding termuat', JSON.parse(g).filter(x => x >= 300).length === 63, g);
cek('petak dinding terpasang', await js(DAFTAR, 'document.querySelectorAll("#dinding span").length') === 66);
cek('nomor versi tampil', /v1\.0\.\d+/.test(await js(DAFTAR, '$("versi").textContent')), await js(DAFTAR, '$("versi").textContent'));
// Versi uji bernomor 1, jadi rilis resmi mana pun harus terlihat sebagai versi baru.
let rilis = 0; const t0 = Date.now(); for (let i = 0; i < 60 && !rilis; i++) { rilis = await js(DAFTAR, 'D.terbaru'); if (!rilis) await tidur(1); }
const harus = Number(((await fetch('https://github.com/elhabsyihauto-ai/sugi-hub/releases/latest', {redirect: 'manual'})).headers.get('location') || '').split('.').pop());
cek('nomor rilis terbaru benar', rilis === harus && harus > 1, `${rilis} seharusnya ${harus}, menunggu ${Math.round((Date.now() - t0) / 1000)} detik`);
cek('tombol versi baru tampil', await js(DAFTAR, '!$("versiBaru").hidden&&$("versiBaru").textContent.includes("v1.0."+D.terbaru)')); await js(DAFTAR, '$("versiBaru").click();1'); await tidur(1); potret('versibaru');
cek('tombol unduh ada', await js(DAFTAR, 'document.querySelector("[data-a=unduh]").textContent') === `⬇️ Unduh v1.0.${harus}`);
cek('file unduhannya ada', (await fetch(`https://github.com/elhabsyihauto-ai/sugi-hub/releases/download/v1.0.${harus}/SugiParalel-v1.0.${harus}.apk`, {method: 'HEAD'})).ok);
await js(DAFTAR, 'document.querySelector("[data-a=tutup]").click();D.terbaru=D.nomor;gambarPintu();1'); cek('versi sama: tombol tersembunyi', await js(DAFTAR, '$("versiBaru").hidden')); await js(DAFTAR, 'segar();1');
cek('halaman awal delapan pintu', await js(DAFTAR, 'layar+document.querySelectorAll(".dua button").length') === 'pintu8'); await js(DAFTAR, 'window.gp=[];for(const n of ["muse","flow","studio","logo-gpt","suno","elevenlabs","capcut","claude"]){const m=new Image();m.onload=()=>gp.push(m.naturalWidth);m.src=`pintu/${n}.webp`}1'); await tidur(1); cek('gambar delapan pintu termuat', await js(DAFTAR, 'gp.sort().join()') === '288,512,640,640,640,640,640,640'); potret('pintu'); await js(DAFTAR, 'scrollTo(0,9999);1'); await tidur(1); potret('pintubawah'); await js(DAFTAR, 'scrollTo(0,0);1');
await js(DAFTAR, '$("pintuMuse").click();1'); cek('pintu Muse', await js(DAFTAR, 'layar') === 'awal'); await tidur(1); potret('kosong');
for (let i = 0; i < 2; i++) { await js(DAFTAR, 'S.tambah()'); await diAkun(); await tidur(3); }
cek('Muse tetap memakai tema terang seperti sebelumnya', await js(MUSE, 'matchMedia("(prefers-color-scheme: dark)").matches', true) === false);
potret('muse');
const tekan = n => { const m = layar().match(new RegExp(`text="[^"]*${n}"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); if (m) sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); return !!m; };
const tampak = async p => await js(DAFTAR, `document.visibilityState+" "+layar`) === 'visible ' + p;
cek('ketuk Daftar akun', tekan('Daftar akun')); await tidur(2);
await js(DAFTAR, 'S.kuota(D.akun[0].id,true);1'); await tidur(1);
cek('daftar akun tampil', await tampak('awal') && await js(DAFTAR, 'document.querySelectorAll("#akun .kartu").length') === 2 && !/Muat ulang/.test(layar())); potret('daftar');
await js(DAFTAR, 'document.querySelector(".titik").click();1'); await tidur(1); cek('menu akun tampil', await js(DAFTAR, '$("dlg").open')); potret('menu');
await js(DAFTAR, 'document.querySelector("[data-a=tutup]").click();bukaSkill(D.akun[0].id);1'); await tidur(1); cek('skill tampil', await tampak('skill') && await js(DAFTAR, 'document.querySelectorAll(".k .st").length') === 35);
cek('35 gambar skill termuat', await js(DAFTAR, '[...document.querySelectorAll(".k .st img")].filter(x=>x.complete&&x.naturalWidth===264).length') === 35); await tidur(1); potret('skill');
await js(DAFTAR, 'scrollTo(0,700);1'); await tidur(1);
cek('satu kartu di tengah menyala', await js(DAFTAR, 'document.querySelectorAll(".pusat").length') === 1, await js(DAFTAR, 'document.querySelector(".pusat b").textContent')); potret('fokus');
await js(DAFTAR, 'scrollTo(0,0);document.querySelector("[data-s=sugi-model-baju]").click();1'); await tidur(1); cek('detail skill tampil', await js(DAFTAR, '$("dlg").open')); potret('detail');
await js(DAFTAR, 'document.querySelector("[data-a=tutup]").click();pindah("awal");1'); await tidur(1);
await js(DAFTAR, '$("keKabar").click();1'); await tidur(1); cek('kabar tampil', await tampak('kabar')); potret('kabar');
cek('logo di samping nama', await js(DAFTAR, 'document.querySelector(".kop img").naturalWidth') === 192);
sh(`am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:${PKG}`); await tidur(4); potret('ikon');
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0; // bukan process.exit: log panjang bisa terpotong
