import { ArrowRight, Clock, Home, MapPin, Shield } from 'lucide-react';
import { DeliverySettings, PageId, Treatment } from '../types';
import { formatRupiah, HERO_IMAGE_URL, NAIL_ART_GALLERY } from '../lib/format';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  treatments: Treatment[];
  settings: DeliverySettings;
  onNavigate: (page: PageId) => void;
  onSelectTreatmentToBook: (treatment: Treatment) => void;
  onOpenTreatmentDetail: (treatment: Treatment) => void;
}

const GALLERY_ITEMS = [
  {
    src: '/src/assets/images/treatment_totok_wajah_1798099509210.jpg',
    title: 'Totok Wajah Relaksasi',
    meta: 'Facial Acupressure',
  },
  {
    src: '/src/assets/images/treatment_masker_spirulina_1798099508151.jpg',
    title: 'Masker Spirulina Alami',
    meta: 'Botanical Mask Care',
  },
  {
    src: '/src/assets/images/treatment_cleansing_peeling_1798099509556.jpg',
    title: 'Double Cleansing & Peeling',
    meta: 'Gentle Skin Prep',
  },
  {
    src: '/src/assets/images/treatment_massage_kepala_1798099511496.jpg',
    title: 'Suasana Homecare Tenang',
    meta: 'Scalp & Relaxation Setup',
  },
];

const DEMO_TESTIMONIALS = [
  {
    id: 'test-1',
    name: 'Alya N. (Data DEMO)',
    area: 'Nglegok',
    service: 'Paket Soft Opening',
    quote:
      'Contoh ulasan pelanggan: sangat nyaman karena terapis datang tepat waktu ke rumah dan rangkaian perawatannya terasa menenangkan.',
  },
  {
    id: 'test-2',
    name: 'Dina R. (Data DEMO)',
    area: 'Talun',
    service: 'Paket Low Budget Lengkap',
    quote:
      'Contoh ulasan pelanggan: suka sekali bisa cek perkiraan ongkir langsung sebelum booking, plus tambahan massage kepala membuat lebih rileks.',
  },
  {
    id: 'test-3',
    name: 'Sinta W. (Data DEMO)',
    area: 'Garum',
    service: 'V Shape & Totok Wajah',
    quote:
      'Contoh ulasan pelanggan: proses pemesanan mudah lewat HP dan kode referral dari teman langsung memotong biaya perawatan.',
  },
];

export function HomeView({
  treatments,
  settings,
  onNavigate,
  onSelectTreatmentToBook,
  onOpenTreatmentDetail,
}: HomeViewProps) {
  const featuredSingles = treatments
    .filter((t) => t.featured && t.category === 'single')
    .slice(0, 3);
  const softOpening = treatments.find((t) => t.slug === 'paket-soft-opening') || treatments.find((t) => t.isPromo);
  const lowBudget = treatments.find((t) => t.slug === 'paket-low-budget');
  const newPromoPackages = ['paket-v-shape', 'paket-massage-kepala', 'paket-treatment-nail-art']
    .map((slug) => treatments.find((t) => t.slug === slug))
    .filter((t): t is Treatment => Boolean(t));

  return (
    <div className="editorial-fade-in">
      {/* HERO SECTION — Balanced 2-Column Editorial Split */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-7 py-2">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Beauty Treatment · Homecare Service
            </p>
            <h1 className="font-serif text-[clamp(2.75rem,5vw,4.5rem)] leading-[1.03] font-medium text-[#4B2B1E] tracking-[-0.015em]">
              Your Beauty, <br />
              <span className="italic text-[#B6382B]">Our Care</span>
            </h1>
            <p className="text-[16px] leading-[1.7] text-[#4B2B1E]/80 max-w-lg">
              Perawatan wajah dan relaksasi alami dengan sentuhan lembut yang dapat Anda nikmati
              langsung di kenyamanan rumah. Melayani reservasi area Blitar dan sekitarnya.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Book Homecare</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('treatments')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#4B2B1E] border border-[#4B2B1E]/25 hover:border-[#4B2B1E] rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Explore Treatment</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#D8B84E]/40 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#765546]">
              <span>V Shape Rp75.000</span>
              <span aria-hidden="true">·</span>
              <span>Massage Kepala Rp100.000</span>
              <span aria-hidden="true">·</span>
              <span>Treatment &amp; Nail Art Rp150.000</span>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[520px]">
            <div className="w-full h-full rounded-[28px] overflow-hidden bg-[#F4E1D1] shadow-[0_24px_60px_-28px_rgba(75,43,30,0.35)]">
              <SafeImage
                src={HERO_IMAGE_URL}
                alt="Meja persiapan perawatan wajah alami MADA TREATMENT dengan mangkuk masker keramik dan handuk hangat"
                className="w-full h-full object-cover object-[76%_center]"
                fallbackLabel="MADA TREATMENT"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column editorial highlight row */}
        <div className="mt-14 pt-8 border-t border-[#D8B84E]/40 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">7</p>
            <p className="mt-1 text-sm text-[#765546]">Layanan satuan pilihan</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">50K</p>
            <p className="mt-1 text-sm text-[#765546]">Harga spesial Soft Opening</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">0–10 km</p>
            <p className="mt-1 text-sm text-[#765546]">Jangkauan homecare (DEMO)</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">100%</p>
            <p className="mt-1 text-sm text-[#765546]">Transparansi ongkir &amp; referral</p>
          </div>
        </div>
      </section>

      {/* FEATURED TREATMENTS — 3-Column Editorial Grid */}
      <section className="bg-white py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
                Featured Rituals
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
                Perawatan Pilihan untuk Kesegaran Harian
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('treatments')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#B6382B] hover:text-[#962C21] cursor-pointer whitespace-nowrap"
            >
              <span>Lihat semua layanan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredSingles.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col bg-[#FFF8F1] rounded-2xl overflow-hidden border border-[#4B2B1E]/8 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F4E1D1]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    fallbackLabel={item.name}
                  />
                </div>
                <div className="flex flex-col flex-1 p-6">
                  <div className="flex items-center gap-2 text-xs text-[#765546]">
                    <span>{item.durationMinutes} menit</span>
                    {item.isDemoPrice && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Harga DEMO</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-[#4B2B1E]">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#4B2B1E]/75 leading-relaxed line-clamp-3 flex-1">
                    {item.shortDesc}
                  </p>
                  <div className="mt-6 pt-4 border-t border-[#D8B84E]/35 flex items-center justify-between gap-3">
                    <span className="font-mono text-base font-medium text-[#4B2B1E] tabular-nums">
                      {formatRupiah(item.price)}
                    </span>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => onOpenTreatmentDetail(item)}
                        className="text-[#765546] hover:text-[#4B2B1E] cursor-pointer"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTreatmentToBook(item)}
                        className="text-[#B6382B] hover:text-[#962C21] cursor-pointer"
                      >
                        Booking
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PROMO UNGGULAN — Soft Opening & Low Budget */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-20 lg:py-24">
        <div className="max-w-xl mb-12">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
            Promo Unggulan
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
            Paket Terlengkap dengan Harga Bersahabat
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {softOpening && (
            <div className="flex flex-col justify-between bg-[#4B2B1E] text-[#FFF0E3] rounded-3xl p-8 sm:p-10">
              <div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#DDA878]">
                  {softOpening.promoLabel || 'Promo Soft Opening'}
                </p>
                <h3 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-[#FFF0E3]">
                  {softOpening.name}
                </h3>
                <p className="mt-3 text-sm text-[#FFF0E3]/80 leading-relaxed max-w-md">
                  {softOpening.shortDesc}
                </p>
                {softOpening.includes && (
                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#FFF0E3]/90">
                    {softOpening.includes.map((inc) => (
                      <li key={inc} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D8B84E] shrink-0" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="mt-8 pt-6 border-t border-[#D8B84E]/30 flex flex-wrap items-end justify-between gap-4">
                <div>
                  {softOpening.originalPrice && (
                    <span className="block text-xs line-through text-[#FFF0E3]/50 font-mono tabular-nums">
                      {formatRupiah(softOpening.originalPrice)}
                    </span>
                  )}
                  <span className="font-mono text-2xl sm:text-3xl font-medium text-[#DDA878] tabular-nums">
                    {formatRupiah(softOpening.price)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTreatmentToBook(softOpening)}
                  className="px-6 py-3 text-xs font-semibold text-[#4B2B1E] bg-[#FFF0E3] hover:bg-white rounded-full transition-colors cursor-pointer whitespace-nowrap"
                >
                  Pesan Promo Ini
                </button>
              </div>
            </div>
          )}

          {lowBudget && (
            <div className="flex flex-col justify-between bg-[#FFF8F1] border border-[#D8B84E]/45 rounded-3xl p-8 sm:p-10">
              <div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#B6382B]">
                  {lowBudget.promoLabel || 'Paket Favorit'}
                </p>
                <h3 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
                  {lowBudget.name}
                </h3>
                <p className="mt-3 text-sm text-[#4B2B1E]/75 leading-relaxed max-w-md">
                  {lowBudget.shortDesc}
                </p>
                {lowBudget.includes && (
                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#4B2B1E]/85">
                    {lowBudget.includes.map((inc) => (
                      <li key={inc} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B6382B]/70 shrink-0" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="mt-8 pt-6 border-t border-[#D8B84E]/40 flex flex-wrap items-end justify-between gap-4">
                <div>
                  {lowBudget.originalPrice && (
                    <span className="block text-xs line-through text-[#765546] font-mono tabular-nums">
                      {formatRupiah(lowBudget.originalPrice)}
                    </span>
                  )}
                  <span className="font-mono text-2xl sm:text-3xl font-medium text-[#4B2B1E] tabular-nums">
                    {formatRupiah(lowBudget.price)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTreatmentToBook(lowBudget)}
                  className="px-6 py-3 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                >
                  Booking Paket 100K
                </button>
              </div>
            </div>
          )}
        </div>

        {newPromoPackages.length > 0 && (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {newPromoPackages.map((pkg) => (
              <article
                key={pkg.id}
                className="flex flex-col bg-white rounded-3xl overflow-hidden border border-[#D8B84E]/45 hover:border-[#B6382B]/40 transition-colors"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F4E1D1]">
                  <SafeImage
                    src={pkg.imageUrl}
                    alt={pkg.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    fallbackLabel={pkg.name}
                  />
                </div>
                <div className="flex flex-col flex-1 p-6">
                  <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#B6382B]">
                    {pkg.promoLabel || 'Paket Promo'}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-[#4B2B1E]">
                    {pkg.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#4B2B1E]/75 leading-relaxed flex-1">
                    {pkg.shortDesc}
                  </p>
                  <div className="mt-6 pt-4 border-t border-[#D8B84E]/35 flex items-end justify-between gap-3">
                    <div>
                      {pkg.originalPrice && (
                        <span className="block text-xs line-through text-[#765546] font-mono tabular-nums">
                          {formatRupiah(pkg.originalPrice)}
                        </span>
                      )}
                      <span className="font-mono text-xl font-semibold text-[#4B2B1E] tabular-nums">
                        {formatRupiah(pkg.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTreatmentToBook(pkg)}
                      className="px-5 py-2.5 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Pesan Paket
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* WHY CHOOSE MADA TREATMENT */}
      <section className="bg-white py-20 lg:py-24 border-y border-[#D8B84E]/25">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
                Mengapa MADA TREATMENT
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
                Hangat, Rapi, dan Transparan dari Awal
              </h2>
              <p className="text-sm text-[#4B2B1E]/75 leading-relaxed pt-2">
                Kami merancang pengalaman perawatan agar terasa sederhana sejak Anda memilih layanan
                hingga terapis tiba di rumah Anda.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Home className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Kenyamanan Homecare
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Hemat waktu perjalanan dan nikmati sesi perawatan wajah maupun pijat kepala dalam
                  suasana rumah yang akrab dan privat.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <MapPin className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Ongkir Berbasis Rute
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Hitung jarak tempuh kendaraan dari titik layanan ke rumah Anda secara terbuka
                  sebelum mengonfirmasi jadwal.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Clock className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Penjadwalan Teratur
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Slot waktu tervalidasi otomatis agar tidak bertabrakan dan dikonfirmasi kembali
                  melalui WhatsApp resmi area layanan.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Shield className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Pendekatan Aman &amp; Jujur
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Perawatan kecantikan dan relaksasi harian tanpa klaim berlebihan, dengan rincian
                  harga dan diskon referral yang jelas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-20 lg:py-24">
        <div className="flex items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Galeri Editorial
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Nuansa Tenang dalam Setiap Sesi
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GALLERY_ITEMS.map((g) => (
            <figure key={g.title} className="space-y-3">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F4E1D1]">
                <SafeImage
                  src={g.src}
                  alt={g.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                  fallbackLabel={g.title}
                />
              </div>
              <figcaption>
                <p className="font-serif text-lg font-medium text-[#4B2B1E]">{g.title}</p>
                <p className="text-xs text-[#765546]">{g.meta}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* NAIL ART GALLERY */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pb-20 lg:pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
              Nail Art Portfolio
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Hasil Karya Nail Art MADA TREATMENT
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              const nailPkg = treatments.find((t) => t.slug === 'paket-treatment-nail-art');
              if (nailPkg) {
                onSelectTreatmentToBook(nailPkg);
              } else {
                onNavigate('booking');
              }
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#B6382B] hover:text-[#962C21] cursor-pointer whitespace-nowrap"
          >
            <span>Pesan Paket Treatment &amp; Nail Art (150K)</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {NAIL_ART_GALLERY.map((item) => (
            <figure key={item.id} className="space-y-3">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#F4E1D1] border border-[#4B2B1E]/8">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                  fallbackLabel={item.title}
                />
              </div>
              <figcaption>
                <p className="font-serif text-lg font-medium text-[#4B2B1E]">{item.title}</p>
                <p className="text-xs text-[#765546]">{item.meta}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS (Labeled DEMO) */}
      <section className="bg-[#F8EAE0] py-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Testimoni Pelanggan · Data DEMO
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Contoh Pengalaman Layanan Homecare
            </h2>
            <p className="mt-2 text-xs text-[#765546]">
              Catatan: Ulasan di bawah adalah teks contoh sementara (DEMO) hingga testimoni resmi
              dari pelanggan MADA TREATMENT tersedia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {DEMO_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between pt-6 border-t border-[#D8B84E]/55"
              >
                <p className="font-serif text-xl italic leading-relaxed text-[#4B2B1E]">
                  “{t.quote}”
                </p>
                <footer className="mt-6 text-xs text-[#765546]">
                  <span className="font-semibold text-[#4B2B1E]">{t.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{t.area}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{t.service}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
