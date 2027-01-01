'use strict';
const S = window.SugiHub, $ = i => document.getElementById(i);
const aman = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
let D = {akun: [], didukung: true}, K = {skill: [], aturan: {versi: ''}}, KB = [], F = [], G = [], P = [], C = [], gpt = false, layar = 'pintu', asalKabar = 'pintu', target = '', kat = 'Semua';
const ingat = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

function muat() {
  try { D = JSON.parse(S.data()); if (typeof D.akun === 'string') D.akun = JSON.parse(D.akun); } catch { D = {akun: [], didukung: true}; }
  try { F = JSON.parse(S.flow()); } catch { F = []; }
  try { P = JSON.parse(S.akunGpt()); } catch { P = []; }
  if (!Array.isArray(P) || !P.length) P = akunGptAwal();
  try { C = JSON.parse(S.akunClaude()); } catch { C = []; }
  if (!Array.isArray(C) || !C.length) C = akunClaudeAwal();
}
function muatUlangKonten() {
  try { K = JSON.parse(S.katalog()); } catch { K = {skill: [], aturan: {versi: ''}}; }
  try { KB = JSON.parse(S.kabar()).kabar || []; } catch { KB = []; }
  // Skill versi ChatGPT memakai judul dan gambar dari katalog yang sama, hanya teksnya berbeda.
  try { G = JSON.parse(S.gpt()).skill.map(g => { const x = K.skill.find(s => s.id === g.id); return x && {...x, ...g}; }).filter(Boolean); } catch { G = []; }
  segar();
}
const cariAkun = id => D.akun.find(a => a.id === id);
function lalu(t) {
  if (!t) return 'Belum dibuka';
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'Baru saja dibuka';
  if (m < 60) return `Dibuka ${m} menit yang lalu`;
  if (m < 1440) return `Dibuka ${Math.floor(m / 60)} jam yang lalu`;
  return `Dibuka ${Math.floor(m / 1440)} hari yang lalu`;
}
function statusAturan(a) {
  const v = a.pasang && a.pasang.aturan;
  return !v ? 'Aturan Sugi belum dipasang' : v === K.aturan.versi ? 'Aturan Sugi v' + v : 'Ada aturan Sugi baru';
}
/** Tanpa kode member, tidak ada layar lain yang bisa dibuka. */
function cekKunci() {
  const z = S.terkunci();
  if (!z && layar === 'kunci') pindah('pintu');
  if (z && layar !== 'kunci') { target = ''; pindah('kunci'); }
  return z;
}
function hasilKode(r) {
  $('bukaKunci').disabled = false; $('bukaKunci').textContent = 'Masuk';
  $('salahKode').textContent = r === 1 ? '' : r === 0 ? 'Kode tidak ditemukan. Periksa lagi hurufnya, atau hubungi admin.' : 'Kode belum bisa diperiksa. Cek internet, lalu coba lagi.';
  if (r === 1) { $('kode').value = ''; $('kode').blur(); }
  segar();
}
function segar() { muat(); if (cekKunci()) return; gambarPintu(); gambarAwal(); gambarFlow(); gambarAkunGpt(); gambarAkunClaude(); if (layar === 'tema') gambarTema(); if (layar === 'skill') gambarSkill(); if (layar === 'kabar') gambarKabar(); }

function gambarPintu() {
  const n = l => l.length + ' akun', k = KB.length && ingat('kabar-dibaca') !== KB[0].id ? '📣 Kabar baru' : '📣 Kabar';
  $('nMuse').textContent = n(D.akun); $('nFlow').textContent = n(F); $('nGpt').textContent = n(P); $('nClaude').textContent = n(C);
  $('ajakNotif').hidden = S.notifikasiAktif() || ingat('notif-ditawarkan') === true;
  $('versi').textContent = D.versi ? ' · v' + D.versi : '';
  $('versiBaru').hidden = !(D.terbaru > D.nomor); $('versiBaru').textContent = `🔔 Versi baru v1.0.${D.terbaru} tersedia`;
  document.querySelectorAll('[data-kabar]').forEach(b => { b.textContent = k; });
}
/** Email disamarkan di layar supaya aman saat pengguna membagikan tangkapan layar. */
const samar = e => { const [a, b] = e.split('@'); return a.slice(0, 3) + '•••@' + b; };
function gambarFlow() {
  $('akunFlow').innerHTML = F.map((a, i) => `<div class="kartu"><button class="buka" data-buka="${aman(a.id)}"><span class="no">${i + 1}</span><span><b>${aman(a.nama)}</b><span class="lb">${aman(samar(a.email))}</span><span class="lb">${lalu(a.dibuka)}</span>${a.kuota ? '<span class="lb t">⏳ Kuota habis</span>' : ''}${a.catatan ? `<span class="ct">${aman(a.catatan)}</span>` : ''}</span></button><button class="titik" data-menu="${aman(a.id)}" aria-label="Menu ${aman(a.nama)}">⋮</button></div>`).join('')
    || '<div class="kosong"><b>Belum ada akun Flow</b>1. Login semua akun Google di Chrome, cukup sekali.<br>2. Ketuk Tambah akun Flow, lalu isi emailnya.<br>Setelah itu tinggal ketuk kartunya.</div>';
}

function gambarAwal() {
  $('tambah').hidden = !D.didukung;
  $('akun').innerHTML = !D.didukung
    ? '<div class="kosong"><b>Perlu diperbarui dulu</b>HP ini belum bisa memisahkan login tiap akun. Perbarui <b>Android System WebView</b> dan <b>Chrome</b> di Play Store, lalu buka lagi Sugi Paralel.</div>'
    : D.akun.map((a, i) => `<div class="kartu"><button class="buka" data-buka="${aman(a.id)}"><span class="no">${i + 1}</span><span><b>${aman(a.nama)}</b><span class="lb">${lalu(a.dibuka)}</span><span class="lb">${aman(statusAturan(a))}</span>${a.kuota ? '<span class="lb t">⏳ Kuota habis</span>' : ''}${a.catatan ? `<span class="ct">${aman(a.catatan)}</span>` : ''}</span></button><button class="titik" data-menu="${aman(a.id)}" aria-label="Menu ${aman(a.nama)}">⋮</button></div>`).join('')
      || '<div class="kosong"><b>Belum ada akun</b>Ketuk Tambah akun, lalu login sekali. Setelah itu tinggal ketuk kartunya.</div>';
}

function pindah(l) { layar = l; for (const x of ['pintu', 'awal', 'flow', 'gpt', 'claude', 'tema', 'skill', 'kabar', 'kunci']) $(x).hidden = x !== l; if ($('dlg').open) $('dlg').close(); scrollTo(0, 0); }
function keAwal() { target = ''; pindah('awal'); segar(); }
function bukaSkill(id, untukGpt) { target = id || ''; gpt = !!untukGpt; kat = 'Semua'; $('cari').value = ''; pindah('skill'); segar(); }
function kembali() {
  if ($('dlg').open) { $('dlg').close(); return true; }
  if (layar === 'pintu' || layar === 'kunci') return false;
  if (layar === 'awal' || layar === 'flow' || layar === 'gpt' || layar === 'claude') { pindah('pintu'); segar(); return true; }
  if (layar === 'tema') { pindah('claude'); segar(); return true; }
  if (layar === 'kabar') { pindah(asalKabar); segar(); return true; }
  if (layar === 'skill' && target) { S.tutup(); return true; }
  if (layar === 'skill' && gpt) { keAkunGpt(); return true; }
  keAwal(); return true;
}

/** Stiker tiap skill diambil dari katalog; warna alasnya mengikuti kategori. */
const stiker = x => `<div class="st w${[...new Set(K.skill.map(s => s.kategori))].indexOf(x.kategori) % 7}" aria-hidden="true">${aman(x.stiker || '⭐')}<img src="skill/${encodeURIComponent(x.id)}.webp" alt=""></div>`;
// Skill baru dari katalog mungkin belum punya gambar: tampilkan emojinya saja.
document.addEventListener('error', e => { if (e.target.matches && e.target.matches('.st img')) e.target.remove(); }, true);
function gambarSkill() {
  const a = cariAkun(target), p = a && a.pasang || {}, semua = gpt ? G : K.skill, q = $('cari').value.trim().toLowerCase();
  $('judulSkill').textContent = gpt ? 'Sugi GPT' : 'Sugi Muse'; $('aturan').hidden = gpt; $('caraGpt').hidden = !gpt;
  $('untuk').textContent = gpt ? 'Skill ChatGPT jadi prompt untuk Flow' : a ? 'Untuk ' + a.nama : 'Semua skill bisa dipakai di semua akun';
  $('aturan').innerHTML = `⚡ Aktifkan semua aturan Sugi<small>${a ? aman(statusAturan(a)) + '. ' : ''}Cukup sekali di tiap akun</small>`;
  const kats = ['Semua', ...new Set(semua.map(x => x.kategori))];
  $('chips').innerHTML = kats.map(k => `<button aria-pressed="${k === kat}" data-k="${aman(k)}">${aman(k)}</button>`).join('');
  const kartu = x => { const v = p[x.id]; return `<button class="k" data-s="${aman(x.id)}">${stiker(x)}<div><b>${aman(x.judul)}</b><span>${aman(x.ringkas)}</span>${v ? `<em>${v === x.versi ? 'Pernah dipasang di akun ini' : 'Ada versi baru, pasang ulang'}</em>` : ''}</div></button>`; };
  const cocok = x => (kat === 'Semua' || x.kategori === kat) && (!q || [x.judul, x.ringkas, x.kategori, ...(x.siapkan || [])].join(' ').toLowerCase().includes(q));
  let h = '';
  const t = (ingat(gpt ? 'terakhir-gpt' : 'terakhir') || []).map(i => semua.find(x => x.id === i)).filter(Boolean);
  if (kat === 'Semua' && !q && t.length) h += `<h2>Terakhir dipakai</h2><div class="g">${t.map(kartu).join('')}</div>`;
  for (const k of kats.slice(1)) { const l = semua.filter(x => x.kategori === k && cocok(x)); if (l.length) h += `<h2>${aman(k)}</h2><div class="g">${l.map(kartu).join('')}</div>`; }
  $('daftar').innerHTML = h || '<p style="padding:24px 0">Tidak ada skill yang cocok. Coba kata lain.</p>';
  ukurFokus();
}
function gambarKabar() {
  $('notifKabar').hidden = S.notifikasiAktif();
  $('isiKabar').innerHTML = KB.map((x, i) => `<div class="kb"><small>${aman(x.tanggal)}</small><h2>${aman(x.judul)}</h2><p>${aman(x.isi)}</p>${/^https:\/\//.test(x.tautan || '') ? `<button class="emas" data-t="${i}">${aman(x.tombol || 'Buka tautan')}</button>` : ''}</div>`).join('') || '<p style="padding:24px 0">Belum ada kabar.</p>';
}

let aksi = {};
function dialog(html, a) { aksi = a; $('d').innerHTML = html + '<button class="lebar" data-a="tutup">Tutup</button>'; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
const tutup = () => $('dlg').close();
const baris = (a, j, k, c) => `<button class="r ${c || ''}" data-a="${a}"><b>${j}</b>${k ? `<small>${k}</small>` : ''}</button>`;

function menuAkun(id) {
  const a = cariAkun(id); if (!a) return;
  dialog(`<h2>${aman(a.nama)}</h2>` + baris('nama', '✏️ Ganti nama') + baris('catatan', '📝 Tulis catatan', 'Tampil di bawah nama. Jangan tulis sandi.')
    + (S.riwayatLogin ? baris('riwayat', '🧾 Catatan login', 'Kapan akun masuk dan keluar') : '')
    + baris('kuota', a.kuota ? '✅ Hapus tanda kuota habis' : '⏳ Kuota habis', a.kuota ? '' : 'Hanya tanda pengingat di kartu ini') + baris('hapus', '🗑️ Hapus akun dari aplikasi', 'Akun Muse aslinya tidak terhapus', 'x'), {
    nama: () => isian('Ganti nama', a.nama, 30, false, t => S.nama(id, t)),
    catatan: () => isian('Tulis catatan', a.catatan, 120, true, t => S.catatan(id, t)),
    riwayat: riwayatLogin,
    kuota: () => { S.kuota(id, !a.kuota); tutup(); },
    hapus: () => dialog(`<h2>Hapus ${aman(a.nama)}?</h2><p>Login, nama, dan catatannya hilang dari HP ini. Akun Muse aslinya tetap ada dan bisa ditambahkan lagi.</p>` + baris('ya', 'Ya, hapus dari aplikasi', '', 'x'), {ya: () => { S.hapus(id); tutup(); }})
  });
}
/** Untuk melacak kenapa akun keluar. Isinya hanya waktu dan jumlah data login, tanpa email dan sandi. */
function riwayatLogin() {
  const l = JSON.parse(S.riwayatLogin()).reverse().map(x => `${new Date(x.waktu).toLocaleString('id-ID', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})} · ${x.nama} · ${x.ke === 'login' ? 'ke halaman login' : 'masuk ke Muse'} · data ${x.muse}/${x.meta}`);
  dialog(`<h2>Catatan login</h2><p>Kalau akun keluar sendiri, salin catatan ini lalu kirim ke admin. Isinya tanpa email dan sandi.</p>${l.length ? '<button class="emas" data-a="salin">📋 Salin catatan</button>' : ''}<pre id="isi">${aman(l.join('\n') || 'Belum ada catatan.')}</pre>`,
    {salin: () => S.salinRiwayat(`Sugi Paralel v${D.versi}\n` + l.join('\n'))});
}
function isian(judul, nilai, maks, panjang, simpan) {
  dialog(`<h2>${judul}</h2>${panjang ? `<textarea id="isian" rows="3" maxlength="${maks}"></textarea>` : `<input id="isian" maxlength="${maks}">`}<button class="emas" data-a="simpan">Simpan</button>`, {simpan: () => { simpan($('isian').value); tutup(); }});
  $('isian').value = nilai || ''; $('isian').focus();
}

// ---------- Google Flow: dibuka di Chrome dengan akun sesuai email. Aplikasi tidak pernah menyentuh loginnya. ----------
const simpanFlow = l => { S.simpanFlow(JSON.stringify(l)); segar(); };
const ubahFlow = (id, x) => simpanFlow(F.map(a => a.id === id ? {...a, ...x} : a));
function bukaFlow(id) { const a = F.find(x => x.id === id); if (!a) return; ubahFlow(id, {dibuka: Date.now()}); S.bukaFlow(a.id, a.email); }
/** Nama bawaan memakai nomor terkecil yang belum dipakai. */
const namaFlow = () => { let n = 1; while (F.some(a => a.nama.toLowerCase() === 'flow ' + n)) n++; return 'Flow ' + n; };
function isianFlow(id) {
  const a = F.find(x => x.id === id);
  dialog(`<h2>${a ? 'Ubah akun Flow' : 'Tambah akun Flow'}</h2><label>Nama (boleh dikosongkan)<input id="fNama" maxlength="30" placeholder="${namaFlow()}"></label><label>Email akun Google<input id="fEmail" type="email" inputmode="email" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="254" placeholder="nama@gmail.com"></label><p class="salah" id="fSalah" role="alert"></p><p>Cukup email, jangan isi sandi. Email disimpan di HP ini dan hanya dipakai untuk membuka Flow. Akunnya harus sudah login di Chrome.</p><button class="emas" data-a="simpan">Simpan</button>`, {simpan: () => {
    const email = $('fEmail').value.trim().toLowerCase(), nama = $('fNama').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('fSalah').textContent = 'Emailnya belum benar. Contoh: nama@gmail.com'; return; }
    if (F.some(x => x.email === email && x.id !== id)) { $('fSalah').textContent = 'Email ini sudah ada di daftar.'; return; }
    tutup();
    if (a) ubahFlow(id, {email, nama: nama || a.nama});
    else simpanFlow([...F, {id: 'flow-' + Date.now().toString(36), nama: nama || namaFlow(), email, catatan: '', kuota: false, dibuka: 0}]);
  }});
  $('fNama').value = a ? a.nama : ''; $('fEmail').value = a ? a.email : ''; $(a ? 'fNama' : 'fEmail').focus();
}
function menuFlow(id) {
  const a = F.find(x => x.id === id); if (!a) return;
  dialog(`<h2>${aman(a.nama)}</h2>` + baris('ubah', '✏️ Ganti nama atau email') + baris('catatan', '📝 Tulis catatan', 'Tampil di bawah nama. Jangan tulis sandi.')
    + baris('kuota', a.kuota ? '✅ Hapus tanda kuota habis' : '⏳ Kuota habis', a.kuota ? '' : 'Hanya tanda pengingat di kartu ini') + baris('hapus', '🗑️ Hapus dari daftar', 'Akun Google dan login di Chrome tidak berubah', 'x'), {
    ubah: () => isianFlow(id),
    catatan: () => isian('Tulis catatan', a.catatan, 120, true, t => ubahFlow(id, {catatan: t.trim()})),
    kuota: () => { ubahFlow(id, {kuota: !a.kuota}); tutup(); },
    hapus: () => dialog(`<h2>Hapus ${aman(a.nama)}?</h2><p>Hanya hilang dari daftar ini. Akun Google dan login di Chrome tidak berubah.</p>` + baris('ya', 'Ya, hapus dari daftar', '', 'x'), {ya: () => { simpanFlow(F.filter(x => x.id !== id)); tutup(); }})
  });
}
$('versiBaru').onclick = () => {
  const v = 'v1.0.' + Number(D.terbaru);
  dialog(`<h2>Versi baru ${v}</h2><p>Versi di HP ini: v${aman(D.versi)}</p><ol><li>Ketuk <b>Unduh</b>, lalu tunggu sampai selesai.</li><li>Buka file yang terunduh, lalu pilih <b>Pasang</b> atau <b>Update</b>.</li></ol><p><b>Jangan hapus aplikasi lama.</b> Dengan begitu akun dan login tetap ada.</p><button class="emas" data-a="unduh">⬇️ Unduh ${v}</button>`,
    {unduh: () => { tutup(); S.tautan(`https://github.com/elhabsyihauto-ai/sugi-hub/releases/download/${v}/SugiParalel-${v}.apk`); }});
};
$('pintuMuse').onclick = keAwal;
$('pintuGpt').onclick = () => keAkunGpt();
const keAkunGpt = () => { gpt = false; pindah('gpt'); segar(); };
$('keGpt').onclick = keAkunGpt;
$('skillGpt').onclick = () => bukaSkill('', true);
$('tambahGpt').onclick = tambahGpt;
$('pasangPlugin').onclick = () => pilihGpt('Pasang di akun yang mana?', panduanPlugin);
$('akunGpt').addEventListener('click', e => { const m = e.target.closest('[data-menu]'), b = e.target.closest('[data-buka]'); if (m) menuGpt(m.dataset.menu); else if (b) bukaAkunGpt(b.dataset.buka); });
$('pintuStudio').onclick = () => S.bukaStudio();
$('pintuCapcut').onclick = () => S.bukaCapcut();
$('pintuSuno').onclick = () => S.bukaSuno();
$('pintuEleven').onclick = () => S.bukaEleven();
$('pintuClaude').onclick = () => { pindah('claude'); segar(); perbaruiTema(); };
$('temaClaude').onclick = () => { katTema = 'Semua'; $('cariTema').value = ''; pindah('tema'); gambarTema(); perbaruiTema(); };
$('cariTema').oninput = () => gambarTema();
$('chipsTema').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; katTema = b.dataset.k; const x = $('chipsTema').scrollLeft; gambarTema(); $('chipsTema').scrollLeft = x; scrollTo(0, 0); });
$('daftarTema').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) detailTema(b.dataset.s); });
$('tambahClaude').onclick = () => tambahClaude();
$('pluginClaude').onclick = () => C.length === 1 ? panduanClaude(C[0].id) : dialog('<h2>Pasang di akun Claude yang mana?</h2>' + C.map((a, i) => baris(i, aman(a.nama), TC[a.tempat] + (a.plugin ? ' · 🧩 Plugin' : ''))).join(''), Object.fromEntries(C.map((a, i) => [i, () => panduanClaude(a.id)])));
$('akunClaude').addEventListener('click', e => { const m = e.target.closest('[data-menu]'), b = e.target.closest('[data-buka]'); if (m) menuClaude(m.dataset.menu); else if (b) bukaAkunClaude(b.dataset.buka); });
$('gptKeFlow').onclick = () => { pindah('flow'); segar(); };
$('pintuFlow').onclick = () => { pindah('flow'); segar(); };
$('tambahFlow').onclick = () => isianFlow();
$('masukGoogle').onclick = () => S.masukGoogle();
$('akunFlow').addEventListener('click', e => { const m = e.target.closest('[data-menu]'), b = e.target.closest('[data-buka]'); if (m) menuFlow(m.dataset.menu); else if (b) bukaFlow(b.dataset.buka); });

function pasang(id) {
  const kirim = akun => {
    if (!id.startsWith('aturan')) ingat('terakhir', [id, ...(ingat('terakhir') || []).filter(x => x !== id)].slice(0, 3));
    tutup(); S.pasang(akun, id);
  };
  if (cariAkun(target)) return kirim(target);
  if (!D.akun.length) return dialog('<h2>Belum ada akun</h2><p>Tambahkan akun Muse dan login dulu, lalu pilih skill ini lagi.</p>' + (D.didukung ? '<button class="gelap" data-a="t">+ Tambah akun</button>' : ''), {t: () => { tutup(); S.tambah(); }});
  dialog('<h2>Pasang ke akun yang mana?</h2>' + D.akun.map((a, i) => baris(i, aman(a.nama), aman(a.catatan))).join(''), Object.fromEntries(D.akun.map((a, i) => [i, () => kirim(a.id)])));
}
const tombolPasang = () => { const a = cariAkun(target); return `<button class="emas" data-a="pasang">📌 Pasang ke ${a ? aman(a.nama) : 'chat Muse'}</button>`; };
function detail(id) {
  const x = K.skill.find(s => s.id === id); if (!x) return;
  dialog(`${stiker(x)}<h2>${aman(x.judul)}</h2><p>${aman(x.ringkas)}</p><h3>Siapkan dulu</h3><ul>${(x.siapkan || []).map(s => `<li>${aman(s)}</li>`).join('')}</ul>${tombolPasang()}<p>Teksnya terisi sendiri di kolom chat. Kamu tinggal menekan kirim.</p>`
    + '<button class="lebar" data-a="salin">📋 Salin saja</button><button class="lebar" data-a="lihat">👁️ Lihat isi skill</button><pre id="isi" hidden></pre>', {
    pasang: () => pasang(id), salin: () => S.salin(id), lihat: () => { $('isi').textContent = x.teks; $('isi').hidden = !$('isi').hidden; }
  });
}
// ---------- ChatGPT: paling banyak 3 akun, satu akun satu tempat, karena tiap tempat menyimpan login sendiri. Mengirim tetap dilakukan pengguna. ----------
const TEMPAT = {app: 'Aplikasi ChatGPT', chrome: 'Chrome', edge: 'Microsoft Edge'};
/** Akun pertama meneruskan pilihan dari versi lama. */
const akunGptAwal = () => { const p = ingat('plugin-gpt') === true; return [{id: 'gpt-1', nama: 'ChatGPT 1', tempat: p && ingat('gpt-chrome') !== true ? 'app' : 'chrome', plugin: p, catatan: '', kuota: false, dibuka: 0}]; };
const simpanAkunGpt = l => { S.simpanAkunGpt(JSON.stringify(l)); segar(); };
const ubahAkunGpt = (id, x) => simpanAkunGpt(P.map(a => a.id === id ? {...a, ...x} : a));
const tempatKosong = () => Object.keys(TEMPAT).filter(t => !P.some(a => a.tempat === t));
/** Bila tempatnya sudah dipakai akun lain, keduanya bertukar. */
function pindahTempat(id, t) { const lama = P.find(a => a.id === id).tempat; simpanAkunGpt(P.map(a => a.id === id ? {...a, tempat: t} : a.tempat === t ? {...a, tempat: lama} : a)); }
function gambarAkunGpt() {
  $('tambahGpt').closest('.lantai').hidden = P.length >= 3;
  $('akunGpt').innerHTML = P.map((a, i) => `<div class="kartu"><button class="buka" data-buka="${aman(a.id)}"><span class="no">${i + 1}</span><span><b>${aman(a.nama)}</b><span class="lb">${TEMPAT[a.tempat]}</span><span class="lb">${a.plugin ? '🧩 Plugin terpasang' : 'Tanpa plugin'}</span><span class="lb">${lalu(a.dibuka)}</span>${a.kuota ? '<span class="lb t">⏳ Kuota habis</span>' : ''}${a.catatan ? `<span class="ct">${aman(a.catatan)}</span>` : ''}</span></button><button class="titik" data-menu="${aman(a.id)}" aria-label="Menu ${aman(a.nama)}">⋮</button></div>`).join('');
}
function bukaAkunGpt(id, skill = '', lengkap) { const a = P.find(x => x.id === id); if (!a) return; ubahAkunGpt(id, {dibuka: Date.now()}); S.bukaGpt(skill, a.plugin && !lengkap, a.tempat); }
function tambahGpt() {
  const k = tempatKosong(); if (!k.length) return;
  dialog('<h2>Tambah akun ChatGPT</h2><p>Akun ini mau dibuka di mana? Tiap tempat menyimpan satu login ChatGPT, jadi akunnya tidak saling mengeluarkan.</p>' + k.map(t => baris(t, TEMPAT[t], t === 'edge' ? 'Gratis di Play Store' : '')).join(''),
    Object.fromEntries(k.map(t => [t, () => {
      let n = 1; while (P.some(a => a.nama === 'ChatGPT ' + n)) n++;
      simpanAkunGpt([...P, {id: 'gpt-' + Date.now().toString(36), nama: 'ChatGPT ' + n, tempat: t, plugin: false, catatan: '', kuota: false, dibuka: 0}]);
      dialog(`<h2>ChatGPT ${n} ditambahkan</h2><p>Ketuk kartunya, lalu login sekali di <b>${TEMPAT[t]}</b> dengan akun yang berbeda dari kartu lain.</p>`, {});
    }])));
}
function menuGpt(id) {
  const a = P.find(x => x.id === id); if (!a) return;
  dialog(`<h2>${aman(a.nama)}</h2>` + baris('nama', '✏️ Ganti nama') + baris('catatan', '📝 Tulis catatan', 'Tampil di bawah nama. Jangan tulis sandi.')
    + baris('tempat', '📍 Ganti tempat membuka', 'Sekarang: ' + TEMPAT[a.tempat])
    + (a.plugin ? baris('lepas', '🧩 Tandai tanpa plugin', 'Skill dikirim sebagai aturan lengkap') : baris('plugin', '🧩 Pasang plugin Sugi GPT', 'Supaya skill cukup satu kalimat pendek'))
    + baris('kuota', a.kuota ? '✅ Hapus tanda kuota habis' : '⏳ Kuota habis', a.kuota ? '' : 'Hanya tanda pengingat di kartu ini')
    + (P.length > 1 ? baris('hapus', '🗑️ Hapus dari daftar', 'Akun ChatGPT dan loginnya tidak berubah', 'x') : ''), {
    nama: () => isian('Ganti nama', a.nama, 30, false, t => { if (t.trim()) ubahAkunGpt(id, {nama: t.trim()}); }),
    catatan: () => isian('Tulis catatan', a.catatan, 120, true, t => ubahAkunGpt(id, {catatan: t.trim()})),
    tempat: () => dialog(`<h2>Buka ${aman(a.nama)} di mana?</h2><p>Pastikan akun yang login di sana memang akun ini.</p>` + Object.keys(TEMPAT).filter(t => t !== a.tempat).map(t => { const b = P.find(x => x.tempat === t); return baris(t, TEMPAT[t], b ? 'Bertukar tempat dengan ' + aman(b.nama) : ''); }).join(''),
      Object.fromEntries(Object.keys(TEMPAT).map(t => [t, () => { pindahTempat(id, t); tutup(); }]))),
    plugin: () => panduanPlugin(id), lepas: () => { ubahAkunGpt(id, {plugin: false}); tutup(); },
    kuota: () => { ubahAkunGpt(id, {kuota: !a.kuota}); tutup(); },
    hapus: () => dialog(`<h2>Hapus ${aman(a.nama)}?</h2><p>Hanya hilang dari daftar ini. Akun ChatGPT dan loginnya tidak berubah.</p>` + baris('ya', 'Ya, hapus dari daftar', '', 'x'), {ya: () => { simpanAkunGpt(P.filter(x => x.id !== id)); tutup(); }})
  });
}
/** Memilih akun ChatGPT bila lebih dari satu. */
function pilihGpt(judul, lanjut) {
  if (P.length === 1) return lanjut(P[0].id);
  dialog(`<h2>${judul}</h2>` + P.map((a, i) => baris(i, aman(a.nama), TEMPAT[a.tempat] + (a.plugin ? ' · 🧩 Plugin' : '') + (a.kuota ? ' · ⏳ Kuota habis' : ''))).join(''), Object.fromEntries(P.map((a, i) => [i, () => lanjut(a.id)])));
}
// File plugin diambil dari server memakai kode member, jadi tidak ikut di dalam aplikasi maupun repo.
const langkahFile = n => `<li>Ketuk <b>Simpan file plugin</b>. File <b>${n}</b> masuk ke folder <b>Unduhan</b>. Jangan diekstrak.</li>`;
const tombolPlugin = '<button class="emas" data-a="simpan">⬇️ Simpan file plugin</button><p id="statusPlugin" role="status"></p><button class="emas" data-a="buka">Buka halaman Plugins</button><button class="lebar" data-a="sudah">✅ Sudah terpasang</button>';
function ambilPlugin(n) { $('statusPlugin').textContent = 'Mengambil file…'; S.simpanPlugin(n); }
/** 1 tersimpan, 0 belum disiapkan admin, selain itu gangguan. */
function hasilPlugin(r) { const e = $('statusPlugin'); if (e) e.textContent = r === 1 ? '✅ File tersimpan di folder Unduhan. Lanjut ke Buka halaman Plugins.' : r === 0 ? 'File plugin belum tersedia. Hubungi admin.' : 'File belum bisa diambil. Cek internet, lalu coba lagi.'; }
function panduanPlugin(id) {
  const a = P.find(x => x.id === id); if (!a) return;
  const br = a.tempat === 'edge' ? 'Edge' : 'Chrome';
  dialog(`<h2>Pasang plugin Sugi GPT</h2><p>Untuk <b>${aman(a.nama)}</b>. Cukup sekali di tiap akun ChatGPT. Akun gratis juga bisa.</p><ol>${langkahFile('sugi-gpt.zip')}<li>Ketuk <b>Buka halaman Plugins</b> di bawah. Login dulu kalau diminta${a.tempat === 'app' ? ', dengan akun yang sama seperti di aplikasi ChatGPT. Kalau Chrome sudah memakai akun lain, buka <b>chatgpt.com/plugins</b> di tab Samaran' : ''}.</li><li>Di menu ${br}, nyalakan <b>Situs desktop</b>. Tanpa ini, tempat mengunggahnya tidak muncul.</li><li>Tekan <b>Add</b> sampai muncul jendela <b>New Plugin</b>.</li><li>Tekan <b>Choose file</b>, pilih file ZIP tadi, lalu tekan <b>Add plugin</b>.</li><li>Tekan <b>Connect</b> di halaman Sugi GPT.</li><li>Matikan lagi <b>Situs desktop</b>, lalu kembali ke sini.</li></ol>${tombolPlugin}<p>Tidak perlu membayar Upgrade. Kalau belum berhasil, semua skill tetap bisa dipakai tanpa plugin.</p>`,
    {simpan: () => ambilPlugin('gpt'), buka: () => S.pluginGpt(a.tempat), sudah: () => {
      ubahAkunGpt(id, {plugin: true});
      if (a.tempat !== 'chrome' || P.some(x => x.tempat === 'app')) return tutup();
      dialog('<h2>Plugin siap dipakai</h2><p>Mau dibuka di mana? Aplikasi ChatGPT harus login dengan akun yang sama.</p>' + baris('app', 'Aplikasi ChatGPT') + baris('tetap', 'Tetap di Chrome'), {app: () => { pindahTempat(id, 'app'); tutup(); }, tetap: tutup});
    }});
}
// ---------- Claude: sama seperti ChatGPT, satu akun satu tempat. Di sini hanya dibuka, tidak ada teks yang dikirim. ----------
const TC = {...TEMPAT, app: 'Aplikasi Claude'}, TC_AWAL = 'app';
const akunClaudeAwal = () => [{id: 'claude-1', nama: 'Claude 1', tempat: TC_AWAL, plugin: false, catatan: '', dibuka: 0}];
const simpanAkunClaude = l => { S.simpanAkunClaude(JSON.stringify(l)); segar(); };
const ubahAkunClaude = (id, x) => simpanAkunClaude(C.map(a => a.id === id ? {...a, ...x} : a));
function pindahClaude(id, t) { const lama = C.find(a => a.id === id).tempat; simpanAkunClaude(C.map(a => a.id === id ? {...a, tempat: t} : a.tempat === t ? {...a, tempat: lama} : a)); }
function gambarAkunClaude() {
  $('tambahClaude').closest('.lantai').hidden = C.length >= 3;
  $('akunClaude').innerHTML = C.map((a, i) => `<div class="kartu"><button class="buka" data-buka="${aman(a.id)}"><span class="no">${i + 1}</span><span><b>${aman(a.nama)}</b><span class="lb">${TC[a.tempat]}</span><span class="lb">${!a.plugin ? 'Tanpa plugin' : pluginLama(a) ? '🔔 Ada plugin baru' : '🧩 Plugin terpasang'}</span><span class="lb">${lalu(a.dibuka)}</span>${a.catatan ? `<span class="ct">${aman(a.catatan)}</span>` : ''}</span></button><button class="titik" data-menu="${aman(a.id)}" aria-label="Menu ${aman(a.nama)}">⋮</button></div>`).join('');
}
function bukaAkunClaude(id, kalimat = '') { const a = C.find(x => x.id === id); if (!a) return; ubahAkunClaude(id, {dibuka: Date.now()}); S.bukaClaude(a.tempat, kalimat); }
function akunClaudeBaru(tempat) {
  let n = 1; while (C.some(a => a.nama === 'Claude ' + n)) n++;
  simpanAkunClaude([...C, {...akunClaudeAwal()[0], id: 'claude-' + Date.now().toString(36), nama: 'Claude ' + n, tempat}]);
  return n;
}
function tambahClaude() {
  const k = Object.keys(TC).filter(t => !C.some(a => a.tempat === t)); if (!k.length) return;
  dialog('<h2>Tambah akun Claude</h2><p>Akun ini mau dibuka di mana? Tiap tempat menyimpan satu login Claude, jadi akunnya tidak saling mengeluarkan.</p>' + k.map(t => baris(t, TC[t], t === 'edge' ? 'Gratis di Play Store' : '')).join(''),
    Object.fromEntries(k.map(t => [t, () => { const n = akunClaudeBaru(t); dialog(`<h2>Claude ${n} ditambahkan</h2><p>Ketuk kartunya, lalu login sekali di <b>${TC[t]}</b> dengan akun Claude milikmu yang lain.</p>`, {}); }])));
}
function menuClaude(id) {
  const a = C.find(x => x.id === id); if (!a) return;
  dialog(`<h2>${aman(a.nama)}</h2>` + baris('nama', '✏️ Ganti nama') + baris('catatan', '📝 Tulis catatan', 'Tampil di bawah nama. Jangan tulis sandi.')
    + baris('tempat', '📍 Ganti tempat membuka', 'Sekarang: ' + TC[a.tempat])
    + (a.plugin && !pluginLama(a) ? baris('lepas', '🧩 Tandai tanpa plugin') : baris('plugin', '🧩 Pasang plugin Sugi Claude', 'Cukup sekali di tiap akun'))
    + (C.length > 1 ? baris('hapus', '🗑️ Hapus dari daftar', 'Akun Claude dan loginnya tidak berubah', 'x') : ''), {
    nama: () => isian('Ganti nama', a.nama, 30, false, t => { if (t.trim()) ubahAkunClaude(id, {nama: t.trim()}); }),
    catatan: () => isian('Tulis catatan', a.catatan, 120, true, t => ubahAkunClaude(id, {catatan: t.trim()})),
    tempat: () => dialog(`<h2>Buka ${aman(a.nama)} di mana?</h2><p>Pastikan akun Claude yang login di sana memang akun ini.</p>` + Object.keys(TC).filter(t => t !== a.tempat).map(t => { const b = C.find(x => x.tempat === t); return baris(t, TC[t], b ? 'Bertukar tempat dengan ' + aman(b.nama) : ''); }).join(''),
      Object.fromEntries(Object.keys(TC).map(t => [t, () => { pindahClaude(id, t); tutup(); }]))),
    plugin: () => panduanClaude(id), lepas: () => { ubahAkunClaude(id, {plugin: false}); tutup(); },
    hapus: () => dialog(`<h2>Hapus ${aman(a.nama)}?</h2><p>Hanya hilang dari daftar ini. Akun Claude dan loginnya tidak berubah.</p>` + baris('ya', 'Ya, hapus dari daftar', '', 'x'), {ya: () => { simpanAkunClaude(C.filter(x => x.id !== id)); tutup(); }})
  });
}
function panduanClaude(id) {
  const a = C.find(x => x.id === id); if (!a) return;
  dialog(`<h2>Pasang plugin Sugi Claude</h2><p>Untuk <b>${aman(a.nama)}</b>. Cukup sekali di tiap akun Claude.</p><ol>${langkahFile('Sugi-claude-video.zip')}<li>Ketuk <b>Buka halaman Plugins</b>, lalu login dengan akun Claude ini kalau diminta.</li><li>Tekan <b>Add</b>, lalu <b>Upload plugin</b>. Kalau tidak ada, nyalakan <b>Situs desktop</b> di menu browser.</li><li>Pilih file tadi, lalu tekan <b>Upload</b>.</li></ol>${tombolPlugin}`,
    {simpan: () => ambilPlugin('claude'), buka: () => S.halamanPluginClaude(a.tempat), sudah: () => { ubahAkunClaude(id, {plugin: true, versi: T.versi}); tutup(); }});
}
// Daftar tema dan gambarnya datang dari server yang sama dengan pluginnya, jadi tema baru muncul tanpa versi baru aplikasi.
let T = {versi: '', tema: []}, TG = {}, katTema = 'Semua', waktuTema = 0, sebabTema = 1;
function muatTema() {
  try { const t = JSON.parse(S.tema()); T = {versi: String(t.versi || ''), tema: (Array.isArray(t.tema) ? t.tema : []).filter(x => x && x.id && x.judul && x.kalimat)}; } catch { T = {versi: '', tema: []}; }
  try { TG = JSON.parse(S.gambarTema()).isi || {}; } catch { TG = {}; }
}
function perbaruiTema() { if (Date.now() - waktuTema < 600000) return; waktuTema = Date.now(); S.perbaruiTema(); }
/** 1 ada isi baru, 0 tidak ada perubahan atau belum disiapkan, -1 gangguan. */
function hasilTema(r) { sebabTema = r; if (r < 0) waktuTema = 0; if (r === 1) muatTema(); segar(); }
const pluginLama = a => a.plugin && !!T.versi && a.versi !== T.versi;
const stikerTema = x => { const g = Object.hasOwn(TG, x.id) ? TG[x.id] : ''; return `<div class="st w${[...new Set(T.tema.map(s => s.kategori))].indexOf(x.kategori) % 7}" aria-hidden="true">${aman(x.stiker || '🎬')}${/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(g) ? `<img src="${g}" alt="">` : ''}</div>`; };
function gambarTema() {
  const q = $('cariTema').value.trim().toLowerCase(), jenis = x => x.kategori || 'Lainnya', kats = ['Semua', ...new Set(T.tema.map(jenis))];
  if (!kats.includes(katTema)) katTema = 'Semua';
  $('chipsTema').innerHTML = T.tema.length ? kats.map(k => `<button aria-pressed="${k === katTema}" data-k="${aman(k)}">${aman(k)}</button>`).join('') : '';
  $('cariTema').hidden = !T.tema.length;
  const kartu = x => `<button class="k" data-s="${aman(x.id)}">${stikerTema(x)}<div><b>${aman(x.judul)}</b><span>${aman(x.ringkas)}</span></div></button>`;
  const grup = (j, l) => l.length ? `<h2>${aman(j)}</h2><div class="g">${l.map(kartu).join('')}</div>` : '';
  let h = katTema === 'Semua' && !q ? grup('Terakhir dipakai', (ingat('terakhir-claude') || []).map(i => T.tema.find(x => x.id === i)).filter(Boolean)) : '';
  for (const k of kats.slice(1)) h += grup(k, T.tema.filter(x => jenis(x) === k && (katTema === 'Semua' || k === katTema) && (!q || [x.judul, x.ringkas, k].join(' ').toLowerCase().includes(q))));
  $('daftarTema').innerHTML = h || `<p style="padding:24px 0">${T.tema.length ? 'Tidak ada gaya yang cocok. Coba kata lain.' : sebabTema < 0 ? 'Daftar gaya belum bisa diambil. Cek internet, lalu buka lagi.' : 'Daftar gaya belum tersedia.'}</p>`;
  ukurFokus();
}
function detailTema(id) {
  const x = T.tema.find(s => s.id === id); if (!x) return;
  const mulai = akun => {
    const a = C.find(c => c.id === akun); if (!a) return;
    if (!a.plugin) return dialog(`<h2>${aman(a.nama)} belum memakai plugin</h2><p>Gaya ini butuh plugin Sugi Claude di akun Claude itu. Pasang sekali saja.</p>` + baris('pasang', '🧩 Pasang plugin') + baris('ada', '✅ Sudah terpasang, lanjutkan'), {pasang: () => panduanClaude(akun), ada: () => { ubahAkunClaude(akun, {plugin: true, versi: T.versi}); mulai(akun); }});
    ingat('terakhir-claude', [id, ...(ingat('terakhir-claude') || []).filter(y => y !== id)].slice(0, 3)); tutup(); bukaAkunClaude(akun, x.kalimat);
  };
  dialog(`${stikerTema(x)}<h2>${aman(x.judul)}</h2><p>${aman(x.ringkas)}</p>${Array.isArray(x.siapkan) && x.siapkan.length ? `<h3>Siapkan dulu</h3><ul>${x.siapkan.map(s => `<li>${aman(s)}</li>`).join('')}</ul>` : ''}<button class="emas" data-a="mulai">💬 Mulai di Claude</button><p>Di Claude, lampirkan berkas suaranya lewat tombol <b>+</b>, lalu tekan <b>Kirim</b>. Kalau kolomnya kosong, tekan lama di kolom itu dan pilih Tempel.</p>`,
    {mulai: () => C.length === 1 ? mulai(C[0].id) : dialog('<h2>Mulai di akun yang mana?</h2>' + C.map((a, i) => baris(i, aman(a.nama), TC[a.tempat] + (a.plugin ? ' · 🧩 Plugin' : ''))).join(''), Object.fromEntries(C.map((a, i) => [i, () => mulai(a.id)])))});
}
muatTema();
function detailGpt(id) {
  const x = G.find(s => s.id === id), p = P.some(a => a.plugin); if (!x) return;
  const mulai = lengkap => pilihGpt('Mulai di akun yang mana?', akun => {
    ingat('terakhir-gpt', [id, ...(ingat('terakhir-gpt') || []).filter(y => y !== id)].slice(0, 3)); tutup(); bukaAkunGpt(akun, id, lengkap); gambarSkill();
  });
  dialog(`${stiker(x)}<h2>${aman(x.judul)}</h2><p>${aman(x.ringkas)}</p><h3>Siapkan dulu</h3><ul>${(x.siapkan || []).map(s => `<li>${aman(s)}</li>`).join('')}</ul><button class="emas" data-a="buka">💬 Mulai di ChatGPT</button><p>Teksnya terisi sendiri di kolom chat. Tekan <b>Kirim</b>, lalu jawab pertanyaannya. Kalau kolomnya kosong, tekan lama, pilih Tempel, lalu kirim.</p>`
    + (p ? '<h3>Sugi tidak menyapa "Kak"?</h3><p>Biasanya karena akun yang login berbeda dengan akun tempat plugin dipasang. Periksa akunnya lalu ulangi, atau kirim aturan lengkapnya.</p><button class="lebar" data-a="lengkap">Mulai dengan aturan lengkap</button>' : '')
    + '<button class="lebar" data-a="salin">Salin aturan lengkap</button><button class="lebar" data-a="lihat">👁️ Lihat isi skill</button><pre id="isi" hidden></pre>', {
    buka: () => mulai(false), lengkap: () => mulai(true),
    salin: () => S.salinGpt(id, false), lihat: () => { $('isi').textContent = x.teks; $('isi').hidden = !$('isi').hidden; }
  });
}
function detailAturan() {
  dialog(`<h2>Aktifkan semua aturan Sugi</h2><p>Cara bertanya, storyboard otomatis, sambungan scene, dialog bersih, realisme, gaya kamera, dan pemeriksaan hasil.</p><ol><li>Ketuk Pasang, lalu tekan kirim di Muse.</li><li>Tunggu sampai Sugi menyebut versi ${aman(K.aturan.versi)}.</li></ol>${tombolPasang()}`
    + '<h3>Kalau teksnya terpotong</h3><p>Pasang dan kirim dua pesan ini berurutan. Tunggu balasan pesan 1 dulu.</p><button class="lebar" data-a="p1">Pasang pesan 1 dari 2</button><button class="lebar" data-a="p2">Pasang pesan 2 dari 2</button><button class="lebar" data-a="lihat">👁️ Lihat isi aturan</button><pre id="isi" hidden></pre>', {
    pasang: () => pasang('aturan'), p1: () => pasang('aturan-1'), p2: () => pasang('aturan-2'),
    lihat: () => { $('isi').textContent = K.aturan.teks; $('isi').hidden = !$('isi').hidden; }
  });
}

$('d').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'tutup') tutup(); else aksi[b.dataset.a](); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) tutup(); });
$('akun').addEventListener('click', e => { const m = e.target.closest('[data-menu]'), b = e.target.closest('[data-buka]'); if (m) menuAkun(m.dataset.menu); else if (b) S.buka(b.dataset.buka); });
$('tambah').onclick = () => S.tambah();
$('keSkill').onclick = () => bukaSkill('');
function keKabar(asal) { asalKabar = asal; pindah('kabar'); if (KB.length) ingat('kabar-dibaca', KB[0].id); S.kabarDibaca(); segar(); }
document.querySelectorAll('[data-kabar]').forEach(b => { b.onclick = () => keKabar(layar); });
// Di halaman awal cukup ditawarkan sekali. Setelah itu tombolnya tetap ada di layar Kabar.
for (const i of ['ajakNotif', 'notifKabar']) $(i).onclick = () => { ingat('notif-ditawarkan', true); S.mintaNotifikasi(); segar(); };
$('aturan').onclick = detailAturan;
$('daftar').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) (gpt ? detailGpt : detail)(b.dataset.s); });
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; kat = b.dataset.k; const x = $('chips').scrollLeft; gambarSkill(); $('chips').scrollLeft = x; scrollTo(0, 0); });
$('cari').oninput = gambarSkill;
$('isiKabar').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) S.tautan(KB[+b.dataset.t].tautan); });
document.querySelectorAll('[data-mundur]').forEach(b => { b.onclick = kembali; });
setInterval(() => { if (!document.hidden && !$('dlg').open) { gambarAwal(); gambarFlow(); gambarAkunGpt(); } }, 60000);

// Efek fokus tengah, untuk daftar skill dan daftar gaya Claude: kartu di tengah layar maju dan menyala, yang jauh mengecil ke kanan.
let letak = [], jadwal = 0;
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
function ukurFokus() {
  letak = [...document.querySelectorAll(layar === 'tema' ? '#daftarTema .k' : '#daftar .k')].map(e => { let y = 0; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; return {e, y: y + e.offsetHeight / 2}; });
  fokus();
}
function fokus() {
  jadwal = 0;
  if ((layar !== 'skill' && layar !== 'tema') || !letak.length || tenang.matches) return;
  const s = scrollY, atas = document.querySelector(`#${layar} .bar`).offsetHeight, sisa = document.documentElement.scrollHeight - innerHeight - s;
  // Di ujung daftar, garis fokus bergeser supaya kartu pertama dan terakhir juga kebagian.
  let garis = (atas + innerHeight) / 2;
  garis += (letak[0].y - garis) * Math.max(0, 1 - s / 300);
  garis += (letak.at(-1).y - s - garis) * Math.max(0, 1 - sisa / 300);
  const jarak = letak.map(x => Math.abs(x.y - s - garis)), dekat = Math.min(...jarak), jauh = (innerHeight - atas) / 2;
  letak.forEach((x, i) => {
    x.e.classList.toggle('pusat', jarak[i] < dekat + 2);
    if (jarak[i] > innerHeight) return;
    const k = Math.min(1, jarak[i] / jauh) ** 1.4;
    x.e.style.transform = `scale(${(1 - k * .1).toFixed(3)})`;
    x.e.style.opacity = (1 - k * .3).toFixed(2);
  });
}
addEventListener('scroll', () => { jadwal ||= requestAnimationFrame(fokus); }, {passive: true});
addEventListener('resize', () => { if (layar === 'skill' || layar === 'tema') ukurFokus(); });

// Dinding gambar di belakang menu. Urutannya sengaja: gambar manusia selalu diselingi gambar fantasi atau benda.
const LATAR = [58,20,4,51,16,45,7,48,19,18,61,15,32,22,55,10,43,59,38,44,30,53,12,42,60,11,3,6,56,41,29,46,27,33,35,54,9,8,47,2,5,13,52,21,24,62,1,26,28,50,25,34,49,36,23,17,63,40,37,57,14,39,31];
// Awalnya acak tiap aplikasi dibuka, karena di HP hanya sekitar sepertiga gambar yang muat.
const mulaiLatar = Math.floor(Math.random() * LATAR.length);
$('dinding').firstElementChild.innerHTML = Array.from({length: 66}, (_, i) => `<span style="background-image:url(latar/${LATAR[(i + mulaiLatar) % LATAR.length]}.webp)"></span>`).join('');

$('formKunci').onsubmit = e => {
  e.preventDefault();
  if (!$('kode').value.trim()) { $('salahKode').textContent = 'Isi dulu kode membermu.'; return; }
  $('salahKode').textContent = ''; $('bukaKunci').disabled = true; $('bukaKunci').textContent = 'Memeriksa…';
  S.masukKode($('kode').value);
};
muatUlangKonten();
if (!S.terkunci() && S.dariNotifikasi()) keKabar('pintu');
