import { useEffect, useRef, useState } from 'react';
import { ApiError, fetchCart, saveCart, type CartItemPayload } from './api';
import { productApiId } from './mapping';

function serialize(cart: Record<string, number>, branchId?: string | null): string {
  const parts = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([slug, qty]) => `${productApiId(slug)}:${qty}`)
    .sort();
  const activeBranch = parts.length > 0 ? (branchId ?? null) : null;
  return JSON.stringify({ branchId: activeBranch, items: parts });
}

function toPayload(cart: Record<string, number>): CartItemPayload[] {
  return Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([slug, qty]) => ({ product_id: productApiId(slug), qty }));
}

function cartFromApi(items: CartItemPayload[]): Record<string, number> {
  const cart: Record<string, number> = {};
  for (const item of items) {
    if (!item.product_id || item.qty <= 0) continue;
    cart[item.product_id] = (cart[item.product_id] ?? 0) + item.qty;
  }
  return cart;
}

interface UseAccountCartOptions {
  token: string;
  enabled?: boolean;
  branchId?: string | null;
  onServerBranch?: (branchId: string) => void;
  onSaveFailed?: (message: string) => void;
  onExpired: () => void;
}

/**
 * Keranjang hidup di akun: dimuat dari server setelah masuk dan disimpan
 * optimistik dengan debounce 500ms (langsung kirim saat menambah barang pertama)
 * serta rollback otomatis bila penyimpanan gagal.
 */
export function useAccountCart({
  token,
  enabled = true,
  branchId,
  onServerBranch,
  onSaveFailed,
  onExpired,
}: UseAccountCartOptions) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loadedToken, setLoadedToken] = useState<string | null>(null);
  const [loadFailure, setLoadFailure] = useState<{ token: string; message: string } | null>(null);
  const [saveFailure, setSaveFailure] = useState<{ token: string; message: string } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const savedRef = useRef(serialize({}, null));
  const savedCartRef = useRef<Record<string, number>>({});
  const pendingRef = useRef<string | null>(null);
  const expiredRef = useRef(onExpired);
  const serverBranchRef = useRef(onServerBranch);
  const saveFailedRef = useRef(onSaveFailed);

  useEffect(() => {
    expiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    serverBranchRef.current = onServerBranch;
  }, [onServerBranch]);

  useEffect(() => {
    saveFailedRef.current = onSaveFailed;
  }, [onSaveFailed]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    savedRef.current = serialize({}, null);
    savedCartRef.current = {};
    pendingRef.current = null;

    fetchCart(token)
      .then((result) => {
        if (cancelled) return;
        const next = cartFromApi(result.items);
        savedRef.current = serialize(next, result.branch_id ?? null);
        savedCartRef.current = { ...next };
        setCart(next);
        if (result.branch_id && result.items.length > 0) {
          serverBranchRef.current?.(result.branch_id);
        }
        setLoadFailure(null);
        setLoadedToken(token);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) {
          expiredRef.current();
          return;
        }
        setLoadFailure({
          token,
          message: 'Keranjang akun belum bisa dimuat. Periksa koneksi, lalu coba lagi.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, token, loadAttempt]);

  const ready = !enabled || loadedToken === token;
  const loadError = enabled && loadFailure?.token === token ? loadFailure.message : null;
  const saveError = enabled && saveFailure?.token === token ? saveFailure.message : null;

  useEffect(() => {
    if (!enabled || !ready) return;
    const items = toPayload(cart);
    const activeBranchId = items.length > 0 ? (branchId ?? null) : null;
    const snapshot = serialize(cart, activeBranchId);
    if (snapshot === savedRef.current) return;

    const prevCount = Object.values(savedCartRef.current).reduce((sum, n) => sum + n, 0);
    const nextCount = items.reduce((sum, entry) => sum + entry.qty, 0);
    const delayMs = prevCount === 0 && nextCount === 1 ? 0 : 500;
    const cartCopy = { ...cart };

    const timer = window.setTimeout(() => {
      pendingRef.current = snapshot;
      setSaveFailure(null);
      saveCart(token, items, activeBranchId)
        .then(() => {
          if (pendingRef.current === snapshot) {
            savedRef.current = snapshot;
            savedCartRef.current = cartCopy;
            setSaveFailure(null);
          }
        })
        .catch((cause: unknown) => {
          if (cause instanceof ApiError && cause.status === 401) {
            expiredRef.current();
            return;
          }
          const friendly =
            'Perubahan keranjang gagal disimpan. Jumlah dikembalikan ke kondisi sebelumnya.';
          if (pendingRef.current === snapshot) {
            setCart({ ...savedCartRef.current });
          }
          setSaveFailure({ token, message: friendly });
          saveFailedRef.current?.(friendly);
        });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [branchId, cart, enabled, ready, saveAttempt, token]);

  return {
    cart,
    setCart,
    ready,
    loadError,
    retryLoad: () => {
      setLoadFailure(null);
      setLoadAttempt((attempt) => attempt + 1);
    },
    saveError,
    retrySave: () => {
      setSaveFailure(null);
      setSaveAttempt((attempt) => attempt + 1);
    },
  };
}
