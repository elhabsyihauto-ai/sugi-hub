// Pembantu uji: menggerakkan aplikasi lewat adb dan alat pengembang WebView.
import {execFileSync} from 'node:child_process';
export const PKG = 'com.suhudigital.sugihub.uji', AKT = `${PKG}/com.suhudigital.sugihub.MainActivity`;
const jalan = a => execFileSync('adb', a, {encoding: 'utf8', maxBuffer: 5e7});
/** Sambungan adb kadang terputus sesaat saat Android virtual sibuk: tunggu lalu ulangi, dan catat supaya terlihat. */
export const adb = (...a) => {
  for (let i = 0; ; i++) {
    try { return jalan(a); } catch (e) {
      if (i > 3 || !/error: (closed|device offline|device still)|no devices/i.test(String(e.stderr))) throw e;
      console.log('  sambungan adb terputus, diulang:', a.join(' ').slice(0, 80));
      execFileSync('sleep', ['3']); try { execFileSync('timeout', ['60', 'adb', 'wait-for-device']); } catch { console.log('GAGAL Android virtual mati, bukan aplikasinya'); process.exit(3); }
      try { console.log('  lama menyala (detik):', jalan(['shell', 'cat /proc/uptime']).trim()); } catch { /* dicoba lagi */ }
    }
  }
};
/** Memasang aplikasi dalam keadaan sudah memasukkan kode member. Hanya bisa di versi uji. */
export const pasang = apk => {
  adb('install', apk);
  sh(`run-as ${PKG} mkdir -p shared_prefs`);
  execFileSync('adb', ['shell', `run-as ${PKG} sh -c "cat > shared_prefs/kunci.xml"`], {input: `<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map><string name="kode">UJI</string><long name="waktu" value="${Date.now()}" /></map>\n`});
};
export const sh = c => adb('shell', c).trim();
export const tidur = d => new Promise(r => setTimeout(r, d * 1000));
export const pid = () => { try { return sh(`pidof ${PKG}`); } catch { return ''; } };
export const layar = () => { try { return adb('exec-out', 'uiautomator', 'dump', '/dev/tty'); } catch { return ''; } };
export const buka = () => sh(`am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ${AKT}`);
export const rumah = () => sh('input keyevent HOME');
export const layanan = () => sh(`dumpsys activity services ${PKG}`).includes('isForeground=true');
export let gagal = 0;
export const cek = (n, ok, info = '') => { console.log(`${ok ? 'OK   ' : 'GAGAL'} ${n} ${info}`); if (!ok) gagal++; };

/** Menjalankan kode di halaman lewat alat pengembang (hanya ada di versi uji). */
export async function js(cocok, kode, tampak = false) {
  let salah;
  for (let i = 0; i < 20; i++) {
    try {
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid()}`);
      const h = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => cocok.test(x.url) && (!tampak || /"visible":true/.test(x.description)));
      if (h) return await new Promise((ya, tidak) => {
        const w = new WebSocket(h.webSocketDebuggerUrl); setTimeout(() => tidak(new Error('lama')), 8000);
        w.onerror = () => tidak(new Error('ws'));
        w.onopen = () => w.send(JSON.stringify({id: 1, method: 'Runtime.evaluate', params: {expression: kode, returnByValue: true, userGesture: true}}));
        w.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { w.close(); if (d.result.exceptionDetails) console.log('  salah di halaman:', d.result.exceptionDetails.exception?.description?.slice(0, 160)); ya(d.result.result.value); } };
      });
    } catch (e) { salah = e; }
    await tidur(1);
  }
  if (salah) console.log('  alat pengembang:', String(salah).slice(0, 200));
  return undefined;
}
export const DAFTAR = /appassets/, MUSE = /muse\.ai/;
export const diAkun = async () => { for (let i = 0; i < 10; i++) { if (/Muat ulang/.test(layar())) return true; await tidur(1); } return false; };
