package com.suhudigital.sugihub;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;

/** Memeriksa kabar baru beberapa kali sehari, juga saat aplikasi ditutup, lalu memberi tahu lewat notifikasi. Tidak mengirim data apa pun. */
public class Pemberitahu extends JobService {
    static final String BUKA_KABAR = "buka-kabar";
    private static final int TUGAS = 7, NOTIF = 2;
    private static final long JARAK = 3 * 60 * 60_000L;
    private static final String SALURAN = "kabar";

    /** Dipanggil tiap aplikasi dibuka. Jadwal yang sudah ada tidak diulang dari awal. */
    static void jadwalkan(Context c) {
        c.getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(SALURAN, "Kabar dan video baru", NotificationManager.IMPORTANCE_DEFAULT));
        JobScheduler j = c.getSystemService(JobScheduler.class);
        if (j.getPendingJob(TUGAS) != null) return;
        j.schedule(new JobInfo.Builder(TUGAS, new ComponentName(c, Pemberitahu.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(JARAK).setPersisted(true).build());
    }

    static boolean aktif(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        NotificationChannel s = n.getNotificationChannel(SALURAN);
        return n.areNotificationsEnabled() && (s == null || s.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    static void hapus(Context c) { c.getSystemService(NotificationManager.class).cancel(NOTIF); }

    /** Kabar yang sudah tampil di dalam aplikasi tidak perlu diberitahukan lagi. */
    static void tandai(Context c) {
        JSONArray k = daftar(c);
        if (k.length() > 0) simpan(c, k.optJSONObject(0).optString("id"));
    }

    @Override public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            try { periksa(getApplicationContext()); } catch (RuntimeException e) { /* dicoba lagi di jadwal berikutnya */ }
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters p) { return false; }

    private static void periksa(Context c) {
        Konten.perbarui(c, "kabar.json");
        JSONArray k = daftar(c);
        String lama = c.getSharedPreferences("kabar", MODE_PRIVATE).getString("terakhir", "");
        if (k.length() == 0 || k.optJSONObject(0).optString("id").equals(lama)) return;
        // Tanpa izin, kabarnya tidak ditandai, jadi tetap diberitahukan setelah pengguna mengizinkan.
        if (!lama.isEmpty() && !aktif(c)) return;
        int baru = 1;
        for (int i = 1; i < k.length(); i++) if (k.optJSONObject(i).optString("id").equals(lama)) baru = i;
        simpan(c, k.optJSONObject(0).optString("id"));
        if (!lama.isEmpty()) beritahu(c, k.optJSONObject(0), baru);
    }

    private static void beritahu(Context c, JSONObject x, int jumlah) {
        int tetap = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        Intent buka = new Intent(c, MainActivity.class).setAction(BUKA_KABAR).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        String isi = x.optString("isi"), tautan = x.optString("tautan");
        Notification.Builder n = new Notification.Builder(c, SALURAN)
            .setSmallIcon(R.drawable.ikon_notif).setColor(0xFFE9AE3C)
            .setContentTitle(x.optString("judul")).setContentText(isi)
            .setStyle(new Notification.BigTextStyle().bigText(isi))
            .setNumber(jumlah).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 1, buka, tetap));
        if (tautan.startsWith("https://")) n.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ikon_notif),
            x.optString("tombol", "Buka tautan"), PendingIntent.getActivity(c, 2, new Intent(Intent.ACTION_VIEW, Uri.parse(tautan)), tetap)).build());
        c.getSystemService(NotificationManager.class).notify(NOTIF, n.build());
    }

    private static JSONArray daftar(Context c) {
        try { return new JSONObject(Konten.baca(c, "kabar.json")).getJSONArray("kabar"); } catch (Exception e) { return new JSONArray(); }
    }

    private static void simpan(Context c, String id) { c.getSharedPreferences("kabar", MODE_PRIVATE).edit().putString("terakhir", id).apply(); }
}
