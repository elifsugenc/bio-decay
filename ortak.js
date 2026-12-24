// Ortak duvar: bir ziyaretçinin dokunduğu, astığı ve komposta attığı parçayı herkes görsün.
// Kayıtlar bu iş için açtığım ayrı Firebase projesinde. Kuralları firebase-kurallari.txt.
// Kaydedilen: hangi hücre, ne yapıldı, ne zaman. İsim, e-posta, yazı yok.

// ---------- 1. AYARLAR ----------
const ORTAK_ACIK = true;         // false yaparsam herkes yalnız kendi yaptığını görür
const ORTAK_ADRES = 'https://firestore.googleapis.com/v1/';
const ORTAK_YER = 'projects/bio-decay/databases/(default)/documents';
const ORTAK_BOLUM = 'bio-decay';
const GUNLUK_HAK = { dokun: 5, as: 3, at: 3 };   // bir hücrede bir günde en çok kaç kayıt, kuraldakiyle aynı olmalı
const SAYFA_BOYU = 1000;

let saatFarki = 0;   // bilgisayarın saati yanlış olabilir, sunucununkine göre düzeltiyorum

// ---------- 2. ÇEVİRİ ----------
const TAM = ['h', 'm', 'el', 'gl', 'pi', 'b'], KUSURLU = ['x', 'y', 'ka', 'th'];   // tam sayılar ve virgüllüler
function belgeYap(o) {
  const f = { t: { stringValue: o.t } };
  TAM.forEach((a) => { if (o[a] !== undefined) f[a] = { integerValue: String(o[a]) }; });
  KUSURLU.forEach((a) => { if (o[a] !== undefined) f[a] = { doubleValue: o[a] }; });
  return f;
}
// Bozuk bir kayıt duvarı bozmasın: sınırların dışındakini hiç almıyorum.
function belgeOku(belge) {
  const f = belge.fields || {}, o = { id: belge.name.split('/').pop(), t: f.t && f.t.stringValue, z: Date.parse(f.z && f.z.timestampValue), zYazi: f.z && f.z.timestampValue };
  [...TAM, ...KUSURLU].forEach((a) => { if (f[a]) o[a] = Number(f[a].integerValue !== undefined ? f[a].integerValue : f[a].doubleValue); });
  const ara_ = (v, a, b) => v >= a && v <= b, tam = (v, a, b) => Number.isInteger(v) && ara_(v, a, b);
  if (!GUNLUK_HAK[o.t] || !o.z || !tam(o.h, 0, 127)) return null;
  if (o.t === 'dokun' && !(ara_(o.x, -1, 1) && ara_(o.y, -1, 1))) return null;
  if (o.t === 'as' && !tam(o.m, 0, 2)) return null;
  if (o.el !== undefined && !(o.el === 1 && tam(o.gl, 0, 2) && tam(o.pi, 0, 2) && ara_(o.ka, 1, 4) && ara_(o.th, 0, 10))) return null;
  if (o.b !== undefined && !tam(o.b, 0, 5)) return null;
  return o;
}

// ---------- 3. OKUMA VE YAZMA ----------
async function ortakIste(is, govde) {
  const c = await fetch(ORTAK_ADRES + ORTAK_YER + ':' + is, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  if (!c.ok) throw new Error(String(c.status));
  return c.json();
}
// sonra: bu zamandan yeniler. Boşsa hepsi. Yalnız yenileri okumak ücretsiz kotayı koruyor.
async function ortakOku(sonra) {
  const hepsi = [];
  for (let dolu = true; dolu;) {
    const sorgu = { from: [{ collectionId: ORTAK_BOLUM }], orderBy: [{ field: { fieldPath: 'z' } }], limit: SAYFA_BOYU };
    if (sonra) sorgu.where = { fieldFilter: { field: { fieldPath: 'z' }, op: 'GREATER_THAN', value: { timestampValue: sonra } } };
    const c = await ortakIste('runQuery', { structuredQuery: sorgu }), belgeler = c.filter((s) => s.document);
    if (c[0] && c[0].readTime) saatFarki = Date.parse(c[0].readTime) - Date.now();
    hepsi.push(...belgeler.map((s) => belgeOku(s.document)).filter(Boolean));
    dolu = belgeler.length === SAYFA_BOYU;
    if (dolu) sonra = belgeler[belgeler.length - 1].document.fields.z.timestampValue;
  }
  return hepsi;
}
// Kaydın adı: ne-hücre-gün-sıra. Aynı ad iki kere yazılamıyor, böylece kimse duvarı bir günde dağıtamıyor.
async function ortakYaz(o) {
  const gun = Math.floor((Date.now() + saatFarki) / 86400000);
  for (let sira = 0; sira < GUNLUK_HAK[o.t]; sira++) {
    const id = `${o.t}-${o.h}-${gun}-${sira}`;
    try {
      const c = await ortakIste('commit', { writes: [{
        update: { name: `${ORTAK_YER}/${ORTAK_BOLUM}/${id}`, fields: belgeYap(o) },
        updateTransforms: [{ fieldPath: 'z', setToServerValue: 'REQUEST_TIME' }],   // zamanı sunucu yazıyor
        currentDocument: { exists: false },
      }] });
      return { id, z: Date.parse(c.writeResults[0].transformResults[0].timestampValue) };
    } catch (e) { if (e.message !== '409') throw e; }   // 409: o sıra dolu, sonrakini dene
  }
  throw new Error('dolu');
}
