// Kode member: tanpa kode tidak ada yang terbuka, kode salah ditolak, gangguan internet tidak mengunci, kode yang dihapus admin mengunci lagi.
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {PKG, adb, sh, tidur, pid, layar, buka, rumah, gagal, cek, js, DAFTAR} from './bantu.mjs';
const potret = n => {
  const png = execFileSync('adb', ['exec-out', 'screencap', '-p'], {maxBuffer: 5e7});
  const b = execFileSync('python3', ['-c', 'import sys,io,base64\nfrom PIL import Image\nm=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB");m.thumbnail((540,1300));o=io.BytesIO();m.save(o,"WEBP",quality=70);print(base64.b64encode(o.getvalue()).decode())'], {input: png, encoding: 'utf8'}).trim();
  b.match(/.{1,3000}/g).forEach((p, i) => console.log(`GAMBAR ${n} ${i} ${p}`));
};
// Server tiruan dengan jawaban yang sama seperti server asli: [] untuk kode yang tidak ada.
let sah = ['SUGI-AB12-CD34'], rusak = false; const minta = [];
createServer((q, r) => { let t = ''; q.on('data', x => t += x); q.on('end', () => {
  minta.push({alamat: q.method + ' ' + q.url, kunci: q.headers.apikey, isi: t});
  if (rusak) { r.writeHead(503); return r.end('{}'); }
  r.writeHead(200, {'Content-Type': 'application/json'}); r.end(JSON.stringify(sah.includes(JSON.parse(t).k) ? [{pesan: '', video: '', file: ''}] : []));
}); }).listen(8787);
try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
sh('logcat -c'); adb('install', process.argv[2]); adb('reverse', 'tcp:8787', 'tcp:8787');
const siap = async () => { for (let i = 0; i < 40; i++) { if (await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"')) return true; await tidur(1); } return false; };
const terlihat = () => js(DAFTAR, '["pintu","awal","flow","gpt","claude","tema","skill","kabar","kunci"].filter(x=>!$(x).hidden).join()');
const isi = async k => { await js(DAFTAR, `$("kode").value=${JSON.stringify(k)};$("bukaKunci").click();1`); for (let i = 0; i < 25 && await js(DAFTAR, '$("bukaKunci").disabled'); i++) await tidur(1); return js(DAFTAR, '$("salahKode").textContent'); };
const matikan = async () => { rumah(); for (let i = 0; i < 20 && pid(); i++) { await tidur(1); sh(`am kill ${PKG}`); } return !pid(); };
// Muse yang terbuka menahan aplikasi tetap hidup, jadi di sini perlu ditutup paksa supaya berkas yang diubah terbaca.
const paksaTutup = () => sh(`am force-stop ${PKG}`);
const tuakan = () => sh(`run-as ${PKG} sh -c "sed -i 's#name=.waktu. value=.[0-9]*.#name=\\"waktu\\" value=\\"1000\\"#' shared_prefs/kunci.xml"`);

buka(); cek('aplikasi siap', await siap()); await tidur(2);
cek('awal: hanya layar kode', await terlihat() === 'kunci', await terlihat()); potret('kunci');
await js(DAFTAR, 'keAwal();1'); cek('layar akun tidak bisa ditembus', await terlihat() === 'kunci');
await js(DAFTAR, 'keKabar("pintu");1'); cek('layar kabar tidak bisa ditembus', await terlihat() === 'kunci');
sh('input keyevent BACK'); await tidur(1); buka(); await tidur(1); cek('tombol kembali tidak membuka kunci', await terlihat() === 'kunci');
let p = await isi('SUGI-SALAH'); cek('kode salah ditolak', /tidak ditemukan/.test(p) && await terlihat() === 'kunci', p); potret('kodesalah');
rusak = true; p = await isi('SUGI-AB12-CD34'); cek('server terganggu: diberi tahu, bukan dianggap salah', /belum bisa diperiksa/.test(p) && await terlihat() === 'kunci', p); rusak = false;
p = await isi(' sugi-ab12-cd34 '); await tidur(1); cek('kode benar, huruf kecil dan spasi dimaafkan', await terlihat() === 'pintu', p); potret('terbuka');
const a = minta.at(-1); cek('permintaan sesuai server asli', a.alamat === 'POST /rest/v1/rpc/cek_kode' && a.kunci === 'kunci-uji' && a.isi === '{"k":"SUGI-AB12-CD34"}', JSON.stringify(a));

const n = minta.length;
cek('aplikasi tertutup', await matikan()); buka(); await siap(); await tidur(3);
cek('dibuka lagi: tidak ditanya lagi', await terlihat() === 'pintu' && minta.length === n, `${minta.length - n} permintaan`);
await js(DAFTAR, 'S.tambah();1'); await tidur(3); await js(DAFTAR, 'segar();1'); cek('akun Muse contoh ada', await js(DAFTAR, 'D.akun.length') === 1);
paksaTutup(); tuakan(); rusak = true; buka(); await siap(); await tidur(5);
cek('pemeriksaan berkala saat server terganggu: tetap terbuka', minta.length > n && await js(DAFTAR, 'S.terkunci()') === false, `${minta.length - n} permintaan`); rusak = false;
paksaTutup(); tuakan(); const m = minta.length; sah = []; buka(); await siap(); await tidur(5); cek('kode diperiksa ulang ke server', minta.length > m, `${minta.length - m} permintaan`);
cek('kode dihapus admin: terkunci lagi', await terlihat() === 'kunci', await terlihat());
cek('Muse ikut tertutup', !/muse\.ai/.test(layar()) && /Masukkan kode member/.test(layar()));
sah = ['SUGI-BARU-0001']; p = await isi('SUGI-BARU-0001'); await tidur(1); cek('kode baru membuka lagi', await terlihat() === 'pintu', p);
cek('akun di HP tetap ada', await js(DAFTAR, 'D.akun.length') === 1);
cek('tidak ada crash', !sh('logcat -d -b crash || true').includes(`Process: ${PKG}`));
process.exit(gagal ? 1 : 0);
