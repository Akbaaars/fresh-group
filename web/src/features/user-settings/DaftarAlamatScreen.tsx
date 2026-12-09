import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus } from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { quick, tap } from '../../lib/motion';
import type { SavedAddress } from './schema';

export interface DaftarAlamatScreenProps {
  addresses: readonly SavedAddress[];
  onCreateAddress: () => void;
  onEditAddress: (address: SavedAddress) => void;
  onRemove: (id: string) => Promise<void> | void;
  onSetPrimary: (id: string) => Promise<void> | void;
  onClose: () => void;
}

export default function DaftarAlamatScreen({
  addresses,
  onCreateAddress,
  onEditAddress,
  onRemove,
  onSetPrimary,
  onClose,
}: DaftarAlamatScreenProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleRemove = async (id: string) => {
    setServerError(null);
    setBusyId(id);
    try {
      await onRemove(id);
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusyId(null);
    }
  };

  const handleSetPrimary = async (id: string) => {
    setServerError(null);
    setBusyId(id);
    try {
      await onSetPrimary(id);
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <motion.div
      className="cb-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daftar-alamat-title"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button
            type="button"
            className="cb-close-btn"
            onClick={onClose}
            aria-label="Kembali dari Daftar Alamat"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="daftar-alamat-title" className="cb-header-title">
            Daftar Alamat
          </h1>
        </div>
      </header>

      <div className="cb-body">
        <div className="cb-container">
          {serverError ? (
            <p className="form-error" role="alert">
              {serverError}
            </p>
          ) : null}

          {addresses.length === 0 ? (
            <div className="cb-addr-empty">
              <img
                src="/assets/empty/staff-fresh-empty.webp"
                alt=""
                className="cb-addr-empty-img"
                width={156}
                height={156}
                decoding="async"
              />
              <h2>Belum ada alamat terdaftar</h2>
              <p>
                Simpan alamat rumah, kos, atau kantor Anda agar proses pengantaran pesanan lebih
                cepat
              </p>
              <motion.button
                type="button"
                className="cb-addr-empty-cta"
                onClick={onCreateAddress}
                whileTap={tap}
                transition={quick}
              >
                <Plus size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Tambah Alamat</span>
              </motion.button>
            </div>
          ) : (
            <>
              <div className="cb-section-row">
                <span className="da-count-label tabular-num">
                  {addresses.length} alamat tersimpan
                </span>
                <button type="button" className="cb-text-add-btn" onClick={onCreateAddress}>
                  <Plus size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Tambah Alamat</span>
                </button>
              </div>

              <div className="cb-saved-addr-list">
                {addresses.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <article
                      key={item.id}
                      className={`cb-saved-addr-card${item.isPrimary ? ' is-selected' : ''}`}
                    >
                      <div className="cb-saved-addr-body">
                        <div className="cb-saved-addr-head">
                          <strong>{item.label}</strong>
                          {item.isPrimary ? <span className="cb-primary-pill">Utama</span> : null}
                        </div>
                        <p className="cb-saved-addr-recipient">
                          {item.recipientName} ·{' '}
                          <span className="tabular-num">{item.whatsapp}</span>
                        </p>
                        <p className="cb-saved-addr-detail">{item.streetDetail}</p>
                        <p className="cb-saved-addr-city">{item.city}</p>
                      </div>

                      <div className="cb-saved-addr-foot da-card-actions">
                        <button
                          type="button"
                          className="cb-saved-addr-edit"
                          disabled={isBusy}
                          onClick={() => onEditAddress(item)}
                        >
                          Ubah
                        </button>
                        {!item.isPrimary ? (
                          <button
                            type="button"
                            className="cb-saved-addr-edit"
                            disabled={isBusy}
                            onClick={() => void handleSetPrimary(item.id)}
                          >
                            Jadikan Utama
                          </button>
                        ) : null}
                        {addresses.length > 1 ? (
                          <button
                            type="button"
                            className="da-delete-link"
                            disabled={isBusy}
                            onClick={() => void handleRemove(item.id)}
                          >
                            Hapus
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
