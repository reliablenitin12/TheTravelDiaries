import { useState, type FormEvent } from "react";
import { SiteField } from "../components/forms/SiteField";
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
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    if (name.length < 2) {
      setError("Enter your name. Example: Asha Rao");
      notifyError("Enter your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email. Example: asha@email.com");
      notifyError("Enter a valid email.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a 10-digit Indian mobile number. Example: 9876543210");
      notifyError("Enter a valid mobile number.");
      return;
    }
    try {
      await submitEnquiry({
        type,
        name,
        email,
        phone,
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
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{title}</h1>
      <p className="mt-3 text-slate-600">{intro}</p>
      <form key={formKey} onSubmit={onSubmit} className="site-card mt-8 space-y-4 p-5">
        <SiteField label="Name" required>
          <input name="name" required minLength={2} placeholder="Name" className="input" />
        </SiteField>
        <SiteField label="Email" required>
          <input name="email" type="email" required placeholder="Email" className="input" />
        </SiteField>
        <SiteField label="Mobile" required hint="10-digit Indian mobile number">
          <input name="phone" required inputMode="tel" pattern="[6-9][0-9]{9}" placeholder="Mobile" className="input" />
        </SiteField>
        <SiteField label="Destination">
          <input name="destination" placeholder="Destination" className="input" />
        </SiteField>
        {type !== "CONTACT" && (
          <>
            <SiteField label="Travel dates">
              <input name="dates" placeholder="Travel dates" className="input" />
            </SiteField>
            <SiteField label="Travellers">
              <input name="travellers" placeholder="Number of travellers" className="input" />
            </SiteField>
            <SiteField label="Budget">
              <input name="budget" placeholder="Budget" className="input" />
            </SiteField>
          </>
        )}
        <SiteField label="Message">
          <textarea name="message" placeholder="Tell us what you need" className="input" rows={4} />
        </SiteField>
        <button type="submit" className="btn btn-primary">Send enquiry</button>
        {status && <p className="text-sm text-ocean">{status}</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
      </form>
    </main>
  );
}
