import { useLayoutEffect, type ReactNode } from 'react';
import {
  CMS_LOGIN_PATH,
  HOME_PATH,
  LOGIN_PATH,
  isCmsLoginPath,
  isCmsPath,
  isPublicPath,
  navigatePath,
  normalizePathname,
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
  cmsLoginView: ReactNode;
  children: (validSession: Session) => ReactNode;
}

function defaultHomeForSession(session: Session, fallback: string): string {
  if (session.member.role === 'branch_admin') return '/admin';
  if (session.member.role === 'hq_admin') return '/hq';
  if (session.member.role === 'courier') return '/kurir';
  return sanitizeInternalPath(fallback);
}

export default function AuthGuard({
  session,
  pathname,
  redirectAfterLogin = HOME_PATH,
  onCaptureRedirect,
  onInvalidSession,
  loginView,
  cmsLoginView,
  children,
}: AuthGuardProps) {
  const authenticated = isSessionValid(session);
  const onPublicRoute = isPublicPath(pathname);
  const onCmsRoute = isCmsPath(pathname);
  const onCmsLogin = isCmsLoginPath(pathname);

  useLayoutEffect(() => {
    if (!authenticated) {
      if (session) {
        onInvalidSession?.();
      }
      if (onCmsRoute) {
        if (!onCmsLogin) {
          onCaptureRedirect?.(sanitizeInternalPath(pathname));
          navigatePath(CMS_LOGIN_PATH, { replace: true });
        } else if (normalizePathname(pathname) !== CMS_LOGIN_PATH) {
          navigatePath(CMS_LOGIN_PATH, { replace: true });
        }
        return;
      }
      if (!onPublicRoute) {
        onCaptureRedirect?.(sanitizeInternalPath(pathname));
        navigatePath(LOGIN_PATH, { replace: true });
      }
      return;
    }

    if (onPublicRoute) {
      navigatePath(defaultHomeForSession(session, redirectAfterLogin), { replace: true });
    }
  }, [
    authenticated,
    onPublicRoute,
    onCmsRoute,
    onCmsLogin,
    pathname,
    redirectAfterLogin,
    session,
    onCaptureRedirect,
    onInvalidSession,
  ]);

  if (!authenticated) {
    return <>{onCmsRoute ? cmsLoginView : loginView}</>;
  }

  return <>{children(session)}</>;
}
