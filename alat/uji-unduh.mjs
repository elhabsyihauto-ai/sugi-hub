// Unduhan dari Muse: isi yang alamatnya langsung dicabut (seperti di HP member) harus tetap tersimpan utuh dan tampil di Galeri.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pasang, PKG, adb, sh, tidur, buka, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
pasang(process.argv[2]); buka();
let siap; for (let i = 0; i < 40 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"'); await tidur(1); }
await js(DAFTAR, 'S.tambah();1'); cek('akun terbuka', await diAkun());
const muse = k => js(MUSE, k, true);
for (let i = 0; i < 30 && await muse('location.origin+document.readyState') !== 'https://muse.aicomplete'; i++) await tidur(1);
await tidur(4);
const pesan = () => sh('logcat -d -s SugiPesan SugiParalel');
const tunggu = async (r, d = 30) => { for (let i = 0; i < d; i++) { if (r.test(pesan())) return true; await tidur(1); } return false; };
const galeri = j => sh(`content query --uri content://media/external/${j}/media --projection _id:_data:_size:mime_type:is_pending || true`).split('\n').filter(x => /_data=/.test(x)).map(x => ({letak: x.match(/_data=([^,]+)/)[1], ukuran: +x.match(/_size=(\d+)/)?.[1], mime: x.match(/mime_type=([^,]+)/)?.[1], tunda: /is_pending=1/.test(x)}));
const sidik = f => createHash('sha256').update(execFileSync('adb', ['exec-out', 'cat', f], {maxBuffer: 5e7})).digest('hex');
const isi = (n, awal, benih) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = (i * 31 + (i >> 8) + benih) & 255; Buffer.from(awal).copy(b); return b; };
const MP4 = [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], PNG = [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10];
// Membuat berkas yang sama di halaman, menekan tautan unduh, lalu langsung mencabut alamatnya.
const unduh = (n, awal, benih, mime, cabut = true) => muse(`{const b=new Uint8Array(${n});for(let i=0;i<${n};i++)b[i]=(i*31+(i>>8)+${benih})&255;b.set(${JSON.stringify(awal)});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:${JSON.stringify(mime)}}));a.download='x';document.body.append(a);a.click();a.remove();${cabut ? 'URL.revokeObjectURL(a.href);' : ''}}1`);
const coba = async (ket, jenis, folder, pesanBaik, aksi, harus) => {
  sh('logcat -c'); await aksi(); const ada = await tunggu(pesanBaik), g = galeri(jenis), h = g.find(x => x.ukuran === harus.length && x.letak.includes(`/${folder}/`));
  cek(`${ket}: pesan`, ada, ada ? '' : pesan().slice(-400)); cek(`${ket}: ada di Galeri`, !!h && !h.tunda, JSON.stringify(g)); cek(`${ket}: isinya utuh`, !!h && sidik(h.letak) === createHash('sha256').update(harus).digest('hex'));
};
const VID = /Video tersimpan di Galeri/, FOTO = /Foto tersimpan di Galeri/;
await coba('video, alamat langsung dicabut', 'video', 'Movies', VID, () => unduh(5000000, MP4, 1, 'video/mp4'), isi(5000000, MP4, 1));
await coba('video, jenis berkas dengan codecs', 'video', 'Movies', VID, () => unduh(700001, MP4, 2, 'video/mp4;codecs=avc1'), isi(700001, MP4, 2));
await coba('video tanpa keterangan jenis', 'video', 'Movies', VID, () => unduh(600002, MP4, 3, ''), isi(600002, MP4, 3));
await coba('foto, alamat tidak dicabut', 'images', 'Pictures', FOTO, () => unduh(400003, PNG, 4, 'image/png', false), isi(400003, PNG, 4));
await coba('foto dari data:', 'images', 'Pictures', FOTO, () => muse(`{const a=document.createElement('a');a.href='data:image/png;base64,${isi(3004, PNG, 5).toString('base64')}';a.download='x.png';document.body.append(a);a.click();a.remove()}1`), isi(3004, PNG, 5));

sh('logcat -c'); await unduh(3000005, MP4, 6, 'video/mp4'); await unduh(2000006, MP4, 7, 'video/mp4');
for (let i = 0; i < 40 && (pesan().match(/Video tersimpan/g) || []).length < 2; i++) await tidur(1);
const dua = galeri('video'); cek('dua video sekaligus tersimpan', [3000005, 2000006].every(n => dua.some(x => x.ukuran === n)), JSON.stringify(dua));

// Pindah akun saat masih menyimpan tidak boleh memutusnya.
sh('logcat -c'); await unduh(9000007, MP4, 8, 'video/mp4'); await js(DAFTAR, 'S.tambah();1');
cek('pindah akun saat menyimpan: tetap selesai', await tunggu(VID, 40) && galeri('video').some(x => x.ukuran === 9000007), pesan().slice(-400));
for (let i = 0; i < 30 && await muse('location.origin+document.readyState') !== 'https://muse.aicomplete'; i++) await tidur(1);

sh('logcat -c'); await muse(`{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([]));a.download='x';document.body.append(a);a.click()}1`);
cek('gagal: sebabnya disebutkan', await tunggu(/Gagal menyimpan: isi berkas kosong/), pesan().slice(-300));
const sampah = galeri('video').filter(x => x.tunda); cek('tidak ada sisa berkas setengah jadi', !sampah.length, JSON.stringify(sampah));

// Alamat https biasa tetap lewat pengunduh Android.
sh('logcat -c'); await muse(`{const a=document.createElement('a');a.href='/robots.txt';a.download='robots.txt';document.body.append(a);a.click()}1`);
cek('unduhan https tetap jalan', await tunggu(/Berkas tersimpan di folder Unduhan/, 60) && /robots/.test(sh('ls /sdcard/Download')), pesan().slice(-400));

// Catatan login: hanya berubah keadaan yang dicatat, tanpa isi login.
await muse('document.cookie="sugi_rahasia=JANGANBOCOR;path=/;secure";location.href="https://auth.meta.com/";1'); await tidur(8);
const r = await js(DAFTAR, 'S.riwayatLogin()'); cek('catatan login mencatat akun keluar', /"ke":"login"/.test(r) && !/JANGANBOCOR|sugi_rahasia/.test(r), r);
await js(DAFTAR, 'riwayatLogin();1'); cek('catatan login bisa dibaca', /ke halaman login/.test(await js(DAFTAR, 'document.getElementById("isi").textContent')));
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exitCode = gagal ? 1 : 0;
