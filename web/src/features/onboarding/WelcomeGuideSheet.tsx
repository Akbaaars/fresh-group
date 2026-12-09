import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, MapPin, QrCode, Tag, X } from 'lucide-react';
import { AUTH_ASSETS } from '../../lib/assets';
import { quick, spring, tap } from '../../lib/motion';
import { markWelcomeGuideSeen, type TourStepId } from './welcomeSeen';

interface WelcomeGuideSheetProps {
  memberName?: string;
  onClose: () => void;
  onHighlightSection?: (stepId: TourStepId | null) => void;
}

interface TourStep {
  id: TourStepId;
  badge: string;
  title: string;
  description: string;
  positionClass: string;
  Icon: typeof MapPin;
}

const FIRST_TOUR_STEP: TourStep = {
  id: 'header',
  badge: '1 dari 3',
  title: 'Pilih Gerai dan Cara Belanja',
  description:
    'Ketuk lokasi di bagian atas Beranda untuk memilih Pesan Antar ke alamat rumah atau Ambil di Toko terdekat.',
  positionClass: 'wguide-tour-card--top',
  Icon: MapPin,
};

const TOUR_STEPS: readonly TourStep[] = [
  FIRST_TOUR_STEP,
  {
    id: 'loyalty',
    badge: '2 dari 3',
    title: 'Kartu Member dan Fresh Poin',
    description:
      'Lihat saldo Fresh Poin, jumlah voucher, misi stempel, serta tunjukkan QR Member saat berbelanja di kasir toko.',
    positionClass: 'wguide-tour-card--mid',
    Icon: QrCode,
  },
  {
    id: 'promo',
    badge: '3 dari 3',
    title: 'Tab Promo dan Tebus Murah',
    description:
      'Buka menu Promo di navigasi bawah untuk menikmati potongan harga cabang aktif dan menukar voucher belanja.',
    positionClass: 'wguide-tour-card--bottom',
    Icon: Tag,
  },
];

export default function WelcomeGuideSheet({
  memberName,
  onClose,
  onHighlightSection,
}: WelcomeGuideSheetProps) {
  const [phase, setPhase] = useState<'sheet' | 'tour'>('sheet');
  const [stepIdx, setStepIdx] = useState(0);

  const finishAndClose = () => {
    markWelcomeGuideSeen();
    onHighlightSection?.(null);
    onClose();
  };

  useEffect(() => {
    if (phase === 'tour') {
      const current = TOUR_STEPS[stepIdx];
      onHighlightSection?.(current ? current.id : null);
    } else {
      onHighlightSection?.(null);
    }
    return () => {
      onHighlightSection?.(null);
    };
  }, [phase, stepIdx, onHighlightSection]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        markWelcomeGuideSeen();
        onHighlightSection?.(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onHighlightSection]);

  const currentStep: TourStep = TOUR_STEPS[stepIdx] ?? FIRST_TOUR_STEP;
  const isLastStep = stepIdx >= TOUR_STEPS.length - 1;
  const StepIcon = currentStep.Icon;

  return (
    <div
      className="wguide-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby={phase === 'sheet' ? 'wguide-sheet-title' : 'wguide-tour-title'}
    >
      <button
        type="button"
        className="wguide-scrim"
        onClick={finishAndClose}
        aria-label="Tutup panduan selamat datang"
      />

      <AnimatePresence mode="wait">
        {phase === 'sheet' ? (
          <motion.div
            key="welcome-sheet"
            className="wguide-sheet"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 32, opacity: 0 }}
            transition={spring}
          >
            <span className="authw-sheet-handle" aria-hidden="true" />
            <div className="wguide-media">
              <img
                src={AUTH_ASSETS.welcomeStaffGreeting}
                alt="Staf Fresh Swalayan menyambut Anda"
                width={640}
                height={360}
                loading="lazy"
                decoding="async"
                className="wguide-img"
              />
            </div>

            <div className="wguide-copy">
              <h2 id="wguide-sheet-title">
                {memberName
                  ? `Selamat datang di Fresh Swalayan, ${memberName}`
                  : 'Selamat datang di Fresh Swalayan'}
              </h2>
              <p>
                Belanja kebutuhan harian segar langsung dari gerai terdekat, kumpulkan Fresh Poin,
                dan klaim promo cabang dalam satu akun member.
              </p>
            </div>

            <div className="wguide-actions">
              <button type="button" className="wguide-btn-secondary" onClick={finishAndClose}>
                Nanti
              </button>
              <motion.button
                type="button"
                className="wguide-btn-primary"
                onClick={() => {
                  setStepIdx(0);
                  setPhase('tour');
                }}
                whileTap={tap}
                transition={quick}
              >
                <span>Mulai Tur</span>
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`tour-${currentStep.id}`}
            className={`wguide-tour-card ${currentStep.positionClass}`}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={spring}
          >
            <div className="wguide-tour-head">
              <span className="wguide-tour-step tabular-num">{currentStep.badge}</span>
              <button
                type="button"
                className="wguide-tour-close"
                onClick={finishAndClose}
                aria-label="Lewati tur"
              >
                <X size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="wguide-tour-body">
              <span className="wguide-tour-ico" aria-hidden="true">
                <StepIcon size={20} strokeWidth={1.75} />
              </span>
              <div>
                <h2 id="wguide-tour-title">{currentStep.title}</h2>
                <p>{currentStep.description}</p>
              </div>
            </div>

            <div className="wguide-tour-foot">
              <div className="wguide-tour-dots" aria-hidden="true">
                {TOUR_STEPS.map((item, idx) => (
                  <span
                    key={item.id}
                    className={`wguide-tour-dot${idx === stepIdx ? ' is-active' : ''}`}
                  />
                ))}
              </div>

              <div className="wguide-tour-btns">
                <button type="button" className="wguide-tour-skip" onClick={finishAndClose}>
                  Lewati
                </button>
                <motion.button
                  type="button"
                  className="wguide-tour-next"
                  onClick={() => {
                    if (isLastStep) {
                      finishAndClose();
                    } else {
                      setStepIdx((prev) => prev + 1);
                    }
                  }}
                  whileTap={tap}
                  transition={quick}
                >
                  {isLastStep ? 'Selesai' : 'Berikutnya'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
