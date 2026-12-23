// Memeriksa tema: gambar dinding termuat, menu tampil, Muse tidak ikut gelap, dan gulir tidak lebih berat karena dinding.
// Tangkapan layar dicetak ke log sebagai base64 (baris GAMBAR nama n potongan).
import {execFileSync} from 'node:child_process';
import {PKG, adb, sh, tidur, layar, buka, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';

const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
const gulir = async () => { // rata-rata jarak antarbingkai (ms) saat menggulir
  await js(DAFTAR, 'window.f=[];window.lari=1;scrollTo(0,0);(function g(t){f.push(t);scrollBy(0,18);lari&&requestAnimationFrame(g)})(performance.now());1'); await tidur(4);
  return js(DAFTAR, 'lari=0;f.length>20&&scrollY>300?Math.round((f.at(-1)-f[1])/(f.length-2)*10)/10:0');
};

sh('settings put global hidden_api_policy 1; logcat -c');
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
adb('install', process.argv[2]);
buka();
let siap; for (let i = 0; i < 30 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"?S.data():""'); await tidur(1); }
cek('aplikasi siap', !!siap);
await js(DAFTAR, 'window.hasil=[];for(let i=1;i<12;i++){const m=new Image();m.onload=()=>hasil.push(m.naturalWidth);m.onerror=()=>hasil.push(0);m.src=`latar/${i}.webp`}1'); await tidur(2);
const g = await js(DAFTAR, 'JSON.stringify(hasil)'); cek('11 gambar dinding termuat', JSON.parse(g).filter(x => x === 420).length === 11, g);
cek('petak dinding terpasang', await js(DAFTAR, 'document.querySelectorAll("#dinding span").length') === 66);
potret('kosong');
for (let i = 0; i < 2; i++) { await js(DAFTAR, 'S.tambah()'); await diAkun(); await tidur(3); }
cek('Muse tetap memakai tema terang seperti sebelumnya', await js(MUSE, 'matchMedia("(prefers-color-scheme: dark)").matches', true) === false);
potret('muse');
const tekan = n => { const m = layar().match(new RegExp(`text="[^"]*${n}"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); if (m) sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); return !!m; };
const tampak = async p => await js(DAFTAR, `document.visibilityState+" "+layar`) === 'visible ' + p;
cek('ketuk Daftar akun', tekan('Daftar akun')); await tidur(2);
await js(DAFTAR, 'S.kuota(D.akun[0].id,true);1'); await tidur(1);
cek('daftar akun tampil', await tampak('awal') && await js(DAFTAR, 'document.querySelectorAll(".kartu").length') === 2 && !/Muat ulang/.test(layar())); potret('daftar');
await js(DAFTAR, 'document.querySelector(".titik").click();1'); await tidur(1); cek('menu akun tampil', await js(DAFTAR, '$("dlg").open')); potret('menu');
await js(DAFTAR, 'document.querySelector("[data-a=tutup]").click();bukaSkill(D.akun[0].id);1'); await tidur(1); cek('skill tampil', await tampak('skill') && await js(DAFTAR, 'document.querySelectorAll(".k .st").length') === 35);
cek('35 gambar skill termuat', await js(DAFTAR, '[...document.querySelectorAll(".k .st img")].filter(x=>x.complete&&x.naturalWidth===264).length') === 35); await tidur(1); potret('skill');
await js(DAFTAR, 'scrollTo(0,700);1'); await tidur(1);
cek('satu kartu di tengah menyala', await js(DAFTAR, 'document.querySelectorAll(".pusat").length') === 1, await js(DAFTAR, 'document.querySelector(".pusat b").textContent')); potret('fokus');
const a = await gulir(); await js(DAFTAR, 'letak=[];1'); const c = await gulir(); await js(DAFTAR, 'ukurFokus();1');
cek('gulir tidak jauh lebih berat karena efek fokus', a > 0 && c > 0 && a < c * 1.5 + 5, `dengan efek ${a} ms, tanpa ${c} ms`); await js(DAFTAR, '$("dinding").hidden=true;1'); const b = await gulir(); await js(DAFTAR, '$("dinding").hidden=false;1');
cek('gulir tidak jauh lebih berat karena dinding', a > 0 && b > 0 && a < b * 1.5 + 5, `dengan dinding ${a} ms, tanpa ${b} ms`);
await js(DAFTAR, 'scrollTo(0,0);document.querySelector("[data-s=sugi-model-baju]").click();1'); await tidur(1); cek('detail skill tampil', await js(DAFTAR, '$("dlg").open')); potret('detail');
await js(DAFTAR, 'document.querySelector("[data-a=tutup]").click();pindah("awal");1'); await tidur(1);
await js(DAFTAR, '$("keKabar").click();1'); await tidur(1); cek('kabar tampil', await tampak('kabar')); potret('kabar');
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0; // bukan process.exit: log panjang bisa terpotong
