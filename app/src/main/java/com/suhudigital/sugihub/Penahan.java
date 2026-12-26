package com.suhudigital.sugihub;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

/** Menahan aplikasi tetap hidup sebentar saat pengguna keluar, misalnya mengambil kode login di email. */
public class Penahan extends Service {
    /** Batas dari Android untuk layanan singkat sekitar 3 menit. Berhenti sendiri sedikit sebelum itu. */
    private static final long LAMA = 170_000;
    private static final String SALURAN = "menunggu-2";
    private final Handler utas = new Handler(Looper.getMainLooper());

    /** Dipanggil saat aplikasi masih terlihat, jadi cukup startService. */
    static void mulai(Activity a) {
        try { a.startService(new Intent(a, Penahan.class)); } catch (RuntimeException e) { /* tanpa penahan, halaman tetap dipulihkan */ }
    }

    static void berhenti(Context c) { c.stopService(new Intent(c, Penahan.class)); }

    @Override
    public int onStartCommand(Intent i, int bendera, int id) {
        utas.removeCallbacksAndMessages(null);
        utas.postDelayed(this::stopSelf, LAMA);
        try {
            NotificationManager m = getSystemService(NotificationManager.class);
            NotificationChannel s = new NotificationChannel(SALURAN, "Menunggu kamu kembali", NotificationManager.IMPORTANCE_LOW);
            s.setShowBadge(false); // tanda di ikon hanya untuk kabar baru
            m.createNotificationChannel(s);
            m.deleteNotificationChannel("menunggu"); // saluran lama, tandanya tidak bisa diubah
            Intent buka = new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            Notification n = new Notification.Builder(this, SALURAN)
                .setSmallIcon(R.drawable.ikon_notif)
                .setContentTitle("Halaman Muse masih terbuka")
                .setContentText("Ketuk untuk kembali ke Sugi Paralel.")
                .setContentIntent(PendingIntent.getActivity(this, 0, buka, PendingIntent.FLAG_IMMUTABLE))
                .build();
            if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE);
            else startForeground(1, n);
        } catch (RuntimeException e) { stopSelf(); }
        return START_NOT_STICKY;
    }

    @Override public void onTimeout(int id) { stopSelf(); }

    @Override public void onDestroy() { utas.removeCallbacksAndMessages(null); super.onDestroy(); }

    @Override public IBinder onBind(Intent i) { return null; }
}
