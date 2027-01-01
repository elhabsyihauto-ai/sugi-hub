'use strict';
// Penyesuaian untuk PC. Dimuat setelah aplikasi.js, yang sama persis dengan versi HP.
{
  const gaya = document.createElement('style');
  gaya.textContent = `body{font-family:"Segoe UI",system-ui,sans-serif}button:hover{filter:brightness(1.12)}
#pcPesan{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:min(92vw,560px);background:#1c150c;border:1px solid #e0a83a;border-radius:16px;padding:12px 20px;box-shadow:0 8px 30px #000a;z-index:9;text-align:center}
::-webkit-scrollbar{width:12px;height:8px}::-webkit-scrollbar-thumb{background:#7a5c26;border-radius:8px;border:2px solid #0e0b07}::-webkit-scrollbar-track{background:#0e0b07}
#dinding>div{inset:-14% -8%}.chips{flex-wrap:wrap}`;
  document.head.append(gaya);
}
let pcJeda;
function pcPesan(t) {
  let e = $('pcPesan');
  if (!e) { e = document.createElement('div'); e.id = 'pcPesan'; e.setAttribute('role', 'status'); }
  // Di dalam dialog, supaya tidak tertutup olehnya.
  ($('dlg').open ? $('dlg') : document.body).append(e);
  e.textContent = t;
  clearTimeout(pcJeda);
  pcJeda = setTimeout(() => e.remove(), 6000);
}
/** Kabar tentang APK tetap tampil, tetapi tanpa tombol unduhnya. */
function pcKabar() { KB = KB.map(x => /\.apk$/.test(x.tautan || '') ? {...x, tautan: ''} : x); if (layar === 'kabar') gambarKabar(); }
{ const asli = muatUlangKonten; muatUlangKonten = () => { asli(); pcKabar(); }; muatUlangKonten(); }
$('tambahGpt').onclick = () => {
  let n = 1; while (P.some(a => a.nama === 'ChatGPT ' + n)) n++;
  simpanAkunGpt([...P, {id: 'gpt-' + Date.now().toString(36), nama: 'ChatGPT ' + n, tempat: 'chrome', plugin: false, catatan: '', kuota: false, dibuka: 0}]);
  dialog(`<h2>ChatGPT ${n} ditambahkan</h2><p>Klik kartunya, lalu login sekali di jendela Chrome yang terbuka. Jendela itu hanya untuk akun ini, jadi tidak mengeluarkan akun lain.</p>`, {});
};
tambahClaude = () => {
  const n = akunClaudeBaru('chrome');
  dialog(`<h2>Claude ${n} ditambahkan</h2><p>Klik kartunya, lalu login sekali di jendela Chrome yang terbuka. Jendela itu hanya untuk akun ini, jadi tidak mengeluarkan akun lain.</p>`, {});
};
addEventListener('keydown', e => { if (e.altKey && e.key === 'ArrowLeft') kembali(); });
/** Dipanggil saat notifikasi kabar diklik. */
function terkunciAtauKabar() { if (!S.terkunci()) keKabar('pintu'); }
