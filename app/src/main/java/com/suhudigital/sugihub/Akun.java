package com.suhudigital.sugihub;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Daftar akun. Hanya nama, catatan, dan tanda. Login disimpan oleh WebView di profil masing-masing. */
final class Akun {
    private final SharedPreferences p;
    private JSONArray daftar;
    /** Daftarnya hilang atau tidak terbaca, berbeda dari daftar yang memang dikosongkan pengguna. */
    private boolean rusak;

    Akun(Context c) {
        p = c.getSharedPreferences("akun", Context.MODE_PRIVATE);
        try { daftar = new JSONArray(p.getString("daftar", "")); } catch (JSONException e) { daftar = new JSONArray(); rusak = true; }
    }

    boolean rusak() { return rusak; }

    /** Menyusun ulang daftar dari data login yang masih ada di HP, supaya loginnya tidak dianggap sampah lalu terhapus. */
    synchronized void pulihkan(List<String> profil) {
        for (String n : profil) if (n.startsWith("akun-") && !ada(n)) tambah(n);
        rusak = false;
        simpan();
    }

    synchronized String json() { return daftar.toString(); }

    synchronized List<JSONObject> semua() {
        List<JSONObject> l = new ArrayList<>();
        for (int i = 0; i < daftar.length(); i++) l.add(daftar.optJSONObject(i));
        return l;
    }

    synchronized JSONObject cari(String id) {
        for (JSONObject a : semua()) if (a.optString("id").equals(id)) return a;
        return null;
    }

    /** Nomor terkecil yang belum dipakai nama akun mana pun, jadi kembali ke 1 setelah semua dihapus. */
    private int nomorKosong() {
        for (int n = 1; ; n++) {
            boolean ada = false;
            for (JSONObject a : semua()) if (a.optString("nama").equalsIgnoreCase("Muse " + n)) ada = true;
            if (!ada) return n;
        }
    }

    synchronized String tambah() { return tambah("akun-" + UUID.randomUUID()); }

    private String tambah(String id) {
        int n = nomorKosong();
        try {
            daftar.put(new JSONObject().put("id", id).put("nama", "Muse " + n).put("catatan", "")
                .put("kuota", false).put("dibuka", 0).put("pasang", new JSONObject()));
        } catch (JSONException e) { return null; }
        simpan();
        return id;
    }

    synchronized void ubah(String id, String kunci, Object nilai) {
        JSONObject a = cari(id);
        if (a == null) return;
        try { a.put(kunci, nilai); } catch (JSONException e) { return; }
        simpan();
    }

    synchronized void catatPasang(String id, String skill, String versi) {
        JSONObject a = cari(id);
        if (a == null) return;
        try {
            JSONObject t = a.optJSONObject("pasang");
            if (t == null) a.put("pasang", t = new JSONObject());
            t.put(skill, versi);
        } catch (JSONException e) { return; }
        simpan();
    }

    /** Data login dihapus tuntas saat aplikasi dibuka berikutnya, karena profil yang sedang dipakai tidak bisa dihapus. */
    synchronized void hapus(String id) {
        JSONArray sisa = new JSONArray();
        for (JSONObject a : semua()) if (!a.optString("id").equals(id)) sisa.put(a);
        daftar = sisa;
        simpan();
    }

    synchronized boolean ada(String id) { return cari(id) != null; }

    private void simpan() { p.edit().putString("daftar", daftar.toString()).apply(); }
}
