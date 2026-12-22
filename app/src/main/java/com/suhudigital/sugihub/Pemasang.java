package com.suhudigital.sugihub;

import org.json.JSONObject;

/** Skrip kecil untuk mengisi kolom chat Muse. Tidak pernah menekan tombol kirim. */
final class Pemasang {
    private Pemasang() {}

    static String isi(String teks, boolean ganti) {
        return "(" + ISI + ")(" + JSONObject.quote(teks) + "," + ganti + ")";
    }

    static String paksa(String teks) { return "(" + PAKSA + ")(" + JSONObject.quote(teks) + ")"; }

    /** Mengembalikan jumlah huruf di kolom, tanpa spasi dan baris baru. */
    static final String CEK =
        "(function(){var e=window.__sugiKolom;if(!e||!e.isConnected)return -1;"
        + "return (e.value!==undefined?e.value:e.innerText).replace(/\\s/g,'').length})()";

    static int hitung(String t) { return t.replaceAll("[\\s\\u00a0\\ufeff]", "").length(); }

    private static final String ISI =
        "function(t,ganti){"
        + "function tampak(e){var r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>40&&r.height>10&&s.visibility!=='hidden'&&s.display!=='none'&&!e.disabled&&!e.readOnly}"
        + "var a=[].slice.call(document.querySelectorAll('textarea,[contenteditable]:not([contenteditable=false])'))"
        + ".filter(function(e){return tampak(e)&&!(e.parentElement&&e.parentElement.closest('[contenteditable]:not([contenteditable=false])'))});"
        + "if(!a.length)return 'TIDAK_ADA';"
        + "a.sort(function(x,y){return y.getBoundingClientRect().bottom-x.getBoundingClientRect().bottom});"
        + "var e=a[0],teksArea=e.tagName==='TEXTAREA';window.__sugiKolom=e;"
        + "if((teksArea?e.value:e.innerText).trim()&&!ganti)return 'ADA_ISI';"
        + "e.focus();"
        + "if(teksArea){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,t);"
        + "e.dispatchEvent(new Event('input',{bubbles:true}));return 'OK'}"
        + "var s=getSelection(),r=document.createRange();r.selectNodeContents(e);s.removeAllRanges();s.addRange(r);"
        + "var d=new DataTransfer();d.setData('text/plain',t);"
        + "var lanjut=e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));"
        + "if(lanjut)document.execCommand('insertText',false,t);return 'OK'}";

    private static final String PAKSA =
        "function(t){var e=window.__sugiKolom;if(!e||!e.isConnected||e.tagName==='TEXTAREA')return 'TIDAK';e.focus();"
        + "document.execCommand('selectAll');document.execCommand('insertText',false,t);return 'OK'}";
}
