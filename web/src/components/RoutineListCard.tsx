import { useState } from 'react';
import { Bookmark, CalendarDays, ChevronDown, ChevronUp, Minus, Plus, Trash2 } from 'lucide-react';
import type { Product, RoutineList } from '../data/seed';
import { ROUTINE_CADENCES } from '../data/seed';
import { money } from '../lib/format';

interface RoutineListCardProps {
  list: RoutineList;
  products: readonly Product[];
  onAddMany: (items: Array<{ id: string; qty: number }>) => void;
  onUpdateRoutineItem?: (itemId: string, qty: number) => void;
  onDeleteRoutineItem?: (itemId: string) => void;
  onToast?: (message: string) => void;
}

export default function RoutineListCard({
  list,
  products,
  onAddMany,
  onUpdateRoutineItem,
  onDeleteRoutineItem,
}: RoutineListCardProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    list.items.reduce<Record<string, boolean>>((state, item) => {
      state[item.productId] = true;
      return state;
    }, {}),
  );
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    list.items.reduce<Record<string, number>>((state, item) => {
      state[item.productId] = item.qty;
      return state;
    }, {}),
  );

  const entries = list.items.flatMap((item) => {
    const product = products.find(
      (candidate) => candidate.id === item.productId || candidate.sku === item.productId,
    );
    return product ? [{ ...item, product }] : [];
  });
  const cadence = ROUTINE_CADENCES.find((option) => option.id === list.cadence);
  const totalQty = entries.reduce((sum, entry) => sum + entry.qty, 0);
  const total = entries.reduce((sum, entry) => sum + entry.product.price * entry.qty, 0);
  const selectedEntries = entries.filter((entry) => selected[entry.productId]);
  const selectedQty = selectedEntries.reduce(
    (sum, entry) => sum + (quantities[entry.productId] ?? entry.qty),
    0,
  );
  const selectedTotal = selectedEntries.reduce(
    (sum, entry) => sum + entry.product.price * (quantities[entry.productId] ?? entry.qty),
    0,
  );

  const dueDate = new Date(`${list.nextDate}T00:00:00`);
  const isValidDate = !Number.isNaN(dueDate.getTime());
  const dueLabel = isValidDate
    ? dueDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    : list.nextDate;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = isValidDate ? Math.round((dueDate.getTime() - today.getTime()) / 86400000) : 99;
  const dueState = !isValidDate
    ? 'planned'
    : diffDays < 0
      ? 'late'
      : diffDays <= 3
        ? 'soon'
        : 'planned';
  const dueText = !isValidDate
    ? list.nextDate
    : diffDays < 0
      ? 'Jatuh tempo'
      : diffDays === 0
        ? 'Jadwal hari ini'
        : diffDays <= 3
          ? `${diffDays} hari lagi`
          : `Berikutnya ${dueLabel}`;

  const toggleItem = (productId: string) =>
    setSelected((current) => ({ ...current, [productId]: !current[productId] }));

  const changeQty = (productId: string, delta: number, routineItemId?: string) => {
    const nextQty = Math.min(99, Math.max(1, (quantities[productId] ?? 1) + delta));
    setQuantities((current) => ({
      ...current,
      [productId]: nextQty,
    }));
    if (routineItemId && onUpdateRoutineItem) {
      onUpdateRoutineItem(routineItemId, nextQty);
    }
  };

  const addAll = () => {
    if (entries.length === 0) return;
    onAddMany(entries.map((entry) => ({ id: entry.product.id, qty: entry.qty })));
  };

  const addSelected = () => {
    if (selectedEntries.length === 0) return;
    onAddMany(
      selectedEntries.map((entry) => ({
        id: entry.product.id,
        qty: quantities[entry.productId] ?? entry.qty,
      })),
    );
    setOpen(false);
  };

  return (
    <article className={`rl-card${open ? ' is-open' : ''}`}>
      <div className="rl-head">
        <div className="rl-head-main">
          <span className="rl-ico">
            <Bookmark size={16} aria-hidden="true" />
          </span>
          <div>
            <h3>{list.name}</h3>
            <p>
              {cadence?.label ?? list.cadence} · {entries.length} produk
            </p>
          </div>
        </div>
        <span className={`rl-due is-${dueState}`}>
          <CalendarDays size={11} aria-hidden="true" />
          {dueText}
        </span>
      </div>

      <div className="rl-summary">
        <div className="rl-thumbs" aria-hidden="true">
          {entries.slice(0, 3).map((entry) => (
            <img key={entry.productId} src={entry.product.img} alt="" width={36} height={36} />
          ))}
          {entries.length > 3 ? <span className="rl-more">+{entries.length - 3}</span> : null}
        </div>
        <div className="rl-total">
          <span>Estimasi {totalQty} item</span>
          <strong className="tabular">{money(total)}</strong>
        </div>
      </div>

      <div className="rl-actions">
        <button className="btn-primary rl-add-all" type="button" onClick={addAll}>
          <Plus size={15} aria-hidden="true" />
          Tambah semua
        </button>
        <button
          className="btn-outline"
          type="button"
          aria-expanded={open}
          aria-controls={`${list.id}-items`}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? (
            <ChevronUp size={14} aria-hidden="true" />
          ) : (
            <ChevronDown size={14} aria-hidden="true" />
          )}
          {open ? 'Tutup' : 'Pilih item'}
        </button>
      </div>

      {open ? (
        <div className="rl-expand" id={`${list.id}-items`}>
          <ul className="rl-items">
            {entries.map((entry) => {
              const checked = Boolean(selected[entry.productId]);
              const qty = quantities[entry.productId] ?? entry.qty;
              return (
                <li className={`rl-item${checked ? ' is-selected' : ''}`} key={entry.productId}>
                  <label className="rl-item-main">
                    <input
                      className="rl-check"
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(entry.productId)}
                    />
                    <img src={entry.product.img} alt="" width={36} height={36} />
                    <span className="rl-item-info">
                      <strong>{entry.product.name}</strong>
                      <small>
                        {entry.product.unit} ·{' '}
                        <span className="tabular">{money(entry.product.price)}</span>
                      </small>
                    </span>
                  </label>
                  {checked ? (
                    <div
                      className="rl-item-qty"
                      role="group"
                      aria-label={`Jumlah ${entry.product.name}`}
                    >
                      <button
                        type="button"
                        disabled={qty <= 1}
                        onClick={() => changeQty(entry.productId, -1, entry.id)}
                        aria-label={`Kurangi ${entry.product.name}`}
                      >
                        <Minus size={13} aria-hidden="true" />
                      </button>
                      <span className="tabular">{qty}</span>
                      <button
                        type="button"
                        onClick={() => changeQty(entry.productId, 1, entry.id)}
                        aria-label={`Tambah ${entry.product.name}`}
                      >
                        <Plus size={13} aria-hidden="true" />
                      </button>
                      {entry.id && onDeleteRoutineItem ? (
                        <button
                          type="button"
                          onClick={() => onDeleteRoutineItem(entry.id!)}
                          aria-label={`Hapus ${entry.product.name} dari daftar rutin`}
                          title="Hapus dari daftar rutin"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <div className="rl-expand-foot">
            <div>
              <span>{selectedQty} item dipilih</span>
              <strong className="tabular">{money(selectedTotal)}</strong>
            </div>
            <button
              className="btn-primary"
              type="button"
              onClick={addSelected}
              disabled={selectedEntries.length === 0}
            >
              Tambah terpilih
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
