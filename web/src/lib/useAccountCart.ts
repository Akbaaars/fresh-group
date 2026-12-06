import { useEffect, useRef, useState } from 'react';
import { ApiError, fetchCart, saveCart, type CartItemPayload } from './api';
import { productApiId, productSlug } from './mapping';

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
    const slug = productSlug(item.product_id);
    if (!slug) continue;
    cart[slug] = (cart[slug] ?? 0) + item.qty;
  }
  return cart;
}

interface UseAccountCartOptions {
  token: string;
  enabled?: boolean;
  branchId?: string | null;
  onServerBranch?: (branchId: string) => void;
  onExpired: () => void;
}

/**
 * Keranjang hidup di akun: dimuat dari server setelah masuk dan disimpan
 * dengan debounce setiap berubah. Tidak pernah ditulis ke localStorage.
 * Hook hanya dipasang selama ada sesi, jadi keluar otomatis mengosongkannya.
 */
export function useAccountCart({
  token,
  enabled = true,
  branchId,
  onServerBranch,
  onExpired,
}: UseAccountCartOptions) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loadedToken, setLoadedToken] = useState<string | null>(null);
  const [loadFailure, setLoadFailure] = useState<{ token: string; message: string } | null>(null);
  const [saveFailure, setSaveFailure] = useState<{ token: string; message: string } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const savedRef = useRef(serialize({}, null));
  const pendingRef = useRef<string | null>(null);
  const expiredRef = useRef(onExpired);
  const serverBranchRef = useRef(onServerBranch);

  useEffect(() => {
    expiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    serverBranchRef.current = onServerBranch;
  }, [onServerBranch]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    savedRef.current = serialize({}, null);
    pendingRef.current = null;

    fetchCart(token)
      .then((result) => {
        if (cancelled) return;
        const next = cartFromApi(result.items);
        savedRef.current = serialize(next, result.branch_id ?? null);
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

    const timer = window.setTimeout(() => {
      pendingRef.current = snapshot;
      setSaveFailure(null);
      saveCart(token, items, activeBranchId)
        .then(() => {
          if (pendingRef.current === snapshot) {
            savedRef.current = snapshot;
            setSaveFailure(null);
          }
        })
        .catch((cause: unknown) => {
          if (cause instanceof ApiError && cause.status === 401) {
            expiredRef.current();
            return;
          }
          setSaveFailure({
            token,
            message: 'Keranjang belum tersimpan ke akun. Periksa koneksi, lalu coba lagi.',
          });
        });
    }, 600);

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
