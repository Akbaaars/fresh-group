import { AnimatePresence, motion } from 'framer-motion';
import { spring } from '../lib/motion';

interface ToastProps {
  id: number;
  message: string | null;
}

export default function Toast({ id, message }: ToastProps) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          key={id}
          className="toast"
          role="status"
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={spring}
        >
          {message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
