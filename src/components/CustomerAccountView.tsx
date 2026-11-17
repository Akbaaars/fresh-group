import React, { useState } from 'react';
import { QrCode, ShieldCheck, Coins, Ticket, Phone, Download, RotateCcw } from 'lucide-react';
import { MemberProfile, PointLedgerEntry, Voucher } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';
import { PWAInstallButton } from './PWAInstallBanner';

interface CustomerAccountViewProps {
  member: MemberProfile;
  onRequestOtp: (
    phone: string
  ) => Promise<{ ok: boolean; message: string; remainingRequests?: number }>;
  onVerifyOtp: (phone: string, otp: string) => Promise<{ ok: boolean; message: string }>;
  onExportPersonalData: () => Promise<void>;
  onAnonymizeData: () => Promise<void>;
  pointLedger: PointLedgerEntry[];
  vouchers: Voucher[];
  onOpenQrModal: () => void;
}

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
  member,
  onRequestOtp,
  onVerifyOtp,
  onExportPersonalData,
  onAnonymizeData,
  pointLedger,
  vouchers,
  onOpenQrModal,
}) => {
  const [phoneInput, setPhoneInput] = useState(member.phone);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [remainingRequests, setRemainingRequests] = useState<number>(3);
  const [otpMessage, setOtpMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [confirmAnonymize, setConfirmAnonymize] = useState(false);
  const [pdpBusy, setPdpBusy] = useState(false);

  const handleRequestOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    if (cleaned.length < 10) {
      setOtpMessage({
        text: 'Masukkan nomor WhatsApp yang valid (min. 10 digit).',
        isError: true,
      });
      return;
    }
    setOtpBusy(true);
    try {
      const res = await onRequestOtp(cleaned);
      if (typeof res.remainingRequests === 'number') {
        setRemainingRequests(res.remainingRequests);
      }
      if (res.ok) {
        setOtpRequested(true);
      }
      setOtpMessage({ text: res.message, isError: !res.ok });
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpRequested) return;
    setOtpBusy(true);
    try {
      const res = await onVerifyOtp(phoneInput.trim(), otpInput.trim());
      setOtpMessage({ text: res.message, isError: !res.ok });
      if (res.ok) {
        setOtpRequested(false);
        setOtpInput('');
      }
    } finally {
      setOtpBusy(false);
    }
  };

  const handleConfirmAnonymize = async () => {
    setPdpBusy(true);
    try {
      await onAnonymizeData();
      setConfirmAnonymize(false);
      setOtpRequested(false);
      setRemainingRequests(3);
      setOtpMessage(null);
    } finally {
      setPdpBusy(false);
    }
  };

  const usedRequests = Math.min(3, Math.max(0, 3 - remainingRequests));

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 pt-6 pb-24 md:pb-16 space-y-6">
      {/* Member Summary Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            {member.tier} · Berlaku di Jambi, Palembang &amp; Kaliwungu
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{member.name}</h1>
          <p className="text-sm text-slate-600 mt-1">
            ID Member:{' '}
            <span className="font-mono-code font-semibold text-slate-900">
              {member.memberCode}
            </span>{' '}
            · WA: <span className="tabular-nums">{member.phone}</span>{' '}
            {member.isPhoneVerified ? (
              <span className="text-xs font-semibold text-emerald-700">· Terverifikasi</span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs text-amber-800">Saldo Fresh Poin</p>
            <p className="text-lg font-extrabold text-amber-700 tabular-nums">
              {member.pointsBalance.toLocaleString('id-ID')} Poin
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenQrModal}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Kartu QR Kasir</span>
          </button>
          <PWAInstallButton />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: WhatsApp OTP + UU PDP Controls */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Login &amp; Verifikasi WhatsApp OTP
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dilengkapi proteksi rate-limiting server (maks. 3x/10 menit) dan token sesi terenkripsi untuk keamanan saldo poin member.
            </p>

            <form onSubmit={handleRequestOtpSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="wa-phone-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nomor WhatsApp Terdaftar
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="wa-phone-input"
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl tabular-nums focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 tabular-nums">
                  Permintaan OTP: {usedRequests}/3
                </span>
                <button
                  type="submit"
                  disabled={otpBusy}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
                >
                  {otpBusy ? 'Mengirim...' : 'Kirim Kode OTP WA'}
                </button>
              </div>
            </form>

            {otpRequested && (
              <form
                onSubmit={handleVerifyOtpSubmit}
                className="pt-3 border-t border-slate-100 space-y-2.5"
              >
                <label
                  htmlFor="wa-otp-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Masukkan 6-Digit Kode OTP
                </label>
                <div className="flex gap-2">
                  <input
                    id="wa-otp-input"
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="482910"
                    className="flex-1 px-3 py-2 text-sm font-mono-code border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Verifikasi
                  </button>
                </div>
              </form>
            )}

            {otpMessage && (
              <p
                className={`text-xs font-medium rounded-xl p-3 border ${
                  otpMessage.isError
                    ? 'text-rose-800 bg-rose-50 border-rose-200'
                    : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                }`}
              >
                {otpMessage.text}
              </p>
            )}
          </section>

          {/* UU PDP Privacy & Data Controls */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Privasi &amp; Hak Data Pribadi (UU PDP)
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda berhak mengunduh salinan data transaksi atau mereset &amp; menganonimkan sesi demo ini.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <button
                type="button"
                onClick={onExportPersonalData}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>Unduh Data Pribadi (JSON)</span>
              </button>

              {!confirmAnonymize ? (
                <button
                  type="button"
                  onClick={() => setConfirmAnonymize(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset &amp; Anonimisasi Data Demo</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 space-y-2.5">
                  <p className="text-xs font-medium text-rose-900">
                    Seluruh pesanan &amp; mutasi poin baru akan direset ke data awal demo. Lanjutkan?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pdpBusy}
                      onClick={handleConfirmAnonymize}
                      className="flex-1 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
                    >
                      {pdpBusy ? 'Memproses...' : 'Konfirmasi Anonimisasi'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAnonymize(false)}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Voucher & Point Ledger */}
        <section className="lg:col-span-7 space-y-6">
          {/* Voucher Wallet */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Dompet Voucher Lintas Cabang</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {vouchers.map((v) => (
                <div
                  key={v.code}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-code font-bold text-emerald-700">{v.code}</span>
                    <span className="text-slate-500">
                      {v.regionCode ? `Khusus ${v.regionCode}` : 'Nasional'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">{v.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{v.subtitle}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Immutable Point Ledger */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-500" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Riwayat Mutasi Fresh Poin (Omnichannel)
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {pointLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="py-3 flex items-start justify-between gap-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{entry.description}</p>
                    <p className="text-slate-500 mt-0.5">
                      {entry.branchName} · {entry.timestamp}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p
                      className={`font-bold text-sm ${
                        entry.pointsDelta >= 0 ? 'text-emerald-700' : 'text-orange-600'
                      }`}
                    >
                      {entry.pointsDelta >= 0 ? `+${entry.pointsDelta}` : entry.pointsDelta} Poin
                    </p>
                    <p className="text-slate-400">
                      Saldo: {formatRupiah(entry.balanceAfter).replace('Rp ', '')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
