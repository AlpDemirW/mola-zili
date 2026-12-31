// Mac (arm64, x64) ve Windows (x64) paketlerini üretip dist/ altına zip'ler.
// Linux'ta da çalışır; GitHub Actions bunu kullanır.
const { packager } = require('@electron/packager');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const hedefler = [['darwin', 'arm64', 'MolaZili-mac-arm64'], ['darwin', 'x64', 'MolaZili-mac-x64'], ['win32', 'x64', 'MolaZili-windows-x64']];
const sec = process.argv.slice(2);
function dolas(dizin, fn) { for (const e of fs.readdirSync(dizin, { withFileTypes: true })) { const p = path.join(dizin, e.name); if (e.isSymbolicLink()) continue; if (fn(p, e) !== false && e.isDirectory()) dolas(p, fn); } }

(async () => {
  fs.rmSync('dist', { recursive: true, force: true });
  for (const [platform, arch, ad] of hedefler) {
    if (sec.length && !sec.includes(ad)) continue;
    const [cikti] = await packager({
      dir: 'app', name: 'Mola Zili', out: 'dist/tmp', overwrite: true, asar: true, prune: true, quiet: true, platform, arch,
      electronVersion: require('electron/package.json').version, appBundleId: 'local.mola.zili',
      extendInfo: { LSUIElement: true, NSLocalNetworkUsageDescription: 'Mola Zili, aynı ağdaki arkadaşının bilgisayarına mola çağrısı gönderir.' },
    });
    // kullanılmayan dil dosyalarını at: paket küçülsün
    dolas(cikti, (p, e) => {
      if (e.isDirectory() && p.endsWith('.lproj') && !/[\\/](en|tr)\.lproj$/.test(p)) { fs.rmSync(p, { recursive: true }); return false; }
      if (e.isFile() && /[\\/]locales[\\/].+\.pak$/.test(p) && !/(en-US|tr)\.pak$/.test(p)) fs.rmSync(p);
      if (e.isFile() && e.name === 'LICENSES.chromium.html') fs.rmSync(p);
    });
    const zip = path.resolve('dist', ad + '.zip');
    if (platform === 'darwin') execFileSync('zip', ['-qry', zip, 'Mola Zili.app'], { cwd: cikti });
    else execFileSync('zip', ['-qr', zip, '.'], { cwd: cikti });
    console.log(ad + '.zip', (fs.statSync(zip).size / 1e6).toFixed(0) + ' MB');
  }
  fs.rmSync('dist/tmp', { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
