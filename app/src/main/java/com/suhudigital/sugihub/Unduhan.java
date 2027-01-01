package com.suhudigital.sugihub;

import android.Manifest;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.MimeTypeMap;
import android.webkit.URLUtil;
import android.webkit.WebView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONObject;

/** Menyimpan video ke Movies dan foto ke Pictures supaya tampil di Galeri. Berkas jenis lain ke folder Unduhan. */
final class Unduhan {
    private static final int VIDEO = 0, FOTO = 1, LAIN = 2;
    /** Halaman yang tidak mengirim apa pun selama ini dianggap sudah tertutup. */
    private static final long BATAS_DIAM = 60_000;
    private static final Set<String> SITUS = new HashSet<>(Arrays.asList("https://muse.ai", "https://*.muse.ai"));

    private final MainActivity m;
    private final Handler utas = new Handler(Looper.getMainLooper());
    /** Berkas yang sedang dikirim halaman, menurut tandanya. Boleh beberapa sekaligus. */
    private final Map<String, Kiriman> kiriman = new HashMap<>();
    /** Unduhan yang menunggu jawaban izin penyimpanan (hanya Android 9 ke bawah). */
    private final List<Runnable> menunggu = new ArrayList<>();
    private final Map<Long, Integer> antre = new HashMap<>();
    private final BroadcastReceiver selesai = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { periksaAntrean(i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1)); }
    };

    Unduhan(MainActivity m) {
        this.m = m;
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) m.registerReceiver(selesai, f, Context.RECEIVER_EXPORTED); else m.registerReceiver(selesai, f);
    }

    void tutup() {
        m.unregisterReceiver(selesai);
        utas.removeCallbacksAndMessages(null);
        for (Kiriman k : new ArrayList<>(kiriman.values())) k.buang();
        kiriman.clear();
    }

    void siapkan(WebView w) {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) WebViewCompat.addDocumentStartJavaScript(w, PEGANG, SITUS);
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(w, "SugiUnduh", SITUS, (view, pesan, asal, utama, balas) -> {
            String tanda = utama ? terima(view, pesan.getData()) : null;
            if (tanda != null) balas.postMessage(tanda);
        });
    }

    void mulai(WebView w, CookieManager kuki, String url, String agen, String sifat, String mime) {
        if (Build.VERSION.SDK_INT < 29 && m.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            menunggu.add(() -> mulai(w, kuki, url, agen, sifat, mime));
            if (menunggu.size() == 1) m.requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 8);
            return;
        }
        if (url.startsWith("data:")) { simpanData(url); return; }
        if (url.startsWith("blob:")) { mintaIsi(w, url, mime); return; }
        if (!url.startsWith("https://")) { m.pesan("Gagal mengunduh: alamat berkasnya tidak didukung."); return; }
        lewatAndroid(kuki, url, agen, sifat, mime);
    }

    /** Dipanggil setelah pengguna menjawab izin penyimpanan. Unduhannya langsung dilanjutkan. */
    void izinDijawab(boolean ya) {
        List<Runnable> l = new ArrayList<>(menunggu);
        menunggu.clear();
        if (ya) for (Runnable r : l) r.run();
        else if (!l.isEmpty()) m.pesan("Gagal menyimpan: izin penyimpanan belum diberikan. Unduh lagi, lalu pilih Izinkan.");
    }

    // ---------- Plugin Sugi Studio: diambil dari server memakai kode member ----------

    void simpanPlugin(String nama) {
        if (Build.VERSION.SDK_INT < 29 && m.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            menunggu.add(() -> simpanPlugin(nama));
            if (menunggu.size() == 1) m.requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 8);
            return;
        }
        new Thread(() -> {
            Kiriman k = new Kiriman(null, "application/zip");
            k.nama = nama.equals("gpt") ? "sugi-gpt.zip" : "Sugi-claude-video.zip";
            int r;
            try {
                byte[] b = Kunci.plugin(m.getApplicationContext(), nama);
                if (b != null) {
                    // Berkas lama yang pernah disimpan aplikasi ini diganti, supaya tidak ada dua yang membingungkan.
                    if (Build.VERSION.SDK_INT >= 29) m.getContentResolver().delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI, MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[]{k.nama});
                    k.tulis(b);
                    k.jadikan();
                }
                r = b == null ? 0 : 1;
            } catch (Exception e) {
                android.util.Log.e("SugiParalel", "Plugin gagal", e);
                k.buang();
                r = -1;
            }
            final int hasil = r;
            utas.post(() -> { if (!m.isDestroyed()) m.js("hasilPlugin(" + hasil + ")"); });
        }).start();
    }

    // ---------- Alamat https: dikerjakan pengunduh bawaan Android ----------

    private DownloadManager pengunduh() { return (DownloadManager) m.getSystemService(Context.DOWNLOAD_SERVICE); }

    private void lewatAndroid(CookieManager kuki, String url, String agen, String sifat, String mime) {
        String nama = URLUtil.guessFileName(url, sifat, mime);
        String jenisBerkas = rapikan(mime);
        if (jenis(jenisBerkas) == LAIN) {
            int t = nama.lastIndexOf('.');
            String dariNama = t < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(nama.substring(t + 1).toLowerCase(java.util.Locale.ROOT));
            if (dariNama != null && jenis(dariNama) != LAIN) jenisBerkas = dariNama;
        }
        int j = jenis(jenisBerkas);
        try {
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
            String k = kuki.getCookie(url);
            if (k != null) r.addRequestHeader("Cookie", k);
            r.addRequestHeader("User-Agent", agen);
            if (!jenisBerkas.isEmpty()) r.setMimeType(jenisBerkas);
            r.setTitle(nama);
            r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            if (Build.VERSION.SDK_INT < 29) r.allowScanningByMediaScanner();
            r.setDestinationInExternalPublicDir(folder(j), nama);
            antre.put(pengunduh().enqueue(r), j);
            m.pesan("Mengunduh " + sebutan(j) + "…");
        } catch (RuntimeException e) {
            gagal(e);
        }
    }

    private void periksaAntrean(long id) {
        Integer j = antre.remove(id);
        if (j == null) return;
        try (Cursor c = pengunduh().query(new DownloadManager.Query().setFilterById(id))) {
            if (c == null || !c.moveToFirst()) return; // dibatalkan pengguna dari notifikasi
            int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            int sebab = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
            if (status == DownloadManager.STATUS_SUCCESSFUL) berhasil(j);
            else if (sebab == DownloadManager.ERROR_INSUFFICIENT_SPACE) m.pesan(PENUH);
            else m.pesan("Gagal mengunduh (kode " + sebab + "). Periksa internet, lalu coba lagi.");
        } catch (RuntimeException e) { gagal(e); }
    }

    // ---------- Alamat data: isinya sudah ada di alamat itu sendiri ----------

    private void simpanData(String url) {
        new Thread(() -> {
            Kiriman k = new Kiriman(null, "");
            try {
                int koma = url.indexOf(',');
                if (koma < 0) throw new IOException("isi berkas kosong");
                String kepala = url.substring(5, koma), isi = url.substring(koma + 1);
                k.mime = rapikan(kepala);
                byte[] b = kepala.endsWith(";base64") ? Base64.decode(Uri.decode(isi), Base64.DEFAULT) : Uri.decode(isi).getBytes(java.nio.charset.StandardCharsets.UTF_8);
                k.tulis(b);
                k.jadikan();
                berhasil(k.jenis);
            } catch (Exception e) {
                k.buang();
                gagal(e);
            }
        }).start();
    }

    // ---------- Alamat blob: isinya hanya ada di memori halaman, jadi dikirim sepotong demi sepotong ----------

    private void mintaIsi(WebView w, String url, String mime) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) { m.pesan("Unduhan ini belum didukung. Perbarui Android System WebView."); return; }
        String tanda = UUID.randomUUID().toString();
        Kiriman k = new Kiriman(w, rapikan(mime));
        kiriman.put(tanda, k);
        tungguKabar(tanda, k);
        m.pesan("Menyimpan berkas…");
        w.evaluateJavascript("(" + KIRIM + ")(" + JSONObject.quote(url) + "," + JSONObject.quote(tanda) + ")", null);
    }

    private void tungguKabar(String tanda, Kiriman k) {
        utas.removeCallbacksAndMessages(k);
        utas.postAtTime(() -> akhiri(tanda, new IOException("halaman Muse tidak menjawab. Muat ulang, lalu coba lagi")), k, android.os.SystemClock.uptimeMillis() + BATAS_DIAM);
    }

    /** Mengembalikan tandanya bila halaman boleh mengirim potongan berikutnya. */
    private String terima(WebView dari, String isi) {
        String tanda;
        JSONObject o;
        try { o = new JSONObject(isi); tanda = o.optString("tanda"); } catch (JSONException | NullPointerException e) { return null; }
        Kiriman k = kiriman.get(tanda);
        if (k == null || k.asal != dari) return null;
        try {
            switch (o.getString("jenis")) {
                case "buka":
                    String t = rapikan(o.optString("mime"));
                    if (!t.isEmpty()) k.mime = t;
                    break;
                case "isi": k.tulis(Base64.decode(o.getString("data"), Base64.DEFAULT)); break;
                case "selesai":
                    k.jadikan();
                    lupakan(tanda, k);
                    berhasil(k.jenis);
                    return null;
                default: throw new IOException(o.optString("sebab"));
            }
            tungguKabar(tanda, k);
            return tanda;
        } catch (Exception e) {
            akhiri(tanda, e);
            return null;
        }
    }

    private void akhiri(String tanda, Exception e) {
        Kiriman k = kiriman.get(tanda);
        if (k == null) return;
        k.buang();
        lupakan(tanda, k);
        gagal(e);
    }

    private void lupakan(String tanda, Kiriman k) {
        kiriman.remove(tanda);
        utas.removeCallbacksAndMessages(k);
        utas.post(m::lepasLain);
    }

    /** Halaman ini masih mengirim berkas. */
    boolean sibuk(WebView w) {
        for (Kiriman k : kiriman.values()) if (k.asal == w) return true;
        return false;
    }

    /** Halamannya sudah ditutup, jadi sisa berkasnya tidak akan datang. */
    void ditutup(WebView w) {
        for (Map.Entry<String, Kiriman> e : new ArrayList<>(kiriman.entrySet()))
            if (e.getValue().asal == w) akhiri(e.getKey(), new IOException("halaman Muse tertutup sebelum selesai"));
    }

    // ---------- Pesan ----------

    private static final String PENUH = "Gagal menyimpan: penyimpanan HP penuh.";

    private void berhasil(int j) { m.pesan(j == VIDEO ? "Video tersimpan di Galeri." : j == FOTO ? "Foto tersimpan di Galeri." : "Berkas tersimpan di folder Unduhan."); }

    private void gagal(Exception e) {
        android.util.Log.e("SugiParalel", "Unduhan gagal", e);
        String s = String.valueOf(e.getMessage());
        if (s.contains("ENOSPC")) { m.pesan(PENUH); return; }
        m.pesan("Gagal menyimpan: " + (e.getMessage() == null || s.isEmpty() ? e.getClass().getSimpleName() : s.length() > 120 ? s.substring(0, 120) : s));
    }

    // ---------- Jenis dan tempat ----------

    private static String rapikan(String mime) { return mime == null ? "" : mime.split("[;,]")[0].trim().toLowerCase(java.util.Locale.ROOT); }
    private static int jenis(String mime) { return mime.startsWith("video/") ? VIDEO : mime.startsWith("image/") ? FOTO : LAIN; }
    private static String folder(int j) { return j == VIDEO ? Environment.DIRECTORY_MOVIES : j == FOTO ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS; }
    private static String sebutan(int j) { return j == VIDEO ? "video" : j == FOTO ? "foto" : "berkas"; }

    /** Mengenali foto dan video dari isi awalnya, untuk berkas yang jenisnya tidak disebutkan halaman. */
    static String tebak(byte[] b) {
        if (b.length < 12) return "";
        String s = new String(b, 0, 12, java.nio.charset.StandardCharsets.ISO_8859_1);
        if (s.startsWith("ftyp", 4)) return s.startsWith("avif", 8) ? "image/avif" : s.startsWith("heic", 8) || s.startsWith("mif1", 8) ? "image/heic" : "video/mp4";
        if (s.startsWith("\u001aE\u00df\u00a3")) return "video/webm";
        if (s.startsWith("\u0089PNG")) return "image/png";
        if (s.startsWith("\u00ff\u00d8\u00ff")) return "image/jpeg";
        if (s.startsWith("GIF8")) return "image/gif";
        if (s.startsWith("RIFF") && s.startsWith("WEBP", 8)) return "image/webp";
        return "";
    }

    /** Satu berkas yang sedang ditulis. Tempatnya baru dibuat saat potongan pertama datang, setelah jenisnya diketahui. */
    private final class Kiriman {
        final WebView asal;
        String mime;
        int jenis = LAIN;
        /** Diisi bila nama berkasnya sudah ditentukan. */
        String nama;
        private OutputStream keluar;
        private Uri tujuan;
        private File berkas;

        Kiriman(WebView asal, String mime) { this.asal = asal; this.mime = mime; }

        void tulis(byte[] b) throws IOException {
            if (keluar == null) buka(b);
            keluar.write(b);
        }

        private void buka(byte[] awal) throws IOException {
            if (jenis(mime) == LAIN && !tebak(awal).isEmpty()) mime = tebak(awal);
            if (mime.isEmpty()) mime = "application/octet-stream";
            jenis = jenis(mime);
            String akhiran = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
            String nama = this.nama != null ? this.nama : "muse-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4) + (akhiran == null ? "" : "." + akhiran);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, nama);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder(jenis));
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                tujuan = m.getContentResolver().insert(jenis == VIDEO ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : jenis == FOTO ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (tujuan == null) throw new IOException("HP menolak membuat berkas baru");
                keluar = m.getContentResolver().openOutputStream(tujuan);
                if (keluar == null) throw new IOException("HP menolak menulis berkas");
            } else {
                File f = Environment.getExternalStoragePublicDirectory(folder(jenis));
                if (!f.isDirectory() && !f.mkdirs()) throw new IOException("folder penyimpanan tidak bisa dibuat");
                keluar = new FileOutputStream(berkas = new File(f, nama));
            }
        }

        void jadikan() throws IOException {
            if (keluar == null) throw new IOException("isi berkas kosong");
            keluar.close();
            if (tujuan != null) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                m.getContentResolver().update(tujuan, v, null, null);
            } else MediaScannerConnection.scanFile(m.getApplicationContext(), new String[]{berkas.getPath()}, new String[]{mime}, null);
        }

        void buang() {
            try { if (keluar != null) keluar.close(); } catch (IOException e) { /* memang dibuang */ }
            try { if (tujuan != null) m.getContentResolver().delete(tujuan, null, null); } catch (RuntimeException e) { /* sudah tidak ada */ }
            if (berkas != null) berkas.delete();
        }
    }

    /**
     * Muse mencabut alamat blob: begitu tombol unduhnya ditekan, jadi mengambil isinya lewat alamat itu selalu terlambat.
     * Karena itu isinya ikut dipegang sejak dibuat, dan dilepas 2 menit setelah Muse membuangnya.
     */
    private static final String PEGANG =
        "(function(){if(window.__sugiIsi||!window.URL)return;var m=new Map(),c=URL.createObjectURL,r=URL.revokeObjectURL;"
        + "URL.createObjectURL=function(o){var u=c.apply(URL,arguments);if(o instanceof Blob)m.set(u,o);return u};"
        + "URL.revokeObjectURL=function(u){r.apply(URL,arguments);if(m.has(u))setTimeout(function(){m.delete(u)},120000)};"
        + "window.__sugiIsi=function(u){return m.get(u)}})()";

    private static final String KIRIM =
        "async function(url,tanda){"
        + "var kirim=function(o){o.tanda=tanda;SugiUnduh.postMessage(JSON.stringify(o))};"
        + "var antar=function(o){return new Promise(function(ya){var d=function(e){if(e.data===tanda){SugiUnduh.removeEventListener('message',d);ya()}};SugiUnduh.addEventListener('message',d);kirim(o)})};"
        + "var cari=function(w){try{var b=w.__sugiIsi&&w.__sugiIsi(url);if(b)return b;for(var i=0;i<w.frames.length;i++){b=cari(w.frames[i]);if(b)return b}}catch(e){}return null};"
        + "try{var b=cari(window);if(!b){try{b=await(await fetch(url)).blob()}catch(e){throw new Error('isi berkas sudah dibuang Muse. Ketuk unduh sekali lagi')}}"
        + "await antar({jenis:'buka',mime:b.type});"
        + "for(var i=0;i<b.size;i+=393216){var d=await new Promise(function(ya,tidak){var f=new FileReader();f.onload=function(){ya(f.result.split(',')[1]||'')};f.onerror=function(){tidak(f.error)};f.readAsDataURL(b.slice(i,i+393216))});"
        + "await antar({jenis:'isi',data:d})}kirim({jenis:'selesai'})}"
        + "catch(e){kirim({jenis:'gagal',sebab:String(e&&e.message||e)})}}";
}
