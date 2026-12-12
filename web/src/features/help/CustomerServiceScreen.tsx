import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, Mail, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { AUTH_ASSETS } from '../../lib/assets';
import { quick, smooth, spring, tap } from '../../lib/motion';

export interface CustomerServiceScreenProps {
  branchName?: string;
  branchWhatsapp?: string;
  onClose: () => void;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'cara-belanja',
    question: 'Bagaimana cara memilih Pesan Antar atau Ambil di Toko?',
    answer:
      'Ketuk bilah Cara Belanja di bagian atas Beranda. Anda dapat memilih Pesan Antar ke alamat tersimpan atau Ambil di Toko pada gerai Fresh Swalayan terdekat tanpa biaya tambahan.',
  },
  {
    id: 'garansi-segar',
    question: 'Bagaimana ketentuan Garansi Segar 100%?',
    answer:
      'Seluruh buah, sayur, daging, dan produk dingin dipilih langsung oleh staf gerai. Jika ada produk segar yang kurang prima saat diterima, hubungi WhatsApp Layanan di hari yang sama untuk penggantian produk baru.',
  },
  {
    id: 'poin-voucher',
    question: 'Bagaimana cara memakai Fresh Poin dan Voucher Kasir?',
    answer:
      'Fresh Poin terkumpul otomatis setiap transaksi (termasuk promo 2x Poin Akhir Pekan minimal Rp 50.000). Anda dapat menukar poin di menu Fresh Poin atau menunjukkan QR Kartu Member di kasir toko.',
  },
  {
    id: 'lupa-sandi',
    question: 'Apa yang harus dilakukan jika lupa kata sandi atau ganti nomor?',
    answer:
      'Hubungi WhatsApp Layanan Fresh di bawah dengan menyebutkan nama lengkap dan kode member (FG...) agar tim kami membantu verifikasi serta pengaturan ulang kata sandi akun Anda.',
  },
  {
    id: 'pembatalan',
    question: 'Apakah pesanan online dapat dibatalkan?',
    answer:
      'Pesanan yang masih berstatus Menunggu Konfirmasi atau Dikonfirmasi dapat dibatalkan langsung dari halaman Rincian Pesanan. Stok, voucher, dan Fresh Poin yang terpakai akan dikembalikan otomatis.',
  },
];

export default function CustomerServiceScreen({
  branchName = 'Fresh Swalayan',
  branchWhatsapp = '0852-8368-5588',
  onClose,
}: CustomerServiceScreenProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const cleanDigits = branchWhatsapp.replace(/\D/g, '');
  const waNumber = cleanDigits.startsWith('0') ? `62${cleanDigits.slice(1)}` : cleanDigits;
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Halo Layanan Pelanggan ${branchName}, saya membutuhkan bantuan terkait aplikasi Fresh Swalayan.`,
  )}`;

  return (
    <motion.div
      className="cb-screen fcs-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cs-screen-title"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={spring}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button type="button" className="cb-close-btn" onClick={onClose} aria-label="Kembali">
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="cs-screen-title" className="cb-header-title">
            Layanan Pelanggan
          </h1>
        </div>
      </header>

      <div className="cb-body fcs-body">
        <div className="cb-container fcs-container">
          {/* Kartu Pembuka */}
          <section className="fcs-hero-card" aria-label="Sambutan Layanan Pelanggan">
            <img
              src={AUTH_ASSETS.welcomeStaffGreeting}
              alt="Staf Layanan Pelanggan Fresh Swalayan"
              width={640}
              height={360}
              loading="eager"
              decoding="async"
              className="fcs-hero-img"
            />
            <div className="fcs-hero-copy">
              <span className="fcs-hero-badge">Layanan Resmi {branchName}</span>
              <h2>Kami siap membantu belanja Anda setiap hari</h2>
              <p>
                Jam operasional layanan pelanggan setiap hari pukul 07.00–22.00 WIB untuk bantuan
                pesanan, akun member, dan garansi kesegaran produk.
              </p>
            </div>
          </section>

          {/* Daftar FAQ */}
          <section className="fcs-section" aria-label="Pertanyaan yang sering diajukan">
            <div className="fcs-section-head">
              <h3>Pertanyaan populer (FAQ)</h3>
              <span>Ketuk topik untuk melihat panduan</span>
            </div>

            <div className="fcs-faq-list">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <article key={item.id} className={`fcs-faq-item${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="fcs-faq-q"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFaqId((current) => (current === item.id ? null : item.id))
                      }
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        size={17}
                        strokeWidth={1.75}
                        className={`fcs-faq-chev${isOpen ? ' is-open' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          key="answer"
                          className="fcs-faq-a"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={smooth}
                        >
                          <p>{item.answer}</p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Daftar Kontak */}
          <section className="fcs-section" aria-label="Saluran kontak langsung">
            <div className="fcs-section-head">
              <h3>Hubungi tim kami</h3>
              <span>Respons cepat selama jam operasional gerai</span>
            </div>

            <div className="fcs-contact-list">
              <div className="fcs-contact-row">
                <span className="fcs-contact-ico fcs-contact-ico--wa" aria-hidden="true">
                  <MessageCircle size={19} strokeWidth={1.75} />
                </span>
                <div className="fcs-contact-copy">
                  <strong>WhatsApp Layanan</strong>
                  <span className="tabular-num">{branchWhatsapp}</span>
                  <small>Chat langsung dengan tim layanan {branchName}</small>
                </div>
                <motion.a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fcs-contact-cta"
                  whileTap={tap}
                  transition={quick}
                >
                  Hubungi
                </motion.a>
              </div>

              <div className="fcs-contact-row">
                <span className="fcs-contact-ico" aria-hidden="true">
                  <Mail size={19} strokeWidth={1.75} />
                </span>
                <div className="fcs-contact-copy">
                  <strong>Email Resmi</strong>
                  <span>layanan@freshswalayan.co.id</span>
                  <small>Sertakan nomor pesanan atau kode member Anda</small>
                </div>
                <a
                  href="mailto:layanan@freshswalayan.co.id?subject=Bantuan%20Pelanggan%20Fresh%20Swalayan"
                  className="fcs-contact-cta"
                >
                  Kirim
                </a>
              </div>

              <div className="fcs-contact-row">
                <span className="fcs-contact-ico" aria-hidden="true">
                  <Sparkles size={19} strokeWidth={1.75} />
                </span>
                <div className="fcs-contact-copy">
                  <strong>Media Sosial</strong>
                  <span>@fresh_swalayan_ig</span>
                  <small>Informasi katalog promo mingguan &amp; kegiatan gerai</small>
                </div>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fcs-contact-cta"
                >
                  Buka
                </a>
              </div>
            </div>
          </section>

          {/* Blok Pengaduan Konsumen */}
          <section className="fcs-pengaduan-card" aria-label="Layanan Pengaduan Konsumen">
            <div className="fcs-pengaduan-head">
              <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
              <strong>Layanan Pengaduan Konsumen</strong>
            </div>
            <p>
              Direktorat Jenderal Perlindungan Konsumen dan Tertib Niaga (Ditjen PKTN), Kementerian
              Perdagangan Republik Indonesia.
            </p>
            <p className="tabular-num">
              WhatsApp Pengaduan Ditjen PKTN: <strong>0853-1111-1010</strong>
            </p>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
