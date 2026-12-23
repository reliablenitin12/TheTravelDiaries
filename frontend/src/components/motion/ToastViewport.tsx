import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { dismissToast, subscribeToasts, type ToastItem } from "../../lib/notify";

const toneClass = {
  success: "border-ocean bg-white text-navy",
  error: "border-red-700 bg-white text-red-800",
  info: "border-sand bg-white text-navy",
};

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => subscribeToasts(setToasts), []);

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[60] flex w-[min(92vw,22rem)] flex-col gap-3" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            role="status"
            initial={reduce ? false : { opacity: 0, x: 48, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, x: 28, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className={`pointer-events-auto border px-4 py-3 shadow-lg ${toneClass[toast.tone]}`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm leading-6">{toast.message}</p>
              <button type="button" aria-label="Dismiss notification" className="text-xs uppercase tracking-[0.14em]" onClick={() => dismissToast(toast.id)}>
                Close
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
