# Jeton Gerçeği

![Benim çalışan Jeton Gerçeği ekranım: almak istediklerim, gerçek fiyat, mağaza paketleri ve harcama günlüğüm](ekran.png)

![Benim Jeton Gerçeği ekranım telefonda](ekran-telefon.png)

Aklıma bu geldi: Bugün Reddit'te biri, 11 yaşındaki yeğeninin oyun için bir sürü sanal para aldığını ve sonra yalan söylediğini yazmıştı. Ben de oyunlarda hep aynı şeyi fark ediyorum. Mağazada fiyatlar TL değil "jeton" ile yazıyor, bu yüzden bir kostümün gerçekte kaç para olduğunu hiç düşünmüyorum. Üstelik paketler eşyaların fiyatına hiç tam denk gelmiyor. 950 jetonluk bir şey için 1.000'lik paket alıyorum, 50 jeton artıyor, o artan jeton da beni yine mağazaya çekiyor. Ben bu aracı bunun için yaptım. Almak istediğim şeyin bana gerçekte kaça patladığını, en ucuz hangi paketleri almam gerektiğini ve paketler yüzünden ne kadar fazla ödediğimi gösteriyor. Bu iki resim, benim çalıştırdığım uygulamanın gerçek ekranları.

## Ben nasıl kullanıyorum?

1. Ben `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. Ben **Mağazadaki paketler** kısmına oyunumun mağazasında gördüğüm paketleri yazıyorum: kaç jeton, kaç TL. Yanında 100 jetonun kaç TL'ye geldiği, hangi paketin en iyi ve en pahalı olduğu çıkıyor.
3. Ben **Almak istediklerim** kısmına eşyaları ve jeton fiyatlarını ekliyorum. Elimde zaten jeton varsa onu da yazıyorum.
4. Ben altın renkli kartta **gerçek fiyatı** görüyorum: hangi paketleri alırsam en ucuza gelir, kaç jeton artar, paketler tam denk gelmediği için ne kadar fazla ödüyorum.
5. Ben her eşyanın altında onun TL karşılığını görüyorum: en iyi paketle şu kadar, en küçük paketle bu kadar.
6. Ben **Çevirici** ile "1.000 jeton kaç TL?" sorusuna hemen cevap alıyorum.
7. Ben **Harcama günlüğüm** kısmına yaptığım alışverişleri yazıyorum ve aylık bir sınır koyuyorum. Sınırı aştığım aylar kırmızı çıkıyor.
8. Ben **Yedek al** ile her şeyi JSON olarak indiriyorum, **Yedek yükle** ile geri alıyorum.

Ben "Örnek koy" ile hemen deneyebiliyorum. **Örnekteki paket fiyatları, eşyalar ve harcamalar uydurma.** Gerçek bir oyunun fiyatları değil; ben kendi oyunumda gördüğüm fiyatları yazıyorum.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
**Parayı kuruşla tuttum.** JavaScript'te `0.1 * 3` tam olarak `0.3` etmiyor. Para hesabında bu küçük hatalar birikebilir. Ben bu yüzden her fiyatı kuruş cinsinden tam sayı olarak tutuyorum. "1.499,99", "1,499.99" ve "₺ 50" gibi yazımları da okuyabiliyorum.

**En ucuz paket kombinasyonu.** Bu, "her paketten istediğim kadar alabilirim, en az N jetona en ucuz nasıl ulaşırım?" sorusu. Bilgisayar biliminde buna sınırsız sırt çantası problemi deniyor. Ben bunu **dinamik programlama** ile çözdüm: 1 jetondan başlayıp her jeton sayısına en ucuz nasıl ulaşılacağını sırayla hesaplıyorum. Her sayı için bir önceki cevabı kullanıyorum. Fiyatlar eşitse daha az artan jetonu, sonra daha az paketi seçiyorum.

**Saf yol neden yanlış?** İlk aklıma gelen "en avantajlı paketi al" fikriydi. Ama örnekte 2.830 jeton lazımken tek bir 4.500'lük paket almak **1.899,99 TL** tutuyor ve 1.670 jeton artıyor. En ucuz yol ise 400 + 800 + 1.700 paketleri: **1.329,97 TL**, sadece 70 jeton artıyor.

**Fazladan ne ödüyorum?** Jetonu tek tek en iyi fiyattan alabilseydim ne öderdim, onu da hesaplıyorum. Aradaki fark, paketlerin tam denk gelmemesinin bana maliyeti. Örnekte bu **135,09 TL**.

Ben `core.mjs` içinde hesapları, `app.mjs` içinde ekranı tuttum. Hiçbir mağazaya, hesaba ya da API anahtarına bağlanmıyorum. Her şey bu tarayıcıda duruyor.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **58 kontrol** geçti.

- Dinamik programlamanın sonucunu, bütün olasılıkları tek tek deneyen yavaş bir **kaba kuvvet** fonksiyonuyla karşılaştırdım. Örnek paketlerle 1'den 2.600'e kadar 71 farklı jeton sayısında ve rastgele üretilmiş 40 farklı paket setinde iki yöntem aynı fiyatı buldu.
- Seçilen paketlerden jeton ve fiyat yeniden toplanınca aynı sayılar çıktı. Seçilen jeton her zaman gerekenden az olmadı.
- "Hep en avantajlı paketi al" yolunun örnekte 570 TL daha pahalı olduğu çıktı. Ama 4.400 jeton lazımken tek 4.500'lük paketin gerçekten en ucuz olduğunu da doğruladım; yani büyük paket bazen doğru seçim.
- Elimdeki jeton yetince 0 TL çıktı. Eksi ya da bozuk eşya fiyatları sayılmadı.
- "149,99", "1.499,99 TL", "1,499.99", "₺ 50" doğru okundu; "abc" ve "-5" reddedildi.
- Aylık toplamlar, sınır durumu (iyi / yaklaştı / aştı) ve yedekten geri yükleme doğru çalıştı.

Ben uygulamayı tarayıcıda da açtım. Eşya ekleme ve silme, elimdeki jetonu değiştirme, paket fiyatını bozuk yazınca kutunun kırmızı olması, harcama yazma ve aylık sınır çalıştı. Eşya adına `<i>` yazınca HTML olarak değil düz yazı olarak göründü. Telefon boyutunda (375 piksel) sayfa yana taşmadı.

Benim sınırlarım var. Bu araç mağaza fiyatlarını kendisi bilmiyor; ben yazıyorum. İndirimli ya da "ilk alıma özel" paketler, vergiler ve kur farkları hesaba girmiyor. Bazı oyunlarda eşyalar sadece belli paketlerle birlikte satılıyor; bunu da göremez. En fazla 200.000 jetonluk alışveriş hesaplıyorum.

## Ben bunları nereden öğrendim?

- Sınırsız sırt çantası ve para üstü problemleri: dinamik programlamanın en bilinen örnekleri. Ben "en az N" (N'yi geçebilir) hâlini kendim uyarladım ve kaba kuvvetle doğruladım.
- Ondalık sayı hatası: [MDN — Number.EPSILON ve kayan nokta](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON).

## Ben bugünün kaynaklarına nasıl baktım?

Ben 1 Kasım 2026 saat 15.05 Türkiye vaktinde [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 17 repo arasında ilk sıradaki repo "bugün 1.527 yıldız" almıştı. Konusu benim projemle ilgili olmadığı için adını buraya yazmadım. Bu, bütün GitHub'ın kesin birincisi olduğu anlamına gelmez. Ben hiçbir reponun kodunu kopyalamadım.

Ben aynı anda [Trends24 dünya listesinde](https://trends24.in/) ilk sırada bir Japonca yayın etiketi (`#カミガタフェスやってるで_生配信`) gördüm. Projeme zorla eklemedim. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben [Reddit r/popular Top/Today listesinde](https://www.reddit.com/r/popular/top/?t=day) ilk sırada r/mildlyinfuriating'deki [Cadılar Bayramı şekeri gönderisini](https://www.reddit.com/r/mildlyinfuriating/comments/1xklqlj/the_candy_i_wont_be_handing_out_today_because_my/) gördüm. Aynı listede yine r/mildlyinfuriating'de ["My 11 year old nephew bought a bunch of Robux and then lied about it"](https://www.reddit.com/r/mildlyinfuriating/comments/1xkdt68/my_11_year_old_nephew_bought_a_bunch_of_robux_and/) gönderisi vardı. Benim fikrim buradan çıktı. Bu tek görünüm, bütün Reddit'in en çok konuşulan konusunu kanıtlamaz.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
