import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Check,
  MapPin,
  QrCode,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import type { RegionCode } from '../types/freshgroup';

interface CustomerAccountViewProps {
  onOpenMemberQr: () => void;
}

export function CustomerAccountView({ onOpenMemberQr }: CustomerAccountViewProps) {
  const { member, regions, pointLedger, updateMemberAddress, resetDemoData } = useFreshStore();

  const [addresses, setAddresses] = useState<Record<RegionCode, string>>(member.defaultAddresses);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveAddress = (code: RegionCode) => {
    updateMemberAddress(code, addresses[code]);
  };

  return (
    <div className="space-y-4 px-3 pt-3 pb-6">
      {/* Member Identity Card */}
      <section
        aria-label="Kartu Member Fresh Group"
        className="rounded-xl border border-[#059669]/30 bg-[#059669] p-4 text-white"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#ECFDF5]">
              <Award className="h-4 w-4 text-[#FDE68A]" strokeWidth={2} aria-hidden="true" />
              <span>{member.tier}</span>
              <span aria-hidden="true">·</span>
              <span>Aktif Lintas Kota</span>
            </p>
            <h1 className="font-display mt-1 text-lg font-bold">{member.name}</h1>
            <p className="font-mono-code mt-0.5 text-xs text-[#ECFDF5]">{member.memberCode}</p>
          </div>
          <span className="flex items-center gap-1 rounded-md bg-[#047857] px-2 py-1 text-[11px] font-semibold text-white">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Terverifikasi</span>
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-[#047857] p-3">
          <div>
            <p className="text-[11px] text-[#ECFDF5]">Saldo Fresh Poin (1 Poin = Rp 1)</p>
            <p className="tabular-nums font-display text-xl font-bold text-white">
              {member.pointsBalance.toLocaleString('id-ID')} Poin
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMemberQr}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#D97706]"
          >
            <QrCode className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Tampilkan QR</span>
          </button>
        </div>
      </section>

      {/* Default Addresses across 3 Cities */}
      <section aria-labelledby="account-addr-heading" className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <h2 id="account-addr-heading" className="font-display flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
          <MapPin className="h-4 w-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
          <span>Alamat Pengantaran per Kota</span>
        </h2>
        <p className="mt-0.5 text-xs text-[#475569]">
          Otomatis terisi saat Anda berpindah cabang di Jambi, Palembang, atau Tanggerang.
        </p>

        <div className="mt-3 space-y-3">
          {regions.map((region) => (
            <div key={region.code} className="space-y-1">
              <label
                htmlFor={`addr-${region.code}`}
                className="block text-xs font-bold text-[#0F172A]"
              >
                {region.name} ({region.code})
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={`addr-${region.code}`}
                  type="text"
                  value={addresses[region.code]}
                  onChange={(e) =>
                    setAddresses((prev) => ({ ...prev, [region.code]: e.target.value }))
                  }
                  className="h-11 min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#0F172A] focus:border-[#059669] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleSaveAddress(region.code)}
                  aria-label={`Simpan alamat ${region.name}`}
                  className="flex h-11 shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-bold text-[#059669] hover:border-[#059669] hover:bg-[#ECFDF5]"
                >
                  <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Point History Ledger */}
      <section aria-labelledby="account-ledger-heading" className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <h2 id="account-ledger-heading" className="font-display text-sm font-bold text-[#0F172A]">
          Riwayat Fresh Poin
        </h2>
        <ul className="mt-2.5 divide-y divide-[#E2E8F0]">
          {pointLedger.map((entry) => {
            const isPositive = entry.pointsDelta >= 0;
            return (
              <li key={entry.id} className="flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-start gap-2">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                      isPositive ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {isPositive ? (
                      <ArrowDownLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F172A]">{entry.description}</p>
                    <p className="text-[11px] text-[#475569]">
                      {entry.branchName} · {entry.timestamp}
                    </p>
                  </div>
                </div>
                <span
                  className={`tabular-nums shrink-0 text-xs font-bold ${
                    isPositive ? 'text-[#059669]' : 'text-[#B45309]'
                  }`}
                >
                  {isPositive ? '+' : ''}
                  {entry.pointsDelta.toLocaleString('id-ID')}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Demo Data Reset Control */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#0F172A]">Reset Data Simulasi</p>
            <p className="text-[11px] text-[#475569]">
              Kembalikan stok cabang, keranjang, dan pesanan ke kondisi awal.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#475569]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] rounded-lg bg-[#DC2626] px-3 text-xs font-bold text-white hover:bg-[#B91C1C]"
              >
                Ya, Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
