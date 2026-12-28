const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('Bilah', {kirim: (a, id) => ipcRenderer.send('bilah', a, id), saat: (n, f) => ipcRenderer.on('bilah-' + n, (_, x) => f(x))});
