// Sayfadaki bütün yazılar ve duvarın bilgileri burada.
// Sayfa İngilizce açılıyor, ?dil=tr yazınca Türkçesi.

// ---------- 1. MALZEMELER ----------
// Gerçekten pişirip kuruttuğum üç bioplastik. "satir" doku.js'teki fotoğraf satırı.
const MALZEMELER = [
  { ad: 'Portakal', adEn: 'Orange', satir: 0, renk: '#e08a12' },
  { ad: 'Muz', adEn: 'Banana', satir: 1, renk: '#c9b173' },
  { ad: 'Çilek', adEn: 'Strawberry', satir: 2, renk: '#d8391c', olculdu: true },
];

// ---------- 2. YAŞLANMA TABLOSU ----------
// Paftamdaki tablo. hafta = o yaşın başladığı hafta, opaklık = o anda arkasını ne kadar kapattığı.
const YASLAR = [
  { hafta: 0, opaklik: 0.10, ad: 'Yeni', adEn: 'New', sure: '0–1 hafta', sureEn: '0–1 week',
    metin: 'Saydam ve esnek.', metinEn: 'Clear and flexible.' },
  { hafta: 1, opaklik: 0.30, ad: 'Yaşlanmaya başladı', adEn: 'Starting to age', sure: '1–3 hafta', sureEn: '1–3 weeks',
    metin: 'Saydamlığı azalıyor, yüzeyi biraz sertleşiyor.', metinEn: 'Less transparent; the texture hardens slightly.' },
  { hafta: 3, opaklik: 0.50, ad: 'Orta yaş', adEn: 'Mid-age', sure: '3–6 hafta', sureEn: '3–6 weeks',
    metin: 'Mat ve sert. Küçük çatlaklar başlayabilir.', metinEn: 'Matte and stiff. Small cracks may form.' },
  { hafta: 6, opaklik: 0.70, ad: 'Yaşlı', adEn: 'Old', sure: '6+ hafta', sureEn: '6+ weeks',
    metin: 'Koyu, neredeyse opak. Kuru ve kırılgan.', metinEn: 'Dark, nearly opaque. Dry and fragile.' },
];

// ---------- 3. YAZILAR ----------
const YAZI = {
  tr: {
    soru: 'Çöpten yapılan bir duvar kaç hafta dayanır?',
    aciklama: 'Meyve artığından yapılmış, herkesin ortak duvarı. Bir parçaya dokun, iz kalsın. Eskiyeni komposta sürükle, yerine yenisini as.',
    nasil: 'Nasıl çalışıyor?',
    hafta: 'hafta', gun: 'gün', yasinda: 'yaşında', opak: 'opak', dokunma: 'dokunma', kapat: 'Kapat',
    dusecek: 'Yaklaşık {n} hafta sonra düşer.', dusecekAz: 'Düşmek üzere.',
    atolye: 'Atölyeye in', kendin: 'Atölyede kendin yap', senYaptin: 'Bunu sen yaptın:', ozellik: ['az gliserinli', 'orta gliserinli', 'çok gliserinli'],
    cilekVar: 'Bu toprakta {n} bitkinin çileği olgun.', cilekYok: 'En yakın çilek {n} gün sonra olgun.', cilekYap: 'Çilekle biyoplastik yap',
    ipucuOrtak: 'Yaptığını herkes görür, adın kaydedilmez.', kaydedildi: 'Kaydedildi. Artık herkes görüyor.', kaydolmadi: 'Kaydedilemedi, şimdilik yalnız sen görüyorsun.', dolu: 'Bu hücre bugünlük doldu, bunu yalnız sen görüyorsun.', baglanmadi: 'Ortak duvara bağlanamadım, son bildiğim halini gösteriyorum.',
    bu: 'bu parça', ikiz: 'ikizi, {n} cm ötede', ayniGun: 'Aynı meyve, aynı gün.', ayniHafta: 'Aynı meyve, aynı hafta.', ayniDegil: 'Yeri, dokunan eller ve çevresindeki nefes başka. Aynı parça değil.',
    baskasi: 'Bunu bir ziyaretçi yaptı:', dahaGenc: 'Daha genç. 3 haftalık olunca çıkarılabilir.',
    kompost: 'Kompost', kompostSayi: 'Buraya {n} parça geldi. Ağırlıklarının %{y} kadarı eridi.', kompostBos: 'Henüz parça gelmedi.',
    kompostMetin: 'Mantarlar ve bakteriler filmi yiyor. Çoğu suya ve karbondioksite, kalanı toprağa dönüşüyor.', at: 'Çıkar, yenisini as', surukle: 'Komposta sürükleyebilirsin.',
    kirmizi: 'Esmerleşmesinin %{n} kadarı oldu.', kuf: 'Çürümeye başladı: {n} gün küf eşiğini geçti.',
    cam: 'Hava çok kuru: cam gibi, dokununca kırılabilir.', yumusak: 'Hava çok nemli: yumuşadı, sarkıyor.',
    nem: 'Nem %{n}', havaSec: 'Duvar nerede duruyor?',
    bos: 'Boş hücre', bosMetin: 'Ya da hazır bir parça as:',
    duvar: 'Bioplastik duvar. Ok tuşlarıyla gez, Enter ile aç.',
    not: [
      ['AI kullanımı', 'Kodlamada, kısa yazılarda ve makaleleri ararken AI’dan yardım aldım. Fikir, proje, numuneler ve fotoğraflar benim.'],
      ['Aynı ama aynı değil', 'İki parça aynı gün aynı tavadan çıkabilir, yine de iki ayrı şeye dönüşür. Birkaç santim ötede hava başkadır. Her dokunuş ve önünde duran herkesin nefesi de onu değiştirir. Altamira mağarası 2002’de kapatıldı, sebeplerinden biri <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11074292/" target="_blank" rel="noopener">ziyaretçilerin nefesiydi</a>.'],
      ['Yaptığım numunelerden', 'Üç malzemenin taze, kurumuş ve yaşlı hali kendi fotoğraflarım.'],
      ['Makalelerden', 'Çileğin kırmızısının nemde ne hızla gittiği, filmin nemde ne kadar su çekip zayıfladığı, küfün hangi nemde başladığı, toprakta ne hızla eridiği. Kaynaklar: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8774461/" target="_blank" rel="noopener">çilek</a>, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9917559/" target="_blank" rel="noopener">film ve nem</a>, <a href="https://doi.org/10.1016/j.ibiod.2004.05.002" target="_blank" rel="noopener">küf</a>, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9764577/" target="_blank" rel="noopener">toprak</a>.'],
      ['Gerçek hava', 'Nişantaşı seçiliyken günlük nem ve sıcaklık Open-Meteo arşivinden geliyor.'],
      ['Koku', 'Duvar meyve koksun istiyorum, çürük değil. O yüzden Nişantaşı duvarında parça biraz çürüyor ama ömrünün dörtte üçünde düşüyor. Çürümüş parça gören onu çıkarıp yenisini asabiliyor. Kuru ve nemli odada parçalar sonuna kadar duruyor.'],
      ['Atölye', 'Sıra paftamdaki tariften, tava fotoğrafları kendi denemelerim. Mısır nişastası <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11259921/" target="_blank" rel="noopener">68,6 °C’de koyulaşmaya başlıyor, 79,6 °C’de bitiyor</a>. Gliserin <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8539400/" target="_blank" rel="noopener">filmi esnetiyor ama zayıflatıyor</a>.'],
      ['Varsayımım', 'Kalınlık, pişme ve gliserinin parçanın ömrünü ne kadar değiştirdiği, kuruma süresi. Bir parçanın %55 nemde 14–22, çok nemde 7–11 haftada düşmesi, dokunulduğu her gün 1 gün fazla yaşlanması, birinin geldiği gün bütün duvarın ortalama 0,2 gün fazla yaşlanması, yerin ömrü ne kadar değiştirdiği, her hafta 14 yeni parça asılması. Portakal ve muzun esmerleşme hızını bulamadım, onlar paftamdaki haftalara göre yaşlanıyor. Duvar gerçekte yapılmadı.'],
      ['Takvim', 'Sayfa gerçek tarihle yaşlanır. Üç hafta sonra gelirsen duvar üç hafta yaşlanmış olur.'],
    ],
    notYerel: ['Kayıt', 'Dokunduğun ve astığın parçalar yalnız senin tarayıcında kalır.'],
    notOrtak: ['Ortak duvar', 'Duvar herkesin. Dokunduğun, astığın ve attığın parçayı sonra gelenler de görür. Kaydettiğim: hangi hücre, ne yaptığın, parçanın tarifi ve saati. Adını sormuyorum, yazı yazılmıyor. Kayıtlar Google Firebase’de, sunucuları yurt dışında olabilir. Sayfa bağlanırken Google IP adresini görür, ben kayda eklemem. Bir parça 3 haftalık olmadan atılamıyor, yoksa bir kişi duvarı boşaltabilirdi.'],
  },
  en: {
    soru: 'How many weeks does a wall made of waste last?',
    aciklama: 'A wall of fruit waste that everyone shares. Touch a piece to leave a mark. Drag an old one into the compost and hang a new one.',
    nasil: 'How does it work?',
    hafta: 'weeks', gun: 'days', yasinda: 'old', opak: 'opaque', dokunma: 'touches', kapat: 'Close',
    dusecek: 'Falls in about {n} weeks.', dusecekAz: 'About to fall.',
    atolye: 'Go down to the workshop', kendin: 'Make it yourself in the workshop', senYaptin: 'You made this:', ozellik: ['low glycerol', 'medium glycerol', 'high glycerol'],
    cilekVar: 'Strawberries are ripe on {n} of the plants in this soil.', cilekYok: 'The next strawberry is ripe in {n} days.', cilekYap: 'Make bioplastic with strawberries',
    ipucuOrtak: 'Everyone sees what you do; your name is not saved.', kaydedildi: 'Saved. Everyone can see it now.', kaydolmadi: 'Could not save. For now only you see it.', dolu: 'This cell is full for today. Only you see this one.', baglanmadi: 'Could not reach the shared wall. This is the last version I know.',
    bu: 'this one', ikiz: 'its twin, {n} cm away', ayniGun: 'Same fruit, same day.', ayniHafta: 'Same fruit, same week.', ayniDegil: 'Another place, other hands, other breath around it. Not the same piece.',
    baskasi: 'A visitor made this:', dahaGenc: 'Still young. It can be taken out after 3 weeks.',
    kompost: 'Compost', kompostSayi: '{n} pieces came here. {y}% of their weight has broken down.', kompostBos: 'No pieces yet.',
    kompostMetin: 'Fungi and bacteria eat the film. Most of it turns into water and carbon dioxide, the rest into soil.', at: 'Take it out, hang a new one', surukle: 'You can drag it into the compost.',
    kirmizi: '{n}% of its browning is done.', kuf: 'Starting to rot: {n} days above the mould limit.',
    cam: 'Very dry air: glassy, may break when touched.', yumusak: 'Very humid air: soft and sagging.',
    nem: 'Humidity {n}%', havaSec: 'Where is the wall?',
    bos: 'Empty cell', bosMetin: 'Or hang a ready-made piece:',
    duvar: 'Bioplastic wall. Move with the arrow keys, open with Enter.',
    not: [
      ['AI use', 'AI was used to help with the coding, the short texts and finding the papers. The idea, the project, the samples and the photos are mine.'],
      ['Same, but not the same', 'Two pieces can come out of the same pan on the same day and still become two different things. A few centimetres away the air is different. Every touch changes a piece, and so does the breath of everyone who stands in front of it. Altamira cave was closed in 2002, partly because of <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11074292/" target="_blank" rel="noopener">its visitors’ breath</a>.'],
      ['From the samples I made', 'The fresh, dried and old state of each material are my own photographs.'],
      ['From papers', 'How fast strawberry loses its red in humid air, how much water the film takes up and how it weakens, the humidity where mould starts, how fast it breaks down in soil. Sources: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8774461/" target="_blank" rel="noopener">strawberry</a>, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9917559/" target="_blank" rel="noopener">film and humidity</a>, <a href="https://doi.org/10.1016/j.ibiod.2004.05.002" target="_blank" rel="noopener">mould</a>, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9764577/" target="_blank" rel="noopener">soil</a>.'],
      ['Real weather', 'With Nişantaşı selected, daily humidity and temperature come from the Open-Meteo archive.'],
      ['Smell', 'The wall should smell of fruit, not of rot. So on the Nişantaşı wall a piece rots a little but falls at three quarters of its life. Anyone who sees a rotten piece can take it out and hang a new one. In the dry and humid rooms pieces stay to the end.'],
      ['Workshop', 'The order comes from the recipe on my board, the pan photos from my own trials. Corn starch <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11259921/" target="_blank" rel="noopener">starts to thicken at 68.6 °C and is done at 79.6 °C</a>. Glycerol <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8539400/" target="_blank" rel="noopener">makes the film flexible but weaker</a>.'],
      ['My assumptions', 'How much thickness, cooking and glycerol change the life of a piece, and the drying time. A piece falls after 14–22 weeks at 55% humidity and 7–11 weeks in very humid air, each day it is touched it ages 1 extra day, on a day with a visitor the whole wall ages 0.2 extra days on average, how much the place changes its life, 14 new pieces are hung every week. I found no browning rate for orange and banana, so they follow the weeks on my board. The wall was never built.'],
      ['Calendar', 'The page ages with the real date. Come back in three weeks and the wall is three weeks older.'],
    ],
    notYerel: ['Saving', 'Pieces you touch or hang stay only in your browser.'],
    notOrtak: ['Shared wall', 'The wall belongs to everyone. Later visitors see the pieces you touch, hang or throw away. I save which cell, what you did, the recipe of the piece and the time. I do not ask your name and there is nothing to type. The records are in Google Firebase, whose servers may be outside Türkiye. Google sees your IP address when the page connects; I do not add it to the record. A piece cannot be thrown away before it is 3 weeks old, otherwise one person could empty the wall.'],
  },
};

// ---------- 4. ATÖLYE ----------
const ATOLYE = {
  tr: {
    mekan: 'Atölyenin aksonometriği', senin: 'senin parçan',
    yerler: { depo: 'atık deposu', lavabo: 'temizleme', istasyon: 'istasyon 1', lab: 'atölye 2', toplama: 'atık toplama', kalip: 'kalıp alanı', raf: 'kurutma rafları' },
    yukari: 'Duvara dön ×', geri: 'Geri', sen: 'sen',
    duraklar: [
      { ad: 'Atık kutusu', metin: 'Bugün hangi meyvenin artığıyla çalışıyorsun?', sonra: 'Lavaboya götür' },
      { ad: 'Temizleme', metin: 'Meyveleri sık, suyunu ayır. Sonra suyla sulandır.', sonra: 'Tezgâha götür' },
      { ad: 'Ana istasyon', metin: 'Meyve suyuna nişasta ve su kattın. Gliserini sen seç.', sonra: 'Ocağa götür' },
      { ad: 'Ocak', metin: 'Tavayı çevirerek karıştır. Kıvam alınca ocaktan al.', sonra: 'Kalıba dök' },
      { ad: 'Kalıp', metin: 'Karışımı ne kadar kalın dökeceksin?', sonra: 'Rafa kaldır' },
      { ad: 'Kurutma rafı', metin: 'Rafların arasından hava geçiyor, içerisi meyve kokuyor.', sonra: 'Duvara as' },
    ],
    // yolda okunanlar: her satır o istasyona giderken
    yolda: 'Yoldasın', giris: 'Atölye', donus: 'Geri dönüyorsun',
    yol: [
      ['Mekanın tamamı bu. Kalıp alanı yukarı kaldırılmış, raflar öne çekilmiş duruyor.', 'Meyve atıkları yukarıdan, borulardan iniyor.'],
      ['Kasaları el arabasına koydun. Atık deposunun önünden geçiyorsun.', 'Lavaboda meyvenin suyunu ayıracaksın.'],
      ['Kavanoz elinde. Dolu rafın çevresinden dolaşıyorsun.', 'Nişasta, su ve gliserin masada bekliyor.'],
      ['Ocak masanın hemen yanında. Karışımı tavaya alıyorsun.'],
      ['Karışımı kalıp alanına çıkarıyorsun. Burası temizlemenin üstünde.', 'Kalınlığına dökerken karar vereceksin.'],
      ['Parçayı kurutma raflarına götürüyorsun. Raflar duvarın içinde.', 'İnce parça çabuk, kalın parça geç kuruyor.'],
    ],
    nereden: ['Komşu kafelerden', 'Atık kutusundan', 'Komposttan, {n} bitki olgun'],
    sikilan: 'Süzgeçte meyveler, altında kavanoz', sik: 'Basılı tut, sık', sulandir: 'Su ekle', sikildi: 'Suyu ayrıldı.', suluNot: 'Sulandı, renk açıldı.',
    serit: 'Bükülen şerit: gliserin ne kadar esnetiyor', gliserin: 'Gliserin', oran: ['Az', 'Orta', 'Çok'],
    oranNot: ['Sert olur. Bükünce çatlar, duvarda da erken çatlar.', 'Esner ama kendini taşır.', 'Çok yumuşak olur. Nemi çeker, sarkar, daha çabuk küflenir.'],
    ocakAc: 'Ocağı aç', ocakAl: 'Ocaktan al', karistir: 'Karıştır', yeniden: 'Baştan pişir', ocakNot: 'Nişasta 68,6 °C’de koyulaşmaya başlıyor.',
    isiniyor: 'Isınıyor.', koyulasiyor: 'Koyulaşıyor, karıştırmayı bırakma.', pisti: 'Kıvamında. Şimdi al!', yaniyor: 'Yanmak üzere!', tutuyor: 'Dibi tutuyor, karıştır!',
    pismeNot: ['Erken aldın: nişasta tam açılmadı. Parça bulanık ve zayıf olacak.', 'Tam kıvamında.', 'Yandı: rengi koyu, ömrü daha kısa olacak.'],
    kalinlik: 'Kalınlık', ince: 'İnce: arkası iyi görünür, çabuk kurur.', orta: 'Arkası biraz görünür.', kalin: 'Kalın: arkasını saklar, geç kurur.',
    kurut: 'Kurumaya bırak', kurumaNot: 'Mekanda yaklaşık {n} gün sürer. Burada hızlı geçiyor.', kuruyor: '{n}. gün', kurudu: '{n} günde kurudu. Duvara hazır!',
  },
  en: {
    mekan: 'Axonometric drawing of the workshop', senin: 'your piece',
    yerler: { depo: 'waste storage', lavabo: 'cleaning area', istasyon: 'station 1', lab: 'workshop lab 2', toplama: 'waste collection', kalip: 'molding area', raf: 'drying shelves' },
    yukari: 'Back to the wall ×', geri: 'Back', sen: 'you',
    duraklar: [
      { ad: 'Waste bin', metin: 'Which fruit waste are you working with today?', sonra: 'Take it to the sink' },
      { ad: 'Cleaning station', metin: 'Squeeze the fruit and keep the juice. Then dilute it with water.', sonra: 'Take it to the table' },
      { ad: 'Main station', metin: 'You mixed starch and water into the juice. You choose the glycerol.', sonra: 'Take it to the stove' },
      { ad: 'Stove', metin: 'Turn the pan to stir. Take it off when it thickens.', sonra: 'Pour into the mold' },
      { ad: 'Molding area', metin: 'How thick do you pour the mixture?', sonra: 'Put it on the shelf' },
      { ad: 'Drying shelves', metin: 'Air moves through the shelves and the room smells of fruit.', sonra: 'Hang it on the wall' },
    ],
    yolda: 'On your way', giris: 'Workshop', donus: 'Going back',
    yol: [
      ['This is the whole space. The molding area is lifted up and the shelves are pulled forward.', 'The fruit waste comes down through the chutes.'],
      ['The crates are on your cart. You are passing the waste storage.', 'At the sink you will take the juice out of the fruit.'],
      ['You have the jar. You are walking around the full shelf.', 'Starch, water and glycerol are waiting on the table.'],
      ['The stove is right next to the table. You are moving the mixture into the pan.'],
      ['You are taking the mixture up to the molding area, above the cleaning station.', 'You will choose the thickness as you pour.'],
      ['You are taking the piece to the drying shelves. They sit inside the wall.', 'A thin piece dries fast, a thick one slowly.'],
    ],
    nereden: ['From the cafés next door', 'From the waste bin', 'From the compost, {n} plants ripe'],
    sikilan: 'Fruit in a strainer above a jar', sik: 'Hold to squeeze', sulandir: 'Add water', sikildi: 'The juice is out.', suluNot: 'Diluted; the colour got lighter.',
    serit: 'Bending strip: how flexible the glycerol makes it', gliserin: 'Glycerol', oran: ['Low', 'Medium', 'High'],
    oranNot: ['Stiff. It cracks when bent, and early on the wall too.', 'It bends but holds itself up.', 'Very soft. It takes up moisture, sags and moulds sooner.'],
    ocakAc: 'Turn on the stove', ocakAl: 'Take it off', karistir: 'Stir', yeniden: 'Cook again', ocakNot: 'Starch starts to thicken at 68.6 °C.',
    isiniyor: 'Warming up.', koyulasiyor: 'Thickening, keep stirring.', pisti: 'Just right. Take it off now!', yaniyor: 'About to burn!', tutuyor: 'It is sticking, stir!',
    pismeNot: ['Too early: the starch did not open fully. The piece will be cloudy and weak.', 'Just right.', 'Burnt: darker, and it will not last as long.'],
    kalinlik: 'Thickness', ince: 'Thin: you see through it, dries fast.', orta: 'You can see through it a little.', kalin: 'Thick: hides what is behind, dries slowly.',
    kurut: 'Leave it to dry', kurumaNot: 'In the space this takes about {n} days. Here it goes fast.', kuruyor: 'Day {n}', kurudu: 'Dry after {n} days. Ready for the wall!',
  },
};
