'use strict';
/** Pengisi kolom chat Muse, sama dengan Pemasang.java di versi Android. Tidak pernah menekan tombol kirim. */
function ISI(t, ganti) {
  function tampak(e) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 40 && r.height > 10 && s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled && !e.readOnly; }
  const a = [...document.querySelectorAll('textarea,[contenteditable]:not([contenteditable=false])')]
    .filter(e => tampak(e) && !(e.parentElement && e.parentElement.closest('[contenteditable]:not([contenteditable=false])')));
  if (!a.length) return 'TIDAK_ADA';
  a.sort((x, y) => y.getBoundingClientRect().bottom - x.getBoundingClientRect().bottom);
  const e = a[0], teksArea = e.tagName === 'TEXTAREA';
  window.__sugiKolom = e;
  if ((teksArea ? e.value : e.innerText).trim() && !ganti) return 'ADA_ISI';
  e.focus();
  if (teksArea) {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(e, t);
    e.dispatchEvent(new Event('input', {bubbles: true}));
    return 'OK';
  }
  const s = getSelection(), r = document.createRange();
  r.selectNodeContents(e); s.removeAllRanges(); s.addRange(r);
  const d = new DataTransfer(); d.setData('text/plain', t);
  if (e.dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true, cancelable: true}))) document.execCommand('insertText', false, t);
  return 'OK';
}
function PAKSA(t) {
  const e = window.__sugiKolom;
  if (!e || !e.isConnected || e.tagName === 'TEXTAREA') return 'TIDAK';
  e.focus(); document.execCommand('selectAll'); document.execCommand('insertText', false, t);
  return 'OK';
}
function CEK() { const e = window.__sugiKolom; return !e || !e.isConnected ? -1 : (e.value !== undefined ? e.value : e.innerText).replace(/\s/g, '').length; }
const panggil = (f, ...a) => `(${f})(${a.map(x => JSON.stringify(x)).join(',')})`;
module.exports = {isi: (t, ganti) => panggil(ISI, t, !!ganti), paksa: t => panggil(PAKSA, t), cek: panggil(CEK), hitung: t => t.replace(/\s/g, '').length};
