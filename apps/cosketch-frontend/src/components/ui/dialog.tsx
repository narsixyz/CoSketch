'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  title: string;
  /** One or two sentences under the title. */
  text?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

/** Every dialog in the app. The browser keeps focus inside it and closes it on Escape. */
const Dialog = ({ title, text, onClose, children }: Props) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className='ui-dialog'
      aria-labelledby={id}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      // Only a press that starts outside closes it, not a text selection that ends there.
      onPointerDown={event => {
        const box = event.currentTarget.getBoundingClientRect();
        const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
        if (event.target === event.currentTarget && !inside) onClose();
      }}
    >
      <h2 id={id}>{title}</h2>
      {text && <p>{text}</p>}
      {children}
    </dialog>
  );
};

export default Dialog;
