import AltSayfaKabugu from '../../components/AltSayfaKabugu';

export const metadata = {
  title: 'Kullanım Koşulları',
  description:
    'PERSPEKTİF platformunun kullanım koşulları ve kullanıcı sorumlulukları.',
};

const BOLUM_BASLIK = 'mt-8 text-lg font-bold leading-tight sm:text-xl';
const PARAGRAF = 'mt-2 text-sm leading-relaxed text-[var(--p-ink-soft)]';
const LISTE = 'mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--p-ink-soft)]';

export default function KullanimKosullariSayfasi() {
  return (
    <AltSayfaKabugu
      baslik="Kullanım Koşulları"
      aciklama="PERSPEKTİF platformunu kullanırken kabul ettiğiniz koşullar."
    >
      <article className="max-w-3xl space-y-2">
        <p className={PARAGRAF}>
          Son güncelleme: 13 Aralık 2026. Bu sayfa PERSPEKTİF platformunun Kullanım
          Koşullarıdır. Platformu kullanmaya devam ederek bu koşulları kabul
          etmiş olursunuz.
        </p>

        <h2 className={BOLUM_BASLIK}>1. Platformun Amacı ve Kullanım Kapsamı</h2>
        <p className={PARAGRAF}>
          PERSPEKTİF, Türkçe günlük haber ve haftalık stratejik analiz bülteni
          sunan bir platformdur. Haber kaynaklarından toplanan gelişmeler yapay zekâ
          ile analiz edilir ve kullanıcılarla paylaşılır. Platform herkese açıktır;
          okuma için hesap gerekmez. Kayıt, not alma, takip, yorum ve şerh gibi
          özellikler için hesap gerekir.
        </p>

        <h2 className={BOLUM_BASLIK}>2. Üyelik ve Hesap Güvenliği</h2>
        <ul className={LISTE}>
          <li>
            Kayıt e-posta ve şifre ile veya Google hesabı ile yapılabilir. Google
            ile girişte yalnızca temel profil ve e-posta bilgileri alınır.
          </li>
          <li>
            Kullanıcı doğru ve güncel bilgi vermekle yükümlüdür. Hesap bilgilerini
            (özellikle şifre) gizli tutmak kullanıcının sorumluluğundadır.
          </li>
          <li>
            Hesap güvenliğiyle ilgili şüpheli durumlar{' '}
            <a
              href="mailto:iletisim@perspektif365.com"
              className="font-semibold text-[var(--p-ink)] underline"
            >
              iletisim@perspektif365.com
            </a>{' '}
            adresine bildirilmelidir.
          </li>
          <li>
            Aynı e-posta adresiyle hem e-posta/şifre hem de Google ile kayıt
            yapıldığında Supabase Auth kimlik bağlama (identity linking) davranışı
            uygulanır; mükerrer hesap oluşturulmaz.
          </li>
        </ul>

        <h2 className={BOLUM_BASLIK}>3. Kullanıcı İçerikleri</h2>
        <p className={PARAGRAF}>
          Kullanıcılar platformda yorum, uzman şerhi ve kişisel araştırma notları
          oluşturabilir. Yayınlanan içeriklerden içerik sahibi sorumludur.
        </p>
        <ul className={LISTE}>
          <li>
            Kişisel araştırma notları yalnızca hesap sahibi tarafından okunabilir.
          </li>
          <li>
            Uzman şerhi yayınlayabilmek için akademik kimlik ve yönetici onayı
            gerekir. Onaylı uzmanların adının yanında mavi tik görünür.
          </li>
          <li>
            Yayınlanmış bir şerh, sahibi tarafından haber ekranından veya profil
            merkezinden yayından kaldırılabilir.
          </li>
          <li>
            Yorumlar ve yayınlanmış uzman şerhleri herkese açık olabilir; profil
            sahibinin gizlilik ayarlarına tabidir.
          </li>
          <li>
            Anonim paylaşım seçeneği ile şerh sahibinin adı gizlenebilir.
          </li>
        </ul>

        <h2 className={BOLUM_BASLIK}>4. Yasaklı Davranışlar</h2>
        <p className={PARAGRAF}>
          Aşağıdaki davranışlar yasaktır ve hesabın askıya alınmasına veya
          silinmesine yol açabilir:
        </p>
        <ul className={LISTE}>
          <li>Hakaret, tehdit, ayrımcılık veya yasadışı içerik paylaşmak.</li>
          <li>Başkası adına yazmak veya kimlik taklidi yapmak.</li>
          <li>Spam, otomatik toplu istek veya hız sınırlarını aşmaya yönelik kullanım.</li>
          <li>Platformun güvenliğini veya veri bütünlüğünü bozmaya çalışmak.</li>
          <li>Onaysız uzman şerhi yayınlamaya çalışmak.</li>
          <li>Başkalarının kişisel verilerini izinsiz toplamak veya paylaşmak.</li>
        </ul>

        <h2 className={BOLUM_BASLIK}>5. Yapay Zekâ Tarafından Oluşturulan Analizler</h2>
        <p className={PARAGRAF}>
          Platformdaki haber analizleri ve sentez raporları yapay zekâ tarafından
          üretilir. Bu içerikler bilgilendirme amaçlıdır; hata, eksiklik veya
          yanılgı içerebilir. Kullanıcılar önemli kararlar almadan önce bilgileri
          kendi araştırmalarıyla doğrulamalıdır. Yapay zekâ çıktıları hukuki,
          mali veya tıbbi tavsiye niteliği taşımaz.
        </p>
        <p className={PARAGRAF}>
          \"Dosya sentezi\" özelliği kullanıldığında, kullanıcının seçtiği haberler
          ve kişisel notları yapay zekâ servisine gönderilerek sentez raporu
          üretilir.
        </p>

        <h2 className={BOLUM_BASLIK}>6. Fikri Mülkiyet Hakları</h2>
        <p className={PARAGRAF}>
          Platformda üretilen analizler, haftalık dosyalar ve arayüz PERSPEKTİF'e
          aittir. Haber içerikleri üçüncü taraf kaynaklardan alınır; bu
          kaynakların kendi kullanım koşulları geçerlidir. Kullanıcıların
          platformda yayınladığı yorum, şerh ve notlar kullanıcıya aittir;
          kullanıcı bu içerikleri platformda yayımlamak ve görüntülemek için
          platforma lisans verir. Başkalarının içeriğini izinsiz kopyalamak veya
          dağıtmak yasaktır.
        </p>

        <h2 className={BOLUM_BASLIK}>7. Hesap Askıya Alma ve Silme</h2>
        <p className={PARAGRAF}>
          Kural ihlali durumunda hesaplar yönetici tarafından askıya alınabilir veya
          erişim kısıtlanabilir. Kullanıcı \"Hesabımı Sil\" özelliği ile hesabını
          silebilir. Hesap silme işlemi uygulama veritabanını, depolama alanını ve
          kimlik doğrulama hesabını kapsar. İşlem geri alınamaz.
        </p>

        <h2 className={BOLUM_BASLIK}>8. Hizmette Değişiklik ve Süreklilik</h2>
        <p className={PARAGRAF}>
          Platform geliştirilmeye devam eder; özellikler eklenebilir, değiştirilebilir
          veya kaldırılabilir. Bakım, güncelleme veya teknik sorunlar nedeniyle
          hizmette geçici kesintiler olabilir. Platform, hizmetin kesintisiz veya
          hatasız olacağına dair garanti vermez.
        </p>

        <h2 className={BOLUM_BASLIK}>9. İletişim</h2>
        <p className={PARAGRAF}>
          Kullanım koşulları ile ilgili soru ve talepleriniz için:{' '}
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