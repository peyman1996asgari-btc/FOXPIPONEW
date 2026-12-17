import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { IconButton } from './IconButton';
import { cx } from './cx';
import styles from './Dialog.module.css';

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** Accessible title, also shown in the header. */
  title: string;
  closeLabel: string;
  children: ReactNode;
}

interface BaseProps extends OverlayProps {
  variant: 'dialog' | 'drawer';
}

function Overlay({ open, onClose, title, closeLabel, children, variant }: BaseProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={cx(styles.overlay, styles[variant])}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event: MouseEvent<HTMLDialogElement>) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <IconButton label={closeLabel} icon="close" onClick={onClose} />
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </dialog>
  );
}

/** Modal dialog: bottom sheet on compact screens, centered (max 560px) from medium. Escape closes it and focus is trapped. */
export function Dialog(props: OverlayProps) {
  return <Overlay {...props} variant="dialog" />;
}

/** Side sheet that opens from the inline-start edge (navigation menus). */
export function Sheet(props: OverlayProps) {
  return <Overlay {...props} variant="drawer" />;
}
