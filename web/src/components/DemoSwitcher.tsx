import { motion } from 'framer-motion';
import { FlaskConical } from 'lucide-react';
import { quick, tap } from '../lib/motion';

interface DemoSwitcherProps {
  onOpen: () => void;
}

export default function DemoSwitcher({ onOpen }: DemoSwitcherProps) {
  return (
    <motion.button
      className="demo-switch"
      type="button"
      onClick={onOpen}
      aria-label="Buka pengalih peran mode demo"
      title="Ganti peran demo"
      whileTap={tap}
      transition={quick}
    >
      <FlaskConical size={14} aria-hidden="true" />
      <span className="demo-switch-text">Demo peran</span>
    </motion.button>
  );
}
