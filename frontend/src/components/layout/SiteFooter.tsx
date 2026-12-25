import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { notifyError, notifySuccess } from "../../lib/notify";
import { getCategories, subscribeNewsletter } from "../../services/api";

type SiteFooterProps = {
  phone?: string;
  email?: string;
  brandName?: string;
  tagline?: string;
  ownerName?: string;
};

export function SiteFooter({ phone, email, brandName, tagline, ownerName }: SiteFooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [message, setMessage] = useState("");
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });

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
      <div className="site-wrap grid gap-8 py-12 md:grid-cols-4">
        <div>
          {brandName && <p className="text-sm tracking-[0.22em] uppercase">{brandName}</p>}
          {tagline && <p className="mt-3 text-sm text-white/70">{tagline}</p>}
          {ownerName && <p className="mt-3 text-sm text-white/70">Owner: {ownerName}</p>}
        </div>
        <div className="text-sm">
          <p className="text-white/60">Explore</p>
          <Link className="mt-2 block" to="/trips">Upcoming trips</Link>
          {(categories.data ?? [])
            .filter((category) => category.slug !== "customized")
            .slice(0, 3)
            .map((category) => (
              <Link key={category.id} className="mt-2 block" to={`/trips?category=${category.slug}`}>
                {category.name}
              </Link>
            ))}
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
          {phone && <a className="mt-2 block" href={`tel:+91${phone}`}>+91 {phone}</a>}
          {email && <a className="mt-2 block" href={`mailto:${email}`}>{email}</a>}
        </div>
        <form onSubmit={onSubmit} className="text-sm">
          <p className="text-white/60">Newsletter</p>
          <label className="mt-3 block text-sm text-white/80">
            Email address
            <input
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              type="email"
              required
              placeholder="Email address"
              className="input mt-2"
            />
          </label>
          <button type="submit" className="btn btn-secondary mt-2">
            Subscribe
          </button>
          {message && <p className="mt-2 text-white/70">{message}</p>}
        </form>
      </div>
    </footer>
  );
}
