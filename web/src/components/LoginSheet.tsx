import { useState } from 'react';
import { X } from 'lucide-react';
import type { Session } from '../lib/session';
import AuthForm, { type AuthMode } from './AuthForm';
import DraggableBottomSheet, { SheetDescription, SheetTitle } from './DraggableBottomSheet';

interface LoginSheetProps {
  onClose: () => void;
  onSuccess: (session: Session) => void;
}

export default function LoginSheet({ onClose, onSuccess }: LoginSheetProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  return (
    <DraggableBottomSheet
      onClose={onClose}
      ariaLabelledBy="login-title"
      ariaDescribedBy="login-desc"
      panelClassName="login-sheet"
    >
      <div className="sheet-head">
        <div>
          <SheetTitle id="login-title">
            {mode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Member Fresh'}
          </SheetTitle>
          <SheetDescription id="login-desc">
            {mode === 'login'
              ? 'Akses poin, voucher, dan riwayat belanja gerai Fresh'
              : 'Kode member langsung aktif setelah pendaftaran selesai'}
          </SheetDescription>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
          <X size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <div className="sheet-body">
        <AuthForm mode={mode} onModeChange={setMode} onSuccess={onSuccess} />
      </div>
    </DraggableBottomSheet>
  );
}
