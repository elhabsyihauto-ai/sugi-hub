# Catatan kerja Sugi Paralel

Pemilik proyek pemula dan bekerja dari HP. Jawab dalam bahasa Indonesia sederhana. Jangan mengubah kode sebelum ia bilang "mulai" atau "kerjakan".

## Keputusan tetap
- Nama tampilan: Sugi Paralel (dulu Sugi Hub). Nama repo, `applicationId`, alias kunci, dan `window.SugiHub` sengaja tetap memakai nama lama; jangan diganti.
- Android dulu, tanpa kode akses, untuk semua member. Tema Hitam Emas sejak v1.0.8: dasar #0E0B07, kartu #221A0F tembus pandang, emas #D9971C ke #FFD873. Jangan memakai biru seperti Mizyan Konten.
- Semua skill dan aturan tersedia di semua akun.
- Tanpa fitur VPN, tanpa pindah akun otomatis saat kuota habis, tanpa mengirim pesan otomatis.
- Dalam teks untuk member, jangan menyinggung Muse gratis atau berbayar.

## Susunan
- `app/src/main/java/.../MainActivity.java`: layar akun, tab, pemasangan skill. Setiap akun = satu profil WebView (`WebViewCompat.setProfile`, dipanggil sebelum apa pun).
- `Akun.java` daftar akun · `Konten.java` katalog dan kabar · `Pemasang.java` skrip pengisi kolom chat · `Unduhan.java` simpan foto/video.
- `app/src/main/assets/`: tampilan daftar akun, skill, kabar. Berbicara ke Android lewat `window.SugiHub`. `latar/` = 63 gambar dinding buatan pemilik (Google Flow), `pintu/` = gambar pintu (muse, flow, capcut, dan claude kiriman pemilik, studio = robot ikon aplikasi, ChatGPT hanya `logo-gpt`), `skill/<id>.webp` = gambar bulat tiap skill (264 px); skill tanpa gambar memakai emoji `stiker`. Jembatan ini tidak boleh dipasang ke halaman Muse.
- `konten/`: isi yang bisa diperbarui tanpa APK baru. Alamat sumbernya di `Konten.SUMBER`.
- `index.html` (akar repo): halaman web skill di GitHub Pages, membaca `konten/katalog.json` yang sama. Tidak ikut masuk APK.
- Halaman awal = delapan pintu, yang besar hanya Sugi Studio dan Google Flow (permintaan pemilik), enam lainnya sama ukuran: Sugi Studio AI (paling menonjol atas permintaan pemilik; membuka Canvas Gemini lewat Chrome, alamatnya di `studio` pada `konten/gpt.json` supaya bisa diganti tanpa rilis, kodenya berbeda dari kode Sugi Paralel), Muse AI (`awal`), Google Flow (`flow`), ChatGPT (`gpt`, skillnya di layar `skill` dengan `gpt = true`), Suno, ElevenLabs, CapCut, dan Claude AI (hanya membuka aplikasinya; cadangan situs resminya, CapCut ke Play Store; nama paketnya wajib ada di `<queries>` manifest).
- Akun ChatGPT paling banyak 3 (`P`, disimpan lewat `simpanAkunGpt`): satu akun satu tempat (aplikasi ChatGPT, Chrome, Microsoft Edge), karena ChatGPT tidak bisa memilih akun lewat alamat dan login Google dilarang di WebView. Tanda plugin disimpan per akun.
- ChatGPT: `chatgpt.com/?q=<teks skill>` dibuka di Chrome, jadi kolom chat sudah terisi (terbukti di HP pemilik, akun gratis, 25 Des 2026); menekan Kirim tetap oleh pengguna. Teksnya juga disalin sebagai cadangan. Alamat dibatasi 7900 huruf (`BATAS_ALAMAT`, dijaga pembuatnya). GPT kustom tidak dipakai: OpenAI sudah menutupnya untuk akun pribadi. Aturan skill diringkas dari repo privat `sugi-studio-dapur` (folder `chatgpt/`), dan pemilik mengizinkan ringkasannya terbuka untuk umum. Teksnya di `konten/gpt.json` (26 skill, hasilnya prompt untuk Flow), dibuat dari `alat/buat-gpt.py`: ubah di sana, jangan di JSON-nya. Judul dan gambar dari `katalog.json`. Penjaganya `alat/uji-gpt.mjs`.
- Plugin Sugi Studio: pengguna mengunggah `sugi-studio-plugin.zip` sendiri di `chatgpt.com/plugins` (akun gratis bisa, wajib mode Situs desktop, tidak ada tombol berbagi). Untuk akun bertanda plugin, kartu hanya mengirim "Sugi Studio, mulai skill N: judul" (3 dari 3 berhasil di HP pemilik). Bawaannya tanpa plugin. Bila aplikasi ChatGPT tidak ada, jatuh ke Chrome. Aturan lengkap di aplikasi ChatGPT hanya disalin, tidak diisikan, karena belum terbukti utuh di sana. Plugin dipasang lewat browser. ZIP itu berisi aturan lengkap dari repo privat dan **hanya dibagikan pemilik kepada member: jangan pernah menaruhnya, isinya, atau tautannya di repo ini.** Baris pertama tiap teks di `gpt.json` harus tetap "Mulai skill N: judul" karena kalimat pendek diambil dari situ.
- Google melarang login di WebView, jadi Flow dibuka di Chrome lewat `https://labs.google/fx/tools/flow?authuser=<email>` (`bukaChrome`), satu tab Chrome per akun. Jangan menyamarkan WebView sebagai browser. Email disimpan di HP saja dan disamarkan di layar.
- Hanya akun yang sedang dipakai yang hidup (`lepasLain`), untuk hemat baterai dan memori. Halaman terakhirnya diingat di `jejak` dan dibuka lagi saat kembali. Penjaganya `alat/uji-hemat.mjs`.
- Login akun yang terbuka disimpan ke HP tiap 2 detik (`simpanBerkala`). Penjaganya `alat/uji-simpan.mjs`.
- Mikrofon: hanya audio, hanya `https://muse.ai`, hanya akun yang sedang terbuka (`mintaMikrofon`). Rekaman dihentikan saat pindah akun atau aplikasi ditinggal.
- Notifikasi kabar (`Pemberitahu.java`): `JobScheduler` tiap ±3 jam memeriksa `konten/kabar.json`; `id` paling atas yang baru memunculkan notifikasi di HP semua member. **Mendorong kabar baru ke `main` berarti mengirim notifikasi ke semua member, jadi harus disetujui pemilik dulu.** Isi kabar: `id`, `tanggal`, `judul`, `isi`, `tautan` (https, boleh kosong), `tombol` (opsional, misalnya "▶️ Tonton video"). Jangan menaruh link plugin di sana karena terbuka untuk umum. Penjaganya `alat/uji-kabar.mjs`.
- Ikon aplikasi (`drawable-nodpi/ikon_robot.webp`, dipilih pemilik: kepala sampai dada, tangan dan kuas harus terlihat) sekaligus `assets/logo.webp` di samping nama pada halaman awal. Ikon kecil di notifikasi tetap huruf S satu warna, karena Android hanya menerima siluet.
- Kode member (`Kunci.java`): seluruh aplikasi tertutup sampai kode member benar; tiap member punya kode sendiri, dikelola pemilik di halaman admin web member (tab Member). Diperiksa ulang tiap 12 jam: kode yang dihapus admin mengunci lagi, gangguan internet atau server tidak pernah mengunci, akun di HP tidak dihapus. Alamat servernya dari GitHub Secrets `SUGI_SERVER` dan `SUGI_SERVER_KUNCI`; **jangan menulis alamat server atau alamat web member di repo**, karena pemilik ingin web itu hanya untuk member. Versi uji memakai server tiruan di port 8787. Penjaganya `alat/uji-kunci.mjs`; uji lain memakai `pasang()` yang sudah terisi kode.
- Calon rilis: jalankan `rakit.yml` dengan `calon=true` supaya pemilik mencoba dulu; `releases/latest` tidak berubah, jadi member tidak diberi tahu. Setelah disetujui, jadikan resmi tanpa merakit ulang: pemilik membuka halaman ubah rilis itu, memilih label **Latest**, lalu Update release (sesi Claude tidak diizinkan mengubah rilis).
- Nomor versi tampil di halaman awal. Tombol "Versi baru" muncul bila nomor rilis terbaru di GitHub (`releases/latest`, `Konten.rilisTerbaru`) lebih besar dari versi terpasang; pengguna mengunduh dan memasang sendiri. Karena itu nama tag `v1.0.N` dan berkas `SugiParalel-v1.0.N.apk` jangan diubah.
- Sebelum merilis perubahan di `app/`: unggah dengan `[skip ci]`, jalankan workflow "Uji di Android virtual", baru jalankan "Rakit APK".

- Induk tema Android harus tetap `Light`: WebView Muse mengikuti terang/gelapnya.

## Aturan
- Jangan pernah menaruh kunci tanda tangan atau sandinya di repo. Jangan mengganti kunci: APK dengan kunci lain tidak bisa memperbarui yang sudah terpasang.
- Belum pernah diuji di perangkat asli sebelum rakitan pertama. Bila rakitan GitHub gagal, baca log langkah "Rakit" lalu perbaiki.
