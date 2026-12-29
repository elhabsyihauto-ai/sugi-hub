// Memeriksa hasil rakitan di Windows: dipasang seperti member, dibuka, bertanya ke server kode yang asli, lalu membuka Muse yang asli (tanpa login).
import {_electron} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
const E = process.env, tidur = d => new Promise(y => setTimeout(y, d * 1000));
let gagal = 0;
const cek = (n, ok, k = '') => { if (!ok) gagal++; console.log(ok ? 'OK   ' : 'GAGAL', n, ok ? '' : String(k).slice(0, 500)); };
const tunggu = async (f, d) => { for (let i = 0; i < d * 2; i++) { try { const r = await f(); if (r) return r; } catch { /* belum */ } await tidur(.5); } return false; };
const gambar = (n, b) => b.toString('base64').match(/.{1,3000}/g).forEach((x, i) => console.log('GAMBAR', n, i, x));

const pemasang = resolve('hasil', readdirSync('hasil').find(f => /^SugiParalel-Windows-.*\.exe$/.test(f)));
execFileSync(pemasang, ['/S'], {timeout: 120000});
const daftar = join(E.LOCALAPPDATA, 'Programs');
const exe = await tunggu(() => { for (const d of readdirSync(daftar)) { const f = join(daftar, d, 'Sugi Paralel.exe'); if (existsSync(f)) return f; } }, 60);
cek('terpasang tanpa izin admin', exe, readdirSync(daftar).join());
const buka = async () => {
  const a = await _electron.launch({executablePath: exe});
  const h = await tunggu(async () => a.windows().find(w => w.url().endsWith('index.html')), 30);
  return {a, h};
};
let {a, h} = await buka();
cek('terkunci saat pertama dibuka', await tunggu(() => h.isVisible('#kunci'), 20));
await h.fill('#kode', 'KODE-YANG-TIDAK-ADA'); await h.click('#bukaKunci');
cek('server kode asli menjawab', await tunggu(async () => (await h.textContent('#salahKode')).includes('tidak ditemukan'), 30), await h.textContent('#salahKode'));
const profil = await a.evaluate(({app}) => app.getPath('userData'));
await a.close();
mkdirSync(profil, {recursive: true});
writeFileSync(join(profil, 'sugi.json'), JSON.stringify({kode: 'UJI-RAKIT', kodeWaktu: Date.now()}));
({a, h} = await buka());
cek('halaman awal terbuka', await tunggu(() => h.isVisible('#pintuStudio'), 20));
await tidur(2); gambar('awal', await h.screenshot({type: 'jpeg', quality: 70}));
await h.evaluate(() => { S.tambah(); });
const muse = f => a.evaluate(async ({BrowserWindow}, f) => {
  const v = BrowserWindow.getAllWindows()[0].contentView.children.at(-1).webContents;
  return f ? (await v.capturePage()).toJPEG(75).toString('base64') : {u: v.getURL(), j: v.getTitle(), t: v.isLoading() ? '' : (await v.executeJavaScript('document.body.innerText')).slice(0, 700)};
}, f);
const m = await tunggu(async () => { const x = await muse(); return x.t.trim().length > 20 && x; }, 45);
console.log('MUSE', JSON.stringify(m || await muse().catch(String)));
await tidur(4); gambar('muse', Buffer.from(await muse(true), 'base64'));
// Saklar mikrofon Windows yang asli dimatikan sebentar, untuk memastikan aplikasi benar-benar bisa membacanya.
const saklar = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone', status = () => a.evaluate(({systemPreferences}) => systemPreferences.getMediaAccessStatus('microphone'));
const atur = v => { for (const k of [saklar, saklar + '\\NonPackaged']) execFileSync('reg', ['add', k, '/v', 'Value', '/d', v, '/f'], {stdio: 'ignore'}); };
const mik = [await status()]; atur('Deny'); await tidur(1); mik.push(await status()); atur('Allow'); await tidur(1); mik.push(await status());
cek('saklar mikrofon Windows terbaca', mik[1] === 'denied' && mik[2] === 'granted', mik.join());
// ---------- Notifikasi, memperbarui, dan menghapus ----------
const run = () => { try { return execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'], {encoding: 'utf8'}); } catch { return ''; } };
cek('awalnya tidak menyala bersama Windows', !run().includes('Sugi Paralel.exe'), run());
await h.evaluate(() => { S.mintaNotifikasi(); });
cek('notifikasi menyala: ikut menyala bersama Windows', await tunggu(() => /Sugi Paralel\.exe.*--senyap/.test(run()), 5), run());
cek('notifikasi didukung', await a.evaluate(({Notification}) => Notification.isSupported()));
await a.evaluate(({BrowserWindow}) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50); });
await tidur(2);
const p = a.process();
cek('jendela ditutup: tetap menunggu', p.exitCode === null);
const waktu = statSync(exe).ctimeMs;
execFileSync(pemasang, ['/S'], {timeout: 120000});
cek('memperbarui saat masih menyala berhasil', await tunggu(() => existsSync(exe) && statSync(exe).ctimeMs !== waktu, 40));
await tidur(3);
cek('tanda menyala bersama Windows tetap ada', /--senyap/.test(run()), run());
try { execFileSync('taskkill', ['/F', '/IM', 'Sugi Paralel.exe'], {stdio: 'ignore'}); } catch { /* sudah tutup */ }
await tidur(2);
({a, h} = await buka());
cek('kode dan akun tetap ada setelah diperbarui', await tunggu(async () => await h.isVisible('#pintuStudio') && await h.evaluate(() => D.akun.length) === 1, 20));
// Pembaruan sekali klik: nomor versi dan unduhannya tiruan, tetapi pemasangnya sungguhan.
const berkas = readFileSync(pemasang), sidik = createHash('sha256').update(berkas).digest('hex');
await a.evaluate(({session}, [letak, sha256]) => {
  const fs = process.getBuiltinModule('node:fs');
  session.defaultSession.protocol.handle('https', r => r.url.endsWith('windows.json') ? new Response(JSON.stringify({nomor: 999, sha256})) : r.url.endsWith('v0.1.999.exe') ? new Response(fs.readFileSync(letak)) : new Response('', {status: 404}));
}, [pemasang, sidik]);
writeFileSync(join(profil, 'windows.json-' + await a.evaluate(({app}) => app.getVersion())), JSON.stringify({nomor: 999, sha256: sidik}));
await h.evaluate(() => muatUlangKonten());
cek('tombol versi baru muncul', await tunggu(() => h.isVisible('#versiBaru'), 5));
const waktu2 = statSync(exe).ctimeMs, p2 = a.process();
await h.click('#versiBaru'); await h.click('#d [data-a=unduh]');
cek('sekali klik: aplikasi menutup sendiri', await tunggu(() => p2.exitCode !== null, 60));
cek('versi baru terpasang', await tunggu(() => existsSync(exe) && statSync(exe).ctimeMs !== waktu2, 60));
const menyala = () => execFileSync('tasklist', ['/FI', 'IMAGENAME eq Sugi Paralel.exe'], {encoding: 'utf8'}).includes('Sugi Paralel.exe');
cek('lalu terbuka lagi sendiri', await tunggu(menyala, 40));
await tidur(3);
try { execFileSync('taskkill', ['/F', '/IM', 'Sugi Paralel.exe'], {stdio: 'ignore'}); } catch { /* sudah tutup */ }
await tidur(2);
cek('akun tetap ada setelah pembaruan sekali klik', JSON.parse(readFileSync(join(profil, 'sugi.json'))).akun.length === 1);
execFileSync(join(dirname(exe), 'Uninstall Sugi Paralel.exe'), ['/S'], {timeout: 60000});
cek('menghapus aplikasi membersihkan tandanya', await tunggu(() => !existsSync(exe) && !run().includes('Sugi Paralel.exe'), 40), run());
console.log(gagal ? `${gagal} GAGAL` : 'Semua lulus');
process.exit(gagal ? 1 : 0);
