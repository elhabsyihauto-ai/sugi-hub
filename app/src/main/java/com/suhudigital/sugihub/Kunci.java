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
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(BuildConfig.SERVER + "/rest/v1/rpc/cek_kode").openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(20000);
            h.setRequestMethod("POST");
            h.setDoOutput(true);
            h.setRequestProperty("apikey", BuildConfig.SERVER_KUNCI);
            h.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = h.getOutputStream()) { o.write(new JSONObject().put("k", kode).toString().getBytes(StandardCharsets.UTF_8)); }
            if (h.getResponseCode() != 200) return GAGAL;
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            try (InputStream i = h.getInputStream()) { byte[] x = new byte[4096]; for (int n; (n = i.read(x)) > 0; ) b.write(x, 0, n); }
            return new JSONArray(b.toString("UTF-8")).length() > 0 ? BENAR : SALAH;
        } catch (Exception e) {
            return GAGAL;
        } finally {
            if (h != null) h.disconnect();
        }
    }
}
