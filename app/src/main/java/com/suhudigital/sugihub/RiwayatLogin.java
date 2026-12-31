package com.suhudigital.sugihub;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Catatan kapan tiap akun berpindah dari Muse ke halaman login dan sebaliknya, supaya penyebab akun keluar bisa dilacak.
 * Hanya di HP ini. Tidak pernah menyimpan sandi, email, atau isi cookie: hanya jumlahnya.
 */
final class RiwayatLogin {
    private static final int BATAS = 60;

    private RiwayatLogin() {}

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("riwayat-login", Context.MODE_PRIVATE); }

    static synchronized String json(Context c) { return p(c).getString("daftar", "[]"); }

    /** Mencatat hanya saat keadaannya berubah. true bila baru saja berpindah dari halaman login ke Muse. */
    static synchronized boolean catat(Context c, String id, String nama, String alamat, android.webkit.CookieManager kuki) {
        String host = alamat == null ? null : Uri.parse(alamat).getHost();
        boolean muse = MainActivity.cocok(host, "muse.ai");
        boolean login = "auth.meta.com".equals(host) || MainActivity.cocok(host, "facebook.com") || MainActivity.cocok(host, "instagram.com");
        if (!muse && !login) return false;
        String kini = muse ? "muse" : "login", dulu = p(c).getString("k-" + id, "");
        if (kini.equals(dulu)) return false;
        try {
            JSONArray lama = new JSONArray(json(c)), baru = new JSONArray();
            for (int i = Math.max(0, lama.length() - BATAS + 1); i < lama.length(); i++) baru.put(lama.get(i));
            baru.put(new JSONObject().put("waktu", System.currentTimeMillis()).put("nama", nama).put("ke", kini)
                .put("muse", jumlah(kuki.getCookie("https://muse.ai/"))).put("meta", jumlah(kuki.getCookie("https://auth.meta.com/"))));
            p(c).edit().putString("daftar", baru.toString()).putString("k-" + id, kini).apply();
        } catch (JSONException e) { p(c).edit().putString("daftar", "[]").putString("k-" + id, kini).apply(); }
        return muse && "login".equals(dulu);
    }

    static void lupakan(Context c, String id) { p(c).edit().remove("k-" + id).apply(); }

    private static int jumlah(String kuki) { return kuki == null || kuki.isEmpty() ? 0 : kuki.split(";").length; }
}
