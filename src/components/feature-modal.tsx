"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { AudioLines, X } from "lucide-react";
export function FeatureModal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="feature-modal"
      aria-labelledby={id}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <button
        className="feature-close"
        aria-label="Pencereyi kapat"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      <div className="feature-emblem">
        <AudioLines size={26} />
      </div>
      <p className="feature-kicker">MÜZİKLEŞME · BİR KÜÇÜK TESADÜF</p>
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}
