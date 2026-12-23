import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { notifyError, notifySuccess } from "../../lib/notify";
import { subscribeNewsletter } from "../../services/api";

type SiteFooterProps = {
  phone: string;
  email: string;
  brandName?: string;
  tagline?: string;
  ownerName?: string;
};

export function SiteFooter({
  phone,
  email,
  brandName = "The Travel Diaries",
  tagline = "Every Journey Has a Story. Let's Create Yours.",
  ownerName = "Amit Kumar",
}: SiteFooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await subscribeNewsletter(newsletterEmail);
      setMessage("You are on the list.");
      notifySuccess("You are subscribed to the newsletter");
      setNewsletterEmail("");
    } catch {
      setMessage("Could not subscribe. Check the email and try again.");
      notifyError("Could not subscribe. Check the email and try again.");
    }
  }

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-4">
        <div>
          <p className="text-sm tracking-[0.22em] uppercase">{brandName}</p>
          <p className="mt-3 text-sm text-white/70">{tagline}</p>
          <p className="mt-3 text-sm text-white/70">Owner: {ownerName}</p>
        </div>
        <div className="text-sm">
          <p className="text-white/60">Explore</p>
          <Link className="mt-2 block" to="/trips">Upcoming trips</Link>
          <Link className="mt-2 block" to="/trips?category=treks">Himalayan treks</Link>
          <Link className="mt-2 block" to="/trips?category=all-women">All women trips</Link>
          <Link className="mt-2 block" to="/customized">Customized trips</Link>
          <Link className="mt-2 block" to="/corporate">Corporate trips</Link>
          <Link className="mt-2 block" to="/reviews">Reviews</Link>
          <Link className="mt-2 block" to="/blogs">Blogs</Link>
        </div>
        <div className="text-sm">
          <p className="text-white/60">Company</p>
          <Link className="mt-2 block" to="/about">About</Link>
          <Link className="mt-2 block" to="/faqs">FAQs</Link>
          <Link className="mt-2 block" to="/contact">Contact</Link>
          <Link className="mt-2 block" to="/policies/cancellation-policy">Cancellation policy</Link>
          <Link className="mt-2 block" to="/policies/privacy-policy">Privacy policy</Link>
          <Link className="mt-2 block" to="/policies/terms">Terms of booking</Link>
          <a className="mt-2 block" href={`tel:+91${phone}`}>+91 {phone}</a>
          <a className="mt-2 block" href={`mailto:${email}`}>{email}</a>
        </div>
        <form onSubmit={onSubmit} className="text-sm">
          <p className="text-white/60">Newsletter</p>
          <input
            value={newsletterEmail}
            onChange={(event) => setNewsletterEmail(event.target.value)}
            type="email"
            required
            placeholder="Email address"
            className="mt-3 w-full px-3 py-2 text-navy"
          />
          <button type="submit" className="mt-2 bg-sand px-4 py-2 font-medium text-navy">
            Subscribe
          </button>
          {message && <p className="mt-2 text-white/70">{message}</p>}
        </form>
      </div>
    </footer>
  );
}
