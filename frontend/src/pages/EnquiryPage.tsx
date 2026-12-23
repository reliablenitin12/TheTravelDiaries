import { useState, type FormEvent } from "react";
import { notifyError, notifySuccess } from "../lib/notify";
import { submitEnquiry } from "../services/api";

export function EnquiryPage({
  type,
  title,
  intro,
}: {
  type: "CONTACT" | "CUSTOM" | "CORPORATE";
  title: string;
  intro: string;
}) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [formKey, setFormKey] = useState(0);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await submitEnquiry({
        type,
        name: String(form.get("name")),
        email: String(form.get("email")),
        phone: String(form.get("phone")),
        destination: String(form.get("destination") || ""),
        message: String(form.get("message") || ""),
        payload: {
          dates: String(form.get("dates") || ""),
          travellers: String(form.get("travellers") || ""),
          budget: String(form.get("budget") || ""),
        },
      });
      setStatus("Thanks. Our team will contact you shortly.");
      notifySuccess("Enquiry sent successfully. Our team will contact you shortly.");
      setFormKey((key) => key + 1);
    } catch {
      setError("Could not send the enquiry. Check the details and try again.");
      notifyError("Could not send the enquiry. Check the details and try again.");
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{title}</h1>
      <p className="mt-3 text-slate-600">{intro}</p>
      <form key={formKey} onSubmit={onSubmit} className="mt-8 space-y-3 border bg-white p-5">
        <input name="name" required placeholder="Name" className="w-full border px-3 py-2" />
        <input name="email" type="email" required placeholder="Email" className="w-full border px-3 py-2" />
        <input name="phone" required placeholder="Mobile" className="w-full border px-3 py-2" />
        <input name="destination" placeholder="Destination" className="w-full border px-3 py-2" />
        {type !== "CONTACT" && (
          <>
            <input name="dates" placeholder="Travel dates" className="w-full border px-3 py-2" />
            <input name="travellers" placeholder="Number of travellers" className="w-full border px-3 py-2" />
            <input name="budget" placeholder="Budget" className="w-full border px-3 py-2" />
          </>
        )}
        <textarea name="message" placeholder="Tell us what you need" className="w-full border px-3 py-2" rows={4} />
        <button type="submit" className="bg-ocean px-5 py-3 text-white">Send enquiry</button>
        {status && <p className="text-sm text-ocean">{status}</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
      </form>
    </main>
  );
}
