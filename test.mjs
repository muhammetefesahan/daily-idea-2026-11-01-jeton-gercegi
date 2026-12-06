import assert from 'node:assert/strict';
import { ENFAZLA_JETON, kurus, tl, birimFiyat, oranlar, enUcuzAlim, hepEnIyiOranla, alisveris, donustur, aylik, limitDurumu, ayAdi, ORNEK, yedekAl, yedekOku } from './core.mjs';

let checks = 0;
const ok = fn => { fn(); checks++; };
const P = ORNEK.paketler;

// 1. Para okuma ve yazma
ok(() => assert.equal(kurus('149,99'), 14999));
ok(() => assert.equal(kurus('149.99'), 14999));
ok(() => assert.equal(kurus('1.499,99 TL'), 149999));
ok(() => assert.equal(kurus('1,499.99'), 149999));
ok(() => assert.equal(kurus('₺ 50'), 5000));
ok(() => assert.equal(kurus('0,1'), 10));
ok(() => assert.equal(kurus('abc'), null));
ok(() => assert.equal(kurus('-5'), null));
ok(() => assert.equal(kurus(''), null));
ok(() => assert.equal(tl(149999).replace(/ /g, ' '), '1.499,99 TL'));
ok(() => assert.equal(0.1 * 3 === 0.3, false));          // bu yüzden kuruşla çalışıyorum
ok(() => assert.equal(kurus('0,10') * 3, kurus('0,30')));

// 2. Oranlar
ok(() => assert.equal(birimFiyat({ jeton: 80, fiyat: 4999 }), 62.4875));
const o = oranlar(P);
ok(() => assert.equal(o.enIyi.jeton, 4500));
ok(() => assert.equal(o.enKotu.jeton, 80));
ok(() => assert.equal(oranlar([]), null));

// 3. En ucuz alım: kaba kuvvetle karşılaştır
function kabaKuvvet(paketler, ihtiyac) {
  let en = Infinity;
  const tara = (i, jeton, fiyat) => {
    if (jeton >= ihtiyac) { en = Math.min(en, fiyat); return; }
    if (i === paketler.length) return;
    for (let a = 0; jeton + a * paketler[i].jeton < ihtiyac + paketler[i].jeton; a++) tara(i + 1, jeton + a * paketler[i].jeton, fiyat + a * paketler[i].fiyat);
  };
  tara(0, 0, 0);
  return en;
}
const kucuk = P.slice(0, 4);
let hepsiAyni = true;
for (let n = 1; n <= 2600; n += 37) if (enUcuzAlim(kucuk, n).fiyat !== kabaKuvvet(kucuk, n)) hepsiAyni = false;
ok(() => assert.ok(hepsiAyni));
// Rastgele paket setleri (sabit tohum)
let tohum = 7; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
let rastgeleAyni = true;
for (let d = 0; d < 40; d++) {
  const ps = Array.from({ length: 3 }, () => ({ jeton: 10 + Math.floor(rnd() * 300), fiyat: 100 + Math.floor(rnd() * 5000) }));
  const n = 1 + Math.floor(rnd() * 900);
  if (enUcuzAlim(ps, n).fiyat !== kabaKuvvet(ps, n)) rastgeleAyni = false;
}
ok(() => assert.ok(rastgeleAyni));

// Alım tutarlı mı: adetlerden jeton ve fiyat yeniden hesaplanıyor
const a2830 = enUcuzAlim(P, 2830);
ok(() => assert.equal(a2830.adetler.reduce((x, n, i) => x + n * a2830.paketler[i].jeton, 0), a2830.jeton));
ok(() => assert.equal(a2830.adetler.reduce((x, n, i) => x + n * a2830.paketler[i].fiyat, 0), a2830.fiyat));
ok(() => assert.ok(a2830.jeton >= 2830));
ok(() => assert.deepEqual(a2830.adetler, [0, 1, 1, 1, 0]));
ok(() => assert.equal(a2830.fiyat, 132997));
ok(() => assert.equal(enUcuzAlim(P, 0).fiyat, 0));
ok(() => assert.equal(enUcuzAlim(P, 400).adetler[1], 1));
ok(() => assert.equal(enUcuzAlim([], 100), null));
ok(() => assert.throws(() => enUcuzAlim(P, ENFAZLA_JETON + 1)));

// 4. "Hep en avantajlı paket" en ucuz değil
const hep = hepEnIyiOranla(P, 2830);
ok(() => assert.equal(hep.fiyat, 189999));
ok(() => assert.equal(hep.artan, 1670));
ok(() => assert.ok(hep.fiyat > a2830.fiyat));
// Büyük paketi az farkla kaçırınca küçükleri toplamak pahalı: 4400 jeton
const a4400 = enUcuzAlim(P, 4400);
ok(() => assert.equal(a4400.adetler[4], 1));                      // tek 4500'lük paket en ucuzu

// 5. Alışveriş
const al = alisveris(P, ORNEK.esyalar, ORNEK.bakiye);
ok(() => assert.equal(al.toplam, 2950));
ok(() => assert.equal(al.eksik, 2830));
ok(() => assert.equal(al.kalanBakiye, 70));
ok(() => assert.equal(al.fazladan, al.alim.fiyat - al.idealFiyat));
ok(() => assert.ok(al.fazladan > 0));
ok(() => assert.equal(al.esyaFiyatlari[0].enIyi, Math.round(1350 * 189999 / 4500)));
ok(() => assert.ok(al.esyaFiyatlari.every(e => e.enKotu > e.enIyi)));
// Bakiye yeterliyse para ödemiyorum
const yeter = alisveris(P, [{ ad: 'x', jeton: 100 }], 500);
ok(() => assert.equal(yeter.eksik, 0));
ok(() => assert.equal(yeter.alim.fiyat, 0));
ok(() => assert.equal(yeter.kalanBakiye, 400));
// Bozuk eşyalar sayılmıyor
ok(() => assert.equal(alisveris(P, [{ ad: 'a', jeton: -5 }, { ad: 'b', jeton: NaN }, { ad: 'c', jeton: 80 }]).toplam, 80));

// 6. Dönüştürme
const d = donustur(P, 1000);
ok(() => assert.equal(d.enIyi, Math.round(1000 * 189999 / 4500)));
ok(() => assert.equal(d.enKotu, Math.round(1000 * 4999 / 80)));
ok(() => assert.ok(d.enUcuzAlim.jeton >= 1000));

// 7. Aylık harcama
const ay = aylik(ORNEK.kayitlar);
ok(() => assert.deepEqual(ay.map(x => x.ay), ['2026-09', '2026-10', '2026-11']));
ok(() => assert.equal(ay[1].toplam, 37999 + 4999 + 19999));
ok(() => assert.equal(aylik([{ tarih: 'dün', fiyat: 5 }, { tarih: '2026-01-01', fiyat: 1.5 }]).length, 0));
ok(() => assert.equal(limitDurumu(62997, 50000).durum, 'asti'));
ok(() => assert.equal(limitDurumu(42000, 50000).durum, 'yaklasti'));
ok(() => assert.equal(limitDurumu(10000, 50000).durum, 'iyi'));
ok(() => assert.equal(limitDurumu(10000, 0).durum, 'yok'));
ok(() => assert.equal(ayAdi('2026-11'), 'Kasım 2026'));

// 8. Yedek
const y = yedekOku(yedekAl(ORNEK));
ok(() => assert.deepEqual(y, JSON.parse(JSON.stringify(ORNEK))));
ok(() => assert.throws(() => yedekOku('{"tur":"baska"}')));
const bozuk = yedekOku(JSON.stringify({ tur: 'jeton-gercegi', paketler: [{ jeton: 0, fiyat: 5 }, { jeton: 10, fiyat: 100 }], esyalar: 'x', bakiye: -3 }));
ok(() => assert.equal(bozuk.paketler.length, 1));
ok(() => assert.equal(bozuk.esyalar.length, 0));
ok(() => assert.equal(bozuk.bakiye, 0));

console.log(`${checks} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== await uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
