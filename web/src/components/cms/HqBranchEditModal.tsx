import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { apiErrorMessage, updateHqBranch, type ApiHqBranchSummary } from '../../lib/api';

interface HqBranchEditModalProps {
  token: string;
  branch: ApiHqBranchSummary & {
    provinceText: string;
    addressText: string;
    hoursText: string;
    whatsappText: string;
    deliveryFeeVal: number;
    freeShippingMinVal: number;
    latVal: number;
    lngVal: number;
  };
  onClose: () => void;
  onSaved: () => Promise<void>;
  onToast: (message: string) => void;
}

export default function HqBranchEditModal({
  token,
  branch,
  onClose,
  onSaved,
  onToast,
}: HqBranchEditModalProps) {
  const [name, setName] = useState(branch.branch_name);
  const [city, setCity] = useState(branch.city);
  const [province, setProvince] = useState(branch.provinceText);
  const [address, setAddress] = useState(branch.addressText);
  const [whatsapp, setWhatsapp] = useState(
    branch.whatsappText === '-' || branch.whatsappText === '\u2014' ? '' : branch.whatsappText,
  );
  const [hours, setHours] = useState(
    Object.values(branch.operational_hours ?? {})[0] ?? '08:00-21:00',
  );
  const [deliveryFee, setDeliveryFee] = useState(String(branch.deliveryFeeVal));
  const [freeShippingMin, setFreeShippingMin] = useState(String(branch.freeShippingMinVal));
  const [latitude, setLatitude] = useState(String(branch.latVal));
  const [longitude, setLongitude] = useState(String(branch.lngVal));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError('Koordinat latitude dan longitude harus angka valid.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await updateHqBranch(token, branch.branch_id, {
        name: name.trim(),
        city: city.trim(),
        province: province.trim(),
        address: address.trim(),
        latitude: lat,
        longitude: lng,
        delivery_fee: Math.max(0, Number(deliveryFee) || 0),
        free_shipping_min: Math.max(0, Number(freeShippingMin) || 0),
        whatsapp: whatsapp.trim() || null,
        operational_hours: { 'Senin-Minggu': hours.trim() || '08:00-21:00' },
        is_online_open: branch.is_online_open,
        is_active: branch.is_active,
      });
      onToast(`Detail cabang ${name.trim()} berhasil diperbarui.`);
      await onSaved();
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="cms-overlay cms-overlay-center"
      role="dialog"
      aria-modal="true"
      aria-label="Edit detail cabang"
    >
      <button
        type="button"
        className="cms-overlay-scrim"
        aria-label="Tutup modal cabang"
        onClick={() => !saving && onClose()}
      />
      <form className="cms-modal" onSubmit={(e) => void handleSubmit(e)}>
        <div className="cms-row-between">
          <div>
            <h2 className="cms-h2">Edit Detail Cabang</h2>
            <p className="cms-desc cms-mono">{branch.branch_code}</p>
          </div>
          <button
            type="button"
            className="cms-icon-btn"
            onClick={() => !saving && onClose()}
            aria-label="Tutup"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        {error ? <p className="cms-error-text">{error}</p> : null}

        <label className="cms-form-group">
          <span className="cms-label">Nama Gerai</span>
          <input
            className="cms-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <div className="cms-grid-2">
          <label className="cms-form-group">
            <span className="cms-label">Kota</span>
            <input
              className="cms-input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </label>
          <label className="cms-form-group">
            <span className="cms-label">Provinsi</span>
            <input
              className="cms-input"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              required
            />
          </label>
        </div>

        <label className="cms-form-group">
          <span className="cms-label">Alamat Lengkap</span>
          <textarea
            className="cms-input"
            rows={2}
            style={{ height: 'auto', padding: '8px 10px' }}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </label>

        <div className="cms-grid-2">
          <label className="cms-form-group">
            <span className="cms-label">Jam Operasional (mis. 08:00-21:00)</span>
            <input
              className="cms-input cms-tabular"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              required
            />
          </label>
          <label className="cms-form-group">
            <span className="cms-label">WhatsApp Cabang</span>
            <input
              className="cms-input cms-tabular"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="0852-8368-5588"
            />
          </label>
        </div>

        <div className="cms-grid-2">
          <label className="cms-form-group">
            <span className="cms-label">Ongkir Lokal (Rp)</span>
            <input
              className="cms-input cms-tabular"
              type="number"
              min={0}
              step={1000}
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
            />
          </label>
          <label className="cms-form-group">
            <span className="cms-label">Min. Gratis Ongkir (Rp)</span>
            <input
              className="cms-input cms-tabular"
              type="number"
              min={0}
              step={5000}
              value={freeShippingMin}
              onChange={(e) => setFreeShippingMin(e.target.value)}
            />
          </label>
        </div>

        <div className="cms-grid-2">
          <label className="cms-form-group">
            <span className="cms-label">Latitude</span>
            <input
              className="cms-input cms-tabular"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          </label>
          <label className="cms-form-group">
            <span className="cms-label">Longitude</span>
            <input
              className="cms-input cms-tabular"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </label>
        </div>

        <div className="cms-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="cms-btn-outline" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button type="submit" className="cms-btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
}
