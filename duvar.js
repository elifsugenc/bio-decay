// Bio-Decay: yaşlanan duvar.
// Duvarın hali tarihten hesaplanıyor, o yüzden sayfa kapalıyken de yaşlanmaya devam ediyor.

// ---------- 1. AYARLAR ----------
const BASLANGIC = new Date('2026-09-26T00:00:00+03:00');  // ilk atölye, bir cumartesi
const ILK_PARCA = 70;                     // ilk gün asılan parça
const HAFTALIK_PARCA = 14;                // her haftaki atölyede asılan parça
const OMUR = [14, 22];                    // parça %55 nemde kaç haftada düşüyor (nemde daha çabuk)
const ERKEN = 0.75;                       // Nişantaşı'nda parça ömrünün bu kadarında düşüyor: biraz çürüsün ama kokmasın
const DOKUNMA_GUN = 1;                    // bir dokunuş kaç gün yaşlandırıyor
const ATMA_HAFTA = 3;                      // ortak duvarda bundan genç parça atılamıyor, yoksa biri hepsini boşaltabilir
const YENILE = 60;                        // kaç saniyede bir başkalarının astıklarına bakıyor
const YERDE_HAFTA = 10;                   // düşen ya da atılan parça kaç hafta görünüyor
const GENIS = [16, 8], DAR = [8, 16];     // hücreler: bilgisayarda ve telefonda (ikisi de 128)
const HUCRE_CM = 30;                      // 3030 grid
const DERIN = 0.055;                      // arka çerçeve ne kadar küçük görünüyor

const MAVI = '#2f52a5', ACIK = '#aab8dd', MERCAN = '#f0785c';
const SAYI = GENIS[0] * GENIS[1];
const GUN = 86400000;
const dil = new URLSearchParams(location.search).get('dil') === 'tr' ? 'tr' : 'en';
// ?duvar: yalnız duvar, insansız ve yazısız. Sitemdeki proje sayfası bunu gösteriyor.
const YALNIZ_DUVAR = new URLSearchParams(location.search).has('duvar');
const Y = YAZI[dil];
const cevir = (o, ad) => (dil === 'en' ? o[ad + 'En'] : o[ad]);
const bul = (id) => document.getElementById(id);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Aynı sayılar hep aynı sonucu versin: herkes aynı duvarı görsün, yenileyince değişmesin.
function sans(a, b, c) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul((c || 0) + 13, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ---------- 2. DUVARIN HAFIZASI ----------
let hucreler = [], yerdekiler = [], dusenler = [], an = 0, sonrakiHafta = 0;
let hasat = {};             // hangi bitkinin çileği en son ne zaman toplandı
let kompostGunleri = [];   // komposta giden her parçanın günü
let olaylar = kayitOku();   // dokunulan, asılan, atılan parçalar. Ortak duvar açıksa herkesinki
let nefesGunu = -1;         // nefesi en son hangi gün saydım
let siradaki = 0, islenen = new Set();   // hangi olaylar duvara işlendi
const benim = new Set(oku('bio-decay-benim', []));   // ortak duvarda benim yaptıklarım

function oku(ad, yoksa) { try { return JSON.parse(localStorage.getItem(ad)) || yoksa; } catch (e) { return yoksa; } }
function sakla(ad, v) { try { localStorage.setItem(ad, JSON.stringify(v)); } catch (e) { /* gizli pencerede kayıt yok, sorun değil */ } }
function kayitOku() { return ORTAK_ACIK ? oku('bio-decay-ortak', { olaylar: [] }).olaylar : oku('bio-decay-izler', []); }

let yazmaSirasi = Promise.resolve();
function kayitYaz(olay) {
  olaylar.push(olay); islenen.add(olay); siradaki = 0;
  if (!ORTAK_ACIK) {
    if (olaylar.length > 600) olaylar.shift();
    return sakla('bio-decay-izler', olaylar);
  }
  olay.benim = true;
  // sırayla yazıyorum: önce atma, sonra asma
  yazmaSirasi = yazmaSirasi.then(() => ortakYaz(olay)).then(({ id, z }) => {
    Object.assign(olay, { id, z, g: gunu(z) });
    benim.add(id); sakla('bio-decay-benim', [...benim]);
    haber(Y.kaydedildi);
  }).catch((e) => haber(e.message === 'dolu' ? Y.dolu : Y.kaydolmadi));   // bu parça yalnız bende kalıyor, sayfa kapanınca gidiyor
}
let havaNo = 0, iklim = iklimKur(HAVALAR[0], BASLANGIC, GUNLUK, HAVA_ILK);
const gunu = (ms) => (ms - BASLANGIC) / GUN;
const simdi = () => gunu(Date.now() + saatFarki);

// el: atölyede kendim yaptıysam seçtiklerim (gl gliserin, ka kalınlık mm, pi pişme, th tohum)
function parcaYap(hucre, gun, malzeme, el) {
  const t = sans(hucre, Math.floor(gun * 10), 3);
  return { hucre, dogum: gun, malzeme, tohum: t * 10, omur: (HAVALAR[havaNo].erken ? ERKEN : 1) * 7 * (OMUR[0] + (OMUR[1] - OMUR[0]) * sans(hucre, Math.floor(gun * 10), 4)), dokunma: 0, yipranma: 0, izler: [], gl: 1, ka: 2, pi: 1, ...(el && el.el ? { el: 1, gl: el.gl, ka: el.ka, pi: el.pi, tohum: el.th, olay: el } : null) };
}
const yasi = (p, gun) => gun - p.dogum;   // takvim yaşı, gün olarak
const omru = (p) => p.omur * PISME_OMUR[p.pi];
// Asıl yaş: nemli günler iki güne kadar sayılıyor, dokunuşlar da ekleniyor.
const yorgunluk = (p, gun) => iklim.gecen(p.dogum, gun, 0) + p.yipranma;
const dusmeGunu = (p) => (p.dusecek === undefined ? (p.dusecek = iklim.neZaman(p.dogum, omru(p) - p.yipranma)) : p.dusecek);

function atolye(hafta) {
  const bos = [];
  for (let i = 0; i < SAYI; i++) if (!hucreler[i]) bos.push(i);
  bos.sort((a, b) => sans(a, hafta, 1) - sans(b, hafta, 1));
  bos.slice(0, hafta ? HAFTALIK_PARCA : ILK_PARCA).forEach((i) => {
    // İlk gün hepsi yeni olsa bir gün hepsi birden düşerdi. O yüzden yaşları karışık.
    const once = hafta ? 0 : sans(i, 0, 9) * 48;
    hucreler[i] = parcaYap(i, hafta * 7 - once, Math.floor(sans(i, hafta, 2) * MALZEMELER.length));
  });
}

// Gelen yalnız dokunduğu parçayı değil, bütün duvarın havasını değiştiriyor. Yeri başka olana başka kadar geliyor.
function nefes(gun) {
  if (gun === nefesGunu) return;   // günde bir kere
  nefesGunu = gun;
  hucreler.forEach((p) => { if (p) { p.yipranma += NEFES_GUN * 2 * sans(p.hucre, gun, 11); p.dusecek = undefined; } });
}
function olayUygula(o, hareketli) {
  nefes(Math.floor(o.g));
  const p = hucreler[o.h];
  if (o.b !== undefined) hasat[o.b] = o.g;   // toplanan çilek yeniden çiçekten başlıyor
  if (o.t === 'as') {
    let h = o.h;
    // iki kişi aynı anda aynı yere astıysa ikincisi yandaki boş hücreye geçiyor, kimsenin parçası kaybolmuyor
    if (ORTAK_ACIK) for (let i = 0; i < SAYI && hucreler[h]; i++) h = (h + 1) % SAYI;
    if (!hucreler[h]) hucreler[h] = parcaYap(h, o.g, o.m, o);
  }
  if (o.t === 'at' && p && (!ORTAK_ACIK || yasi(p, o.g) >= ATMA_HAFTA * 7 - 0.1)) dusur(p, o.g, hareketli, true);
  if (o.t === 'dokun' && p) {
    p.dokunma++; p.izler.push([o.x, o.y]);
    if (p.sonDokunma === Math.floor(o.g)) return;   // günde bir kere yaşlandırıyor, çok basan duvarı düşüremesin
    p.sonDokunma = Math.floor(o.g);
    p.yipranma += DOKUNMA_GUN * (iklim.gun(o.g)[0] < KURU_NEM ? KURU_DOKUNMA : 1);
    p.dusecek = undefined;
  }
}

// atildi: yere değil kompost çukuruna gidiyor
function dusur(p, gun, hareketli, atildi) {
  hucreler[p.hucre] = null;
  atildi = atildi || HAVALAR[havaNo].erken;   // Nişantaşı'nda kendi düşen de komposta gidiyor, yerde kokmuyor
  if (atildi) kompostGunleri.push(gun);
  const d = { ...p, atildi, dustu: gun, kay: sans(p.hucre, Math.floor(gun), 5) - 0.5, aci: (sans(p.hucre, Math.floor(gun), 6) - 0.5) * 5 };
  if (hareketli) dusenler.push({ ...d, sure: 0 }); else yerdekiler.push(d);
}

// Duvarı verilen güne kadar yaşlandırır.
function ilerle(gun, hareketli) {
  for (; siradaki < olaylar.length && olaylar[siradaki].g <= gun; siradaki++) {
    const o = olaylar[siradaki];
    if (islenen.has(o)) continue;
    islenen.add(o); gunGec(Math.max(an, o.g), hareketli); olayUygula(o, hareketli);
  }
  gunGec(gun, hareketli);
}
function gunGec(gun, hareketli) {
  while (sonrakiHafta * 7 <= gun) {
    dokul(sonrakiHafta * 7, hareketli);
    atolye(sonrakiHafta);
    sonrakiHafta++;
  }
  dokul(gun, hareketli);
  an = gun;
  yerdekiler = yerdekiler.filter((p) => gun - p.dustu < YERDE_HAFTA * 7);
}
function dokul(gun, hareketli) {
  hucreler.forEach((p) => { if (p && dusmeGunu(p) <= gun) dusur(p, hareketli ? gun : dusmeGunu(p), hareketli); });
}
// Baştan kurar: başlangıçtan verilen güne, arada kayıtlı dokunuşlar.
function kur(gun) {
  hucreler = Array(SAYI).fill(null); yerdekiler = []; dusenler = []; sonrakiHafta = 0; kompostGunleri = []; hasat = {};
  olaylar.sort((a, b) => a.g - b.g); siradaki = 0; islenen = new Set(); nefesGunu = -1; an = -PAY;
  ilerle(gun);
}

// ---------- 3. YAŞTAN GÖRÜNTÜYE ----------
function opaklik(hafta) {
  const son = { hafta: 14, opaklik: 0.90 };
  const t = [...YASLAR, son];
  for (let i = 1; i < t.length; i++) {
    if (hafta < t[i].hafta) {
      const k = (hafta - t[i - 1].hafta) / (t[i].hafta - t[i - 1].hafta);
      return t[i - 1].opaklik + (t[i].opaklik - t[i - 1].opaklik) * k;
    }
  }
  return son.opaklik;
}
// Tablo 2 mm'lik parça için. Kalın parça ışığı daha çok tutuyor, az pişmişin nişastası bulanık kalıyor.
const parcaOpak = (p, hafta) => kis(1 - Math.pow(1 - opaklik(hafta), p.ka / 2) + (p.pi === 0 ? 0.15 : 0));
const yasSirasi = (hafta) => YASLAR.reduce((s, y, i) => (hafta >= y.hafta ? i : s), 0);
const kis = (v) => Math.max(0, Math.min(1, v));

function gorunus(p, gun) {
  const hafta = yasi(p, gun) / 7, kuflu = iklim.gecen(p.dogum, gun, 2) * GLISERIN_SU[p.gl];
  const kuru = MALZEMELER[p.malzeme].olculdu
      ? ara(CILEK_SON, iklim.gun(p.dogum)[0]) * (1 - Math.exp(-iklim.gecen(p.dogum, gun, 1)))   // çileğin rengi: ölçülmüş hızla
      : hafta < 3 ? hafta / 6 : 0.5 + kis((hafta - 3) / 6) * 0.5;     // ötekiler: paftamdaki haftalarla
  const bas = GLISERIN_CATLAK[p.gl];
  return {
    satir: MALZEMELER[p.malzeme].satir, tohum: p.tohum, izler: p.izler,
    kuru: kis(kuru + (p.pi === 2 ? 0.3 : 0)),                         // yanık olan baştan koyu
    opak: parcaOpak(p, hafta),
    catlak: kis((yorgunluk(p, gun) / omru(p) - bas) / (1 - bas)),          // ömrünün ortasında çatlamaya başlıyor
    su: kis((ara(SU, iklim.gun(gun)[0]) - 5) / 23) * GLISERIN_SU[p.gl],
    kuf: kuflu > KUF_BASLAR ? 1 - Math.exp(-(kuflu - KUF_BASLAR) / KUF_YAYILIR) : 0,
  };
}

// ---------- 4. SAHNENİN ÖLÇÜLERİ ----------
const tArka = bul('arka'), tParca = bul('parcalar'), tOn = bul('on');
const cArka = tArka.getContext('2d'), cOn = tOn.getContext('2d');
let filmHazir = false, sayfayaSoyledim = false, ortakGeldi = false;
const film = filmMakinesi(tParca, () => { filmHazir = true; ornekleriCiz(); });
let S = {};

function olc() {
  const r = bul('sahne').getBoundingClientRect();
  const oran = Math.min(devicePixelRatio || 1, 2);
  [tArka, tParca, tOn].forEach((t) => { t.width = Math.round(r.width * oran); t.height = Math.round(r.height * oran); });
  const [sut, sat] = r.width < 640 ? DAR : GENIS;
  const zemin = 46;                                      // altta görünen zemin
  const h = Math.min((r.width * (r.width < 640 ? 0.92 : 0.86)) / sut, (r.height - zemin - 22) / sat);
  S = { en: r.width, boy: r.height, oran, sut, sat, h, x: (r.width - sut * h) / 2, y: r.height - zemin - sat * h, yer: r.height - zemin };
  if (YALNIZ_DUVAR) {   // dar ekranda da yatay dursun, kenarlara kadar dolsun
    const [su, sa] = GENIS, k = Math.min((r.width - 4) / su, (r.height - 4) / sa), y = (r.height - sa * k) / 2;
    Object.assign(S, { sut: su, sat: sa, h: k, x: (r.width - su * k) / 2, y, yer: y + sa * k });
  }
  const cEn = Math.min(170, h * 2.4);                    // kompost çukuru: sağda, zeminin içinde
  S.cukur = { x: S.x + sut * h - cEn, en: cEn, boy: zemin - 10 };
  S.gozX = r.width / 2; S.gozY = S.yer - (155 / HUCRE_CM) * S.h;   // göz hizası 155 cm
}
// z: 0 ön çerçeve, 1 arka çerçeve, daha büyüğü duvarın arkası
function goz(x, y, z) {
  const k = 1 - DERIN * z;
  return [S.gozX + (x - S.gozX) * k, S.gozY + (y - S.gozY) * k];
}
const hucreYeri = (i) => [S.x + ((i % S.sut) + 0.5) * S.h, S.y + (Math.floor(i / S.sut) + 0.5) * S.h];

// ---------- kompostta yetişen çilekler ----------
// 0 çiçek, 1 olgun. Sıcak günde hızlı, soğukta yavaş büyüyor.
function cilekHali(b, gun) {
  const tur = CILEK_OLGUN + CILEK_BEKLER;
  const g = hasat[b] === undefined ? iklim.gecen(0, gun, 3) + sans(b, 0, 8) * tur : iklim.gecen(hasat[b], gun, 3);
  return Math.min(1, (g % tur) / CILEK_OLGUN);
}
const olgunlar = () => [...Array(BITKI).keys()].filter((b) => cilekHali(b, an) >= 1);
function cilegeKac() {   // en yakın olgun çileğe kaç gün var?
  for (let d = 0; d < 200; d++) for (let b = 0; b < BITKI; b++) if (cilekHali(b, an + d) >= 1) return d;
  return 200;
}
function cizCilekler(c) {
  const q = S.cukur, b0 = Math.min(q.en / BITKI, S.h * 0.5);
  c.lineWidth = Math.max(0.8, S.h * 0.018); c.lineJoin = 'round';
  for (let b = 0; b < BITKI; b++) {
    const x = q.x + (b + 0.5) * (q.en / BITKI), y = S.yer, u = b0 * (1.25 + sans(b, 1, 8) * 0.4), n = cilekHali(b, an);
    c.strokeStyle = MAVI; c.fillStyle = 'rgba(255,255,255,.85)';
    [-0.75, 0.1, 0.85].forEach((e, i) => {   // üç sap, her birinde üçlü yaprak
      const a = e * 0.75 + (sans(b, i, 7) - 0.5) * 0.3, tx = x + Math.sin(a) * u, ty = y - Math.cos(a) * u;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - u * 0.5, tx, ty); c.stroke();
      [-0.9, 0, 0.9].forEach((d) => {
        c.save(); c.translate(tx, ty); c.rotate(a + d); c.beginPath(); c.moveTo(0, 0);
        c.quadraticCurveTo(-u * 0.2, -u * 0.18, 0, -u * 0.36); c.quadraticCurveTo(u * 0.2, -u * 0.18, 0, 0); c.fill(); c.stroke(); c.restore();
      });
    });
    // meyve: önce beyaz çiçek kadar, sonra büyüyüp kızarıyor
    const m = u * (0.12 + 0.2 * n), mx = x + u * 0.42 * (b % 2 ? 1 : -1), my = y - u * 0.62;
    c.beginPath(); c.moveTo(x, y - u * 0.3); c.quadraticCurveTo(x + (mx - x) * 0.5, my - u * 0.25, mx, my); c.stroke();
    const k = kis((n - 0.75) / 0.25);
    c.fillStyle = `rgb(${255 - 39 * k},${255 - 198 * k},${255 - 227 * k})`;
    c.beginPath(); c.moveTo(mx - m, my); c.quadraticCurveTo(mx - m * 0.9, my + m * 1.3, mx, my + m * 2); c.quadraticCurveTo(mx + m * 0.9, my + m * 1.3, mx + m, my); c.quadraticCurveTo(mx, my - m * 0.5, mx - m, my); c.fill(); c.stroke();
  }
}

// ---------- 5. ARKADAKİLER ----------
// İnsanlar opaklığı okutuyor: yeni parçadan görünüyorlar, yaşlı parça onları saklıyor.
const SEKIL = SILUETLER.map((s) => ({ ...s, cizim: new Path2D(s.yol) }));
let yuruyenler = [];
function insanEkle(basta) {
  const s = SEKIL[Math.floor(Math.random() * SEKIL.length)];
  const yon = Math.random() < 0.5 ? 1 : -1;
  yuruyenler.push({ s, yon, z: 1.5 + Math.random() * 1.1, hiz: 0.75 + Math.random() * 0.4, x: basta === undefined ? (yon > 0 ? -0.15 : 1.15) : basta, t: Math.random() * 9 });
}
insanEkle(0.24); insanEkle(0.7);
let sonrakiInsan = 3;

function cizArka() {
  const c = cArka;
  c.setTransform(S.oran, 0, 0, S.oran, 0, 0);
  c.fillStyle = '#fff'; c.fillRect(0, 0, S.en, S.boy);
  if (YALNIZ_DUVAR) return cerceve(c, 1, ACIK, 1.2);
  // zemin: kesitimdeki mercan tarama
  c.strokeStyle = MERCAN; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, S.yer); c.lineTo(S.en, S.yer); c.stroke();
  c.lineWidth = 1; c.globalAlpha = 0.55; c.beginPath();
  for (let x = -40; x < S.en; x += 22) { c.moveTo(x, S.boy + 2); c.lineTo(x + 30, S.yer + 16); }
  c.stroke(); c.globalAlpha = 1;
  // kompost çukuru: toplanan parçalar burada eriyor
  const q = S.cukur;
  c.fillStyle = '#fff'; c.font = '500 14px "Brother 1816 Printed", "DM Sans", sans-serif';
  const yaziEn = c.measureText(Y.kompost).width;
  c.fillRect(q.x - yaziEn - 18, S.yer + 12, yaziEn + 14, 22); c.fillRect(q.x, S.yer - 1, q.en, q.boy + 1);
  c.strokeStyle = MERCAN; c.lineWidth = 1.5; c.beginPath();
  c.moveTo(q.x, S.yer); c.lineTo(q.x, S.yer + q.boy); c.lineTo(q.x + q.en, S.yer + q.boy); c.lineTo(q.x + q.en, S.yer); c.stroke();
  c.fillStyle = MAVI; c.fillText(Y.kompost, q.x - yaziEn - 11, S.yer + 28);
  // insanlar, uzaktaki önce
  const insanBoy = (170 / HUCRE_CM) * S.h;
  c.fillStyle = MAVI;
  yuruyenler.sort((a, b) => b.z - a.z).forEach((y) => {
    const k = 1 - DERIN * y.z, o = (insanBoy * k) / 1000;
    const [, ayak] = goz(0, S.yer, y.z);
    c.save();
    c.translate(y.x * S.en, ayak - 1000 * o - Math.abs(Math.sin(y.t * 5)) * insanBoy * 0.008);
    // köpek gezdirenin tasması kesitte sağda, o yüzden yönüne göre çeviriyorum
    if (y.yon < 0) { c.translate(y.s.en * o, 0); c.scale(-1, 1); }
    c.scale(o, o); c.fill(y.s.cizim, 'evenodd');
    c.restore();
  });
  // arka çerçeve
  cerceve(c, 1, ACIK, 1.2);
}
function cerceve(c, z, renk, kalin) {
  c.strokeStyle = renk; c.lineWidth = kalin; c.beginPath();
  for (let i = 0; i <= S.sut; i++) { c.moveTo(...goz(S.x + i * S.h, S.y, z)); c.lineTo(...goz(S.x + i * S.h, S.yer, z)); }
  for (let j = 0; j <= S.sat; j++) { c.moveTo(...goz(S.x, S.y + j * S.h, z)); c.lineTo(...goz(S.x + S.sut * S.h, S.y + j * S.h, z)); }
  c.stroke();
}

// ---------- 6. PARÇALAR ----------
let vurgu = -1, uzerinde = -1, secili = -1, parmak = null, basinc = 0;

function cizParcalar() {
  film.basla(tArka);
  const o = S.oran, k = 1 - DERIN * 0.5;
  // yerdekiler: zamanla küçülüp toprağa karışıyor
  if (!YALNIZ_DUVAR) yerdekiler.forEach((p) => {
    const g = kis((an - p.dustu) / (YERDE_HAFTA * 7)), kalan = Math.sqrt(1 - ara(TOPRAK, an - p.dustu));
    film.ciz({ ...gorunus(p, p.dustu), ...yerdeki(p), en: S.h * 0.8 * kalan * o, boy: S.h * 0.26 * kalan * o, gorunur: 1 - g * g * g, soluk: vurgu >= 0 ? 0.85 : 0 });
  });
  hucreler.forEach((p, i) => {
    if (!p || (tutulan && tutulan.p === p)) return;
    const [x, y] = goz(...hucreYeri(i), 0.5);
    const g = gorunus(p, an);
    const f = { ...g, x: x * o, y: y * o, en: S.h * k * o, boy: S.h * k * o };
    if (vurgu >= 0 && yasSirasi(yasi(p, an) / 7) !== vurgu) f.soluk = 0.88;
    if (i === uzerinde && parmak) f.basi = [parmak[0], parmak[1], basinc];
    film.ciz(f);
  });
  dusenler.forEach((p) => {
    const hedef = yerdeki(p), [x0, y0] = p.x0 === undefined ? goz(...hucreYeri(p.hucre), 0.5) : [p.x0, p.y0];
    const yol = Math.max(1, hedef.y / o - y0), sure = Math.sqrt(yol / (S.h * 14));   // yüksekten düşen daha geç iner
    p.oran = p.sure / sure;
    const t = kis(p.oran), yat = kis((t - 0.75) / 0.25);
    film.ciz({ ...gorunus(p, p.dustu), x: (x0 + (hedef.x / o - x0) * t) * o, y: (y0 + yol * t * t) * o, en: S.h * (k - 0.17 * yat) * o, boy: S.h * (k - 0.71 * yat) * o, don: p.aci * 0.25 * t * (1 - yat) });
  });
  // elde tutulan en üstte
  if (tutulan) film.ciz({ ...gorunus(tutulan.p, an), x: tutulan.x * o, y: tutulan.y * o, en: S.h * k * o, boy: S.h * k * o });
  const inen = dusenler.filter((p) => p.oran >= 1);
  if (inen.length) { yerdekiler.push(...inen); dusenler = dusenler.filter((p) => p.oran < 1); }
}
function yerdeki(p) {
  if (p.atildi) {
    const q = S.cukur, en = S.h * 0.8, yan = sans(p.hucre, Math.floor(p.dustu), 7);
    return { x: (q.x + en / 2 + yan * Math.max(0, q.en - en)) * S.oran, y: (S.yer + q.boy - 5 - (p.kay + 0.5) * (q.boy - 12)) * S.oran, don: 0 };
  }
  const [x] = hucreYeri(p.hucre);
  return { x: (x + p.kay * S.h * 1.6) * S.oran, y: (S.yer + 3 + (p.kay + 0.5) * 14) * S.oran, don: 0 };
}

// ---------- 7. ÖNDEKİ ÇERÇEVE ----------
function cizOn() {
  const c = cOn;
  c.setTransform(S.oran, 0, 0, S.oran, 0, 0);
  c.clearRect(0, 0, S.en, S.boy);
  // öndeki ve arkadaki çerçeveyi bağlayan kısa parçalar
  c.strokeStyle = MAVI; c.lineWidth = 0.7; c.globalAlpha = 0.55; c.beginPath();
  for (let i = 0; i <= S.sut; i++) for (let j = 0; j <= S.sat; j++) {
    c.moveTo(S.x + i * S.h, S.y + j * S.h); c.lineTo(...goz(S.x + i * S.h, S.y + j * S.h, 1));
  }
  c.stroke(); c.globalAlpha = 1;
  cerceve(c, 0, MAVI, 1.6);
  if (!YALNIZ_DUVAR) cizCilekler(c);
  // klipsler yalnız dolu hücrede
  c.fillStyle = MAVI; const k = Math.max(2, S.h * 0.05);
  hucreler.forEach((p, i) => {
    if (!p || (tutulan && tutulan.p === p)) return;
    const [x, y] = goz(...hucreYeri(i), 0.5), r = S.h * 0.42;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => c.fillRect(x + a * r - k / 2, y + b * r - k / 2, k, k));
  });
  if (tutulan) {   // nereye bırakılacağı belli olsun
    const q = S.cukur;
    c.strokeStyle = MERCAN; c.lineWidth = cukurda(tutulan.x, tutulan.y) ? 5 : 3; c.strokeRect(q.x, S.yer, q.en, q.boy);
    return;
  }
  const i = secili >= 0 ? secili : uzerinde;
  if (i >= 0) {
    const [x, y] = hucreYeri(i);
    c.strokeStyle = MERCAN; c.lineWidth = 3; c.strokeRect(x - S.h / 2, y - S.h / 2, S.h, S.h);
    if (ikizi >= 0 && i === secili) {   // aynı tariften çıkan ikizi nerede
      const [a, b] = hucreYeri(ikizi), l = Math.hypot(a - x, b - y), u = (a - x) / l, v = (b - y) / l;
      const kenar = (S.h / 2) / Math.max(Math.abs(u), Math.abs(v));   // çizgi karelerin kenarında başlayıp bitsin
      c.strokeRect(a - S.h / 2, b - S.h / 2, S.h, S.h);
      if (l > kenar * 2 + 4) { c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(x + u * kenar, y + v * kenar); c.lineTo(a - u * kenar, b - v * kenar); c.stroke(); c.setLineDash([]); }
    }
    if (!hucreler[i]) {   // boş hücreye yeni parça asılabildiği belli olsun
      const a = S.h * 0.14; c.lineWidth = 2; c.beginPath();
      c.moveTo(x - a, y); c.lineTo(x + a, y); c.moveTo(x, y - a); c.lineTo(x, y + a); c.stroke();
    }
  }
}

// ---------- 8. DOKUNMA ----------
function hangiHucre(e) {
  const r = tOn.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const a = Math.floor((x - S.x) / S.h), b = Math.floor((y - S.y) / S.h);
  if (a < 0 || b < 0 || a >= S.sut || b >= S.sat) return { i: -1 };
  const i = b * S.sut + a, [mx, my] = hucreYeri(i);
  return { i, x: ((x - mx) / S.h) * 2, y: ((y - my) / S.h) * 2 };
}
// Kayıt yalnız gerçek havadaki, bugünkü duvar için. Ötekiler deneme.
const bugunde = () => havaNo === 0;

function dokun(i, x, y) {
  const o = { t: 'dokun', h: i, g: an, x: +x.toFixed(2), y: +y.toFixed(2) };
  olayUygula(o);
  if (bugunde()) kayitYaz(o);   // öteki odalardaki dokunuşlar yalnız deneme
}

// ---------- tutup atma ----------
// Fareyle parçayı tutup zemine bırakınca komposta gidiyor. Başka yere bırakınca yerine dönüyor.
// Telefonda sürüklemek sayfayı kaydırıyor, orada karttaki düğme var.
let basilan = null, tutulan = null, yeniBirakti = false;
let parmakla = false;   // son dokunuş fareyle mi, telefonda parmakla mı
const atilabilir = (p) => !ORTAK_ACIK || !bugunde() || yasi(p, an) >= ATMA_HAFTA * 7;
const cukurda = (x, y) => y > S.yer - 8;

function komposta(i) {
  const p = hucreler[i];
  if (!p || !atilabilir(p)) return;
  const o = { t: 'at', h: i, g: an };
  dusur(p, an, true, true);
  if (bugunde()) kayitYaz(o);
}
tOn.addEventListener('pointerdown', (e) => {
  yeniBirakti = false; parmakla = e.pointerType === 'touch';
  const v = hangiHucre(e);
  if (e.pointerType === 'touch' || e.button || !hucreler[v.i] || !atilabilir(hucreler[v.i])) return;
  basilan = { i: v.i, p: hucreler[v.i], x: e.clientX, y: e.clientY };
  tOn.setPointerCapture(e.pointerId);
});
function birak(e) {
  if (tutulan) {
    yeniBirakti = true;   // arkasından gelen tıklama kart açmasın
    const { i, p, x, y } = tutulan;
    if (e.type === 'pointerup' && cukurda(x, y) && hucreler[i] === p) {
      komposta(i);
      Object.assign(dusenler[dusenler.length - 1], { x0: x, y0: y });   // elimden bıraktığım yerden düşsün
      kartAc(i);
    }
  }
  basilan = tutulan = null; tOn.style.cursor = '';
}
tOn.addEventListener('pointerup', birak);
tOn.addEventListener('pointercancel', birak);

tOn.addEventListener('pointermove', (e) => {
  if (basilan && (tutulan || Math.hypot(e.clientX - basilan.x, e.clientY - basilan.y) > 7)) {
    const r = tOn.getBoundingClientRect();
    kartKapat(); uzerinde = -1; parmak = null; tOn.style.cursor = 'grabbing';
    tutulan = { i: basilan.i, p: basilan.p, x: e.clientX - r.left, y: e.clientY - r.top };
    return;
  }
  if (e.pointerType === 'touch' || (secili >= 0 && !gezerken) || kompostAcik) return;
  const v = hangiHucre(e);
  if (v.i !== uzerinde) {
    kartKapat(); uzerinde = v.i; basinc = 0;
    if (hucreler[v.i]) gezmeSaati = setTimeout(() => { if (uzerinde === v.i && hucreler[v.i] && !basilan) kartAc(v.i, true); }, GEZME_MS);
    tOn.style.cursor = hucreler[v.i] && atilabilir(hucreler[v.i]) ? 'grab' : '';
  }
  parmak = v.i >= 0 ? [v.x, v.y] : null;
});
tOn.addEventListener('pointerleave', () => { clearTimeout(gezmeSaati); if (gezerken) kartKapat(); uzerinde = -1; parmak = null; });
tOn.addEventListener('click', (e) => {
  if (yeniBirakti) { yeniBirakti = false; return; }
  const v = hangiHucre(e);
  if (kompostUstunde(e)) return kompostAcik ? kartKapat() : kompostKart();
  if (v.i < 0 || (secili === v.i && !gezerken)) return kartKapat();
  if (hucreler[v.i]) {
    dokun(v.i, Math.max(-0.7, Math.min(0.7, v.x)), Math.max(-0.7, Math.min(0.7, v.y)));
    // fareyle yalnız iz kalıyor, bilgisi zaten üstüne gelince çıkıyor. Telefonda üstüne gelmek yok, kart orada açılıyor.
    if (!parmakla) { if (gezerken) kartYenile(); else kartKapat(); return; }
  }
  kartAc(v.i);
});
tOn.addEventListener('keydown', (e) => {
  const yon = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -S.sut, ArrowDown: S.sut }[e.key];
  if (yon) {
    e.preventDefault(); kartKapat();
    const y = uzerinde < 0 ? 0 : uzerinde + yon;
    if (y >= 0 && y < SAYI) uzerinde = y;
  }
  if (e.key === 'Enter' && uzerinde >= 0) { if (hucreler[uzerinde]) dokun(uzerinde, 0, 0); kartAc(uzerinde); }
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') { basilan = tutulan = null; tOn.style.cursor = ''; kartKapat(); notKapat(); } });

// ---------- 9. KART ----------
// Kartın ve alttaki örneklerin küçük resimleri. Tek bir gizli tuvalde çizip kopyalıyorum.
const kTuval = document.createElement('canvas'); kTuval.width = kTuval.height = 468;
const kArka = document.createElement('canvas'); kArka.width = kArka.height = 468;
const kFilm = filmMakinesi(kTuval, () => { ornekleriCiz(); if (secili >= 0) kartYenile(); });

function kucukResim(hedef, g) {
  const c = kArka.getContext('2d'), n = 468;
  c.fillStyle = '#fff'; c.fillRect(0, 0, n, n);
  // arkasına bir insan koyuyorum ki ne kadar saydam olduğu anlaşılsın
  c.save(); c.fillStyle = MAVI; c.translate(150, 40); c.scale(0.52, 0.52); c.fill(SEKIL[1].cizim, 'evenodd'); c.restore();
  c.strokeStyle = ACIK; c.lineWidth = 5; c.strokeRect(38, 38, n - 76, n - 76);
  kFilm.basla(kArka);
  kFilm.ciz({ su: 0.3, ...g, x: n / 2, y: n / 2, en: n * 0.93, boy: n * 0.93 });
  hedef.width = hedef.height = n;
  const h = hedef.getContext('2d');
  h.drawImage(kArka, 0, 0); h.drawImage(kTuval, 0, 0);
  h.strokeStyle = MAVI; h.lineWidth = 6; h.strokeRect(3, 3, n - 6, n - 6);
}

function tarihYaz(gun) {
  return new Date(BASLANGIC.getTime() + gun * GUN).toLocaleDateString(dil === 'en' ? 'en-GB' : 'tr-TR', { timeZone: 'Europe/Istanbul' });
}
// Aynı meyveden, aynı tarifle, aynı hafta asılmış parçalardan en yakındaki.
let ikizi = -1;
let gezerken = false, gezmeSaati = 0;   // kart fare üstünde durduğu için mi açık? O zaman fare gidince kapanıyor
const GEZME_MS = 180;                   // fare bu kadar durunca açılsın, geçerken yanıp sönmesin
function ikizBul(i) {
  const p = hucreler[i], [x, y] = hucreYeri(i);
  const uzak = (j) => { const [a, b] = hucreYeri(j); return Math.hypot(a - x, b - y); };
  if (!p) return -1;
  const ayni = [...Array(SAYI).keys()].filter((j) => { const q = hucreler[j]; return q && j !== i && ['malzeme', 'gl', 'ka', 'pi'].every((n) => q[n] === p[n]) && Math.abs(q.dogum - p.dogum) < 3.5; });
  return ayni.length ? ayni.sort((a, b) => uzak(a) - uzak(b))[0] : -1;
}
function kartAc(i, gezen = false) {
  clearTimeout(gezmeSaati);
  if (!gezen) { notKapat(); uzerinde = -1; parmak = null; }
  kompostAcik = false; secili = i; ikizi = ikizBul(i); gezerken = gezen;
  const k = bul('kart'), p = hucreler[i];
  k.hidden = false; k.classList.toggle('gezen', gezen);
  k.innerHTML = p
    ? (ikizi < 0 ? '<canvas></canvas>' : `<div class="cift"><div><canvas></canvas><b>${Y.bu}</b><span></span></div><button type="button"><canvas></canvas><b></b><span></span></button></div><p class="kucuk ayni"></p>`) + '<p class="etiket"></p><p class="yasi"></p><p class="kucuk hal"></p><p class="kucuk son"></p>'
    : `<p><b>${Y.bos}</b></p><button type="button" class="at kendin">${Y.kendin}</button><p class="kucuk hazir">${Y.bosMetin}</p>`;
  if (!p) {
    k.querySelector('.kendin').onclick = () => atolyeAc(i);
    MALZEMELER.forEach((m, n) => {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'secenek'; d.innerHTML = '<canvas></canvas><span></span>';
      d.lastChild.textContent = cevir(m, 'ad');
      kucukResim(d.firstChild, { satir: m.satir, tohum: 2 + n, kuru: 0.1, opak: 0.25, catlak: 0 });
      d.onclick = () => {
        const o = { t: 'as', h: i, g: an, m: n };
        olayUygula(o); if (bugunde()) kayitYaz(o);
        kartAc(i);
      };
      k.append(d);
    });
  }
  if (ikizi >= 0) {
    const [a, b] = hucreYeri(i), [x, y] = hucreYeri(ikizi), q = k.querySelector('.cift button');
    q.querySelector('b').textContent = Y.ikiz.replace('{n}', Math.round((Math.hypot(a - x, b - y) / S.h) * HUCRE_CM));
    q.onclick = () => kartAc(ikizi);
    k.querySelector('.ayni').textContent = (Math.abs(p.dogum - hucreler[ikizi].dogum) < 1 ? Y.ayniGun : Y.ayniHafta) + ' ' + Y.ayniDegil;
  }
  if (p && !atilabilir(p)) k.insertAdjacentHTML('beforeend', `<p class="kucuk">${Y.dahaGenc}</p>`);
  else if (p && gezen) k.insertAdjacentHTML('beforeend', `<p class="kucuk">${Y.surukle}</p>`);
  else if (p) {
    const d = document.createElement('button');
    d.type = 'button'; d.className = 'at'; d.textContent = Y.at;
    d.onclick = () => { komposta(i); kartAc(i); };   // boşalan yere hemen yenisi asılsın
    k.append(d);
  }
  const x = document.createElement('button');
  x.type = 'button'; x.className = 'kapat'; x.textContent = '×'; x.setAttribute('aria-label', Y.kapat); x.onclick = kartKapat;
  k.append(x);
  kartYenile();
  // kart hücrenin yanında dursun ama ekrandan taşmasın
  const [hx, hy] = hucreYeri(i), w = k.offsetWidth, h = k.offsetHeight;
  // ikizi varsa onu da kapatmasın: önce sağa, olmazsa sola, olmazsa ikisinin dışına
  const xler = ikizi < 0 ? [hx] : [hx, hucreYeri(ikizi)[0]], pay = S.h * 0.7;
  const yerler = [hx + pay, hx - pay - w, Math.max(...xler) + pay, Math.min(...xler) - pay - w].filter((x) => x > 8 && x + w < S.en - 8);
  const acik = yerler.find((x) => xler.every((a) => a + S.h / 2 < x || a - S.h / 2 > x + w));
  k.style.left = (acik !== undefined ? acik : yerler.length ? yerler[0] : 8) + 'px';
  k.style.top = Math.max(8, Math.min(S.boy - h - 8, hy - h / 2)) + 'px';
}
function kartYenile() {
  const p = hucreler[secili], k = bul('kart');
  if (!p || !k.querySelector('.etiket')) return;
  const g = yasi(p, an), h = Math.floor(g / 7), yas = YASLAR[yasSirasi(g / 7)];
  kucukResim(k.querySelector('canvas'), gorunus(p, an));
  k.querySelector('.etiket').textContent = `${cevir(MALZEMELER[p.malzeme], 'ad')} - ${tarihYaz(p.dogum)}`;
  k.querySelector('.yasi').innerHTML = `<b>${cevir(yas, 'ad')}</b>, %${Math.round(parcaOpak(p, g / 7) * 100)} ${Y.opak}`;
  if (dil === 'en') k.querySelector('.yasi').innerHTML = `<b>${yas.adEn}</b>, ${Math.round(parcaOpak(p, g / 7) * 100)}% ${Y.opak}`;
  // Tablodaki cümle orta hava için. Çok kuru ya da çok ıslaksa filmin o anki hali daha doğru.
  const nem = iklim.gun(an)[0];
  k.querySelector('.hal').textContent = nem < KURU_NEM ? Y.cam : nem >= 80 ? Y.yumusak : cevir(yas, 'metin');
  const kalan = Math.round((dusmeGunu(p) - an) / 7), gr = gorunus(p, an);
  const satirlar = p.el ? [(ORTAK_ACIK && !p.olay.benim && !benim.has(p.olay.id) ? Y.baskasi : Y.senYaptin) + ' ' + Y.ozellik[p.gl] + ', ' + String(p.ka).replace('.', dil === 'en' ? '.' : ',') + ' mm.'] : [];
  satirlar.push(`${h} ${Y.hafta} ${Math.floor(g % 7)} ${Y.gun} · ${p.dokunma} ${Y.dokunma}`);
  if (MALZEMELER[p.malzeme].olculdu) satirlar.push(Y.kirmizi.replace('{n}', Math.round(gr.kuru * 100)));
  if (gr.kuf > 0) satirlar.push(Y.kuf.replace('{n}', Math.round(iklim.gecen(p.dogum, an, 2))));
  const kalanYaz = (n) => (n < 1 ? Y.dusecekAz : Y.dusecek.replace('{n}', n));
  const q = hucreler[ikizi], cift = k.querySelector('.cift');
  if (cift && q) {
    kucukResim(cift.querySelectorAll('canvas')[1], gorunus(q, an));
    const [a, b] = cift.querySelectorAll('span'), tekil = (s) => s.replace(/\b1 weeks/, '1 week');
    a.textContent = tekil(kalanYaz(kalan)); b.textContent = tekil(kalanYaz(Math.round((dusmeGunu(q) - an) / 7)));
  } else satirlar.push(kalanYaz(kalan));
  k.querySelector('.son').innerHTML = satirlar.join('<br>').replace(/\b1 (week|day|touche)s/g, (m, a) => '1 ' + a.replace('touche', 'touch'));   // İngilizcede 1 tekil
}
// Komposta basınca: içeride kaç parça var, ne kadarı eridi?
let kompostAcik = false;
function kompostUstunde(e) {
  const r = tOn.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  return y > S.yer && x > S.cukur.x - 80 && x < S.cukur.x + S.cukur.en;   // yazısına basınca da açılsın
}
function kompostKart() {
  kartKapat(); notKapat(); uzerinde = -1; kompostAcik = true;
  const k = bul('kart');
  k.hidden = false; k.classList.remove('gezen');
  k.innerHTML = `<p><b>${Y.kompost}</b></p><p class="kompostSayi"></p><p class="kucuk">${Y.kompostMetin}</p><p class="kucuk cilekSayi"></p><button type="button" class="at">${Y.cilekYap}</button><button type="button" class="kapat" aria-label="${Y.kapat}">×</button>`;
  k.lastChild.onclick = kartKapat;
  k.querySelector('.at').onclick = () => atolyeAc(-1, 2);
  kompostYenile();
  k.style.left = Math.max(8, S.cukur.x + S.cukur.en - k.offsetWidth) + 'px';
  k.style.top = Math.max(8, S.yer - k.offsetHeight - S.h * 1.1) + 'px';   // çilekler görünsün
}
function kompostYenile() {
  const n = kompostGunleri.length, eriyen = n ? kompostGunleri.reduce((t, g) => t + ara(TOPRAK, an - g), 0) / n : 0;
  bul('kart').querySelector('.kompostSayi').textContent = n ? Y.kompostSayi.replace('{n}', n).replace('{y}', Math.round(eriyen * 100)) : Y.kompostBos;
  const o = olgunlar().length;
  bul('kart').querySelector('.cilekSayi').textContent = o ? Y.cilekVar.replace('{n}', o) : Y.cilekYok.replace('{n}', cilegeKac());
  bul('kart').querySelector('.at').hidden = !o;
}
function kartKapat() { clearTimeout(gezmeSaati); gezerken = false; kompostAcik = false; secili = ikizi = -1; bul('kart').hidden = true; }

// ---------- 10. ZAMAN VE ALT ŞERİT ----------
// Duvar hep şu anı gösteriyor. Hızlandırmıyorum, yaşlandığını görmek için geri gelmek gerekiyor.
let atolyeAcik = false;

function yaziYenile() {
  const d = new Date(BASLANGIC.getTime() + an * GUN);
  bul('tarih').innerHTML = `<b>${d.toLocaleDateString(dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })}</b>${Y.nem.replace('{n}', Math.round(iklim.gun(an)[0]))}, ${Math.round(iklim.gun(an)[1])} °C`;
  const say = [0, 0, 0, 0];
  hucreler.forEach((p) => { if (p) say[yasSirasi(yasi(p, an) / 7)]++; });
  document.querySelectorAll('.yas span').forEach((s, i) => { s.textContent = `${cevir(YASLAR[i], 'sure')} · ${say[i]}`; });
}
YASLAR.forEach((y, i) => {
  const d = document.createElement('button');
  d.type = 'button'; d.className = 'yas'; d.setAttribute('aria-pressed', 'false');
  d.innerHTML = `<canvas></canvas><b>${cevir(y, 'ad')}</b><span></span>`;
  // üstüne gelince duvarda yalnız o yaştakiler kalıyor; basınca sabitleniyor (telefonda üstüne gelmek yok)
  let sabit = false;
  const ayarla = (v) => { vurgu = v; };
  d.onpointerenter = (e) => { if (e.pointerType === 'mouse') ayarla(i); };
  d.onpointerleave = (e) => { if (e.pointerType === 'mouse') ayarla(document.querySelector('.yas[aria-pressed="true"]') ? [...bul('yaslar').children].findIndex((n) => n.getAttribute('aria-pressed') === 'true') : -1); };
  d.onclick = () => {
    sabit = d.getAttribute('aria-pressed') !== 'true';
    [...bul('yaslar').children].forEach((n) => n.setAttribute('aria-pressed', 'false'));
    d.setAttribute('aria-pressed', String(sabit)); ayarla(sabit ? i : -1);
  };
  bul('yaslar').append(d);
});
// ---------- hava seçimi ----------
// Aynı duvar, aynı gün, başka hava. Baştan hesaplanıyor: sanki hep orada durmuş gibi.
HAVALAR.forEach((h, i) => {
  const d = document.createElement('button');
  d.type = 'button'; d.className = 'hava'; d.setAttribute('aria-pressed', String(i === 0));
  d.innerHTML = `<b>${cevir(h, 'ad')}</b><span>${cevir(h, 'alt')}</span>`;
  d.onclick = () => {
    havaNo = i; iklim = iklimKur(HAVALAR[i], BASLANGIC, GUNLUK, HAVA_ILK);
    [...bul('havalar').children].forEach((n, j) => n.setAttribute('aria-pressed', String(i === j)));
    kartKapat(); kur(simdi()); yaziYenile();
  };
  bul('havalar').append(d);
});
function ornekleriCiz() {
  if (!kFilm) return;
  [0.4, 2, 4.5, 9].forEach((h, i) => {
    // örnekler paftadaki gibi: hava karışmıyor, yalnız haftalar
    const kuru = h < 3 ? h / 6 : 0.5 + kis((h - 3) / 6) * 0.5;
    kucukResim(bul('yaslar').children[i].firstChild, { satir: 0, tohum: 3.4, izler: [], kuru, opak: opaklik(h), catlak: [0, 0, 0.25, 0.7][i], su: 0.2 });
  });
}

// ---------- 11. NASIL ÇALIŞIYOR ----------
function notKapat() { bul('not').hidden = true; bul('nasilDugme').setAttribute('aria-expanded', 'false'); }
bul('nasilDugme').onclick = () => {
  const n = bul('not');
  if (!n.hidden) return notKapat();
  kartKapat();
  n.innerHTML = [...Y.not, ORTAK_ACIK ? Y.notOrtak : Y.notYerel].map(([b, m]) => `<h2>${b}</h2><p>${m}</p>`).join('') + `<button type="button" class="kapat" aria-label="${Y.kapat}">×</button>`;
  n.lastChild.onclick = notKapat; n.hidden = false;
  bul('nasilDugme').setAttribute('aria-expanded', 'true');
};

// ---------- 12. ORTAK DUVAR ----------
const ipucuYaz = () => (ORTAK_ACIK ? Y.ipucuOrtak : '');
let haberSaati = 0;
function haber(yazi) {
  bul('ipucu').textContent = yazi; clearTimeout(haberSaati);
  haberSaati = setTimeout(() => { bul('ipucu').textContent = ipucuYaz(); }, 6000);
}
// Başkalarının yaptıklarını alıyorum. Günde bir kere hepsini baştan okuyorum, arada yalnız yenileri.
async function ortakAl() {
  const eski = oku('bio-decay-ortak', { alindi: 0, olaylar: [] });
  const tazele = !(Date.now() - eski.alindi < GUN), son = eski.olaylar[eski.olaylar.length - 1];
  const yeni = await ortakOku(tazele || !son ? null : new Date(son.z - 10000).toISOString());
  const hepsi = new Map((tazele ? [] : eski.olaylar).map((o) => [o.id, o]));
  yeni.forEach((o) => hepsi.set(o.id, { ...o, g: gunu(o.z) }));
  const liste = [...hepsi.values()].sort((a, b) => a.z - b.z);
  sakla('bio-decay-ortak', { alindi: tazele ? Date.now() : eski.alindi, olaylar: liste });
  olaylar = [...liste, ...olaylar.filter((o) => o.benim && !hepsi.has(o.id))];   // henüz yazılmamış ya da yazılamamış olanlar
  siradaki = 0;
}
const mesgul = () => !bugunde() || atolyeAcik || basilan || dusenler.length;
async function guncelle() {
  if (ORTAK_ACIK && !document.hidden) { yazmaSirasi = yazmaSirasi.then(ortakAl).catch(() => haber(Y.baglanmadi)); await yazmaSirasi; }
  ortakGeldi = true;
  if (mesgul()) return;
  const vardi = secili >= 0 && !!hucreler[secili];
  kur(simdi()); yaziYenile();
  if (secili >= 0) { if (vardi === !!hucreler[secili] && ikizi === ikizBul(secili)) kartYenile(); else if (vardi && !hucreler[secili]) kartKapat(); else kartAc(secili, gezerken); }
}
setInterval(guncelle, YENILE * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) guncelle(); });

// ---------- 13. BAŞLAT ----------
document.documentElement.lang = dil;
if (YALNIZ_DUVAR) { document.body.classList.add('yalniz'); tOn.tabIndex = -1; }
bul('soru').innerHTML = `<b>${Y.soru}</b><span>${Y.aciklama}</span>`; bul('ipucu').textContent = ipucuYaz();
bul('nasilDugme').textContent = Y.nasil; bul('atolyeDugme').textContent = Y.atolye; bul('atolyeDugme').onclick = () => atolyeAc(-1);
tOn.setAttribute('aria-label', Y.duvar); bul('havalar').setAttribute('aria-label', Y.havaSec);

let onceki = 0, yaziZamani = 0;
function kare(ms) {
  const dt = Math.min(0.05, (ms - onceki) / 1000); onceki = ms;
  dusenler.forEach((p) => { p.sure += dt; });
  if (uzerinde >= 0) basinc += (1 - basinc) * Math.min(1, dt * 10);
  yuruyenler.forEach((y) => { y.t += dt; y.x += (y.yon * y.hiz * dt * S.h * 2.6) / S.en; });
  yuruyenler = yuruyenler.filter((y) => y.x > -0.4 && y.x < 1.2);
  sonrakiInsan -= dt;
  if (sonrakiInsan < 0 && yuruyenler.length < 3) { insanEkle(); sonrakiInsan = 3 + Math.random() * 5; }

  if (atolyeAcik) return requestAnimationFrame(kare);   // atölyedeyken duvarı boşuna çizmesin
  cizArka(); if (film) cizParcalar(); cizOn();
  if (ms - yaziZamani > 200) { yaziZamani = ms; yaziYenile(); if (kompostAcik) kompostYenile(); }
  if (!YALNIZ_DUVAR) return requestAnimationFrame(kare);
  // kımıldayan bir şey yok, saniyede bir çizmek yetiyor. İlk çizimi sayfaya söylüyorum, bekleyen resmin yerine geçsin.
  if (filmHazir && ortakGeldi && !sayfayaSoyledim) { sayfayaSoyledim = true; parent.postMessage('bio-decay-hazir', '*'); }
  setTimeout(() => requestAnimationFrame(kare), 1000);
}
olc();
// telefonda kaydırırken adres çubuğu da boyu değiştiriyor, o zaman kart kapanmasın
addEventListener('resize', () => { const en = S.en; olc(); if (S.en !== en) kartKapat(); if (YALNIZ_DUVAR) { cizArka(); if (film) cizParcalar(); cizOn(); } });
kur(simdi());
yaziYenile(); ornekleriCiz();
requestAnimationFrame(kare);
if (ORTAK_ACIK) guncelle(); else ortakGeldi = true;
