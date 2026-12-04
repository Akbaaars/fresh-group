import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Drawer } from 'vaul';

interface DraggableBottomSheetProps {
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  panelClassName?: string;
  dismissible?: boolean;
  children: ReactNode;
  subOverlay?: ReactNode;
}

export default function DraggableBottomSheet({
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  panelClassName,
  dismissible = true,
  children,
  subOverlay,
}: DraggableBottomSheetProps) {
  const [open, setOpen] = useState(true);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setOpen(true);
      return;
    }
    if (!dismissible) return;
    setOpen(false);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      onClose();
    }, 220);
  };

  return (
    <Drawer.Root
      open={open}
      onOpenChange={handleOpenChange}
      dismissible={dismissible}
      shouldScaleBackground={false}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-scrim vaul-sheet-scrim" />
        <Drawer.Content
          className={`sheet-panel vaul-sheet-panel${panelClassName ? ` ${panelClassName}` : ''}`}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
        >
          <div className="sheet-grab" aria-hidden="true" />
          {children}
        </Drawer.Content>
        {subOverlay}
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export const SheetTitle = Drawer.Title;
export const SheetDescription = Drawer.Description;
