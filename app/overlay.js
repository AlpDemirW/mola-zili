'use strict';
(() => {
  const c = document.getElementById('c');
  const g = c.getContext('2d');
  const sahne = document.getElementById('sahne');
  const ipucu = document.getElementById('ipucu');
  let W = 0, H = 0, D = 1;
  function boyut() {
    D = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    c.width = Math.round(W * D); c.height = Math.round(H * D);
    g.setTransform(D, 0, 0, D, 0, 0);
  }
  boyut();
  window.addEventListener('resize', boyut);

  const SARI = '#ffd23a', KOYU = '#10131f', KREM = '#fcf7e6';
  const sinirla = (x, a, b) => Math.max(a, Math.min(b, x));
  const yumusak = (x) => { x = sinirla(x, 0, 1); return x * x * (3 - 2 * x); };
  // tohumlu rastgele: çatlaklar her karede aynı kalsın
  function rasgele(tohum) {
    let a = tohum >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- ses ----------
  let ses = null, sesli = false;
  function sesAc() { if (!sesli) return null; if (!ses) { try { ses = new AudioContext(); } catch (_) { sesli = false; return null; } } return ses; }
  function camSesi(guc) {
    const a = sesAc(); if (!a) return;
    const t = a.currentTime, n = Math.floor(a.sampleRate * 0.5);
    const tampon = a.createBuffer(1, n, a.sampleRate), v = tampon.getChannelData(0);
    for (let i = 0; i < n; i++) v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
    const kaynak = a.createBufferSource(); kaynak.buffer = tampon;
    const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2200;
    const k = a.createGain(); k.gain.value = 0.5 * guc;
    kaynak.connect(f).connect(k).connect(a.destination); kaynak.start(t);
    const vur = a.createOscillator(), vk = a.createGain();
    vur.frequency.setValueAtTime(130, t); vur.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    vk.gain.setValueAtTime(0.7 * guc, t); vk.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    vur.connect(vk).connect(a.destination); vur.start(t); vur.stop(t + 0.22);
    for (let i = 0; i < 9; i++) {
      const o = a.createOscillator(), og = a.createGain(), b = t + 0.03 + Math.random() * 0.45;
      o.type = 'sine'; o.frequency.value = 2400 + Math.random() * 4800;
      og.gain.setValueAtTime(0, b); og.gain.linearRampToValueAtTime(0.07 * guc, b + 0.004); og.gain.exponentialRampToValueAtTime(0.0005, b + 0.12 + Math.random() * 0.2);
      o.connect(og).connect(a.destination); o.start(b); o.stop(b + 0.4);
    }
  }
  function dokulmeSesi(sure) {
    // düşen cam parçaları: seyrek, tiz şıngırtılar
    const a = sesAc(); if (!a) return;
    const t = a.currentTime;
    for (let i = 0; i < 46; i++) {
      const o = a.createOscillator(), og = a.createGain(), b = t + Math.pow(Math.random(), 0.8) * sure;
      o.type = 'sine'; o.frequency.value = 1800 + Math.random() * 5200;
      og.gain.setValueAtTime(0, b); og.gain.linearRampToValueAtTime(0.045, b + 0.004); og.gain.exponentialRampToValueAtTime(0.0004, b + 0.1 + Math.random() * 0.25);
      o.connect(og).connect(a.destination); o.start(b); o.stop(b + 0.4);
    }
  }
  function nota(frekans, bas, sure, tip, guc) {
    const a = sesAc(); if (!a) return;
    const t = a.currentTime + bas, o = a.createOscillator(), k = a.createGain();
    o.type = tip || 'triangle'; o.frequency.value = frekans;
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(guc || 0.16, t + 0.015); k.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    o.connect(k).connect(a.destination); o.start(t); o.stop(t + sure + 0.05);
  }
  function fanfar() { [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.36]].forEach(([f, b]) => nota(f, b, b > 0.3 ? 0.6 : 0.2, 'triangle', 0.18)); }
  function gumSesi() { nota(70, 0, 0.35, 'sine', 0.6); }
  function adimSesi() { nota(150, 0, 0.09, 'sine', 0.22); nota(95, 0.01, 0.12, 'triangle', 0.12); }
  function sirenSesi(sure) {
    const a = sesAc(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), k = a.createGain(), l = a.createOscillator(), lk = a.createGain();
    o.type = 'sawtooth'; o.frequency.value = 760; l.frequency.value = 1.1; lk.gain.value = 190;
    l.connect(lk).connect(o.frequency);
    k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(0.07, t + 0.15); k.gain.setValueAtTime(0.07, t + sure - 0.3); k.gain.linearRampToValueAtTime(0, t + sure);
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
    o.connect(f).connect(k).connect(a.destination); o.start(t); l.start(t); o.stop(t + sure); l.stop(t + sure);
  }

  // ---------- saydam çatlak (ekran izni olmadan) ----------
  function catlakUret(cx, cy, tohum, olcek) {
    const r = rasgele(tohum), uzak = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    const n = 13 + Math.floor(r() * 6), isinlar = [];
    for (let i = 0; i < n; i++) {
      let aci = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.34;
      const boy = uzak * (0.35 + r() * 0.75) * olcek, nokta = [[cx, cy]];
      let x = cx, y = cy, gidilen = 0;
      while (gidilen < boy) { const adim = 26 + r() * 70; aci += (r() - 0.5) * 0.34; x += Math.cos(aci) * adim; y += Math.sin(aci) * adim; gidilen += adim; nokta.push([x, y]); }
      isinlar.push({ nokta, kalin: 0.8 + r() * 1.3 });
    }
    const konum = (isin, mesafe) => {
      let kalan = mesafe;
      for (let i = 1; i < isin.nokta.length; i++) {
        const [x0, y0] = isin.nokta[i - 1], [x1, y1] = isin.nokta[i], u = Math.hypot(x1 - x0, y1 - y0);
        if (kalan <= u) return [x0 + ((x1 - x0) * kalan) / u, y0 + ((y1 - y0) * kalan) / u];
        kalan -= u;
      }
      return null;
    };
    const halkalar = [], parcalar = [], yaricaplar = [];
    let rr = 34 + r() * 22;
    while (rr < uzak * 0.62 * olcek) { yaricaplar.push(rr); rr *= 1.55 + r() * 0.35; }
    yaricaplar.forEach((yc, hi) => {
      for (let i = 0; i < n; i++) {
        const a = isinlar[i], b = isinlar[(i + 1) % n];
        const pa = konum(a, yc * (0.9 + r() * 0.2)), pb = konum(b, yc * (0.9 + r() * 0.2));
        if (!pa || !pb) continue;
        if (r() < 0.78 - hi * 0.1) halkalar.push({ nokta: [pa, [(pa[0] + pb[0]) / 2 + (r() - 0.5) * yc * 0.12, (pa[1] + pb[1]) / 2 + (r() - 0.5) * yc * 0.12], pb], yc });
        if (hi < 3 && r() < 0.6) {
          const ic = hi === 0 ? [[cx, cy], [cx, cy]] : [konum(a, yaricaplar[hi - 1]), konum(b, yaricaplar[hi - 1])];
          if (ic[0] && ic[1]) parcalar.push({ p: [ic[0], pa, pb, ic[1]], yc, alfa: 0.03 + r() * 0.1, koyu: r() < 0.35 });
        }
      }
    });
    const dallar = [];
    for (const isin of isinlar) {
      if (r() < 0.55 && isin.nokta.length > 3) {
        const i = 2 + Math.floor(r() * (isin.nokta.length - 3)), [x0, y0] = isin.nokta[i];
        let aci = Math.atan2(isin.nokta[i][1] - isin.nokta[i - 1][1], isin.nokta[i][0] - isin.nokta[i - 1][0]) + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.5);
        const nokta = [[x0, y0]]; let x = x0, y = y0;
        for (let k = 0; k < 2 + Math.floor(r() * 4); k++) { const adim = 22 + r() * 50; aci += (r() - 0.5) * 0.4; x += Math.cos(aci) * adim; y += Math.sin(aci) * adim; nokta.push([x, y]); }
        dallar.push({ nokta, bas: Math.hypot(x0 - cx, y0 - cy) });
      }
    }
    return { cx, cy, isinlar, halkalar, parcalar, dallar, uzak };
  }
  function cizgi(nokta, oran) {
    let toplam = 0; const u = [];
    for (let i = 1; i < nokta.length; i++) { const d = Math.hypot(nokta[i][0] - nokta[i - 1][0], nokta[i][1] - nokta[i - 1][1]); u.push(d); toplam += d; }
    let kalan = toplam * sinirla(oran, 0, 1);
    g.beginPath(); g.moveTo(nokta[0][0], nokta[0][1]);
    for (let i = 1; i < nokta.length && kalan > 0; i++) {
      const d = u[i - 1], k = Math.min(1, kalan / d);
      g.lineTo(nokta[i - 1][0] + (nokta[i][0] - nokta[i - 1][0]) * k, nokta[i - 1][1] + (nokta[i][1] - nokta[i - 1][1]) * k);
      kalan -= d;
    }
  }
  function ciftCizgi(yol, kalin) {
    g.save(); g.translate(1.6, 2.2); yol(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = kalin + 2.2; g.stroke(); g.restore();
    yol(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = kalin; g.stroke();
    g.save(); g.translate(-0.8, -0.8); yol(); g.strokeStyle = 'rgba(160,215,255,.45)'; g.lineWidth = Math.max(0.6, kalin * 0.5); g.stroke(); g.restore();
  }
  function carpmaNoktasi(cx, cy, yas) {
    const rr = 26 * Math.min(1, yas / 0.08);
    g.beginPath();
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, k = rr * (i % 2 ? 0.45 : 1); g.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); }
    g.closePath(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.arc(cx, cy, rr * 0.3, 0, Math.PI * 2); g.fillStyle = 'rgba(5,8,14,.85)'; g.fill();
  }
  function catlakCiz(ct, yas) {
    const yayil = Math.min(1, yas / 0.28), menzil = ct.uzak * yayil * 1.2;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const p of ct.parcalar) {
      if (p.yc > menzil) continue;
      g.beginPath(); g.moveTo(p.p[0][0], p.p[0][1]); for (let i = 1; i < 4; i++) g.lineTo(p.p[i][0], p.p[i][1]); g.closePath();
      g.fillStyle = p.koyu ? `rgba(8,12,22,${p.alfa * 1.6})` : `rgba(255,255,255,${p.alfa})`; g.fill();
    }
    for (const i of ct.isinlar) ciftCizgi(() => cizgi(i.nokta, yayil), i.kalin);
    for (const h of ct.halkalar) if (h.yc < menzil) ciftCizgi(() => cizgi(h.nokta, Math.min(1, (menzil - h.yc) / 60)), 0.9);
    for (const d of ct.dallar) if (d.bas < menzil) ciftCizgi(() => cizgi(d.nokta, Math.min(1, (menzil - d.bas) / 120)), 0.8);
    carpmaNoktasi(ct.cx, ct.cy, yas);
  }

  // ---------- gerçek cam: ekran görüntüsünü parçalara böler ----------
  function camUret(cx, cy, tohum) {
    const r = rasgele(tohum), uzak = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.06;
    const n = 17, acilar = [], yaricap = [0];
    for (let i = 0; i < n; i++) acilar.push((i / n) * Math.PI * 2 + (r() - 0.5) * 0.24);
    let rr = 46 + r() * 20;
    while (rr < uzak * 0.8) { yaricap.push(rr); rr *= 1.5 + r() * 0.25; }
    yaricap.push(uzak);
    const K = yaricap.length - 1, ag = [];
    for (let k = 0; k <= K; k++) {
      ag.push([]);
      for (let i = 0; i < n; i++) {
        const sap = k === 0 || k === K ? 0 : (r() - 0.5) * 0.16, oy = k === 0 || k === K ? 1 : 0.9 + r() * 0.22;
        ag[k].push([cx + Math.cos(acilar[i] + sap) * yaricap[k] * oy, cy + Math.sin(acilar[i] + sap) * yaricap[k] * oy]);
      }
    }
    const parcalar = [];
    const ekle = (p) => {
      let mx = 0, my = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of p) { mx += x; my += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < 0 || y1 < 0 || x0 > W || y0 > H) return;
      mx /= p.length; my /= p.length;
      const uz = Math.hypot(mx - cx, my - cy), oran = uz / uzak, aci = Math.atan2(my - cy, mx - cx);
      parcalar.push({
        p, mx, my, uz, kutu: [x0, y0, x1, y1], dus: 1.55 + oran * 1.5 + r() * 0.4,
        vx: Math.cos(aci) * (40 + r() * 170), vy: -60 - r() * 260, dv: (r() - 0.5) * 3.4,
        kay: [(r() - 0.5) * 5, (r() - 0.5) * 5], ton: (r() - 0.5) * 0.16,
      });
    };
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ag[k][i], b = ag[k + 1][i], c2 = ag[k + 1][j], d = ag[k][j];
      if (k === 0) ekle([a, b, c2]);
      else if (k >= 2 && r() < 0.6) { if (r() < 0.5) { ekle([a, b, c2]); ekle([a, c2, d]); } else { ekle([a, b, d]); ekle([b, c2, d]); } }
      else ekle([a, b, c2, d]);
    }
    return { cx, cy, uzak, parcalar };
  }
  const yol = (p) => { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); };
  function ekranParca(p, dx, dy) {
    // ekran görüntüsünün yalnızca parçanın kapladığı dikdörtgenini çizer
    const [x0, y0, x1, y1] = p.kutu, ox = ekran.naturalWidth / W, oy = ekran.naturalHeight / H;
    const sx = Math.max(0, x0 - 6), sy = Math.max(0, y0 - 6), sw = Math.min(W, x1 + 6) - sx, sh = Math.min(H, y1 + 6) - sy;
    if (sw <= 0 || sh <= 0) return;
    g.drawImage(ekran, sx * ox, sy * oy, sw * ox, sh * oy, sx + dx, sy + dy, sw, sh);
  }
  function camCiz(cam, t, menzil) {
    const G = 2600, saglam = [], catlak = [], dusen = [];
    for (const p of cam.parcalar) { if (t >= p.dus) dusen.push(p); else if (p.uz - 30 < menzil) catlak.push(p); else saglam.push(p); }
    if (saglam.length) { g.save(); g.beginPath(); for (const p of saglam) yol(p.p); g.clip(); g.drawImage(ekran, 0, 0, W, H); g.restore(); }
    g.lineJoin = 'round';
    for (const p of catlak) {
      g.save(); g.beginPath(); yol(p.p); g.clip();
      ekranParca(p, p.kay[0], p.kay[1]);
      g.fillStyle = p.ton > 0 ? `rgba(255,255,255,${p.ton})` : `rgba(0,10,30,${-p.ton})`; g.fill();
      g.restore();
      g.beginPath(); yol(p.p); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2.6; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1; g.stroke();
    }
    for (const p of dusen) {
      const yas = t - p.dus, x = p.vx * yas, y = p.vy * yas + 0.5 * G * yas * yas;
      if (p.kutu[1] + y > H + 80) continue;
      g.save(); g.translate(p.mx + x, p.my + y); g.rotate(p.dv * yas); g.translate(-p.mx, -p.my);
      g.beginPath(); yol(p.p); g.save(); g.clip(); ekranParca(p, 0, 0);
      g.fillStyle = `rgba(255,255,255,${0.05 + Math.abs(p.ton)})`; g.fill(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.4; g.stroke();
      g.restore();
    }
    if (menzil > 0 && t < 3.4) carpmaNoktasi(cam.cx, cam.cy, 1);
  }

  // ---------- yazı ve zemin ----------
  function zemin() {
    const gr = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.6);
    gr.addColorStop(0, '#2a3470'); gr.addColorStop(0.55, '#141a3c'); gr.addColorStop(1, '#070914');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H * 0.45); g.globalAlpha = 0.07; g.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * 0.09, -W); g.lineTo(W * 0.09, -W); g.closePath(); g.fill(); }
    g.restore();
  }
  const YAZI_AILE = '"Segoe UI Black", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function yaziCiz(yas, dusme) {
    if (yas < 0) return;
    let dy = 0, olcek = 1;
    if (dusme) {
      const p = yas / 0.7;
      if (p < 0.6) dy = -1.4 * H * (1 - (p / 0.6) * (p / 0.6)) + 0.03 * H * (p / 0.6) * (p / 0.6);
      else if (p < 0.8) dy = 0.03 * H - 0.05 * H * ((p - 0.6) / 0.2);
      else if (p < 1) dy = -0.02 * H * (1 - (p - 0.8) / 0.2);
    } else olcek = 1 + 0.02 * Math.sin(yas * 3);
    let boy = Math.min(W * 0.26, H * 0.46);
    g.save();
    g.font = `900 ${boy}px ${YAZI_AILE}`;
    const en = g.measureText('MOLA!').width; if (en > W * 0.84) { boy *= (W * 0.84) / en; g.font = `900 ${boy}px ${YAZI_AILE}`; }
    g.translate(W / 2, H * 0.44 + dy); g.rotate(-0.07); g.scale(olcek, olcek);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText('MOLA!', 0, boy * 0.16);
    g.strokeStyle = KOYU; g.lineWidth = boy * 0.09; g.fillStyle = KOYU;
    g.strokeText('MOLA!', 0, boy * 0.06); g.strokeText('MOLA!', 0, 0);
    g.fillStyle = SARI; g.fillText('MOLA!', 0, 0);
    const kb = sinirla(W * 0.024, 20, 44);
    g.font = `700 ${kb}px ${YAZI_AILE}`;
    const ke = g.measureText(kimYazi).width + kb * 1.8, ky = boy * 0.62;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(-ke / 2, ky - kb * 0.85 + 6, ke, kb * 1.7, kb); g.fill();
    g.fillStyle = KOYU; g.beginPath(); g.roundRect(-ke / 2, ky - kb * 0.85, ke, kb * 1.7, kb); g.fill();
    g.fillStyle = '#fff'; g.fillText(kimYazi, 0, ky + kb * 0.04);
    g.restore();
  }

  // ---------- konfeti ----------
  const RENK = ['#ffd23a', '#ff5a5f', '#2ec4ff', '#4bd24a', '#b06bff', '#ffffff', '#ff8a1f'];
  let konfeti = [];
  function konfetiAt(adet) {
    for (let i = 0; i < adet; i++) {
      const sol = i % 2 === 0, aci = (sol ? -0.25 : Math.PI + 0.25) - (sol ? 1 : -1) * Math.random() * 1.1, hiz = 900 + Math.random() * 1500;
      konfeti.push({ x: sol ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.4), vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz - 300, w: 8 + Math.random() * 10, h: 5 + Math.random() * 9, d: Math.random() * 6, dv: (Math.random() - 0.5) * 14, renk: RENK[i % RENK.length], f: Math.random() * 6 });
    }
  }
  function konfetiCiz(dt) {
    for (const p of konfeti) {
      p.vy += 1500 * dt; p.vx *= 1 - 1.1 * dt; p.vy *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.dv * dt; p.f += 9 * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.d); g.scale(1, Math.cos(p.f));
      g.fillStyle = p.renk; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    konfeti = konfeti.filter((p) => p.y < H + 60);
  }

  // ---------- yürüyen fincan (özgün karakter) ----------
  // x: gövde ortası, yer: ayakların bastığı çizgi, s: gövde yüksekliği, faz: adım evresi,
  // itme: 0..1 öne yaslanıp itiyor, sevinc: 0..1 kollar havada, zip: yerden yükseklik
  function fincanCiz(x, yer, s, faz, itme, sevinc, zip, sure) {
    const kal = Math.max(3, s * 0.045), bacak = s * 0.42, zipla = zip, sallan = Math.abs(Math.sin(faz)) * s * 0.035 * (1 - sevinc);
    const gy = yer - bacak - zipla - sallan; // gövdenin altı
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = `rgba(0,0,0,${0.32 - Math.min(0.2, zipla / (s * 2))})`; g.beginPath(); g.ellipse(x, yer + s * 0.03, s * 0.5 - zipla * 0.12, s * 0.07, 0, 0, Math.PI * 2); g.fill();
    // bacaklar
    for (let i = 0; i < 2; i++) {
      const f = faz + i * Math.PI, kalca = x + (i ? 0.17 : -0.17) * s, adim = s * 0.24 * (1 - sevinc);
      const ax = kalca + Math.sin(f) * adim, ay = yer - zipla - Math.max(0, Math.cos(f)) * s * 0.12 * (1 - sevinc);
      const dizx = (kalca + ax) / 2 + s * 0.07, dizy = (gy + ay) / 2;
      g.strokeStyle = KOYU; g.lineWidth = kal * 2.1; g.beginPath(); g.moveTo(kalca, gy - 2); g.quadraticCurveTo(dizx, dizy, ax, ay - s * 0.03); g.stroke();
      g.fillStyle = '#ff5a5f'; g.strokeStyle = KOYU; g.lineWidth = kal;
      g.beginPath(); g.ellipse(ax + s * 0.06, ay - s * 0.03, s * 0.14, s * 0.065, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.save(); g.translate(x, gy); g.rotate(itme * 0.16);
    const ust = s * 0.5, alt = s * 0.38;
    // kulp (arkada)
    g.strokeStyle = KOYU; g.lineWidth = kal * 3.6; g.beginPath(); g.ellipse(-ust * 0.94, -s * 0.52, s * 0.2, s * 0.24, 0, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
    g.strokeStyle = KREM; g.lineWidth = kal * 1.7; g.beginPath(); g.ellipse(-ust * 0.94, -s * 0.52, s * 0.2, s * 0.24, 0, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
    // buhar
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = kal * 1.1;
    for (let i = -1; i <= 1; i++) { const bx = i * s * 0.2, k = Math.sin(sure * 3 + i) * s * 0.05; g.beginPath(); g.moveTo(bx, -s * 1.1); g.bezierCurveTo(bx + s * 0.1 + k, -s * 1.22, bx - s * 0.1 - k, -s * 1.34, bx + k, -s * 1.46); g.stroke(); }
    // gövde
    g.beginPath(); g.moveTo(-ust, -s); g.lineTo(ust, -s); g.lineTo(alt, -s * 0.14); g.quadraticCurveTo(alt, 0, alt - s * 0.14, 0); g.lineTo(-alt + s * 0.14, 0); g.quadraticCurveTo(-alt, 0, -alt, -s * 0.14); g.closePath();
    g.fillStyle = KREM; g.fill();
    g.save(); g.clip(); g.fillStyle = SARI; g.fillRect(-ust, -s * 0.3, ust * 2, s * 0.13); g.fillStyle = 'rgba(16,19,31,.1)'; g.fillRect(-ust, -s, ust * 0.42, s); g.restore();
    g.strokeStyle = KOYU; g.lineWidth = kal; g.stroke();
    g.beginPath(); g.ellipse(0, -s, ust, s * 0.1, 0, 0, Math.PI * 2); g.fillStyle = '#5a3418'; g.fill(); g.stroke();
    // yüz (gittiği yöne dönük)
    const yx = s * 0.1 * (1 - sevinc), gz = s * 0.055, goz = Math.sin(sure * 1.7) > 0.96 ? 0.15 : 1;
    g.fillStyle = KOYU;
    for (const k of [-1, 1]) { g.beginPath(); g.ellipse(yx + k * s * 0.15, -s * 0.66, gz, gz * 1.35 * goz, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = kal * 0.8;
    if (itme > 0.4) { for (const k of [-1, 1]) { g.beginPath(); g.moveTo(yx + k * s * 0.24, -s * 0.82); g.lineTo(yx + k * s * 0.08, -s * 0.76); g.stroke(); } g.beginPath(); g.ellipse(yx, -s * 0.46, s * 0.07, s * 0.035, 0, 0, Math.PI * 2); g.stroke(); }
    else { g.beginPath(); g.arc(yx, -s * 0.52, s * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    g.fillStyle = 'rgba(255,120,120,.55)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(yx + k * s * 0.27, -s * 0.52, s * 0.055, s * 0.035, 0, 0, Math.PI * 2); g.fill(); }
    // kollar
    g.strokeStyle = KOYU; g.lineWidth = kal * 1.9;
    for (const k of [-1, 1]) {
      const ox = itme > 0 && sevinc === 0 ? ust * (k < 0 ? 0.45 : 0.8) : k * ust * 0.82, oy = -s * 0.58;
      let ex, ey;
      if (sevinc > 0) { const d = Math.sin(sure * 9 + k) * 0.25; ex = ox + k * s * (0.32 + d * 0.2) * sevinc; ey = oy - s * 0.52 * sevinc; }
      else if (itme > 0) { ex = ust + s * (0.2 + 0.12 * itme); ey = oy + (k < 0 ? s * 0.16 : -s * 0.06); }
      else { ex = ox + k * s * 0.14 + Math.sin(faz + (k > 0 ? Math.PI : 0)) * s * 0.16; ey = oy + s * 0.34; }
      g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo((ox + ex) / 2, Math.max(oy, ey) + s * 0.1 * (1 - sevinc), ex, ey); g.stroke();
      g.fillStyle = KREM; g.lineWidth = kal; g.beginPath(); g.arc(ex, ey, s * 0.075, 0, Math.PI * 2); g.fill(); g.stroke(); g.lineWidth = kal * 1.9;
    }
    // ter damlaları
    if (itme > 0.5) { g.fillStyle = '#7fd4ff'; for (let i = 0; i < 2; i++) { const a = (sure * 1.6 + i * 0.5) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.ellipse(-ust - a * s * 0.5, -s * (0.9 - i * 0.22) - Math.sin(a * 3) * s * 0.18, s * 0.035, s * 0.055, -0.6, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    g.restore();
  }

  // ---------- zaman çizelgesi ----------
  const PLAN = {
    paket: { sure: 8.0, vurus: [0, 0.5, 1.0], yazi: 1.55, konfeti: 1.75, sars: 1 },
    cam: { sure: 6.5, vurus: [0, 0.45, 0.95, 1.5], yazi: 2.6, sars: 0.7 },
    sarsinti: { sure: 6.0, vurus: [], yazi: 0.5, sars: 2.2, gum: [0, 0.55, 1.1, 1.65], kararma: true },
    konfeti: { sure: 6.5, vurus: [], yazi: 0.25, konfeti: 0.1, sars: 0.3 },
    siren: { sure: 7.0, vurus: [], yazi: 0.8, siren: 5.0, sars: 0.2 },
    gercek: { sure: 8.6, ekran: 'cam', vurus: [], darbe: [0.35, 0.85, 1.3], konfeti: 3.5, sars: 1.2 },
    yuruyen: { sure: 9.4, ekran: 'it', vurus: [], konfeti: 5.5, sars: 0.4 },
    yuruyenSaydam: { sure: 8.6, vurus: [], yazi: 3.7, konfeti: 4.0, sars: 0.4, fincan: true },
  };
  let plan = null, t = 0, son = 0, catlaklar = [], olaylar = [], sarsinti = 0, parlama = 0, ekran = null, cam = null, menzil = 0, kimYazi = '', adimSay = 0;

  function resimYukle(veri) {
    return new Promise((coz) => { if (!veri) return coz(null); const im = new Image(); im.onload = () => coz(im); im.onerror = () => coz(null); im.src = veri; });
  }
  async function hazirla(v) {
    ekran = await resimYukle(v.ekran);
    let ad = v.efekt;
    if (!PLAN[ad] || ad === 'yuruyenSaydam') ad = 'paket';
    if (PLAN[ad].ekran && !ekran) ad = ad === 'yuruyen' ? 'yuruyenSaydam' : 'paket';
    plan = PLAN[ad]; sesli = !!v.sesli;
    kimYazi = (v.ad || 'Biri') + ' molaya çağırıyor';
    catlaklar = []; konfeti = []; olaylar = []; sarsinti = 0; parlama = 0; cam = null; menzil = 0; t = 0; adimSay = 0;
    sahne.style.opacity = '1'; sahne.style.transform = ''; ipucu.style.opacity = '0';
    const tohum = v.tohum != null ? v.tohum : (Math.random() * 1e9) | 0, r = rasgele(tohum);
    plan.vurus.forEach((zt, i) => {
      const cx = W * (i === 0 ? 0.42 + r() * 0.16 : 0.15 + r() * 0.7), cy = H * (i === 0 ? 0.4 + r() * 0.2 : 0.15 + r() * 0.7);
      olaylar.push({ t: zt, yap: () => { catlaklar.push({ ct: catlakUret(cx, cy, tohum + i * 977, i === 0 ? 1 : 0.6), t: zt }); sarsinti = Math.max(sarsinti, 26 * plan.sars); if (i === 0) parlama = 1; camSesi(i === 0 ? 1 : 0.75); } });
    });
    if (plan.ekran === 'cam') {
      cam = camUret(W * (0.44 + r() * 0.12), H * (0.4 + r() * 0.16), tohum);
      plan.darbe.forEach((zt, i) => olaylar.push({ t: zt, yap: () => { menzil = cam.uzak * [0.3, 0.62, 1.1][i]; sarsinti = 30 * plan.sars; if (i === 0) parlama = 1; camSesi(1 - i * 0.12); } }));
      olaylar.push({ t: 1.55, yap: () => dokulmeSesi(2.6) });
      olaylar.push({ t: 3.3, yap: fanfar });
    }
    if (plan.ekran === 'it') olaylar.push({ t: 5.35, yap: fanfar }, { t: 4.75, yap: gumSesi });
    (plan.gum || []).forEach((zt) => olaylar.push({ t: zt, yap: () => { sarsinti = 34 * plan.sars; gumSesi(); } }));
    if (plan.siren) olaylar.push({ t: 0, yap: () => sirenSesi(plan.siren) });
    if (plan.yazi != null) olaylar.push({ t: plan.yazi, yap: fanfar }, { t: plan.yazi + 0.42, yap: () => { sarsinti = Math.max(sarsinti, 16); } });
    if (plan.konfeti != null) [0, 0.9, 1.8].forEach((k) => olaylar.push({ t: plan.konfeti + k, yap: () => konfetiAt(150) }));
    olaylar.push({ t: 1.2, yap: () => { ipucu.style.opacity = '.85'; } });
    olaylar.sort((a, b) => a.t - b.t);
  }

  function itmeSahnesi(dt) {
    // fincan soldan girer, ekranın kenarına dayanıp bütün ekranı sağa iter
    const s = H * 0.24, yer = H * 0.93, bas = 0.6, son2 = 4.7, p = sinirla((t - bas) / (son2 - bas), 0, 1);
    const ilerleme = yumusak(p) * 0.92 + 0.008 * Math.sin(p * Math.PI * 26) * (p > 0 && p < 1 ? 1 : 0);
    const itilen = W * ilerleme;                        // fincanın ekranı getirdiği yer
    let px = itilen;                                    // ekranın sol kenarı
    const firlat = sinirla((t - son2) / 0.5, 0, 1); px += W * 0.5 * firlat * firlat;
    zemin(); yaziCiz(Math.max(0.01, t), false);
    if (px < W) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetX = -14; g.fillStyle = '#000'; g.fillRect(px, 0, W, H); g.restore();
      g.drawImage(ekran, px, 0, W, H);
      g.fillStyle = '#d7dbe6'; g.fillRect(px - 10, 0, 10, H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(px - 10, 0, 3, H);
    }
    const fx = itilen - s * 0.86;
    const itiyor = t >= bas && t < son2, faz = itiyor ? p * 26 : 0;
    const adimNo = Math.floor(faz / Math.PI); if (itiyor && adimNo !== adimSay) { adimSay = adimNo; adimSesi(); sarsinti = Math.max(sarsinti, 5); }
    const sevinc = yumusak((t - son2 - 0.5) / 0.4), zip = sevinc > 0 ? Math.abs(Math.sin((t - son2 - 0.5) * 5.2)) * s * 0.5 * Math.max(0, 1 - (t - son2 - 0.5) / 3.2) : 0;
    fincanCiz(fx, yer, s, faz, itiyor ? 1 : 0, sevinc, zip, t);
  }
  function fincanSahnesi() {
    // ekran izni yokken: fincan ekranın önünde yürüyüp ortada sevinir
    const s = H * 0.24, yer = H * 0.93, p = sinirla(t / 3.5, 0, 1), x = -s + (W * 0.5 + s) * yumusak(p), yuruyor = p < 1;
    const faz = yuruyor ? p * 22 : 0, adimNo = Math.floor(faz / Math.PI); if (yuruyor && adimNo !== adimSay) { adimSay = adimNo; adimSesi(); }
    const sevinc = yumusak((t - 3.6) / 0.4), zip = sevinc > 0 ? Math.abs(Math.sin((t - 3.6) * 5.2)) * s * 0.5 * Math.max(0, 1 - (t - 3.6) / 3) : 0;
    fincanCiz(x, yer, s, faz, 0, sevinc, zip, t);
  }

  function adim(dt) {
    if (!plan) return false;
    t += dt;
    while (olaylar.length && olaylar[0].t <= t) olaylar.shift().yap();
    g.clearRect(0, 0, W, H);

    if (plan.ekran === 'cam') { zemin(); yaziCiz(Math.max(0.01, t), false); camCiz(cam, t, menzil); }
    else if (plan.ekran === 'it') itmeSahnesi(dt);
    else {
      if (plan.siren && t < plan.siren) {
        // kenarlarda dönüşümlü kırmızı ve mavi ışık, saniyede en çok iki değişim
        const faz = Math.sin(t * Math.PI * 2), guc = Math.min(1, t / 0.4) * Math.min(1, (plan.siren - t) / 0.6);
        const kenar = (renk, solda, a) => { const gr = g.createLinearGradient(solda ? 0 : W, 0, solda ? W * 0.45 : W * 0.55, 0); gr.addColorStop(0, `rgba(${renk},${a})`); gr.addColorStop(1, `rgba(${renk},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
        kenar('255,40,40', true, 0.55 * guc * Math.max(0, faz)); kenar('40,110,255', false, 0.55 * guc * Math.max(0, -faz));
      }
      if (plan.kararma) {
        const a = Math.min(1, t / 0.3) * sinirla((plan.sure - 1 - t) / 0.8, 0, 1) * 0.5;
        const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      for (const c1 of catlaklar) catlakCiz(c1.ct, t - c1.t);
      yaziCiz(t - plan.yazi, true);
      if (plan.fincan) fincanSahnesi();
    }
    konfetiCiz(dt);
    if (parlama > 0.01) { g.fillStyle = `rgba(255,255,255,${0.3 * parlama})`; g.fillRect(0, 0, W, H); parlama *= Math.pow(0.0005, dt); }

    sarsinti *= Math.pow(0.012, dt);
    const sx = (Math.random() - 0.5) * sarsinti, sy = (Math.random() - 0.5) * sarsinti;
    sahne.style.transform = sarsinti > 0.4 ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : '';

    const kalan = plan.sure - t;
    if (kalan < 0.8) sahne.style.opacity = String(Math.max(0, kalan / 0.8));
    if (kalan <= 0) { plan = null; return false; }
    return true;
  }

  function dongu(simdi) {
    const dt = Math.min(0.05, (simdi - son) / 1000); son = simdi;
    if (adim(dt)) requestAnimationFrame(dongu);
    else if (window.mola) window.mola.gonder('bitti');
  }
  async function oynat(v) { await hazirla(v); son = performance.now(); requestAnimationFrame(dongu); }

  if (window.mola) window.mola.on('oynat', oynat);
  window.__hazirla = hazirla; window.__adim = adim; window.__oynat = oynat;
})();
