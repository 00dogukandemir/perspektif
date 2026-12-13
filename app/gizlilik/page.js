import AltSayfaKabugu from '../../components/AltSayfaKabugu';

export const metadata = {
  title: 'Gizlilik Politikası',
  description:
    'PERSPEKTİF platformunun gizlilik politikası, veri işleme süreçleri ve kullanıcı hakları.',
};

const BOLUM_BASLIK = 'mt-8 text-lg font-bold leading-tight sm:text-xl';
const PARAGRAF = 'mt-2 text-sm leading-relaxed text-[var(--p-ink-soft)]';
const LISTE = 'mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--p-ink-soft)]';

export default function GizlilikPolitikasiSayfasi() {
  return (
    <AltSayfaKabugu
      baslik="Gizlilik Politikası"
      aciklama="PERSPEKTİF platformunda kişisel verilerin nasıl toplandığı, işlendiği, saklandığı ve korunduğu hakkında bilgilendirme."
    >
      <article className="max-w-3xl space-y-2">
        <p className={PARAGRAF}>
          Son güncelleme: 13 Aralık 2026. Bu sayfa PERSPEKTİF platformunun Gizlilik
          Politikasıdır. KVKK aydınlatma yükümlülüğü ayrı bir hukuki metindir; bu
          sayfa herkese açık bilgilendirme ve Google OAuth marka doğrulaması amacıyla
          hazırlanmıştır.
        </p>

        <h2 className={BOLUM_BASLIK}>1. Veri Sorumlusu</h2>
        <p className={PARAGRAF}>
          Veri sorumlusu: Doğukan Demir. Platform: PERSPEKTİF. İletişim:{' '}
          <a
            href="mailto:iletisim@perspektif365.com"
            className="font-semibold text-[var(--p-ink)] underline"
          >
            iletisim@perspektif365.com
          </a>
          . Ana alan adı: https://perspektif365.com (kanonik adres www.perspektif365.com).
        </p>

        <h2 className={BOLUM_BASLIK}>2. Toplanan Veriler</h2>
        <p className={PARAGRAF}>
          Platform yalnızca hizmetin sunulması için gerekli verileri toplar. Kodda
          doğrulanabilen veri işleme faaliyetleri aşağıdadır.
        </p>

        <h3 className="mt-4 text-sm font-bold">2.1 Hesap ve kimlik bilgileri</h3>
        <ul className={LISTE}>
          <li>
            E-posta/şifre ile kayıt: e-posta adresi ve şifre (şifre Supabase Auth
            tarafından hash'lenmiş olarak saklanır; düz metin şifre saklanmaz).
          </li>
          <li>
            Google ile giriş/kayıt (Google OAuth): Google hesabınızdan yalnızca temel
            profil ve e-posta bilgileri alınır — e-posta adresi, ad ve profil fotoğrafı.
            Google'dan ek izinler istenmez.
          </li>
          <li>
            Google ile daha önce e-posta/şifre ile kayıt olmuş ve e-postası doğrulanmış
            bir hesap aynı e-posta adresini paylaşıyorsa, Supabase Auth kimlik bağlama
            (identity linking) davranışı uygulanır; mükerrer kullanıcı veya profil
            oluşturulmaz.
          </li>
        </ul>

        <h3 className="mt-4 text-sm font-bold">2.2 Profil bilgileri</h3>
        <ul className={LISTE}>
          <li>
            Ad soyad, kullanıcı adı (handle), kısa biyografi, avatar (profil fotoğrafı),
            meslek, unvan, kurum, uzmanlık alanları.
          </li>
          <li>
            Gizlilik tercihleri (gizli profil, hangi alanların gizleneceği) ve onay/rol
            durumu (okuyucu, uzman, admin).
          </li>
          <li>
            Avatar görselleri Supabase Storage'daki "avatarlar" kovasında, kullanıcıya
            özel klasörde saklanır.
          </li>
        </ul>

        <h3 className="mt-4 text-sm font-bold">2.3 Kullanıcı içerikleri</h3>
        <ul className={LISTE}>
          <li>
            Haber kayıtları: bir haberi kaydetme, okundu işaretleme, alıntı metni.
          </li>
          <li>
            Kişisel notlar (kisisel_not): yalnızca hesap sahibi tarafından okunabilir;
            yayınlanmış şerhlerde (herkese açık) kişisel not alanı hiç dönmez.
          </li>
          <li>
            Yayınlanmış uzman şerhleri: herkese açık olarak paylaşmayı seçtiğiniz
            değerlendirmeler.
          </li>
          <li>Yorumlar ve haber beğenileri.</li>
          <li>Öngörü oyları (30 günlük tahmin oyları).</li>
          <li>
            Takip ilişkileri (kullanıcı takibi ve klasör takibi) ve makale kayıtları/klasörleri.
          </li>
        </ul>

        <h3 className="mt-4 text-sm font-bold">2.4 Bildirimler</h3>
        <ul className={LISTE}>
          <li>
            Push bildirim abonelikleri: cihaz abonelik uç noktası (endpoint), p256dh ve
            auth anahtarları.
          </li>
          <li>
            Bildirim tercihleri: seçilen konular, aktörler, kritik/sabah bildirimleri açık/kapalı.
          </li>
        </ul>

        <h3 className="mt-4 text-sm font-bold">2.5 Teknik veriler</h3>
        <ul className={LISTE}>
          <li>
            Haber okunma sayıları anonim bir sayaç olarak artırılır; kullanıcı kimliği
            ile ilişkilendirilmez.
          </li>
          <li>
            Tema tercihi (aydınlık/karanlık) tarayıcı yerel depolamasında saklanır.
          </li>
          <li>
            Oturum yönetimi Supabase Auth tarafından yapılır; oturum token'ları tarayıcıda
            Supabase istemci varsayılanı ile yerel depolamada tutulur.
          </li>
        </ul>

        <h2 className={BOLUM_BASLIK}>3. Verilerin İşlenme Amaçları</h2>
        <ul className={LISTE}>
          <li>Hesap oluşturma, kimlik doğrulama ve oturum yönetimi.</li>
          <li>Profil gösterimi, uzman şerhi ve yorum yayınlama.</li>
          <li>Kişisel araştırma kayıtları ve notların saklanması.</li>
          <li>Push bildirimlerinin gönderilmesi.</li>
          <li>
            Yapay zekâ destekli haber sentezi: kullanıcının seçtiği haberler ve kişisel
            notları Gemini API'ye gönderilerek sentez raporu üretilmesi.
          </li>
          <li>Platform güvenliği, kötüye kullanım önleme ve hız sınırlaması.</li>
        </ul>

        <h2 className={BOLUM_BASLIK}>4. Yapay Zekâ (Gemini) Kullanımı</h2>
        <p className={PARAGRAF}>
          "Dosya sentezi" özelliği kullanıldığında, kullanıcının seçtiği en fazla 15 haberin
          başlığı, kategorisi, tarihi, özeti, arka planı ve varsa kişisel notları (not
          başına en fazla 4000 karakter) Google Gemini API'ye gönderilir. Bu veriler
          sentez raporu üretmek için kullanılır. Gemini API anahtarı yalnızca sunucuda
          tutulur ve istemciye gönderilmez.
        </p>

        <h2 className={BOLUM_BASLIK}>5. Üçüncü Taraf Hizmetler ve Veri Aktarımı</h2>
        <ul className={LISTE}>
          <li>
            Supabase: kimlik doğrulama, veritabanı (PostgreSQL) ve dosya depolama
            (Storage). Veriler Supabase altyapısında saklanır.
          </li>
          <li>
            Google: Google OAuth ile giriş/kayıt ve Gemini API ile yapay zekâ sentezi.
          </li>
          <li>
            Vercel: uygulama barındırma ve zamanlanmış görevler (cron).
          </li>
          <li>
            Web Push / tarayıcı bildirim servisleri: push abonelik uç noktaları tarayıcı
            sağlayıcısının bildirim altyapısına gönderilir.
          </li>
          <li>
            OpenAlex ve Semantic Scholar: makale arama özelliği kullanıldığında, kullanıcı
            tarafından girilen arama sorgusu bu servislere gönderilir.
          </li>
        </ul>
        <p className={PARAGRAF}>
          Google kullanıcı verileri (e-posta, ad, profil fotoğrafı) reklam amacıyla
          satılmaz, reklam hedefleme için kullanılmaz ve üçüncü taraflara pazarlama
          amacıyla aktarılmaz. Bu veriler yalnızca kimlik doğrulama ve profil oluşturma
          amacıyla kullanılır.
        </p>
        <p className={PARAGRAF}>
          Veriler Supabase projesinin barındırıldığı bölgede saklanır. Supabase projesinin
          bölge ayarı bu repoda sabit kodlanmamıştır; güncel bölge bilgisi Supabase proje
          ayarlarından doğrulanmalıdır. Üçüncü taraf hizmetlerin kendi sunucuları farklı
          ülkelerde bulunabilir; bu durumda veri aktarımı ilgili hizmet sağlayıcısının
          koşullarına tabidir.
        </p>

        <h2 className={BOLUM_BASLIK}>6. Saklama Süreleri</h2>
        <p className={PARAGRAF}>
          Kodda hesap için sabit bir otomatik silme süresi tanımlanmamıştır. Kişisel
          veriler, hesap aktif olduğu sürece saklanır. Hesap silindiğinde bu sayfanın 7.
          bölümünde açıklanan işlemler gerçekleştirilir. Platform tarafından üretilen haber
          ve haftalık analiz içerikleri saklanır ve kişisel veri içermez.
        </p>
        <p className={PARAGRAF}>
          Yapay zekâ sentezi önbelleği, aynı girdi için sonucu 7 gün boyunca döner;
          dosya sentezi önbelleği kullanıcı kimliğine bağlı anahtarla saklanır ve sentez
          sonucu bu tabloda tutulur. Kullanıcıya özel dosya sentezi önbelleği hesap silme sırasında temizlenir; ortak analiz önbellekleri (haber kimliğine bağlı) silinmez.
        </p>
        <p className={PARAGRAF}>
          Oturum token'ları ve tema tercihi tarayıcı yerel depolamasında tutulur; silinmeleri
          oturumu sonlandırır. Supabase, Vercel ve üçüncü taraf hizmet sağlayıcılarının
          yedekleri, günlükleri ve kendi saklama politikaları uygulama kodunun kontrolünde
          değildir; bu katmanlarda verinin ne kadar sürede kaldırılacağı garanti edilemez.
        </p>

        <h2 className={BOLUM_BASLIK}>7. Hesap Silme</h2>
        <p className={PARAGRAF}>
          Kullanıcı "Hesabımı Sil" özelliği ile hesabını silebilir. İşlem sırasında
          sırasıyla şu adımlar gerçekleştirilir:
        </p>
        <ul className={LISTE}>
          <li>Hız sınırı ve oturum doğrulaması.</li>
          <li>Onay ifadesi ve e-posta adresi eşleşmesi kontrolü.</li>
          <li>
            Kişisel verilerin silinmesi (SQL fonksiyonu): takip ilişkileri, klasör takipleri,
            araştırma kayıtları ve notlar, yayınlanmış şerhler, yorumlar, beğeniler,
            öngörü oyları, reaksiyonlar, bildirim abonelikleri ve tercihleri, makale
            kayıtları ve klasörleri, haber klasörleri, kullanıcı tarafından gönderilen
            öneriler ve profil kaydı.
          </li>
          <li>Avatar dosyalarının depolama alanından silinmesi.</li>
          <li>Kimlik doğrulama (Auth) hesabının silinmesi.</li>
        </ul>
        <p className={PARAGRAF}>
          İşlem geri alınamaz. Herhangi bir adım başarısız olursa Auth hesabı
          silinmez ve kullanıcıya hata döner; ancak önceki adımlar tamamlanmış
          olabilir (örneğin kişisel veriler silinmiş ama avatarlar veya hesap kalmış
          olabilir). İşlem tekrar denenebilir.
        </p>
        <p className={PARAGRAF}>
          Hesap silme işlemi uygulama veritabanını, depolama alanını ve kimlik
          doğrulama hesabını kapsar. Kullanıcıya özel yapay zekâ sentezi önbelleği
          de temizlenir; ortak analiz önbellekleri, hizmet sağlayıcı yedekleri ve
          günlükleri bu işlemin kapsamı dışındadır. Silme işleminin bu
          katmanlarda ne kadar sürede tamamlanacağı garanti edilemez. Yasal saklama
          yükümlülükleri nedeniyle bazı verilerin tutulması gerekebilir; bu durum
          uygulama kodundan doğrulanamamaktadır.
        </p>

        <h2 className={BOLUM_BASLIK}>8. Çerezler ve Yerel Depolama</h2>
        <p className={PARAGRAF}>
          Platform analitik veya reklam çerezi kullanmaz. Tarayıcı yerel depolamasında
          tema tercihi ve Supabase Auth oturum bilgileri tutulur. Bu veriler tarayıcıdan
          silinebilir; silinmesi oturumu sonlandırır.
        </p>

        <h2 className={BOLUM_BASLIK}>9. Güvenlik</h2>
        <p className={PARAGRAF}>
          Veriler Supabase altyapısında satır düzeyi güvenlik (RLS) ile korunur. Sunucu
          tarafı işlemler service role anahtarıyla yapılır ve bu anahtar istemciye
          gönderilmez. İstemci ile sunucu arasındaki iletişim HTTPS üzerinden yapılır.
          Kullanıcılar yalnızca kendi özel verilerini (tam profil kaydı, kişisel
          notlar, bildirim abonelikleri ve kendi araştırma kayıtları) okuyup
          güncelleyebilir. Herkese açık profiller, yayınlanmış uzman şerhleri,
          yorumlar, haber beğenileri ve öngörü oyları profil sahibinin gizlilik
          ayarlarına bağlı olarak herkese açık olabilir ve platformun herkese açık
          yüzeylerinde görüntülenebilir. Başka kullanıcıların gizli profilleri ve
          kişisel notları erişilemez.
        </p>

        <h2 className={BOLUM_BASLIK}>10. Kullanıcı Hakları</h2>
        <p className={PARAGRAF}>
          KVKK kapsamında; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse
          bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını
          öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,
          eksik veya yanlış işlenmişse düzeltilmesini isteme, silinmesini veya yok
          edilmesini isteme, otomatik sistemler aracılığıyla aleyhinize bir sonuç
          doğması durumunda itiraz etme ve zararın giderilmesini talep etme haklarına
          sahipsiniz. Bu haklarınızı kullanmak için{' '}
          <a
            href="mailto:iletisim@perspektif365.com"
            className="font-semibold text-[var(--p-ink)] underline"
          >
            iletisim@perspektif365.com
          </a>{' '}
          adresinden bize ulaşabilirsiniz.
        </p>

        <h2 className={BOLUM_BASLIK}>11. Çocukların Gizliliği</h2>
        <p className={PARAGRAF}>
          Platform genel kitleye yöneliktir ve 13 yaş altı çocuklardan bilerek kişisel
          veri toplamaz. Platformda yaş doğrulama mekanizması bulunmamaktadır; ebeveyn
          ve vasilerin çocukların platform kullanımını gözetmesi önerilir.
        </p>

        <h2 className={BOLUM_BASLIK}>12. Politika Değişiklikleri</h2>
        <p className={PARAGRAF}>
          Bu politika gerektiğinde güncellenebilir. Güncel sürüm her zaman bu sayfada
          yayımlanır. Önemli değişikliklerde platform üzerinden duyuru yapılabilir.
        </p>

        <h2 className={BOLUM_BASLIK}>13. İletişim</h2>
        <p className={PARAGRAF}>
          Gizlilik ile ilgili soru ve talepleriniz için:{' '}
          <a
            href="mailto:iletisim@perspektif365.com"
            className="font-semibold text-[var(--p-ink)] underline"
          >
            iletisim@perspektif365.com
          </a>
        </p>
      </article>
    </AltSayfaKabugu>
  );
}