import { useLayoutEffect, type ReactNode } from 'react';
import {
  HOME_PATH,
  LOGIN_PATH,
  isPublicPath,
  navigatePath,
  sanitizeInternalPath,
} from '../lib/router';
import { isSessionValid, type Session } from '../lib/session';

interface AuthGuardProps {
  session: Session | null;
  pathname: string;
  redirectAfterLogin?: string;
  onCaptureRedirect?: (targetPath: string) => void;
  onInvalidSession?: () => void;
  loginView: ReactNode;
  children: (validSession: Session) => ReactNode;
}

/**
 * Router-level AuthGuard (Auth-First).
 * Satu-satunya rute publik tanpa autentikasi adalah /login.
 * Semua rute lain (/, /belanja, /promo, /pesanan, /akun, /search,
 * /product/[slug], /cart, /checkout, /admin/*, /owner) langsung diarahkan
 * (replace) ke /login jika token JWT kosong, tidak valid, atau kedaluwarsa.
 */
export default function AuthGuard({
  session,
  pathname,
  redirectAfterLogin = HOME_PATH,
  onCaptureRedirect,
  onInvalidSession,
  loginView,
  children,
}: AuthGuardProps) {
  const authenticated = isSessionValid(session);
  const onLoginRoute = isPublicPath(pathname);

  useLayoutEffect(() => {
    if (!authenticated) {
      if (session) {
        onInvalidSession?.();
      }
      if (!onLoginRoute) {
        onCaptureRedirect?.(sanitizeInternalPath(pathname));
        navigatePath(LOGIN_PATH, { replace: true });
      }
      return;
    }

    if (onLoginRoute) {
      navigatePath(sanitizeInternalPath(redirectAfterLogin), { replace: true });
    }
  }, [
    authenticated,
    onLoginRoute,
    pathname,
    redirectAfterLogin,
    session,
    onCaptureRedirect,
    onInvalidSession,
  ]);

  if (!authenticated) {
    return <>{loginView}</>;
  }

  return <>{children(session)}</>;
}
