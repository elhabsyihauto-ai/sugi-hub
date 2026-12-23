# Sugi Paralel by Suhu Digital

Aplikasi Android untuk membuka beberapa akun Muse milik sendiri, lengkap dengan 35 skill dan aturan Sugi.

- Login setiap akun tersimpan terpisah, hanya di HP pengguna. Aplikasi tidak membaca atau mengirim sandi.
- Pintu Google Flow membuka Flow di Chrome dengan akun yang dipilih. Login akun Google dilakukan pengguna di Chrome.
- Skill mengisi kolom chat Muse. Pengguna sendiri yang menekan kirim.
- Tidak ada fitur VPN dan tidak ada pindah akun otomatis.

## Mendapatkan APK
Setiap perubahan di cabang `main` dirakit otomatis. Hasilnya ada di halaman **Releases**.
- Tanpa kunci: `SugiParalel-UJI-...apk`, hanya untuk uji coba.
- Dengan kunci (`SUGI_KUNCI` dan `SUGI_SANDI` di Settings > Secrets and variables > Actions): `SugiParalel-...apk`, versi resmi.

## Mengubah skill, aturan, atau kabar
- `konten/katalog.json`: skill dan aturan. Naikkan `versi` setiap kali isinya berubah. `stiker` berisi satu emoji untuk kartu skill.
- `konten/kabar.json`: kabar terbaru ditaruh paling atas, dengan `id` baru.

Aplikasi mengambil isi folder `konten/` saat dibuka, jadi member tidak perlu memasang ulang APK. Syaratnya repo ini publik.

## Halaman web skill
`index.html` menampilkan skill dari `konten/katalog.json` untuk iPhone, Mac, dan Windows: pilih, salin, tempel di Muse. Diterbitkan dengan GitHub Pages (cabang `main`, folder `/ (root)`). Mengubahnya tidak merakit APK baru.
