'use strict';
const fs = require('node:fs'), path = require('node:path');
/** Semua catatan aplikasi dalam satu berkas. Ditulis ke berkas sementara dulu, jadi listrik padam tidak merusaknya. */
class Simpanan {
  constructor(folder) {
    this.f = path.join(folder, 'sugi.json');
    this.d = {};
    for (const f of [this.f, this.f + '.cadangan']) {
      try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); if (d && typeof d === 'object') { this.d = d; break; } } catch { /* coba cadangan */ }
    }
  }
  baca(k, bawaan) { return this.d[k] === undefined ? bawaan : this.d[k]; }
  tulis(k, v) {
    this.d[k] = v;
    const t = this.f + '.baru';
    fs.writeFileSync(t, JSON.stringify(this.d));
    try { fs.copyFileSync(this.f, this.f + '.cadangan'); } catch { /* belum ada */ }
    fs.renameSync(t, this.f);
  }
}
module.exports = Simpanan;
