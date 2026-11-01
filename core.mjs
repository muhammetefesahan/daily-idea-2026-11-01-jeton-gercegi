// Jeton Gerçeği: oyun içi paranın gerçek fiyatını hesaplama.
// Para her yerde kuruş (tam sayı) olarak tutulur; ondalık hatası olmasın.

export const ENFAZLA_JETON = 200000;

// "149,99" / "149.99" / "1.499,99" -> kuruş
export function kurus(yazi) {
  let s = String(yazi).trim().replace(/\s|₺|TL/gi, '');
  if (!s) return null;
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');   // Türkçe: 1.499,99
  else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, '');  // İngilizce: 1,499.99
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

// kuruş -> "1.499,99 TL"
export const tl = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';

// Bir jetonun kaç kuruş olduğu (ne kadar küçükse paket o kadar avantajlı)
export const birimFiyat = p => p.fiyat / p.jeton;

export function gecerliPaketler(paketler) {
  return paketler.filter(p => Number.isInteger(p.jeton) && p.jeton > 0 && Number.isInteger(p.fiyat) && p.fiyat > 0);
}

// En iyi ve en kötü oran (kuruş / jeton)
export function oranlar(paketler) {
  const g = gecerliPaketler(paketler);
  if (!g.length) return null;
  const s = [...g].sort((a, b) => birimFiyat(a) - birimFiyat(b));
  return { enIyi: s[0], enKotu: s[s.length - 1] };
}

// --- En ucuz alım ---
// En az "ihtiyac" kadar jeton almanın en ucuz yolu. Her paketten istediğim kadar alabilirim.
// Dinamik programlama: maliyet[j] = tam j jetona en ucuz ulaşma.
// Eşitlikte daha az artan jeton, sonra daha az paket seçilir.
export function enUcuzAlim(paketler, ihtiyac) {
  const g = gecerliPaketler(paketler);
  if (!g.length) return null;
  ihtiyac = Math.max(0, Math.ceil(ihtiyac));
  if (ihtiyac === 0) return { adetler: g.map(() => 0), paketler: g, jeton: 0, fiyat: 0, artan: 0 };
  if (ihtiyac > ENFAZLA_JETON) throw new Error(`En fazla ${ENFAZLA_JETON.toLocaleString('tr-TR')} jeton hesaplayabiliyorum.`);

  const ust = ihtiyac + Math.max(...g.map(p => p.jeton)) - 1;
  const maliyet = new Float64Array(ust + 1).fill(Infinity);
  const sayi = new Int32Array(ust + 1);
  const son = new Int16Array(ust + 1).fill(-1);
  maliyet[0] = 0;
  for (let j = 1; j <= ust; j++) {
    for (let i = 0; i < g.length; i++) {
      const p = g[i];
      if (p.jeton > j || maliyet[j - p.jeton] === Infinity) continue;
      const m = maliyet[j - p.jeton] + p.fiyat, s = sayi[j - p.jeton] + 1;
      if (m < maliyet[j] || (m === maliyet[j] && s < sayi[j])) { maliyet[j] = m; sayi[j] = s; son[j] = i; }
    }
  }
  let enIyi = -1;
  for (let j = ihtiyac; j <= ust; j++) if (maliyet[j] < (enIyi < 0 ? Infinity : maliyet[enIyi])) enIyi = j;
  const adetler = g.map(() => 0);
  for (let j = enIyi; j > 0; j -= g[son[j]].jeton) adetler[son[j]]++;
  return { adetler, paketler: g, jeton: enIyi, fiyat: maliyet[enIyi], artan: enIyi - ihtiyac };
}

// Saf yol: hep en avantajlı (en büyük) paketten almak. Çoğu zaman en ucuzu değil!
export function hepEnIyiOranla(paketler, ihtiyac) {
  const o = oranlar(paketler);
  if (!o || ihtiyac <= 0) return null;
  const adet = Math.ceil(ihtiyac / o.enIyi.jeton);
  return { paket: o.enIyi, adet, jeton: adet * o.enIyi.jeton, fiyat: adet * o.enIyi.fiyat, artan: adet * o.enIyi.jeton - ihtiyac };
}

// --- Bir alışverişin gerçeği ---
// eşyalar: [{ ad, jeton }], bakiye: elimdeki jeton
export function alisveris(paketler, esyalar, bakiye = 0) {
  const toplam = esyalar.reduce((x, e) => x + (Number.isFinite(e.jeton) && e.jeton > 0 ? e.jeton : 0), 0);
  const eksik = Math.max(0, toplam - Math.max(0, bakiye));
  const alim = enUcuzAlim(paketler, eksik);
  const o = oranlar(paketler);
  if (!alim || !o) return null;
  // Paket zorunluluğu olmasa (jetonu tek tek en iyi oranla alabilsem) ne öderdim?
  const idealFiyat = Math.round(eksik * birimFiyat(o.enIyi));
  const kalanBakiye = Math.max(0, bakiye) + alim.jeton - toplam;
  return {
    toplam, eksik, alim, idealFiyat,
    fazladan: alim.fiyat - idealFiyat,                    // paketler yüzünden ödediğim fazla
    kalanBakiye,
    kalanDeger: Math.round(kalanBakiye * birimFiyat(o.enIyi)),
    esyaFiyatlari: esyalar.map(e => ({ ...e, enIyi: Math.round(e.jeton * birimFiyat(o.enIyi)), enKotu: Math.round(e.jeton * birimFiyat(o.enKotu)) })),
  };
}

// Kaç jeton kaç TL eder?
export function donustur(paketler, jeton) {
  const o = oranlar(paketler);
  if (!o) return null;
  return { enIyi: Math.round(jeton * birimFiyat(o.enIyi)), enKotu: Math.round(jeton * birimFiyat(o.enKotu)), enUcuzAlim: enUcuzAlim(paketler, jeton) };
}

// --- Harcama günlüğü ---
// kayıt: { tarih: 'YYYY-MM-DD', fiyat: kuruş, not }
export function aylik(kayitlar) {
  const m = new Map();
  for (const k of kayitlar) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k.tarih) || !Number.isInteger(k.fiyat)) continue;
    const ay = k.tarih.slice(0, 7);
    m.set(ay, (m.get(ay) || 0) + k.fiyat);
  }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([ay, toplam]) => ({ ay, toplam }));
}

export function limitDurumu(toplam, limit) {
  if (!limit) return { oran: 0, durum: 'yok' };
  const oran = toplam / limit;
  return { oran, durum: oran > 1 ? 'asti' : oran >= 0.8 ? 'yaklasti' : 'iyi', kalan: limit - toplam };
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const ayAdi = ay => `${AYLAR[+ay.slice(5, 7) - 1]} ${ay.slice(0, 4)}`;

// --- Uydurma örnek: fiyatlar gerçek bir oyunun fiyatı değil ---
export const ORNEK = {
  paketler: [
    { jeton: 80, fiyat: 4999 },
    { jeton: 400, fiyat: 19999 },
    { jeton: 800, fiyat: 37999 },
    { jeton: 1700, fiyat: 74999 },
    { jeton: 4500, fiyat: 189999 },
  ],
  esyalar: [
    { ad: 'Ejderha kostümü', jeton: 1350 },
    { ad: 'Uçan kaykay', jeton: 650 },
    { ad: 'Sezon kartı', jeton: 950 },
  ],
  bakiye: 120,
  limit: 50000,
  kayitlar: [
    { tarih: '2026-09-04', fiyat: 19999, not: '400 jeton' },
    { tarih: '2026-09-21', fiyat: 4999, not: '80 jeton' },
    { tarih: '2026-10-02', fiyat: 37999, not: '800 jeton' },
    { tarih: '2026-10-15', fiyat: 4999, not: '80 jeton' },
    { tarih: '2026-10-28', fiyat: 19999, not: '400 jeton' },
    { tarih: '2026-11-01', fiyat: 4999, not: '80 jeton' },
  ],
};

// --- Yedek ---
export function yedekAl(v) { return JSON.stringify({ tur: 'jeton-gercegi', surum: 1, ...v }, null, 2); }
export function yedekOku(metin) {
  const d = JSON.parse(metin);
  if (d?.tur !== 'jeton-gercegi') throw new Error('Bu dosya bir Jeton Gerçeği yedeği değil.');
  const tam = x => Number.isInteger(x) && x > 0;
  return {
    paketler: (Array.isArray(d.paketler) ? d.paketler : []).filter(p => tam(p?.jeton) && tam(p?.fiyat)).slice(0, 12).map(p => ({ jeton: p.jeton, fiyat: p.fiyat })),
    esyalar: (Array.isArray(d.esyalar) ? d.esyalar : []).filter(e => tam(e?.jeton)).slice(0, 30).map(e => ({ ad: String(e.ad || 'Eşya').slice(0, 40), jeton: e.jeton })),
    bakiye: Number.isInteger(d.bakiye) && d.bakiye >= 0 ? d.bakiye : 0,
    limit: Number.isInteger(d.limit) && d.limit >= 0 ? d.limit : 0,
    kayitlar: (Array.isArray(d.kayitlar) ? d.kayitlar : []).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k?.tarih) && tam(k?.fiyat)).slice(0, 500)
      .map(k => ({ tarih: k.tarih, fiyat: k.fiyat, not: String(k.not || '').slice(0, 60) })),
  };
}
