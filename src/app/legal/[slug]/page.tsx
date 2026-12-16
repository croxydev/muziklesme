import Link from "next/link";
import { notFound } from "next/navigation";
const titles: Record<string, string> = {
  privacy: "Gizlilik ve KVKK aydınlatma metni",
  cookies: "Çerez ve yerel depolama politikası",
  terms: "Kullanım koşulları",
  community: "Topluluk ve güvenlik kuralları",
};
export function generateStaticParams() {
  return Object.keys(titles).map((slug) => ({ slug }));
}
export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!titles[slug]) notFound();
  const operator = process.env.LEGAL_OPERATOR_NAME;
  const email = process.env.LEGAL_CONTACT_EMAIL;
  const address = process.env.LEGAL_CONTACT_ADDRESS;
  return (
    <main data-ui="legal-page shell">
      <Link data-ui="brand" href="/">
        müzikleşme.
      </Link>
      <p data-ui="eyebrow">BİLGİLENDİRME · SÜRÜM 1 · 15 ARALIK 2026</p>
      <h1>{titles[slug]}</h1>
      <nav data-ui="legal-tabs">
        {Object.entries(titles).map(([key, title]) => (
          <Link
            key={key}
            aria-current={key === slug ? "page" : undefined}
            href={`/legal/${key}`}
          >
            {title}
          </Link>
        ))}
      </nav>
      {(!operator || !email || !address) && (
        <aside data-ui="legal-draft">
          Bu metin mevcut teknik işleyişe göre hazırlanmış bir taslaktır.
          İşletmeci/veri sorumlusu kimliği, başvuru iletişimi ve adresi henüz
          tamamlanmamıştır. Hukuki uygunluk veya tamamlanmış bir aydınlatma
          bildirimi garantisi değildir.
        </aside>
      )}
      <section>
        <h2>İşletmeci ve iletişim</h2>
        <p>
          Hizmet adı: müzikleşme. İşletmeci/veri sorumlusu:{" "}
          {operator || "Henüz belirtilmedi"}. İletişim:{" "}
          {email || "Henüz belirtilmedi"}. Adres:{" "}
          {address || "Henüz belirtilmedi"}.
        </p>
      </section>
      {slug === "privacy" && (
        <>
          <section>
            <h2>Hangi veriler, hangi amaçlarla kullanılır?</h2>
            <p>
              müzikleşme, kaydedilen sanatçı ve tür tercihleri üzerinden anonim
              eşleşme ve geçici sohbet hizmeti sunar. Rastgele anonim oturum
              kimliği kullanılır; hesap açılması gerekmez. E-posta, gerçek ad
              veya dinleme geçmişi alınmaz.
            </p>
            <ul>
              <li>
                Anonim oturum verileri: sohbet bağlantısı ve yetkisiz isteklerin
                önlenmesi için.
              </li>
              <li>
                Beyan ettiğin cinsiyet, tanışma tercihi, seçilmiş sanatçı
                ID’leri/adları/resimleri ve müzik türleri: karşılıklı tercihlere
                uygun eşleşme için. Bunlar kullanıcının seçimleridir; dinleme
                geçmişinden çıkarılmaz.
              </li>
              <li>
                Sanatçı arama metni: sonuçları getirmek üzere sunucu üzerinden
                Deezer’a gönderilir. Arama sonuçları ortak katalog
                önbelleğinde 24 saat tutulur; oturumla ilişkilendirilmiş arama
                geçmişi oluşturulmaz.
              </li>
              <li>
                Rastgele takma ad, seçilmiş sanatçılar ve türler: eşleştiğin
                kişiye gösterilir. Cinsiyet ve tanışma tercihi sohbet kartında
                gösterilmez.
              </li>
              <li>
                Şifreli mesaj zarfları, açık şifreleme anahtarları, oda/oturum
                kimlikleri, bağlantı zamanları ve istek sayıları: mesaj
                aktarımı, eşleşme, bağlantı kontrolü, canlı sayaçlar ve hız
                sınırlaması için.
              </li>
              <li>
                IP adresi, tarayıcı/cihaz ve hata bilgileri: hizmet
                sağlayıcıların ağ, güvenlik ve operasyon kayıtlarında
                işlenebilir. Uygulama bir reklam/analitik SDK’sı içermez.
              </li>
            </ul>
          </section>
          <section>
            <h2>Toplama yöntemi ve hukuki değerlendirme</h2>
            <p>
              Veriler web formları, API istekleri, çerezler, tarayıcı yerel
              depolaması ve bağlantı sinyalleri yoluyla otomatik olarak
              toplanır. Hizmet için gerekli oturum ve eşleşme işlemlerinin KVKK
              m.5/2-c kapsamında sözleşmenin kurulması/ifası; güvenlik ve kötüye
              kullanım önlemlerinin m.5/2-f kapsamında meşru menfaat şartları
              bakımından değerlendirilmesi gerekir. Bu dayanaklar ancak gerekli,
              ölçülü ve somut hizmet bakımından geçerli oldukları ölçüde
              uygulanabilir.
            </p>
            <p>
              İsteğe bağlı tercih hatırlama işlemi açık seçimine bağlıdır;
              reddetmen sohbeti engellemez. Çerez seçimi, tüm kişisel veri
              işlemlerine veya yurt dışına aktarıma toplu rıza değildir. Tanışma
              tercihlerinin özel nitelikli veri çıkarımına yol açıp açmadığı ve
              KVKK m.6 kapsamında ek şart gerektirip gerektirmediği, yayından
              önce işletmeci tarafından ayrıca değerlendirilmelidir. Kimlik,
              sağlık, cinsel hayat ve benzeri hassas bilgileri sohbette
              paylaşmamanı öneririz.
            </p>
          </section>
          <section>
            <h2>Alıcılar ve hizmet sağlayıcılar</h2>
            <p>
              Deezer sanatçı kataloğunu ve sanatçı fotoğraflarını sağlar. Sanatçı
              arama sonuçları ve görsel bağlantıları Deezer’dan alınır; arama
              sonuçları kısa süreli önbellekte tutulur. Dış bağlantılarda ilgili
              sağlayıcının koşulları uygulanır.
            </p>
            <p>
              Vercel’de yayınlandığında Vercel web sayfasını ve API isteklerini
              barındırır. Upstash Redis, geçici eşleşme kayıtlarını, şifreli
              mesajları, hız sınırlarını ve canlı sayaç kayıtlarını tutar. Karşı
              kullanıcı takma adını, sanatçılarını, türlerini ve kendisine
              gönderdiğin mesajları görür. Kanuni bir yükümlülük bulunması
              halinde elde mevcut veriler yetkili makamlarla paylaşılabilir; bu,
              düz metin sohbet arşivi tutulduğu anlamına gelmez.
            </p>
            <p>
              Bu sağlayıcılar ve seçilen barındırma bölgeleri Türkiye dışında
              veri işlenmesine yol açabilir. Kullanılan bölgeler, sözleşmeler ve
              KVKK m.9 kapsamında uygun aktarım mekanizması işletmeci tarafından
              belirlenip belgelendirilmelidir. Bu taslak, aktarım izni veya
              standart sözleşme yerine geçmez.
            </p>
            <p>
              <a href="https://metabrainz.org/privacy">
                MetaBrainz gizlilik politikası
              </a>{" "}
              ·{" "}
              <a href="https://vercel.com/legal/privacy-policy">
                Vercel gizlilik politikası
              </a>{" "}
              ·{" "}
              <a href="https://upstash.com/trust/privacy">
                Upstash gizlilik politikası
              </a>
            </p>
          </section>
          <section>
            <h2>Saklama süreleri ve silme</h2>
            <ul>
              <li>
                Uygulama oturum çerezi: son yenilemeden itibaren en fazla 7 gün;
                çıkışta silinir.
              </li>
              <li>
                Çerez tercihi: 180 gün. İzinli tanışma tercihleri: 180 gün.
                Müzik seçimleri: izin geri çekilene, tarayıcı verileri silinene
                veya kullanıcı değiştirene kadar localStorage’da.
              </li>
              <li>
                Bekleme ve bağlantı kayıtları: 45 saniyelik canlılık süresi. Oda
                ve mesaj anahtarları: aktif kullanımda yenilenen 120 saniyelik
                TTL. Sohbet bitirildiğinde oda ve şifreli mesajlar silinir;
                sekme kapanış bildirimi ulaşmazsa süre aşımı uygulanır.
              </li>
              <li>
                Çevrimiçi/aktif sohbet sayaçları: 45 saniyelik bağlantı
                penceresi; indeks anahtarları etkinlik olmazsa 120 saniyede sona
                erer. Hız sınırlama kayıtları: 60 saniye.
              </li>
              <li>
                Barındırma/güvenlik logları ve sağlayıcı yedekleri: sağlayıcı ve
                proje ayarlarına bağlıdır. Bu uygulama bu kayıtların anında
                fiziksel imhasını garanti etmez; kesin saklama politikası
                işletmeci tarafından tamamlanmalıdır.
              </li>
            </ul>
          </section>
          <section>
            <h2>Şifreleme ve anonimlik sınırları</h2>
            <p>
              Mesajlar tarayıcıda ECDH P-256, HKDF-SHA256 ve AES-256-GCM
              kullanılarak şifrelenir. Özel anahtarlar tarayıcı belleğinde
              tutulur; sunucuya mesajlar şifreli olarak gider. Bu, bağlantı
              metadatasının gizlendiği veya sağlayıcılara karşı tamamen anonim
              olunduğu anlamına gelmez. Sunucu açık anahtar değişiminin
              aracısıdır; güvenlik kodu başka güvenilir bir kanaldan
              karşılaştırılabilir. Sistem bağımsız güvenlik denetiminden geçmiş
              bir protokol ürünü olarak sunulmaz.
            </p>
            <p>
              Karşı taraf ekran görüntüsü alabilir veya mesajını kopyalayabilir.
              Sohbeti kapatmak bu kopyaları silmez. Sunucu silme komutu,
              sağlayıcı yedeklerinin aynı anda fiziksel imhası anlamına gelmez.
            </p>
          </section>
          <section>
            <h2>Hakların ve başvuru</h2>
            <p>
              KVKK m.11 çerçevesinde verilerinin işlenip işlenmediğini öğrenme,
              işlenmişse bilgi isteme, amacı ve amaca uygun kullanımı öğrenme,
              aktarım yapılan alıcıları öğrenme, eksik/yanlış verilerin
              düzeltilmesini, şartları oluştuğunda silinmesini/yok edilmesini ve
              bu işlemlerin alıcılara bildirilmesini isteme; münhasıran otomatik
              sistemlerle aleyhine sonuç oluşmasına itiraz etme ve hukuka aykırı
              işleme nedeniyle zararın giderilmesini talep etme hakların vardır.
            </p>
            <p>
              Başvurular yukarıdaki işletmeci iletişim bilgileri tamamlandığında
              o kanaldan iletilebilir. Kimlik doğrulama için yalnızca gerekli
              bilgi istenmelidir; parola veya oturum çerezi gönderme. Çerez
              tercihlerini alt bağlantıdan değiştirebilir, uygulamadan çıkabilir
              ve tarayıcı verilerini silebilirsin. Geçici olarak silinmiş
              sohbetlerin geri getirilmesi mümkün olmayabilir.
            </p>
            <p>
              Bu metin bilgilendirme içindir; bir açık rıza beyanı veya
              “gizlilik politikasını kabul” kutusu değildir.{" "}
              <a href="https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig">
                KVKK aydınlatma esasları
              </a>
              .
            </p>
          </section>
        </>
      )}
      {slug === "cookies" && (
        <>
          <section>
            <h2>Tercihlerin</h2>
            <p>
              İlk ziyarette zorunlu çerezler ile isteğe bağlı tercih hatırlama
              arasından seçim yaparsın. İsteğe bağlı seçenek varsayılan olarak
              kapalıdır. “Yalnızca zorunlu” seçildiğinde tanışma ve müzik
              tercihlerinin kalıcı kopyaları silinir; açık sayfadaki seçimlerin
              sohbet için bellekte kullanılmaya devam eder. Reklam, pazarlama ve
              üçüncü taraf analitik SDK’sı bu projede bulunmaz.
            </p>
            <p>
              Alt bölümdeki “Çerez tercihleri” bağlantısıyla kararını istediğin
              zaman değiştirebilirsin. Rızanı geri çekmek önceki işlemleri
              geriye dönük olarak geçersiz kılmaz. İsteğe bağlı çerezleri
              reddetmek giriş veya sohbet için engel değildir. Tarayıcı zorunlu
              çerezleri de engellerse anonim sohbet oturumu çalışmayabilir.
            </p>
          </section>
          <section>
            <h2>Kullanılan kayıtlar</h2>
            <div data-ui="legal-table">
              <table>
                <thead>
                  <tr>
                    <th>Ad / ortam</th>
                    <th>Amaç ve tür</th>
                    <th>Süre</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>anonify_session · çerez</td>
                    <td>
                      Şifreli anonim oturum kimliği; zorunlu, birinci taraf,
                      HttpOnly
                    </td>
                    <td>Son yenilemeden itibaren 7 gün; çıkışta silinir</td>
                  </tr>
                  <tr>
                    <td>anonify_consent · çerez</td>
                    <td>
                      Seçimini, bildirim sürümünü ve seçim zamanını hatırlama;
                      zorunlu, birinci taraf
                    </td>
                    <td>180 gün</td>
                  </tr>
                  <tr>
                    <td>anonify_preferences · çerez</td>
                    <td>
                      Cinsiyet ve tanışma tercihlerini hatırlama; isteğe bağlı,
                      birinci taraf
                    </td>
                    <td>180 gün</td>
                  </tr>
                  <tr>
                    <td>anonify_music · localStorage</td>
                    <td>
                      Seçilen sanatçı/türleri hatırlama; isteğe bağlı, birinci
                      taraf
                    </td>
                    <td>
                      İzin geri çekilene veya tarayıcı verisi silinene kadar
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2>Üçüncü taraf bağlantılar</h2>
            <p>
              Deezer bağlantıları ayrı bir alan adında açılır;
              bu servisin kendi politikaları geçerlidir. Deezer
              fotoğrafları kullanılırken bağlantı metadatası ilgili CDN’e
              iletilir. Vercel/Upstash altyapı güvenlik işlemleri sağlayıcı
              koşullarına tabidir. Yerel font dosyaları kullanılır; Google
              Fonts’a istek gönderilmez.
            </p>
            <p>
              Yeni analitik veya reklam servisi eklenirse bu envanter ve onay
              mekanizması kullanıma alınmadan önce güncellenmelidir.{" "}
              <a href="https://kvkk.gov.tr/SharedFolderServer/CMSFiles/fb193dbb-b159-4221-8a7b-3addc083d33f.pdf">
                KVKK çerez rehberi
              </a>
              .
            </p>
          </section>
        </>
      )}
      {slug === "terms" && (
        <>
          <section>
            <h2>Hizmetin kapsamı</h2>
            <p>
              müzikleşme, Deezer sanatçı kataloğu ve kullanıcıların seçtiği
              müzik türleriyle anonim sohbet eşleştirmesi sunan bir beta
              uygulamadır. Kaynak hizmetlerle resmî ortaklık iddia edilmez.
              Fotoğraflar Deezer kataloğundan alınır;
              eser sahibi, kaynak ve lisans bağlantıları gösterilir. Bu sürüm
              müzik yayını yapmaz ve dinleme etkinliği okumaz.
            </p>
            <p>
              Hizmette ödeme veya abonelik sistemi bulunmaz. Eşleşme, çevrimiçi
              kişi bulunması ve karşılıklı tercihlere bağlıdır; belirli bir
              kişiyle eşleşme, kesintisiz erişim veya sonuç garantisi verilmez.
              Sayaçlar son 45 saniyede bağlantı sinyali alınan anonim oturumları
              ve iki tarafı canlı sohbetleri gösterir; benzersiz gerçek kişi
              sayımı veya kesin anlık ölçüm değildir. Sayaçlar ortak önbellekten
              yaklaşık 30 saniyede bir yenilenir; önbellek ve ağ nedeniyle
              gecikebilir.
            </p>
          </section>
          <section>
            <h2>Kullanıcı sorumlulukları</h2>
            <p>
              Hizmeti yürürlükteki mevzuata uygun kullanmalı, diğer kişilerin
              haklarına ve topluluk kurallarına uymalısın. Başkasının hesabını,
              kimliğini veya kişisel verilerini izinsiz kullanamazsın. Sistemi
              engellemek, hız sınırlarını aşmak, otomatik spam göndermek veya
              güvenlik açıklarını istismar etmek yasaktır.
            </p>
            <p>
              Çocuklar için özel bir güvenlik/ebeveyn denetimi altyapısı
              sunulmaz. Kimlik ve yaş doğrulaması yapılmadığından karşıdaki
              kişinin beyanına güvenerek kişisel bilgi veya hassas içerik
              paylaşma.
            </p>
          </section>
          <section>
            <h2>Geçici sohbet ve hizmet sınırları</h2>
            <p>
              Mesaj arşivi veya sohbeti sonradan geri yükleme özelliği yoktur.
              Sohbetin kapanması, bağlantı kopması veya sekmenin arka planda
              zaman aşımına uğraması mesajların silinmesine yol açabilir. Karşı
              tarafın kendi aldığı kopyalar üzerinde teknik kontrolümüz
              bulunmaz. Güvenlik kodları ve gizlilik sınırları aydınlatma
              metninde açıklanmıştır.
            </p>
            <p>
              İşletmeci bakım, güvenlik, kötüye kullanım veya servis sağlayıcı
              kesintileri nedeniyle hizmeti sınırlandırabilir. Bu sürüm kalıcı
              hesap engelleme/raporlama altyapısı içermez; anında müdahale veya
              7/24 moderasyon taahhüdü yoktur. Kasıt, ağır kusur veya kanunen
              sınırlandırılamayan hak ve sorumluluklar bu koşullarla ortadan
              kaldırılmaz.
            </p>
          </section>
          <section>
            <h2>Değişiklikler ve iletişim</h2>
            <p>
              Önemli işleyiş değişiklikleri güncel metin ve bildirimlerle
              açıklanmalıdır. İsteğe bağlı veri işleme amacı genişlerse gerekli
              yeni tercih ayrıca alınır. Uyuşmazlıklar için geçerli emredici
              hukuk kuralları ve yetkili mercilere başvuru hakları saklıdır.
              İşletmeci bilgileri ve başvuru kanalı tamamlanmadan bu metin nihai
              işletme koşulu olarak değerlendirilmemelidir.
            </p>
          </section>
        </>
      )}
      {slug === "community" && (
        <>
          <section>
            <h2>Birlikte iyi bir sohbet alanı</h2>
            <ul>
              <li>
                Saygılı ol. Taciz, tehdit, nefret söylemi, ayrımcılık, zorbalık
                ve ısrarlı istenmeyen iletişim yasaktır.
              </li>
              <li>
                Kimlik/adres/telefon, hesap bilgileri, özel görüntüler veya
                başkalarının kişisel verilerini paylaşma. Takma ad, mutlak
                anonimlik sağlamaz.
              </li>
              <li>
                Çocuk istismarı, cinsel sömürü, rıza dışı cinsel içerik, şiddete
                teşvik ve yasa dışı faaliyetlere yardım yasaktır.
              </li>
              <li>
                Dolandırıcılık, para isteme, oltalama bağlantıları, zararlı
                dosyalar, reklam ve otomatik spam gönderme.
              </li>
              <li>
                Karşı tarafın sınırlarına saygı duy. Sohbeti bitirmek için
                açıklama yapmak zorunda değilsin.
              </li>
            </ul>
          </section>
          <section>
            <h2>Rahatsız edici bir durumla karşılaşırsan</h2>
            <p>
              “Sohbeti bitir” düğmesiyle bağlantıyı sonlandır. Bu sürümde
              uygulama içi rapor veya kalıcı engelleme sistemi bulunmaz;
              otomatik içerik incelemesi yapılmaz. İşletmeci iletişim bilgileri
              tanımlandığında güvenlik bildirimleri o kanala iletilebilir. Yakın
              ve ciddi tehlikede bulunduğun yerdeki yetkili acil yardım birimine
              başvur.
            </p>
            <p>
              Paylaşım yaparken kendi güvenliğini ve diğer kişilerin
              mahremiyetini koru. İşletmeci silinmiş sohbet kayıtlarını geri
              getirebileceğini veya her ihlali tespit edebileceğini taahhüt
              etmez.
            </p>
          </section>
        </>
      )}
      <Link href="/">← Ana sayfaya dön</Link>
    </main>
  );
}
