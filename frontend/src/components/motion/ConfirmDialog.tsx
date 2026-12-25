import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { resolveConfirm, subscribeConfirm, type ConfirmRequest } from "../../lib/confirm";

export function ConfirmDialog() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => subscribeConfirm(setRequest), []);

  useEffect(() => {
    if (!request) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") resolveConfirm(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request]);

  return (
    <AnimatePresence>
      {request ? (
        <motion.div
          className="confirm-backdrop"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="confirm-card"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
          >
            <p className="confirm-kicker">{request.tone === "danger" ? "Please check" : "Confirm"}</p>
            <h2 id="confirm-title">{request.title}</h2>
            <p id="confirm-message">{request.message}</p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-ghost" onClick={() => resolveConfirm(false)}>
                {request.cancelLabel}
              </button>
              <button
                type="button"
                className={request.tone === "danger" ? "btn btn-danger" : "btn btn-primary"}
                onClick={() => resolveConfirm(true)}
              >
                {request.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
