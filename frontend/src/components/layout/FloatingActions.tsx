import { useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { notifyError, notifySuccess } from "../../lib/notify";
import { submitEnquiry } from "../../services/api";

export function FloatingActions({ phone = "9103369258", whatsapp }: { phone?: string; whatsapp?: string }) {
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
    try {
      await submitEnquiry({
        type: "CONTACT",
        name: String(form.get("name")),
        email: String(form.get("email")),
        phone: String(form.get("phone")),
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
        <button type="button" onClick={() => setOpen(true)} className="bg-navy px-4 py-3 text-sm text-white">
          Query
        </button>
        <a href={`https://wa.me/91${wa}`} className="bg-[#1f8f4e] px-4 py-3 text-center text-sm text-white">
          WhatsApp
        </a>
        <a href={`tel:+91${phone}`} className="bg-ocean px-4 py-3 text-center text-sm text-white">
          Call
        </a>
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
              className="w-full max-w-md bg-white p-5"
              initial={reduce ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl">Plan a trip</h2>
                <button type="button" onClick={() => setOpen(false)}>
                  Close
                </button>
              </div>
              <input name="name" required placeholder="Name" className="mt-4 w-full border px-3 py-2" />
              <input name="email" type="email" required placeholder="Email" className="mt-3 w-full border px-3 py-2" />
              <input name="phone" required placeholder="Mobile" className="mt-3 w-full border px-3 py-2" />
              <input name="destination" placeholder="Destination" className="mt-3 w-full border px-3 py-2" />
              <textarea name="message" placeholder="Message" className="mt-3 w-full border px-3 py-2" />
              <button type="submit" className="mt-4 bg-ocean px-4 py-2 text-white">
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
