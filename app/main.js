const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, nativeImage, screen, powerMonitor, desktopCapturer, systemPreferences, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const dgram = require('dgram');

const TEST = !!process.env.MOLA_TEST;
if (process.env.MOLA_VERI) app.setPath('userData', process.env.MOLA_VERI);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();

const SUNUCU = process.env.MOLA_SUNUCU || 'https://ntfy.sh';
const EFEKTLER = { gercek: 'Gerçek cam (ekranı kırar)', yuruyen: 'Yürüyen fincan (ekranı iter)', paket: 'Tam paket', cam: 'Kırık cam', sarsinti: 'Sarsıntı', konfeti: 'Konfeti', siren: 'Siren' };
const EKRANLI = ['gercek', 'yuruyen'];
const KISAYOLLAR = ['CommandOrControl+Shift+M', 'CommandOrControl+Alt+M', 'Alt+Shift+M', 'F9'];
const CEVAPLAR = ['Geliyorum', '5 dakika', 'Gelemem'];
const MAC = process.platform === 'darwin';

let ayar, tray, ayarWin, kartWin, kartZaman, katmanlar = [], katmanZaman;
let akis = null, nesil = 0, yenidenMs = 1000, bagli = false, bekci, sonGonderim = 0;
let yerel = null, yerelAcik = false;
const gorulen = new Map();
const PORT = Number(process.env.MOLA_PORT) || 47811;
const INTERNET = process.env.MOLA_INTERNET !== '0';

const log = (...a) => { if (TEST) console.log('[mola]', ...a); };
const kisalt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

// ---------- ayarlar ----------
function yeniKod() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const parca = () => Array.from(crypto.randomBytes(4), (b) => abc[b % abc.length]).join('');
  return `mola-${parca()}-${parca()}-${parca()}`;
}
const ayarYolu = () => path.join(app.getPath('userData'), 'ayar.json');
function ayarOku() {
  const vars = {
    id: crypto.randomBytes(8).toString('hex'), ad: kisalt(os.userInfo().username, 24) || 'Biri', kanal: yeniKod(),
    efekt: 'gercek', ses: true, rahatsizEtme: false, kisayol: KISAYOLLAR[0], acilista: true, ilk: true,
  };
  try { Object.assign(vars, JSON.parse(fs.readFileSync(ayarYolu(), 'utf8'))); } catch (_) {}
  if (!EFEKTLER[vars.efekt]) vars.efekt = 'gercek';
  if (!KISAYOLLAR.includes(vars.kisayol)) vars.kisayol = KISAYOLLAR[0];
  return vars;
}
function ayarYaz() {
  try { fs.mkdirSync(path.dirname(ayarYolu()), { recursive: true }); fs.writeFileSync(ayarYolu(), JSON.stringify(ayar, null, 2)); } catch (e) { log('ayar yazılamadı', e.message); }
}
const konu = () => 'mola' + crypto.createHash('sha256').update('mola-zili:' + ayar.kanal.trim().toLowerCase()).digest('hex').slice(0, 32);

// ---------- haberleşme ----------
function istek(yol, secenek, govde) {
  const u = new URL(SUNUCU + yol);
  const lib = u.protocol === 'http:' ? require('http') : require('https');
  const req = lib.request(u, { ...secenek, headers: { 'User-Agent': 'MolaZili/1.0', ...(secenek.headers || {}) } });
  if (govde != null) req.write(govde);
  req.end();
  return req;
}
function durumBildir() { menuKur(); if (ayarWin) ayarWin.webContents.send('ayar:durum', { bagli, yerel: yerelAcik }); }
function durum(yeni) {
  if (bagli === yeni) return;
  bagli = yeni; log(yeni ? 'bağlandı' : 'bağlantı koptu'); durumBildir();
}
// ---------- yerel ağ (aynı Wi-Fi ya da kablo): doğrudan, internetsiz ----------
const imza = (govde) => crypto.createHmac('sha256', 'mola-zili:' + ayar.kanal.trim().toLowerCase()).update(govde).digest('hex');
function yayinAdresleri() {
  const set = new Set(['255.255.255.255']);
  for (const liste of Object.values(os.networkInterfaces())) for (const a of liste || []) {
    if (a.family !== 'IPv4' || a.internal) continue;
    const ip = a.address.split('.').map(Number), mk = a.netmask.split('.').map(Number);
    set.add(ip.map((b, i) => (b | (~mk[i] & 255))).join('.'));
  }
  return [...set];
}
function yerelKur() {
  if (yerel) { try { yerel.close(); } catch (_) {} yerel = null; }
  yerelAcik = false;
  const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  s.on('error', (e) => { log('yerel ağ hatası', e.code || e.message); if (yerel === s) { yerelAcik = false; yerel = null; durumBildir(); setTimeout(yerelKur, 15000); } try { s.close(); } catch (_) {} });
  s.on('message', (buf) => {
    if (buf.length > 4000) return;
    let z; try { z = JSON.parse(buf.toString('utf8')); } catch (_) { return; }
    if (!z || z.k !== konu() || typeof z.d !== 'string' || typeof z.i !== 'string') return;
    const beklenen = Buffer.from(imza(z.d)), gelen = Buffer.from(z.i);
    if (beklenen.length !== gelen.length || !crypto.timingSafeEqual(beklenen, gelen)) return;
    let p; try { p = JSON.parse(z.d); } catch (_) { return; }
    isle(p, 'yerel');
  });
  s.bind(PORT, () => { try { s.setBroadcast(true); } catch (_) {} yerelAcik = true; log('yerel ağ dinleniyor', PORT); durumBildir(); });
  yerel = s;
}
function yerelGonder(govde) {
  if (!yerel || !yerelAcik) return;
  const paket = Buffer.from(JSON.stringify({ k: konu(), d: govde, i: imza(govde) }));
  const adresler = yayinAdresleri();
  // UDP kaybolabilir: aynı paketi üç kez yolla, alan taraf numarasına bakıp tekini işler
  [0, 120, 400].forEach((ms) => setTimeout(() => { for (const a of adresler) { try { yerel.send(paket, PORT, a, () => {}); } catch (_) {} } }, ms));
}
function baglan() {
  if (!INTERNET) return;
  const ben = ++nesil;
  if (akis) { try { akis.destroy(); } catch (_) {} akis = null; }
  clearTimeout(bekci);
  const tekrar = () => {
    if (ben !== nesil) return;
    nesil++; durum(false);
    setTimeout(baglan, yenidenMs); yenidenMs = Math.min(yenidenMs * 2, 30000);
  };
  const bekle = () => { clearTimeout(bekci); bekci = setTimeout(() => { log('sessizlik, yeniden bağlanıyor'); tekrar(); }, 150000); };
  const req = istek(`/${konu()}/json`, { method: 'GET' });
  req.on('response', (res) => {
    if (res.statusCode !== 200) { res.resume(); return tekrar(); }
    yenidenMs = 1000; durum(true); bekle();
    let tampon = '';
    res.setEncoding('utf8');
    res.on('data', (d) => {
      if (ben !== nesil) return;
      bekle(); tampon += d;
      if (tampon.length > 200000) tampon = '';
      let i;
      while ((i = tampon.indexOf('\n')) >= 0) { const s = tampon.slice(0, i); tampon = tampon.slice(i + 1); if (s.trim()) satir(s); }
    });
    res.on('end', tekrar); res.on('error', tekrar);
  });
  req.on('error', tekrar);
  akis = req;
}
function satir(s) {
  let m, p;
  try { m = JSON.parse(s); } catch (_) { return; }
  if (m.event !== 'message' || typeof m.message !== 'string') return;
  try { p = JSON.parse(m.message); } catch (_) { return; }
  isle(p, 'internet');
}
function isle(p, yol) {
  if (!p || p.v !== 1 || p.kimden === ayar.id || typeof p.n !== 'string') return;
  const simdi = Date.now();
  for (const [k, t] of gorulen) if (simdi - t > 120000) gorulen.delete(k);
  if (gorulen.has(p.n)) return;
  gorulen.set(p.n, simdi);
  const ad = kisalt(p.ad, 24) || 'Biri';
  log('geldi', p.tur, ad, yol);
  if (p.tur === 'mola') {
    const efekt = EFEKTLER[p.efekt] ? p.efekt : 'paket';
    if (ayar.rahatsizEtme) return yayinla({ tur: 'cevap', kime: p.kimden, metin: 'Şu an rahatsız etme modunda' });
    katmanAc({ efekt, ad });
    kartAc({ tip: 'cagri', ad, kime: p.kimden, cevaplar: CEVAPLAR });
  } else if (p.tur === 'cevap' && (!p.kime || p.kime === ayar.id)) {
    kartAc({ tip: 'bilgi', ad, metin: kisalt(p.metin, 60) });
  }
}
function yayinla(veri) {
  const govde = JSON.stringify({ v: 1, n: crypto.randomBytes(8).toString('hex'), kimden: ayar.id, ad: ayar.ad, ...veri });
  yerelGonder(govde);
  if (!INTERNET) return;
  const sessiz = yerelAcik; // yerel ağ açıksa internet hatası için uyarı gösterme
  const req = istek(`/${konu()}`, { method: 'POST', headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache': 'no' } }, govde);
  req.on('response', (res) => { res.resume(); log('gönderildi', veri.tur, res.statusCode); if (res.statusCode !== 200 && !sessiz) kartAc({ tip: 'hata', metin: 'Gönderilemedi (sunucu ' + res.statusCode + ')' }); });
  req.on('error', () => { if (!sessiz) kartAc({ tip: 'hata', metin: 'Gönderilemedi: ağ bağlantısını kontrol et' }); });
}
function molaGonder(efekt) {
  const simdi = Date.now();
  if (simdi - sonGonderim < 5000) return kartAc({ tip: 'hata', metin: 'Biraz bekle, az önce gönderdin' });
  sonGonderim = simdi;
  yayinla({ tur: 'mola', efekt: EFEKTLER[efekt] ? efekt : ayar.efekt });
  kartAc({ tip: 'gitti', metin: 'Mola çağrısı gönderildi' });
}

// ---------- pencereler ----------
const tercih = () => ({ preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false });
function katmanKapat() {
  clearTimeout(katmanZaman);
  for (const w of katmanlar) if (!w.isDestroyed()) w.destroy();
  katmanlar = [];
  try { globalShortcut.unregister('Escape'); } catch (_) {}
}
// Gerçek cam ve yürüyen fincan için ekranın o anki görüntüsü alınır. Görüntü bilgisayardan çıkmaz,
// yalnızca efekt penceresine verilir. Mac'te Ekran Kaydı izni yoksa null döner, efekt saydam sürüme düşer.
const ekranIzni = () => !MAC || systemPreferences.getMediaAccessStatus('screen') === 'granted';
async function ekranYakala() {
  const sonuc = {};
  try {
    if (process.env.MOLA_EKRAN) { const veri = 'data:image/png;base64,' + fs.readFileSync(process.env.MOLA_EKRAN).toString('base64'); for (const d of screen.getAllDisplays()) sonuc[d.id] = veri; return sonuc; }
    if (!ekranIzni()) { desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } }).catch(() => {}); return sonuc; }
    const ekranlar = screen.getAllDisplays();
    let en = 0, boy = 0;
    for (const d of ekranlar) { en = Math.max(en, d.size.width * d.scaleFactor); boy = Math.max(boy, d.size.height * d.scaleFactor); }
    const k = Math.min(1, 2560 / Math.max(en, boy));
    const kaynaklar = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(en * k), height: Math.round(boy * k) } });
    ekranlar.forEach((d, i) => {
      const src = kaynaklar.find((s) => s.display_id === String(d.id)) || (kaynaklar.length === ekranlar.length ? kaynaklar[i] : null);
      if (src && !src.thumbnail.isEmpty()) sonuc[d.id] = 'data:image/jpeg;base64,' + src.thumbnail.toJPEG(88).toString('base64');
    });
  } catch (e) { log('ekran alınamadı', e.message); }
  return sonuc;
}
let katmanSira = 0;
async function katmanAc(veri) {
  const sira = ++katmanSira;
  const goruntu = EKRANLI.includes(veri.efekt) ? await ekranYakala() : {};
  if (sira !== katmanSira) return;
  katmanKapat();
  const ana = screen.getPrimaryDisplay().id;
  for (const d of screen.getAllDisplays()) {
    const w = new BrowserWindow({
      x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
      transparent: true, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true,
      hasShadow: false, show: false, enableLargerThanScreen: true, fullscreenable: false, roundedCorners: false, webPreferences: tercih(),
    });
    w.setIgnoreMouseEvents(true);
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
    w.setBounds(d.bounds);
    w.loadFile(path.join(__dirname, 'overlay.html'));
    w.webContents.once('did-finish-load', () => {
      if (w.isDestroyed()) return;
      w.showInactive();
      w.webContents.send('oynat', { ...veri, ekran: goruntu[d.id] || null, sesli: ayar.ses && d.id === ana });
    });
    katmanlar.push(w);
  }
  try { globalShortcut.register('Escape', katmanKapat); } catch (_) {}
  katmanZaman = setTimeout(katmanKapat, 13000);
  log('efekt', veri.efekt, katmanlar.length, 'ekran görüntüsü', Object.keys(goruntu).length);
}
function kartAc(veri) {
  clearTimeout(kartZaman);
  const alan = screen.getPrimaryDisplay().workArea;
  const en = 380, boy = veri.tip === 'cagri' ? 176 : 96;
  const yer = { x: alan.x + alan.width - en - 16, y: alan.y + 16, width: en, height: boy };
  const yolla = () => { if (kartWin && !kartWin.isDestroyed()) { kartWin.setBounds(yer); kartWin.webContents.send('kart', { ...veri, sesli: ayar.ses }); kartWin.showInactive(); kartWin.moveTop(); } };
  if (kartWin && !kartWin.isDestroyed()) yolla();
  else {
    kartWin = new BrowserWindow({ ...yer, frame: false, transparent: true, resizable: false, skipTaskbar: true, show: false, hasShadow: false, fullscreenable: false, webPreferences: tercih() });
    kartWin.setAlwaysOnTop(true, 'screen-saver', 1);
    kartWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
    kartWin.loadFile(path.join(__dirname, 'kart.html'));
    kartWin.webContents.once('did-finish-load', yolla);
    kartWin.on('closed', () => { kartWin = null; });
  }
  kartZaman = setTimeout(kartKapat, veri.tip === 'cagri' ? 30000 : 6000);
  log('kart', veri.tip, veri.metin || '');
}
function kartKapat() { clearTimeout(kartZaman); if (kartWin && !kartWin.isDestroyed()) kartWin.hide(); }
function ayarAc() {
  if (ayarWin) { ayarWin.show(); ayarWin.focus(); return; }
  ayarWin = new BrowserWindow({ width: 460, height: 720, useContentSize: true, resizable: false, title: 'Mola Zili', fullscreenable: false, maximizable: false, autoHideMenuBar: true, webPreferences: tercih() });
  ayarWin.setMenuBarVisibility(false);
  ayarWin.loadFile(path.join(__dirname, 'ayar.html'));
  ayarWin.on('closed', () => { ayarWin = null; });
}

// ---------- tepsi ----------
function kisayolKur() {
  globalShortcut.unregisterAll();
  let tamam = false;
  try { tamam = globalShortcut.register(ayar.kisayol, () => molaGonder(ayar.efekt)); } catch (_) {}
  if (katmanlar.length) { try { globalShortcut.register('Escape', katmanKapat); } catch (_) {} }
  return tamam;
}
const kisayolYazi = () => ayar.kisayol.replace('CommandOrControl', MAC ? '⌘' : 'Ctrl').replace('Shift', MAC ? '⇧' : 'Shift').replace('Alt', MAC ? '⌥' : 'Alt').replace(/\+/g, MAC ? '' : '+');
function menuKur() {
  if (!tray) return;
  const efektler = (fn) => Object.entries(EFEKTLER).map(([k, ad]) => ({ label: ad, click: () => fn(k) }));
  tray.setToolTip('Mola Zili' + (bagli || yerelAcik ? '' : ' (bağlantı yok)'));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Yerel ağ: ' + (yerelAcik ? 'açık' : 'kapalı') + '   İnternet: ' + (bagli ? 'bağlı' : 'yok'), enabled: false },
    { type: 'separator' },
    { label: `Mola çağır  (${kisayolYazi()})`, click: () => molaGonder(ayar.efekt) },
    { label: 'Efekt seçerek çağır', submenu: efektler(molaGonder) },
    { label: 'Kendi ekranımda dene', submenu: efektler((k) => katmanAc({ efekt: k, ad: ayar.ad })) },
    { type: 'separator' },
    { label: 'Rahatsız etme', type: 'checkbox', checked: ayar.rahatsizEtme, click: (m) => { ayar.rahatsizEtme = m.checked; ayarYaz(); simgeKur(); } },
    { label: 'Ses', type: 'checkbox', checked: ayar.ses, click: (m) => { ayar.ses = m.checked; ayarYaz(); } },
    { label: 'Ayarlar…', click: ayarAc },
    ...(ekranIzni() ? [] : [{ label: 'Gerçek cam için ekran izni ver…', click: izinAc }]),
    { type: 'separator' },
    { label: 'Çıkış', click: () => app.quit() },
  ]));
}
function izinAc() { desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } }).catch(() => {}); shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture'); }
function simgeKur() {
  const ad = MAC ? 'trayTemplate.png' : (ayar.rahatsizEtme ? 'tray-sessiz.png' : 'tray.png');
  const img = nativeImage.createFromPath(path.join(__dirname, 'simge', ad));
  if (MAC) img.setTemplateImage(true);
  if (!tray) { tray = new Tray(img); if (!MAC) tray.on('click', () => tray.popUpContextMenu()); } else tray.setImage(img);
  if (MAC) tray.setTitle(ayar.rahatsizEtme ? ' sessiz' : '');
  menuKur();
}
function acilisKur() { try { if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!ayar.acilista }); } catch (_) {} }

// ---------- ipc ----------
ipcMain.handle('ayar:al', () => ({ ayar: { ad: ayar.ad, kanal: ayar.kanal, efekt: ayar.efekt, kisayol: ayar.kisayol, acilista: ayar.acilista }, efektler: EFEKTLER, kisayollar: KISAYOLLAR, bagli, yerel: yerelAcik, mac: MAC, ekranIzni: ekranIzni() }));
ipcMain.on('izin', izinAc);
ipcMain.handle('ayar:yenikod', () => yeniKod());
ipcMain.handle('ayar:kaydet', (_e, y) => {
  const kanal = kisalt(y && y.kanal, 64);
  if (kanal.length < 8) return { tamam: false, hata: 'Kanal kodu en az 8 karakter olmalı.' };
  const kanalDegisti = kanal !== ayar.kanal;
  ayar.ad = kisalt(y.ad, 24) || ayar.ad; ayar.kanal = kanal;
  if (EFEKTLER[y.efekt]) ayar.efekt = y.efekt;
  if (KISAYOLLAR.includes(y.kisayol)) ayar.kisayol = y.kisayol;
  ayar.acilista = !!y.acilista; ayar.ilk = false;
  ayarYaz(); acilisKur();
  const k = kisayolKur(); menuKur();
  if (kanalDegisti) { durum(false); yenidenMs = 1000; baglan(); }
  return { tamam: true, uyari: k ? '' : 'Bu kısayol başka bir uygulamada kullanılıyor, başka birini seç.' };
});
ipcMain.on('dene', (_e, efekt) => katmanAc({ efekt: EFEKTLER[efekt] ? efekt : ayar.efekt, ad: ayar.ad }));
ipcMain.on('yolla', (_e, efekt) => molaGonder(efekt));
ipcMain.on('kart:cevap', (_e, v) => { if (v && CEVAPLAR.includes(v.metin)) yayinla({ tur: 'cevap', kime: kisalt(v.kime, 32), metin: v.metin }); kartKapat(); katmanKapat(); });
ipcMain.on('kart:kapat', kartKapat);
ipcMain.on('bitti', (e) => { const w = BrowserWindow.fromWebContents(e.sender); if (w && katmanlar.includes(w)) { katmanlar = katmanlar.filter((x) => x !== w); w.destroy(); if (!katmanlar.length) katmanKapat(); } });

// ---------- başlangıç ----------
app.on('second-instance', ayarAc);
app.on('window-all-closed', () => {});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.whenReady().then(() => {
  ayar = ayarOku();
  const ilk = ayar.ilk;
  ayarYaz();
  if (MAC && app.dock) app.dock.hide();
  simgeKur(); kisayolKur(); acilisKur(); yerelKur(); baglan();
  powerMonitor.on('resume', () => { yenidenMs = 1000; yerelKur(); baglan(); });
  if (ilk || process.env.MOLA_AYAR) ayarAc();
  if (TEST && process.env.MOLA_KANCA) require(process.env.MOLA_KANCA)({ app, katmanAc, kartAc, molaGonder, ayar, get katmanlar() { return katmanlar; }, get kartWin() { return kartWin; }, get ayarWin() { return ayarWin; } });
});
