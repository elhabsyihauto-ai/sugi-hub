// Menguji aplikasi Windows. Muse, server kode, dan (di Linux) Chrome memakai tiruan. Di Windows Chrome-nya asli.
import {_electron} from 'playwright-core';
import {createServer} from 'node:http';
import {chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
const sini = dirname(fileURLToPath(import.meta.url)), win = process.platform === 'win32', gambar = join(sini, 'gambar');
mkdirSync(gambar, {recursive: true});
const data = mkdtempSync(join(tmpdir(), 'sugi-')), unduh = join(data, 'Unduhan'), catat = join(data, 'chrome.txt'), palsu = join(data, 'chrome.sh');
mkdirSync(unduh);
writeFileSync(palsu, `#!/bin/bash\nprintf '%s\\t' "$@" >> '${catat}'; echo >> '${catat}'\nfor a in "$@"; do case $a in --user-data-dir=*) mkdir -p "\${a#*=}"; echo x > "\${a#*=}/login";; esac; done\n`);
if (!win) chmodSync(palsu, 0o755);
let gagal = 0;
const tidur = d => new Promise(y => setTimeout(y, d * 1000));
const cek = (n, ok, k = '') => { if (!ok) gagal++; console.log(ok ? 'OK   ' : 'GAGAL', n, ok ? '' : String(k).slice(0, 600)); };
const tunggu = async (f, d = 15) => { for (let i = 0; i < d * 4; i++) { try { const r = await f(); if (r) return r; } catch { /* belum */ } await tidur(.25); } return false; };

let kodeAda = ['SUGI-UJI1-UJI1'], serverMati = false, plugin = []; const loker = {};
const simpanan = {};
createServer((q, r) => { if (q.method === 'GET') { const b = simpanan[q.url]; r.writeHead(b ? 200 : 404); return r.end(b); } let b = ''; q.on('data', x => b += x).on('end', () => { if (q.url.endsWith('/ambil_plugin') && loker[JSON.parse(b).n]) { const i = loker[JSON.parse(b).n]; return r.end(JSON.stringify([{isi: typeof i === 'string' ? i : JSON.stringify(i)}])); } if (q.url.endsWith('/ambil_plugin')) return r.end(JSON.stringify(kodeAda.includes(JSON.parse(b).k) && JSON.parse(b).n === 'claude' ? plugin : [])); if (serverMati) { r.writeHead(500); return r.end(); } r.end(JSON.stringify(kodeAda.includes(JSON.parse(b).k) ? [{nama: 'Uji'}] : [])); }); }).listen(8787, '127.0.0.1');

const HAL = `<!doctype html><title>Muse tiruan</title><body><p id=s></p><button onclick="document.cookie='masuk=${'${Date.now()}'};max-age=99999;path=/;secure';t()">Login</button><a id=luar href="https://contoh.test/x">luar</a><a id=popup target=_blank href="https://facebook.com/masuk">fb</a><a id=unduh download="foto.txt" href="data:text/plain,halo">u</a><div id=k contenteditable style="min-height:60px;border:1px solid"></div><script>function t(){s.textContent=/masuk/.test(document.cookie)?'SUDAH':'BELUM'}t()</script>`;
// Kabar dan nomor versi tiruan, supaya tidak bergantung pada isi yang sedang tayang.
let kabar = [{id: 'k1', tanggal: '1', judul: 'Kabar lama', isi: 'x'}];
const PEMASANG = 'pemasang tiruan '.repeat(5000), SIDIK = createHash('sha256').update(PEMASANG).digest('hex');
const pasok = (a, nomor, sha256 = SIDIK) => a.evaluate((_, x) => { Object.assign(globalThis.pasokan, x); return sugiUji.perbaruiKonten(); }, {'kabar.json': JSON.stringify({kabar}), 'windows.json': JSON.stringify({nomor, sha256}), 'SugiParalel-Windows-v0.1.7.exe': PEMASANG});
async function mulai(senyap) {
  const a = await _electron.launch({executablePath: electron, args: [...(win ? [] : ['--no-sandbox']), '--use-fake-device-for-media-stream', sini, ...(senyap ? ['--senyap'] : [])], env: {...process.env, SUGI_DATA: join(data, 'profil'), ...(win ? {} : {SUGI_BROWSER: palsu})}});
  await a.evaluate(({session, shell, app, Notification, systemPreferences}, [hal, unduh]) => {
    // Saklar mikrofon di mesin uji bisa mati; keadaan mati diuji tersendiri.
    systemPreferences.getMediaAccessStatus = () => 'granted';
    globalThis.notif = []; Notification.prototype.show = function () { notif.push(this); };
    globalThis.pasokan = {};
    session.defaultSession.protocol.handle('https', r => { const t = pasokan[r.url.split('/').pop()]; return new Response(t || '', {status: t ? 200 : 404}); });
    globalThis.luar = [];
    shell.openExternal = async u => { luar.push(u); };
    shell.showItemInFolder = () => {};
    globalThis.siap = globalThis.siap || new Set();
    globalThis.tiru = s => { if (siap.has(s)) return; siap.add(s); s.protocol.handle('https', r => {
      const u = new URL(r.url), lampiran = n => ({headers: {'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${n}"`}});
      if (u.pathname === '/video.mp4') return new Response(new Uint8Array(3e6).fill(7), lampiran('video.mp4'));
      if (u.pathname === '/lambat.mp4') return new Response(new ReadableStream({start(c) { c.enqueue(new Uint8Array(1000)); globalThis.tuntaskan = () => { c.enqueue(new Uint8Array(1000)); c.close(); }; }}), lampiran('lambat.mp4'));
      return new Response(hal, {headers: {'content-type': 'text/html'}});
    }); };
    app.setPath('downloads', unduh);
    app.on('session-created', s => { if (s !== session.defaultSession) tiru(s); });
  }, [HAL, unduh]);
  if (senyap) return {a};
  const h = await tunggu(async () => { for (const w of a.windows()) if (w.url().endsWith('index.html')) return w; });
  await h.waitForFunction(() => document.getElementById('versi').textContent || !document.getElementById('kunci').hidden);
  return {a, h};
}
const hal = async (a, akhir) => tunggu(async () => a.windows().find(w => w.url().includes(akhir)));
/** Halaman Muse yang sedang tampak, dijalankan dari proses utama. */
const muse = (a, kode) => a.evaluate(({webContents, BrowserWindow}, kode) => {
  const v = BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && !w.webContents?.isDestroyed() && w.webContents?.getURL().startsWith('sugi:')).contentView.children.find(x => x.getVisible() && x.webContents?.getURL().startsWith('https://muse.ai'));
  return v ? v.webContents.executeJavaScript(kode, true) : null;
}, kode);
const chrome = () => win
  ? execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | % { $_.CommandLine } | ? { $_ -notmatch '--type=' }"], {encoding: 'utf8'}).split(/\r?\n/).filter(Boolean)
  : existsSync(catat) ? readFileSync(catat, 'utf8').trim().split('\n') : [];
// Chrome asli yang ruangnya sudah terbuka meneruskan alamat ke jendela lama, lalu prosesnya hilang seketika. Buktinya dibaca dari riwayat ruang itu.
const RUANG = join(data, 'profil', 'ruang');
const riwayat = (jenis, alamat) => readdirSync(RUANG).filter(x => x.startsWith(jenis + '-')).some(r => {
  const d = join(RUANG, r, 'Default'), isi = x => { try { return readFileSync(x, 'latin1'); } catch { return ''; } };
  const sesi = (() => { try { return readdirSync(join(d, 'Sessions')).map(x => join(d, 'Sessions', x)); } catch { return []; } })();
  return [join(d, 'History'), join(d, 'History-journal'), join(d, 'History-wal'), ...sesi].some(x => isi(x).includes(alamat));
});
const sampai = (jenis, alamat) => tunggu(() => chrome().some(x => new RegExp(`ruang[\\\\/]+${jenis}-`).test(x) && x.includes(alamat)) || win && riwayat(jenis, alamat), 20);
const foto = async (h, n) => h.screenshot({path: join(gambar, n + '.png')});
const klik = (h, s) => h.locator(s).first().click();
const lewat = async h => { if (await h.evaluate(() => document.getElementById('dlg').open)) await h.evaluate(() => document.getElementById('dlg').close()); };

let {a, h} = await mulai();
const galat = []; h.on('pageerror', e => galat.push(e.message));
// ---------- Kode member ----------
cek('terkunci sebelum ada kode', await h.isVisible('#kunci') && !await h.isVisible('#pintu'));
await foto(h, 'kunci');
await h.fill('#kode', 'salah'); await klik(h, '#bukaKunci');
cek('kode salah ditolak', await tunggu(async () => (await h.textContent('#salahKode')).includes('tidak ditemukan')) && await h.isVisible('#kunci'));
serverMati = true; await klik(h, '#bukaKunci');
cek('server gangguan: pesannya soal internet', await tunggu(async () => (await h.textContent('#salahKode')).includes('Cek internet')));
serverMati = false;
await h.fill('#kode', 'sugi-uji1-uji1'); await klik(h, '#bukaKunci');
cek('kode benar membuka halaman awal', await tunggu(() => h.isVisible('#pintuStudio')));
cek('delapan pintu', await h.locator('.dua button').count() === 8);
cek('gambar termuat', await h.evaluate(async () => (await Promise.all([...document.querySelectorAll('#pintu .dua button')].map(b => { const u = getComputedStyle(b).backgroundImage.match(/url\("(.+?)"\)/)?.[1] || b.querySelector('img').src; return new Promise(y => { const i = new Image(); i.onload = () => y(i.naturalWidth > 0); i.onerror = () => y(false); i.src = u; }); }))).every(Boolean)));
await tidur(1); await foto(h, 'pintu');
cek('tidak ada yang melebar', await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
// ---------- Muse ----------
await klik(h, '#pintuMuse'); await klik(h, '#tambah');
cek('Muse 1 terbuka', await tunggu(async () => await muse(a, 's.textContent') === 'BELUM'));
await muse(a, 'document.querySelector("button").click()');
cek('Muse 1 login', await muse(a, 's.textContent') === 'SUDAH');
let b = await hal(a, 'bilah.html');
await klik(b, '[data-a=tambah]');
cek('Muse 2 punya login terpisah', await tunggu(async () => await b.locator('#tab button').count() === 2 && await muse(a, 's.textContent') === 'BELUM'));
await foto(b, 'bilah');
await muse(a, 'luar.click()');
cek('situs lain dibuka di browser, bukan di dalam', await tunggu(async () => (await a.evaluate(() => luar)).includes('https://contoh.test/x')) && await muse(a, 's.textContent') === 'BELUM');
await muse(a, 'popup.click()');
cek('jendela login Facebook terbuka di akun yang sama', await tunggu(() => a.evaluate(({BrowserWindow, session}) => { const w = BrowserWindow.getAllWindows().find(w => w.webContents?.getURL().startsWith('https://facebook.com')); if (!w) return false; const beda = w.webContents.session !== session.defaultSession; w.close(); return beda; })));
cek('tidak ada jembatan di halaman Muse', await muse(a, 'typeof SugiHub+typeof require+typeof Bilah') === 'undefinedundefinedundefined');
const agen = await muse(a, 'navigator.userAgent');
cek('tidak menyamar sebagai browser', /Electron/.test(agen), agen);
const mik = await muse(a, `(async()=>{const p=async o=>{try{window.rekam=await navigator.mediaDevices.getUserMedia(o);return 'ya'}catch(e){return e.name}};return await p({video:true})+'|'+await p({audio:true,video:true})+'|'+await p({audio:true})})()`);
cek('mikrofon Muse diizinkan, kamera ditolak', mik === 'NotAllowedError|NotAllowedError|ya', mik);
await b.locator('#tab button').first().click(); await tidur(1); await b.locator('#tab button').nth(1).click();
cek('rekaman berhenti saat pindah akun', await muse(a, 'rekam.getTracks()[0].readyState') === 'ended');
// ---------- Mengunduh ----------
const isiUnduh = n => { try { return readFileSync(join(unduh, n)); } catch { return Buffer.alloc(0); } };
await muse(a, 'location.href="https://muse.ai/video.mp4";0');
cek('video dari alamat tersimpan utuh', await tunggu(() => isiUnduh('video.mp4').length === 3e6));
await muse(a, 'location.href="https://muse.ai/video.mp4";0');
cek('nama yang sama tidak menimpa', await tunggu(() => isiUnduh('video (1).mp4').length === 3e6) && isiUnduh('video.mp4').length === 3e6);
await muse(a, '{const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([new Uint8Array(2e6)]));l.download="dari-blob.png";l.click()};0');
cek('foto dari memori halaman (blob) tersimpan', await tunggu(() => isiUnduh('dari-blob.png').length === 2e6));
await muse(a, 'unduh.click()');
cek('foto dari data tersimpan', await tunggu(() => isiUnduh('foto.txt').toString() === 'halo'));
cek('pengguna diberi tahu letaknya', await tunggu(async () => (await b.textContent('#info')).includes('folder Downloads')));
await foto(b, 'unduh');
await a.evaluate(({dialog}) => { globalThis.tanya = []; globalThis.jawab = 0; dialog.showMessageBox = async (_, o) => { tanya.push(o.message); return {response: jawab}; }; });
await muse(a, 'location.href="https://muse.ai/lambat.mp4";0'); await tunggu(() => a.evaluate(() => !!globalThis.tuntaskan));
await tidur(.5);
const tutupJendela = () => a.evaluate(({BrowserWindow}) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 20); });
await tutupJendela();
cek('menutup saat mengunduh: ditanya dulu, aplikasi tetap terbuka', await tunggu(() => a.evaluate(() => tanya.length === 1 && /Unduhan/.test(tanya[0]))) && await a.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().length > 0));
await a.evaluate(() => tuntaskan());
cek('unduhan itu tetap selesai', await tunggu(() => isiUnduh('lambat.mp4').length === 2000));
// ---------- Berdampingan ----------
const letak = () => a.evaluate(({BrowserWindow}) => { const w = BrowserWindow.getAllWindows()[0]; return {l: w.getContentBounds().width, m: w.contentView.children.filter(v => v.getVisible() && v.webContents?.getURL().startsWith('https://muse.ai')).map(v => ({...v.getBounds(), id: v.webContents.id})).sort((p, q) => p.x - q.x)}; });
await klik(b, '[data-a=samping]');
let l = await tunggu(async () => { const x = await letak(); return x.m.length === 2 && x; }) || await letak();
cek('dua akun tampak kiri dan kanan tanpa bertumpuk', l.m.length === 2 && l.m[0].x === 0 && l.m[0].x + l.m[0].width <= l.m[1].x && l.m[1].x + l.m[1].width === l.l, JSON.stringify(l));
const diSisi = (i, k) => a.evaluate(({webContents}, [id, k]) => webContents.fromId(id).executeJavaScript(k, true), [l.m[i].id, k]);
cek('loginnya tetap terpisah', [await diSisi(0, 's.textContent'), await diSisi(1, 's.textContent')].sort().join() === 'BELUM,SUDAH');
cek('mikrofon bisa di kedua sisi', await diSisi(0, 'navigator.mediaDevices.getUserMedia({audio:true}).then(r=>{window.rekam=r;return "ya"},e=>e.name)') === 'ya');
const aktifNama = () => b.textContent('#tab [aria-current=true]');
const awalAktif = await aktifNama();
await a.evaluate(({webContents}, id) => webContents.fromId(id).focus(), l.m[0].id);
const pindahSisi = await tunggu(async () => await aktifNama() !== awalAktif, 5);
cek('klik sisi lain memindahkan yang aktif', pindahSisi, awalAktif);
await foto(b, 'samping');
// ---------- Aplikasi mati mendadak ----------
await diSisi(0, 'history.pushState(0,"","/chat/kiri");0'); await diSisi(1, 'history.pushState(0,"","/chat/kanan");0'); await tidur(2.5);
const sebelum = await aktifNama();
// Di Windows a.process() hanya pembungkusnya, jadi yang dimatikan nomor proses aplikasinya sendiri.
process.kill(await a.evaluate(() => process.pid), 'SIGKILL'); await tidur(3);
({a, h} = await mulai()); h.on('pageerror', e => galat.push(e.message)); b = await hal(a, 'bilah.html');
l = await tunggu(async () => { const x = await letak(); return x.m.length === 2 && x; }) || await letak();
cek('mati mendadak: dua akun dibuka lagi di halaman yang sama', l.m.length === 2 && await tunggu(async () => await diSisi(0, 'location.pathname') === '/chat/kiri' && await diSisi(1, 'location.pathname') === '/chat/kanan') && await aktifNama() === sebelum, JSON.stringify(l) + await aktifNama() + sebelum);
await klik(b, '[data-a=tambah]');
l = await tunggu(async () => { const x = await letak(); return x.m.length === 2 && await b.locator('#tab button').count() === 3 && x; }) || await letak();
cek('akun ketiga menggantikan sisi yang aktif', l.m.length === 2 && await aktifNama() === 'Muse 3', JSON.stringify(l) + await aktifNama());
await b.locator('#tab button').nth(1).click(); await tidur(.5);
await klik(b, '[data-a=samping]');
cek('kembali satu layar penuh', await tunggu(async () => { const x = await letak(); return x.m.length === 1 && x.m[0].width === x.l; }));
await b.locator('#tab button').nth(2).click(); await tidur(.3);
await klik(b, '[data-a=daftar]');
await h.locator('#akun [data-menu]').nth(2).click(); await klik(h, '#d [data-a=hapus]'); await klik(h, '#d [data-a=ya]');
await h.locator('#akun .buka').nth(1).click();
await tunggu(async () => await muse(a, 's.textContent') === 'BELUM');
// ---------- Mikrofon diblokir Windows ----------
await a.evaluate(({systemPreferences, dialog}) => { systemPreferences.getMediaAccessStatus = () => 'denied'; globalThis.tanya = []; dialog.showMessageBox = async (_, o) => { tanya.push(o.message); return {response: 0}; }; });
const blokir = await muse(a, 'navigator.mediaDevices.getUserMedia({audio:true}).then(()=>"ya",e=>e.name)');
cek('mikrofon diblokir Windows: ada petunjuk, aplikasi tidak ikut memblokir', blokir === 'ya' && await tunggu(async () => await a.evaluate(() => tanya.length === 1 && luar.includes('ms-settings:privacy-microphone'))), blokir);
await a.evaluate(({systemPreferences}) => { systemPreferences.getMediaAccessStatus = () => 'granted'; });
await klik(b, '[data-a=skill]');
cek('tombol Skill membuka daftar untuk Muse 2', await tunggu(async () => (await h.textContent('#untuk')) === 'Untuk Muse 2'));
await foto(h, 'skill');
const skill = await h.evaluate(() => { const x = K.skill[0]; return {id: x.id, teks: x.teks}; });
await klik(h, `[data-s="${skill.id}"]`); await klik(h, '[data-a=pasang]');
const huruf = t => t.replace(/\s/g, '').length;
cek('skill terisi utuh di kolom chat', await tunggu(async () => Math.abs(huruf(await muse(a, 'k.innerText') || '') - huruf(skill.teks)) < 5), huruf(await muse(a, 'k.innerText') || '') + ' dari ' + huruf(skill.teks));
cek('pemasangan tercatat', await tunggu(() => h.evaluate(id => { muat(); return D.akun[1].pasang[id]; }, skill.id)));
await klik(b, '[data-a=daftar]');
cek('kembali ke daftar, dua akun', await tunggu(async () => await h.isVisible('#awal') && await h.locator('#akun .kartu').count() === 2));
await foto(h, 'muse');
// ---------- Flow ----------
await klik(h, '[data-mundur]'); await klik(h, '#pintuFlow');
cek('tombol login gabungan disembunyikan', !await h.isVisible('#masukGoogle'));
for (const e of ['satu@gmail.com', 'dua@gmail.com']) { await klik(h, '#tambahFlow'); await h.fill('#fEmail', e); await klik(h, '#d [data-a=simpan]'); }
await foto(h, 'flow');
for (const i of [0, 1]) { await h.locator('#akunFlow .buka').nth(i).click(); await tidur(win ? 5 : 1); }
let c = await tunggu(() => { const l = chrome().filter(x => /ruang[\\/]+flow-/.test(x)); return l.length === 2 && l; }, 40) || chrome();
const ruang = l => l.map(x => x.match(/ruang[\\/]+([a-z]+-[a-z0-9]+)/)?.[1]);
cek('dua akun Flow = dua ruang Chrome berbeda', c.length === 2 && new Set(ruang(c)).size === 2, c.join('\n'));
cek('alamat Flow memuat emailnya', c.some(x => x.includes('labs.google/fx/tools/flow?authuser=satu%40gmail.com')), c.join('\n'));
cek('Chrome tanpa pengendali', !c.some(x => /remote-debugging|enable-automation/.test(x)));
const f1 = ruang(c).find(Boolean), jalur = join(data, 'profil', 'ruang');
cek('ruang Chrome benar-benar dibuat', existsSync(join(jalur, f1)));
// ---------- ChatGPT ----------
await klik(h, '[data-mundur] >> visible=true'); await klik(h, '#pintuGpt');
for (let i = 0; i < 3; i++) { await klik(h, '#tambahGpt'); await lewat(h); }
cek('bisa lebih dari 3 akun ChatGPT', await h.locator('#akunGpt .kartu').count() === 4);
await foto(h, 'gpt');
await h.locator('#akunGpt [data-menu]').nth(1).click();
cek('menu tidak menawarkan ganti tempat', await h.locator('#d [data-a=tempat]').count() === 0); await lewat(h);
await h.locator('#akunGpt .buka').nth(1).click();
cek('akun ChatGPT 2 punya ruang sendiri', await tunggu(() => chrome().some(x => /ruang[\\/]+gpt-/.test(x) && x.includes('https://chatgpt.com/')), 40));
await klik(h, '#skillGpt'); const s8 = await h.evaluate(() => ({id: G[0].id, teks: G[0].teks}));
await klik(h, `[data-s="${s8.id}"]`); await klik(h, '#d [data-a=buka]'); await klik(h, '#d [data-a="0"]');
await tunggu(() => chrome().some(x => x.includes('?q=')), 30);
const q = chrome().find(x => x.includes('?q='))?.match(/\?q=([^\s"]+)/)?.[1] || '';
cek('teks skill utuh di alamat ChatGPT', decodeURIComponent(q) === s8.teks, q.slice(0, 200));
cek('teks juga disalin', (await a.evaluate(({clipboard}) => clipboard.readText())).replace(/\r/g, '') === s8.teks);
// ---------- Claude ----------
await h.evaluate(() => { pindah('pintu'); segar(); }); await klik(h, '#pintuClaude');
for (let i = 0; i < 3; i++) { await klik(h, '#tambahClaude'); await lewat(h); }
cek('bisa lebih dari 3 akun Claude', await h.locator('#akunClaude .kartu').count() === 4); await foto(h, 'claude');
await h.locator('#akunClaude .buka').nth(1).click();
cek('akun Claude 2 punya ruang sendiri', await tunggu(() => chrome().some(x => /ruang[\\/]+claude-/.test(x) && x.includes('https://claude.ai/')), 40));
await h.locator('#akunClaude [data-menu]').nth(1).click();
cek('menu Claude tanpa ganti tempat', await h.locator('#d [data-a=tempat]').count() === 0); await klik(h, '#d [data-a=plugin]');
const statusPlugin = x => tunggu(async () => (await h.textContent('#statusPlugin')).includes(x));
await klik(h, '#d [data-a=simpan]'); cek('plugin belum disiapkan: diberi tahu', await statusPlugin('belum tersedia'));
plugin = [{isi: Buffer.from('<html>').toString('base64')}]; await klik(h, '#d [data-a=simpan]'); cek('isi plugin rusak ditolak', await statusPlugin('belum bisa diambil') && !existsSync(join(unduh, 'Sugi-claude-video.zip')));
plugin = [{isi: Buffer.from('PK uji').toString('base64')}]; await klik(h, '#d [data-a=simpan]');
cek('plugin tersimpan di Unduhan', await statusPlugin('tersimpan') && readFileSync(join(unduh, 'Sugi-claude-video.zip'), 'utf8') === 'PK uji'); await foto(h, 'claudeplugin');
plugin = [{isi: 'berkas:tidak-ada.zip'}]; await klik(h, '#d [data-a=simpan]'); cek('berkas besar hilang: diberi tahu', await statusPlugin('belum bisa diambil'));
{ const b = Buffer.concat([Buffer.from('PK'), Buffer.alloc(9.5e6, 'sugi uji ')]); simpanan['/storage/v1/object/public/loker/sugi-uji.zip'] = b; plugin = [{isi: 'berkas:sugi-uji.zip'}]; await klik(h, '#d [data-a=simpan]'); cek('berkas 9 MB tersimpan utuh', await statusPlugin('tersimpan') && readFileSync(join(unduh, 'Sugi-claude-video.zip')).equals(b)); }
await klik(h, '#d [data-a=buka]'); cek('halaman Plugins di ruang akun itu', await sampai('claude', 'https://claude.ai/customize/plugins')); await lewat(h);
loker['claude-tema'] = {versi: '1', gambar: 'g1', tema: [{id: 'horor', judul: 'Cerita horor', ringkas: 'Seram dengan akhir mengejutkan', kategori: 'Cerita', stiker: '👻', kalimat: 'Sugi Studio, mulai tema 1: Cerita horor & misteri'}, {id: 'produk', judul: 'Iklan produk', ringkas: 'Produk jadi bintangnya', kategori: 'Iklan', stiker: '🛍️', kalimat: 'Sugi Studio, mulai tema 2: Iklan produk'}]}; loker['claude-gambar'] = 'berkas:gambar-uji.json'; simpanan['/storage/v1/object/public/loker/gambar-uji.json'] = JSON.stringify({versi: 'g1', isi: {horor: 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='}});
await klik(h, '#temaClaude'); cek('tema kosong diberi tahu', await tunggu(async () => (await h.textContent('#daftarTema')).includes('belum tersedia')));
await h.evaluate(() => { waktuTema = 0; perbaruiTema(); }); cek('tema muncul dari loker', await tunggu(async () => await h.locator('#daftarTema .k').count() === 2)); cek('kartu gaya di tengah menyala', await h.locator('#daftarTema .pusat').count() === 1); cek('gambar tema tampil', await tunggu(() => h.evaluate(() => document.querySelector('#daftarTema img')?.naturalWidth === 1))); await foto(h, 'tema');
await klik(h, '[data-s=horor]'); await klik(h, '#d [data-a=mulai]'); await klik(h, '#d [data-a="1"]'); await klik(h, '#d [data-a=ada]');
cek('kalimat tema sampai ke Chrome akun itu', await sampai('claude', 'https://claude.ai/new?q=Sugi%20Studio%2C%20mulai%20tema%201%3A%20Cerita%20horor%20%26%20misteri'));
// ---------- Pintu lain ----------
await h.evaluate(() => { pindah('pintu'); segar(); });
if (!win) for (const [n, u] of [['Studio', 'https://gemini.google.com/share/'], ['Suno', 'https://suno.com/'], ['Eleven', 'https://elevenlabs.io/'], ['Capcut', 'https://www.capcut.com/']]) {
  await klik(h, '#pintu' + n);
  cek('pintu ' + n, await tunggu(() => { const x = chrome().at(-1); return x.startsWith(u); }), chrome().at(-1));
}
await klik(h, '#pintu [data-kabar]');
cek('kabar tampil tanpa tombol APK', await h.locator('#isiKabar .kb').count() > 0 && !await h.evaluate(() => KB.some(x => /\.apk$/.test(x.tautan || ''))));
await foto(h, 'kabar');
cek('tidak ada galat', !galat.length, galat.join('\n'));
// ---------- Tutup lalu buka lagi ----------
if (win) try { execFileSync('taskkill', ['/F', '/IM', 'chrome.exe']); } catch { /* sudah tutup */ }
await tidur(3); await a.close();
({a, h} = await mulai());
cek('kembali ke daftar dulu lalu ditutup: mulai dari halaman awal', await a.evaluate(({BrowserWindow}) => !BrowserWindow.getAllWindows()[0].contentView.children.some(v => v.getVisible())));
cek('kode dan akun tetap ada setelah ditutup', await h.isVisible('#pintu') && await h.evaluate(() => D.akun.length + '/' + F.length + '/' + P.length) === '2/2/4');
await klik(h, '#pintuMuse'); await h.locator('#akun .buka').first().click();
cek('login Muse 1 tetap ada', await tunggu(async () => await muse(a, 's.textContent') === 'SUDAH'));
await klik(await hal(a, 'bilah.html'), '[data-a=daftar]');
await h.locator('#akun [data-menu]').first().click(); await klik(h, '#d [data-a=hapus]'); await klik(h, '#d [data-a=ya]');
const profil = JSON.parse(readFileSync(join(data, 'profil', 'sugi.json')));
cek('akun Muse terhapus', await h.locator('#akun .kartu').count() === 1 && profil.akun.length === 1);
cek('loginnya ikut terhapus', await tunggu(() => JSON.parse(readFileSync(join(data, 'profil', 'sugi.json'))).hapusSesi.length === 0));
await h.evaluate(() => { pindah('flow'); segar(); });
await h.locator('#akunFlow [data-menu]').first().click(); await klik(h, '#d [data-a=hapus]'); await klik(h, '#d [data-a=ya]');
const f0 = profil.flow && JSON.parse(profil.flow);
cek('ruang Chrome akun yang dihapus hilang, yang lain tetap', await tunggu(() => !existsSync(join(jalur, f0[0].id)), 10) && existsSync(join(jalur, f0[1].id)));
// ---------- Versi baru dan notifikasi ----------
await h.evaluate(() => { pindah('pintu'); segar(); });
cek('versi sama: tombol versi baru tersembunyi', !await h.isVisible('#versiBaru'));
await pasok(a, 7);
cek('versi lebih baru: tombolnya muncul', await tunggu(async () => (await h.textContent('#versiBaru')).includes('v0.1.7') && h.isVisible('#versiBaru')));
await klik(h, '#versiBaru'); await foto(h, 'versi'); await klik(h, '#d [data-a=unduh]');
const jadi = await tunggu(() => a.evaluate(() => sugiUji.pemasang));
cek('sekali klik: pemasang terunduh utuh lalu dijalankan', jadi && readFileSync(jadi, 'utf8') === PEMASANG);
await a.evaluate(() => { delete sugiUji.pemasang; });
await pasok(a, 7, 'a'.repeat(64)); await klik(h, '#versiBaru'); await klik(h, '#d [data-a=unduh]');
cek('isi yang tidak cocok tidak pernah dijalankan', await tunggu(async () => (await a.evaluate(() => luar)).length > 0) && !await a.evaluate(() => sugiUji.pemasang) && !existsSync(jadi));
cek('gantinya: pemasang dibuka lewat browser', await tunggu(async () => (await a.evaluate(() => luar)).includes('https://github.com/elhabsyihauto-ai/sugi-hub/releases/download/windows-v0.1.7/SugiParalel-Windows-v0.1.7.exe')));
const jumlah = () => a.evaluate(() => notif.length);
kabar.unshift({id: 'k2', tanggal: '2', judul: 'Kabar dua', isi: 'x'}); await pasok(a, 7);
cek('notifikasi mati: tidak ada pemberitahuan', await jumlah() === 0);
await klik(h, '#ajakNotif');
cek('notifikasi dinyalakan', await tunggu(async () => !await h.isVisible('#ajakNotif') && await a.evaluate(() => !!sugiUji.baki())));
await foto(h, 'notif');
await klik(h, '#pintuMuse'); await h.locator('#akun .buka').first().click(); await tunggu(() => muse(a, '1'));
await a.evaluate(({BrowserWindow}) => { BrowserWindow.getAllWindows()[0].close(); });
await tidur(1.5);
cek('jendela ditutup: aplikasi tetap menunggu, tanpa halaman yang hidup', await a.evaluate(({webContents, BrowserWindow}) => BrowserWindow.getAllWindows().length === 0 && webContents.getAllWebContents().length === 0));
await pasok(a, 7); cek('kabar yang sama tidak diulang', await jumlah() === 0);
kabar.unshift({id: 'k3', tanggal: '3', judul: 'APK baru', isi: 'x', tautan: 'https://a.test/b.apk'}); await pasok(a, 7);
cek('kabar APK tidak diberitahukan di PC', await jumlah() === 0);
kabar.unshift({id: 'k4', tanggal: '4', judul: 'Video baru', isi: 'Tonton'}); await pasok(a, 7); await pasok(a, 7);
cek('kabar baru diberitahukan sekali', await jumlah() === 1 && await a.evaluate(() => notif[0].title) === 'Video baru');
await a.evaluate(() => { notif[0].emit('click'); });
h = await tunggu(async () => a.windows().find(w => w.url().endsWith('index.html')));
cek('klik notifikasi membuka layar Kabar', await tunggu(async () => await h.isVisible('#kabar') && (await h.textContent('#isiKabar')).includes('Video baru')));
cek('klik notifikasi: akun terakhir tidak menutupi kabar', await a.evaluate(({BrowserWindow}) => !BrowserWindow.getAllWindows()[0].contentView.children.some(v => v.getVisible())));
await a.close();
({a} = await mulai(true)); await tidur(1.5);
cek('menyala bersama Windows: tanpa jendela', await a.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().length === 0 && !!sugiUji.baki()));
await a.evaluate(() => { sugiUji.baki().emit('click'); });
h = await tunggu(async () => a.windows().find(w => w.url().endsWith('index.html')));
cek('klik ikon kecil membuka aplikasi', await tunggu(() => h.isVisible('#pintu')));
await a.evaluate(({app}) => { setTimeout(() => app.quit(), 50); }); await tidur(1);
{ const f = join(data, 'profil', 'sugi.json'), d = JSON.parse(readFileSync(f)); d.notif = false; writeFileSync(f, JSON.stringify(d)); }
({a, h} = await mulai());
{ const p = a.process(); await a.evaluate(({BrowserWindow}) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50); }); cek('notifikasi mati: menutup jendela = keluar', await tunggu(() => p.exitCode !== null, 10)); }
({a, h} = await mulai());
// ---------- Kode dicabut admin ----------
const basi = async () => { await a.close(); const f = join(data, 'profil', 'sugi.json'), d = JSON.parse(readFileSync(f)); d.kodeWaktu = 1; writeFileSync(f, JSON.stringify(d)); ({a, h} = await mulai()); await tidur(2); };
serverMati = true; await basi();
cek('server mati: aplikasi tetap terbuka', !await h.evaluate(() => S.terkunci()) && await h.isVisible('#pintu'));
serverMati = false; kodeAda = []; await basi();
cek('kode dicabut: terkunci lagi', await tunggu(() => h.isVisible('#kunci')));
cek('akun tidak ikut terhapus', JSON.parse(readFileSync(join(data, 'profil', 'sugi.json'))).akun.length === 1);
await a.close();
console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
