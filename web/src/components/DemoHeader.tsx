import { ArrowLeft } from 'lucide-react';
import type { Branch } from '../data/seed';
import { LOGO_IMAGE } from '../data/seed';
import type { Role } from '../types';

interface DemoHeaderProps {
  role: Exclude<Role, 'customer'>;
  branch?: Branch;
  onExit: () => void;
}

export default function DemoHeader({ role, branch, onExit }: DemoHeaderProps) {
  const subtitle =
    role === 'admin' && branch
      ? `Admin cabang · ${branch.name}, ${branch.city}`
      : 'Owner HQ · Executive view';

  return (
    <header className="app-head">
      <div className="app-container head-row">
        <div className="demo-brand">
          <img className="brand-logo" src={LOGO_IMAGE} alt="" />
          <span className="branch-txt">
            <span className="branch-top">
              Fresh Group
              <span className="demo-badge">Mode demo</span>
            </span>
            <span className="branch-sub">{subtitle}</span>
          </span>
        </div>

        <button
          className="demo-exit"
          type="button"
          onClick={onExit}
          aria-label="Keluar mode demo dan kembali ke tampilan pelanggan"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Keluar
        </button>
      </div>
    </header>
  );
}
