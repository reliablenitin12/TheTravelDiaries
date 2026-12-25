import { useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SiteField } from "../forms/SiteField";
import { notifyError, notifySuccess } from "../../lib/notify";
import { submitEnquiry } from "../../services/api";

export function FloatingActions({ phone, whatsapp }: { phone?: string; whatsapp?: string }) {
  const wa = whatsapp || phone;
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [formKey, setFormKey] = useState(0);
  const reduce = useReducedMotion();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter your name, a valid email, and a 10-digit mobile number.");
      notifyError("Check your name, email, and mobile number.");
      return;
    }
    try {
      await submitEnquiry({
        type: "CONTACT",
        name,
        email,
        phone,
        destination: String(form.get("destination") || ""),
        message: String(form.get("message") || ""),
      });
      setStatus("Query received. We will contact you shortly.");
      notifySuccess("Query received successfully. We will contact you shortly.");
      setFormKey((key) => key + 1);
    } catch {
      setError("Could not send the query. Check the details and try again.");
      notifyError("Could not send the query. Check the details and try again.");
    }
  }

  return (
    <>
      <motion.div
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t bg-white md:inset-auto md:bottom-5 md:right-5 md:flex md:flex-col md:gap-2 md:border-0 md:bg-transparent"
        initial={reduce ? false : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <button type="button" onClick={() => setOpen(true)} className="btn btn-primary rounded-none md:rounded-[var(--radius-control)]">
          Query
        </button>
        {wa ? (
          <a href={`https://wa.me/91${wa}`} className="btn rounded-none bg-[#1f8f4e] text-white md:rounded-[var(--radius-control)]">
            WhatsApp
          </a>
        ) : (
          <span className="btn rounded-none bg-[#1f8f4e] text-white/70 md:rounded-[var(--radius-control)]">WhatsApp</span>
        )}
        {phone ? (
          <a href={`tel:+91${phone}`} className="btn btn-primary rounded-none md:rounded-[var(--radius-control)]">
            Call
          </a>
        ) : (
          <span className="btn btn-primary rounded-none text-white/70 md:rounded-[var(--radius-control)]">Call</span>
        )}
      </motion.div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 md:items-center"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.form
              key={formKey}
              onSubmit={onSubmit}
              className="site-modal site-card w-full max-w-md p-5"
              initial={reduce ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl">Plan a trip</h2>
                <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                  Close
                </button>
              </div>
              <div className="mt-4 grid gap-3">
                <SiteField label="Name" required>
                  <input name="name" required minLength={2} placeholder="Name" className="input" />
                </SiteField>
                <SiteField label="Email" required>
                  <input name="email" type="email" required placeholder="Email" className="input" />
                </SiteField>
                <SiteField label="Mobile" required>
                  <input name="phone" required inputMode="tel" pattern="[6-9][0-9]{9}" placeholder="Mobile" className="input" />
                </SiteField>
                <SiteField label="Destination">
                  <input name="destination" placeholder="Example: Spiti" className="input" />
                </SiteField>
                <SiteField label="Message">
                  <textarea name="message" placeholder="Tell us what you need" className="input" />
                </SiteField>
              </div>
              <button type="submit" className="btn btn-primary mt-4">
                Send query
              </button>
              {status && <p className="mt-3 text-sm text-ocean">{status}</p>}
              {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
