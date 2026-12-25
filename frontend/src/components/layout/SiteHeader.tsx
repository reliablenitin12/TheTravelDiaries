import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { isSuperAdmin, useSession } from "../../lib/auth";
import { notifyInfo } from "../../lib/notify";
import { getCategories, getPublicSettings } from "../../services/api";

const links = [
  ["Trips", "/trips"],
  ["Destinations", "/destinations"],
  ["Custom", "/customized"],
  ["Reviews", "/reviews"],
];

export function SiteHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  const user = useSession();
  const settings = useQuery({ queryKey: ["settings"], queryFn: getPublicSettings });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const [query, setQuery] = useState("");
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const open = menuPath === location.pathname;
  const brandName = settings.data?.brandName ?? "";
  const logoUrl = settings.data?.logoUrl ?? "/brand/logo.jpg";
  const phone = settings.data?.phone ?? "";
  const whatsapp = settings.data?.whatsapp || phone;
  const categoryLinks = (categories.data ?? [])
    .filter((category) => category.slug !== "customized")
    .slice(0, 2)
    .map((category) => [category.name, `/trips?category=${category.slug}`] as const);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    navigate(`/trips?q=${encodeURIComponent(query)}`);
    notifyInfo(query.trim() ? `Showing trips for ${query.trim()}` : "Showing all trips");
    setMenuPath(null);
  }

  return (
    <motion.header
      className={`sticky top-0 z-30 border-b border-white/10 bg-navy text-white ${scrolled ? "shadow-lg" : ""}`}
      animate={reduce ? undefined : { paddingTop: scrolled ? 0 : 2, paddingBottom: scrolled ? 0 : 2 }}
    >
      <div className="site-wrap flex flex-wrap items-center gap-3 py-3">
        <Link to="/" className="flex items-center gap-3">
          <img src={logoUrl} alt={brandName || "Home"} className="h-11 w-11 rounded-xl object-cover" />
          {brandName && <span className="hidden text-sm tracking-[0.18em] uppercase md:inline">{brandName}</span>}
        </Link>
        <form onSubmit={onSearch} className="site-search order-3 w-full min-w-[180px] md:order-none md:max-w-sm md:flex-1">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search destination or trip"
            className="bg-white px-3 text-sm text-navy outline-none"
          />
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>
        <nav className="ml-auto hidden shrink-0 items-center gap-3 text-sm lg:flex">
          {links.map(([label, href]) => (
            <NavLink key={href} to={href}>
              {label}
            </NavLink>
          ))}
          {categoryLinks.map(([label, href]) => (
            <NavLink key={href} to={href}>
              {label}
            </NavLink>
          ))}
          {phone && <a href={`tel:+91${phone}`}>Call</a>}
          {isSuperAdmin(user) && <Link to="/admin">Admin</Link>}
          <Link to={user ? "/account" : "/login"}>{user ? "Account" : "Login"}</Link>
          {whatsapp && (
            <a href={`https://wa.me/91${whatsapp}`} className="btn btn-secondary">
              WhatsApp
            </a>
          )}
        </nav>
        <button
          type="button"
          className="btn btn-on-dark ml-auto lg:hidden"
          onClick={() => setMenuPath((value) => (value === location.pathname ? null : location.pathname))}
        >
          Menu
        </button>
      </div>
      {open && (
        <motion.div
          initial={reduce ? false : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          className="border-t border-white/10 px-5 py-4 lg:hidden"
        >
          <div className="grid gap-3 text-sm">
            {links.map(([label, href]) => (
              <Link key={href} to={href} onClick={() => setMenuPath(null)}>
                {label}
              </Link>
            ))}
            {categoryLinks.map(([label, href]) => (
              <Link key={href} to={href} onClick={() => setMenuPath(null)}>
                {label}
              </Link>
            ))}
            <Link to="/corporate" onClick={() => setMenuPath(null)}>
              Corporate
            </Link>
            {isSuperAdmin(user) && (
              <Link to="/admin" onClick={() => setMenuPath(null)}>
                Admin
              </Link>
            )}
            <Link to={user ? "/account" : "/login"} onClick={() => setMenuPath(null)}>
              {user ? "Account" : "Login"}
            </Link>
            {phone && <a href={`tel:+91${phone}`}>Call +91 {phone}</a>}
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}
