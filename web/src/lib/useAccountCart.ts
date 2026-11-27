import { useEffect, useRef, useState } from 'react';
import { ApiError, fetchCart, saveCart, type CartItemPayload } from './api';
import { productApiId, productSlug } from './mapping';

function serialize(cart: Record<string, number>): string {
  const parts = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([slug, qty]) => `${productApiId(slug)}:${qty}`)
    .sort();
  return JSON.stringify(parts);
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
  onExpired: () => void;
  onNotice: (text: string) => void;
}

/**
 * Keranjang hidup di akun: dimuat dari server setelah masuk dan disimpan
 * dengan debounce setiap berubah. Tidak pernah ditulis ke localStorage.
 * Hook hanya dipasang selama ada sesi, jadi keluar otomatis mengosongkannya.
 */
export function useAccountCart({ token, onExpired, onNotice }: UseAccountCartOptions) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);
  const savedRef = useRef('[]');
  const pendingRef = useRef<string | null>(null);
  const saveErrorNotifiedRef = useRef(false);
  const handlersRef = useRef({ onExpired, onNotice });

  useEffect(() => {
    handlersRef.current = { onExpired, onNotice };
  }, [onExpired, onNotice]);

  useEffect(() => {
    let cancelled = false;
    savedRef.current = '[]';
    pendingRef.current = null;
    saveErrorNotifiedRef.current = false;

    fetchCart(token)
      .then((result) => {
        if (cancelled) return;
        const next = cartFromApi(result.items);
        savedRef.current = serialize(next);
        setCart(next);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) {
          handlersRef.current.onExpired();
          return;
        }
        setCart({});
        handlersRef.current.onNotice('Keranjang akun belum bisa dimuat dari server.');
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!ready) return;
    const snapshot = serialize(cart);
    if (snapshot === savedRef.current) return;

    const items = toPayload(cart);
    const timer = window.setTimeout(() => {
      pendingRef.current = snapshot;
      saveCart(token, items)
        .then(() => {
          if (pendingRef.current === snapshot) {
            savedRef.current = snapshot;
            saveErrorNotifiedRef.current = false;
          }
        })
        .catch((cause: unknown) => {
          if (cause instanceof ApiError && cause.status === 401) {
            handlersRef.current.onExpired();
            return;
          }
          if (!saveErrorNotifiedRef.current) {
            saveErrorNotifiedRef.current = true;
            handlersRef.current.onNotice(
              'Keranjang belum tersimpan ke akun. Periksa koneksi, lalu coba lagi.',
            );
          }
        });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [cart, ready, token]);

  return { cart, setCart, ready };
}
