package com.suhudigital.sugihub;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** Katalog skill dan kabar: bekal di dalam aplikasi, diganti versi terbaru dari GitHub bila ada. */
final class Konten {
    /** Ganti alamat ini bila nama akun atau repo GitHub berbeda. */
    static final String SUMBER = "https://raw.githubusercontent.com/elhabsyihauto-ai/sugi-hub/main/konten/";
    private static final int BATAS = 6 * 1024 * 1024;

    private Konten() {}

    static String baca(Context c, String nama) {
        String bekal = "{}";
        try (InputStream i = c.getAssets().open(nama)) { bekal = teks(i); } catch (IOException e) { /* bekal kosong */ }
        File f = new File(c.getFilesDir(), nama + "-" + BuildConfig.VERSION_CODE);
        if (f.exists()) {
            try (InputStream i = new FileInputStream(f)) {
                String t = teks(i);
                if (sah(nama, t)) return t;
            } catch (IOException e) { /* pakai bekal */ }
        }
        return bekal;
    }

    /** Dipanggil di luar utas tampilan. Mengembalikan true bila isinya berubah. */
    static boolean perbarui(Context c, String nama) {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(SUMBER + nama).openConnection();
            h.setConnectTimeout(12000);
            h.setReadTimeout(20000);
            if (h.getResponseCode() != 200) return false;
            String baru;
            try (InputStream i = h.getInputStream()) { baru = teks(i); }
            if (!sah(nama, baru) || baru.equals(baca(c, nama))) return false;
            File sementara = new File(c.getFilesDir(), nama + ".baru");
            try (FileOutputStream o = new FileOutputStream(sementara)) { o.write(baru.getBytes(StandardCharsets.UTF_8)); }
            return sementara.renameTo(new File(c.getFilesDir(), nama + "-" + BuildConfig.VERSION_CODE));
        } catch (Exception e) {
            return false;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    /** Berkas dari server member, tanpa bekal di dalam aplikasi. */
    static String simpanan(Context c, String nama) {
        try (InputStream i = new FileInputStream(new File(c.getFilesDir(), nama))) { return teks(i); } catch (IOException e) { return "{}"; }
    }

    static void simpan(Context c, String nama, String isi) throws IOException {
        File sementara = new File(c.getFilesDir(), nama + ".baru");
        try (FileOutputStream o = new FileOutputStream(sementara)) { o.write(isi.getBytes(StandardCharsets.UTF_8)); }
        if (!sementara.renameTo(new File(c.getFilesDir(), nama))) throw new IOException("tidak bisa disimpan");
    }

    /** Nomor rilis resmi terbaru (18 untuk v1.0.18), atau 0 bila tidak diketahui. GitHub mengalihkan releases/latest ke tag terbarunya, jadi tidak ada berkas yang perlu diperbarui tiap rilis. */
    static int rilisTerbaru() {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL("https://github.com/elhabsyihauto-ai/sugi-hub/releases/latest").openConnection();
            h.setInstanceFollowRedirects(false);
            h.setRequestMethod("HEAD");
            h.setConnectTimeout(12000);
            h.setReadTimeout(12000);
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("/tag/v1\\.0\\.(\\d{1,6})$").matcher(String.valueOf(h.getHeaderField("Location")));
            return m.find() ? Integer.parseInt(m.group(1)) : 0;
        } catch (Exception e) {
            return 0;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    static boolean sah(String nama, String t) {
        try {
            JSONObject o = new JSONObject(t);
            if (nama.equals("kabar.json")) return o.getJSONArray("kabar") != null;
            JSONArray s = o.getJSONArray("skill");
            if (nama.equals("gpt.json")) {
                for (int i = 0; i < s.length(); i++) if (s.getJSONObject(i).getString("id").isEmpty() || s.getJSONObject(i).getString("teks").isEmpty()) return false;
                return s.length() > 0;
            }
            if (s.length() == 0 || o.getJSONObject("aturan").getString("teks").isEmpty()) return false;
            for (int i = 0; i < s.length(); i++) {
                JSONObject x = s.getJSONObject(i);
                if (x.getString("id").isEmpty() || x.getString("teks").isEmpty() || x.getString("judul").isEmpty()) return false;
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Hasil: {judul, versi, teks}, atau null bila tidak ada. */
    static JSONObject cari(Context c, String id) {
        try {
            JSONObject k = new JSONObject(baca(c, "katalog.json"));
            JSONObject a = k.getJSONObject("aturan");
            JSONObject r = new JSONObject();
            if (id.startsWith("aturan")) {
                r.put("versi", a.getString("versi"));
                r.put("judul", "Semua aturan Sugi");
                if (id.equals("aturan")) return r.put("teks", a.getString("teks"));
                int n = id.equals("aturan-1") ? 0 : 1;
                r.put("judul", "Aturan Sugi, pesan " + (n + 1) + " dari 2");
                return r.put("teks", a.getJSONArray("cadangan").getString(n));
            }
            JSONArray s = k.getJSONArray("skill");
            for (int i = 0; i < s.length(); i++) if (s.getJSONObject(i).getString("id").equals(id)) return s.getJSONObject(i);
        } catch (Exception e) { /* tidak ditemukan */ }
        return null;
    }

    /** Alamat Canvas Sugi Studio AI. Hanya alamat Gemini yang diterima; selain itu dipakai alamat bawaan. */
    static String studio(Context c) {
        try {
            String u = new JSONObject(baca(c, "gpt.json")).getString("studio");
            if (u.startsWith("https://gemini.google.com/")) return u;
        } catch (Exception e) { /* pakai bawaan */ }
        return "https://gemini.google.com/share/7357bcc38138";
    }

    /** Teks skill versi ChatGPT, atau null bila tidak ada. */
    static String teksGpt(Context c, String id) {
        try {
            JSONArray s = new JSONObject(baca(c, "gpt.json")).getJSONArray("skill");
            for (int i = 0; i < s.length(); i++) if (s.getJSONObject(i).getString("id").equals(id)) return s.getJSONObject(i).getString("teks");
        } catch (Exception e) { /* tidak ditemukan */ }
        return null;
    }

    private static String teks(InputStream i) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        int n;
        while ((n = i.read(b)) > 0) {
            o.write(b, 0, n);
            if (o.size() > BATAS) throw new IOException("terlalu besar");
        }
        return new String(o.toByteArray(), StandardCharsets.UTF_8);
    }
}
