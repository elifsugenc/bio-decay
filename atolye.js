// Atölye: komposttan ya da atık kutusundan gelen meyveyle kendi parçamı yapıyorum.
// Mekan, planımdan ve kesitlerimden kurduğum aksonometri. Her adımda o istasyona yürünüyor, çalışan kişi "sen" oluyorsun.
// Adımların sırası paftamdaki tariften: temizleme, ana istasyon, ocak, kalıp, kurutma rafları.

// ---------- 1. AYARLAR ----------
const ISINMA = 7;            // ocak saniyede kaç derece ısıtıyor (gerçekte daha yavaş)
const YANMA = 98;            // bunu geçince yanıyor
const KARISTIRMADAN = 3;     // koyulaşınca kaç saniye karıştırmazsam dibi tutuyor
const KURUMA_GUN = [1, 1];   // kuruma: 1 gün + her mm için 1 gün daha. Varsayım.

// ---------- 2. DURUM ----------
let A = {}, acan = null;   // atolyeAcik duvar.js'te, çünkü duvar ondan önce çizmeye başlıyor
const T = ATOLYE[dil];
const sayi = (v) => String(v).replace('.', dil === 'en' ? '.' : ',');

function atolyeAc(hucre, malzeme) {
  acan = document.activeElement;
  kartKapat(); notKapat(); yaziYenile();
  A = { adim: 0, hucre, mal: malzeme === undefined ? -1 : malzeme, sik: 0, sulu: false, icine: [], gl: -1, isi: 20, ocak: false, alindi: false, yapis: 0, don: 0, ka: 2, kuruma: 0, th: +(Math.random() * 10).toFixed(2) };
  atolyeAcik = true;
  bul('atolye').hidden = false; document.body.style.overflow = 'hidden';
  bul('sen').textContent = T.sen; bul('mekanCizim').setAttribute('aria-label', T.mekan);
  durakCiz(false, true); requestAnimationFrame(mekanDon);
}
function atolyeKapat() {
  atolyeAcik = false; A.ocak = false;
  bul('atolye').hidden = true; document.body.style.overflow = '';
  if (acan) acan.focus();
}
bul('yukari').textContent = T.yukari;
bul('yukari').onclick = atolyeKapat;
addEventListener('keydown', (e) => { if (e.key === 'Escape' && atolyeAcik) atolyeKapat(); });
T.duraklar.forEach((d) => { const li = document.createElement('li'); li.textContent = d.ad; bul('duraklar').append(li); });

// ---------- 3. TEZGÂH ----------
// Mekanın çizimi mekan.js'te. Her durakta aynı düzen: ne yapıyorsun, iş, düğmeler.
let is, dugmeler, not;
// Önce yol, sonra iş: istasyona varmadan tezgâh açılmıyor.
function durakCiz(hemen, basta) {
  const geri = A.geri, nereden = basta ? -1 : A.adim + (geri ? 1 : -1);
  mekanGit(A.adim, hemen, basta); A.geri = false;
  if (!yol) return tezgahCiz();   // hareket azaltılmışsa yürüyüş yok, hemen varıyor
  yolCiz(nereden, geri);
  yol.varinca = tezgahCiz;
}
// Yoldayken: nereden nereye, yolun neresindeyim, neyin yanından geçiyorum
function yolCiz(nereden, geri) {
  const z = bul('tezgah'), notlar = geri ? [] : T.yol[A.adim];
  [...bul('duraklar').children].forEach((li, i) => { li.className = i < A.adim ? 'bitti' : ''; li.removeAttribute('aria-current'); });
  z.innerHTML = `<h2 id="durakAd" tabindex="-1">${nereden < 0 ? T.giris : geri ? T.donus : T.yolda}</h2>`
    + (nereden < 0 ? '' : `<div id="yolCizgi"><span>${T.duraklar[nereden].ad}</span><i><b></b></i><span>${T.duraklar[A.adim].ad}</span></div>`)
    + '<div id="yolNot" aria-live="polite"></div>';
  const nokta = z.querySelector('b'), yer = bul('yolNot');
  yol.adimda = (k) => {
    if (nokta) nokta.style.left = k * 100 + '%';
    while (yer.children.length < notlar.length && k >= yer.children.length / notlar.length) { const p = document.createElement('p'); p.textContent = notlar[yer.children.length]; yer.append(p); }
  };
  z.scrollTop = 0; yol.adimda(0); bul('durakAd').focus({ preventScroll: true });
}
function tezgahCiz() {
  const t = T.duraklar[A.adim], z = bul('tezgah');
  [...bul('duraklar').children].forEach((li, i) => {
    li.className = i < A.adim ? 'bitti' : '';
    if (i === A.adim) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  z.innerHTML = `<h2 id="durakAd" tabindex="-1">${t.ad}</h2><p>${t.metin}</p><div id="is"></div><p id="isNot" aria-live="polite"></p><div id="dugmeler"></div>`;
  is = bul('is'); dugmeler = bul('dugmeler'); not = bul('isNot');
  ISLER[A.adim]();
  z.scrollTop = 0; bul('durakAd').focus({ preventScroll: true });
}
function dugme(yazi, is_, ana) {
  const d = document.createElement('button');
  d.type = 'button'; d.textContent = yazi; d.onclick = is_; if (ana) d.className = 'ana';
  dugmeler.append(d);
  return d;
}
function ileri(hazir) {
  if (A.adim) dugme(T.geri, () => { A.ocak = false; A.adim--; A.geri = true; durakCiz(); });
  const d = dugme(T.duraklar[A.adim].sonra, () => { A.ocak = false; A.adim++; durakCiz(); }, true);
  d.disabled = !hazir;
  return d;
}
const foto = (hal) => `resim/${['portakal', 'muz', 'cilek'][A.mal]}-${A.mal === 2 ? 'pismis' : hal}.jpg`;   // çileğin çiğ fotoğrafını çekmemişim
function tuval(en, boy, ad) {
  const c = document.createElement('canvas'); c.width = en * 2; c.height = boy * 2;
  c.style.aspectRatio = `${en} / ${boy}`; c.setAttribute('role', 'img'); c.setAttribute('aria-label', ad);
  is.append(c);
  const x = c.getContext('2d'); x.scale(2, 2); x.lineJoin = x.lineCap = 'round';
  return x;
}

// Meyvenin kendisi: 0 yarım portakal, 1 muz, 2 çilek. r yaklaşık yarıçapı.
const MEYVE_RENK = ['#f08c1e', '#f4d04a', '#e2402f'], MEYVE_SUYU = ['#f6a935', '#eedc9c', '#ea6152'];
function meyveCiz(c, tur, r) {
  const boya = (renk) => { c.fillStyle = renk; c.fill(); c.stroke(); };
  c.beginPath();
  if (tur === 0) {
    c.arc(0, 0, r, 0, 7); boya(MEYVE_RENK[0]);
    c.beginPath(); c.arc(0, 0, r * 0.87, 0, 7); c.fillStyle = '#fff6e4'; c.fill();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.07, b = (i + 1) / 9 * Math.PI * 2 - 0.07, m = (a + b) / 2; c.beginPath(); c.moveTo(Math.cos(m) * r * 0.12, Math.sin(m) * r * 0.12); c.arc(0, 0, r * 0.78, a, b); c.closePath(); c.fillStyle = '#f6a935'; c.fill(); }
  }
  if (tur === 1) {
    c.moveTo(-r * 0.98, -r * 0.62); c.quadraticCurveTo(-r * 0.75, r * 0.95, r * 0.75, r * 0.72); c.lineTo(r * 1.02, r * 0.5); c.quadraticCurveTo(r * 0.05, r * 0.02, -r * 0.62, -r * 0.8); c.closePath(); boya(MEYVE_RENK[1]);
    c.beginPath(); c.moveTo(-r * 0.8, -r * 0.62); c.quadraticCurveTo(-r * 0.4, r * 0.5, r * 0.82, r * 0.6); c.stroke();
  }
  if (tur === 2) {
    c.moveTo(0, -r * 0.7); c.bezierCurveTo(r * 0.7, -r, r * 1.15, -r * 0.2, r * 0.62, r * 0.45); c.quadraticCurveTo(r * 0.3, r * 0.92, 0, r); c.quadraticCurveTo(-r * 0.3, r * 0.92, -r * 0.62, r * 0.45); c.bezierCurveTo(-r * 1.15, -r * 0.2, -r * 0.7, -r, 0, -r * 0.7); boya(MEYVE_RENK[2]);
    c.fillStyle = '#fbe3a0'; [[-0.45, -0.25], [0, -0.3], [0.45, -0.25], [-0.25, 0.12], [0.25, 0.12], [0, 0.5]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x * r, y * r, r * 0.05, r * 0.09, 0, 0, 7); c.fill(); });
    c.beginPath(); c.moveTo(0, -r * 0.98); [[0.6, -0.95], [0.32, -0.7], [0.4, -0.42], [0, -0.6], [-0.4, -0.42], [-0.32, -0.7], [-0.6, -0.95]].forEach(([x, y]) => c.lineTo(x * r, y * r)); c.closePath(); boya('#7ea04d');
  }
}

const ISLER = [
  // ----- atık kutusu: meyveyi seç -----
  () => {
    const son = ileri(A.mal >= 0), olgun = olgunlar().length;
    if (A.mal === 2 && !olgun) { A.mal = -1; son.disabled = true; }
    MALZEMELER.forEach((m, i) => {
      const d = document.createElement('button'), yok = i === 2 && !olgun;
      d.type = 'button'; d.className = 'meyve'; d.disabled = yok; d.setAttribute('aria-pressed', String(A.mal === i));
      d.innerHTML = `<canvas></canvas><b>${cevir(m, 'ad')}</b><span></span>`;
      d.lastChild.textContent = i < 2 ? T.nereden[i] : yok ? Y.cilekYok.replace('{n}', cilegeKac()) : T.nereden[2].replace('{n}', olgun).replace('plants', olgun === 1 ? 'plant' : 'plants');
      kucukResim(d.firstChild, { satir: m.satir, tohum: 2 + i, kuru: 0, opak: 0.9, catlak: 0 });
      d.onclick = () => { A.mal = i; [...is.children].forEach((n, j) => n.setAttribute('aria-pressed', String(i === j))); son.disabled = false; };
      is.append(d);
    });
    is.className = 'meyveler';
  },

  // ----- temizleme: suyunu sık, sonra sulandır -----
  () => {
    const c = tuval(360, 250, T.sikilan);
    let akiyor = false;
    const ciz = () => {
      c.clearRect(0, 0, 360, 250); c.strokeStyle = MAVI; c.lineWidth = 2;
      const dolu = (A.sik * 0.55 + (A.sulu ? 0.3 : 0)) * 90, ez = 1 - 0.62 * A.sik, su = A.sulu ? renkAra(MEYVE_SUYU[A.mal], '#ffffff', 0.4) : MEYVE_SUYU[A.mal];
      // kavanoz
      c.fillStyle = su; c.fillRect(131, 235 - dolu, 98, dolu);
      if (akiyor) { c.strokeStyle = su; c.lineWidth = 4; [168, 180, 192].forEach((x) => { c.beginPath(); c.moveTo(x, 122); c.lineTo(x, 235 - dolu); c.stroke(); }); c.strokeStyle = MAVI; c.lineWidth = 2; }
      c.beginPath(); c.moveTo(138, 128); c.lineTo(138, 134); c.quadraticCurveTo(130, 138, 130, 146); c.lineTo(130, 236); c.lineTo(230, 236); c.lineTo(230, 146); c.quadraticCurveTo(230, 138, 222, 134); c.lineTo(222, 128); c.stroke();
      c.beginPath(); c.moveTo(60, 237); c.lineTo(300, 237); c.stroke();
      // meyveler süzgecin içinde, bastırdıkça yassılıyor
      const dip = 114 + 5 * A.sik, ustu = [57, 46, 56][A.mal], alti = [28, 23, 28][A.mal];
      [152, 208].forEach((x, i) => { c.save(); c.translate(x, dip); c.scale(1 + 0.1 * A.sik, ez); c.translate(0, -alti); c.rotate([0.25, 0.1, 0.15][A.mal] * (i ? 1 : -1)); meyveCiz(c, A.mal, 28); c.restore(); });
      // süzgeç
      c.setLineDash([3, 5]); c.beginPath(); c.ellipse(180, 80, 66, 44, 0, 0, Math.PI); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(106, 80); c.lineTo(290, 80); c.stroke();
      // ezici: meyvenin üstüne iniyor
      const y = dip - ustu * ez - 2;
      c.fillStyle = '#fff'; [[172, 4, 16, y - 10], [122, y - 7, 116, 7]].forEach((k) => { c.fillRect(...k); c.strokeRect(...k); });
    };
    const son = ileri(A.sulu);
    const su = document.createElement('button'), sik = document.createElement('button');
    [sik, su].forEach((d) => { d.type = 'button'; dugmeler.prepend(d); });
    sik.textContent = T.sik; su.textContent = T.sulandir; dugmeler.prepend(sik);
    const bak = () => { sik.disabled = A.sik >= 1; su.disabled = A.sik < 1 || A.sulu; son.disabled = !A.sulu; not.textContent = A.sulu ? T.suluNot : A.sik >= 1 ? T.sikildi : ''; ciz(); };
    // basılı tutunca sıkıyor, klavyede her basış biraz sıkıyor
    let saat = null;
    const birazSik = (k) => { A.sik = Math.min(1, A.sik + k); if (A.sik >= 1) { clearInterval(saat); akiyor = false; } bak(); };
    sik.onpointerdown = () => { clearInterval(saat); akiyor = A.sik < 1; saat = setInterval(() => birazSik(0.02), 30); };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((o) => sik.addEventListener(o, () => { clearInterval(saat); akiyor = false; ciz(); }));
    sik.onclick = () => birazSik(0.12);
    su.onclick = () => { A.sulu = true; bak(); };
    bak();
  },

  // ----- ana istasyon: nişasta, su, gliserin -----
  () => {
    const c = tuval(360, 170, T.serit), son = ileri(A.gl >= 0);
    // Şeridin sol ucu mengenede. Gliserin arttıkça daha çok bükülüyor, azsa çatlıyor.
    const ciz = (k) => {
      c.clearRect(0, 0, 360, 170);
      c.strokeStyle = MAVI; c.lineWidth = 2; c.strokeRect(20, 22, 34, 14); c.strokeRect(20, 44, 34, 14);
      const eg = A.gl < 0 ? 0 : [0.35, 0.95, 1.9][A.gl] * k, kopuk = A.gl === 0 && k >= 1;
      c.strokeStyle = A.mal < 0 ? MERCAN : MALZEMELER[A.mal].renk; c.lineWidth = 8; c.lineCap = 'butt';
      let x = 46, y = 40; c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < 60; i++) {
        const a = eg * (i / 60) + (kopuk && i > 26 ? 0.35 : 0);
        if (kopuk && i === 26) { c.stroke(); c.beginPath(); x += 5; y += 2; c.moveTo(x, y); }
        x += Math.cos(a) * 4.4; y += Math.sin(a) * 4.4; c.lineTo(x, Math.min(y, 166));
      }
      c.stroke(); c.lineCap = 'round';
    };
    const oyna = () => { const t0 = performance.now(); (function k() { if (!c.canvas.isConnected) return; const t = azHareket ? 1 : Math.min(1, (performance.now() - t0) / 700); ciz(1 - (1 - t) * (1 - t)); if (t < 1) requestAnimationFrame(k); })(); };
    const g = document.createElement('div'); g.className = 'gliserin'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', T.gliserin);
    g.innerHTML = `<span>${T.gliserin}</span>`;
    T.oran.forEach((ad, i) => {
      const d = document.createElement('button'); d.type = 'button'; d.textContent = ad; d.setAttribute('aria-pressed', String(A.gl === i));
      d.onclick = () => { A.gl = i; [...g.querySelectorAll('button')].forEach((n, j) => n.setAttribute('aria-pressed', String(i === j))); not.textContent = T.oranNot[i]; son.disabled = false; oyna(); };
      g.append(d);
    });
    is.append(g); not.textContent = A.gl < 0 ? '' : T.oranNot[A.gl]; ciz(1);
  },

  // ----- ocak: karıştır, koyulaşınca al -----
  () => {
    Object.assign(A, { isi: 20, ocak: false, alindi: false, yapis: 0, sonKaris: 0 });
    is.className = 'ocak';
    is.innerHTML = `<div class="tava"><img src="${foto('cig')}" alt=""><img class="pismis" src="${foto('pismis')}" alt=""><div class="ic"><img src="${foto('cig')}" alt=""><img class="pismis" src="${foto('pismis')}" alt=""></div></div>
      <div class="isi"><div class="tup"><i class="bant"></i><i class="civa"></i></div><b></b></div>`;
    const tava = is.querySelector('.tava'), ic = is.querySelector('.ic'), civa = is.querySelector('.civa'), yazi = is.querySelector('.isi b');
    const yer = (s) => ((s - 20) / 85) * 100;
    is.querySelector('.bant').style.cssText = `bottom:${yer(NISASTA[1])}%;height:${yer(YANMA) - yer(NISASTA[1])}%`;
    if (A.mal === 2) tava.classList.add('tekFoto');
    const son = ileri(false);
    const kar = document.createElement('button'), ocak = document.createElement('button');
    [kar, ocak].forEach((d) => { d.type = 'button'; dugmeler.prepend(d); });
    ocak.textContent = T.ocakAc; kar.textContent = T.karistir;
    const karistir = (aci) => { A.don += aci; A.sonKaris = 0; };
    kar.onclick = () => karistir(70);
    let onceki = null;
    const aciBul = (e) => { const r = tava.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    tava.onpointerdown = (e) => { onceki = aciBul(e); tava.setPointerCapture(e.pointerId); };
    tava.onpointermove = (e) => { if (onceki === null) return; const a = aciBul(e); let f = a - onceki; if (f > 180) f -= 360; if (f < -180) f += 360; onceki = a; if (Math.abs(f) > 0.5) karistir(f); };
    tava.onpointerup = tava.onpointercancel = () => { onceki = null; };
    const goster = () => {
      const p = kis((A.isi - NISASTA[0]) / (NISASTA[1] - NISASTA[0])), yanik = Math.max(kis((A.isi - 92) / 13), kis(A.yapis / 5));
      is.querySelectorAll('.pismis').forEach((r) => { r.style.opacity = p; });
      tava.style.setProperty('--cig', 1 - p);
      ic.style.transform = `rotate(${A.don}deg)`;
      tava.style.filter = yanik > 0 ? `sepia(${yanik * 0.6}) brightness(${1 - yanik * 0.45})` : '';
      civa.style.height = Math.min(100, yer(A.isi)) + '%'; yazi.textContent = Math.round(A.isi) + ' °C';
      if (!A.alindi) not.textContent = !A.ocak ? T.ocakNot : A.yapis > 0.5 ? T.tutuyor : A.isi >= 92 ? T.yaniyor : A.isi >= NISASTA[1] ? T.pisti : A.isi >= NISASTA[0] ? T.koyulasiyor : T.isiniyor;
    };
    const al = () => {
      A.ocak = false; A.alindi = true;
      A.pi = A.isi >= YANMA || A.yapis > 4 ? 2 : A.isi >= NISASTA[1] ? 1 : 0;
      not.textContent = T.pismeNot[A.pi]; ocak.textContent = T.yeniden; ocak.className = ''; son.disabled = false; son.className = 'ana'; kar.disabled = true;
    };
    ocak.onclick = () => {
      if (A.ocak) return al();
      if (A.alindi) return durakCiz(true);   // baştan pişir
      A.ocak = true; ocak.textContent = T.ocakAl; ocak.className = 'ana'; son.className = '';
      let t0 = performance.now();
      (function k(t) {
        if (!A.ocak || !tava.isConnected || !atolyeAcik) return;
        const dt = Math.min(0.1, Math.max(0, (t - t0) / 1000)); t0 = t;
        A.isi += ISINMA * dt; A.sonKaris += dt;
        if (A.isi > NISASTA[0] && A.sonKaris > KARISTIRMADAN) A.yapis += dt;
        goster();
        if (A.isi >= 105) return al();   // kendiliğinden sönüyor
        requestAnimationFrame(k);
      })(t0);
    };
    ocak.className = 'ana'; son.className = '';
    goster();
  },

  // ----- kalıp: ne kadar kalın? -----
  () => {
    const c = document.createElement('canvas'); c.className = 'parca'; is.append(c);
    const e = document.createElement('label'); e.className = 'kalinlik';
    e.innerHTML = `<span>${T.kalinlik}</span><input type="range" min="1" max="4" step="0.5" value="${A.ka}"><b></b>`;
    is.append(e); ileri(true);
    const ciz = () => {
      kucukResim(c, yeniGorunus(0)); e.lastChild.textContent = sayi(A.ka) + ' mm';
      not.textContent = A.ka < 2 ? T.ince : A.ka > 2.5 ? T.kalin : T.orta;
    };
    e.querySelector('input').oninput = (o) => { A.ka = +o.target.value; ciz(); };
    ciz();
  },

  // ----- kurutma rafı, sonra duvar -----
  () => {
    const c = document.createElement('canvas'); c.className = 'parca'; is.append(c);
    const gunler = KURUMA_GUN[0] + KURUMA_GUN[1] * A.ka;
    const son = ileri(A.kuruma >= 1); son.onclick = duvaraAs;
    const kur_ = document.createElement('button'); kur_.type = 'button'; kur_.textContent = T.kurut; dugmeler.prepend(kur_);
    const ciz = () => {
      kucukResim(c, yeniGorunus(A.kuruma));
      not.textContent = A.kuruma >= 1 ? T.kurudu.replace('{n}', sayi(gunler)) : A.kuruma > 0 ? T.kuruyor.replace('{n}', Math.ceil(A.kuruma * gunler)) : T.kurumaNot.replace('{n}', sayi(gunler));
      son.disabled = A.kuruma < 1; kur_.disabled = A.kuruma > 0; kur_.className = A.kuruma ? '' : 'ana'; son.className = A.kuruma >= 1 ? 'ana' : '';
    };
    kur_.onclick = () => {
      const t0 = performance.now(), sure = azHareket ? 1 : gunler * 700;
      (function k() { if (!c.isConnected || !atolyeAcik) return; A.kuruma = Math.max(0.001, Math.min(1, (performance.now() - t0) / sure)); ciz(); if (A.kuruma < 1) requestAnimationFrame(k); })();
    };
    if (A.kuruma < 1) A.kuruma = 0;
    ciz();
  },
];

// Yaptığım parçanın görünüşü: k = ne kadar kurudu. Yaşken daha saydam ve parlak.
function yeniGorunus(k) {
  const p = { gl: A.gl, ka: A.ka, pi: A.pi };
  return { satir: MALZEMELER[A.mal].satir, tohum: A.th, izler: [], kuru: (A.pi === 2 ? 0.3 : 0) + 0.08 * k, opak: parcaOpak(p, 0) * (0.6 + 0.4 * k), catlak: 0, su: 1 - 0.7 * k };
}

// ---------- 4. DUVARA ----------
function duvaraAs() {
  let h = A.hucre;
  if (h < 0 || hucreler[h]) {   // göz hizasına en yakın boş hücre
    const uzak = (i) => { const [x, y] = hucreYeri(i); return Math.hypot(x - S.en / 2, y - S.gozY); };
    h = hucreler.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0).sort((a, b) => uzak(a) - uzak(b))[0];
  }
  if (h === undefined) {        // duvar doluysa en eskisi yer açıyor
    h = hucreler.reduce((e, p, i) => (p.dogum < hucreler[e].dogum ? i : e), 0);
    komposta(h);
  }
  const o = { t: 'as', h, g: an, m: A.mal, el: 1, gl: A.gl, ka: A.ka, pi: A.pi, th: A.th };
  if (A.mal === 2 && olgunlar().length) o.b = olgunlar()[0];   // çileği bu bitkiden topladım
  olayUygula(o); if (bugunde()) kayitYaz(o);
  atolyeKapat(); yaziYenile();
  kartAc(h);
  bul('sahne').scrollIntoView({ block: 'nearest' });
}
