# Anonify

Sohbette iki kişiye aynı başlangıç görevi gösterilir; görev yerel olarak atlanabilir. Şarkı takasında kullanıcı şarkı/sanatçı adını ve dış hizmet bağlantısını girer. Kartlar arayüzde iki seçim de gelince açılır; seçimler şifreli mesajlarla aktarılır (karşı istemciye erken ulaşmayı kriptografik olarak engelleyen bir taahhüt protokolü değildir).

İki kişi “Tekrar konuşalım” seçince özel buluşma bağlantısı gösterilir. Bağlantıyı kaydedip aynı anda açarak yeni, ayrı anahtarlı sohbet başlatabilirler. Eski mesajlar saklanmaz. Bağlantı erişim anahtarıdır; bilen başka kişiler de katılabilir. Sunucuda kalıcı kişi veya mesaj kaydı oluşturulmaz. Ana sayfadaki müzik kartı yalnızca kişinin seçtiği takma ad, ruh hâli, kendi sanatçıları/türleri ve site adresiyle tarayıcıda PNG olarak hazırlanır; paylaşım desteklenmiyorsa indirilir.

Next.js ile mobil öncelikli, müzik tercihlerine göre anonim ve geçici sohbet. Siyah/yeşil tasarım; Vercel'e dağıtılabilir. Spotify API, OAuth veya Spotify hesabı gerekmez. Dinleme etkinliği okunmaz.

## Kurulum

```sh
npm install
cp .env.example .env.local
npm run dev
```

PowerShell'de kopyalama: `Copy-Item .env.example .env.local`. Yerel adres: http://127.0.0.1:3000

| Değişken                                                          | Değer                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| APP_URL                                                           | Yerelde http://127.0.0.1:3000; yayında sitenin tam HTTPS adresi                                        |
| SESSION_SECRET                                                    | En az 32 karakterlik rastgele gizli değer                                                              |
| UPSTASH_REDIS_REST_URL                                            | Upstash Redis REST adresi                                                                              |
| UPSTASH_REDIS_REST_TOKEN                                          | Upstash Redis REST token                                                                               |
| MUSICBRAINZ_CONTACT                                               | MusicBrainz User-Agent için ulaşılabilir iletişim e-postası veya site adresi; boşsa APP_URL kullanılır |
| LEGAL_OPERATOR_NAME / LEGAL_CONTACT_EMAIL / LEGAL_CONTACT_ADDRESS | Hukuki sayfalardaki işletmeci bilgileri; eksikse taslak uyarısı gösterilir                             |

Vercel'e projeyi aktar, Framework Preset olarak Next.js seç ve değişkenleri ekle. APP_URL dağıtım alan adıyla aynı olmalı. Değişken değişikliklerinden sonra yeniden deploy et. Spotify anahtarlarını Vercel'den kaldırabilirsin; yeni sürüm kullanmaz. Eski Spotify oturumları yerine anonim oturum oluşturulur. Eski sanatçı seçimlerini MusicBrainz listesinden yeniden seç.

## Sanatçı kataloğu

MusicBrainz araması, klavye destekli dropdown ve en fazla 8 sanatçı seçimi. Wikidata üzerinden MusicBrainz kimliğiyle Wikimedia Commons görseli eşleştirilir. Desteklenen lisans, eser sahibi ve kaynak bilgileri mevcutsa görsel gösterilir; aksi halde yer tutucu kullanılır. Kaynak/lisans bağlantıları resimlerin yanında bulunur. Fotoğraf her sanatçıda bulunmayabilir.

API anahtarı gerekmez. Arama 650 ms beklemeyle yapılır. Sonuçlar Next.js ortak veri önbelleğinde ve CDN'de 24 saat saklanır. Önbelleğe girmemiş MusicBrainz sorguları Redis kilidiyle tüm uygulama örneklerinde yaklaşık saniyede birle sınırlanır; yoğunlukta kullanıcıya tekrar denemesi söylenir. Katalog önbelleği kişisel arama geçmişi değildir. [MusicBrainz API kuralları](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting).

## Eşleşme ve güvenlik

Girişsiz, rastgele kimlikli ve şifreli HttpOnly oturum çerezi 7 gün geçerlidir. Cinsiyet ve tanışma tercihleri iki yönde kontrol edilir. Ortak seçilmiş sanatçı öncelikli; ortak seçilmiş tür ikinci sıradadır. Sanatçı seçim sırası önceliğe etki eder. Müzik filtresi açıksa ortak sanatçı veya tür gerekir. 30 saniye eşleşme bulunamazsa müzik filtresi otomatik kalkar; mevcut sorguda rastgele aday aranır. Karşı tarafın ilk 30 saniyelik müzik önceliği ve her iki tarafın tanışma tercihleri korunur. Kullanıcı düğmeyle daha erken rastgele aramaya geçebilir. 15 müzik temalı takma ad vardır.

Mesajlar, alıntılar ve emojiler tarayıcıda ECDH P-256 / HKDF-SHA256 / AES-256-GCM ile şifrelenir. Özel anahtarlar bellekte kalır. Sunucu şifreli mesaj zarflarını ve eşleşme metadatasını işler. Güvenlik kodu karşılaştırılabilir; sunucu açık anahtar değişiminin aracısıdır ve sistem bağımsız güvenlik denetiminden geçmiş değildir. Karşı tarafın aldığı kopyalar silinemez.

Sohbet bitince oda ve mesajlar silinir. Bildirim ulaşmazsa 120 saniyelik TTL uygulanır. Bağlantı canlılığı 45 saniyedir; tarayıcının uzun süre arka plan işlemlerini durdurması sohbeti bitirebilir. En fazla 100 bekleyen oturum, oda başına 500 şifreli olay ve mesaj başına 2000 karakter. Kalıcı hesap, engelleme ve raporlama sistemi henüz yoktur.

## Redis maliyeti

- Önceki sabit 2 saniyelik sorgu yerine: beklerken 6 sn, hareketli sohbette 4 sn, üç boş sorgudan sonra 10 sn, gizli sekmede 25 sn. Hatalarda en fazla 30 sn geri çekilme. Mesaj gönderimi bekletilmez; karşı tarafa ulaşması sonraki sorguya kadar sürebilir.
- Her sohbet isteği tek atomik Lua çağrısıdır; hız sınırlama aynı script içindedir. Heartbeat ve TTL yazıları her sorgu yerine en az 20 sn arayla yapılır. Eşleşme adaylarının profilleri aynı çalıştırmada tekrar okunmaz.
- Testte bakım gerektirmeyen bekleme sorgusu 3, sohbet sorgusu 6 iç Redis komutu çalıştırır; EVAL ayrıca ücretlenir. Heartbeat, eşleşme ve mesaj gönderimi ek komut çalıştırır. REST çağrı sayısı ile faturalandırılan komut sayısı aynı değildir.
- Ana sayfa canlılık bildirimi 30 sn'de birdir, aktif sohbet aynı bildirimi ayrıca göndermez. Ortak sayaç hesabı 30 sn önbelleklidir; CDN/tarayıcı önbelleği de uygulanır. Sayaçlar yaklaşık değerlerdir, benzersiz kişi sayımı değildir.
- Sanatçı aramasında yalnızca katalog önbellek kaçırmalarında Redis kilidine başvurulur. OAuth yenileme ve periyodik oturum sorguları kaldırılmıştır.

## Çerezler ve bilgilendirme

İlk ziyarette çerez bildirimi açılır. Zorunlu oturum/tercih bildirimi dışında kalıcı tercih saklama isteğe bağlıdır. İzin verilirse tanışma tercihleri 180 günlük çerezde, müzik tercihleri localStorage'da saklanır. Rıza geri çekildiğinde bu isteğe bağlı kayıtlar kaldırılır. Reklam/analitik SDK'sı yoktur. `/legal/privacy`, `/legal/cookies`, `/legal/terms`, `/legal/community` mevcut işleyişi açıklar; işletmeci bilgileri tamamlanana kadar taslaktır.

## Doğrulama

```sh
npm test
npm run lint
npm run build
```

Yerel testler gerçek üretim Lua kodunu bellek içi Redis adaptöründe; şifreleme, eşleşme, TTL, sayaç, komut sayısı, çerez tercihleri ve sorgu aralıklarını doğrular. Gerçek Upstash testi:

```sh
node --env-file=.env.local tests/upstash-smoke.mjs
```

Bu test ayrı geçici anahtarlarla çalışır ve sonunda temizler. Tarayıcı kabul testi için normal/gizli pencere veya iki ayrı profil aç, ortak/farklı sanatçı-tür seç, eşleşme, alıntı/emoji, güvenlik kodu, bitirme ve zaman aşımını kontrol et. Bir tarayıcı profilindeki sekmeler aynı oturumu paylaşır. Canlı hizmetler ayrıca doğrulanmalıdır.
