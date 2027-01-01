package com.suhudigital.sugihub;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Parcel;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.webkit.Profile;
import androidx.webkit.ProfileStore;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String MUSE = "https://muse.ai/";
    private static final String FLOW = "https://labs.google/fx/tools/flow", CHROME = "com.android.chrome";
    private static final String CHATGPT = "https://chatgpt.com/", APP_CHATGPT = "com.openai.chatgpt", EDGE = "com.microsoft.emmx", PLAY = "https://play.google.com/store/apps/details?id=";
    /** Alamat lebih panjang dari ini sering ditolak server, jadi teksnya cukup ditempel. Sama dengan BATAS_ALAMAT di alat/buat-gpt.py. */
    private static final int BATAS_ALAMAT = 7900;
    private static final String HALAMAN = "https://appassets.androidplatform.net/assets/index.html";
    private static final int DASAR = 0xFF0E0B07, TULISAN = 0xFFFBF8F4, EMAS = 0xFFE9AE3C, KARTU = 0xFF221A0F, GARIS = 0xFF7A5C26, GELAP = 0xFF231602;
    /** Situs yang dibuka di dalam aplikasi. Selain ini dibuka di browser. */
    private static final String[] DALAM = {"muse.ai", "meta.com", "meta.ai", "facebook.com", "instagram.com"};
    /** Bila aplikasi sempat ditutup HP, akun terakhir dibuka lagi selama belum lewat dari ini. */
    private static final long BATAS_PULIH = 15 * 60_000;
    private static final int BATAS_KEADAAN = 200_000;

    private final Handler utas = new Handler(Looper.getMainLooper());
    /** Akun yang sedang hidup. Hanya akun yang dipakai, supaya hemat baterai dan memori. */
    private final LinkedHashMap<String, WebView> terbuka = new LinkedHashMap<>(8, 0.75f, true);
    /** Halaman terakhir akun yang sudah dilepas, supaya dibuka lagi di tempat yang sama. */
    private final Map<String, Bundle> jejak = new java.util.HashMap<>();
    private Akun akun;
    private Unduhan unduhan;
    private WebView tampilan;
    private LinearLayout layarAkun, tab;
    private FrameLayout wadah;
    private TextView alamat;
    private ProgressBar kemajuan;
    private String aktif;
    private boolean didukung;
    private int giliranPasang;
    /** Akun dan halaman yang ditinggalkan, untuk dipulihkan bila HP menutupnya. */
    private Bundle titipan;
    private boolean diDepan, perluPulih, bukaKabar;
    /** Permintaan mikrofon dari Muse yang sedang menunggu jawaban pengguna. */
    private PermissionRequest mintaMik;
    private WebView mintaMikDari;
    private boolean menungguIzin;
    private ValueCallback<Uri[]> pemilihBerkas;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        akun = new Akun(this);
        unduhan = new Unduhan(this);
        didukung = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
        if (didukung) { if (akun.rusak()) akun.pulihkan(ProfileStore.getInstance().getAllProfileNames()); bersihkanProfil(); }

        FrameLayout akar = new FrameLayout(this);
        akar.setBackgroundColor(DASAR);
        layarAkun = buatLayarAkun();
        layarAkun.setVisibility(View.GONE);
        akar.addView(layarAkun, penuh());
        tampilan = buatTampilan();
        akar.addView(tampilan, penuh());
        setContentView(akar);
        tampilan.loadUrl(HALAMAN);
        try { Pemberitahu.jadwalkan(this); } catch (RuntimeException e) { android.util.Log.e("SugiParalel", "Kabar tidak terjadwal", e); } // aplikasi tetap harus terbuka
        perbaruiKonten();
        if (b == null && dariNotifikasi(getIntent())) { bukaKabar = true; lupakanTitipan(); return; }
        Bundle t = b == null ? null : b.getBundle("titipan");
        pulihkan(t != null ? t : titipanTersimpan());
    }

    // ---------- Notifikasi kabar ----------

    /** Dibuka lagi dari daftar aplikasi terakhir memakai niat yang sama, padahal bukan dari notifikasi. */
    private static boolean dariNotifikasi(Intent i) {
        return i != null && Pemberitahu.BUKA_KABAR.equals(i.getAction()) && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!dariNotifikasi(i) || !Kunci.terbuka(this)) return;
        keDaftar();
        // Bila halamannya belum selesai dimuat, halaman itu sendiri yang membaca tanda ini nanti.
        bukaKabar = true;
        js("window.keKabar&&S.dariNotifikasi()&&keKabar('pintu')");
    }

    // ---------- Kode member ----------

    private void masukKode(String isi) {
        final String kode = Kunci.rapikan(isi);
        new Thread(() -> {
            int r = kode.isEmpty() ? Kunci.SALAH : Kunci.tanya(kode);
            if (r == Kunci.BENAR) Kunci.simpan(getApplicationContext(), kode);
            runOnUiThread(() -> { if (!isDestroyed()) js("hasilKode(" + r + ")"); });
        }).start();
    }

    private boolean sedangPeriksa;

    /** Kode yang dihapus admin menutup aplikasi lagi. Tanpa internet, aplikasi tetap terbuka. Akun di HP tidak dihapus. */
    private void periksaKode() {
        if (sedangPeriksa || !Kunci.perluDiperiksa(this)) return;
        sedangPeriksa = true;
        final String kode = Kunci.kode(this);
        new Thread(() -> {
            int r = Kunci.tanya(kode);
            runOnUiThread(() -> {
                sedangPeriksa = false;
                if (r == Kunci.BENAR) Kunci.simpan(getApplicationContext(), kode);
                if (r != Kunci.SALAH) return;
                Kunci.tutup(getApplicationContext());
                if (!isDestroyed()) keDaftar();
            });
        }).start();
    }

    private void mintaNotifikasi() {
        android.content.SharedPreferences p = getSharedPreferences("kabar", MODE_PRIVATE);
        if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            && (!p.getBoolean("ditanya", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
            p.edit().putBoolean("ditanya", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8);
            return;
        }
        try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
        catch (ActivityNotFoundException e) { pesan("Buka Pengaturan HP, pilih Aplikasi, Sugi Paralel, lalu Notifikasi."); }
    }

    // ---------- Memulihkan halaman yang ditinggalkan ----------

    private void titipkan() {
        WebView w = kini();
        if (w == null) return;
        titipan = new Bundle();
        titipan.putString("id", aktif);
        titipan.putString("halaman", w.getUrl());
        Bundle k = new Bundle();
        if (w.saveState(k) != null && ukuran(k) < BATAS_KEADAAN) titipan.putBundle("keadaan", k);
        getSharedPreferences("titipan", MODE_PRIVATE).edit().putString("id", aktif)
            .putString("halaman", w.getUrl()).putLong("waktu", System.currentTimeMillis()).commit();
    }

    private void lupakanTitipan() {
        titipan = null;
        perluPulih = false;
        getSharedPreferences("titipan", MODE_PRIVATE).edit().clear().apply();
    }

    private Bundle titipanTersimpan() {
        android.content.SharedPreferences p = getSharedPreferences("titipan", MODE_PRIVATE);
        long lama = System.currentTimeMillis() - p.getLong("waktu", 0);
        if (lama < 0 || lama > BATAS_PULIH) return null;
        Bundle t = new Bundle();
        t.putString("id", p.getString("id", ""));
        t.putString("halaman", p.getString("halaman", null));
        return t;
    }

    private void pulihkan(Bundle t) {
        if (t == null || !Kunci.terbuka(this)) return;
        titipan = t;
        buka(t.getString("id", ""), t.getString("halaman"), t.getBundle("keadaan"));
    }

    private static int ukuran(Bundle b) {
        Parcel p = Parcel.obtain();
        try { p.writeBundle(b); return p.dataSize(); } finally { p.recycle(); }
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        if (aktif != null && titipan != null) b.putBundle("titipan", titipan);
    }

    /** Menghapus data login milik akun yang sudah dihapus dari daftar. */
    private void bersihkanProfil() {
        ProfileStore s = ProfileStore.getInstance();
        for (String n : new ArrayList<>(s.getAllProfileNames())) {
            if (n.startsWith("akun-") && !akun.ada(n)) {
                try { s.deleteProfile(n); } catch (IllegalStateException e) { /* dicoba lagi lain kali */ }
            }
        }
    }

    private void perbaruiKonten() {
        final Context c = getApplicationContext();
        new Thread(() -> {
            boolean k = Konten.perbarui(c, "katalog.json");
            boolean b = Konten.perbarui(c, "kabar.json");
            boolean g = Konten.perbarui(c, "gpt.json");
            Pemberitahu.tandai(c);
            int r = Konten.rilisTerbaru();
            android.content.SharedPreferences p = getSharedPreferences("rilis", MODE_PRIVATE);
            boolean v = r > 0 && r != p.getInt("terbaru", 0);
            if (v) p.edit().putInt("terbaru", r).apply();
            if (k || b || g || v) runOnUiThread(() -> { if (!isDestroyed()) js("muatUlangKonten()"); });
        }).start();
    }

    // ---------- Tampilan utama (daftar akun, skill, kabar) ----------

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private WebView buatTampilan() {
        WebView w = new WebView(this);
        w.setBackgroundColor(DASAR);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        final WebViewAssetLoader muat = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        w.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return muat.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        w.addJavascriptInterface(new Jembatan(), "SugiHub");
        return w;
    }

    void js(String kode) { tampilan.evaluateJavascript(kode, null); }

    /** Hanya tersambung ke halaman milik aplikasi, tidak pernah ke halaman Muse. */
    private final class Jembatan {
        @JavascriptInterface public String data() {
            try {
                return new JSONObject().put("akun", akun.json()).put("didukung", didukung).put("versi", BuildConfig.VERSION_NAME)
                    .put("nomor", BuildConfig.VERSION_CODE).put("terbaru", getSharedPreferences("rilis", MODE_PRIVATE).getInt("terbaru", 0)).toString();
            } catch (JSONException e) { return "{}"; }
        }
        @JavascriptInterface public String riwayatLogin() { return RiwayatLogin.json(MainActivity.this); }
        @JavascriptInterface public void salinRiwayat(String t) { runOnUiThread(() -> { salinTeks(potong(t, 8000)); pesan("Catatan disalin."); }); }
        @JavascriptInterface public String katalog() { return Konten.baca(MainActivity.this, "katalog.json"); }
        @JavascriptInterface public String kabar() { return Konten.baca(MainActivity.this, "kabar.json"); }
        @JavascriptInterface public void tambah() { runOnUiThread(() -> { if (didukung) { String id = akun.tambah(); if (id != null) buka(id); } }); }
        @JavascriptInterface public void buka(String id) { runOnUiThread(() -> MainActivity.this.buka(id)); }
        @JavascriptInterface public void nama(String id, String t) { t = potong(t, 30); if (!t.isEmpty()) akun.ubah(id, "nama", t); segar(); }
        @JavascriptInterface public void catatan(String id, String t) { akun.ubah(id, "catatan", potong(t, 120)); segar(); }
        @JavascriptInterface public void kuota(String id, boolean habis) { akun.ubah(id, "kuota", habis); segar(); }
        @JavascriptInterface public void hapus(String id) { runOnUiThread(() -> MainActivity.this.hapus(id)); }
        @JavascriptInterface public void pasang(String id, String skill) { runOnUiThread(() -> MainActivity.this.pasang(id, skill)); }
        @JavascriptInterface public void salin(String skill) {
            JSONObject x = Konten.cari(MainActivity.this, skill);
            if (x != null) runOnUiThread(() -> { salinTeks(x.optString("teks")); pesan("Teks disalin."); });
        }
        @JavascriptInterface public boolean terkunci() { return !Kunci.terbuka(MainActivity.this); }
        @JavascriptInterface public void masukKode(String kode) { MainActivity.this.masukKode(kode); }
        @JavascriptInterface public boolean notifikasiAktif() { return Pemberitahu.aktif(MainActivity.this); }
        @JavascriptInterface public void mintaNotifikasi() { runOnUiThread(MainActivity.this::mintaNotifikasi); }
        @JavascriptInterface public void kabarDibaca() { Pemberitahu.hapus(MainActivity.this); }
        /** true satu kali saja, bila aplikasi dibuka dari notifikasi. */
        @JavascriptInterface public boolean dariNotifikasi() { boolean y = bukaKabar; bukaKabar = false; return y; }
        @JavascriptInterface public void tutup() { runOnUiThread(() -> { if (aktif != null) perlihatkanAkun(true); }); }
        @JavascriptInterface public void tautan(String u) { runOnUiThread(() -> { if (u.startsWith("https://")) bukaLuar(Uri.parse(u)); }); }
        @JavascriptInterface public String flow() { return getSharedPreferences("flow", MODE_PRIVATE).getString("daftar", "[]"); }
        @JavascriptInterface public void simpanFlow(String daftar) { getSharedPreferences("flow", MODE_PRIVATE).edit().putString("daftar", daftar).apply(); }
        @JavascriptInterface public void bukaFlow(String id, String email) { runOnUiThread(() -> bukaChrome(Uri.parse(FLOW).buildUpon().appendQueryParameter("authuser", email).build(), id)); }
        @JavascriptInterface public String gpt() { return Konten.baca(MainActivity.this, "gpt.json"); }
        /** singkat = kalimat pendek untuk pengguna yang sudah memasang plugin Sugi Studio di ChatGPT; selain itu aturan lengkap. */
        @JavascriptInterface public void salinGpt(String skill, boolean singkat) { runOnUiThread(() -> { if (salinSkillGpt(skill, singkat) != null) pesan("Teks disalin."); }); }
        @JavascriptInterface public String akunGpt() { return getSharedPreferences("flow", MODE_PRIVATE).getString("gpt", ""); }
        @JavascriptInterface public void simpanAkunGpt(String daftar) { getSharedPreferences("flow", MODE_PRIVATE).edit().putString("gpt", daftar).apply(); }
        /**
         * Teks skill diisikan ke kolom chat lewat alamatnya, dan disalin sebagai cadangan. Menekan Kirim tetap oleh pengguna. Tanpa id: hanya membuka ChatGPT.
         * tempat = "app", "chrome", atau "edge": tiap tempat menyimpan login ChatGPT sendiri.
         */
        @JavascriptInterface public void bukaGpt(String skill, boolean singkat, String tempat) {
            runOnUiThread(() -> {
                String alamat = CHATGPT;
                boolean terisi = false;
                if (!skill.isEmpty()) {
                    String teks = salinSkillGpt(skill, singkat);
                    if (teks == null) return;
                    String isi = CHATGPT + "?q=" + Uri.encode(teks, ":,/?");
                    if (terisi = isi.length() <= BATAS_ALAMAT) alamat = isi;
                }
                // Aturan lengkap belum terbukti terisi utuh di aplikasi ChatGPT, jadi di sana cukup ditempel.
                boolean tempel = tempat.equals("app") && !singkat;
                if (tempat.equals("app") && bukaDi(Uri.parse(tempel ? CHATGPT : alamat), APP_CHATGPT, null)) terisi &= !tempel;
                else if (tempat.equals("edge")) { if (!bukaEdge(Uri.parse(alamat), "gpt")) return; }
                else bukaChrome(Uri.parse(alamat), "gpt");
                if (!skill.isEmpty()) pesan(terisi ? "Tekan Kirim di ChatGPT. Kalau kolomnya kosong, tekan lama lalu Tempel." : "Skill disalin. Tekan lama di kolom chat, pilih Tempel, lalu kirim.");
            });
        }
        /** Halaman plugin ChatGPT, tempat pengguna mengunggah plugin Sugi Studio sendiri. Aplikasi ChatGPT tidak punya halaman ini, jadi lewat Chrome. */
        @JavascriptInterface public void pluginGpt(String tempat) {
            runOnUiThread(() -> { Uri u = Uri.parse(CHATGPT + "plugins"); if (tempat.equals("edge")) bukaEdge(u, "gpt"); else bukaChrome(u, "gpt"); });
        }
        /** Pintu ke aplikasi lain. Aplikasinya hanya dibuka, tidak ada data yang dikirim. */
        /** Canvas Gemini berisi Sugi Studio AI. Selalu lewat Chrome, karena login Google ada di sana. */
        @JavascriptInterface public void bukaStudio() {
            runOnUiThread(() -> {
                pesan("Pakai kode Sugi Studio, bukan kode Sugi Paralel.");
                bukaChrome(Uri.parse(Konten.studio(MainActivity.this)), "studio");
            });
        }
        @JavascriptInterface public void bukaCapcut() { runOnUiThread(() -> { if (!bukaAplikasi("com.lemon.lvoverseas")) { pesan("CapCut belum terpasang."); bukaLuar(Uri.parse(PLAY + "com.lemon.lvoverseas")); } }); }
        @JavascriptInterface public String akunClaude() { return getSharedPreferences("flow", MODE_PRIVATE).getString("claude", ""); }
        @JavascriptInterface public void simpanAkunClaude(String daftar) { getSharedPreferences("flow", MODE_PRIVATE).edit().putString("claude", daftar).apply(); }
        /** tempat = "app", "chrome", atau "edge": tiap tempat menyimpan login Claude sendiri. Tanpa aplikasinya, jatuh ke Chrome. */
        @JavascriptInterface public void bukaClaude(String tempat, String kalimat) {
            runOnUiThread(() -> {
                boolean isi = !kalimat.isEmpty(), app = tempat.equals("app") && bukaAplikasi("com.anthropic.claude");
                if (isi) salinTeks(kalimat);
                if (!app) bukaClaudeWeb(isi ? "new?q=" + Uri.encode(kalimat) : "", tempat);
                // Mengisi kolom chat di aplikasi Claude belum terbukti, jadi di sana cukup ditempel.
                if (isi) pesan(app ? "Kalimatnya disalin. Tekan lama di kolom chat, pilih Tempel, lalu Kirim." : "Tekan Kirim di Claude. Kalau kolomnya kosong, tekan lama lalu Tempel.");
            });
        }
        @JavascriptInterface public String tema() { return Konten.simpanan(MainActivity.this, "tema-claude.json"); }
        @JavascriptInterface public String gambarTema() { return Konten.simpanan(MainActivity.this, "gambar-claude.json"); }
        @JavascriptInterface public void perbaruiTema() {
            new Thread(() -> { int r = Kunci.perbaruiTema(getApplicationContext()); runOnUiThread(() -> { if (!isDestroyed()) js("hasilTema(" + r + ")"); }); }).start();
        }
        @JavascriptInterface public void halamanPluginClaude(String tempat) { runOnUiThread(() -> bukaClaudeWeb("customize/plugins", tempat)); }
        /** nama = "gpt" atau "claude". File ZIP-nya hanya ada di server dan hanya untuk kode member yang aktif. */
        @JavascriptInterface public void simpanPlugin(String nama) {
            if (!nama.equals("gpt") && !nama.equals("claude")) return;
            runOnUiThread(() -> unduhan.simpanPlugin(nama));
        }
        private void bukaClaudeWeb(String jalur, String tempat) { Uri u = Uri.parse("https://claude.ai/" + jalur); if (tempat.equals("edge")) bukaEdge(u, "claude"); else bukaChrome(u, "claude"); }
        @JavascriptInterface public void bukaSuno() { runOnUiThread(() -> { if (!bukaAplikasi("com.suno.android")) bukaLuar(Uri.parse("https://suno.com/")); }); }
        @JavascriptInterface public void bukaEleven() { runOnUiThread(() -> { if (!bukaAplikasi("io.elevenlabs.coreapp")) bukaLuar(Uri.parse("https://elevenlabs.io/")); }); }
        @JavascriptInterface public void masukGoogle() { runOnUiThread(() -> bukaChrome(Uri.parse("https://accounts.google.com/AddSession"), "masuk")); }
        private String potong(String t, int n) { t = t.trim(); return t.length() > n ? t.substring(0, n) : t; }
        private void segar() { runOnUiThread(() -> { js("segar()"); gambarTab(); }); }
    }

    // ---------- Layar akun Muse ----------

    private LinearLayout buatLayarAkun() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setBackgroundColor(DASAR);
        HorizontalScrollView g = new HorizontalScrollView(this);
        g.setHorizontalScrollBarEnabled(false);
        tab = new LinearLayout(this);
        tab.setBaselineAligned(false); // tanpa ini tab bernama turun mengikuti "+" dan terpotong
        tab.setPadding(dp(8), dp(6), dp(8), dp(6));
        g.addView(tab);
        l.addView(g, new LinearLayout.LayoutParams(-1, -2));
        alamat = tulisan("", 12, 0xFFD9C9A8);
        alamat.setGravity(Gravity.CENTER);
        l.addView(alamat, new LinearLayout.LayoutParams(-1, -2));
        kemajuan = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        kemajuan.setProgressTintList(android.content.res.ColorStateList.valueOf(EMAS));
        l.addView(kemajuan, new LinearLayout.LayoutParams(-1, dp(3)));
        wadah = new FrameLayout(this);
        l.addView(wadah, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout bawah = new LinearLayout(this);
        bawah.setBackgroundColor(KARTU);
        tombolBawah(bawah, "←\nKembali", v -> mundur());
        tombolBawah(bawah, "⟳\nMuat ulang", v -> { WebView w = kini(); if (w != null) { if (w.getUrl() == null) w.loadUrl(MUSE); else w.reload(); } });
        tombolBawah(bawah, "🧠\nSkill", v -> { js("bukaSkill(" + JSONObject.quote(aktif) + ")"); perlihatkanAkun(false); });
        tombolBawah(bawah, "⌂\nDaftar akun", v -> keDaftar());
        l.addView(bawah, new LinearLayout.LayoutParams(-1, dp(58)));
        return l;
    }

    private void tombolBawah(LinearLayout l, String t, View.OnClickListener k) {
        TextView v = tulisan(t, 12, TULISAN);
        v.setGravity(Gravity.CENTER);
        v.setOnClickListener(k);
        l.addView(v, new LinearLayout.LayoutParams(0, -1, 1));
    }

    private void gambarTab() {
        tab.removeAllViews();
        for (JSONObject a : akun.semua()) {
            final String id = a.optString("id");
            boolean ini = id.equals(aktif);
            TextView v = tulisan(a.optString("nama") + (a.optBoolean("kuota") ? " ⏳" : ""), 15, ini ? GELAP : TULISAN);
            chip(v, ini ? EMAS : KARTU);
            v.setOnClickListener(x -> buka(id));
            pasangTab(v);
            if (ini) v.post(() -> { if (v.getParent() == tab) v.requestRectangleOnScreen(new android.graphics.Rect(0, 0, v.getWidth(), v.getHeight())); });
        }
        TextView t = tulisan("+", 18, TULISAN);
        chip(t, KARTU);
        t.setContentDescription("Tambah akun");
        t.setOnClickListener(x -> { String id = akun.tambah(); if (id != null) buka(id); });
        pasangTab(t);
    }

    private void pasangTab(View v) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(42));
        p.setMargins(dp(3), 0, dp(3), 0);
        tab.addView(v, p);
    }

    private void chip(TextView v, int warna) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(warna);
        g.setCornerRadius(dp(21));
        g.setStroke(dp(1), GARIS);
        v.setBackground(g);
        v.setGravity(Gravity.CENTER);
        v.setPadding(dp(16), 0, dp(16), 0);
    }

    private void buka(String id) { buka(id, null, null); }

    private void buka(String id, String halaman, Bundle keadaan) {
        if (!didukung || !akun.ada(id)) return;
        if (!id.equals(aktif)) giliranPasang++;
        aktif = id;
        WebView w = terbuka.get(id);
        if (w == null) {
            w = buatMuse(id);
            terbuka.put(id, w);
            Bundle j = jejak.remove(id);
            if (j != null && halaman == null && keadaan == null) { halaman = j.getString("halaman"); keadaan = j.getBundle("keadaan"); }
            wadah.addView(w, penuh());
            if (keadaan == null || w.restoreState(keadaan) == null) w.loadUrl(halaman != null && boleh(Uri.parse(halaman)) ? halaman : MUSE);
        }
        lepasLain();
        for (Map.Entry<String, WebView> e : new ArrayList<>(terbuka.entrySet())) {
            boolean ini = e.getKey().equals(id);
            e.getValue().setVisibility(ini ? View.VISIBLE : View.GONE);
            if (ini) e.getValue().onResume(); else { hentikanMikrofon(e.getValue()); e.getValue().onPause(); }
        }
        akun.ubah(id, "dibuka", System.currentTimeMillis());
        terbuka.get(id);
        gambarTab();
        tulisAlamat(w);
        kemajuan.setVisibility(w.getProgress() < 100 ? View.VISIBLE : View.INVISIBLE);
        perlihatkanAkun(true);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView buatMuse(final String id) {
        final WebView w = new WebView(this);
        // Wajib dipanggil sebelum apa pun: memisahkan login tiap akun.
        WebViewCompat.setProfile(w, id);
        final Profile profil = WebViewCompat.getProfile(w);
        profil.getCookieManager().setAcceptCookie(true);
        profil.getCookieManager().setAcceptThirdPartyCookies(w, true);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        unduhan.siapkan(w);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))
            WebViewCompat.addDocumentStartJavaScript(w, CATAT_MIK, Collections.singleton("https://muse.ai"));
        w.setDownloadListener((url, agen, sifat, mime, n) -> unduhan.mulai(w, profil.getCookieManager(), url, agen, sifat, mime));
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame() || boleh(r.getUrl())) return false;
                bukaLuar(r.getUrl());
                return true;
            }
            @Override public void onPageFinished(WebView v, String u) { profil.getCookieManager().flush(); if (v == kini()) tulisAlamat(v); }
            @Override public void doUpdateVisitedHistory(WebView v, String u, boolean r) {
                // Baru saja login: langsung disimpan ke HP, tidak menunggu halamannya selesai dimuat.
                JSONObject a = akun.cari(id);
                if (a != null && RiwayatLogin.catat(MainActivity.this, id, a.optString("nama"), u, profil.getCookieManager())) penyimpan.execute(profil.getCookieManager()::flush);
                if (v == kini()) tulisAlamat(v);
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && v == kini()) pesan("Muse tidak bisa dibuka. Periksa internet, lalu ketuk Muat ulang.");
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                boolean ini = id.equals(aktif);
                lepas(id);
                if (ini && !diDepan && !d.didCrash() && titipan != null) { giliranPasang++; perluPulih = true; return true; }
                if (ini) { pesan("Halaman akun tertutup karena memori penuh. Buka lagi akunnya."); keDaftar(); }
                return true;
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v, int n) {
                if (v != kini()) return;
                kemajuan.setProgress(n);
                kemajuan.setVisibility(n < 100 ? View.VISIBLE : View.INVISIBLE);
            }
            @Override public void onPermissionRequest(PermissionRequest r) { mintaMikrofon(w, r); }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r == mintaMik) { mintaMik = null; mintaMikDari = null; } }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> k, FileChooserParams p) { return pilihBerkas(k, p); }
        });
        return w;
    }

    private WebView kini() { return aktif == null ? null : terbuka.get(aktif); }

    /** Menutup semua akun selain yang sedang dipakai. Yang masih menyimpan berkas ditunggu sampai selesai. */
    void lepasLain() {
        for (String id : new ArrayList<>(terbuka.keySet())) {
            if (id.equals(aktif) || aktif == null) continue;
            WebView w = terbuka.get(id);
            if (w == null || unduhan.sibuk(w)) continue;
            if (w.getUrl() != null) {
                Bundle j = new Bundle(), k = new Bundle();
                j.putString("halaman", w.getUrl());
                if (w.saveState(k) != null && ukuran(k) < BATAS_KEADAAN) j.putBundle("keadaan", k);
                jejak.put(id, j);
            }
            hentikanMikrofon(w);
            lepas(id);
        }
    }

    private void lepas(String id) {
        WebView w = terbuka.remove(id);
        if (w == null) return;
        Profile p = ProfileStore.getInstance().getProfile(id);
        if (p != null) { android.webkit.CookieManager c = p.getCookieManager(); penyimpan.execute(c::flush); }
        unduhan.ditutup(w);
        wadah.removeView(w);
        w.destroy();
    }

    private void tulisAlamat(WebView w) {
        String h = w.getUrl() == null ? "muse.ai" : Uri.parse(w.getUrl()).getHost();
        alamat.setText("🔒 " + (h == null ? "muse.ai" : h));
    }

    private void perlihatkanAkun(boolean ya) {
        layarAkun.setVisibility(ya ? View.VISIBLE : View.GONE);
        tampilan.setVisibility(ya ? View.GONE : View.VISIBLE);
    }

    private void keDaftar() {
        giliranPasang++;
        WebView w = kini();
        if (w != null) { hentikanMikrofon(w); w.onPause(); }
        aktif = null;
        lupakanTitipan();
        js("keAwal()");
        perlihatkanAkun(false);
    }

    private void hapus(String id) {
        if (!akun.ada(id)) return;
        lepas(id);
        jejak.remove(id);
        akun.hapus(id);
        RiwayatLogin.lupakan(this, id);
        if (didukung) {
            Profile p = ProfileStore.getInstance().getProfile(id);
            if (p != null) {
                p.getCookieManager().removeAllCookies(null);
                p.getCookieManager().flush();
                p.getWebStorage().deleteAllData();
            }
        }
        js("segar()");
    }

    private void mundur() {
        WebView w = kini();
        if (w != null && w.canGoBack()) w.goBack(); else keDaftar();
    }

    @Override
    public void onBackPressed() {
        if (layarAkun.getVisibility() == View.VISIBLE) { mundur(); return; }
        tampilan.evaluateJavascript("kembali()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    // ---------- Mikrofon ----------

    /** Mencatat rekaman yang dibuka Muse, supaya bisa dihentikan saat akunnya ditinggalkan. */
    private static final String CATAT_MIK =
        "(function(){var m=navigator.mediaDevices;if(!m||window.__sugiMik)return;var a=[],g=m.getUserMedia.bind(m);"
        + "m.getUserMedia=function(c){return g(c).then(function(s){a.push(s);return s})};"
        + "window.__sugiMik=function(){a.forEach(function(s){s.getTracks().forEach(function(t){"
        + "if(t.readyState==='live'){t.stop();t.dispatchEvent(new Event('ended'))}})});a=[]}})()";

    private static void hentikanMikrofon(WebView w) { w.evaluateJavascript("window.__sugiMik&&window.__sugiMik()", null); }

    private boolean mikrofonDiizinkan() { return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    /** Hanya suara, hanya untuk https://muse.ai, dan hanya dari akun yang sedang terbuka. Selain itu ditolak. */
    private void mintaMikrofon(WebView w, PermissionRequest r) {
        Uri asal = r.getOrigin();
        String[] minta = r.getResources();
        boolean muse = "https".equals(asal.getScheme()) && "muse.ai".equals(asal.getHost()) && (asal.getPort() == -1 || asal.getPort() == 443);
        boolean suaraSaja = minta.length == 1 && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(minta[0]);
        if (!muse || !suaraSaja || w != kini() || !(diDepan || menungguIzin)) { r.deny(); return; }
        if (mikrofonDiizinkan()) { r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return; }
        if (mintaMik != null) mintaMik.deny();
        mintaMik = r;
        mintaMikDari = w;
        if (menungguIzin) return;
        menungguIzin = true;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 9);
    }

    @Override
    public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) {
        super.onRequestPermissionsResult(kode, izin, hasil);
        if (kode == 8) { unduhan.izinDijawab(hasil.length > 0 && hasil[0] == PackageManager.PERMISSION_GRANTED); return; }
        if (kode != 9) return;
        menungguIzin = false;
        boolean ya = mikrofonDiizinkan();
        PermissionRequest r = mintaMik;
        WebView w = mintaMikDari;
        mintaMik = null;
        mintaMikDari = null;
        if (r != null) { if (ya && w == kini()) r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else r.deny(); }
        if (!ya && hasil.length > 0) petunjukMikrofon();
    }

    private void petunjukMikrofon() {
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle("Mikrofon belum diizinkan");
        if (shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO))
            b.setMessage("Untuk bicara ke Muse, tekan lagi tombol mikrofon, lalu pilih Izinkan.").setPositiveButton("Mengerti", null);
        else b.setMessage("Ketuk Buka Pengaturan, pilih Izin, lalu Mikrofon, dan izinkan. Setelah itu tekan lagi tombol mikrofon di Muse.")
            .setPositiveButton("Buka Pengaturan", (d, n) -> {
                try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); }
                catch (ActivityNotFoundException e) { pesan("Buka Pengaturan HP, lalu pilih Aplikasi dan Sugi Paralel."); }
            }).setNegativeButton("Nanti", null);
        b.show();
    }

    /** Aplikasi tidak terlihat lagi: rekaman tidak boleh berlanjut diam-diam. */
    @Override protected void onStop() { super.onStop(); WebView w = kini(); if (w != null) hentikanMikrofon(w); }

    // ---------- Memasang skill ke kolom chat ----------

    private void pasang(String id, String skill) {
        JSONObject x = Konten.cari(this, skill);
        if (x == null) { pesan("Skill tidak ditemukan."); return; }
        buka(id);
        if (kini() == null) return;
        cobaPasang(id, skill, x, ++giliranPasang, 0, false);
    }

    private boolean batal(String id, int giliran) { return giliran != giliranPasang || !id.equals(aktif) || kini() == null; }

    private void cobaPasang(String id, String skill, JSONObject x, int giliran, int ke, boolean ganti) {
        if (batal(id, giliran)) return;
        final WebView w = kini();
        final String teks = x.optString("teks");
        String h = w.getUrl() == null ? null : Uri.parse(w.getUrl()).getHost();
        if (!cocok(h, "muse.ai")) { ulangiAtauSalin(id, skill, x, giliran, ke); return; }
        w.evaluateJavascript(Pemasang.isi(teks, ganti), r -> {
            if (batal(id, giliran)) return;
            if ("\"OK\"".equals(r)) utas.postDelayed(() -> periksa(id, skill, x, giliran, false), 900);
            else if ("\"ADA_ISI\"".equals(r)) new AlertDialog.Builder(this)
                .setTitle("Kolom chat sudah berisi tulisan")
                .setMessage("Ganti tulisan itu dengan " + x.optString("judul") + "?")
                .setPositiveButton("Ganti", (d, n) -> cobaPasang(id, skill, x, giliran, 0, true))
                .setNegativeButton("Batal", null).show();
            else ulangiAtauSalin(id, skill, x, giliran, ke);
        });
    }

    private void ulangiAtauSalin(String id, String skill, JSONObject x, int giliran, int ke) {
        if (ke == 0) pesan("Menunggu kolom chat Muse…");
        if (ke < 20) { utas.postDelayed(() -> cobaPasang(id, skill, x, giliran, ke + 1, false), 1000); return; }
        salinTeks(x.optString("teks"));
        new AlertDialog.Builder(this).setTitle("Kolom chat belum ditemukan")
            .setMessage("Teksnya sudah disalin. Pastikan akun ini sudah login, buka chat baru, tekan lama di kolom chat, lalu pilih Tempel.")
            .setPositiveButton("Mengerti", null).show();
    }

    private void periksa(String id, String skill, JSONObject x, int giliran, boolean sudahDipaksa) {
        if (batal(id, giliran)) return;
        final String teks = x.optString("teks");
        final int harus = Pemasang.hitung(teks);
        kini().evaluateJavascript(Pemasang.CEK, r -> {
            if (batal(id, giliran)) return;
            int ada;
            try { ada = Integer.parseInt(r); } catch (NumberFormatException e) { ada = -1; }
            if (ada >= harus * 0.98 && ada <= harus * 1.02 + 4) {
                akun.catatPasang(id, skill, x.optString("versi"));
                if (skill.equals("aturan-2")) akun.catatPasang(id, "aturan", x.optString("versi"));
                pesan(x.optString("judul") + " sudah terisi. Tekan kirim di Muse.");
            } else if (ada <= 0 && !sudahDipaksa) {
                kini().evaluateJavascript(Pemasang.paksa(teks), z -> utas.postDelayed(() -> periksa(id, skill, x, giliran, true), 1200));
            } else {
                salinTeks(teks);
                String saran = skill.equals("aturan")
                    ? "Hapus isi kolom chat, lalu pakai tombol Pesan 1 dan Pesan 2 di menu Aktifkan semua aturan."
                    : "Teksnya sudah disalin. Hapus isi kolom chat, tekan lama, lalu pilih Tempel.";
                new AlertDialog.Builder(this).setTitle("Teks belum masuk utuh").setMessage("Jangan dikirim dulu. " + saran)
                    .setPositiveButton("Mengerti", null).show();
            }
        });
    }

    // ---------- Pembantu ----------

    static boolean cocok(String host, String situs) { return host != null && (host.equals(situs) || host.endsWith("." + situs)); }

    private static boolean boleh(Uri u) {
        if (!"https".equals(u.getScheme())) return "about".equals(u.getScheme()) || "blob".equals(u.getScheme());
        for (String s : DALAM) if (cocok(u.getHost(), s)) return true;
        return false;
    }

    private void bukaLuar(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s) && !"mailto".equals(s) && !"tel".equals(s)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { pesan("Tidak ada aplikasi untuk membuka tautan ini."); }
    }

    /** false bila aplikasi tujuannya tidak terpasang atau tidak menerima alamatnya. tab = nama tab browser yang dipakai ulang, atau null. */
    private boolean bukaDi(Uri u, String paket, String tab) {
        Intent i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE).setPackage(paket).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (tab != null) i.putExtra(android.provider.Browser.EXTRA_APPLICATION_ID, getPackageName() + "." + tab);
        try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    private boolean bukaEdge(Uri u, String tab) {
        if (bukaDi(u, EDGE, tab)) return true;
        pesan("Microsoft Edge belum terpasang. Pasang dulu, lalu login akunnya di sana.");
        bukaLuar(Uri.parse(PLAY + EDGE));
        return false;
    }

    private boolean bukaAplikasi(String paket) {
        Intent i = getPackageManager().getLaunchIntentForPackage(paket);
        if (i == null) return false;
        try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    /** Google melarang login di dalam WebView, jadi Flow dibuka di Chrome. Tiap akun Flow memakai tab Chrome sendiri. */
    private void bukaChrome(Uri u, String tab) {
        Intent i = new Intent(Intent.ACTION_VIEW, u).setPackage(CHROME).putExtra(android.provider.Browser.EXTRA_APPLICATION_ID, getPackageName() + "." + tab);
        try { startActivity(i); } catch (ActivityNotFoundException e) { pesan("Chrome belum ada atau dinonaktifkan. Pasang Chrome, lalu login akunnya di sana."); }
    }

    private boolean pilihBerkas(ValueCallback<Uri[]> k, WebChromeClient.FileChooserParams p) {
        if (pemilihBerkas != null) pemilihBerkas.onReceiveValue(null);
        pemilihBerkas = k;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        List<String> jenis = new ArrayList<>();
        for (String a : p.getAcceptTypes()) for (String t : a.split(",")) {
            t = t.trim();
            if (t.startsWith(".")) t = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1).toLowerCase());
            if (t != null && t.contains("/")) jenis.add(t);
        }
        if (!jenis.isEmpty()) i.putExtra(Intent.EXTRA_MIME_TYPES, jenis.toArray(new String[0]));
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
        try { startActivityForResult(i, 7); return true; } catch (ActivityNotFoundException e) { pemilihBerkas = null; return false; }
    }

    @Override
    protected void onActivityResult(int kode, int hasil, Intent d) {
        super.onActivityResult(kode, hasil, d);
        if (kode != 7 || pemilihBerkas == null) return;
        Uri[] u = null;
        if (hasil == RESULT_OK && d != null) {
            if (d.getClipData() != null) {
                u = new Uri[d.getClipData().getItemCount()];
                for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri();
            } else if (d.getData() != null) u = new Uri[]{d.getData()};
        }
        pemilihBerkas.onReceiveValue(u);
        pemilihBerkas = null;
    }

    /** Menyalin teks skill ChatGPT lalu mengembalikannya, atau null bila tidak ada. Baris pertama tiap teks selalu "Mulai skill N: judul". */
    private String salinSkillGpt(String id, boolean singkat) {
        String t = Konten.teksGpt(this, id);
        if (t == null) return null;
        if (singkat) t = "Sugi Studio, m" + t.split("\n", 2)[0].trim().substring(1);
        salinTeks(t);
        return t;
    }

    private void salinTeks(String t) {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Sugi", t));
    }

    void pesan(String t) { if (BuildConfig.DEBUG) android.util.Log.i("SugiPesan", t); runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }

    private TextView tulisan(String t, int ukuran, int warna) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextSize(ukuran);
        v.setTextColor(warna);
        return v;
    }

    private static FrameLayout.LayoutParams penuh() { return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT); }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    /** Menyimpan login akun yang sedang dipakai tiap 2 detik, supaya tidak hilang bila aplikasi mati mendadak. */
    private final java.util.concurrent.ExecutorService penyimpan = java.util.concurrent.Executors.newSingleThreadExecutor();
    private final Runnable simpanBerkala = new Runnable() {
        @Override public void run() {
            Profile p = didukung && aktif != null ? ProfileStore.getInstance().getProfile(aktif) : null;
            if (p != null) { android.webkit.CookieManager c = p.getCookieManager(); penyimpan.execute(c::flush); }
            utas.postDelayed(this, 2000);
        }
    };

    @Override protected void onPause() {
        super.onPause();
        diDepan = false;
        utas.removeCallbacks(simpanBerkala);
        if (aktif != null && !isFinishing()) {
            titipkan();
            if (!isChangingConfigurations() && !menungguIzin) Penahan.mulai(this);
        }
        if (didukung) for (String id : terbuka.keySet()) { Profile p = ProfileStore.getInstance().getProfile(id); if (p != null) p.getCookieManager().flush(); }
    }

    @Override protected void onResume() {
        super.onResume();
        diDepan = true;
        utas.removeCallbacks(simpanBerkala);
        utas.postDelayed(simpanBerkala, 2000);
        Penahan.berhenti(this);
        periksaKode();
        if (perluPulih) { perluPulih = false; pulihkan(titipan); }
        if (tampilan != null && layarAkun.getVisibility() != View.VISIBLE) js("window.segar&&segar()");
    }

    @Override
    protected void onDestroy() {
        utas.removeCallbacksAndMessages(null);
        for (String id : new ArrayList<>(terbuka.keySet())) lepas(id);
        unduhan.tutup();
        penyimpan.shutdown();
        if (tampilan != null) { ((ViewGroup) tampilan.getParent()).removeView(tampilan); tampilan.destroy(); }
        super.onDestroy();
    }
}
