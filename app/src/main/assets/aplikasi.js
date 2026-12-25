'use strict';
const S = window.SugiHub, $ = i => document.getElementById(i);
const aman = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
let D = {akun: [], didukung: true}, K = {skill: [], aturan: {versi: ''}}, KB = [], F = [], G = [], gpt = false, layar = 'pintu', asalKabar = 'pintu', target = '', kat = 'Semua';
const ingat = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

function muat() {
  try { D = JSON.parse(S.data()); if (typeof D.akun === 'string') D.akun = JSON.parse(D.akun); } catch { D = {akun: [], didukung: true}; }
  try { F = JSON.parse(S.flow()); } catch { F = []; }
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
function segar() { muat(); gambarPintu(); gambarAwal(); gambarFlow(); if (layar === 'skill') gambarSkill(); if (layar === 'kabar') gambarKabar(); }

function gambarPintu() {
  const n = l => l.length + ' akun', k = KB.length && ingat('kabar-dibaca') !== KB[0].id ? '📣 Kabar baru' : '📣 Kabar';
  $('nMuse').textContent = n(D.akun); $('nFlow').textContent = n(F); $('nGpt').textContent = G.length + ' skill';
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

function pindah(l) { layar = l; for (const x of ['pintu', 'awal', 'flow', 'skill', 'kabar']) $(x).hidden = x !== l; if ($('dlg').open) $('dlg').close(); scrollTo(0, 0); }
function keAwal() { target = ''; pindah('awal'); segar(); }
function bukaSkill(id, untukGpt) { target = id || ''; gpt = !!untukGpt; kat = 'Semua'; $('cari').value = ''; pindah('skill'); segar(); }
function kembali() {
  if ($('dlg').open) { $('dlg').close(); return true; }
  if (layar === 'pintu') return false;
  if (layar === 'awal' || layar === 'flow') { pindah('pintu'); segar(); return true; }
  if (layar === 'kabar') { pindah(asalKabar); segar(); return true; }
  if (layar === 'skill' && target) { S.tutup(); return true; }
  if (layar === 'skill' && gpt) { pindah('pintu'); segar(); return true; }
  keAwal(); return true;
}

/** Stiker tiap skill diambil dari katalog; warna alasnya mengikuti kategori. */
const stiker = x => `<div class="st w${[...new Set(K.skill.map(s => s.kategori))].indexOf(x.kategori) % 7}" aria-hidden="true">${aman(x.stiker || '⭐')}<img src="skill/${encodeURIComponent(x.id)}.webp" alt=""></div>`;
// Skill baru dari katalog mungkin belum punya gambar: tampilkan emojinya saja.
document.addEventListener('error', e => { if (e.target.matches && e.target.matches('.st img')) e.target.remove(); }, true);
function gambarSkill() {
  const a = cariAkun(target), p = a && a.pasang || {}, semua = gpt ? G : K.skill, q = $('cari').value.trim().toLowerCase();
  $('judulSkill').textContent = gpt ? 'ChatGPT' : 'Skill Sugi'; $('aturan').hidden = gpt; $('caraGpt').hidden = !gpt; if (gpt) gambarModeGpt();
  $('untuk').textContent = gpt ? 'Skill Sugi jadi prompt untuk Flow' : a ? 'Untuk ' + a.nama : 'Semua skill bisa dipakai di semua akun';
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
  $('isiKabar').innerHTML = KB.map((x, i) => `<div class="kb"><small>${aman(x.tanggal)}</small><h2>${aman(x.judul)}</h2><p>${aman(x.isi)}</p>${/^https:\/\//.test(x.tautan || '') ? `<button class="emas" data-t="${i}">Buka tautan</button>` : ''}</div>`).join('') || '<p style="padding:24px 0">Belum ada kabar.</p>';
}

let aksi = {};
function dialog(html, a) { aksi = a; $('d').innerHTML = html + '<button class="lebar" data-a="tutup">Tutup</button>'; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
const tutup = () => $('dlg').close();
const baris = (a, j, k, c) => `<button class="r ${c || ''}" data-a="${a}"><b>${j}</b>${k ? `<small>${k}</small>` : ''}</button>`;

function menuAkun(id) {
  const a = cariAkun(id); if (!a) return;
  dialog(`<h2>${aman(a.nama)}</h2>` + baris('nama', '✏️ Ganti nama') + baris('catatan', '📝 Tulis catatan', 'Tampil di bawah nama. Jangan tulis sandi.')
    + baris('kuota', a.kuota ? '✅ Hapus tanda kuota habis' : '⏳ Kuota habis', a.kuota ? '' : 'Hanya tanda pengingat di kartu ini') + baris('hapus', '🗑️ Hapus akun dari aplikasi', 'Akun Muse aslinya tidak terhapus', 'x'), {
    nama: () => isian('Ganti nama', a.nama, 30, false, t => S.nama(id, t)),
    catatan: () => isian('Tulis catatan', a.catatan, 120, true, t => S.catatan(id, t)),
    kuota: () => { S.kuota(id, !a.kuota); tutup(); },
    hapus: () => dialog(`<h2>Hapus ${aman(a.nama)}?</h2><p>Login, nama, dan catatannya hilang dari HP ini. Akun Muse aslinya tetap ada dan bisa ditambahkan lagi.</p>` + baris('ya', 'Ya, hapus dari aplikasi', '', 'x'), {ya: () => { S.hapus(id); tutup(); }})
  });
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
$('pintuGpt').onclick = () => bukaSkill('', true);
$('keGpt').onclick = () => S.bukaGpt('', false, lewatApp());
$('pasangPlugin').onclick = panduanPlugin;
$('modeGpt').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) pakaiPlugin(b.dataset.m === '1'); });
$('bukaDi').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { ingat('gpt-chrome', b.dataset.b === '0'); gambarModeGpt(); ukurFokus(); } });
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
/** Skill untuk ChatGPT: ChatGPT dibuka di Chrome dengan teks sudah terisi, dan teksnya juga disalin. Mengirim tetap dilakukan pengguna. */
/** true bila pengguna memilih "Pakai plugin": kartu cukup mengirim kalimat pendek. */
const plugin = () => ingat('plugin-gpt') === true;
/** Kalimat pendek dibuka di aplikasi ChatGPT, kecuali pengguna memilih Chrome. Aturan lengkap selalu lewat Chrome: teks sepanjang itu belum terbukti terisi utuh di aplikasinya. */
const lewatApp = () => plugin() && ingat('gpt-chrome') !== true;
function gambarModeGpt() {
  const p = plugin();
  document.querySelectorAll('#modeGpt button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.m === '1') === p));
  $('ketGpt').textContent = p ? 'Yang terkirim hanya satu kalimat pendek. Plugin Sugi Studio harus sudah terpasang di akun ChatGPT kamu.' : 'Yang terkirim aturan lengkap, dibuka di Chrome. Bisa langsung dipakai tanpa memasang apa pun.';
  const l = lewatApp(); $('pilihBuka').hidden = !p;
  document.querySelectorAll('#bukaDi button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.b === '1') === l));
  $('ketBuka').textContent = (l ? 'Akun di aplikasi ChatGPT' : 'Akun ChatGPT di Chrome') + ' harus sama dengan akun tempat plugin dipasang.' + (l ? ' Kalau aplikasinya belum ada, otomatis dibuka di Chrome.' : '');
}
function pakaiPlugin(p) { ingat('plugin-gpt', p); gambarModeGpt(); ukurFokus(); }
function panduanPlugin() {
  dialog(`<h2>Pasang plugin Sugi Studio</h2><p>Cukup sekali untuk tiap akun ChatGPT. Akun gratis juga bisa.</p><ol><li>Simpan file <b>sugi-studio-plugin.zip</b> dari admin ke HP. Jangan diekstrak.</li><li>Ketuk <b>Buka halaman Plugins</b> di bawah. Login dulu kalau diminta.</li><li>Di Chrome, tekan titik tiga <b>⋮</b>, lalu centang <b>Situs desktop</b>. Tanpa ini, tempat mengunggahnya tidak muncul.</li><li>Tekan <b>Add</b> sampai muncul jendela <b>New Plugin</b>.</li><li>Tekan <b>Choose file</b>, pilih file ZIP tadi, lalu tekan <b>Add plugin</b>.</li><li>Tekan <b>Connect</b> di halaman Sugi Studio.</li><li>Matikan lagi <b>Situs desktop</b>, lalu kembali ke sini.</li></ol><button class="emas" data-a="buka">Buka halaman Plugins</button><button class="lebar" data-a="sudah">✅ Sudah terpasang, pakai plugin</button><p>Tidak perlu membayar Upgrade. Kalau belum berhasil, semua skill tetap bisa dipakai dengan pilihan <b>Tanpa plugin</b>.</p>`,
    {buka: () => S.pluginGpt(), sudah: () => { pakaiPlugin(true); tutup(); }});
}
function detailGpt(id) {
  const x = G.find(s => s.id === id), p = plugin(); if (!x) return;
  const buka = singkat => { ingat('terakhir-gpt', [id, ...(ingat('terakhir-gpt') || []).filter(y => y !== id)].slice(0, 3)); tutup(); S.bukaGpt(id, singkat, singkat && lewatApp()); gambarSkill(); };
  dialog(`${stiker(x)}<h2>${aman(x.judul)}</h2><p>${aman(x.ringkas)}</p><h3>Siapkan dulu</h3><ul>${(x.siapkan || []).map(s => `<li>${aman(s)}</li>`).join('')}</ul><button class="emas" data-a="buka">💬 Mulai di ChatGPT</button><p>${p ? 'Kalimat pendeknya' : 'Aturannya'} terisi sendiri di kolom chat. Tekan <b>Kirim</b>, lalu jawab pertanyaannya. Kalau kolomnya kosong, tekan lama, pilih Tempel, lalu kirim.</p>`
    + (p ? '<h3>Sugi tidak menyapa "Kak"?</h3><p>Biasanya karena akun ChatGPT-nya berbeda dengan akun tempat plugin dipasang. Periksa akunnya lalu ulangi, atau kirim aturan lengkapnya.</p><button class="lebar" data-a="lengkap">Mulai dengan aturan lengkap</button>' : '')
    + '<button class="lebar" data-a="salin">Salin saja</button><button class="lebar" data-a="lihat">👁️ Lihat isi skill</button><pre id="isi" hidden></pre>', {
    buka: () => buka(p), lengkap: () => buka(false),
    salin: () => S.salinGpt(id, p), lihat: () => { $('isi').textContent = x.teks; $('isi').hidden = !$('isi').hidden; }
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
document.querySelectorAll('[data-kabar]').forEach(b => { b.onclick = () => { asalKabar = layar; pindah('kabar'); if (KB.length) ingat('kabar-dibaca', KB[0].id); segar(); }; });
$('aturan').onclick = detailAturan;
$('daftar').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) (gpt ? detailGpt : detail)(b.dataset.s); });
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; kat = b.dataset.k; const x = $('chips').scrollLeft; gambarSkill(); $('chips').scrollLeft = x; scrollTo(0, 0); });
$('cari').oninput = gambarSkill;
$('isiKabar').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) S.tautan(KB[+b.dataset.t].tautan); });
document.querySelectorAll('[data-mundur]').forEach(b => { b.onclick = kembali; });
setInterval(() => { if (!document.hidden && !$('dlg').open) { gambarAwal(); gambarFlow(); } }, 60000);

// Efek fokus tengah: kartu skill di tengah layar maju dan menyala, yang jauh mengecil ke kanan.
let letak = [], jadwal = 0;
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
function ukurFokus() {
  letak = [...document.querySelectorAll('#daftar .k')].map(e => { let y = 0; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; return {e, y: y + e.offsetHeight / 2}; });
  fokus();
}
function fokus() {
  jadwal = 0;
  if (layar !== 'skill' || !letak.length || tenang.matches) return;
  const s = scrollY, atas = document.querySelector('#skill .bar').offsetHeight, sisa = document.documentElement.scrollHeight - innerHeight - s;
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
addEventListener('resize', () => { if (layar === 'skill') ukurFokus(); });

// Dinding gambar di belakang menu. Urutannya sengaja: gambar manusia selalu diselingi gambar fantasi atau benda.
const LATAR = [58,20,4,51,16,45,7,48,19,18,61,15,32,22,55,10,43,59,38,44,30,53,12,42,60,11,3,6,56,41,29,46,27,33,35,54,9,8,47,2,5,13,52,21,24,62,1,26,28,50,25,34,49,36,23,17,63,40,37,57,14,39,31];
// Awalnya acak tiap aplikasi dibuka, karena di HP hanya sekitar sepertiga gambar yang muat.
const mulaiLatar = Math.floor(Math.random() * LATAR.length);
$('dinding').firstElementChild.innerHTML = Array.from({length: 66}, (_, i) => `<span style="background-image:url(latar/${LATAR[(i + mulaiLatar) % LATAR.length]}.webp)"></span>`).join('');

muatUlangKonten();
