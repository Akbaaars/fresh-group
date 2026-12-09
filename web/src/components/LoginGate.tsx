import type { Session } from '../lib/session';
import AuthWelcomeFlow from '../features/auth/AuthWelcomeFlow';

interface LoginGateProps {
  notice?: string | null;
  onSuccess: (session: Session, isFirstAuth?: boolean) => void;
  onSkipGuest?: () => void;
}

export default function LoginGate({ notice, onSuccess, onSkipGuest }: LoginGateProps) {
  return <AuthWelcomeFlow notice={notice} onSuccess={onSuccess} onSkipGuest={onSkipGuest} />;
}
