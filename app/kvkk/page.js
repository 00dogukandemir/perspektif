import Link from 'next/link';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

export const metadata = {
  title: 'KVKK Aydınlatma Metni',
  description:
    'PERSPEKTİF tarafından kişisel verilerin işlenmesine ilişkin 6698 sayılı Kanun kapsamında aydınlatma metni.',
};

const BOLUM = 'mt-8 text-lg font-bold leading-tight sm:text-xl';
const PARAGRAF = 'mt-2 text-sm leading-relaxed text-[var(--p-ink-soft)]';
const LISTE = 'mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--p-ink-soft)]';
const TABLO = 'mt-3 w-full border-collapse text-left text-xs leading-relaxed';
const HUCRE = 'border border-[var(--p-line)] p-2 align-top';

export default function KvkkAydinlatmaSayfasi() {
  return (
    <AltSayfaKabugu
      baslik="KVKK Aydınlatma Metni"
      aciklama="6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi kapsamında bilgilendirme."
    >
      <article className="max-w-3xl space-y-2">
        <p className={PARAGRAF}>
          Son güncelleme: 13 Aralık 2026. Bu metin, PERSPEKTİF internet platformunun
          kullanımı sırasında kişisel verilerin hangi kapsamda işlendiği hakkında bilgi
          verir. Gizlilik Politikası'ndan ayrı olarak hazırlanmıştır.
        </p>

        <h2 className={BOLUM}>1. Veri Sorumlusu ve İletişim</h2>
        <p className={PARAGRAF}>
          Veri sorumlusu, PERSPEKTİF platformunu kendi adına işleten gerçek kişi
          Doğukan Demir'dir. Platformun internet adresi{' '}
          <a className="underline" href="https://www.perspektif365.com">www.perspektif365.com</a>,
          kişisel verilerle ilgili başvuru ve sorular için iletişim adresi{' '}
          <a className="font-semibold underline" href="mailto:iletisim@perspektif365.com">
            iletisim@perspektif365.com
          </a>'dir.
        </p>

        <h2 className={BOLUM}>2. İşlenen Kişisel Veri Kategorileri</h2>
        <ul className={LISTE}>
          <li><strong>Kimlik ve hesap:</strong> ad-soyad, kullanıcı adı, e-posta adresi, hesap kimliği ve hesap/oturum bilgileri. Şifreler uygulama tarafından düz metin olarak tutulmaz; kimlik doğrulama hizmeti tarafından güvenli biçimde işlenir.</li>
          <li><strong>Google ile giriş bilgileri:</strong> Google hesabından izin verilen temel kapsamda alınan e-posta, ad ve profil fotoğrafı.</li>
          <li><strong>Profil ve mesleki bilgiler:</strong> biyografi, avatar, meslek, unvan, kurum, uzmanlık alanları, profil görünürlüğü ve gizlilik tercihleri.</li>
          <li><strong>Kullanıcı içerikleri ve kullanım:</strong> kaydedilen/okunan haberler, alıntılar, kişisel notlar, araştırma klasörleri, makale kayıtları, yorumlar, beğeniler, öngörü oyları, takip ilişkileri ve yayımlanan uzman şerhleri.</li>
          <li><strong>Bildirim verileri:</strong> bildirim tercihleri ve bildirim almak üzere tarayıcı/cihaz tarafından oluşturulan push abonelik uç noktası ile p256dh ve auth anahtarları.</li>
          <li><strong>İşlem güvenliği ve teknik veriler:</strong> IP adresinden türetilen hız sınırlama anahtarları, istek sayacı kayıtları, oturum/işlem kayıtları ve tarayıcıda tutulan tema veya kullanım tercihleri.</li>
          <li><strong>Yapay zekâ özelliği girdileri:</strong> kullanıcının sentez için seçtiği haberlerin başlık, kategori, tarih, özet ve arka plan bilgileri ile bu haberlere eklediği kişisel notlar.</li>
          <li><strong>Akademik arama sorguları:</strong> makale arama alanına kullanıcının yazdığı arama terimleri.</li>
        </ul>
        <p className={PARAGRAF}>
          Platformda kullanıcıların PDF, Word veya benzeri belge yüklediği bir dosya
          depolama özelliği bulunmamaktadır. Profil fotoğrafları Supabase Storage'da
          saklanır. Kişisel notlar ve diğer araştırma kayıtları uygulama veritabanında
          tutulur.
        </p>

        <h2 className={BOLUM}>3. Kişisel Verilerin Toplanma Yöntemi</h2>
        <p className={PARAGRAF}>
          Kişisel veriler; üyelik ve profil formlarına bilgilerinizi girmeniz, Google
          hesabınızla giriş yapmanız, platformda haber kaydetmeniz, not/yorum/şerh
          oluşturmanız, takip ve bildirim tercihlerinizi belirlemeniz gibi doğrudan
          işlemleriniz sırasında sizden elektronik ortamda toplanır. Profil fotoğrafı
          seçmeniz hâlinde görsel dosyası da sizden alınır.
        </p>
        <p className={PARAGRAF}>
          Bunun yanında oturum ve hizmet güvenliği için sunucuya gelen isteklerde
          bulunan teknik bilgiler (ör. IP adresi veya istek bilgileri) sunucu
          kayıtlarından ve istek başlıklarından otomatik yollarla elde edilebilir.
          Bildirim özelliğini etkinleştirmeniz hâlinde tarayıcı/cihaz tarafından
          oluşturulan abonelik bilgileri alınır. Haber içerikleri RSS ve açık kaynak
          akışlarından; Google ile giriş bilgileri ise Google kimlik doğrulama
          hizmetinden elde edilir. Bu bilgiler elektronik ve otomatik yöntemlerle
          uygulama veritabanına, kimlik doğrulama sistemine veya profil görseli
          depolama alanına kaydedilebilir.
        </p>

        <h2 className={BOLUM}>4. Kişisel Verilerin İşlenme Amaçları ve Hukuki Sebepleri</h2>
        <p className={PARAGRAF}>
          Veriler, 6698 sayılı Kanun'un 5. maddesindeki işleme şartlarından uygun olanına
          dayanılarak ve aşağıdaki belirli amaçlarla işlenir. Hukuki sebep, her işlem
          bakımından faaliyetin niteliğine göre değerlendirilir:
        </p>
        <div className="overflow-x-auto">
          <table className={TABLO}>
            <thead>
              <tr>
                <th className={HUCRE}>Amaç</th>
                <th className={HUCRE}>Veri örnekleri</th>
                <th className={HUCRE}>Hukuki sebep</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={HUCRE}>Üyelik, kimlik doğrulama, oturum açma ve hesap yönetimi</td>
                <td className={HUCRE}>E-posta, hesap kimliği, kimlik doğrulama verileri</td>
                <td className={HUCRE}>Sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (KVKK m. 5/2-c).</td>
              </tr>
              <tr>
                <td className={HUCRE}>Profil oluşturma ve kullanıcının seçtiği profil/uzman içeriğini gösterme</td>
                <td className={HUCRE}>Ad, kullanıcı adı, profil ve mesleki bilgiler, avatar, yayımlanan içerik</td>
                <td className={HUCRE}>İlgili platform özelliğinin sunulması bakımından sözleşmenin ifası (m. 5/2-c); herkese açık paylaşımın kapsamı kullanıcının yayın ve gizlilik tercihleriyle sınırlıdır.</td>
              </tr>
              <tr>
                <td className={HUCRE}>Kişisel araştırma alanı, notlar, klasörler ve haber kayıtlarını sunma</td>
                <td className={HUCRE}>Kişisel notlar, kaydedilen haberler, klasörler ve makale kayıtları</td>
                <td className={HUCRE}>Sözleşmenin kurulması veya ifası (m. 5/2-c).</td>
              </tr>
              <tr>
                <td className={HUCRE}>Yorum, beğeni, uzman şerhi, takip ve öngörü özelliklerini işletme</td>
                <td className={HUCRE}>Yorum ve şerhler, kullanıcı kimliği, takip ve etkileşim kayıtları</td>
                <td className={HUCRE}>Özelliğin sunulması için sözleşmenin ifası (m. 5/2-c); platform güvenliği ve kötüye kullanımın önlenmesi için gerektiği ölçüde meşru menfaat (m. 5/2-f).</td>
              </tr>
              <tr>
                <td className={HUCRE}>Bildirimleri yönetme ve kullanıcının tercih ettiği bildirimleri gönderme</td>
                <td className={HUCRE}>Push uç noktası, anahtarlar ve bildirim tercihleri</td>
                <td className={HUCRE}>Talep edilen bildirim özelliğinin sunulmasıyla ilgili sözleşmenin ifası (m. 5/2-c); cihaz/tarayıcı izinleri ayrıca kullanıcının kontrolündedir.</td>
              </tr>
              <tr>
                <td className={HUCRE}>Yapay zekâ destekli haber sentezi ve analiz sonucu üretme</td>
                <td className={HUCRE}>Seçilen haber içerikleri ve kullanıcının eklediği notlar</td>
                <td className={HUCRE}>Kullanıcının talep ettiği özelliğin sunulması için sözleşmenin ifası (m. 5/2-c).</td>
              </tr>
              <tr>
                <td className={HUCRE}>Güvenlik, hız sınırlaması ve kötüye kullanımın önlenmesi</td>
                <td className={HUCRE}>IP'den türetilen sayaç anahtarı ve istek kayıtları</td>
                <td className={HUCRE}>Veri sorumlusunun meşru menfaati (m. 5/2-f); temel hak ve özgürlüklere zarar vermemek kaydıyla.</td>
              </tr>
              <tr>
                <td className={HUCRE}>Makale araması</td>
                <td className={HUCRE}>Kullanıcının yazdığı arama terimleri</td>
                <td className={HUCRE}>Kullanıcının talep ettiği arama hizmetinin sunulması (m. 5/2-c).</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className={PARAGRAF}>
          Bir işlem için kanuni yükümlülüğün yerine getirilmesi veya bir hakkın tesisi,
          kullanılması ya da korunması gibi başka bir hukuki sebebin uygulanması gerekirse,
          ilgili işlem bakımından bu sebep ayrıca değerlendirilir. Bu metin, tek başına
          her işlem için açık rıza alındığı anlamına gelmez.
        </p>

        <h2 className={BOLUM}>5. Yapay Zekâ ve Google Gemini Kullanımı</h2>
        <p className={PARAGRAF}>
          Kullanıcı haber sentezi özelliğini çalıştırdığında, seçtiği haberlerin başlık,
          kategori, tarih, özet ve arka plan bilgileri ile varsa kişisel notları,
          sentez oluşturulması amacıyla Google Gemini API'ye gönderilir. Kullanıcı
          tarafından seçilmeyen içerikler bu özellik kapsamında gönderilmez. Gemini API
          anahtarı sunucu tarafında tutulur.
        </p>
        <p className={PARAGRAF}>
          <strong>Önemli:</strong> Platform şu aşamada Gemini API'nin ücretsiz kullanım
          katmanını kullanmaktadır. Google'ın yayımladığı Gemini API fiyatlandırma
          açıklamasına göre ücretsiz katmanda gönderilen içerikler Google ürünlerini
          geliştirmek için kullanılabilir; bu kapsamda insan incelemesi söz konusu
          olabilir. Bu nedenle sentez alanına özel nitelikli kişisel veri, gizli bilgi,
          üçüncü kişilere ait hassas bilgi veya paylaşılmasını istemediğiniz içerikleri
          yazmamanız önerilir. Ücretli API katmanına geçildiğinde veri kullanımı koşulları
          farklılaşabilir; geçiş yapılırsa bu metin güncellenecektir. Ücretsiz katman
          kullanımı, verilerin yalnızca otomatik sistemlerde işlendiği veya Google
          tarafından hiçbir şekilde incelenemeyeceği anlamına gelmez.
        </p>
        <p className={PARAGRAF}>
          Sabah brifinginin kişiselleştirilmiş sürümünü seçmeniz hâlinde, brifing
          oluşturulurken adınızın hitapta kullanılabilen kısmı, araştırma klasörleriniz,
          ilgi kategorileriniz, takip ettiğiniz aktörler ve takip ettiğiniz uzmanların
          yayımlanmış son görüşleri de Gemini API'ye gönderilen isteme eklenebilir.
          Kişiselleştirilmemiş brifingde bu kişisel bağlam gönderilmez. Haber güncelleme,
          haftalık değerlendirme ve haber/politika analizi gibi otomatik içerik
          işlemlerinde ise temel girdi haber kaynaklarından elde edilen haber
          içerikleridir; bu işlemlere kullanıcı hesabı veya kişisel notları dahil
          edilmez.
        </p>
        <p className={PARAGRAF}>
          Google'ın açıklaması:{' '}
          <a className="underline" href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">
            Gemini API fiyatlandırması ve ücretsiz/ücretli katman koşulları
          </a>.
        </p>

        <h2 className={BOLUM}>6. Kişisel Verilerin Aktarıldığı Alıcı Grupları</h2>
        <ul className={LISTE}>
          <li><strong>Supabase:</strong> üyelik/kimlik doğrulama, veritabanı ve profil fotoğrafı depolama hizmetlerinin sağlanması için.</li>
          <li><strong>Google:</strong> Google ile girişte kimlik doğrulama; Gemini özelliği kullanıldığında seçilen haber bilgileri ve kullanıcı notlarının yapay zekâ çıktısı oluşturulması için işlenmesi amacıyla.</li>
          <li><strong>Vercel:</strong> internet sitesinin barındırılması, sunucu fonksiyonları ve zamanlanmış görevlerin çalıştırılması için.</li>
          <li><strong>Tarayıcı ve web push hizmet sağlayıcıları:</strong> kullanıcının etkinleştirdiği bildirimlerin ilgili cihaz/tarayıcıya ulaştırılması için push abonelik bilgileri ve bildirim içeriği.</li>
          <li><strong>OpenAlex ve Semantic Scholar:</strong> makale araması sırasında kullanıcının girdiği arama terimlerinin ilgili akademik arama hizmetlerinde sorgulanması için.</li>
        </ul>
        <p className={PARAGRAF}>
          Haber/RSS kaynaklarından içerik alınması ve haber metinlerinin genel analiz
          süreçleri için kullanıcı hesabı bilgileri bu kaynaklara gönderilmez. Kişisel
          veriler, bu metinde belirtilen hizmetlerin sunulması dışında reklam amacıyla
          satılmaz.
        </p>

        <h2 className={BOLUM}>7. Yurt Dışına Aktarım</h2>
        <p className={PARAGRAF}>
          Platformun kullandığı bazı altyapı ve hizmet sağlayıcıları Türkiye dışında
          bulunabilir veya verileri yurt dışındaki sistemlerde işleyebilir. Supabase
          projesinin veritabanı bölgesi Frankfurt/Almanya olarak yapılandırılmıştır.
          Google, Vercel ve tarayıcı/web push sağlayıcılarının verileri hangi ülkelerde
          işlediği hizmet ve yapılandırmaya göre değişebilir. Bu nedenle, hesap ve
          kullanıcı içerikleri ile teknik verilerin ilgili hizmetin gerektirdiği ölçüde
          yurt dışındaki alıcılara aktarılması söz konusu olabilir.
        </p>
        <p className={PARAGRAF}>
          Yurt dışına aktarımın her bir sağlayıcı ve veri kategorisi bakımından 6698
          sayılı Kanun'un 9. maddesinde öngörülen uygun güvence/aktarım şartlarına
          dayandırılması ayrıca değerlendirilmelidir. Sağlayıcı bazında kullanılan
          aktarım mekanizması ve sözleşmesel güvenceler henüz bu metinde kesin bir
          hukuki mekanizma olarak beyan edilmemektedir. Aktarım düzenlemeleri
          doğrulanmadan bu metin, tek başına yurt dışı aktarım uyumunun sağlandığı
          şeklinde yorumlanmamalıdır.
        </p>

        <h2 className={BOLUM}>8. Saklama Süreleri</h2>
        <ul className={LISTE}>
          <li>Hesap ve hesaba bağlı kişisel veriler, hesap aktif olduğu sürece veya kullanıcı hesabını silene kadar saklanır. Otomatik hareketsizlik nedeniyle hesap silme süresi tanımlı değildir.</li>
          <li>Kişisel notlar, araştırma kayıtları ve kullanıcı içerikleri, ilgili özellik sunulduğu ve hesap aktif olduğu sürece saklanır; kullanıcı tarafından silinmeleri veya hesap silme işlemiyle kaldırılmaları mümkündür.</li>
          <li>Hız sınırlaması için IP adresinden türetilen sayaç kayıtlarının ilgili geçici kayıtları yaklaşık iki saatlik dönem sonunda temizlenir.</li>
          <li>Uygulama ve altyapının işletilmesi ile güvenliği kapsamında teknik kayıtlar oluşabilir. Mevcut planların sağlayıcı dokümantasyonunda Supabase Free planı için API/veritabanı günlüklerinin saklama süresi 1 gün, Vercel çalışma zamanı günlüklerinin saklama süresi 3 gün olarak belirtilmektedir. Bu kayıtlar istek ve çalışma bilgileri ile sunucu hata kayıtlarını içerebilir; süreler sağlayıcı planı ve politikaları değiştiğinde değişebilir.</li>
          <li>Mevcut Supabase Free planında otomatik günlük veritabanı yedeği sunulmamaktadır. Bu nedenle hesap silme sonrasında bu plan kapsamında otomatik veritabanı yedeğinde kalmaya ilişkin ayrıca bir saklama süresi öngörülmemektedir. Plan veya yedekleme yapılandırması değişirse bu açıklama güncellenmelidir.</li>
          <li>Yapay zekâ sentez sonuçları önbellekte tutulabilir. Kullanıcıya özel sentez önbelleği hesap silme sürecinde silinir; haber kimliğine bağlı ortak analiz önbellekleri kullanıcı hesabına özgü değildir.</li>
          <li>Hesap silme işlemi uygulama veritabanı, avatar depolama alanı ve kimlik doğrulama hesabı için silme adımları başlatır. Bu işlem, sağlayıcıların teknik günlüklerindeki kayıtları uygulama tarafından ayrıca sildiğimiz anlamına gelmez.</li>
        </ul>
        <p className={PARAGRAF}>
          Kanuni saklama yükümlülüğü veya bir hakkın tesisi, kullanılması ya da
          korunması için zorunlu olan durumlarda ilgili veriler gerekli süreyle
          saklanabilir. Sağlayıcıların saklama süreleri, kullanılan plan ve güncel
          hizmet politikalarına tabidir.
        </p>

        <h2 className={BOLUM}>9. Profil, Yorum ve Uzman Şerhlerinin Görünürlüğü</h2>
        <p className={PARAGRAF}>
          Kullanıcının herkese açık olarak yayımladığı yorumlar ve uzman şerhleri,
          haber sayfalarında oturum açmamış kişiler tarafından da görüntülenebilir.
          Uzman şerhi yayımlanırken anonim paylaşım seçeneği sunulabilir. Anonim
          paylaşımda kamuya gösterilen yazar bilgileri maskelenir; ancak içeriğin
          platform sistemlerinde ilgili hesapla ilişkisinin tamamen ortadan kalktığı
          anlamına gelmez. Profil gizlilik tercihleri, içeriğin herkese açık
          yayımlanmasıyla ilgili ayrı kontrollerle birlikte değerlendirilir.
        </p>

        <h2 className={BOLUM}>10. İlgili Kişinin Hakları</h2>
        <p className={PARAGRAF}>
          KVKK'nın 11. maddesi kapsamında veri sorumlusuna başvurarak:
        </p>
        <ul className={LISTE}>
          <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse buna ilişkin bilgi talep etme,</li>
          <li>İşlenme amacını ve verilerin amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>Yurt içinde veya yurt dışında verilerin aktarıldığı üçüncü kişileri bilme,</li>
          <li>Eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme,</li>
          <li>Kanunda öngörülen şartlar çerçevesinde verilerin silinmesini veya yok edilmesini isteme,</li>
          <li>Düzeltme ve silme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
          <li>İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,</li>
          <li>Kanuna aykırı veri işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
        </ul>
        <p className={PARAGRAF}>
          haklarına sahipsiniz.
        </p>

        <h2 className={BOLUM}>11. Başvuru Yöntemi</h2>
        <p className={PARAGRAF}>
          KVKK kapsamındaki taleplerinizi, kimliğinizi doğrulamaya elverişli ve talebinizi
          açıklayan bilgilerle birlikte{' '}
          <a className="font-semibold underline" href="mailto:iletisim@perspektif365.com">
            iletisim@perspektif365.com
          </a>{' '}
          adresine iletebilirsiniz. Başvurular, 6698 sayılı Kanun ve ilgili mevzuatta
          öngörülen usul ve süreler çerçevesinde değerlendirilir. Başvurunun niteliğine
          göre kimlik doğrulaması için ek bilgi istenebilir.
        </p>

        <h2 className={BOLUM}>12. Metindeki Değişiklikler</h2>
        <p className={PARAGRAF}>
          Veri işleme amaçları, kullanılan hizmetler veya teknik süreçler değişirse bu
          metin güncellenir. Güncel metin bu sayfada yayımlanır. Yeni bir amaçla veri
          işlenmeye başlanmadan önce gerekli bilgilendirme yapılır.
        </p>

        <div className="mt-8 rounded-xl border border-[var(--p-line)] p-4">
          <p className="text-sm font-semibold">Diğer bilgilendirmeler</p>
          <p className={PARAGRAF}>
            <Link className="underline" href="/gizlilik">Gizlilik Politikası</Link>
            {' · '}
            <Link className="underline" href="/kullanim-kosullari">Kullanım Koşulları</Link>
          </p>
        </div>
      </article>
    </AltSayfaKabugu>
  );
}
