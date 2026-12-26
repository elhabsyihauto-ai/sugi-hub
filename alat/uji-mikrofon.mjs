// Memeriksa izin mikrofon: kapan diminta, untuk siapa, dan apa yang terjadi bila ditolak.
import {pasang, PKG, adb, sh, tidur, layar, buka, rumah, layanan, gagal, cek, js, DAFTAR, MUSE, diAkun} from './bantu.mjs';
const RA = 'android.permission.RECORD_AUDIO', SISTEM = /permissioncontroller/;
const muse = k => js(MUSE, k, true);
const minta = (apa, cocok = MUSE) => js(cocok, `window.hasil='menunggu';navigator.mediaDevices.getUserMedia(${apa}).then(s=>{window.arus=s;window.hasil='boleh '+s.getTracks().map(t=>t.kind+' '+t.readyState)}).catch(e=>{window.hasil=e.name});1`, true);
const hasil = async (cocok = MUSE) => { let h; for (let i = 0; i < 8; i++) { h = await js(cocok, 'window.hasil', true); if (h !== 'menunggu') break; await tidur(1); } return h; };
const tunggu = async r => { let l = ''; for (let i = 0; i < 8; i++) { l = layar(); if (r.test(l)) return l; await tidur(1); } return ''; };
const ketuk = async r => {
  const n = (await tunggu(r)).split('<node').find(x => r.test(x)), m = n && n.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (!m) return false; sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); await tidur(1.5); return true;
};
const berizin = () => new RegExp(RA + ': granted=true').test(sh(`dumpsys package ${PKG}`));

try { adb('uninstall', PKG); } catch { /* belum terpasang */ }
sh('logcat -c'); pasang(process.argv[2]);
buka();
let siap; for (let i = 0; i < 30 && !siap; i++) { siap = await js(DAFTAR, 'typeof S==="object"&&document.readyState==="complete"&&/"didukung":true/.test(S.data())'); await tidur(1); }
cek('aplikasi siap', siap === true); await js(DAFTAR, 'S.tambah()');
cek('akun 1 terbuka tanpa pertanyaan izin', await diAkun() && !SISTEM.test(layar()) && !berizin());
await muse('location.href'); await tidur(5); await muse('window.akun=1');

await minta('{video:true}'); let h = await hasil(); cek('kamera ditolak tanpa bertanya', h === 'NotAllowedError' && !SISTEM.test(layar()), h);
await minta('{audio:true,video:true}'); h = await hasil(); cek('kamera + mikrofon ditolak', h === 'NotAllowedError' && !SISTEM.test(layar()), h);

await minta('{audio:true}'); cek('izin Android ditanyakan saat mikrofon dipakai', !!(await tunggu(SISTEM)));
cek('penahan tidak menyala karena jendela izin', !layanan());
cek('ketuk Tolak', await ketuk(/permission_deny/)); h = await hasil();
cek('ditolak: Muse diberi tahu, petunjuk tampil', h === 'NotAllowedError' && /Mikrofon belum diizinkan/.test(layar()) && /tekan lagi tombol mikrofon/.test(layar()), h);
await ketuk(/text="MENGERTI"|text="Mengerti"/i);
await minta('{audio:true}'); await ketuk(/permission_deny/); h = await hasil();
cek('ditolak kedua kali: ada tombol Buka Pengaturan', /Buka Pengaturan/i.test(layar()), h); await ketuk(/text="Nanti"/i);
await minta('{audio:true}'); h = await hasil(); cek('ditolak permanen: petunjuk tetap tampil', h === 'NotAllowedError' && /Buka Pengaturan/i.test(await tunggu(/Buka Pengaturan/i)), h);
cek('tombol membuka Pengaturan', await ketuk(/resource-id="android:id\/button1"/) && !!(await tunggu(/package="com.android.settings"/))); buka(); await tidur(2);

sh(`pm clear-permission-flags ${PKG} ${RA} user-set user-fixed`);
await minta('{audio:true}'); cek('ketuk Izinkan', await ketuk(/permission_allow_foreground_only_button/)); h = await hasil();
cek('diizinkan: permintaan yang sama langsung jalan', h === 'boleh audio live' && berizin(), h);

await js(DAFTAR, 'S.tambah()'); await tidur(8);
cek('akun 2 terbuka', await muse('window.akun') === undefined && await muse('location.host') === 'muse.ai');
await muse('window.akun=2'); await minta('{audio:true}'); h = await hasil(); cek('akun 2: mikrofon jalan tanpa bertanya lagi', h === 'boleh audio live' && !SISTEM.test(layar()), h);
await js(DAFTAR, 'S.buka(JSON.parse(JSON.parse(S.data()).akun)[0].id)'); await tidur(2);
await tidur(6); cek('kembali ke akun 1: rekaman tadi sudah hilang bersama halamannya', await muse('typeof window.arus+" "+location.host') === 'undefined muse.ai');
await minta('{audio:true}'); h = await hasil(); cek('akun 1: mikrofon jalan lagi', h === 'boleh audio live', h);
// Android boleh menunda onStop beberapa detik, jadi tunggu sampai aplikasi benar-benar berhenti terlihat.
const keadaan = () => (sh(`dumpsys activity activities | grep -A40 "ActivityRecord.*${PKG}" | grep -m1 -o "state=[A-Z]*" || true`) || '?');
await muse('window.berhentiPada=0;arus.getTracks()[0].addEventListener("ended",()=>{window.berhentiPada=Date.now()});window.mulaiPada=Date.now()');
rumah(); let k = '', d = 0; for (; d < 15; d++) { await tidur(1); k = keadaan(); if (/STOPPED/.test(k)) break; }
await tidur(2); buka(); await tidur(3);
h = await muse('JSON.stringify([window.akun,arus.getTracks()[0].readyState,berhentiPada&&berhentiPada-mulaiPada])');
cek('keluar aplikasi: rekaman berhenti', /ended/.test(h || ''), `${h} ${k} ${d + 1}s`);

const LAIN = /facebook\.com/;
await muse('location.href="https://www.facebook.com/robots.txt"'); await tidur(4);
await minta('{audio:true}', LAIN); h = await hasil(LAIN); cek('situs lain ditolak walau izin Android ada', h === 'NotAllowedError', h + ' ' + await js(LAIN, 'location.href+" "+isSecureContext', true));
if (gagal) console.log(layar().replace(/<node/g,'\n').split('\n').map(x=>(x.match(/text="[^"]+"|package="[^"]+"/g)||[]).join(' ')).slice(0,25).join('\n'));
const crash = adb('logcat', '-d').split('\n').filter(l => /FATAL EXCEPTION: (?!UiAutomation)|ANR in com\.suhu/.test(l)); cek('tidak ada crash', !crash.length, crash.join('\n'));
if (gagal) { console.log(adb('logcat', '-d', '-t', '300', '*:E').slice(-4000)); process.exit(1); }
process.exit(0);
