// Mengukur kelancaran gulir daftar skill, dengan dan tanpa hiasan. Android virtual menggambar tanpa kartu grafis,
// jadi yang dinilai perbandingannya, bukan angkanya.
import {PKG, adb, sh, tidur, buka, gagal, cek, js, DAFTAR} from './bantu.mjs';
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
adb('install', process.argv[2]);
buka();
let siap; for (let i = 0; i < 30 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"?S.data():""'); await tidur(1); }
await js(DAFTAR, 'bukaSkill("");document.head.append(Object.assign(document.createElement("style"),{id:"coba"}));1'); await tidur(5);

const CARA = {
  'lengkap': ['', ''],
  'tanpa efek fokus': ['', 'letak=[];document.querySelectorAll("#daftar .k").forEach(e=>{e.style.cssText="";e.classList.remove("pusat")})'],
  'fokus tanpa redup': ['#daftar .k{opacity:1!important}', ''],
  'dinding satu lapisan': ['#dinding>div{will-change:transform}', ''],
  'tanpa bayangan kartu': ['#daftar .k,#daftar .st{box-shadow:none}', ''],
  'fokus tanpa cahaya': ['#daftar .k::after{display:none}', ''],
  'tanpa dinding': ['#dinding{display:none}', ''],
  'polos': ['#dinding,#daftar .k::after{display:none}#daftar .k{will-change:auto}', 'letak=[];document.querySelectorAll("#daftar .k").forEach(e=>{e.style.cssText="";e.classList.remove("pusat")})'],
};
const nilai = {};
for (let ulang = 0; ulang < 3; ulang++) for (const [n, [css, kode]] of Object.entries(CARA)) {
  await js(DAFTAR, `$('coba').textContent=${JSON.stringify(css)};scrollTo(0,0);ukurFokus();${kode};1`); await tidur(1);
  await js(DAFTAR, 'window.f=[];window.lari=1;(function g(t){f.push(t);scrollTo(0,(t-f[0])*.5);lari&&requestAnimationFrame(g)})(performance.now());1'); await tidur(3);
  const x = await js(DAFTAR, 'lari=0;f.length>3?(f.at(-1)-f[1])/(f.length-2):9999'); (nilai[n] ||= []).push(x);
}
const tengah = n => nilai[n].sort((a, b) => a - b)[1];
for (const n in nilai) console.log(`OK    ukur ${n}: ${tengah(n).toFixed(1)} ms per bingkai (${nilai[n].map(x => x.toFixed(0)).join(', ')})`);
cek('efek fokus tidak jauh lebih berat', tengah('lengkap') < tengah('tanpa efek fokus') * 1.4 + 5);
process.exitCode = gagal ? 1 : 0;
