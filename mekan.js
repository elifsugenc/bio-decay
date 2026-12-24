// Atölyenin aksonometriği. Ölçüler 1/50 planımdan (-5.20 kotu) ve kesitlerimden, metre.
// x: planda sağa, y: planda aşağıya, z: yukarı. Sol alt köşeden bakıyorum, arkadaki iki duvar açık kalıyor.
// Dil aksonometriğimdeki gibi: grid mavi çift çizgi, yüzeyler soluk pembe, kesilen yer taralı.

// ---------- 1. AYARLAR ----------
const DUVAR_BOY = 2.4;                 // duvarları bu yükseklikte kestim
const PATLAT = 4.2;                    // kalıp katı bu kadar yukarı kaldırılmış duruyor (patlatılmış aksonometri)
const KALIP_KOT = 2.35 + PATLAT;
const RAF_Y = 14.6;                    // kurutma rafları da öne çekilmiş duruyor
const KAT = 12;                        // parça 1-4 mm. Bu ölçekte görünmez, o yüzden kalınlığını 12 kat çiziyorum
const PEMBE = '#fdf1ee', PEMBE2 = '#fbe0d9', KESIK = '#f9bdb2', CAM = 'rgba(255,255,255,.45)';

// bak: ortadaki nokta [x, y, z] ve kaç metre görünsün. kisi: kim, nerede, ters mi dönsün.
const YERLER = [
  { bak: [12.2, 4.9, 0.9], en: 5.6, kisi: ['comelen', 12.35, 4.2] },
  { bak: [1.1, 1.9, 1.1], en: 4.6, kisi: ['yikayan', 0.3, 2.0] },
  { bak: [1.75, 6.3, 0.95], en: 4.2, kisi: ['kase', 1.15, 6.15] },
  { bak: [1.85, 5.3, 0.95], en: 3.8, kisi: ['karistiran', 1.42, 5.75, true] },
  { bak: [2.0, 1.6, KALIP_KOT + 0.9], en: 5.0, kisi: ['kaliptaki', 2.75, 1.9] },
  { bak: [3.6, RAF_Y + 0.6, 1.15], en: 5.4, kisi: ['tepsili', 5.0, RAF_Y + 1.15] },
];
// Planımdaki kesik çizgili rota: 1 toplama, 2 depo, 3 lavabo, 4 raf, 5 masa, 6 ocak
const ROTALAR = [
  null,
  [[12.35, 4.2], [12.0, 3.2], [11.5, 1.9], [10.3, 1.0], [9.0, 1.1], [7, 1.75], [4.6, 2.05], [2.4, 2.1], [0.3, 2.0]],
  [[0.3, 2.0], [3.1, 2.25], [3.75, 2.6], [3.6, 3.4], [2.2, 3.85], [1.0, 4.5], [0.65, 5.3], [0.8, 5.95], [1.15, 6.15]],
  [[1.15, 6.15], [1.0, 5.9], [1.42, 5.75]],
  null, null,
];

// ---------- 2. AKSONOMETRİ ----------
const CO = Math.cos(Math.PI / 6);
const iz = (x, y, z) => [(x + y) * CO, (y - x) * 0.5 - (z || 0)];
const cokgen = (n) => { const p = new Path2D(); n.forEach((v, i) => { const [a, b] = iz(...v); if (i) p.lineTo(a, b); else p.moveTo(a, b); }); p.closePath(); return p; };
const hat = (p, a, b) => { p.moveTo(...iz(...a)); p.lineTo(...iz(...b)); };

const parcalar = [];   // sahnedeki sabit nesneler: { k: kutusu, ciz(m), solar: [adımlar] }
const ekle = (k, ciz, solar) => parcalar.push({ k, ciz, solar });

// Üç yüzü görünen kutu
function kutuYollari(x0, y0, z0, x1, y1, z1) {
  return {
    ust: cokgen([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]),
    on: cokgen([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    sol: cokgen([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]),
  };
}
function kutuCiz(m, y, d) {
  const c = m.c; c.lineWidth = m.kalem(d.kalin || 0.014); c.strokeStyle = d.cizgi || MERCAN;
  [['sol', d.sol || d.dolgu || '#fff'], ['on', d.on || d.dolgu || '#fff'], ['ust', d.ust || d.dolgu || '#fff']].forEach(([ad, renk]) => { c.fillStyle = renk; c.fill(y[ad]); c.stroke(y[ad]); });
}
function kutu(k, d, solar) {
  const y = kutuYollari(...k);
  // kesilen üst yüzün eğik taraması
  const tara = d.kesik && new Path2D();
  if (tara) { const [x0, y0, , x1, y1, z1] = k, n = y1 - y0; for (let t = x0 - n * 3; t < x1 + n * 3; t += 0.34) hat(tara, [t, y1, z1], [t + n * 2.6, y0, z1]); }
  ekle(k, (m) => {
    kutuCiz(m, y, d);
    if (tara) { m.c.save(); m.c.clip(y.ust); m.c.lineWidth = m.kalem(0.012); m.c.stroke(tara); m.c.restore(); }
  }, solar);
}

// 30'luk grid duvar. yon 'x' ya da 'y' boyunca. delik: [başlangıç, bitiş, z0, z1], masa ve ocak buradan geçiyor
function grid(yon, a0, a1, sabit, z0, z1, solar, delik) {
  const d = 0.28, n = Math.round((a1 - a0) / 0.3), k = Math.round((z1 - z0) / 0.3), da = (a1 - a0) / n, dz = (z1 - z0) / k;
  const nk = (a, z, der) => (yon === 'x' ? [a, sabit + (der ? 0 : d), z] : [sabit + (der ? d : 0), a, z]);
  const bos = (a, z) => delik && a > delik[0] && a < delik[1] && z > delik[2] && z < delik[3];
  const on = new Path2D(), arka = new Path2D(), ara_ = new Path2D(), cam = new Path2D();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    const a = a0 + i * da, z = z0 + j * dz;
    if (!bos(a, z)) hat(ara_, nk(a, z, 0), nk(a, z, 1));
    if (i < n && !bos(a + da / 2, z)) { hat(on, nk(a, z, 0), nk(a + da, z, 0)); hat(arka, nk(a, z, 1), nk(a + da, z, 1)); }
    if (j < k && !bos(a, z + dz / 2)) { hat(on, nk(a, z, 0), nk(a, z + dz, 0)); hat(arka, nk(a, z, 1), nk(a, z + dz, 1)); }
    if (i < n && j < k && !bos(a + da / 2, z + dz / 2)) cam.addPath(cokgen([nk(a, z, 0), nk(a + da, z, 0), nk(a + da, z + dz, 0), nk(a, z + dz, 0)]));
  }
  const kk = yon === 'x' ? [a0, sabit, z0, a1, sabit + d, z1] : [sabit, a0, z0, sabit + d, a1, z1];
  ekle(kk, (m) => {
    const c = m.c;
    c.strokeStyle = ACIK; c.lineWidth = m.kalem(0.01); c.stroke(arka); c.stroke(ara_);
    c.fillStyle = CAM; c.fill(cam);
    // çift çizgi: kalın mavi, içinden ince beyaz
    c.lineCap = 'square'; c.strokeStyle = MAVI; c.lineWidth = m.kalem(0.036); c.stroke(on);
    if (m.o > 60) { c.strokeStyle = '#fff'; c.lineWidth = 0.014; c.stroke(on); }
    c.lineCap = 'round';
  }, solar);
}

const kasa = (x, y, z, solar, renk) => kutu([x, y, z, x + 0.42, y + 0.3, z + 0.22], { dolgu: renk || PEMBE2, ust: '#f9cfd6' }, solar);
function sandalye(x, y, dx, dy) {   // dx, dy: sırtı hangi yanda
  const p = new Path2D(), a = 0.4;
  [[0, 0], [a, 0], [a, a], [0, a]].forEach(([i, j]) => hat(p, [x + i, y + j, 0], [x + i, y + j, 0.45]));
  const s = cokgen([[x, y, 0.45], [x + a, y, 0.45], [x + a, y + a, 0.45], [x, y + a, 0.45]]);
  const u = dx ? [[dx > 0 ? a : 0, 0], [dx > 0 ? a : 0, a]] : [[0, dy > 0 ? a : 0], [a, dy > 0 ? a : 0]];
  const sirt = cokgen([[x + u[0][0], y + u[0][1], 0.62], [x + u[1][0], y + u[1][1], 0.62], [x + u[1][0], y + u[1][1], 0.86], [x + u[0][0], y + u[0][1], 0.86]]);
  u.forEach(([i, j]) => hat(p, [x + i, y + j, 0.45], [x + i, y + j, 0.86]));
  ekle([x, y, 0, x + a, y + a, 0.86], (m) => { const c = m.c; c.strokeStyle = MERCAN; c.lineWidth = m.kalem(0.013); c.stroke(p); [s, sirt].forEach((q) => { c.fillStyle = PEMBE; c.fill(q); c.stroke(q); }); });
}
function masa(x0, y0, x1, y1, z, solar) {
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => { const a = Math.min(x, x1 - 0.05), b = Math.min(y, y1 - 0.05); kutu([a, b, 0, a + 0.05, b + 0.05, z - 0.04], { kalin: 0.01 }, solar); });
  kutu([x0, y0, z - 0.04, x1, y1, z], { dolgu: PEMBE2, ust: PEMBE }, solar);
}

// ---------- 3. MEKAN ----------
// zemin ve kesilen duvarlar
kutu([0, 0, -0.3, 13.55, 11.2, 0], { on: KESIK, sol: KESIK, ust: '#fff', kalin: 0.03 });
kutu([0, -0.84, -0.3, 14.4, 0, DUVAR_BOY], { on: PEMBE, sol: KESIK, ust: KESIK, kesik: true, kalin: 0.03 });
kutu([13.55, 0, -0.3, 14.4, 11.2, DUVAR_BOY], { sol: PEMBE, on: KESIK, ust: KESIK, kesik: true, kalin: 0.03 });
// depo: dolu kasalar duvar boyunca
kutu([6.85, 0, 0, 13.4, 0.48, 0.45], { dolgu: PEMBE });
[7.7, 8.7, 9.15, 10.5, 10.95, 12.1].forEach((x) => kasa(x, 0.1, 0.45));
// atık boruları: yukarıdaki kapaktan aşağıya. Kestiğim yerin üstü soluk
[0, 1, 2, 3].forEach((i) => {
  const a = 3.46 + i * 1.15, b = a + 1.05, p = new Path2D(), u = new Path2D();
  [[13, a], [13, b], [13.55, a], [13.55, b]].forEach(([x, y]) => { hat(p, [x, y, 0], [x, y, DUVAR_BOY]); hat(u, [x, y, DUVAR_BOY], [x, y, 5.2]); });
  [0.02, 0.6, DUVAR_BOY].forEach((z) => { hat(p, [13, a, z], [13, b, z]); hat(p, [13, b, z], [13.55, b, z]); });
  hat(u, [13, a, 5.2], [13, b, 5.2]); hat(u, [13, b, 5.2], [13.55, b, 5.2]); hat(u, [13, a, 5.2], [13.55, a, 5.2]); hat(u, [13.55, a, 5.2], [13.55, b, 5.2]);
  const cam = cokgen([[13, a, 0.6], [13, b, 0.6], [13, b, DUVAR_BOY], [13, a, DUVAR_BOY]]);
  ekle([13, a, 0, 13.55, b, 5.2], (m) => {
    const c = m.c;
    if (i === 0) dusenAtik(m);
    c.fillStyle = 'rgba(170,184,221,.16)'; c.fill(cam);
    c.strokeStyle = ACIK; c.lineWidth = m.kalem(0.02); c.stroke(u);
    c.strokeStyle = MAVI; c.lineWidth = m.kalem(0.04); c.stroke(p);
  });
});
// lavabo ve arkasındaki raf
grid('x', 0, 2.28, 1.0, 0.6, 2.35);
kutu([0, 1.0, 0, 2.28, 1.3, 0.6], { dolgu: PEMBE });
kutu([0, 1.3, 0.62, 1.43, 1.72, 0.92], { ust: PEMBE2, kalin: 0.02 });
ekle([0.1, 1.31, 0.93, 1.4, 1.71, 1.3], (m) => lavabo(m));
kasa(1.6, 1.32, 0.6); kasa(1.6, 1.32, 0.82);
// raf: yıkananlar burada bekliyor. Lavaboya bakarken önünde kalıyor, o zaman soluklaşıyor
grid('x', 0, 2.28, 2.89, 0.6, 2.35, [1]);
kutu([0, 2.89, 0, 2.28, 3.17, 0.6], { dolgu: PEMBE }, [1]);
kutu([2.28, 2.89, 0, 2.56, 3.17, DUVAR_BOY], { ust: KESIK }, [1]);
kasa(1.05, 3.18, 0.6, [1]);
// istasyon 1: ortasından katlanır masa geçen grid duvar
kutu([2.19, 4.3, 0, 2.47, 4.6, DUVAR_BOY], { ust: KESIK });
kutu([2.19, 4.6, 0, 2.47, 8.2, 0.6], { dolgu: PEMBE });
grid('y', 4.6, 8.2, 2.19, 0.6, 2.35, null, [5.1, 7.05, 0.62, 1.45]);
kutu([1.6, 5.95, 0.76, 2.19, 7.0, 0.8], { dolgu: PEMBE2, ust: PEMBE });
kutu([2.47, 5.95, 0.76, 3.08, 7.0, 0.8], { dolgu: PEMBE2, ust: PEMBE });
ekle([1.62, 5.97, 0.81, 2.18, 6.98, 1.15], (m) => masaUstu(m));
kutu([2.02, 5.18, 0.6, 2.46, 5.72, 0.8], { dolgu: '#fff', cizgi: MAVI });
ekle([2.0, 5.2, 0.81, 2.45, 5.7, 1.5], (m) => tava(m));
sandalye(3.2, 6.2, 1, 0); sandalye(3.15, 5.1, 1, 0);
// ikinci grid duvar
kutu([4.57, 2.89, 0, 4.86, 8.26, 0.6], { dolgu: PEMBE });
grid('y', 2.89, 8.26, 4.57, 0.6, 2.35, null, [5.1, 7.05, 0.62, 1.45]);
kutu([4.86, 5.95, 0.76, 5.45, 7.0, 0.8], { dolgu: PEMBE2, ust: PEMBE });
sandalye(5.7, 6.2, 1, 0);
// workshop lab 2
kutu([4.86, 2.89, 0, 9.66, 3.17, 0.6], { dolgu: PEMBE });
grid('x', 4.86, 9.66, 2.89, 0.6, 2.35);
kutu([9.66, 2.89, 0, 9.95, 3.17, DUVAR_BOY], { ust: KESIK });
for (let i = 0; i < 9; i++) kutu([7.5 + i * 0.27, 3.35, 0, 7.77 + i * 0.27, 4.75, 0.2 + i * 0.22], { dolgu: PEMBE, ust: '#fff' });
kutu([9.66, 4.9, 0, 9.95, 8.26, 0.6], { dolgu: PEMBE });
grid('y', 4.9, 8.26, 9.66, 0.6, 2.35);
kutu([9.25, 5.1, 0.72, 9.66, 7.4, 0.76], { dolgu: PEMBE2, ust: PEMBE });
sandalye(8.75, 5.4, -1, 0); sandalye(8.75, 6.4, -1, 0);
masa(7.2, 5.9, 8.0, 6.9, 0.78);
sandalye(6.6, 6.2, -1, 0);
kutu([6.83, 8.13, 0, 8.06, 8.98, DUVAR_BOY], { ust: KESIK, kesik: true, kalin: 0.03 });

// kalıp katı: temizlemenin üstündeki döşeme, kaldırılmış
kutu([0, 0, KALIP_KOT - 0.12, 4.57, 2.9, KALIP_KOT], { on: KESIK, sol: KESIK, ust: '#fff', kalin: 0.025 });
grid('x', 0, 4.5, 0, KALIP_KOT, KALIP_KOT + 1.8);
(() => {
  const z = KALIP_KOT;
  [[0.95, 1.3], [2.35, 1.3], [0.95, 2.15], [2.35, 2.15]].forEach(([x, y]) => kutu([x, y, z, x + 0.05, y + 0.05, z + 0.8], { kalin: 0.01 }));
  kutu([0.95, 1.3, z + 0.8, 2.4, 2.2, z + 0.84], { dolgu: PEMBE2, ust: PEMBE });
  ekle([1.0, 1.31, z + 0.85, 2.35, 2.19, z + 1.2], (m) => kalip(m));
  const u = new Path2D(); [[0, 0], [0, 2.9], [4.57, 2.9]].forEach(([x, y]) => hat(u, [x, y, y ? 0 : DUVAR_BOY], [x, y, z - 0.12]));
  ekle([0, 0, 2.41, 4.57, 2.9, z - 0.13], (m) => kesikli(m, u), [1]);
})();

// kurutma rafları: kalın duvarın içinde dört açıklık, öne çekilmiş
const ACIKLIK = [0.75, 3.05, 5.35, 7.65], ACIK_EN = 1.8, RAF_ALT = 0.67, RAF_UST = 1.82, HAVA_BOY = 0.78, HAVA_BAS = 11.75, HAVA_SIRA = 1;   // hava alttan ikinci rafın üstünden geçiyor
(() => {
  const y0 = RAF_Y - 0.59, y1 = RAF_Y, u = new Path2D();
  kutu([0, RAF_Y - 0.59, -0.25, 10.2, RAF_Y + 2.1, 0], { on: KESIK, sol: KESIK, ust: '#fff', kalin: 0.025 });
  [0, 10.2].forEach((x) => hat(u, [x, 11.2, 0], [x, y0, 0]));
  ekle([0, 11.21, -0.29, 10.2, y0 - 0.01, -0.28], (m) => kesikli(m, u));
  kutu([0, y0, 0, 10.2, y1, RAF_ALT], { dolgu: PEMBE });
  let x = 0;
  [...ACIKLIK, 10.2].forEach((a) => { kutu([x, y0, RAF_ALT, a, y1, RAF_UST], { dolgu: PEMBE, kalin: 0.012 }); x = a + ACIK_EN; });
  ACIKLIK.forEach((a, i) => {
    ekle([a, y1 + 0.01, RAF_ALT, a + ACIK_EN, y1 + HAVA_BOY, RAF_UST], (m) => hava(m, a, RAF_Y, RAF_Y + HAVA_BOY));
    ekle([a, HAVA_BAS, RAF_ALT, a + ACIK_EN, y0 - 0.01, RAF_UST], (m) => hava(m, a, HAVA_BAS, y0));
    ekle([a, y0, RAF_ALT + 0.01, a + ACIK_EN, y0 + 0.23, RAF_UST - 0.01], (m) => hava(m, a, y0, y0 + 0.24));
    grid('x', a, a + ACIK_EN, y0 + 0.24, RAF_ALT + 0.01, RAF_UST - 0.01);
    ekle([a, y0 + 0.53, RAF_ALT + 0.01, a + ACIK_EN, y1, RAF_UST - 0.01], (m) => tepsiler(m, i));
  });
  kutu([0, y0, RAF_UST, 10.2, y1, 2.39], { dolgu: PEMBE, ust: KESIK, kesik: true });
})();

// yerdeki yazılar ve planımdaki rota
const YERDE = [['depo', 10.6, 1.5], ['lavabo', 0.15, 4.0], ['istasyon', 0.35, 8.0], ['lab', 5.0, 9.4], ['toplama', 10.6, 8.9], ['kalip', 0.2, 2.75, KALIP_KOT], ['raf', 0.3, RAF_Y + 1.85]];
function yerdekiYazi(m) {
  const c = m.c, y = ATOLYE[dil].yerler;
  c.fillStyle = MERCAN; c.font = '500 1px "Brother 1816 Printed", "DM Sans", sans-serif'; c.textBaseline = 'alphabetic';
  YERDE.forEach(([ad, x, yy, z]) => { const [a, b] = iz(x, yy, z || 0); c.save(); c.transform(CO * 0.3, -0.15, CO * 0.3, 0.15, a, b); c.fillText(y[ad], 0, 0); c.restore(); });
  const p = new Path2D();
  [1, 2, 3].forEach((i) => ROTALAR[i].forEach((n, j, l) => { if (j) hat(p, l[j - 1], n); }));
  kesikli(m, p);
}
function kesikli(m, p) { const c = m.c; c.setLineDash([0.09, 0.07]); c.strokeStyle = MAVI; c.lineWidth = m.kalem(0.014); c.stroke(p); c.setLineDash([]); }

// ---------- 4. YAPTIĞIN İŞE GÖRE DEĞİŞENLER ----------
const meyveRengi = () => (A.mal < 0 ? '#f9cfd6' : MALZEMELER[A.mal].renk);
const renkAra = (a, b, k) => { const s = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), p = s(a), q = s(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k))})`; };
const elips = (c, x, y, z, r, dolgu, cizgi) => { const [a, b] = iz(x, y, z); c.beginPath(); c.ellipse(a, b, r * 1.225, r * 0.707, 0, 0, 7); if (dolgu) { c.fillStyle = dolgu; c.fill(); } if (cizgi) { c.strokeStyle = cizgi; c.stroke(); } };
function silindir(c, x, y, z, r, h, dolu, renk) {
  const [a, b] = iz(x, y, z), R = r * 1.225, K = r * 0.707;
  if (dolu > 0) { c.fillStyle = renk; c.beginPath(); c.ellipse(a, b, R, K, 0, 0, Math.PI); c.lineTo(a - R, b - h * dolu); c.ellipse(a, b - h * dolu, R, K, 0, Math.PI, 0, true); c.closePath(); c.fill(); c.beginPath(); c.ellipse(a, b - h * dolu, R, K, 0, 0, 7); c.fill(); }
  c.strokeStyle = MAVI; c.beginPath(); c.ellipse(a, b, R, K, 0, 0, Math.PI); c.lineTo(a - R, b - h); c.moveTo(a + R, b); c.lineTo(a + R, b - h); c.stroke();
  c.beginPath(); c.ellipse(a, b - h, R, K, 0, 0, 7); c.stroke();
}
// 0 portakal dilimi, 1 muz, 2 çilek
function meyve(c, tur, a, b, r, aci) {
  c.save(); c.translate(a, b); c.rotate(aci); c.scale(r, r); c.lineWidth /= r;
  c.fillStyle = MALZEMELER[tur].renk; c.strokeStyle = MAVI; c.beginPath();
  if (tur === 0) { c.arc(0, 0, 1, 0, Math.PI); c.closePath(); }
  if (tur === 1) { c.moveTo(-1.2, -0.5); c.quadraticCurveTo(0, 1.3, 1.2, -0.5); c.quadraticCurveTo(0, 0.45, -1.2, -0.5); }
  if (tur === 2) { c.moveTo(-0.8, -0.6); c.quadraticCurveTo(0, -1.1, 0.8, -0.6); c.quadraticCurveTo(0.8, 0.4, 0, 1.1); c.quadraticCurveTo(-0.8, 0.4, -0.8, -0.6); }
  c.fill(); c.stroke(); c.restore();
}
const karisim = () => {   // tavadaki ve kalıptaki renk
  const p = A.adim > 3 || A.alindi ? (A.pi === 0 ? 0.5 : 1) : kis((A.isi - NISASTA[0]) / (NISASTA[1] - NISASTA[0]));
  const y = A.pi === 2 && (A.alindi || A.adim > 3) ? 0.6 : A.ocak ? Math.max(kis((A.isi - 92) / 13), kis(A.yapis / 5)) * 0.6 : 0;
  const acik = ['#f6d9a8', '#eee3cb', '#f3a99a'][A.mal] || '#f9cfd6';
  return y ? renkAra(meyveRengi(), '#3b2418', y) : renkAra(acik, meyveRengi(), 0.35 + 0.65 * p);
};
// kafeden atılanlar borudan düşüyor. Çilek kompostta yetiştiği için borudan gelmiyor.
function dusenAtik(m) {
  const c = m.c; if (A.adim !== 0) return;
  c.lineWidth = m.kalem(0.012);
  for (let i = 0; i < 16; i++) { const [a, b] = iz(13.45 - i * 0.022, 3.68 + sans(i, 2, 2) * 0.6, 0.05 + sans(i, 3, 2) * 0.08); meyve(c, i % 2, a, b, 0.075, sans(i, 4, 2) * 6); }
  if (azHareket) return;
  for (let i = 0; i < 4; i++) {
    const t = (m.t * 0.28 + i / 4) % 1, tur = A.mal === 0 || A.mal === 1 ? A.mal : i % 2, [a, b] = iz(13.28, 3.7 + sans(i, 5, 2) * 0.6, 5.1 - 4.9 * t * t);
    meyve(c, tur, a, b, 0.1, m.t * 2 + i);
  }
}
function lavabo(m) {
  const c = m.c, [a, b] = iz(0.35, 1.4, 0.92);
  c.lineWidth = m.kalem(0.018); c.strokeStyle = MAVI;
  c.beginPath(); c.moveTo(a, b); c.lineTo(a, b - 0.28); c.quadraticCurveTo(a + 0.02, b - 0.37, a + 0.13, b - 0.34); c.lineTo(a + 0.14, b - 0.27); c.stroke();
  if (A.adim !== 1) return;
  const dolu = A.sik * 0.55 + (A.sulu ? 0.3 : 0);
  silindir(c, 1.18, 1.5, 0.93, 0.09, 0.26, dolu, A.sulu ? renkAra(MEYVE_SUYU[A.mal], '#ffffff', 0.4) : MEYVE_SUYU[A.mal]);
if (A.sik < 1) { const [p, q] = iz(1.18, 1.5, 1.3); c.save(); c.translate(p, q); c.scale(1, 1 - 0.55 * A.sik); c.translate(0, -0.11); c.lineWidth = m.kalem(0.012); meyveCiz(c, A.mal, 0.11); c.restore(); }
}
function masaUstu(m) {
  const c = m.c; if (A.adim !== 2) return;
  c.lineWidth = m.kalem(0.014);
  silindir(c, 1.82, 6.2, 0.81, 0.055, 0.2, 0.7, '#ffffff');            // nişasta
  silindir(c, 1.98, 6.2, 0.81, 0.055, 0.2, 0.6, '#d9e2f5');            // su
  silindir(c, 2.1, 6.36, 0.81, 0.045, 0.24, A.gl < 0 ? 0.95 : [0.75, 0.5, 0.2][A.gl], '#fdeeb8');   // gliserin: seçtiğin kadarı eksiliyor
  silindir(c, 1.85, 6.68, 0.81, 0.14, 0.12, 0.7, karisim());
}
function tava(m) {
  const c = m.c;
  c.lineWidth = m.kalem(0.012); c.strokeStyle = MAVI;
  [5.3, 5.45, 5.6].forEach((y) => { const [p, q] = iz(2.02, y, 0.7); c.beginPath(); c.arc(p, q, 0.022, 0, 7); c.stroke(); });   // düğmeler
  c.lineWidth = m.kalem(0.03); { const p = new Path2D(); hat(p, [2.24, 5.64, 0.87], [2.24, 5.98, 0.9]); c.stroke(p); }          // sapı
  c.lineWidth = m.kalem(0.016);
  silindir(c, 2.24, 5.45, 0.81, 0.18, 0.08, A.adim === 3 ? 0.8 : 0, karisim());
  if (A.adim !== 3) return;
  const [a, b] = iz(2.24, 5.45, 0.874), d = A.don * Math.PI / 180;       // karıştırdıkça dönen iz
  c.strokeStyle = MAVI; c.beginPath(); for (let i = 0; i < 26; i++) { const r = 0.03 + i * 0.0045, t = d + i * 0.32; c.lineTo(a + Math.cos(t) * r * 1.225, b + Math.sin(t) * r * 0.707); } c.stroke();
  // buhar: ısındıkça yükseliyor
  const k = kis((A.isi - 45) / 40); if (!k || !A.ocak) return;
  c.strokeStyle = ACIK; for (let j = -1; j < 2; j++) { c.beginPath(); for (let i = 0; i <= 14; i++) c.lineTo(a + j * 0.09 + Math.sin(i * 0.7 - m.t * 3 + j) * 0.02, b - 0.06 - i * 0.032 * k); c.stroke(); }
}
function levha(m, x, y, z, en, kalin, renk, saydam) {
  const c = m.c, q = kutuYollari(x, y, z, x + en, y + en, z + kalin);
  c.fillStyle = '#fff'; [q.sol, q.on, q.ust].forEach((p) => c.fill(p));   // arkasındakini kapatsın
  c.globalAlpha *= saydam; c.fillStyle = renk; [q.sol, q.on, q.ust].forEach((p) => c.fill(p)); c.globalAlpha /= saydam;
  c.strokeStyle = MAVI; c.lineWidth = m.kalem(0.01); [q.sol, q.on, q.ust].forEach((p) => c.stroke(p));
}
function kalip(m) {
  if (A.adim !== 4) return;
  kutuCiz(m, kutuYollari(1.25, 1.55, KALIP_KOT + 0.85, 1.67, 1.97, KALIP_KOT + 0.87), { dolgu: '#fff', cizgi: MAVI });
  levha(m, 1.31, 1.61, KALIP_KOT + 0.87, 0.3, A.ka / 1000 * KAT, karisim(), 0.85);
  m.c.lineWidth = m.kalem(0.014); silindir(m.c, 2.1, 1.75, KALIP_KOT + 0.85, 0.12, 0.1, 0.25, karisim());
}
function tepsiler(m, no) {
  const y = RAF_Y - 0.33;
  for (let j = 0; j < 4; j++) {
   if (j === HAVA_SIRA + 1) hava(m, ACIKLIK[no], RAF_Y - 0.35, RAF_Y);   // üstteki sıra bunun önünde kalıyor
   for (let i = 0; i < 6; i++) {
    const x = ACIKLIK[no] + i * 0.3 + 0.03, z = RAF_ALT + 0.02 + j * 0.284, senin = no === 1 && i === 3 && j === 2;
    if (senin ? A.adim === 5 : sans(i, j, 20 + no) > 0.42) {
      const mal = senin ? A.mal : Math.floor(sans(i, j, 30 + no) * 3), k = senin ? A.kuruma : sans(i, j, 40 + no);
      levha(m, x, y, z, 0.24, senin ? A.ka / 1000 * KAT : 0.024, senin ? karisim() : MALZEMELER[mal].renk, 0.35 + 0.5 * k);
    }
   }
  }
}
// Hava akımı, 1/20 kesitimdeki kesikli oklar. Tek çizgi ama dört parça çiziyorum: duvarın arkası, açıklığın içi,
// iki rafın arası, önü. Aralarına duvar, grid ve parçalar giriyor, katmanlar böyle okunuyor. Arkası soluk, önü koyu.
function hava(m, a, bas, son) {
  if (A.adim !== 5 || yol) return;
  const c = m.c, akis = A.kuruma > 0 && A.kuruma < 1 && !azHareket ? m.t * 0.35 : 0, on = son > RAF_Y, z = RAF_ALT + 0.02 + HAVA_SIRA * 0.284 + 0.15;
  const p = new Path2D(), uc = new Path2D();
  [0.45, 1.05, 1.65].forEach((dx, i) => {
    // Hava düz gitmiyor, süzülüyor. Rafların arası dar olduğu için orada az, dışarıda daha çok kıvrılıyor.
    const nk = (y) => { const uzak = Math.max(0, RAF_Y - 0.59 - y, y - RAF_Y); return iz(a + dx, y, z + Math.sin((y - RAF_Y) * 5.2 + i * 0.9) * (0.06 + 0.12 * Math.min(1, uzak * 1.6))); };
    const bitis = on ? son - 0.1 : son, n = Math.ceil((bitis - bas) / 0.04);
    for (let k = 0; k <= n; k++) { const q = nk(bas + (bitis - bas) * k / n); if (k) p.lineTo(...q); else p.moveTo(...q); }
    if (on) {   // ucu çizginin gittiği yöne bakıyor
      const [x0, y0] = nk(bitis - 0.03), [x1, y1] = nk(bitis), l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l, v = (y1 - y0) / l;
      uc.moveTo(x1 + u * 0.12, y1 + v * 0.12); uc.lineTo(x1 - v * 0.04, y1 + u * 0.04); uc.lineTo(x1 + v * 0.04, y1 - u * 0.04); uc.closePath();
    }
  });
  c.lineCap = 'butt';
  if (bas >= RAF_Y - 0.35) { c.strokeStyle = '#fff'; c.lineWidth = 0.055; c.stroke(p); }   // beyaz pay: altındakinin önünden geçtiği belli olsun
  c.strokeStyle = c.fillStyle = bas < RAF_Y - 0.59 ? ACIK : MAVI; c.lineWidth = m.kalem(on ? 0.024 : 0.018);
  c.setLineDash([0.1, 0.05]); c.lineDashOffset = bas - HAVA_BAS - akis; c.stroke(p); c.setLineDash([]); c.fill(uc);
  c.lineCap = 'round';
}

// ---------- 5. KİŞİ ----------
const FIGUR_YOL = Object.fromEntries(Object.entries(FIGUR).map(([ad, f]) => [ad, { ...f, m: new Path2D(f.maske), c: new Path2D(f.cizgi), t: new Path2D(f.tepsi) }]));
// el arabasındaki kasalar: şafta yaslanmış iki kutu
const ARABA_KASA = [[25, 190], [195, 350]].map(([a, b]) => { const p = new Path2D(), n = (u, v) => [38 + u * 0.51 - v * 0.86, -75 - u * 0.86 - v * 0.51]; [[a, 14], [b, 14], [b, 190], [a, 190]].forEach((q, i) => (i ? p.lineTo(...n(...q)) : p.moveTo(...n(...q)))); p.closePath(); return p; });
function kisiCiz(m, ad, x, y, z, ters) {
  const c = m.c, f = FIGUR_YOL[ad], o = f.boy / 1000, [a, b] = iz(x, y, z);
  c.save(); c.translate(a, b); c.scale(ters === true ? -o : (ters || 1) * o, o); c.translate(-f.en * (ad === 'araba' ? 0.7 : 0.5), 0);
  if (ad === 'araba') { c.lineWidth = m.kalem(0.012) / o; c.strokeStyle = MERCAN; ARABA_KASA.forEach((p) => { c.fillStyle = meyveRengi(); c.globalAlpha = 0.55; c.fill(p); c.globalAlpha = 1; c.stroke(p); }); }
  c.fillStyle = '#fff'; c.fill(f.m); c.fillStyle = '#f9c0b4'; c.fill(f.t);
  c.strokeStyle = MERCAN; c.lineWidth = m.kalem(0.012) / o; c.stroke(f.c); c.restore();
}

// ---------- 6. KAMERA VE ÇİZİM ----------
const mekanTuval = bul('mekanCizim'), mc = mekanTuval.getContext('2d');
let kamera = null, yol = null, sonKare = 0;
const yumusak = (t) => t * t * (3 - 2 * t);
function hedefKamera(adim) { const y = YERLER[adim], [a, b] = iz(...y.bak); return [a, b, y.en]; }
const GENEL = [12.4, -1.1, 27];   // bütün aksonometri

// Bir istasyondan ötekine: rota varsa kişi yürüyor, kamera onunla gidiyor
function mekanGit(adim, hemen, basta) {
  const h = hedefKamera(adim);
  if (hemen || azHareket) { kamera = h; yol = null; return; }
  const ileri_ = yol ? null : ROTALAR[adim];
  // yoldaki notlar okunabilsin diye acele etmiyor. Geri dönüşte not yok, kısa.
  const sure = basta ? 3 : A.geri ? 1.8 : !ileri_ ? 5 : ileri_.length > 3 ? 6.5 : 3, bekle = basta ? 2.2 : 0;
  yol = { t: 0, gecen: 0, toplam: sure + bekle, bas: basta ? GENEL.slice() : kamera.slice(), son: h, rota: basta || A.geri ? null : ileri_, sure, bekle, nereden: basta ? adim : adim + (A.geri ? 1 : -1), kim: adim === 1 ? 'araba' : 'kaliptaki' };
  if (basta) kamera = GENEL.slice();
}
function rotada(r, k) {
  const boy = r.slice(1).map((n, i) => Math.hypot(n[0] - r[i][0], n[1] - r[i][1])), hepsi = boy.reduce((a, b) => a + b, 0);
  let d = k * hepsi;
  for (let i = 0; i < boy.length; i++) { if (d <= boy[i] || i === boy.length - 1) { const u = Math.min(1, d / boy[i]); return [r[i][0] + (r[i + 1][0] - r[i][0]) * u, r[i][1] + (r[i + 1][1] - r[i][1]) * u]; } d -= boy[i]; }
}
// a, b'nin arkasında mı? Kutular iç içe değil, o yüzden bir eksende ayrılmaları yetiyor.
const E = 1e-6;
function arkada(a, b) { const x = a[0] >= b[3] - E, y = a[4] <= b[1] + E, z = a[5] <= b[2] + E; return x || y || z; }
function sirala(l) {
  const n = l.length, on = l.map(() => []), say = new Int16Array(n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = arkada(l[i].k, l[j].k), q = arkada(l[j].k, l[i].k);
    if (p !== q) { if (p) { on[i].push(j); say[j]++; } else { on[j].push(i); say[i]++; } }
  }
  const s = [], kuyruk = []; for (let i = 0; i < n; i++) if (!say[i]) kuyruk.push(i);
  while (kuyruk.length) { const i = kuyruk.shift(); s.push(l[i]); on[i].forEach((j) => { if (!--say[j]) kuyruk.push(j); }); }
  return s.length === n ? s : [...s, ...l.filter((e) => !s.includes(e))];
}
const SIRALI = sirala(parcalar), ZEMIN = parcalar[0];

function mekanCiz(ms) {
  const dt = Math.min(0.05, (ms - sonKare) / 1000); sonKare = ms;
  let nerede = A.adim, kisi = YERLER[nerede].kisi;
  if (yol) {
    if (yol.bekle > 0) yol.bekle -= dt; else yol.t = Math.min(1, yol.t + dt / yol.sure);
    yol.gecen += dt; if (yol.adimda) yol.adimda(Math.min(1, yol.gecen / yol.toplam));
    const k = yumusak(yol.t);
    if (yol.rota) {
      const [x, y] = rotada(yol.rota, k), [a, b] = iz(x, y, 0.8), orta = Math.max(yol.bas[2], yol.son[2]) * (yol.rota.length > 3 ? 1.45 : 1);
      // yürürken kişiyi izle, başta ve sonda istasyon kadrajına yaklaş
      const u = Math.min(1, Math.min(k, 1 - k) * 4), p = k < 0.5 ? yol.bas : yol.son;
      kamera = [p[0] + (a - p[0]) * u, p[1] + (b - p[1]) * u, p[2] + (orta - p[2]) * u];
      // Yürüyen kesitimde sola bakıyor. Ekranda sağa gidiyorsa çeviriyorum, dönüş ani olmasın diye yavaş.
      const [x2, y2] = rotada(yol.rota, Math.min(1, k + 0.02)), [x1, y1] = rotada(yol.rota, Math.min(0.98, k)), sag = x2 + y2 - x1 - y1;
      if (Math.abs(sag) > 0.25 * Math.hypot(x2 - x1, y2 - y1)) yol.yon = sag > 0 ? -1 : 1;
      if (yol.bakis === undefined) yol.bakis = yol.yon || 1;
      yol.bakis += Math.max(-dt * 6, Math.min(dt * 6, (yol.yon || 1) - yol.bakis));
      if (yol.t < 1) kisi = [yol.kim, x, y, Math.abs(yol.bakis) < 0.08 ? 0.08 : yol.bakis];
    } else {
      if (k < 0.5) { nerede = yol.nereden; kisi = YERLER[nerede].kisi; }   // kamera yoldayken kişi eski yerinden kaybolmasın
      const uzak = Math.min(1, Math.hypot(yol.son[0] - yol.bas[0], yol.son[1] - yol.bas[1]) / 8) * 4 * k * (1 - k);
      kamera = yol.bas.map((v, i) => v + (yol.son[i] - v) * k + (i === 2 ? uzak * 5 : 0));
    }
    if (yol.t >= 1) { const v = yol.varinca; yol = null; if (v) v(); }
  }
  const en = mekanTuval.clientWidth, boy = mekanTuval.clientHeight, oran = Math.min(devicePixelRatio || 1, 2);
  if (mekanTuval.width !== Math.round(en * oran) || mekanTuval.height !== Math.round(boy * oran)) { mekanTuval.width = Math.round(en * oran); mekanTuval.height = Math.round(boy * oran); }
  const o = Math.min(en / kamera[2], boy / (kamera[2] * 0.78));
  const m = { c: mc, o, t: ms / 1000, kalem: (w) => Math.max(w * 0.75, 0.7 / o) };   // uzaklaşınca çizgi kaybolmasın
  mc.setTransform(oran, 0, 0, oran, 0, 0); mc.clearRect(0, 0, en, boy);
  mc.translate(en / 2, boy / 2); mc.scale(o, o); mc.translate(-kamera[0], -kamera[1]);
  mc.lineJoin = 'round'; mc.lineCap = 'round';
  const [kim, x, y, ters] = kisi, z = nerede === 4 && !(yol && yol.rota) ? KALIP_KOT : 0;
  const insan = { k: [x - 0.15, y - 0.15, z + E, x + 0.15, y + 0.15, z + 1.7], ciz: () => kisiCiz(m, kim, x, y, z, ters) };
  const liste = SIRALI.slice(); let yer = 0;
  liste.forEach((p, i) => { if (arkada(p.k, insan.k) && !arkada(insan.k, p.k)) yer = i + 1; });
  liste.splice(yer, 0, insan);
  const sag = (en / 2) / o + 1, ust = (boy / 2) / o + 1;
  liste.forEach((p) => {
    // ekranın dışındakini çizme
    const [l] = iz(p.k[0], p.k[1]), [r] = iz(p.k[3], p.k[4]), t = iz(p.k[3], p.k[1], p.k[5])[1], a = iz(p.k[0], p.k[4], p.k[2])[1];
    if (r < kamera[0] - sag || l > kamera[0] + sag || a < kamera[1] - ust || t > kamera[1] + ust) return;
    mc.globalAlpha = p.solar && p.solar.includes(A.adim) && !(yol && yol.rota && yol.t < 0.85) ? 0.13 : 1;
    p.ciz(m); mc.globalAlpha = 1;
    if (p === ZEMIN) yerdekiYazi(m);
  });
  if (A.adim === 5 && !yol) {   // hangi parça benim? çizimlerimdeki gibi kareli çizgi
    const [a, b] = iz(ACIKLIK[1] + 1.05, RAF_Y - 0.21, RAF_ALT + 0.62), n = 0.035;
    mc.strokeStyle = mc.fillStyle = MAVI; mc.lineWidth = m.kalem(0.014);
    mc.beginPath(); mc.moveTo(a, b); mc.lineTo(a, b - 1.0); mc.lineTo(a - 0.35, b - 1.0); mc.stroke(); mc.fillRect(a - n, b - n, n * 2, n * 2);
    mc.font = '700 0.17px "Brother 1816 Printed", "DM Sans", sans-serif'; mc.textAlign = 'right'; mc.textBaseline = 'middle'; mc.lineWidth = 0.07; mc.strokeStyle = '#fff'; mc.strokeText(ATOLYE[dil].senin, a - 0.42, b - 1.0); mc.fillText(ATOLYE[dil].senin, a - 0.42, b - 1.0); mc.textAlign = 'left';
  }
  // "sen" yazısı kişinin başının üstünde
  const s = bul('sen'), [sx, sy] = iz(x, y, z + FIGUR[kim].boy + 0.08);
  s.style.transform = `translate(${en / 2 + (sx - kamera[0]) * o}px, ${boy / 2 + (sy - kamera[1]) * o}px) translate(-50%, -100%)`;
}
function mekanDon(ms) { if (!atolyeAcik) return; mekanCiz(ms); requestAnimationFrame(mekanDon); }
