import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  MessageCircle,
  RotateCcw,
  ScanBarcode,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { LOGO_IMAGE } from '../../data/seed';
import {
  apiErrorMessage,
  checkAuthAccount,
  loginWithPassword,
  registerMember,
} from '../../lib/api';
import { AUTH_ASSETS } from '../../lib/assets';
import { quick, spring, tap } from '../../lib/motion';
import { displayMemberName, memberFromProfile, type Session } from '../../lib/session';
import NearbyStoresScreen from '../branch-selector/NearbyStoresScreen';
import CustomerServiceScreen from '../help/CustomerServiceScreen';
import GuestPromoScreen from './GuestPromoScreen';

export interface AuthWelcomeFlowProps {
  notice?: string | null;
  activeBranchName?: string;
  activeBranchWhatsapp?: string;
  onSuccess: (session: Session, isFirstAuth?: boolean) => void;
  onSkipGuest?: () => void;
}

type AuthStep = 'welcome' | 'login' | 'register';
type GuestOverlay = 'promo' | 'stores' | 'help' | null;

const LAST_MEMBER_STORAGE_KEY = 'fresh_last_member';

interface SavedLastMember {
  firstName: string;
  maskedIdentifier: string;
  identifier: string;
}

function readSavedLastMember(): SavedLastMember | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_MEMBER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLastMember>;
    if (
      typeof parsed.firstName === 'string' &&
      parsed.firstName.trim().length > 0 &&
      typeof parsed.maskedIdentifier === 'string' &&
      parsed.maskedIdentifier.trim().length > 0 &&
      typeof parsed.identifier === 'string' &&
      parsed.identifier.trim().length > 0
    ) {
      return {
        firstName: parsed.firstName.trim(),
        maskedIdentifier: parsed.maskedIdentifier.trim(),
        identifier: parsed.identifier.trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeSavedLastMember(entry: SavedLastMember): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_MEMBER_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota issues
  }
}

function clearSavedLastMember(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LAST_MEMBER_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

const ONBOARDING_SLIDES = [
  {
    id: 'delivery',
    image: AUTH_ASSETS.heroDelivery,
    title: 'Pengantaran instan, bebas ongkir',
    subtitle: 'Belanja kebutuhan harian praktis langsung dari gerai Fresh terdekat',
    highPriority: true,
  },
  {
    id: 'basket',
    image: AUTH_ASSETS.heroBasket,
    title: 'Kebutuhan pokok segar setiap hari',
    subtitle: 'Harga jujur sama seperti di rak toko dengan promo mingguan',
    highPriority: false,
  },
  {
    id: 'rewards',
    image: AUTH_ASSETS.heroRewards,
    title: 'Kumpulkan Fresh Poin & voucher',
    subtitle: 'Satu kode member aktif untuk belanja di aplikasi maupun kasir toko',
    highPriority: false,
  },
] as const;

const MEMBER_CODE_PATTERN = /^FG[A-Z0-9-]{4,18}$/i;

function normalizeIndonesianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  if (/^08\d{8,11}$/.test(local)) return local;
  return null;
}

function isValidIdentifier(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return Boolean(normalizeIndonesianPhone(trimmed)) || MEMBER_CODE_PATTERN.test(trimmed);
}

function maskIdentifierDisplay(raw: string): string {
  const trimmed = raw.trim();
  const normalizedPhone = normalizeIndonesianPhone(trimmed);
  if (normalizedPhone) {
    return `${normalizedPhone.slice(0, 4)}-****-${normalizedPhone.slice(-4)}`;
  }
  return trimmed.toUpperCase();
}

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  phoneNumber: z
    .string()
    .trim()
    .refine((value) => Boolean(normalizeIndonesianPhone(value)), {
      message: 'Masukkan nomor WhatsApp Indonesia yang valid.',
    }),
  password: z
    .string()
    .min(6, 'Kata sandi minimal 6 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
});

export default function AuthWelcomeFlow({
  notice,
  activeBranchName = 'Fresh Swalayan',
  activeBranchWhatsapp = '0852-8368-5588',
  onSuccess,
  onSkipGuest,
}: AuthWelcomeFlowProps) {
  const prefersReducedMotion = useReducedMotion();

  const [savedMember, setSavedMember] = useState<SavedLastMember | null>(() =>
    readSavedLastMember(),
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [step, setStep] = useState<AuthStep>('welcome');
  const [guestOverlay, setGuestOverlay] = useState<GuestOverlay>(null);

  // Onboarding carousel state
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const swipeStartXRef = useRef<number | null>(null);

  // Step 1 unified input
  const [identifier, setIdentifier] = useState('');
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [checkingIdentifier, setCheckingIdentifier] = useState(false);
  const [checkedMaskedId, setCheckedMaskedId] = useState<string | null>(null);
  const [checkedAccountVerified, setCheckedAccountVerified] = useState(false);

  // Unregistered bottom-sheet & unavailable check fallback sheet
  const [unregisteredOpen, setUnregisteredOpen] = useState(false);
  const [authChoiceOpen, setAuthChoiceOpen] = useState(false);
  const [authChoiceMessage, setAuthChoiceMessage] = useState<string | null>(null);

  // Support WhatsApp sheet & card scanner sheet
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportReason, setSupportReason] = useState<'general' | 'forgot'>('general');
  const [scanCardOpen, setScanCardOpen] = useState(false);
  const [scanCardDraft, setScanCardDraft] = useState('');

  // Login stage state (used by both Returning User mode and Step 2 login)
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginPasswordError, setLoginPasswordError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Register stage state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regServerError, setRegServerError] = useState<string | null>(null);
  const [regBusy, setRegBusy] = useState(false);

  useEffect(() => {
    if (step !== 'welcome' || autoPaused || prefersReducedMotion || guestOverlay) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % ONBOARDING_SLIDES.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [step, autoPaused, prefersReducedMotion, guestOverlay]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (resetConfirmOpen) {
        setResetConfirmOpen(false);
        return;
      }
      if (unregisteredOpen) {
        setUnregisteredOpen(false);
        return;
      }
      if (authChoiceOpen) {
        setAuthChoiceOpen(false);
        return;
      }
      if (supportOpen) {
        setSupportOpen(false);
        return;
      }
      if (scanCardOpen) {
        setScanCardOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetConfirmOpen, unregisteredOpen, authChoiceOpen, supportOpen, scanCardOpen]);

  const normalizedPhone = normalizeIndonesianPhone(identifier);
  const identifierReady = isValidIdentifier(identifier);

  const handleCarouselPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    setAutoPaused(true);
    swipeStartXRef.current = event.clientX;
  };

  const handleCarouselPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const startX = swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (startX === null) return;
    const deltaX = event.clientX - startX;
    if (Math.abs(deltaX) < 36) return;
    if (deltaX < 0) {
      setSlideIndex((prev) => (prev + 1) % ONBOARDING_SLIDES.length);
    } else {
      setSlideIndex((prev) => (prev - 1 + ONBOARDING_SLIDES.length) % ONBOARDING_SLIDES.length);
    }
  };

  const openLoginStep = (maskedId?: string, verified = true) => {
    setAuthChoiceOpen(false);
    setUnregisteredOpen(false);
    setCheckedAccountVerified(verified);
    setCheckedMaskedId(maskedId ?? maskIdentifierDisplay(identifier));
    setLoginPassword('');
    setLoginError(null);
    setLoginPasswordError(null);
    setStep('login');
  };

  const handleContinueIdentifier = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed) {
      setIdentifierError('Masukkan nomor WhatsApp atau nomor member Anda.');
      return;
    }
    if (!isValidIdentifier(trimmed)) {
      setIdentifierError('Gunakan nomor WhatsApp (08...) atau nomor member (FG-...).');
      return;
    }

    setIdentifierError(null);
    setCheckingIdentifier(true);
    const checkTarget = normalizedPhone ?? trimmed.toUpperCase();
    const checkResult = await checkAuthAccount(checkTarget);
    setCheckingIdentifier(false);

    if (checkResult.status === 'unregistered') {
      setCheckedMaskedId(checkResult.maskedIdentifier);
      setUnregisteredOpen(true);
      return;
    }

    if (checkResult.status === 'unavailable') {
      setCheckedMaskedId(maskIdentifierDisplay(trimmed));
      setAuthChoiceMessage(checkResult.message ?? null);
      setAuthChoiceOpen(true);
      return;
    }

    openLoginStep(checkResult.maskedIdentifier, true);
  };

  const openRegisterWithPhone = () => {
    setUnregisteredOpen(false);
    setAuthChoiceOpen(false);
    setRegPhone(normalizedPhone ?? '');
    setRegFullName('');
    setRegPassword('');
    setRegErrors({});
    setRegServerError(null);
    setStep('register');
  };

  const persistReturningMemberAndFinish = (
    result: Awaited<ReturnType<typeof loginWithPassword>>,
    usedIdentifier: string,
    isFirstAuth: boolean,
  ) => {
    const member = memberFromProfile(result.member);
    const firstName =
      displayMemberName(member.name).split(' ')[0]?.trim() || displayMemberName(member.name);
    const cleanId =
      normalizeIndonesianPhone(usedIdentifier) ??
      (member.phoneNumber ? normalizeIndonesianPhone(member.phoneNumber) : null) ??
      member.memberCode ??
      usedIdentifier.trim().toUpperCase();
    const masked =
      member.phoneMasked?.trim() || maskIdentifierDisplay(cleanId) || member.memberCode || cleanId;

    const saved: SavedLastMember = {
      firstName,
      maskedIdentifier: masked,
      identifier: cleanId,
    };
    writeSavedLastMember(saved);
    setSavedMember(saved);

    onSuccess(
      {
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member,
      },
      isFirstAuth,
    );
  };

  const handleLoginSubmit = async (event: FormEvent, returningTarget?: SavedLastMember) => {
    event.preventDefault();
    setLoginError(null);
    setLoginPasswordError(null);

    const rawIdentifier = returningTarget
      ? returningTarget.identifier
      : (normalizedPhone ?? identifier.trim().toUpperCase());

    if (!rawIdentifier) {
      setLoginError('Masukkan nomor WhatsApp atau kode member Anda.');
      return;
    }
    if (!loginPassword) {
      setLoginPasswordError('Kata sandi wajib diisi.');
      return;
    }

    setLoginBusy(true);
    try {
      const result = await loginWithPassword(rawIdentifier, loginPassword);
      persistReturningMemberAndFinish(result, rawIdentifier, !returningTarget);
    } catch (cause) {
      setLoginError(apiErrorMessage(cause));
      setLoginBusy(false);
    }
  };

  const handleConfirmResetLogin = () => {
    clearSavedLastMember();
    setSavedMember(null);
    setResetConfirmOpen(false);
    setLoginPassword('');
    setLoginError(null);
    setLoginPasswordError(null);
    setIdentifier('');
    setStep('welcome');
  };

  const handleRegisterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setRegServerError(null);

    const parsed = registerSchema.safeParse({
      fullName: regFullName,
      phoneNumber: regPhone,
      password: regPassword,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setRegErrors(nextErrors);
      return;
    }

    setRegErrors({});
    setRegBusy(true);
    try {
      const cleanPhone =
        normalizeIndonesianPhone(parsed.data.phoneNumber) ?? parsed.data.phoneNumber;
      const result = await registerMember(parsed.data.fullName, cleanPhone, parsed.data.password);
      persistReturningMemberAndFinish(result, cleanPhone, true);
    } catch (cause) {
      setRegServerError(apiErrorMessage(cause));
      setRegBusy(false);
    }
  };

  const activeSlide = ONBOARDING_SLIDES[slideIndex] ?? ONBOARDING_SLIDES[0];
  const whatsappCleanDigits = activeBranchWhatsapp.replace(/\D/g, '');
  const whatsappWaNumber = whatsappCleanDigits.startsWith('0')
    ? `62${whatsappCleanDigits.slice(1)}`
    : whatsappCleanDigits;
  const whatsappHelpUrl = `https://wa.me/${whatsappWaNumber}?text=${encodeURIComponent(
    supportReason === 'forgot'
      ? `Halo Layanan Fresh (${activeBranchName}), saya butuh bantuan atur ulang kata sandi akun member.`
      : `Halo Layanan Fresh (${activeBranchName}), saya butuh bantuan masuk atau daftar akun member.`,
  )}`;

  return (
    <div className="authw-root">
      {step === 'welcome' ? (
        <div className="authw-welcome-layout">
          {/* Panggung Hijau Atas */}
          <section className="authw-stage" aria-label="Pengenalan Fresh Swalayan">
            <header className="authw-topbar">
              <div className="authw-brand">
                <img
                  className="authw-brand-logo"
                  src={LOGO_IMAGE}
                  alt=""
                  width={32}
                  height={32}
                  decoding="async"
                />
                <span>Fresh Swalayan</span>
              </div>

              <div className="authw-guest-pills">
                <motion.button
                  type="button"
                  className="authw-pill-btn"
                  onClick={() => setGuestOverlay('promo')}
                  whileTap={tap}
                  transition={quick}
                >
                  <Tag size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Promo</span>
                </motion.button>
                <motion.button
                  type="button"
                  className="authw-pill-btn"
                  onClick={() => setGuestOverlay('stores')}
                  whileTap={tap}
                  transition={quick}
                >
                  <Store size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Gerai</span>
                </motion.button>
              </div>
            </header>

            <div
              className="authw-carousel"
              onPointerDown={handleCarouselPointerDown}
              onPointerUp={handleCarouselPointerUp}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`copy-${activeSlide.id}`}
                  className="authw-slide-copy"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                >
                  <h1 className="authw-slide-title">{activeSlide.title}</h1>
                  <p className="authw-slide-sub">{activeSlide.subtitle}</p>
                </motion.div>
              </AnimatePresence>

              <div className="authw-dots" role="tablist" aria-label="Pilih slide pengenalan">
                {ONBOARDING_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === slideIndex}
                    aria-label={`Slide ${idx + 1}: ${slide.title}`}
                    className={`authw-dot${idx === slideIndex ? ' is-active' : ''}`}
                    onClick={() => {
                      setAutoPaused(true);
                      setSlideIndex(idx);
                    }}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`media-${activeSlide.id}`}
                  className="authw-slide-media"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -18 }}
                  transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                >
                  <img
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    width={640}
                    height={360}
                    decoding="async"
                    loading="eager"
                    fetchPriority={activeSlide.highPriority ? 'high' : undefined}
                    className="authw-slide-img"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Lembar Putih Melengkung Bawah: Mode Returning User ATAU Langkah 1 */}
          <section className="authw-sheet" aria-label="Masuk atau daftar member">
            <div className="authw-sheet-inner">
              {savedMember ? (
                <>
                  <div className="authw-sheet-head">
                    <div>
                      <h2>Hai, {savedMember.firstName}</h2>
                      <p>Selamat datang kembali, langsung masuk ke Fresh Swalayan</p>
                    </div>
                    <img
                      src={AUTH_ASSETS.iconPadlock}
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                      className="authw-micro-icon"
                    />
                  </div>

                  {notice ? (
                    <p className="gate-notice" role="status">
                      {notice}
                    </p>
                  ) : null}

                  <div className="authw-saved-id-box" aria-label="Akun tersimpan">
                    <span className="authw-saved-id-lbl">ID Member / WhatsApp</span>
                    <strong className="mono tabular-num">{savedMember.maskedIdentifier}</strong>
                  </div>

                  <form
                    className="authw-form"
                    onSubmit={(event) => void handleLoginSubmit(event, savedMember)}
                    noValidate
                  >
                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-returning-password">Kata sandi</label>
                        <button
                          type="button"
                          className="authw-link-btn"
                          onClick={() => {
                            setSupportReason('forgot');
                            setSupportOpen(true);
                          }}
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="password-field">
                        <input
                          id="auth-returning-password"
                          className={`af-input password-input${loginPasswordError ? ' is-invalid' : ''}`}
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Masukkan kata sandi"
                          value={loginPassword}
                          onChange={(event) => {
                            setLoginPassword(event.target.value);
                            setLoginPasswordError(null);
                            setLoginError(null);
                          }}
                          aria-invalid={Boolean(loginPasswordError)}
                          disabled={loginBusy}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={
                            showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                          disabled={loginBusy}
                        >
                          {showLoginPassword ? (
                            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {loginPasswordError ? (
                        <p className="af-err" role="alert">
                          {loginPasswordError}
                        </p>
                      ) : null}
                    </div>

                    {loginError ? (
                      <div className="authw-err-box" role="alert">
                        <p>{loginError}</p>
                      </div>
                    ) : null}

                    <motion.button
                      type="submit"
                      className={`authw-primary-btn${loginPassword.length > 0 && !loginBusy ? ' is-ready' : ''}`}
                      disabled={loginBusy}
                      whileTap={loginBusy ? undefined : tap}
                      transition={quick}
                    >
                      {loginBusy ? 'Memproses masuk...' : 'Masuk'}
                    </motion.button>
                  </form>

                  <div className="authw-foot-links">
                    <div className="authw-returning-foot">
                      <p className="authw-help-line">
                        Ada kendala?{' '}
                        <button
                          type="button"
                          className="authw-link-btn"
                          onClick={() => setGuestOverlay('help')}
                        >
                          Layanan Fresh
                        </button>
                      </p>
                      <button
                        type="button"
                        className="authw-reset-btn"
                        onClick={() => setResetConfirmOpen(true)}
                      >
                        <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Reset Login</span>
                      </button>
                    </div>

                    {onSkipGuest ? (
                      <button type="button" className="authw-skip-btn" onClick={onSkipGuest}>
                        Lewati, lihat katalog dulu
                      </button>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <div className="authw-sheet-head">
                    <div>
                      <h2>Masuk atau Daftar</h2>
                      <p>Masukkan nomor WhatsApp atau nomor member Anda</p>
                    </div>
                    <img
                      src={AUTH_ASSETS.iconUserLock}
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                      className="authw-micro-icon"
                    />
                  </div>

                  {notice ? (
                    <p className="gate-notice" role="status">
                      {notice}
                    </p>
                  ) : null}

                  <form
                    className="authw-form"
                    onSubmit={(event) => void handleContinueIdentifier(event)}
                    noValidate
                  >
                    <div className="authw-input-wrap">
                      <label className="sr-only" htmlFor="auth-unified-identifier">
                        Nomor WhatsApp atau Nomor Member
                      </label>
                      <input
                        id="auth-unified-identifier"
                        className={`authw-input tabular-num${identifierError ? ' is-invalid' : ''}`}
                        type="text"
                        inputMode="text"
                        autoComplete="tel"
                        placeholder="Nomor WhatsApp atau Nomor Member"
                        value={identifier}
                        onChange={(event) => {
                          setIdentifier(event.target.value);
                          if (identifierError) setIdentifierError(null);
                        }}
                        aria-invalid={Boolean(identifierError)}
                        disabled={checkingIdentifier}
                      />
                      <button
                        type="button"
                        className="authw-scan-btn"
                        onClick={() => {
                          setScanCardDraft(identifier);
                          setScanCardOpen(true);
                        }}
                        aria-label="Pindai kartu member"
                      >
                        <ScanBarcode size={19} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>

                    {identifierError ? (
                      <p className="af-err" role="alert">
                        {identifierError}
                      </p>
                    ) : null}

                    <motion.button
                      type="submit"
                      className={`authw-primary-btn${identifierReady && !checkingIdentifier ? ' is-ready' : ''}`}
                      disabled={!identifierReady || checkingIdentifier}
                      whileTap={identifierReady && !checkingIdentifier ? tap : undefined}
                      transition={quick}
                    >
                      {checkingIdentifier ? 'Memeriksa akun...' : 'Lanjutkan'}
                    </motion.button>
                  </form>

                  <div className="authw-foot-links">
                    <p className="authw-help-line">
                      Ada kendala?{' '}
                      <button
                        type="button"
                        className="authw-link-btn"
                        onClick={() => setGuestOverlay('help')}
                      >
                        Hubungi Layanan Fresh
                      </button>
                    </p>

                    {onSkipGuest ? (
                      <button type="button" className="authw-skip-btn" onClick={onSkipGuest}>
                        Lewati, lihat katalog dulu
                      </button>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="authw-stage2-layout">
          {/* Header Fasad Gerai 3D Bersama (168px) */}
          <header className="authw-storefront-hero">
            <img
              src={AUTH_ASSETS.storefrontHeader}
              alt=""
              width={960}
              height={540}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="authw-storefront-img"
            />
            <div className="authw-storefront-scrim" aria-hidden="true" />
            <div className="authw-storefront-inner">
              <button
                type="button"
                className="authw-storefront-back"
                onClick={() => setStep('welcome')}
                aria-label="Kembali ke halaman awal"
              >
                <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <div className="authw-storefront-copy">
                <span className="authw-storefront-brand">Fresh Swalayan</span>
                <h1>{step === 'login' ? 'Selamat Datang' : 'Pendaftaran Member'}</h1>
              </div>
            </div>
          </header>

          {/* Lembar Putih Melengkung Mode Masuk / Daftar */}
          <main className="authw-stage2-sheet">
            <div className="authw-sheet-inner">
              {step === 'login' ? (
                <>
                  <div className="authw-sheet-head">
                    <div>
                      <h2>Masuk</h2>
                      <p className="authw-masked-id mono">
                        {checkedMaskedId ?? maskIdentifierDisplay(identifier)}
                      </p>
                    </div>
                    <img
                      src={AUTH_ASSETS.iconPadlock}
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                      className="authw-micro-icon"
                    />
                  </div>

                  <form
                    className="authw-form"
                    onSubmit={(event) => void handleLoginSubmit(event)}
                    noValidate
                  >
                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-login-password">Kata sandi</label>
                        <button
                          type="button"
                          className="authw-link-btn"
                          onClick={() => {
                            setSupportReason('forgot');
                            setSupportOpen(true);
                          }}
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="password-field">
                        <input
                          id="auth-login-password"
                          className={`af-input password-input${loginPasswordError ? ' is-invalid' : ''}`}
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Masukkan kata sandi"
                          value={loginPassword}
                          onChange={(event) => {
                            setLoginPassword(event.target.value);
                            setLoginPasswordError(null);
                            setLoginError(null);
                          }}
                          aria-invalid={Boolean(loginPasswordError)}
                          disabled={loginBusy}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={
                            showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                          disabled={loginBusy}
                        >
                          {showLoginPassword ? (
                            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {loginPasswordError ? (
                        <p className="af-err" role="alert">
                          {loginPasswordError}
                        </p>
                      ) : null}
                    </div>

                    {loginError ? (
                      <div className="authw-err-box" role="alert">
                        <p>{loginError}</p>
                        {!checkedAccountVerified ? (
                          <button
                            type="button"
                            className="authw-link-btn"
                            onClick={() => setUnregisteredOpen(true)}
                          >
                            Nomor belum terdaftar? Daftar sekarang
                          </button>
                        ) : null}
                      </div>
                    ) : null}

                    <motion.button
                      type="submit"
                      className={`authw-primary-btn${loginPassword.length > 0 && !loginBusy ? ' is-ready' : ''}`}
                      disabled={loginBusy}
                      whileTap={loginBusy ? undefined : tap}
                      transition={quick}
                    >
                      {loginBusy ? 'Memproses masuk...' : 'Masuk'}
                    </motion.button>
                  </form>

                  <div className="authw-foot-links">
                    <p className="authw-help-line">
                      Ingin menggunakan nomor atau akun lain?{' '}
                      <button
                        type="button"
                        className="authw-link-btn"
                        onClick={() => setStep('welcome')}
                      >
                        Ganti nomor
                      </button>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="authw-sheet-head">
                    <div>
                      <h2>Lengkapi data member</h2>
                      <p>Kode member Fresh langsung aktif setelah pendaftaran selesai</p>
                    </div>
                  </div>

                  <form
                    className="authw-form"
                    onSubmit={(event) => void handleRegisterSubmit(event)}
                    noValidate
                  >
                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-reg-phone">Nomor WhatsApp</label>
                      </div>
                      <input
                        id="auth-reg-phone"
                        className={`af-input tabular-num${regErrors.phoneNumber ? ' is-invalid' : ''}`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="08xxxxxxxxxx"
                        value={regPhone}
                        onChange={(event) => {
                          setRegPhone(event.target.value);
                          setRegErrors((prev) => ({ ...prev, phoneNumber: '' }));
                          setRegServerError(null);
                        }}
                        aria-invalid={Boolean(regErrors.phoneNumber)}
                        disabled={regBusy}
                      />
                      {regErrors.phoneNumber ? (
                        <p className="af-err" role="alert">
                          {regErrors.phoneNumber}
                        </p>
                      ) : null}
                    </div>

                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-reg-name">Nama lengkap</label>
                      </div>
                      <input
                        id="auth-reg-name"
                        className={`af-input${regErrors.fullName ? ' is-invalid' : ''}`}
                        type="text"
                        autoComplete="name"
                        placeholder="Masukkan nama lengkap Anda"
                        value={regFullName}
                        onChange={(event) => {
                          setRegFullName(event.target.value);
                          setRegErrors((prev) => ({ ...prev, fullName: '' }));
                          setRegServerError(null);
                        }}
                        aria-invalid={Boolean(regErrors.fullName)}
                        disabled={regBusy}
                        autoFocus
                      />
                      {regErrors.fullName ? (
                        <p className="af-err" role="alert">
                          {regErrors.fullName}
                        </p>
                      ) : null}
                    </div>

                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-reg-password">Buat kata sandi</label>
                      </div>
                      <div className="password-field">
                        <input
                          id="auth-reg-password"
                          className={`af-input password-input${regErrors.password ? ' is-invalid' : ''}`}
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Minimal 6 karakter"
                          value={regPassword}
                          onChange={(event) => {
                            setRegPassword(event.target.value);
                            setRegErrors((prev) => ({ ...prev, password: '' }));
                            setRegServerError(null);
                          }}
                          aria-invalid={Boolean(regErrors.password)}
                          disabled={regBusy}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={
                            showRegPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                          disabled={regBusy}
                        >
                          {showRegPassword ? (
                            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {regErrors.password ? (
                        <p className="af-err" role="alert">
                          {regErrors.password}
                        </p>
                      ) : null}
                    </div>

                    {regServerError ? (
                      <p className="af-err" role="alert">
                        {regServerError}
                      </p>
                    ) : null}

                    <motion.button
                      type="submit"
                      className={`authw-primary-btn${regFullName.trim().length >= 2 && regPassword.length >= 6 && !regBusy ? ' is-ready' : ''}`}
                      disabled={regBusy}
                      whileTap={regBusy ? undefined : tap}
                      transition={quick}
                    >
                      {regBusy ? 'Mendaftarkan member...' : 'Daftar Member'}
                    </motion.button>
                  </form>

                  <div className="authw-foot-links">
                    <p className="authw-help-line">
                      Sudah punya akun?{' '}
                      <button
                        type="button"
                        className="authw-link-btn"
                        onClick={() => {
                          setIdentifier('');
                          setCheckedMaskedId(null);
                          setIdentifierError(null);
                          setLoginError(null);
                          setStep('welcome');
                        }}
                      >
                        Masuk
                      </button>
                    </p>
                  </div>
                </>
              )}
            </div>
          </main>
        </div>
      )}

      {/* Bottom-Sheet: Konfirmasi Reset Login (Returning User) */}
      <AnimatePresence>
        {resetConfirmOpen ? (
          <div
            className="authw-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-login-title"
          >
            <button
              type="button"
              className="authw-modal-scrim"
              onClick={() => setResetConfirmOpen(false)}
              aria-label="Tutup konfirmasi reset login"
            />
            <motion.div
              className="authw-bottom-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={spring}
            >
              <span className="authw-sheet-handle" aria-hidden="true" />
              <div className="authw-support-head">
                <h2 id="reset-login-title" className="authw-modal-title">
                  Konfirmasi Reset Login
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setResetConfirmOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <p className="authw-modal-copy">
                ID Member atau nomor WhatsApp tersimpan ({savedMember?.maskedIdentifier}) akan
                dihapus dari perangkat ini agar Anda dapat masuk dengan akun atau nomor lain.
              </p>
              <div className="authw-modal-actions">
                <motion.button
                  type="button"
                  className="authw-primary-btn is-ready"
                  onClick={handleConfirmResetLogin}
                  whileTap={tap}
                  transition={quick}
                >
                  Ya, Ganti Akun
                </motion.button>
                <button
                  type="button"
                  className="authw-secondary-btn"
                  onClick={() => setResetConfirmOpen(false)}
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Bottom-Sheet: Nomor Belum Terdaftar */}
      <AnimatePresence>
        {unregisteredOpen ? (
          <div
            className="authw-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unreg-title"
          >
            <button
              type="button"
              className="authw-modal-scrim"
              onClick={() => setUnregisteredOpen(false)}
              aria-label="Tutup dialog"
            />
            <motion.div
              className="authw-bottom-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={spring}
            >
              <span className="authw-sheet-handle" aria-hidden="true" />
              <div className="authw-sheet-banner-wrap">
                <img
                  src={AUTH_ASSETS.unregisteredPhone}
                  alt="Nomor belum terdaftar di Fresh Swalayan"
                  width={640}
                  height={360}
                  loading="lazy"
                  decoding="async"
                  className="authw-sheet-banner"
                />
              </div>
              <h2 id="unreg-title" className="authw-modal-title">
                Nomor Anda belum terdaftar
              </h2>
              <p className="authw-modal-copy">
                Daftar member Fresh Swalayan sekarang untuk mengumpulkan Fresh Poin, klaim voucher
                belanja, dan memakai satu kode member di aplikasi maupun kasir gerai.
              </p>
              <div className="authw-modal-actions">
                <motion.button
                  type="button"
                  className="authw-primary-btn is-ready"
                  onClick={openRegisterWithPhone}
                  whileTap={tap}
                  transition={quick}
                >
                  Daftar Sekarang
                </motion.button>
                <button
                  type="button"
                  className="authw-secondary-btn"
                  onClick={() => setUnregisteredOpen(false)}
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Bottom-Sheet Safeguard: Pengecekan Akun Tidak Tersedia */}
      <AnimatePresence>
        {authChoiceOpen ? (
          <div
            className="authw-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-choice-title"
          >
            <button
              type="button"
              className="authw-modal-scrim"
              onClick={() => setAuthChoiceOpen(false)}
              aria-label="Tutup pilihan masuk atau daftar"
            />
            <motion.div
              className="authw-bottom-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={spring}
            >
              <span className="authw-sheet-handle" aria-hidden="true" />
              <div className="authw-support-head">
                <h2 id="auth-choice-title" className="authw-modal-title">
                  Pilih langkah masuk atau daftar
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setAuthChoiceOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <p className="authw-modal-copy">
                {authChoiceMessage ??
                  `Pengecekan otomatis untuk ${checkedMaskedId ?? maskIdentifierDisplay(identifier)} sedang tidak tersedia. Silakan pilih apakah nomor Anda sudah terdaftar atau ingin mendaftar sebagai member baru.`}
              </p>
              <div className="authw-modal-actions">
                <motion.button
                  type="button"
                  className="authw-primary-btn is-ready"
                  onClick={() => openLoginStep(checkedMaskedId ?? undefined, false)}
                  whileTap={tap}
                  transition={quick}
                >
                  Masuk dengan Kata Sandi
                </motion.button>
                <button
                  type="button"
                  className="authw-secondary-btn"
                  onClick={openRegisterWithPhone}
                >
                  Daftar Member Baru
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Bottom-Sheet: Bantuan WhatsApp Layanan Fresh */}
      <AnimatePresence>
        {supportOpen ? (
          <div
            className="authw-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-title"
          >
            <button
              type="button"
              className="authw-modal-scrim"
              onClick={() => setSupportOpen(false)}
              aria-label="Tutup bantuan"
            />
            <motion.div
              className="authw-bottom-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={spring}
            >
              <span className="authw-sheet-handle" aria-hidden="true" />
              <div className="authw-support-head">
                <h2 id="support-title" className="authw-modal-title">
                  {supportReason === 'forgot' ? 'Atur Ulang Kata Sandi' : 'Layanan Fresh Swalayan'}
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setSupportOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <p className="authw-modal-copy">
                {supportReason === 'forgot'
                  ? `Hubungi staf layanan pelanggan ${activeBranchName} lewat WhatsApp untuk verifikasi identitas dan pengaturan ulang kata sandi akun member Anda.`
                  : `Tim layanan pelanggan ${activeBranchName} siap membantu kendala masuk, pendaftaran member, maupun penyambungan kartu fisik Anda.`}
              </p>
              <div className="authw-support-num">
                <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-num">{activeBranchWhatsapp}</span>
              </div>
              <div className="authw-modal-actions">
                <a
                  className="authw-primary-btn is-ready authw-link-cta"
                  href={whatsappHelpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hubungi via WhatsApp
                </a>
                <button
                  type="button"
                  className="authw-secondary-btn"
                  onClick={() => setSupportOpen(false)}
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Bottom-Sheet: Pindai / Masukkan Kode Kartu Member */}
      <AnimatePresence>
        {scanCardOpen ? (
          <div
            className="authw-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scan-member-title"
          >
            <button
              type="button"
              className="authw-modal-scrim"
              onClick={() => setScanCardOpen(false)}
              aria-label="Tutup pindai kartu member"
            />
            <motion.div
              className="authw-bottom-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={spring}
            >
              <span className="authw-sheet-handle" aria-hidden="true" />
              <div className="authw-support-head">
                <h2 id="scan-member-title" className="authw-modal-title">
                  Pindai Kartu Member
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setScanCardOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <p className="authw-modal-copy">
                Ketik kode di bawah barcode kartu member Fresh Anda (contoh: FGJ-2026-8841) untuk
                mengisi kolom masuk secara otomatis.
              </p>
              <input
                type="text"
                className="af-input mono"
                placeholder="FGJ-2026-8841"
                value={scanCardDraft}
                onChange={(event) => setScanCardDraft(event.target.value.toUpperCase())}
                autoFocus
              />
              <div className="authw-modal-actions">
                <button
                  type="button"
                  className={`authw-primary-btn${scanCardDraft.trim().length >= 5 ? ' is-ready' : ''}`}
                  disabled={scanCardDraft.trim().length < 5}
                  onClick={() => {
                    setIdentifier(scanCardDraft.trim());
                    setIdentifierError(null);
                    setScanCardOpen(false);
                  }}
                >
                  Gunakan Nomor Kartu
                </button>
                <button
                  type="button"
                  className="authw-secondary-btn"
                  onClick={() => setScanCardOpen(false)}
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Overlay Akses Tamu: Promo, Gerai Terdekat & Layanan Pelanggan */}
      <AnimatePresence>
        {guestOverlay === 'promo' ? (
          <GuestPromoScreen
            key="guest-promo"
            onClose={() => setGuestOverlay(null)}
            onStartAuth={() => setGuestOverlay(null)}
          />
        ) : null}
        {guestOverlay === 'stores' ? (
          <NearbyStoresScreen key="guest-stores" onClose={() => setGuestOverlay(null)} />
        ) : null}
        {guestOverlay === 'help' ? (
          <CustomerServiceScreen
            key="guest-help"
            branchName={activeBranchName}
            branchWhatsapp={activeBranchWhatsapp}
            onClose={() => setGuestOverlay(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
