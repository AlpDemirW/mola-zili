const { contextBridge, ipcRenderer } = require('electron');
const DINLE = ['oynat', 'kart', 'ayar:durum'];
const CAGIR = ['ayar:al', 'ayar:kaydet', 'ayar:yenikod'];
const GONDER = ['kart:cevap', 'kart:kapat', 'dene', 'bitti', 'yolla', 'izin'];
contextBridge.exposeInMainWorld('mola', {
  on: (k, f) => { if (DINLE.includes(k)) ipcRenderer.on(k, (_e, v) => f(v)); },
  cagir: (k, v) => (CAGIR.includes(k) ? ipcRenderer.invoke(k, v) : Promise.reject(new Error('izin yok'))),
  gonder: (k, v) => { if (GONDER.includes(k)) ipcRenderer.send(k, v); },
});
