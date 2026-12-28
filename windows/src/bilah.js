'use strict';
const i = x => document.getElementById(x);
let alamat = '', jeda;
Bilah.saat('tab', l => {
  i('tab').replaceChildren(...l.map(a => { const b = document.createElement('button'); b.textContent = a.nama + (a.kuota ? ' ⏳' : ''); b.dataset.id = a.id; b.setAttribute('aria-current', a.ini); return b; }));
  i('tab').querySelector('[aria-current=true]')?.scrollIntoView({inline: 'nearest'});
});
const tampil = () => { i('info').className = ''; i('info').textContent = alamat; };
Bilah.saat('alamat', t => { alamat = t; if (!i('info').className) tampil(); });
Bilah.saat('pesan', t => { i('info').className = 'p'; i('info').textContent = t; clearTimeout(jeda); jeda = setTimeout(tampil, 8000); });
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) Bilah.kirim(b.dataset.id ? 'buka' : b.dataset.a, b.dataset.id); });
Bilah.kirim('siap');
