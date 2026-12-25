import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, CircleAlert, Info, X } from "lucide-react";
import { installFormValidation } from "../../lib/formValidate";
import { dismissToast, subscribeToasts, type ToastItem } from "../../lib/notify";

const toneMeta = {
  success: { title: "Done", className: "toast-success", Icon: Check },
  error: { title: "Sorry", className: "toast-error", Icon: CircleAlert },
  info: { title: "Note", className: "toast-info", Icon: Info },
};

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    installFormValidation();
    return subscribeToasts(setToasts);
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-auto max-w-[min(94vw,40rem)] flex-col items-end gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => {
          const meta = toneMeta[toast.tone];
          const Icon = meta.Icon;
          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={reduce ? false : { opacity: 0, x: 64 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: 40 }}
              transition={{ type: "spring", stiffness: 460, damping: 28, mass: 0.75 }}
              className={`toast-card pointer-events-auto ${meta.className}`}
            >
              <span className="toast-icon" aria-hidden="true">
                <Icon size={15} strokeWidth={2.4} />
              </span>
              <p className="toast-strip-copy">
                <span className="toast-title">{meta.title}</span>
                <span>{toast.message}</span>
              </p>
              <button type="button" aria-label="Dismiss notification" className="toast-close" onClick={() => dismissToast(toast.id)}>
                <X size={14} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <span className="toast-progress" aria-hidden="true" />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
