package com.suhudigital.sugihub;

import android.Manifest;
import android.app.DownloadManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.WebView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.HashSet;
import java.util.UUID;
import org.json.JSONObject;

/** Menyimpan foto dan video dari Muse ke folder Unduhan. */
final class Unduhan {
    private final MainActivity m;
    private String token;
    private WebView asal;
    private OutputStream keluar;
    private Uri tujuan;

    Unduhan(MainActivity m) { this.m = m; }

    void siapkan(WebView w) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(w, "SugiUnduh",
            new HashSet<>(Arrays.asList("https://muse.ai", "https://*.muse.ai")),
            (view, pesan, asal, utama, balas) -> {
                if (utama && terima(pesan.getData())) balas.postMessage("lanjut");
            });
    }

    void mulai(WebView w, CookieManager kuki, String url, String agen, String sifat, String mime) {
        if (Build.VERSION.SDK_INT < 29 && m.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            m.requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 8);
            m.pesan("Izinkan penyimpanan, lalu ulangi unduhannya.");
            return;
        }
        String nama = URLUtil.guessFileName(url, sifat, mime);
        if (url.startsWith("blob:") || url.startsWith("data:")) {
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) { m.pesan("Unduhan ini belum didukung. Perbarui Android System WebView."); return; }
            tutup(false);
            token = UUID.randomUUID().toString();
            this.asal = w;
            if (url.startsWith("blob:")) nama = "muse-" + System.currentTimeMillis();
            m.pesan("Menyimpan berkas…");
            w.evaluateJavascript("(" + KIRIM + ")(" + JSONObject.quote(url) + "," + JSONObject.quote(token) + "," + JSONObject.quote(nama) + ")", null);
            return;
        }
        if (!url.startsWith("https://")) return;
        try {
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
            String k = kuki.getCookie(url);
            if (k != null) r.addRequestHeader("Cookie", k);
            r.addRequestHeader("User-Agent", agen);
            r.setMimeType(mime);
            r.setTitle(nama);
            r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, nama);
            ((DownloadManager) m.getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(r);
            m.pesan("Mengunduh ke folder Unduhan.");
        } catch (RuntimeException e) {
            m.pesan("Unduhan gagal dimulai.");
        }
    }

    private boolean terima(String isi) {
        try {
            JSONObject o = new JSONObject(isi);
            if (token == null || !token.equals(o.optString("token"))) return false;
            switch (o.getString("jenis")) {
                case "buka": buka(o.getString("nama"), o.optString("mime")); return true;
                case "isi": keluar.write(Base64.decode(o.getString("data"), Base64.DEFAULT)); return true;
                case "selesai": tutup(true); m.pesan("Tersimpan di folder Unduhan."); return false;
                default: throw new IOException();
            }
        } catch (Exception e) {
            tutup(false);
            m.pesan("Berkas gagal disimpan. Coba lagi.");
            return false;
        }
    }

    private void buka(String nama, String mime) throws IOException {
        if (mime.isEmpty()) mime = "application/octet-stream";
        String akhiran = android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(mime.split(";")[0]);
        if (akhiran != null && !nama.contains(".")) nama += "." + akhiran;
        nama = nama.replaceAll("[\\\\/:*?\"<>|]", "-");
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nama);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            tujuan = m.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (tujuan == null) throw new IOException();
            keluar = m.getContentResolver().openOutputStream(tujuan);
        } else {
            keluar = new FileOutputStream(new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), nama));
        }
    }

    /** Halaman ini masih mengirim berkas ke folder Unduhan. */
    boolean sibuk(WebView w) { return token != null && w == asal; }

    private void tutup(boolean berhasil) {
        if (asal != null) asal.post(m::lepasLain);
        token = null;
        asal = null;
        try { if (keluar != null) keluar.close(); } catch (IOException e) { berhasil = false; }
        keluar = null;
        if (tujuan != null) {
            if (berhasil) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                m.getContentResolver().update(tujuan, v, null, null);
            } else m.getContentResolver().delete(tujuan, null, null);
        }
        tujuan = null;
    }

    private static final String KIRIM =
        "async function(url,token,nama){var k=function(o){o.token=token;return JSON.stringify(o)};"
        + "var kirim=function(o){return new Promise(function(ya){SugiUnduh.onmessage=ya;SugiUnduh.postMessage(k(o))})};"
        + "try{var b=await (await fetch(url)).blob();await kirim({jenis:'buka',nama:nama,mime:b.type});"
        + "for(var i=0;i<b.size;i+=393216){var d=await new Promise(function(ya,tidak){var f=new FileReader();f.onload=function(){ya(f.result.split(',')[1]||'')};f.onerror=tidak;f.readAsDataURL(b.slice(i,i+393216))});"
        + "await kirim({jenis:'isi',data:d})}SugiUnduh.postMessage(k({jenis:'selesai'}))}"
        + "catch(e){SugiUnduh.postMessage(k({jenis:'gagal'}))}}";
}
