import { kurus, tl, birimFiyat, oranlar, alisveris, hepEnIyiOranla, donustur, aylik, limitDurumu, ayAdi, ORNEK, yedekAl, yedekOku } from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'jeton-gercegi-v1';
const BOS = { paketler: [{ jeton: 100, fiyat: 4999 }], esyalar: [], bakiye: 0, limit: 0, kayitlar: [] };

let veri = structuredClone(BOS);

function kaydet() { try { localStorage.setItem(ANAHTAR, yedekAl(veri)); } catch { /* özel pencere */ } }
function yukle() { try { const m = localStorage.getItem(ANAHTAR); if (m) veri = yedekOku(m); } catch { /* bozuk */ } }

const kacama = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sayi = n => n.toLocaleString('tr-TR');
const tlYazi = k => tl(k);
const tlKutu = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\./g, '');

// ---------- Eşyalar ----------
function esyalariCiz(sonuc) {
  const ol = $('esyalar');
  ol.innerHTML = veri.esyalar.length ? '' : '<li class="sessiz" style="display:block">Henüz bir şey eklemedim.</li>';
  veri.esyalar.forEach((e, i) => {
    const f = sonuc?.esyaFiyatlari[i];
    const li = document.createElement('li');
    li.innerHTML = `<span class="ad">${kacama(e.ad)}${f ? `<small>${f.enIyi === f.enKotu ? tlYazi(f.enIyi) : `${tlYazi(f.enIyi)} – ${tlYazi(f.enKotu)}`}</small>` : ''}</span>
      <span class="jeton">${sayi(e.jeton)} 🪙</span>
      <button class="sil" aria-label="${kacama(e.ad)} sil">×</button>`;
    li.querySelector('.sil').onclick = () => { veri.esyalar.splice(i, 1); kaydet(); hesapla(); };
    ol.append(li);
  });
}

$('esyaForm').onsubmit = ev => {
  ev.preventDefault();
  const ad = $('esyaAd').value.trim(), jeton = Math.round(+$('esyaJeton').value);
  if (!ad || !(jeton > 0)) return;
  if (veri.esyalar.length >= 30) { $('islemYazi').textContent = 'En fazla 30 eşya ekleyebiliyorum.'; return; }
  veri.esyalar.push({ ad, jeton });
  $('esyaAd').value = ''; $('esyaJeton').value = ''; $('esyaAd').focus();
  kaydet(); hesapla();
};
$('bakiye').oninput = () => { const b = Math.round(+$('bakiye').value); veri.bakiye = b >= 0 ? b : 0; kaydet(); hesapla(); };

// ---------- Sonuç ----------
function sonucCiz(s) {
  const k = $('sonuc');
  if (!oranlar(veri.paketler)) { k.innerHTML = '<p class="sessiz">Önce mağazadaki paketleri yazmalıyım.</p>'; return; }
  if (!s || s.toplam === 0) { k.innerHTML = '<p class="ust-yazi">Almak istediğim bir şey ekleyince burada gerçek fiyatı çıkacak.</p>'; return; }
  if (s.eksik === 0) {
    k.innerHTML = `<p class="ust-yazi">Bunlar toplam ${sayi(s.toplam)} jeton.</p><div class="dev">0 TL</div>
      <ul class="bilgiler"><li class="artan">Elimdeki jeton yetiyor. Sonra <b>${sayi(s.kalanBakiye)} jeton</b> kalır.</li></ul>`;
    return;
  }
  const a = s.alim;
  const cipler = a.adetler.map((n, i) => n ? `<span class="cip">${n} × ${sayi(a.paketler[i].jeton)} jeton</span>` : '').join('');
  const saf = hepEnIyiOranla(veri.paketler, s.eksik);
  const safFark = saf && saf.fiyat > a.fiyat ? `<li class="saf kotu">"En avantajlı paketi alayım" deseydim ${saf.adet} × ${sayi(saf.paket.jeton)} alıp <b>${tlYazi(saf.fiyat)}</b> öderdim, ${sayi(saf.artan)} jeton artardı.</li>` : '';
  k.innerHTML = `<p class="ust-yazi">Bunlar toplam ${sayi(s.toplam)} jeton.${veri.bakiye ? ` Elimde ${sayi(veri.bakiye)} var, ${sayi(s.eksik)} eksik.` : ''} En ucuz yoldan almak:</p>
    <div class="dev">${tlYazi(a.fiyat)}</div>
    <div class="cipler">${cipler}</div>
    <ul class="bilgiler">
      <li class="artan">Alışverişten sonra <b>${sayi(s.kalanBakiye)} jeton</b> artar (yaklaşık ${tlYazi(s.kalanDeger)}).${s.kalanBakiye > 0 ? ' Bu artan jeton beni yine mağazaya çeker.' : ''}</li>
      <li class="fazla ${s.fazladan > 0 ? 'kotu' : ''}">Jetonu tek tek en iyi fiyattan alabilseydim ${tlYazi(s.idealFiyat)} olurdu. Paketler tam denk gelmediği için <b>${tlYazi(s.fazladan)}</b> fazladan ödüyorum.</li>
      ${safFark}
    </ul>`;
}

// ---------- Paketler ----------
function paketleriCiz() {
  const tb = $('paketler');
  tb.innerHTML = '';
  veri.paketler.forEach((p, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><input type="number" min="1" step="1" value="${p.jeton}" aria-label="${i + 1}. paketin jetonu"></td>
      <td><input inputmode="decimal" value="${tlKutu(p.fiyat)}" aria-label="${i + 1}. paketin fiyatı"></td>
      <td class="oran"></td>
      <td><button class="sil" aria-label="${i + 1}. paketi sil">×</button></td>`;
    const [jIn, fIn] = tr.querySelectorAll('input');
    jIn.oninput = () => { const j = Math.round(+jIn.value); jIn.classList.toggle('hatali', !(j > 0)); if (j > 0) { p.jeton = j; kaydet(); hesapla(); } };
    fIn.oninput = () => { const k = kurus(fIn.value); fIn.classList.toggle('hatali', !(k > 0)); if (k > 0) { p.fiyat = k; kaydet(); hesapla(); } };
    tr.querySelector('.sil').onclick = () => { veri.paketler.splice(i, 1); kaydet(); paketleriCiz(); hesapla(); };
    tb.append(tr);
  });
}
function oranlariYaz() {
  const o = oranlar(veri.paketler);
  [...$('paketler').rows].forEach((tr, i) => {
    const p = veri.paketler[i];
    const rozet = o && veri.paketler.length > 1 ? (p === o.enIyi ? '<span class="rozet">en iyi</span>' : p === o.enKotu ? '<span class="rozet kotu">en pahalı</span>' : '') : '';
    tr.querySelector('.oran').innerHTML = `${tlYazi(Math.round(birimFiyat(p) * 100))}${rozet}`;
  });
}
$('paketEkle').onclick = () => {
  if (veri.paketler.length >= 12) return;
  veri.paketler.push({ jeton: 100, fiyat: 4999 });
  kaydet(); paketleriCiz(); hesapla();
};

// ---------- Çevirici ----------
function ceviriciCiz() {
  const j = Math.max(0, Math.round(+$('cevirJeton').value || 0));
  const d = j > 0 && j <= 200000 ? donustur(veri.paketler, j) : null;
  if (!d) { $('cevirSonuc').textContent = '='; $('cevirNot').textContent = j > 200000 ? 'Bu kadar büyük sayıyı hesaplamıyorum.' : ''; return; }
  $('cevirSonuc').textContent = d.enIyi === d.enKotu ? `= ${tlYazi(d.enIyi)}` : `= ${tlYazi(d.enIyi)} – ${tlYazi(d.enKotu)}`;
  $('cevirNot').textContent = `En büyük paketin oranıyla en ucuz, en küçük paketin oranıyla en pahalı. Bu kadar jetonu almanın en ucuz yolu ${tlYazi(d.enUcuzAlim.fiyat)}.`;
}
$('cevirJeton').oninput = ceviriciCiz;

// ---------- Harcama günlüğü ----------
function harcamaCiz() {
  const ay = aylik(veri.kayitlar).slice(-6);
  const enCok = Math.max(veri.limit || 0, ...ay.map(a => a.toplam), 1);
  $('aylar').innerHTML = ay.length ? ay.map(a => {
    const l = limitDurumu(a.toplam, veri.limit);
    return `<div class="ay ${l.durum}"><span>${ayAdi(a.ay)}</span><div class="cubuk"><i style="width:${Math.min(100, a.toplam / enCok * 100)}%"></i></div>
      <span class="tutar">${tlYazi(a.toplam)}${l.durum === 'asti' ? ' ⚠️' : ''}</span></div>`;
  }).join('') + (veri.limit ? `<p class="not">Sınırım ayda ${tlYazi(veri.limit)}.${ay.some(a => limitDurumu(a.toplam, veri.limit).durum === 'asti') ? ' Kırmızı aylarda sınırı aştım.' : ''}</p>` : '')
    : '<p class="sessiz">Henüz bir harcama yazmadım.</p>';
  const ol = $('kayitlar');
  ol.innerHTML = '';
  veri.kayitlar.map((k, i) => ({ k, i })).sort((a, b) => b.k.tarih.localeCompare(a.k.tarih)).slice(0, 5).forEach(({ k, i }) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="ad">${k.tarih.split('-').reverse().join('.')}${k.not ? ` <small style="display:inline">· ${kacama(k.not)}</small>` : ''}</span><span class="jeton">${tlYazi(k.fiyat)}</span><button class="sil" aria-label="Harcamayı sil">×</button>`;
    li.querySelector('.sil').onclick = () => { veri.kayitlar.splice(i, 1); kaydet(); harcamaCiz(); };
    ol.append(li);
  });
}
$('harcamaForm').onsubmit = ev => {
  ev.preventDefault();
  const f = kurus($('hFiyat').value), t = $('hTarih').value;
  $('hFiyat').classList.toggle('hatali', !(f > 0));
  if (!(f > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return;
  veri.kayitlar.push({ tarih: t, fiyat: f, not: $('hNot').value.trim().slice(0, 60) });
  $('hFiyat').value = ''; $('hNot').value = '';
  kaydet(); harcamaCiz();
};
$('limit').oninput = () => {
  const v = $('limit').value.trim(), k = v ? kurus(v) : 0;
  $('limit').classList.toggle('hatali', k === null);
  if (k !== null) { veri.limit = k; kaydet(); harcamaCiz(); }
};

// ---------- Hepsi ----------
function hesapla() {
  let s = null;
  try { s = alisveris(veri.paketler, veri.esyalar, veri.bakiye); }
  catch (e) { $('sonuc').innerHTML = `<p class="sessiz">${kacama(e.message)}</p>`; esyalariCiz(null); oranlariYaz(); ceviriciCiz(); return; }
  esyalariCiz(s); sonucCiz(s); oranlariYaz(); ceviriciCiz();
}
function hepsiniCiz() {
  $('bakiye').value = veri.bakiye;
  $('limit').value = veri.limit ? tlKutu(veri.limit) : '';
  paketleriCiz(); hesapla(); harcamaCiz();
}

$('ornek').onclick = () => { veri = structuredClone(ORNEK); kaydet(); hepsiniCiz(); $('islemYazi').textContent = 'Örnek yüklendi. Paket fiyatları, eşyalar ve harcamalar uydurma.'; };
$('yedekAl').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([yedekAl(veri)], { type: 'application/json' }));
  a.download = 'jeton-gercegi-yedek.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('yedekYukle').onchange = async ev => {
  const f = ev.target.files[0];
  if (!f) return;
  try { veri = yedekOku(await f.text()); kaydet(); hepsiniCiz(); $('islemYazi').textContent = `Yedek yüklendi: ${veri.paketler.length} paket, ${veri.esyalar.length} eşya, ${veri.kayitlar.length} harcama.`; }
  catch (err) { $('islemYazi').textContent = err instanceof SyntaxError ? 'Bu dosyayı okuyamadım.' : err.message; }
  ev.target.value = '';
};
$('sifirla').onclick = () => {
  if (!confirm('Paketler, eşyalar ve harcamalar silinsin mi?')) return;
  veri = structuredClone(BOS); kaydet(); hepsiniCiz();
  $('islemYazi').textContent = 'Her şey silindi.';
};

$('hTarih').value = new Date().toISOString().slice(0, 10);
yukle();
if (new URLSearchParams(location.search).has('ornek')) veri = structuredClone(ORNEK);
hepsiniCiz();
