import { FlaskConical } from 'lucide-react';

interface DemoSwitcherProps {
  onOpen: () => void;
}

export default function DemoSwitcher({ onOpen }: DemoSwitcherProps) {
  return (
    <button
      className="demo-switch"
      type="button"
      onClick={onOpen}
      aria-label="Buka pengalih peran mode demo"
    >
      <FlaskConical size={14} aria-hidden="true" />
      Demo peran
    </button>
  );
}
