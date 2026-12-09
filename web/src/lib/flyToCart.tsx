import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface CapturedOrigin {
  productId: string;
  x: number;
  y: number;
  imgSrc: string;
  ts: number;
}

interface FlyingItem {
  id: number;
  imgSrc: string;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
}

interface FlyToCartContextValue {
  registerCartTarget: (el: HTMLElement | null) => void;
  recordFlyOrigin: (productId: string, triggerEl: HTMLElement | null, imgSrc?: string) => void;
  launchFly: (productId: string, fallbackImgSrc?: string, allowStaleOrigin?: boolean) => void;
  pulseCartTarget: () => void;
  landingPulseTick: number;
}

const noop = () => undefined;

const FlyToCartContext = createContext<FlyToCartContextValue>({
  registerCartTarget: noop,
  recordFlyOrigin: noop,
  launchFly: noop,
  pulseCartTarget: noop,
  landingPulseTick: 0,
});

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function FlyingToken({ item, onDone }: { item: FlyingItem; onDone: (id: number) => void }) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    const duration = 520;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration);
      // Smooth cubic ease-in-out curve
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      const inv = 1 - t;

      const x = inv * inv * item.startX + 2 * inv * t * item.ctrlX + t * t * item.endX;
      const y = inv * inv * item.startY + 2 * inv * t * item.ctrlY + t * t * item.endY;
      const scale = 1 - 0.72 * t;
      const opacity = raw > 0.78 ? Math.max(0.12, 1 - ((raw - 0.78) / 0.22) * 0.88) : 1;

      node.style.transform = `translate3d(${x - 24}px, ${y - 24}px, 0) scale(${scale.toFixed(3)})`;
      node.style.opacity = opacity.toFixed(3);

      if (raw < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        onDoneRef.current(item.id);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [item]);

  return (
    <div
      ref={nodeRef}
      className="fly-cart-token"
      style={{
        transform: `translate3d(${item.startX - 24}px, ${item.startY - 24}px, 0) scale(1)`,
      }}
    >
      <img src={item.imgSrc} alt="" width={40} height={40} decoding="async" />
    </div>
  );
}

export function FlyToCartProvider({ children }: { children: ReactNode }) {
  const cartTargetRef = useRef<HTMLElement | null>(null);
  const lastOriginRef = useRef<CapturedOrigin | null>(null);
  const nextIdRef = useRef(1);
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [landingPulseTick, setLandingPulseTick] = useState(0);

  const registerCartTarget = useCallback((el: HTMLElement | null) => {
    cartTargetRef.current = el;
  }, []);

  const pulseCartTarget = useCallback(() => {
    setLandingPulseTick((tick) => tick + 1);
  }, []);

  const recordFlyOrigin = useCallback(
    (productId: string, triggerEl: HTMLElement | null, imgSrc?: string) => {
      if (!triggerEl) return;
      const container = triggerEl.closest(
        'article, .pd-page, .freq-card, .fscan-match, .scanner-card',
      );
      const imageEl = container?.querySelector<HTMLImageElement>('img') ?? null;
      const sourceEl = imageEl ?? triggerEl;
      const rect = sourceEl.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const resolvedImg = imgSrc ?? imageEl?.currentSrc ?? imageEl?.getAttribute('src') ?? '';
      lastOriginRef.current = {
        productId,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        imgSrc: resolvedImg,
        ts: Date.now(),
      };
    },
    [],
  );

  const handleTokenDone = useCallback((id: number) => {
    setFlyingItems((current) => current.filter((entry) => entry.id !== id));
    setLandingPulseTick((tick) => tick + 1);
  }, []);

  const launchFly = useCallback(
    (productId: string, fallbackImgSrc?: string, allowStaleOrigin = false) => {
      if (prefersReducedMotion()) {
        pulseCartTarget();
        return;
      }

      const targetEl = cartTargetRef.current;
      if (!targetEl) {
        pulseCartTarget();
        return;
      }

      const targetRect = targetEl.getBoundingClientRect();
      if (targetRect.width === 0 && targetRect.height === 0) {
        pulseCartTarget();
        return;
      }

      const origin = lastOriginRef.current;
      const maxAge = allowStaleOrigin ? 120_000 : 1_500;
      const matchedOrigin =
        origin && origin.productId === productId && Date.now() - origin.ts < maxAge ? origin : null;

      const imgSrc = matchedOrigin?.imgSrc || fallbackImgSrc || '';
      if (!imgSrc) {
        pulseCartTarget();
        return;
      }

      const startX = matchedOrigin ? matchedOrigin.x : window.innerWidth * 0.5;
      const startY = matchedOrigin ? matchedOrigin.y : window.innerHeight * 0.45;
      const endX = targetRect.left + targetRect.width / 2;
      const endY = targetRect.top + targetRect.height / 2;
      const dist = Math.hypot(endX - startX, endY - startY);
      const arcLift = Math.min(130, Math.max(58, dist * 0.28));
      const ctrlX = (startX + endX) / 2;
      const ctrlY = Math.min(startY, endY) - arcLift;

      const id = nextIdRef.current;
      nextIdRef.current += 1;

      setFlyingItems((current) => [
        ...current.slice(-6),
        { id, imgSrc, startX, startY, ctrlX, ctrlY, endX, endY },
      ]);
    },
    [pulseCartTarget],
  );

  const value = useMemo<FlyToCartContextValue>(
    () => ({
      registerCartTarget,
      recordFlyOrigin,
      launchFly,
      pulseCartTarget,
      landingPulseTick,
    }),
    [registerCartTarget, recordFlyOrigin, launchFly, pulseCartTarget, landingPulseTick],
  );

  return (
    <FlyToCartContext.Provider value={value}>
      {children}
      {flyingItems.length > 0 ? (
        <div className="fly-cart-overlay" aria-hidden="true">
          {flyingItems.map((item) => (
            <FlyingToken key={item.id} item={item} onDone={handleTokenDone} />
          ))}
        </div>
      ) : null}
    </FlyToCartContext.Provider>
  );
}

export function useFlyToCart(): FlyToCartContextValue {
  return useContext(FlyToCartContext);
}

export function useCaptureFlyOrigin() {
  const { recordFlyOrigin } = useContext(FlyToCartContext);
  return recordFlyOrigin;
}
