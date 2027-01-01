// Jembatan antara tampilan dan aplikasi, nama fungsinya sama dengan versi Android. Tidak pernah dipasang ke halaman Muse.
const {contextBridge, ipcRenderer} = require('electron');
const FUNGSI = ['data', 'katalog', 'kabar', 'tambah', 'buka', 'nama', 'catatan', 'kuota', 'hapus', 'pasang', 'salin', 'terkunci', 'masukKode', 'notifikasiAktif', 'mintaNotifikasi',
  'kabarDibaca', 'dariNotifikasi', 'tutup', 'tautan', 'flow', 'simpanFlow', 'bukaFlow', 'gpt', 'salinGpt', 'akunGpt', 'simpanAkunGpt', 'bukaGpt', 'pluginGpt', 'bukaStudio', 'bukaCapcut',
  'bukaClaude', 'akunClaude', 'simpanAkunClaude', 'halamanPluginClaude', 'simpanPlugin', 'tema', 'gambarTema', 'perbaruiTema', 'bukaSuno', 'bukaEleven', 'masukGoogle', 'perbarui'];
contextBridge.exposeInMainWorld('SugiHub', Object.fromEntries(FUNGSI.map(n => [n, (...a) => ipcRenderer.sendSync('sugi', n, a)])));
