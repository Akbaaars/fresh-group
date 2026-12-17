import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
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
import '../../styles/account-auth-wave3.css';

const otpPreviewSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Masukkan 6 digit kode verifikasi.');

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

function normalizeIndonesianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  if (/^08\d{8,11}$/.test(local)) return local;
  return null;
}

function maskPhoneDisplay(raw: string): string {
  const normalizedPhone = normalizeIndonesianPhone(raw);
  if (normalizedPhone) {
    return `${normalizedPhone.slice(0, 4)}••••${normalizedPhone.slice(-4)}`;
  }
  return raw.trim().replace(/-?\*{4}-?/g, '••••');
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
      typeof parsed.identifier === 'string' &&
      parsed.identifier.trim().length > 0
    ) {
      const normalized = normalizeIndonesianPhone(parsed.identifier);
      if (!normalized) return null;
      return {
        firstName: parsed.firstName.trim(),
        maskedIdentifier: maskPhoneDisplay(normalized),
        identifier: normalized,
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

function isValidPhoneNumber(raw: string): boolean {
  return Boolean(normalizeIndonesianPhone(raw.trim()));
}

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter')
      .max(80, 'Nama lengkap maksimal 80 karakter'),
    phoneNumber: z
      .string()
      .trim()
      .refine((value) => Boolean(normalizeIndonesianPhone(value)), {
        message: 'Masukkan nomor WhatsApp yang valid',
      }),
    password: z
      .string()
      .min(6, 'Kata sandi minimal 6 karakter')
      .max(128, 'Kata sandi maksimal 128 karakter'),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi wajib diisi'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak cocok',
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

  // Support WhatsApp sheet & 6-digit OTP reset verification UI
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportReason, setSupportReason] = useState<'general' | 'forgot'>('general');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetOtpStatus, setResetOtpStatus] = useState<{
    kind: 'idle' | 'ok' | 'error';
    message: string;
  }>({ kind: 'idle', message: '' });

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
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetConfirmOpen, unregisteredOpen, authChoiceOpen, supportOpen]);

  const normalizedPhone = normalizeIndonesianPhone(identifier);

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

  const openLoginStep = (maskedPhone?: string, verified = true) => {
    setAuthChoiceOpen(false);
    setUnregisteredOpen(false);
    setCheckedAccountVerified(verified);
    setCheckedMaskedId(
      normalizedPhone
        ? maskPhoneDisplay(normalizedPhone)
        : maskPhoneDisplay(maskedPhone ?? identifier),
    );
    setLoginPassword('');
    setLoginError(null);
    setLoginPasswordError(null);
    setStep('login');
  };

  const handleContinueIdentifier = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = identifier.trim();
    const cleanPhone = normalizeIndonesianPhone(trimmed);
    if (!trimmed || !cleanPhone || !isValidPhoneNumber(trimmed)) {
      setIdentifierError('Masukkan nomor WhatsApp yang valid');
      return;
    }

    setIdentifierError(null);
    setCheckingIdentifier(true);
    const checkResult = await checkAuthAccount(cleanPhone);
    setCheckingIdentifier(false);

    if (checkResult.status === 'unregistered') {
      setCheckedMaskedId(maskPhoneDisplay(cleanPhone));
      setUnregisteredOpen(true);
      return;
    }

    if (checkResult.status === 'unavailable') {
      setCheckedMaskedId(maskPhoneDisplay(cleanPhone));
      setAuthChoiceMessage(checkResult.message ?? null);
      setAuthChoiceOpen(true);
      return;
    }

    openLoginStep(maskPhoneDisplay(cleanPhone), true);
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
    usedPhone: string,
    isFirstAuth: boolean,
  ) => {
    const member = memberFromProfile(result.member);
    const firstName =
      displayMemberName(member.name).split(' ')[0]?.trim() || displayMemberName(member.name);
    const cleanPhone =
      normalizeIndonesianPhone(usedPhone) ??
      (member.phoneNumber ? normalizeIndonesianPhone(member.phoneNumber) : null);

    if (cleanPhone) {
      const saved: SavedLastMember = {
        firstName,
        maskedIdentifier: maskPhoneDisplay(cleanPhone),
        identifier: cleanPhone,
      };
      writeSavedLastMember(saved);
      setSavedMember(saved);
    }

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

    const cleanPhone = returningTarget
      ? normalizeIndonesianPhone(returningTarget.identifier)
      : normalizedPhone;

    if (!cleanPhone) {
      setLoginError('Masukkan nomor WhatsApp yang valid');
      return;
    }
    if (!loginPassword) {
      setLoginPasswordError('Kata sandi wajib diisi');
      return;
    }

    setLoginBusy(true);
    try {
      const result = await loginWithPassword(cleanPhone, loginPassword);
      persistReturningMemberAndFinish(result, cleanPhone, !returningTarget);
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
      confirmPassword: regConfirmPassword,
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
                <BrandLogo variant="on-dark" size="sm" />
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
                  <div className="authw-sheet-head authw-sheet-head--compact">
                    <div className="authw-sheet-head-copy">
                      <h2>Hai, {savedMember.firstName}</h2>
                      <p>Masukkan kata sandi untuk lanjut belanja</p>
                    </div>
                    <span className="authw-shield-badge" aria-hidden="true">
                      <ShieldCheck size={20} strokeWidth={1.75} />
                    </span>
                  </div>

                  {notice ? (
                    <p className="gate-notice" role="status">
                      {notice}
                    </p>
                  ) : null}

                  <div className="authw-phone-chip" aria-label="Nomor WhatsApp tersimpan">
                    <span className="authw-phone-chip-left">
                      <Smartphone size={15} strokeWidth={1.75} aria-hidden="true" />
                      <strong className="authw-phone-chip-num tabular-num">
                        {savedMember.maskedIdentifier}
                      </strong>
                    </span>
                    <button
                      type="button"
                      className="authw-phone-chip-switch"
                      onClick={() => setResetConfirmOpen(true)}
                    >
                      Ganti nomor
                    </button>
                  </div>

                  <form
                    className="authw-form authw-form--compact"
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
                      <div
                        className={`password-field authw-password-box${loginPasswordError ? ' is-invalid' : ''}`}
                      >
                        <input
                          id="auth-returning-password"
                          className="af-input password-input"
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
                      className="authw-primary-btn is-ready"
                      disabled={loginBusy}
                      whileTap={loginBusy ? undefined : tap}
                      transition={quick}
                    >
                      {loginBusy ? 'Memproses masuk...' : 'Masuk'}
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
              ) : (
                <>
                  <div className="authw-sheet-head authw-sheet-head--compact">
                    <div className="authw-sheet-head-copy">
                      <h2>Masuk atau Daftar</h2>
                      <p>Masukkan nomor WhatsApp untuk lanjut belanja</p>
                    </div>
                    <span className="authw-shield-badge" aria-hidden="true">
                      <ShieldCheck size={20} strokeWidth={1.75} />
                    </span>
                  </div>

                  {notice ? (
                    <p className="gate-notice" role="status">
                      {notice}
                    </p>
                  ) : null}

                  <form
                    className="authw-form authw-form--compact"
                    onSubmit={(event) => void handleContinueIdentifier(event)}
                    noValidate
                  >
                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-whatsapp-number">Nomor Handphone / WhatsApp</label>
                      </div>
                      <div
                        className={`authw-input-wrap authw-phone-input-box${identifierError ? ' is-invalid' : ''}`}
                      >
                        <Smartphone
                          size={16}
                          strokeWidth={1.75}
                          className="authw-input-lead-ico"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-whatsapp-number"
                          className="authw-input tabular-num"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="Contoh: 081234567890"
                          value={identifier}
                          onChange={(event) => {
                            setIdentifier(event.target.value);
                            if (identifierError) setIdentifierError(null);
                          }}
                          aria-invalid={Boolean(identifierError)}
                          disabled={checkingIdentifier}
                        />
                      </div>
                      {identifierError ? (
                        <p className="af-err" role="alert">
                          {identifierError}
                        </p>
                      ) : null}
                    </div>

                    <motion.button
                      type="submit"
                      className="authw-primary-btn is-ready"
                      disabled={checkingIdentifier}
                      whileTap={checkingIdentifier ? undefined : tap}
                      transition={quick}
                    >
                      {checkingIdentifier ? 'Memeriksa nomor...' : 'Lanjutkan'}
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
                  <div className="authw-sheet-head authw-sheet-head--compact">
                    <div className="authw-sheet-head-copy">
                      <h2>Masuk</h2>
                      <p>Masukkan kata sandi untuk lanjut belanja</p>
                    </div>
                    <span className="authw-shield-badge" aria-hidden="true">
                      <ShieldCheck size={20} strokeWidth={1.75} />
                    </span>
                  </div>

                  <div className="authw-phone-chip" aria-label="Nomor WhatsApp aktif">
                    <span className="authw-phone-chip-left">
                      <Smartphone size={15} strokeWidth={1.75} aria-hidden="true" />
                      <strong className="authw-phone-chip-num tabular-num">
                        {checkedMaskedId ?? maskPhoneDisplay(identifier)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      className="authw-phone-chip-switch"
                      onClick={() => setStep('welcome')}
                    >
                      Ganti nomor
                    </button>
                  </div>

                  <form
                    className="authw-form authw-form--compact"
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
                      <div
                        className={`password-field authw-password-box${loginPasswordError ? ' is-invalid' : ''}`}
                      >
                        <input
                          id="auth-login-password"
                          className="af-input password-input"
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
                      className="authw-primary-btn is-ready"
                      disabled={loginBusy}
                      whileTap={loginBusy ? undefined : tap}
                      transition={quick}
                    >
                      {loginBusy ? 'Memproses masuk...' : 'Masuk'}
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
                  </div>
                </>
              ) : (
                <>
                  <div className="authw-sheet-head authw-sheet-head--compact">
                    <div className="authw-sheet-head-copy">
                      <h2>Lengkapi data member</h2>
                      <p>Akun Fresh Swalayan langsung aktif setelah pendaftaran selesai</p>
                    </div>
                    <span className="authw-shield-badge" aria-hidden="true">
                      <ShieldCheck size={20} strokeWidth={1.75} />
                    </span>
                  </div>

                  <form
                    className="authw-form authw-form--compact"
                    onSubmit={(event) => void handleRegisterSubmit(event)}
                    noValidate
                  >
                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-reg-phone">Nomor Handphone / WhatsApp</label>
                      </div>
                      <input
                        id="auth-reg-phone"
                        className={`af-input tabular-num${regErrors.phoneNumber ? ' is-invalid' : ''}`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="Contoh: 081234567890"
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
                      <div
                        className={`password-field authw-password-box${regErrors.password ? ' is-invalid' : ''}`}
                      >
                        <input
                          id="auth-reg-password"
                          className="af-input password-input"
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

                    <div className="af-field">
                      <div className="af-field-head">
                        <label htmlFor="auth-reg-confirm-password">Konfirmasi kata sandi</label>
                      </div>
                      <div
                        className={`password-field authw-password-box${regErrors.confirmPassword ? ' is-invalid' : ''}`}
                      >
                        <input
                          id="auth-reg-confirm-password"
                          className="af-input password-input"
                          type={showRegConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Ulangi kata sandi Anda"
                          value={regConfirmPassword}
                          onChange={(event) => {
                            setRegConfirmPassword(event.target.value);
                            setRegErrors((prev) => ({ ...prev, confirmPassword: '' }));
                            setRegServerError(null);
                          }}
                          aria-invalid={Boolean(regErrors.confirmPassword)}
                          disabled={regBusy}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                          aria-label={
                            showRegConfirmPassword
                              ? 'Sembunyikan konfirmasi kata sandi'
                              : 'Tampilkan konfirmasi kata sandi'
                          }
                          disabled={regBusy}
                        >
                          {showRegConfirmPassword ? (
                            <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {regErrors.confirmPassword ? (
                        <p className="af-err" role="alert">
                          {regErrors.confirmPassword}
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
                      className="authw-primary-btn is-ready"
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
                  Ganti nomor WhatsApp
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
                Nomor WhatsApp tersimpan ({savedMember?.maskedIdentifier}) akan dihapus dari
                perangkat ini agar Anda dapat masuk menggunakan nomor WhatsApp lain.
              </p>
              <div className="authw-modal-actions">
                <motion.button
                  type="button"
                  className="authw-primary-btn is-ready"
                  onClick={handleConfirmResetLogin}
                  whileTap={tap}
                  transition={quick}
                >
                  Ya, Ganti Nomor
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
                  `Pengecekan otomatis untuk ${checkedMaskedId ?? maskPhoneDisplay(identifier)} sedang tidak tersedia. Silakan pilih apakah nomor WhatsApp Anda sudah terdaftar atau ingin mendaftar sebagai member baru.`}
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
              {supportReason === 'forgot' ? (
                <div className="fotp-panel" role="region" aria-label="Verifikasi kode pemulihan">
                  <div className="fotp-head">
                    <strong>Kode verifikasi 6 digit</strong>
                  </div>
                  <p className="fotp-desc">
                    Jika Anda sudah menerima kode pemulihan dari staf {activeBranchName}, masukkan 6
                    digit kode di bawah ini.
                  </p>
                  <OTPInput
                    maxLength={6}
                    pattern={REGEXP_ONLY_DIGITS}
                    value={resetOtpCode}
                    onChange={(nextValue) => {
                      setResetOtpCode(nextValue);
                      if (resetOtpStatus.kind !== 'idle') {
                        setResetOtpStatus({ kind: 'idle', message: '' });
                      }
                    }}
                    containerClassName="fotp-input-container"
                    aria-label="Kode verifikasi 6 digit"
                    render={({ slots }) => (
                      <div className="fotp-slots">
                        {slots.map((slot, idx) => (
                          <div
                            key={idx}
                            className={`fotp-slot${slot.isActive ? ' is-active' : ''}${slot.char ? ' is-filled' : ''}`}
                          >
                            {slot.char ?? ''}
                            {slot.hasFakeCaret ? (
                              <span className="fotp-caret" aria-hidden="true" />
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  />
                  {resetOtpStatus.kind !== 'idle' ? (
                    <p
                      className={`fotp-status${resetOtpStatus.kind === 'error' ? ' fotp-status--error' : ''}`}
                      role={resetOtpStatus.kind === 'error' ? 'alert' : 'status'}
                    >
                      {resetOtpStatus.message}
                    </p>
                  ) : null}
                  <div className="fotp-actions">
                    <button
                      type="button"
                      className="fotp-verify-btn"
                      disabled={resetOtpCode.length < 6}
                      onClick={() => {
                        const parsed = otpPreviewSchema.safeParse(resetOtpCode);
                        if (!parsed.success) {
                          setResetOtpStatus({
                            kind: 'error',
                            message:
                              parsed.error.issues[0]?.message ??
                              'Masukkan 6 digit kode verifikasi.',
                          });
                          return;
                        }
                        setResetOtpStatus({
                          kind: 'ok',
                          message: `Format kode ${parsed.data} valid. Verifikasi OTP WhatsApp otomatis sedang disiapkan; hubungi ${activeBranchWhatsapp} untuk penyelesaian atur ulang.`,
                        });
                      }}
                    >
                      Periksa kode
                    </button>
                    {resetOtpCode ? (
                      <button
                        type="button"
                        className="fotp-reset-btn"
                        onClick={() => {
                          setResetOtpCode('');
                          setResetOtpStatus({ kind: 'idle', message: '' });
                        }}
                      >
                        Hapus
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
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
