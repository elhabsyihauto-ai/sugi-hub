package com.suhudigital.sugihub;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** Kode member. Dimasukkan sekali, lalu diperiksa ulang sesekali. Daftar kodenya dikelola di halaman admin web member. */
final class Kunci {
    static final int SALAH = 0, BENAR = 1, GAGAL = -1;
    private static final long JARAK = 12 * 60 * 60_000L;

    private Kunci() {}

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("kunci", Context.MODE_PRIVATE); }

    static boolean terbuka(Context c) { return !p(c).getString("kode", "").isEmpty(); }

    static String rapikan(String kode) { return String.valueOf(kode).replaceAll("\\s", "").toUpperCase(java.util.Locale.ROOT); }

    static void simpan(Context c, String kode) { p(c).edit().putString("kode", kode).putLong("waktu", System.currentTimeMillis()).commit(); }

    static void tutup(Context c) { p(c).edit().clear().commit(); }

    static boolean perluDiperiksa(Context c) {
        long lama = System.currentTimeMillis() - p(c).getLong("waktu", 0);
        return terbuka(c) && (lama < 0 || lama > JARAK);
    }

    static String kode(Context c) { return p(c).getString("kode", ""); }

    /** Dipanggil di luar utas tampilan. SALAH hanya bila server benar-benar menjawab kodenya tidak ada; gangguan apa pun = GAGAL. */
    static int tanya(String kode) {
        try {
            JSONArray j = panggil("cek_kode", new JSONObject().put("k", kode));
            return j == null ? GAGAL : j.length() > 0 ? BENAR : SALAH;
        } catch (Exception e) { return GAGAL; }
    }

    /** Isi berkas plugin untuk member ini. null = belum disiapkan admin atau kodenya sudah tidak aktif. Gangguan dilempar. */
    static byte[] plugin(Context c, String nama) throws Exception {
        String isi = loker(c, nama);
        if (isi == null) return null;
        byte[] b = isi.startsWith(BERKAS) ? berkas(isi) : android.util.Base64.decode(isi, android.util.Base64.DEFAULT);
        if (b.length < 4 || b[0] != 'P' || b[1] != 'K') throw new java.io.IOException("isi plugin rusak");
        return b;
    }

    private static final String BERKAS = "berkas:";

    private static String loker(Context c, String nama) throws Exception {
        JSONArray j = panggil("ambil_plugin", new JSONObject().put("k", kode(c)).put("n", nama));
        if (j == null) throw new java.io.IOException("server tidak menjawab");
        return j.length() == 0 ? null : j.getJSONObject(0).getString("isi");
    }

    /** Isi yang terlalu besar untuk tabel disimpan sebagai berkas bernama acak. Namanya hanya diberikan kepada kode member yang aktif. */
    private static byte[] berkas(String isi) throws Exception {
        String nama = isi.substring(BERKAS.length()).trim();
        if (!nama.matches("[A-Za-z0-9][A-Za-z0-9._-]*")) throw new java.io.IOException("nama berkas salah");
        HttpURLConnection h = (HttpURLConnection) new URL(BuildConfig.SERVER + "/storage/v1/object/public/loker/" + nama).openConnection();
        try {
            h.setConnectTimeout(12000);
            h.setReadTimeout(30000);
            if (h.getResponseCode() != 200) throw new java.io.IOException("berkas menjawab " + h.getResponseCode());
            byte[] b = baca(h);
            long panjang = h.getContentLengthLong();
            if (panjang >= 0 && b.length != panjang && h.getContentEncoding() == null) throw new java.io.IOException("berkas terputus");
            return b;
        } finally { h.disconnect(); }
    }

    private static byte[] baca(HttpURLConnection h) throws java.io.IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        try (InputStream i = h.getInputStream()) { byte[] x = new byte[16384]; for (int n; (n = i.read(x)) > 0; ) b.write(x, 0, n); }
        return b.toByteArray();
    }

    /** Daftar tema Claude, disimpan di HP supaya tetap tampil tanpa internet. Gambarnya besar, jadi hanya diambil bila versinya berubah. */
    static synchronized int perbaruiTema(Context c) {
        try {
            String baru = loker(c, "claude-tema");
            if (baru == null) return 0;
            JSONObject t = new JSONObject(baru);
            t.getJSONArray("tema");
            boolean ubah = !baru.equals(Konten.simpanan(c, "tema-claude.json"));
            if (ubah) Konten.simpan(c, "tema-claude.json", baru);
            String versi = t.optString("gambar");
            if (!versi.isEmpty() && !versi.equals(new JSONObject(Konten.simpanan(c, "gambar-claude.json")).optString("versi"))) {
                String g = loker(c, "claude-gambar");
                if (g != null && g.startsWith(BERKAS)) g = new String(berkas(g), StandardCharsets.UTF_8);
                if (g != null && new JSONObject(g).getJSONObject("isi") != null) { Konten.simpan(c, "gambar-claude.json", g); ubah = true; }
            }
            return ubah ? 1 : 0;
        } catch (Exception e) {
            android.util.Log.w("SugiParalel", "Tema gagal", e);
            return GAGAL;
        }
    }

    /** null = jawaban selain 200. */
    private static JSONArray panggil(String fungsi, JSONObject isi) throws Exception {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(BuildConfig.SERVER + "/rest/v1/rpc/" + fungsi).openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(20000);
            h.setRequestMethod("POST");
            h.setDoOutput(true);
            h.setRequestProperty("apikey", BuildConfig.SERVER_KUNCI);
            h.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = h.getOutputStream()) { o.write(isi.toString().getBytes(StandardCharsets.UTF_8)); }
            if (h.getResponseCode() != 200) return null;
            return new JSONArray(new String(baca(h), StandardCharsets.UTF_8));
        } finally {
            if (h != null) h.disconnect();
        }
    }
}
