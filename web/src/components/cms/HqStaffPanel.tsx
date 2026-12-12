import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Edit3,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  apiErrorMessage,
  createHqStaff,
  deleteHqStaff,
  fetchHqStaff,
  updateHqStaff,
  type ApiHqBranchSummary,
  type ApiHqStaffMember,
} from '../../lib/api';

type StaffRole = 'branch_admin' | 'courier' | 'hq_admin';
type RoleFilter = 'all' | StaffRole;

interface HqStaffPanelProps {
  token: string;
  currentUserId: string;
  branches: ApiHqBranchSummary[];
  onToast: (message: string) => void;
}

interface StaffDraft {
  id?: string;
  full_name: string;
  phone_number: string;
  role: StaffRole;
  assigned_branch_id: string;
  password: string;
}

function emptyDraft(defaultBranchId: string): StaffDraft {
  return {
    full_name: '',
    phone_number: '',
    role: 'courier',
    assigned_branch_id: defaultBranchId,
    password: '',
  };
}

function roleLabel(role: StaffRole): string {
  if (role === 'hq_admin') return 'Admin Pusat HQ';
  if (role === 'branch_admin') return 'Admin Cabang';
  return 'Kurir Cabang';
}

function roleBadgeClass(role: StaffRole): string {
  if (role === 'hq_admin') return 'cms-badge cms-badge-green';
  if (role === 'branch_admin') return 'cms-badge cms-badge-amber';
  return 'cms-badge cms-badge-sky';
}

export default function HqStaffPanel({
  token,
  currentUserId,
  branches,
  onToast,
}: HqStaffPanelProps) {
  const defaultBranchId = branches[0]?.branch_id ?? '';
  const [staffList, setStaffList] = useState<ApiHqStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<StaffDraft>(() => emptyDraft(defaultBranchId));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchHqStaff(token);
      setStaffList(res.staff);
    } catch (err) {
      setLoadError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    fetchHqStaff(token)
      .then((res) => {
        if (!active) return;
        setStaffList(res.staff);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(apiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, saving]);

  const counts = useMemo(() => {
    let branchAdmins = 0;
    let couriers = 0;
    let hqAdmins = 0;
    for (const item of staffList) {
      if (item.role === 'branch_admin') branchAdmins += 1;
      else if (item.role === 'courier') couriers += 1;
      else hqAdmins += 1;
    }
    return { total: staffList.length, branchAdmins, couriers, hqAdmins };
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffList.filter((item) => {
      if (roleFilter !== 'all' && item.role !== roleFilter) return false;
      if (!q) return true;
      return (
        item.full_name.toLowerCase().includes(q) ||
        item.phone_number.toLowerCase().includes(q) ||
        item.member_code.toLowerCase().includes(q) ||
        (item.branch_name ?? '').toLowerCase().includes(q)
      );
    });
  }, [staffList, roleFilter, search]);

  const openCreate = (initialRole: StaffRole = 'courier') => {
    setDraft({
      full_name: '',
      phone_number: '',
      role: initialRole,
      assigned_branch_id: initialRole === 'hq_admin' ? '' : defaultBranchId,
      password: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: ApiHqStaffMember) => {
    setDraft({
      id: item.id,
      full_name: item.full_name,
      phone_number: item.phone_number,
      role: item.role,
      assigned_branch_id: item.assigned_branch_id ?? defaultBranchId,
      password: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const fullName = draft.full_name.trim();
    const phone = draft.phone_number.trim();
    const isBranchBound = draft.role === 'branch_admin' || draft.role === 'courier';

    if (fullName.length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!phone) {
      setFormError('Nomor WhatsApp wajib diisi.');
      return;
    }
    if (isBranchBound && !draft.assigned_branch_id) {
      setFormError('Pilih cabang tugas untuk Admin Cabang atau Kurir.');
      return;
    }
    if (!draft.id && draft.password.length < 6) {
      setFormError('Kata sandi awal minimal 6 karakter.');
      return;
    }
    if (draft.id && draft.password.length > 0 && draft.password.length < 6) {
      setFormError('Kata sandi baru minimal 6 karakter.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const assignedBranchId = isBranchBound ? draft.assigned_branch_id : null;
      if (draft.id) {
        await updateHqStaff(token, draft.id, {
          full_name: fullName,
          phone_number: phone,
          role: draft.role,
          assigned_branch_id: assignedBranchId,
          ...(draft.password.length >= 6 ? { new_password: draft.password } : {}),
        });
        onToast(`Akun ${fullName} berhasil diperbarui.`);
      } else {
        const created = await createHqStaff(token, {
          full_name: fullName,
          phone_number: phone,
          password: draft.password,
          role: draft.role,
          assigned_branch_id: assignedBranchId,
        });
        onToast(`Akun ${created.staff.full_name} (${created.staff.member_code}) ditambahkan.`);
      }
      setModalOpen(false);
      await loadStaff();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ApiHqStaffMember) => {
    setDeletingId(item.id);
    try {
      await deleteHqStaff(token, item.id);
      setConfirmDeleteId(null);
      onToast(`Akun ${item.full_name} dihapus.`);
      await loadStaff();
    } catch (err) {
      onToast(apiErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="cms-stack">
      <div className="cms-kpi-grid">
        <article className="cms-kpi-card">
          <div className="cms-kpi-top">
            <span className="cms-kpi-label">Total Akun Operasional</span>
            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <strong className="cms-kpi-value cms-tabular">{counts.total}</strong>
          <span className="cms-kpi-sub">Admin HQ, Admin Cabang, dan Kurir</span>
        </article>
        <article className="cms-kpi-card">
          <div className="cms-kpi-top">
            <span className="cms-kpi-label">Kurir Penerima Pesanan</span>
            <Truck size={16} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <strong className="cms-kpi-value cms-tabular">{counts.couriers}</strong>
          <span className="cms-kpi-sub">Akses rute /kurir per cabang</span>
        </article>
        <article className="cms-kpi-card">
          <div className="cms-kpi-top">
            <span className="cms-kpi-label">Admin Cabang</span>
            <Store size={16} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <strong className="cms-kpi-value cms-tabular">{counts.branchAdmins}</strong>
          <span className="cms-kpi-sub">Akses rute /admin per cabang</span>
        </article>
        <article className="cms-kpi-card">
          <div className="cms-kpi-top">
            <span className="cms-kpi-label">Admin Pusat HQ</span>
            <UserPlus size={16} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <strong className="cms-kpi-value cms-tabular">{counts.hqAdmins}</strong>
          <span className="cms-kpi-sub">Kontrol penuh seluruh gerai</span>
        </article>
      </div>

      <section className="cms-section cms-card">
        <div className="cms-head-row">
          <div>
            <h2 className="cms-h2">Direktori Staf &amp; Kurir</h2>
            <p className="cms-desc">
              Kelola akun operasional yang dapat masuk ke panel Admin Cabang (/admin), Aplikasi
              Kurir (/kurir), dan CMS Pusat (/hq).
            </p>
          </div>
          <div className="cms-actions">
            <button
              type="button"
              className="cms-btn cms-btn-outline"
              onClick={() => void loadStaff()}
              disabled={loading}
            >
              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              className="cms-btn cms-btn-primary"
              onClick={() => openCreate('courier')}
            >
              <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah Staf / Kurir</span>
            </button>
          </div>
        </div>

        <div className="cms-toolbar">
          <div className="cms-pills" role="tablist" aria-label="Filter peran staf">
            {(
              [
                ['all', `Semua (${counts.total})`],
                ['courier', `Kurir (${counts.couriers})`],
                ['branch_admin', `Admin Cabang (${counts.branchAdmins})`],
                ['hq_admin', `Admin HQ (${counts.hqAdmins})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={roleFilter === key}
                className={`cms-pill${roleFilter === key ? ' is-active' : ''}`}
                onClick={() => setRoleFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="cms-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, nomor WA, kode staf, atau cabang..."
            aria-label="Cari staf atau kurir"
          />
        </div>

        {loading ? (
          <div className="cms-empty">
            <p>Memuat daftar staf dan kurir...</p>
          </div>
        ) : loadError ? (
          <div className="cms-empty">
            <p className="cms-error-text">{loadError}</p>
            <button
              type="button"
              className="cms-btn cms-btn-outline"
              onClick={() => void loadStaff()}
            >
              Coba Lagi
            </button>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="cms-empty">
            <p>Belum ada akun staf yang cocok dengan filter saat ini.</p>
          </div>
        ) : (
          <div className="cms-table-wrap">
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Nama &amp; Kode</th>
                  <th>Peran</th>
                  <th>Cabang Tugas</th>
                  <th>WhatsApp</th>
                  <th className="cms-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((item) => {
                  const isSelf = item.id === currentUserId;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="cms-cell-title">
                          <strong>{item.full_name}</strong>
                          {isSelf ? <span className="cms-badge cms-badge-green">Anda</span> : null}
                        </div>
                        <span className="cms-muted-text cms-mono">{item.member_code}</span>
                      </td>
                      <td>
                        <span className={roleBadgeClass(item.role)}>{roleLabel(item.role)}</span>
                      </td>
                      <td>
                        {item.branch_name ? (
                          <div>
                            <span>{item.branch_name}</span>
                            <div className="cms-muted-text cms-mono">{item.branch_code}</div>
                          </div>
                        ) : (
                          <span className="cms-muted-text">Semua Cabang (Pusat)</span>
                        )}
                      </td>
                      <td className="cms-mono cms-tabular">{item.phone_number}</td>
                      <td className="cms-right">
                        <div className="cms-row-actions">
                          <button
                            type="button"
                            className="cms-btn cms-btn-outline cms-btn-sm"
                            onClick={() => openEdit(item)}
                          >
                            <Edit3 size={13} strokeWidth={1.75} aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {!isSelf ? (
                            confirmDeleteId === item.id ? (
                              <div className="cms-row-actions">
                                <button
                                  type="button"
                                  className="cms-btn cms-btn-danger cms-btn-sm"
                                  disabled={deletingId === item.id}
                                  onClick={() => void handleDelete(item)}
                                >
                                  {deletingId === item.id ? 'Menghapus...' : 'Ya, Hapus'}
                                </button>
                                <button
                                  type="button"
                                  className="cms-btn cms-btn-outline cms-btn-sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="cms-icon-btn cms-icon-btn-danger"
                                aria-label={`Hapus akun ${item.full_name}`}
                                onClick={() => setConfirmDeleteId(item.id)}
                              >
                                <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            )
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen ? (
        <div
          className="cms-overlay cms-overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit akun staf' : 'Tambah akun staf baru'}
        >
          <button
            type="button"
            className="cms-overlay-scrim"
            aria-label="Tutup modal staf"
            onClick={() => !saving && setModalOpen(false)}
          />
          <form className="cms-modal" onSubmit={(e) => void handleSubmit(e)}>
            <div className="cms-row-between">
              <div>
                <h2 className="cms-h2">{draft.id ? 'Edit Akun Staf' : 'Tambah Staf / Kurir'}</h2>
                <p className="cms-desc">
                  Akun yang dibuat langsung dapat login menggunakan nomor WhatsApp dan kata sandi.
                </p>
              </div>
              <button
                type="button"
                className="cms-icon-btn"
                onClick={() => !saving && setModalOpen(false)}
                aria-label="Tutup"
              >
                <X size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {formError ? <p className="cms-error-text">{formError}</p> : null}

            <label className="cms-form-group">
              <span className="cms-label">Nama Lengkap</span>
              <input
                className="cms-input"
                value={draft.full_name}
                onChange={(e) => setDraft((prev) => ({ ...prev, full_name: e.target.value }))}
                placeholder="Contoh: Rian Hidayat"
                required
              />
            </label>

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Nomor WhatsApp</span>
                <input
                  className="cms-input cms-mono"
                  value={draft.phone_number}
                  onChange={(e) => setDraft((prev) => ({ ...prev, phone_number: e.target.value }))}
                  placeholder="0812xxxxxxxx"
                  required
                />
              </label>

              <label className="cms-form-group">
                <span className="cms-label">Peran Operasional</span>
                <select
                  className="cms-select"
                  value={draft.role}
                  disabled={draft.id === currentUserId}
                  onChange={(e) => {
                    const nextRole = e.target.value as StaffRole;
                    setDraft((prev) => ({
                      ...prev,
                      role: nextRole,
                      assigned_branch_id:
                        nextRole === 'hq_admin' ? '' : prev.assigned_branch_id || defaultBranchId,
                    }));
                  }}
                >
                  <option value="courier">Kurir Cabang (/kurir)</option>
                  <option value="branch_admin">Admin Cabang (/admin)</option>
                  <option value="hq_admin">Admin Pusat HQ (/hq)</option>
                </select>
              </label>
            </div>

            {draft.role !== 'hq_admin' ? (
              <label className="cms-form-group">
                <span className="cms-label">Cabang Tugas</span>
                <select
                  className="cms-select"
                  value={draft.assigned_branch_id}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, assigned_branch_id: e.target.value }))
                  }
                  required
                >
                  <option value="" disabled>
                    Pilih cabang...
                  </option>
                  {branches.map((b) => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {b.branch_name} ({b.branch_code})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="cms-form-group">
              <span className="cms-label">
                {draft.id ? 'Reset Kata Sandi (Opsional)' : 'Kata Sandi Awal'}
              </span>
              <input
                type="password"
                className="cms-input"
                value={draft.password}
                onChange={(e) => setDraft((prev) => ({ ...prev, password: e.target.value }))}
                placeholder={
                  draft.id ? 'Kosongkan jika tidak ingin mengubah kata sandi' : 'Minimal 6 karakter'
                }
                required={!draft.id}
                minLength={draft.id ? undefined : 6}
              />
            </label>

            <div className="cms-modal-foot">
              <button
                type="button"
                className="cms-btn cms-btn-outline"
                disabled={saving}
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>
              <button type="submit" className="cms-btn cms-btn-primary" disabled={saving}>
                {saving ? 'Menyimpan...' : draft.id ? 'Simpan Perubahan' : 'Buat Akun'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
