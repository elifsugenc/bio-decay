// Bioplastik havaya nasıl tepki veriyor? Bütün sayılar burada, kaynakları ARASTIRMA.md'de.

// ---------- 1. ÖLÇÜLMÜŞ SAYILAR ----------
// Nişasta + gliserin filminin çektiği su: [nem %, filmin ağırlıkça su %'si] (1 hafta sonra)
const SU = [[11, 0.8], [55, 11], [85, 28]];
// Çileğin kırmızısı günde ne hızla gidiyor: [nem %, hız]. %52'den sonrası ölçülmemiş, orada sabit tutuyorum.
const CILEK_HIZ = [[22.5, 0.034], [52.3, 0.219]];   // ilki karanlıkta, ikincisi ışıkta ölçülmüş
// Kuruda renk sonunda da daha az değişiyor: kırmızılığın %21'i gidiyor, nemde %53'ü. Nemdekine 1 dedim.
const CILEK_SON = [[22.5, 0.4], [52.3, 1]];
// Küf hangi nemden sonra başlıyor: [sıcaklık °C, nem %]
const KUF_ESIK = [[5, 90], [20, 78]];
// Toprakta kaybedilen ağırlık: [gün, oran]
const TOPRAK = [[0, 0], [30, 0.56], [60, 0.61], [90, 0.69], [120, 0.74]];
// Çilek: çiçekten olgun meyveye 284 derece-gün. Her gün, ortalama sıcaklığın 3 °C üstü sayılıyor.
const CILEK_TABAN = 3, CILEK_OLGUN = 284;
// Mısır nişastası: 68,6 °C'de koyulaşmaya başlıyor, 79,6 °C'de bitiyor
const NISASTA = [68.6, 79.6];

// ---------- 2. BENİM VARSAYIMLARIM ----------
// %85 nemde 7 hafta sonra film, %55'tekinin yarısı kadar dayanıklı (0,6 ve 1,3-2,5 MPa).
// Bunu "nemde iki kat hızlı yaşlanır" diye çevirdim.
const YASLANMA_HIZI = [[55, 1], [85, 2]];
const KUF_BASLAR = 4;     // eşiğin üstünde kaç gün geçince leke görünüyor
const KUF_YAYILIR = 25;   // sonra kaç günde yayılıyor
const KURU_NEM = 35;      // bunun altında film cam gibi, dokununca kolay kırılıyor
const KURU_DOKUNMA = 4;   // kuruyken bir dokunuş kaç dokunuşa bedel
const NEFES_GUN = 0.2;    // duvara birinin geldiği gün, nefesi bütün parçaları ortalama bu kadar gün yaşlandırıyor
const BITKI = 6;          // komposttaki çilek bitkisi sayısı
const CILEK_BEKLER = 80;  // olgun çilek kaç derece-gün dalında kalıyor, sonra düşüp bitki yeniden çiçek açıyor
// Atölyede seçtiklerimin duvara etkisi. Yönleri makalelerden, sayıları benim.
const GLISERIN_SU = [0.7, 1, 1.3];         // çok gliserin daha çok su çekiyor
const GLISERIN_CATLAK = [0.25, 0.45, 0.6]; // az gliserin daha erken çatlıyor (ömrünün hangi oranında)
const PISME_OMUR = [0.6, 1, 0.8];          // az pişmiş, tam, yanık

// ---------- 3. HESAP ----------
// Tablodaki iki nokta arasını düz çizgiyle dolduruyor, dışına çıkmıyor.
function ara(tablo, x) {
  if (x <= tablo[0][0]) return tablo[0][1];
  for (let i = 1; i < tablo.length; i++) {
    const [x0, y0] = tablo[i - 1], [x1, y1] = tablo[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return tablo[tablo.length - 1][1];
}

// erken: parça iyice çürüyüp kokmadan düşsün. Odalar karşılaştırma için, orada sonuna kadar duruyor.
const HAVALAR = [
  { ad: 'Nişantaşı', adEn: 'Nişantaşı', alt: 'gerçek hava', altEn: 'real weather', nem: null, erken: true },
  { ad: 'Kuru oda', adEn: 'Dry room', alt: '%25 nem, 22 °C', altEn: '25% humidity, 22 °C', nem: 25, isi: 22 },
  { ad: 'Nemli oda', adEn: 'Humid room', alt: '%85 nem, 22 °C', altEn: '85% humidity, 22 °C', nem: 85, isi: 22 },
];

// Duvarın ilk gününden önceki 70 gün de lazım, çünkü ilk asılan parçaların bir kısmı daha eski.
const PAY = 70;

function iklimKur(hava, baslangic, gunluk, ilkTarih) {
  const ilk = new Date(ilkTarih + 'T00:00+03:00').getTime(), basi = baslangic.getTime();
  // gün gün toplam: [yaşlanma, çilek solması, küflü gün, çileği büyüten derece]. Fark alınca iki tarih arası çıkıyor.
  const toplam = [[0, 0, 0, 0]];
  const gun = (g) => {
    if (hava.nem) return [hava.nem, hava.isi];
    const zaman = basi + g * 86400000, v = gunluk[Math.floor((zaman - ilk) / 86400000 + 0.05)];
    return v || AYLIK[new Date(zaman + 3 * 3600000).getUTCMonth()]   // İstanbul'un ayı;
  };
  const uzat = (n) => {
    while (toplam.length <= n) {
      const [nem, isi] = gun(toplam.length - 1 - PAY), s = toplam[toplam.length - 1];
      toplam.push([s[0] + ara(YASLANMA_HIZI, nem), s[1] + ara(CILEK_HIZ, nem), s[2] + (nem >= ara(KUF_ESIK, isi) ? 1 : 0), s[3] + Math.max(0, isi - CILEK_TABAN)]);
    }
  };
  const oku = (g, k) => {
    const x = Math.max(0, g + PAY), i = Math.floor(x); uzat(i + 1);
    return toplam[i][k] + (toplam[i + 1][k] - toplam[i][k]) * (x - i);
  };
  return {
    gun: (g) => gun(Math.floor(g)),
    gecen: (g0, g1, k) => oku(g1, k) - oku(g0, k),
    // g0'dan sonra yaşlanma "miktar" kadar olunca hangi gün?
    neZaman(g0, miktar) {
      const hedef = oku(g0, 0) + miktar;
      let a = g0, b = g0 + Math.max(0, miktar);   // hız en az 1, o yüzden cevap bu aralıkta
      for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (oku(c, 0) < hedef) a = c; else b = c; }
      return b;
    },
  };
}
