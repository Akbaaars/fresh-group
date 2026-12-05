import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Percent, Ticket } from 'lucide-react';
import type { Branch } from '../data/seed';
import { HERO_IMAGE } from '../data/seed';
import { money } from '../lib/format';
import { quick, tap } from '../lib/motion';

export type PromoSlideTarget = 'special' | 'tebus' | 'voucher';

interface PromoHeroCarouselProps {
  branch: Branch;
  promoCount: number;
  maxDiscount: number;
  voucherCount: number;
  onSelectTab: (tab: PromoSlideTarget) => void;
}

export default function PromoHeroCarousel({
  branch,
  promoCount,
  maxDiscount,
  voucherCount,
  onSelectTab,
}: PromoHeroCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'start' });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const slides: Array<{
    id: PromoSlideTarget;
    eyebrow: string;
    title: string;
    description: string;
    cta: string;
    tone: 'fresh' | 'brand' | 'promo';
    Icon: typeof Percent;
  }> = [
    {
      id: 'special',
      eyebrow: `Cabang ${branch.name}`,
      title: `Harga spesial hingga -${maxDiscount}%`,
      description: `${promoCount} pilihan produk kebutuhan harian sedang turun harga di cabang aktif Anda.`,
      cta: 'Lihat produk promo',
      tone: 'promo',
      Icon: Percent,
    },
    {
      id: 'tebus',
      eyebrow: 'Program Kasir & Member',
      title: 'Tebus Murah belanja harian',
      description: `Belanja minimal ${money(branch.tebusMin)} di ${branch.name} untuk membuka harga tebus khusus member.`,
      cta: 'Cek syarat Tebus Murah',
      tone: 'brand',
      Icon: Gift,
    },
    {
      id: 'voucher',
      eyebrow: 'Dompet Voucher Akun',
      title: `${voucherCount} kode voucher siap pakai`,
      description: `Nikmati potongan langsung atau subsidi ongkir mulai belanja ${money(branch.freeShip)}.`,
      cta: 'Buka daftar voucher',
      tone: 'fresh',
      Icon: Ticket,
    },
  ];

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('init', onSelect);
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('init', onSelect);
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <section className="promo-carousel" aria-label="Sorotan promo cabang">
      <div className="promo-carousel-viewport" ref={emblaRef}>
        <div className="promo-carousel-track">
          {slides.map(({ id, eyebrow, title, description, cta, tone, Icon }) => (
            <div className="promo-carousel-slide" key={id}>
              <div
                className={`promo-hero-banner is-${tone}${tone === 'brand' ? ' is-foil-shimmer' : ''}`}
              >
                <div className="promo-hero-copy">
                  <span className="promo-hero-eyebrow">
                    <Icon size={12} strokeWidth={1.75} aria-hidden="true" />
                    <span>{eyebrow}</span>
                  </span>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  <motion.button
                    className="promo-hero-cta"
                    type="button"
                    onClick={() => onSelectTab(id)}
                    whileTap={tap}
                    transition={quick}
                  >
                    <span>{cta}</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </motion.button>
                </div>
                <div className="promo-hero-thumb" aria-hidden="true">
                  <img src={HERO_IMAGE} alt="" width={600} height={400} decoding="async" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="promo-carousel-controls">
        <div className="promo-carousel-dots" role="tablist" aria-label="Pilih sorotan promo">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={selectedIndex === index}
              aria-label={`Sorotan ${index + 1}: ${slide.title}`}
              className={`promo-carousel-dot${selectedIndex === index ? ' is-active' : ''}`}
              onClick={() => emblaApi?.scrollTo(index)}
            />
          ))}
        </div>
        <div className="promo-carousel-arrows">
          <motion.button
            type="button"
            className="promo-carousel-arrow"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Sorotan sebelumnya"
            whileTap={tap}
            transition={quick}
          >
            <ChevronLeft size={15} strokeWidth={1.75} aria-hidden="true" />
          </motion.button>
          <motion.button
            type="button"
            className="promo-carousel-arrow"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Sorotan berikutnya"
            whileTap={tap}
            transition={quick}
          >
            <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
