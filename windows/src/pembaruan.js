'use strict';
const fs = require('node:fs'), path = require('node:path'), {createHash} = require('node:crypto'), {spawn} = require('node:child_process');
const {app, net} = require('electron');
const folder = () => path.join(app.getPath('userData'), 'pembaruan');
const alamat = n => `https://github.com/elhabsyihauto-ai/sugi-hub/releases/download/windows-v0.1.${n}/SugiParalel-Windows-v0.1.${n}.exe`;

/** Mengunduh pemasang lalu mencocokkan sidik jarinya. Mengembalikan letak berkasnya; melempar galat bila putus atau isinya tidak cocok. */
async function unduh({nomor, sha256}, maju) {
  if (!/^[a-f0-9]{64}$/.test(sha256 || '')) throw new Error('tanpa sidik jari');
  await fs.promises.mkdir(folder(), {recursive: true});
  const f = path.join(folder(), `SugiParalel-Windows-v0.1.${nomor}.exe`), batal = new AbortController();
  let jam; const hidup = () => { clearTimeout(jam); jam = setTimeout(() => batal.abort(), 60000); };
  hidup();
  const tulis = await fs.promises.open(f, 'w');
  try {
    const r = await net.fetch(alamat(nomor), {signal: batal.signal, cache: 'no-store'});
    if (r.status !== 200) throw new Error('HTTP ' + r.status);
    const total = +r.headers.get('content-length') || 0, h = createHash('sha256');
    let n = 0;
    for await (const b of r.body) { hidup(); h.update(b); await tulis.write(b); n += b.length; maju(total ? Math.min(100, Math.floor(n / total * 100)) : 0); }
    if (h.digest('hex') !== sha256) throw new Error('sidik jari tidak cocok');
  } catch (e) {
    await tulis.close(); await fs.promises.rm(f, {force: true});
    throw e;
  } finally { clearTimeout(jam); await tulis.close().catch(() => {}); }
  return f;
}
/** Pemasang mengganti versi lama, lalu membuka aplikasinya lagi. */
const pasang = f => new Promise((y, t) => { const p = spawn(f, ['--updated'], {detached: true, stdio: 'ignore'}); p.once('error', t); p.once('spawn', () => { p.unref(); y(); }); });
const bersihkan = () => fs.promises.rm(folder(), {recursive: true, force: true}).catch(() => {});
module.exports = {unduh, pasang, bersihkan, alamat};
