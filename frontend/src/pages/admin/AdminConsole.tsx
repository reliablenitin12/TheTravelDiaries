import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Filter,
  IndianRupee,
  LayoutDashboard,
  LifeBuoy,
  Map,
  MessageSquare,
  Mountain,
  Plus,
  Save,
  Settings,
  Star,
  TicketPercent,
  Users,
} from "lucide-react";
import { AdminFade, AdminTabs, CountValue, CreateCard, EmptyState, ExpandCard, Field, MoreOptions, PanelHeader, RequiredMark, SearchField, StatusPill } from "../../components/admin/AdminUi";
import { DestinationImagesField, ImageField } from "../../components/admin/ImageField";
import { PageLoader } from "../../components/motion/PageLoader";
import { getApiErrorMessage } from "../../lib/apiError";
import { clearSession, getToken, isSuperAdmin, setSession, useSession } from "../../lib/auth";
import { formatDate, formatInr } from "../../lib/money";
import { confirmAction, confirmDelete } from "../../lib/confirm";
import { notifyError, notifySuccess } from "../../lib/notify";
import { getMe } from "../../services/api";
import {
  createAdminBanner,
  createAdminBlog,
  createAdminCategory,
  createAdminCoupon,
  createAdminDeparture,
  createAdminDestination,
  createAdminFaq,
  createAdminNotification,
  createAdminReview,
  createAdminSection,
  createAdminTestimonial,
  createAdminTicket,
  createAdminTrip,
  createAdminTripType,
  createAdminUser,
  deleteAdminBanner,
  deleteAdminBlog,
  deleteAdminCategory,
  deleteAdminCoupon,
  deleteAdminDeparture,
  deleteAdminDestination,
  deleteAdminEnquiry,
  deleteAdminFaq,
  deleteAdminNotification,
  deleteAdminReview,
  deleteAdminSection,
  deleteAdminSubscriber,
  deleteAdminTestimonial,
  deleteAdminTicket,
  deleteAdminTrip,
  deleteAdminTripType,
  deleteAdminUpload,
  deleteAdminUser,
  deleteAdminWishlist,
  getAdminAudit,
  getAdminBanners,
  getAdminBlogs,
  getAdminBookings,
  getAdminCategories,
  getAdminCoupons,
  getAdminDashboard,
  getAdminDestinations,
  getAdminEnquiries,
  getAdminFaqs,
  getAdminNewsletter,
  getAdminNotifications,
  getAdminPages,
  getAdminPayments,
  getAdminReviews,
  getAdminSections,
  getAdminSettings,
  getAdminTestimonials,
  getAdminTickets,
  getAdminTrip,
  getAdminTrips,
  getAdminTripTypes,
  getAdminUploads,
  getAdminUsers,
  getAdminWishlists,
  markAdminNotificationsRead,
  confirmAdminPayment,
  rejectAdminPayment,
  saveAdminItinerary,
  saveAdminPage,
  saveAdminSettings,
  saveAdminTripLists,
  saveAdminTripPricing,
  updateAdminBanner,
  updateAdminBlog,
  updateAdminBooking,
  updateAdminCategory,
  updateAdminCoupon,
  updateAdminDeparture,
  updateAdminDestination,
  updateAdminEnquiry,
  updateAdminFaq,
  updateAdminNotification,
  updateAdminReview,
  updateAdminSection,
  updateAdminTestimonial,
  updateAdminTicket,
  updateAdminTrip,
  updateAdminTripType,
  updateAdminUser,
} from "../../services/adminApi";

const navGroups = [
  { label: "Home", items: [["dashboard", "Dashboard", "See what needs attention today"]] },
  {
    label: "Inbox",
    items: [
      ["enquiries", "Queries", "Traveller messages"],
      ["notifications", "Notifications", "Alerts you send"],
      ["tickets", "Support", "Help requests"],
    ],
  },
  {
    label: "Sales",
    items: [
      ["bookings", "Bookings", "See who booked and confirm payment"],
      ["payments", "Payments", "Money received"],
      ["coupons", "Coupons", "Discounts"],
    ],
  },
  {
    label: "Catalog",
    items: [
      ["trips", "Trips", "Journeys, prices, dates"],
      ["destinations", "Destinations", "Places you sell"],
    ],
  },
  {
    label: "People",
    items: [
      ["users", "Users", "Travellers and staff"],
      ["reviews", "Reviews", "Guest feedback"],
    ],
  },
  {
    label: "Website",
    items: [
      ["content", "Content", "Blogs, FAQs, pages"],
      ["settings", "Settings", "Brand and contact"],
      ["audit", "Audit", "Who changed what"],
    ],
  },
] as const;

type Section = (typeof navGroups)[number]["items"][number][0];

const navIcons = {
  dashboard: LayoutDashboard,
  enquiries: MessageSquare,
  notifications: Bell,
  tickets: LifeBuoy,
  bookings: CalendarCheck,
  payments: IndianRupee,
  coupons: TicketPercent,
  trips: Map,
  destinations: Mountain,
  users: Users,
  reviews: Star,
  content: FileText,
  settings: Settings,
  audit: ClipboardList,
} as const;

const settingFields = [
  "brandName",
  "ownerName",
  "phone",
  "whatsapp",
  "email",
  "upiId",
  "defaultAdvancePaise",
  "tagline",
  "heroEyebrow",
  "searchPlaceholder",
  "groupAgeValue",
  "groupAgeLabel",
  "featuredTitle",
  "bestsellersTitle",
  "upcomingTitle",
  "backpackingTitle",
  "treksTitle",
  "internationalTitle",
  "destinationsTitle",
  "customTitle",
  "customBody",
  "customCta",
  "corporateCta",
  "valueProp1",
  "valueProp2",
  "valueProp3",
  "valueProp4",
  "storiesTitle",
  "blogsTitle",
  "faqTitle",
  "tripsPageTitle",
  "tripsPageIntro",
];

const settingLabels: Record<string, string> = {
  brandName: "Brand name",
  ownerName: "Owner name",
  phone: "Phone",
  whatsapp: "WhatsApp",
  email: "Email",
  upiId: "Business UPI ID for PhonePe",
  defaultAdvancePaise: "Seat booking amount in paise",
  tagline: "Tagline",
  heroEyebrow: "Homepage eyebrow",
  searchPlaceholder: "Search placeholder",
  groupAgeValue: "Group age value",
  groupAgeLabel: "Group age label",
  featuredTitle: "Featured trips title",
  bestsellersTitle: "Bestsellers title",
  upcomingTitle: "Upcoming trips title",
  backpackingTitle: "Backpacking title",
  treksTitle: "Treks title",
  internationalTitle: "International title",
  destinationsTitle: "Destinations title",
  customTitle: "Custom trip title",
  customBody: "Custom trip text",
  customCta: "Custom trip button",
  corporateCta: "Corporate button",
  valueProp1: "Value point 1",
  valueProp2: "Value point 2",
  valueProp3: "Value point 3",
  valueProp4: "Value point 4",
  storiesTitle: "Stories title",
  blogsTitle: "Blogs title",
  faqTitle: "FAQ title",
  tripsPageTitle: "Trips page title",
  tripsPageIntro: "Trips page intro",
};

const settingExamples: Record<string, string> = {
  brandName: "Example: The Travel Diaries",
  ownerName: "Example: Amit Kumar",
  phone: "Example: 9103369258",
  whatsapp: "Example: 9103369258",
  email: "Example: workwiththetraveldiaries@gmail.com",
  upiId: "Example: 9103369258@paytm",
  defaultAdvancePaise: "Example: 100",
  tagline: "Example: Every Journey Has a Story. Let's Create Yours.",
  heroEyebrow: "Example: Group trips from India",
  searchPlaceholder: "Example: Search Kashmir, Manali, treks",
  groupAgeValue: "Example: 18-35",
  groupAgeLabel: "Example: Traveller age",
  featuredTitle: "Example: Featured journeys",
  bestsellersTitle: "Example: Bestsellers",
  upcomingTitle: "Example: Upcoming trips",
  backpackingTitle: "Example: Backpacking trips",
  treksTitle: "Example: Himalayan treks",
  internationalTitle: "Example: International trips",
  destinationsTitle: "Example: Destinations",
  customTitle: "Example: Plan a custom trip",
  customBody: "Example: Tell us the dates and we will design the route.",
  customCta: "Example: Plan my trip",
  corporateCta: "Example: Plan a team trip",
  valueProp1: "Example: Small groups",
  valueProp2: "Example: Local captains",
  valueProp3: "Example: Clear prices",
  valueProp4: "Example: Easy booking",
  storiesTitle: "Example: Traveller stories",
  blogsTitle: "Example: Travel notes",
  faqTitle: "Example: Common questions",
  tripsPageTitle: "Example: All trips",
  tripsPageIntro: "Example: Pick a destination, date, and sharing type.",
};

function friendlyRole(value: string) {
  if (value === "SUPER_ADMIN") return "Super Admin";
  if (value === "SUPPORT_EXECUTIVE") return "Support executive";
  return value ? value.replaceAll("_", " ") : "Traveller";
}

function asText(value: unknown) {
  return value == null ? "" : String(value);
}

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Live on website",
  UNPUBLISHED: "Hidden",
  ARCHIVED: "Archived",
  NEW: "New",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  PENDING_PAYMENT: "Waiting for payment",
  PARTIALLY_PAID: "Advance paid",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  OPEN: "Open",
  FILLING_FAST: "Filling fast",
  SOLD_OUT: "Sold out",
  CAPTURED: "Received",
  FAILED: "Not received",
  ACTIVE: "Active",
  BLOCKED: "Blocked",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
  WAITING_ON_CUSTOMER: "Waiting for traveller",
  PENDING: "Waiting for confirmation",
  DOMESTIC: "India",
  INTERNATIONAL: "International",
};

function friendlyStatus(value: unknown) {
  const key = asText(value);
  return statusLabels[key] ?? key.replaceAll("_", " ");
}


function assertTripBasics(form: FormData) {
  const title = String(form.get("title") || "").trim();
  const summary = String(form.get("summary") || "").trim();
  const description = String(form.get("description") || "").trim();
  const nights = Number(form.get("durationNights"));
  const days = Number(form.get("durationDays"));
  const price = Number(form.get("price"));
  const compareAt = optionalNumber(form.get("compareAt"));
  if (title.length < 3) throw new Error("Trip title needs at least 3 letters. Example: Kashmir Winter Journey");
  if (summary.length < 4) throw new Error("Short summary needs at least 4 letters. Example: 5 nights of snow and houseboats");
  if (description.length < 4) throw new Error("Full description needs at least 4 letters.");
  if (!Number.isInteger(nights) || nights < 1) throw new Error("Nights must be 1 or more. Example: 4");
  if (!Number.isInteger(days) || days < 1) throw new Error("Days must be 1 or more. Example: 5");
  if (days < nights) throw new Error("Days should be the same as nights, or one more. Example: 4 nights and 5 days");
  if (!Number.isFinite(price) || price <= 0) throw new Error("Price must be more than 0. Example: 18999");
  if (compareAt != null && compareAt <= price) throw new Error("Old price should be higher than the selling price. Example: 21999");
}

function cardOpen(openId: string, id: string, index: number) {
  if (openId === "closed") return false;
  if (!openId) return index === 0;
  return openId === id;
}

function asId(row: Record<string, unknown>) {
  return asText(row.id);
}

function rupees(paise: unknown) {
  return Number(paise ?? 0) / 100;
}

function lines(value: FormDataEntryValue | null) {
  return String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function optionalNumber(value: FormDataEntryValue | null) {
  const text = String(value || "").trim();
  return text ? Number(text) : null;
}

function matches(query: string, ...values: unknown[]) {
  if (!query.trim()) return true;
  return values.map((value) => asText(value).toLowerCase()).join(" ").includes(query.trim().toLowerCase());
}

function publishedDestinations(rows: Array<Record<string, unknown>> | undefined) {
  return (rows ?? []).filter((row) => row.isPublished !== false);
}

async function resolveDestinationId(choice: string, typedName: string, rows: Array<Record<string, unknown>>) {
  if (choice && choice !== "other") return choice;
  const name = typedName.trim();
  if (name.length < 2) throw new Error("Type a destination name. Example: Spiti Valley");
  const existing = rows.find((row) => asText(row.name).toLowerCase() === name.toLowerCase());
  if (existing) return asId(existing);
  const created = (await createAdminDestination({
    name,
    scope: "DOMESTIC",
    summary: `${name} journeys`,
    description: `Trips to ${name}`,
    isPublished: true,
  })) as Record<string, unknown>;
  return asId(created);
}

const DEFAULT_TRIP_BADGES = [
  "Bestseller",
  "New",
  "Trending",
  "Filling Fast",
  "Limited seats",
  "Weekend special",
  "Early bird",
  "Last few seats",
];

function badgeOptions(trips: Array<Record<string, unknown>> | undefined, current = "") {
  const used = (trips ?? []).map((row) => asText(row.badge)).filter(Boolean);
  return [...new Set([...DEFAULT_TRIP_BADGES, ...used, current].filter(Boolean))];
}

function resolveBadge(choice: string, typedName: string) {
  if (!choice) return "";
  if (choice !== "other") return choice;
  return typedName.trim();
}

function badgeChoice(value: string, options: string[]) {
  if (!value) return "";
  return options.includes(value) ? value : "other";
}

const indiaRegions = ["North India", "South India", "North East"] as const;
const destinationFilters: Array<[string, string]> = [
  ["all", "All destinations"],
  ["live", "Live on website"],
  ["hidden", "Hidden"],
  ["North India", "North India"],
  ["South India", "South India"],
  ["North East", "North East"],
];

function destinationFilterMatch(filter: string, row: Record<string, unknown>) {
  if (filter === "all") return true;
  if (filter === "live") return Boolean(row.isPublished);
  if (filter === "hidden") return !row.isPublished;
  return asText(row.region) === filter;
}

function destinationImagesFromForm(form: FormData) {
  return form
    .getAll("images")
    .map(String)
    .map((url) => url.trim())
    .filter(Boolean)
    .filter((url, index, all) => all.indexOf(url) === index)
    .slice(0, 5);
}

function destinationPlaceFromForm(form: FormData) {
  if (!form.get("inIndia")) throw new Error("Please keep India selected. International destinations are not available yet.");
  const region = String(form.get("region") || "").trim();
  if (!indiaRegions.includes(region as (typeof indiaRegions)[number])) {
    throw new Error("Please choose North India, South India, or North East.");
  }
  return { scope: "DOMESTIC", region };
}

function DestinationPlaceFields({ defaultRegion = "" }: { defaultRegion?: string }) {
  const [inIndia, setInIndia] = useState(true);
  const [region, setRegion] = useState(indiaRegions.includes(defaultRegion as (typeof indiaRegions)[number]) ? defaultRegion : "");
  return (
    <div className="grid gap-3">
      <input type="hidden" name="scope" value="DOMESTIC" />
      <div className="admin-field">
        <span className="admin-field-label">
          Where is it? <RequiredMark />
        </span>
        <div className="admin-choice-group">
          <label className="admin-choice">
            <input name="inIndia" type="checkbox" checked={inIndia} onChange={(event) => setInIndia(event.target.checked)} />
            India
          </label>
        </div>
      </div>
      {inIndia ? (
        <div className="admin-field">
          <span className="admin-field-label">
            Which part of India? <RequiredMark />
          </span>
          <div className="admin-choice-group">
            <div className="admin-choice-row">
              {indiaRegions.map((item) => (
                <label key={item} className="admin-choice">
                  <input
                    name="region"
                    type="checkbox"
                    value={item}
                    checked={region === item}
                    onChange={() => setRegion((current) => (current === item ? "" : item))}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="admin-field-hint">International destinations are not available yet. Keep India selected.</p>
      )}
    </div>
  );
}

function destinationImageUrls(row: Record<string, unknown>) {
  const images = ((row.images as Array<{ url?: string }> | undefined) ?? []).map((item) => item.url || "").filter(Boolean);
  if (images.length) return images;
  const hero = asText(row.heroImageUrl);
  return hero ? [hero] : [];
}

function BadgePicker({
  options,
  choice,
  typedName,
  onChoice,
  onTypedName,
}: {
  options: string[];
  choice: string;
  typedName: string;
  onChoice: (value: string) => void;
  onTypedName: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <Field label="Badge">
        <select name="badgeChoice" value={choice} onChange={(event) => onChoice(event.target.value)} className="admin-input">
          <option value="">No badge</option>
          {options.map((badge) => (
            <option key={badge} value={badge}>
              {badge}
            </option>
          ))}
          <option value="other">Other</option>
        </select>
      </Field>
      {choice === "other" && (
        <Field label="Custom badge name" required>
          <input
            name="badgeOther"
            required
            value={typedName}
            onChange={(event) => onTypedName(event.target.value)}
            placeholder="Example: Snow special"
            className="admin-input"
          />
        </Field>
      )}
    </div>
  );
}

function DestinationPicker({
  destinations,
  choice,
  typedName,
  onChoice,
  onTypedName,
}: {
  destinations: Array<Record<string, unknown>>;
  choice: string;
  typedName: string;
  onChoice: (value: string) => void;
  onTypedName: (value: string) => void;
}) {
  const published = publishedDestinations(destinations);
  const showText = !published.length || choice === "other";
  return (
    <div className="grid gap-2">
      {published.length > 0 && (
        <Field label="Destination" required>
          <select
            name="destinationId"
            required={!showText}
            value={choice}
            onChange={(event) => onChoice(event.target.value)}
            className="admin-input"
          >
            <option value="">Choose a destination</option>
            {published.map((row) => (
              <option key={asId(row)} value={asId(row)}>
                {asText(row.name)}
              </option>
            ))}
            <option value="other">Other</option>
          </select>
        </Field>
      )}
      {showText && (
        <Field label="Destination name" required>
          <input
            name="destinationName"
            required
            value={typedName}
            onChange={(event) => onTypedName(event.target.value)}
            placeholder="Example: Spiti Valley"
            className="admin-input"
          />
        </Field>
      )}
    </div>
  );
}

export function AdminConsole() {
  const user = useSession();
  const token = getToken();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [navOpen, setNavOpen] = useState(false);
  const section = (params.get("section") as Section) || "dashboard";
  const me = useQuery({
    queryKey: ["auth-me", token],
    queryFn: getMe,
    enabled: Boolean(user && token),
    retry: false,
  });

  useEffect(() => {
    if (me.data && token) setSession(token, me.data);
  }, [me.data, token]);

  if (!user || !token) return <Navigate to="/login" replace />;
  if (me.isLoading) return <PageLoader label="Checking Super Admin access…" />;
  if (!isSuperAdmin(me.data ?? null)) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Super Admin only</h1>
        <p className="mt-3 text-slate-600">This console is reserved for the Super Admin account.</p>
        <Link to="/account" className="mt-6 inline-block text-ocean">
          Back to account
        </Link>
      </main>
    );
  }

  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <div className="admin-brand">
          <img src="/brand/logo.jpg" alt="" className="admin-brand-logo" />
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">The Travel Diaries</p>
            <h1 className="font-[family-name:var(--font-display)] text-2xl">Super Admin</h1>
          </div>
        </div>
        <div className="admin-topbar-actions text-sm">
          <span className="admin-user-chip">{user.fullName}</span>
          <Link to="/" className="admin-btn-ghost">
            View website
          </Link>
          <button
            type="button"
            className="admin-btn-ghost"
            onClick={() => {
              clearSession();
              notifySuccess("You have logged out successfully");
              navigate("/login");
            }}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="admin-shell">
        <button type="button" className="admin-btn admin-menu-toggle" onClick={() => setNavOpen((open) => !open)}>
          {navOpen ? "Close menu" : "Open menu"}
        </button>
        <aside className={`admin-nav ${navOpen ? "is-open" : ""}`}>
          <div className="admin-nav-intro">
            <p>Control room</p>
            <p>Choose a job. You can change everything from here.</p>
          </div>
          {navGroups.map((group) => (
            <div key={group.label} className="admin-nav-group">
              <p className="admin-nav-label">{group.label}</p>
              {group.items.map(([id, label, hint]) => {
                const Icon = navIcons[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={section === id ? "page" : undefined}
                    aria-label={label}
                    title={hint}
                    onClick={() => {
                      setParams({ section: id });
                      setNavOpen(false);
                    }}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className="admin-nav-copy">
                      <strong>{label}</strong>
                      <span>{hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>
        <section className="admin-main">
          <AdminFade id={section}>
            {section === "dashboard" && (
              <DashboardPanel
                name={user.fullName}
                onOpen={(next) => {
                  setParams({ section: next });
                  setNavOpen(false);
                }}
              />
            )}
            {section === "enquiries" && <EnquiriesPanel />}
            {section === "notifications" && <NotificationsPanel />}
            {section === "bookings" && <BookingsPanel />}
            {section === "payments" && <PaymentsPanel />}
            {section === "trips" && <TripsPanel />}
            {section === "destinations" && <DestinationsPanel />}
            {section === "users" && <UsersPanel />}
            {section === "tickets" && <TicketsPanel />}
            {section === "reviews" && <ReviewsPanel />}
            {section === "content" && <ContentPanel />}
            {section === "coupons" && <CouponsPanel />}
            {section === "settings" && <SettingsPanel />}
            {section === "audit" && <AuditPanel />}
          </AdminFade>
        </section>
      </main>
    </div>
  );
}

function useAdminAction() {
  const client = useQueryClient();
  return async (work: () => Promise<unknown>, success: string) => {
    try {
      await work();
      await client.invalidateQueries();
      notifySuccess(success);
      return true;
    } catch (error) {
      notifyError(error instanceof Error && error.message ? error.message : getApiErrorMessage(error, "Could not save that change. Try again."));
      return false;
    }
  };
}

function DashboardPanel({ name, onOpen }: { name: string; onOpen: (section: Section) => void }) {
  const dashboard = useQuery({ queryKey: ["admin-dashboard"], queryFn: getAdminDashboard });
  if (dashboard.isLoading) return <PageLoader label="Loading dashboard…" />;
  if (dashboard.isError || !dashboard.data) return <p>Could not load the dashboard.</p>;
  const cards: Array<[string, number, Section, string, typeof MessageSquare]> = [
    ["New queries", dashboard.data.newEnquiries, "enquiries", "Open the inbox", MessageSquare],
    ["Bookings", dashboard.data.bookings, "bookings", "See who booked", CalendarCheck],
    ["Payments", dashboard.data.payments, "payments", "Check money received", IndianRupee],
    ["Travellers", dashboard.data.users, "users", "Manage accounts", Users],
    ["Trips", dashboard.data.trips, "trips", "Add or edit journeys", Map],
    ["Unread alerts", dashboard.data.unreadNotifications, "notifications", "Clear notifications", Bell],
  ];
  return (
    <div>
      <div className="admin-welcome">
        <p>Welcome back, {name}</p>
        <h2>Today at a glance</h2>
        <p>Tap a card to jump straight to that work.</p>
      </div>
      {dashboard.data.trips === 0 ? (
        <article className="admin-card admin-start">
          <p className="admin-start-kicker">Ready when you are</p>
          <h3>Add your first destination and trip</h3>
          <p>The website stays empty until you publish a place and a journey. Nothing is pre-filled.</p>
          <div className="admin-start-actions">
            <button type="button" className="admin-btn" onClick={() => onOpen("destinations")}>
              Add a destination
            </button>
            <button type="button" className="admin-btn-ghost" onClick={() => onOpen("trips")}>
              Add a trip
            </button>
          </div>
        </article>
      ) : null}
      <div className="admin-quick">
        <button type="button" onClick={() => onOpen("trips")}>
          <Map size={18} aria-hidden="true" />
          <strong>Add a trip</strong>
          <span>Prices, photos, dates</span>
        </button>
        <button type="button" onClick={() => onOpen("enquiries")}>
          <MessageSquare size={18} aria-hidden="true" />
          <strong>Answer queries</strong>
          <span>Traveller messages</span>
        </button>
        <button type="button" onClick={() => onOpen("bookings")}>
          <CalendarCheck size={18} aria-hidden="true" />
          <strong>See bookings</strong>
          <span>Who booked and who paid</span>
        </button>
        <button type="button" onClick={() => onOpen("content")}>
          <FileText size={18} aria-hidden="true" />
          <strong>Edit website</strong>
          <span>Banners, blogs, pages</span>
        </button>
      </div>
      <article className="admin-card admin-money">
        <div>
          <p>Money received</p>
          <strong>{formatInr(dashboard.data.capturedPaise)}</strong>
        </div>
        <button type="button" className="admin-btn-ghost" onClick={() => onOpen("payments")}>
          Check payments
        </button>
      </article>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value, next, hint, Icon]) => (
          <button key={label} type="button" className="admin-stat" onClick={() => onOpen(next)}>
            <div className="admin-stat-top">
              <p className="text-sm text-slate-500">{label}</p>
              <span className="admin-stat-icon">
                <Icon size={16} aria-hidden="true" />
              </span>
            </div>
            <CountValue value={value} />
            <p className="text-sm text-ocean">{hint}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function EnquiriesPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-enquiries"], queryFn: getAdminEnquiries });
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  if (list.isLoading) return <PageLoader label="Loading queries…" />;
  if (list.isError) return <p>Could not load queries.</p>;
  const rows = (list.data ?? []).filter((row) => matches(query, row.name, row.email, row.phone, row.destination, row.message, row.status));
  return (
    <div>
      <PanelHeader title="Queries" hint="These are messages from travellers. Update the details, then mark the query resolved." />
      <SearchField value={query} onChange={setQuery} placeholder="Example: Asha or Manali" />
      <div className="mt-4 grid gap-3">
        {rows.map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.name)}
            meta={`${asText(row.type)} · ${friendlyStatus(row.status)}`}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () =>
                    updateAdminEnquiry(asId(row), {
                      name: String(form.get("name")),
                      email: String(form.get("email")),
                      phone: String(form.get("phone")),
                      destination: String(form.get("destination") || ""),
                      message: String(form.get("message") || ""),
                      status: String(form.get("status")),
                    }),
                  "Query updated",
                );
              }}
            >
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {asText(row.name)} · {asText(row.type)} <StatusPill value={asText(row.status)} />
              </p>
              <Field label="Name" required><input name="name" required defaultValue={asText(row.name)} placeholder="Example: Asha Rao" className="admin-input" /></Field>
              <Field label="Email"><input name="email" type="email" defaultValue={asText(row.email)} placeholder="Example: asha@email.com" className="admin-input" /></Field>
              <Field label="Phone"><input name="phone" inputMode="tel" pattern="[6-9][0-9]{9}" defaultValue={asText(row.phone)} placeholder="Example: 9876543210" className="admin-input" /></Field>
              <Field label="Destination"><input name="destination" defaultValue={asText(row.destination)} placeholder="Example: Kashmir" className="admin-input" /></Field>
              <Field label="Message"><textarea name="message" defaultValue={asText(row.message)} placeholder="Example: Please call me about the Kashmir trip" className="admin-input" /></Field>
              <Field label="Status" required>
                <select name="status" required defaultValue={asText(row.status)} className="admin-input">
                  {["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((status) => (
                    <option key={status} value={status}>{friendlyStatus(status)}</option>
                  ))}
                </select>
              </Field>
              <button type="submit" className="admin-btn">
                Save query
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {["IN_PROGRESS", "RESOLVED", "CLOSED"].map((status) => (
                <button
                  key={status}
                  type="button"
                  className="admin-btn-ghost"
                  onClick={() => run(() => updateAdminEnquiry(asId(row), status), "Query updated")}
                >
                  Mark {friendlyStatus(status).toLowerCase()}
                </button>
              ))}
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(`query from ${asText(row.name)}`))) return;
                  void run(() => deleteAdminEnquiry(asId(row)), "Query deleted");
                }}
              >
                Delete
              </button>
            </div>
          </ExpandCard>
        ))}
        {!rows.length && <EmptyState>{query ? "No queries match that search." : "No queries yet."}</EmptyState>}
      </div>
    </div>
  );
}

function NotificationsPanel() {
  const run = useAdminAction();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
  const list = useQuery({ queryKey: ["admin-notifications"], queryFn: getAdminNotifications });
  const [openId, setOpenId] = useState("");
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminNotification({
          userId: String(form.get("userId")),
          title: String(form.get("title")),
          body: String(form.get("body")),
        }),
      "Notification sent",
    );
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading notifications…" />;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <PanelHeader title="Notifications" hint="Send a note to one traveller, or edit alerts that already went out." />
        <button type="button" className="admin-btn-ghost" onClick={() => run(() => markAdminNotificationsRead(), "All alerts marked read")}>
          Mark mine read
        </button>
      </div>
      <form onSubmit={onCreate} className="admin-card mt-4 grid gap-3 md:grid-cols-4">
        <Field label="Traveller" required>
          <select name="userId" required className="admin-input">
            <option value="">Send to traveller</option>
            {(users.data ?? []).map((row) => (
              <option key={asId(row)} value={asId(row)}>
                {asText(row.fullName)} · {asText(row.email)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Title" required><input name="title" required placeholder="Example: Your Kashmir trip is confirmed" className="admin-input" /></Field>
        <Field label="Message" required><input name="body" required placeholder="Example: Please pay the advance to lock your seats." className="admin-input" /></Field>
        <button type="submit" className="admin-btn">
          Send
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.title)}
            meta={asText((row.user as { email?: string } | undefined)?.email)}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () => updateAdminNotification(asId(row), { title: String(form.get("title")), body: String(form.get("body")), isRead: form.get("isRead") === "on" }),
                  "Notification updated",
                );
              }}
            >
              <Field label="Title" required><input name="title" required defaultValue={asText(row.title)} placeholder="Example: Your Kashmir trip is confirmed" className="admin-input" /></Field>
              <Field label="Message" required><textarea name="body" required defaultValue={asText(row.body)} placeholder="Example: Please pay the advance to lock your seats." className="admin-input" /></Field>
              <Field label="Read">
                <label className="admin-choice"><input name="isRead" type="checkbox" defaultChecked={Boolean(row.isRead)} /> Already read</label>
              </Field>
              <p className="text-xs text-slate-500">{asText((row.user as { email?: string } | undefined)?.email)}</p>
              <button type="submit" className="admin-btn">
                Save notification
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminNotification(asId(row), true), "Marked read")}>
                Mark read
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.title) || "this notification"))) return;
                  void run(() => deleteAdminNotification(asId(row)), "Notification deleted");
                }}
              >
                Delete
              </button>
            </div>
          </ExpandCard>
        ))}
        {!(list.data ?? []).length && <EmptyState>No notifications yet. Send one above.</EmptyState>}
      </div>
    </div>
  );
}

function bookingPayments(row: Record<string, unknown>) {
  return (row.payments as Array<Record<string, unknown>> | undefined) ?? [];
}

function bookingHasPendingPayment(row: Record<string, unknown>) {
  return bookingPayments(row).some((payment) => asText(payment.status) === "PENDING");
}

function bookingReceivedPaise(row: Record<string, unknown>) {
  const captured = bookingPayments(row)
    .filter((payment) => asText(payment.status) === "CAPTURED")
    .reduce((sum, payment) => sum + Number(payment.amountPaise ?? 0), 0);
  return captured || Number(row.amountPaidPaise ?? 0);
}

function bookingFilterMatch(filter: string, row: Record<string, unknown>) {
  const status = asText(row.status);
  if (filter === "waiting") return status === "PENDING_PAYMENT" || status === "PARTIALLY_PAID" || bookingHasPendingPayment(row);
  if (filter === "confirmed") return status === "CONFIRMED" || status === "COMPLETED";
  if (filter === "cancelled") return status === "CANCELLED" || status === "REFUNDED";
  return true;
}

function paymentWhen(value: unknown) {
  return value ? formatDate(String(value)) : "";
}

function BookingsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-bookings"], queryFn: getAdminBookings, refetchInterval: 8000 });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  if (list.isLoading) return <PageLoader label="Loading bookings…" />;
  if (list.isError) return <p>Could not load bookings.</p>;
  const allRows = list.data ?? [];
  const waitingCount = allRows.filter((row) => bookingFilterMatch("waiting", row)).length;
  const rows = allRows.filter((row) => {
    const payments = bookingPayments(row);
    return (
      bookingFilterMatch(filter, row) &&
      matches(
        query,
        row.bookingNumber,
        row.status,
        friendlyStatus(row.status),
        (row.user as { fullName?: string } | undefined)?.fullName,
        (row.user as { email?: string } | undefined)?.email,
        (row.user as { phone?: string } | undefined)?.phone,
        (row.trip as { title?: string } | undefined)?.title,
        payments.map((payment) => payment.providerPaymentId).join(" "),
      )
    );
  });
  return (
    <div>
      <PanelHeader
        title="Bookings"
        hint={
          waitingCount
            ? `${waitingCount} booking${waitingCount === 1 ? "" : "s"} waiting. Confirm a payment only after you see the money in PhonePe.`
            : "See who booked, how much is received, how much is pending, and every payment on that booking."
        }
      />
      <SearchField value={query} onChange={setQuery} placeholder="Example: Asha, TTD1, or UPI number" />
      <div className="mt-4">
        <AdminTabs
          tabs={[
            ["waiting", `Waiting (${waitingCount})`],
            ["confirmed", "Confirmed"],
            ["cancelled", "Cancelled"],
            ["all", "All"],
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <div className="grid gap-3">
        {rows.map((row) => {
          const travellers = (row.travellers as Array<Record<string, unknown>> | undefined) ?? [];
          const payments = bookingPayments(row);
          const status = asText(row.status);
          const pendingPayments = payments.filter((payment) => asText(payment.status) === "PENDING");
          const closed = ["CANCELLED", "EXPIRED", "REFUNDED", "COMPLETED"].includes(status);
          const guest =
            asText(travellers[0]?.fullName) || asText((row.user as { fullName?: string } | undefined)?.fullName) || "Traveller";
          const tripTitle = asText((row.trip as { title?: string } | undefined)?.title) || "Trip";
          const phone = asText((row.user as { phone?: string } | undefined)?.phone) || asText(travellers[0]?.phone);
          const email = asText((row.user as { email?: string } | undefined)?.email);
          const receivedPaise = bookingReceivedPaise(row);
          const pendingPaise = Math.max(Number(row.totalPaise ?? 0) - receivedPaise, 0);
          const awaitingPaise = pendingPayments.reduce((sum, payment) => sum + Number(payment.amountPaise ?? 0), 0);
          return (
            <article key={asId(row)} className="admin-card admin-booking-card">
              <div className="admin-booking-top">
                <div>
                  <p className="admin-booking-guest">{guest}</p>
                  <p className="admin-booking-trip">{tripTitle}</p>
                </div>
                <StatusPill value={status} />
              </div>
              <p className="admin-booking-meta">
                {asText(row.bookingNumber)}
                {phone ? ` · ${phone}` : ""}
                {email ? ` · ${email}` : ""}
              </p>
              <p className="admin-booking-meta">
                {asText((row.batch as { startDate?: string } | undefined)?.startDate)
                  ? formatDate(asText((row.batch as { startDate?: string }).startDate))
                  : "Date not set"}
                {` · ${asText(row.occupancy) || "Seat"} · ${asText(row.travellerCount) || travellers.length || 1} traveller${Number(row.travellerCount ?? travellers.length) === 1 ? "" : "s"}`}
              </p>
              <p className="admin-booking-money">
                Received {formatInr(receivedPaise)} · Pending {formatInr(pendingPaise)} · Trip total {formatInr(Number(row.totalPaise ?? 0))}
                {awaitingPaise ? ` · Waiting to confirm ${formatInr(awaitingPaise)}` : ""}
              </p>
              {payments.length ? (
                <ul className="admin-payment-list">
                  {payments.map((payment) => (
                    <li key={asId(payment)} className="admin-payment-row">
                      <div>
                        <p className="admin-booking-upi">
                          {formatInr(Number(payment.amountPaise ?? 0))} · {asText(payment.providerPaymentId) || "No UPI reference"}
                        </p>
                        <p className="admin-booking-meta">
                          {friendlyStatus(payment.status)}
                          {payment.createdAt ? ` · ${paymentWhen(payment.createdAt)}` : ""}
                        </p>
                      </div>
                      {asText(payment.status) === "PENDING" ? (
                        <div className="admin-booking-actions">
                          {!closed ? (
                            <button
                              type="button"
                              className="admin-btn"
                              onClick={async () => {
                                if (!(await confirmAction({ title: "Confirm payment", message: `Did you receive ${formatInr(Number(payment.amountPaise ?? 0))} for ${asText(row.bookingNumber)}? Check PhonePe first.`, confirmLabel: "Yes, I received it" }))) return;
                                void run(() => confirmAdminPayment(asId(payment)), "Payment marked received");
                              }}
                            >
                              Yes, received
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={async () => {
                              if (!(await confirmAction({ title: "Payment not received", message: "Mark this payment as not received? The traveller can pay again.", confirmLabel: "Yes, mark not received", tone: "danger" }))) return;
                              void run(() => rejectAdminPayment(asId(payment)), "Payment marked not received");
                            }}
                          >
                            Not received
                          </button>
                        </div>
                      ) : (
                        <p className="admin-booking-meta">Payment details cannot be changed.</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-booking-meta">No payment submitted yet.</p>
              )}
              {travellers.length ? (
                <p className="admin-booking-meta">
                  Travellers:{" "}
                  {travellers
                    .map((traveller) => `${asText(traveller.fullName)}${traveller.phone ? ` · ${asText(traveller.phone)}` : ""}`)
                    .join(", ")}
                </p>
              ) : null}
              <div className="admin-booking-actions">
                {status === "CONFIRMED" ? (
                  <button type="button" className="admin-btn" onClick={() => run(() => updateAdminBooking(asId(row), "COMPLETED"), "Trip marked completed")}>
                    Mark trip completed
                  </button>
                ) : null}
                {["PENDING_PAYMENT", "PARTIALLY_PAID", "CONFIRMED"].includes(status) ? (
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={async () => {
                      if (!(await confirmAction({ title: "Cancel this booking?", message: `Cancel booking ${asText(row.bookingNumber)} for ${guest}?`, confirmLabel: "Yes, cancel booking", tone: "danger" }))) return;
                      void run(() => updateAdminBooking(asId(row), "CANCELLED", "Cancelled by Super Admin"), "Booking cancelled");
                    }}
                  >
                    Cancel booking
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
        {!rows.length && (
          <EmptyState>
            {query
              ? "No bookings match that search."
              : filter === "waiting"
                ? "No bookings are waiting for payment."
                : "No bookings in this list."}
          </EmptyState>
        )}
      </div>
    </div>
  );
}

function PaymentsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-payments"], queryFn: getAdminPayments, refetchInterval: 8000 });
  const [filter, setFilter] = useState("waiting");
  if (list.isLoading) return <PageLoader label="Loading payments…" />;
  if (list.isError) return <p>Could not load payments.</p>;
  const allRows = list.data ?? [];
  const waitingCount = allRows.filter((row) => asText(row.status) === "PENDING").length;
  const rows = allRows.filter((row) => {
    const status = asText(row.status);
    if (filter === "waiting") return status === "PENDING";
    if (filter === "received") return status === "CAPTURED";
    if (filter === "rejected") return status === "FAILED";
    return true;
  });
  return (
    <div>
      <PanelHeader
        title="Payments"
        hint={
          waitingCount
            ? `${waitingCount} payment${waitingCount === 1 ? "" : "s"} waiting. Confirm only after you see the money. Payment details cannot be edited.`
            : "Every payment is listed here. Confirm only after you see the money. Payment details cannot be edited."
        }
      />
      <div className="mt-4">
        <AdminTabs
          tabs={[
            ["waiting", `Waiting (${waitingCount})`],
            ["received", "Received"],
            ["rejected", "Not received"],
            ["all", "All"],
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <div className="grid gap-3">
        {rows.map((row) => {
          const booking = row.booking as
            | {
                bookingNumber?: string;
                status?: string;
                user?: { fullName?: string; phone?: string };
                trip?: { title?: string };
                travellers?: Array<{ fullName?: string; phone?: string }>;
              }
            | undefined;
          const guest = booking?.travellers?.[0]?.fullName || booking?.user?.fullName || "Traveller";
          const closed = ["CANCELLED", "EXPIRED", "REFUNDED"].includes(asText(booking?.status));
          return (
            <article key={asId(row)} className="admin-card admin-booking-card">
              <div className="admin-booking-top">
                <div>
                  <p className="admin-booking-guest">{guest}</p>
                  <p className="admin-booking-trip">{booking?.trip?.title || "Trip"}</p>
                </div>
                <StatusPill value={asText(row.status)} />
              </div>
              <p className="admin-booking-money">{formatInr(Number(row.amountPaise ?? 0))}</p>
              <p className="admin-booking-upi">UPI reference: {asText(row.providerPaymentId) || "Not submitted"}</p>
              <p className="admin-booking-meta">
                {booking?.bookingNumber || "Booking"}
                {booking?.user?.phone ? ` · ${booking.user.phone}` : ""}
                {row.createdAt ? ` · ${paymentWhen(row.createdAt)}` : ""}
              </p>
              {asText(row.status) === "PENDING" ? (
                <div className="admin-booking-actions">
                  {!closed ? (
                    <button
                      type="button"
                      className="admin-btn"
                      onClick={async () => {
                        if (!(await confirmAction({ title: "Confirm payment", message: `Did you receive ${formatInr(Number(row.amountPaise ?? 0))}? Check PhonePe first.`, confirmLabel: "Yes, I received it" }))) return;
                        void run(() => confirmAdminPayment(asId(row)), "Payment marked received");
                      }}
                    >
                      Yes, received
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={async () => {
                      if (!(await confirmAction({ title: "Payment not received", message: "Mark this payment as not received? The traveller can pay again.", confirmLabel: "Yes, mark not received", tone: "danger" }))) return;
                      void run(() => rejectAdminPayment(asId(row)), "Payment marked not received");
                    }}
                  >
                    Not received
                  </button>
                </div>
              ) : (
                <p className="admin-booking-meta">Payment details cannot be changed.</p>
              )}
            </article>
          );
        })}
        {!rows.length && <EmptyState>{filter === "waiting" ? "No payments are waiting for confirmation." : "No payments in this list."}</EmptyState>}
      </div>
    </div>
  );
}

function TripsPanel() {
  const run = useAdminAction();
  const destinations = useQuery({ queryKey: ["admin-destinations"], queryFn: getAdminDestinations });
  const categories = useQuery({ queryKey: ["admin-categories"], queryFn: getAdminCategories });
  const tripTypes = useQuery({ queryKey: ["admin-trip-types"], queryFn: getAdminTripTypes });
  const trips = useQuery({ queryKey: ["admin-trips"], queryFn: getAdminTrips });
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editorTab, setEditorTab] = useState("details");
  const [createDestination, setCreateDestination] = useState("");
  const [createDestinationName, setCreateDestinationName] = useState("");
  const [editDestination, setEditDestination] = useState("");
  const [editDestinationName, setEditDestinationName] = useState("");
  const [createBadge, setCreateBadge] = useState("");
  const [createBadgeName, setCreateBadgeName] = useState("");
  const [editBadge, setEditBadge] = useState<string | null>(null);
  const [editBadgeName, setEditBadgeName] = useState("");
  const tripBadges = badgeOptions(trips.data);
  const detail = useQuery({ queryKey: ["admin-trip", selected], queryFn: () => getAdminTrip(selected), enabled: Boolean(selected) });
  const itinerary = useMemo(() => ((detail.data?.itinerary as Array<Record<string, unknown>> | undefined) ?? []), [detail.data]);
  const selectedCategoryIds = ((detail.data?.categories as Array<{ categoryId?: string; category?: { id: string } }> | undefined) ?? []).map(
    (item) => item.category?.id || item.categoryId || "",
  );
  const selectedTypeIds = ((detail.data?.types as Array<{ typeId?: string; type?: { id: string } }> | undefined) ?? []).map(
    (item) => item.type?.id || item.typeId || "",
  );

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const saved = await run(
      async () => {
        assertTripBasics(form);
        if (createBadge === "other" && !createBadgeName.trim()) throw new Error("Type a badge name. Example: Snow special");
        return createAdminTrip({
          destinationId: await resolveDestinationId(createDestination, createDestinationName, destinations.data ?? []),
          title: String(form.get("title")),
          summary: String(form.get("summary")),
          description: String(form.get("description")),
          durationNights: Number(form.get("durationNights")),
          durationDays: Number(form.get("durationDays")),
          startingPricePaise: Number(form.get("price")) * 100,
          compareAtPricePaise: optionalNumber(form.get("compareAt")) ? Number(form.get("compareAt")) * 100 : undefined,
          pickupLocation: String(form.get("pickupLocation")),
          dropLocation: String(form.get("dropLocation") || "") || undefined,
          badge: resolveBadge(createBadge, createBadgeName) || undefined,
          heroImageUrl: String(form.get("heroImageUrl") || "") || undefined,
          status: String(form.get("status") || "PUBLISHED"),
        });
      },
      "Trip created",
    );
    if (!saved) return;
    formEl.reset();
    setCreateDestination("");
    setCreateDestinationName("");
    setCreateBadge("");
    setCreateBadgeName("");
    setCreateOpen(false);
  }

  async function onSaveTrip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    await run(
      async () => {
        assertTripBasics(form);
        return updateAdminTrip(selected, {
          destinationId: await resolveDestinationId(editDestination || asText(detail.data?.destinationId), editDestinationName, destinations.data ?? []),
          title: String(form.get("title")),
          slug: String(form.get("slug") || "") || undefined,
          summary: String(form.get("summary")),
          description: String(form.get("description")),
          durationNights: Number(form.get("durationNights")),
          durationDays: Number(form.get("durationDays")),
          difficulty: String(form.get("difficulty") || "") || null,
          minAge: optionalNumber(form.get("minAge")),
          maxAge: optionalNumber(form.get("maxAge")),
          maxGroupSize: optionalNumber(form.get("maxGroupSize")),
          pickupLocation: String(form.get("pickupLocation") || "") || null,
          dropLocation: String(form.get("dropLocation") || "") || null,
          startingPricePaise: Number(form.get("price")) * 100,
          compareAtPricePaise: optionalNumber(form.get("compareAt")) ? Number(form.get("compareAt")) * 100 : null,
          badge:
            resolveBadge(
              editBadge ?? badgeChoice(asText(detail.data?.badge), badgeOptions(trips.data, asText(detail.data?.badge))),
              editBadge === null
                ? badgeChoice(asText(detail.data?.badge), badgeOptions(trips.data, asText(detail.data?.badge))) === "other"
                  ? asText(detail.data?.badge)
                  : ""
                : editBadgeName,
            ) || null,
          heroImageUrl: String(form.get("heroImageUrl") || "") || null,
          highlights: lines(form.get("highlights")),
          thingsToCarry: String(form.get("thingsToCarry") || "") || null,
          cancellationPolicy: String(form.get("cancellationPolicy") || "") || null,
          advancePerPersonPaise: 100,
          status: String(form.get("status")),
          isFeatured: form.get("isFeatured") === "on",
          seoTitle: String(form.get("seoTitle") || "") || null,
          seoDescription: String(form.get("seoDescription") || "") || null,
          categoryIds: categories.data ? form.getAll("categoryIds").map(String) : undefined,
          typeIds: tripTypes.data ? form.getAll("typeIds").map(String) : undefined,
        });
      },
      "Trip updated",
    );
  }

  async function onSaveItinerary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    const days = itinerary.map((day, index) => ({
      dayNumber: index + 1,
      title: String(form.get(`title-${index}`) || day.title),
      description: String(form.get(`description-${index}`) || day.description),
      meals: String(form.get(`meals-${index}`) || "") || null,
      accommodation: String(form.get(`accommodation-${index}`) || "") || null,
      imageUrl: String(form.get(`imageUrl-${index}`) || "") || null,
    }));
    const extraTitle = String(form.get("newTitle") || "");
    if (extraTitle) {
      days.push({
        dayNumber: days.length + 1,
        title: extraTitle,
        description: String(form.get("newDescription") || extraTitle),
        meals: null,
        accommodation: null,
        imageUrl: String(form.get("newImageUrl") || "") || null,
      });
    }
    await run(() => saveAdminItinerary(selected, days), "Itinerary saved");
  }

  async function onSaveLists(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    await run(
      () =>
        saveAdminTripLists(selected, {
          inclusions: lines(form.get("inclusions")),
          exclusions: lines(form.get("exclusions")),
          images: lines(form.get("images")),
          faqs: lines(form.get("faqs")).map((row) => {
            const [question, ...answer] = row.split("|");
            return { question: question.trim(), answer: answer.join("|").trim() || question.trim() };
          }),
        }),
      "Trip lists saved",
    );
  }

  async function onSavePricing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    await run(
      () =>
        saveAdminTripPricing(selected, [
          { roomType: "Triple", adultPricePaise: Number(form.get("triple")) * 100 },
          { roomType: "Double", adultPricePaise: Number(form.get("double")) * 100 },
          { roomType: "Quad", adultPricePaise: Number(form.get("quad")) * 100 },
        ]),
      "Occupancy prices saved",
    );
  }

  async function onDeparture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    await run(
      () =>
        createAdminDeparture(selected, {
          startDate: String(form.get("startDate")),
          endDate: String(form.get("endDate")),
          pickupLocation: String(form.get("pickupLocation")),
          capacity: Number(form.get("capacity")),
        }),
      "Departure added",
    );
  }

  if (trips.isLoading) return <PageLoader label="Loading trips…" />;
  const pricing = (detail.data?.pricing as Array<{ adultPricePaise: number; roomType?: { name: string } }> | undefined) ?? [];
  const priceFor = (name: string, fallback: number) => rupees(pricing.find((row) => row.roomType?.name === name)?.adultPricePaise ?? fallback);

  return (
    <div>
      <PanelHeader title="Trips" hint="Add a trip in 4 short steps. Open a card to edit the plan, prices, dates, or delete it." />
      <SearchField value={query} onChange={setQuery} placeholder="Example: Kashmir" />
      <div className="mt-4">
        <CreateCard
          title="Add a new trip"
          hint="Fill the examples in each box. Required boxes have a star."
          open={createOpen}
          onToggle={() => setCreateOpen((open) => !open)}
        >
      <form onSubmit={onCreate} className="grid gap-3">
        <div className="admin-step">
          <h4>Step 1 · Where is the trip?</h4>
        <DestinationPicker
          destinations={destinations.data ?? []}
          choice={createDestination}
          typedName={createDestinationName}
          onChoice={setCreateDestination}
          onTypedName={setCreateDestinationName}
        />
        </div>
        <div className="admin-step">
          <h4>Step 2 · What should travellers see?</h4>
        <Field label="Trip title" required hint="This is the name on the website."><input name="title" required minLength={3} data-invalid-message="Trip title needs at least 3 letters. Example: Kashmir Winter Journey" placeholder="Example: Kashmir Winter Journey" className="admin-input" /></Field>
        <Field label="Short summary" required hint="One line travellers read first."><input name="summary" required minLength={4} data-invalid-message="Short summary needs at least 4 letters. Example: 5 nights of snow and houseboats" placeholder="Example: 5 nights of snow, houseboats and Gulmarg" className="admin-input" /></Field>
        <Field label="Full description" required><textarea name="description" required minLength={4} data-invalid-message="Full description needs at least 4 letters." placeholder="Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg." className="admin-input" /></Field>
        <ImageField name="heroImageUrl" label="Main photo" />
        </div>
        <div className="admin-step md:grid-cols-2 md:grid">
          <h4 className="md:col-span-2">Step 3 · How long and how much?</h4>
        <Field label="Nights" required><input name="durationNights" type="number" min={1} required data-invalid-message="Nights must be 1 or more. Example: 4" placeholder="Example: 4" className="admin-input" /></Field>
        <Field label="Days" required><input name="durationDays" type="number" min={1} required data-invalid-message="Days must be 1 or more. Example: 5" placeholder="Example: 5" className="admin-input" /></Field>
        <Field label="Selling price in rupees" required><input name="price" type="number" min={1} required data-invalid-message="Price must be more than 0. Example: 18999" placeholder="Example: 18999" className="admin-input" /></Field>
        <Field label="Old price before discount" hint="Leave blank if there is no discount."><input name="compareAt" type="number" min={1} placeholder="Example: 21999" className="admin-input" /></Field>
        <p className="text-sm text-slate-600 md:col-span-2">Travellers pay ₹1 per person now to book the seat. The rest is due before departure.</p>
        </div>
        <div className="admin-step">
          <h4>Step 4 · Pickup, badge, and website status</h4>
        <Field label="Pickup point"><input name="pickupLocation" placeholder="Example: Srinagar airport" className="admin-input" /></Field>
        <Field label="Drop point"><input name="dropLocation" placeholder="Example: Srinagar airport" className="admin-input" /></Field>
        <BadgePicker
          options={tripBadges}
          choice={createBadge}
          typedName={createBadgeName}
          onChoice={setCreateBadge}
          onTypedName={setCreateBadgeName}
        />
        <Field label="Show on website?">
          <select name="status" defaultValue="PUBLISHED" className="admin-input">
            <option value="PUBLISHED">Live on website</option>
            <option value="DRAFT">Save as draft</option>
            <option value="UNPUBLISHED">Hidden</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </Field>
        </div>
        <button type="submit" className="admin-btn">
          Save new trip
        </button>
      </form>
        </CreateCard>
      </div>
      <div className="mt-4 grid gap-3">
        {(trips.data ?? [])
          .filter((row) => matches(query, row.title, row.status, friendlyStatus(row.status)))
          .map((row) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.title)}
            image={asText(row.heroImageUrl) || undefined}
            meta={`${friendlyStatus(row.status)} · ${formatInr(Number(row.startingPricePaise ?? 0))}`}
            open={selected === asId(row)}
            onToggle={() => {
              const next = selected === asId(row) ? "" : asId(row);
              setSelected(next);
              setEditorTab("details");
              setEditDestination("");
              setEditDestinationName("");
              setEditBadge(null);
              setEditBadgeName("");
            }}
          >
            {selected === asId(row) && detail.isLoading ? <PageLoader label="Opening trip…" /> : null}
            {selected === asId(row) && detail.data ? (
        <div className="grid gap-4">
          <AdminTabs
            tabs={[
              ["details", "Details"],
              ["plan", "Plan"],
              ["prices", "Prices"],
              ["dates", "Dates"],
            ]}
            value={editorTab}
            onChange={setEditorTab}
          />
          {editorTab === "details" && (
          <form onSubmit={onSaveTrip} className="admin-card grid gap-3">
            <DestinationPicker
              destinations={destinations.data ?? []}
              choice={editDestination || asText(detail.data.destinationId)}
              typedName={editDestinationName}
              onChoice={setEditDestination}
              onTypedName={setEditDestinationName}
            />
            <Field label="Trip title" required><input name="title" required minLength={3} defaultValue={asText(detail.data.title)} placeholder="Example: Kashmir Winter Journey" className="admin-input" /></Field>
            <Field label="Short summary" required><input name="summary" required minLength={4} defaultValue={asText(detail.data.summary)} placeholder="Example: 5 nights of snow, houseboats and Gulmarg" className="admin-input" /></Field>
            <Field label="Full description" required><textarea name="description" required minLength={4} defaultValue={asText(detail.data.description)} placeholder="Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg." className="admin-input" /></Field>
            <div className="grid gap-2 md:grid-cols-2">
              <Field label="Nights" required><input name="durationNights" type="number" min={1} required defaultValue={Number(detail.data.durationNights ?? 0)} placeholder="Example: 4" className="admin-input" /></Field>
              <Field label="Days" required><input name="durationDays" type="number" min={1} required defaultValue={Number(detail.data.durationDays ?? 0)} placeholder="Example: 5" className="admin-input" /></Field>
              <Field label="Selling price in rupees" required><input name="price" type="number" min={1} required defaultValue={rupees(detail.data.startingPricePaise)} placeholder="Example: 18999" className="admin-input" /></Field>
              <Field label="Old price before discount"><input name="compareAt" type="number" min={1} defaultValue={detail.data.compareAtPricePaise ? rupees(detail.data.compareAtPricePaise) : ""} placeholder="Example: 21999" className="admin-input" /></Field>
              <p className="text-sm text-slate-600 md:col-span-2">Travellers pay ₹1 per person now to book the seat. The rest is due before departure.</p>
              <BadgePicker
                options={badgeOptions(trips.data, asText(detail.data.badge))}
                choice={editBadge ?? badgeChoice(asText(detail.data.badge), badgeOptions(trips.data, asText(detail.data.badge)))}
                typedName={
                  editBadge === null
                    ? badgeChoice(asText(detail.data.badge), badgeOptions(trips.data, asText(detail.data.badge))) === "other"
                      ? asText(detail.data.badge)
                      : ""
                    : editBadgeName
                }
                onChoice={setEditBadge}
                onTypedName={setEditBadgeName}
              />
              <Field label="Pickup point"><input name="pickupLocation" defaultValue={asText(detail.data.pickupLocation)} placeholder="Example: Srinagar airport" className="admin-input" /></Field>
              <Field label="Drop point"><input name="dropLocation" defaultValue={asText(detail.data.dropLocation)} placeholder="Example: Srinagar airport" className="admin-input" /></Field>
              <Field label="Difficulty"><input name="difficulty" defaultValue={asText(detail.data.difficulty)} placeholder="Example: Easy" className="admin-input" /></Field>
              <Field label="Minimum age"><input name="minAge" type="number" defaultValue={asText(detail.data.minAge)} placeholder="Example: 12" className="admin-input" /></Field>
              <Field label="Maximum age"><input name="maxAge" type="number" defaultValue={asText(detail.data.maxAge)} placeholder="Example: 45" className="admin-input" /></Field>
              <Field label="Group size"><input name="maxGroupSize" type="number" defaultValue={asText(detail.data.maxGroupSize)} placeholder="Example: 16" className="admin-input" /></Field>
            </div>
            <ImageField name="heroImageUrl" label="Hero photo" defaultValue={asText(detail.data.heroImageUrl)} />
            <Field label="Highlights, one per line">
              <textarea
                name="highlights"
                defaultValue={Array.isArray(detail.data.highlights) ? (detail.data.highlights as string[]).join("\n") : ""}
                placeholder="Example: Stay on a houseboat"
                className="admin-input"
              />
            </Field>
            <Field label="Things to carry"><textarea name="thingsToCarry" defaultValue={asText(detail.data.thingsToCarry)} placeholder="Example: Warm jacket, gloves, ID proof" className="admin-input" /></Field>
            <Field label="Cancellation policy"><textarea name="cancellationPolicy" defaultValue={asText(detail.data.cancellationPolicy)} placeholder="Example: Full refund if cancelled 15 days before the trip" className="admin-input" /></Field>
            <MoreOptions>
            <Field label="Website link name"><input name="slug" defaultValue={asText(detail.data.slug)} placeholder="Example: kashmir-winter-journey" className="admin-input" /></Field>
            <Field label="Google title"><input name="seoTitle" defaultValue={asText(detail.data.seoTitle)} placeholder="Example: Kashmir Winter Journey | The Travel Diaries" className="admin-input" /></Field>
            <Field label="Google description"><input name="seoDescription" defaultValue={asText(detail.data.seoDescription)} placeholder="Example: Book a 5 day Kashmir winter trip with stays and transfers." className="admin-input" /></Field>
            </MoreOptions>
            <div>
              <p className="admin-field-label">Categories</p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {(categories.data ?? []).map((row) => (
                  <label key={asId(row)}>
                    <label className="admin-choice"><input name="categoryIds" type="checkbox" value={asId(row)} defaultChecked={selectedCategoryIds.includes(asId(row))} /> {asText(row.name)}</label>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="admin-field-label">Trip types</p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {(tripTypes.data ?? []).map((row) => (
                  <label key={asId(row)}>
                    <label className="admin-choice"><input name="typeIds" type="checkbox" value={asId(row)} defaultChecked={selectedTypeIds.includes(asId(row))} /> {asText(row.name)}</label>
                  </label>
                ))}
              </div>
            </div>
            <Field label="Show on website?" required>
              <select name="status" required defaultValue={asText(detail.data.status)} className="admin-input">
                <option value="PUBLISHED">Live on website</option>
                <option value="DRAFT">Draft</option>
                <option value="UNPUBLISHED">Hidden</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
            <Field label="Featured on homepage">
              <label className="admin-choice"><input name="isFeatured" type="checkbox" defaultChecked={Boolean(detail.data.isFeatured)} /> Featured trip</label>
            </Field>
            <button type="submit" className="admin-btn">
              Save trip
            </button>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete(asText(detail.data?.title) || "this trip"))) return;
                void run(() => deleteAdminTrip(selected), "Trip removed");
                setSelected("");
              }}
            >
              Delete trip
            </button>
          </form>
          )}
          {editorTab === "plan" && (
          <>
          <form onSubmit={onSaveItinerary} className="admin-card grid gap-3">
            <h3 className="text-xl">Itinerary</h3>
            {itinerary.map((day, index) => (
              <div key={asText(day.id) || index} className="admin-card grid gap-3">
                <Field label={`Day ${index + 1} title`} required><input name={`title-${index}`} required defaultValue={asText(day.title)} placeholder="Example: Arrive in Srinagar" className="admin-input" /></Field>
                <Field label={`Day ${index + 1} plan`} required><textarea name={`description-${index}`} required defaultValue={asText(day.description)} placeholder="Example: Meet at the airport and transfer to the houseboat." className="admin-input" /></Field>
                <Field label="Meals"><input name={`meals-${index}`} defaultValue={asText(day.meals)} placeholder="Example: Breakfast and dinner" className="admin-input" /></Field>
                <Field label="Stay"><input name={`accommodation-${index}`} defaultValue={asText(day.accommodation)} placeholder="Example: Houseboat" className="admin-input" /></Field>
                <Field label="Day photo URL"><input name={`imageUrl-${index}`} defaultValue={asText(day.imageUrl)} placeholder="Example: /places/manali.jpg" className="admin-input" /></Field>
              </div>
            ))}
            <Field label="New day title"><input name="newTitle" placeholder="Example: Return to Srinagar" className="admin-input" /></Field>
            <Field label="New day plan"><input name="newDescription" placeholder="Example: Drive back and drop at the airport" className="admin-input" /></Field>
            <Field label="New day photo URL"><input name="newImageUrl" placeholder="Example: /places/manali.jpg" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">
              Save itinerary
            </button>
          </form>
          <form onSubmit={onSaveLists} className="admin-card grid gap-3">
            <Field label="Inclusions, one per line">
              <textarea
                name="inclusions"
                defaultValue={((detail.data.inclusions as Array<{ label: string }> | undefined) ?? []).map((item) => item.label).join("\n")}
                placeholder="Example: Stay, breakfast, Volvo transfers"
                className="admin-input"
              />
            </Field>
            <Field label="Exclusions, one per line">
              <textarea
                name="exclusions"
                defaultValue={((detail.data.exclusions as Array<{ label: string }> | undefined) ?? []).map((item) => item.label).join("\n")}
                placeholder="Example: Lunch, personal shopping"
                className="admin-input"
              />
            </Field>
            <Field label="Trip photo URLs, one per line">
              <textarea
                name="images"
                defaultValue={((detail.data.images as Array<{ url: string }> | undefined) ?? []).map((item) => item.url).join("\n")}
                placeholder="Example: /places/manali.jpg"
                className="admin-input"
              />
            </Field>
            <Field label="Trip FAQs, question | answer">
              <textarea
                name="faqs"
                defaultValue={((detail.data.faqs as Array<{ question: string; answer: string }> | undefined) ?? []).map((item) => `${item.question} | ${item.answer}`).join("\n")}
                placeholder="Example: Is pickup included? | Yes, from Srinagar airport"
                className="admin-input"
              />
            </Field>
            <button type="submit" className="admin-btn">
              Save inclusions, exclusions, and photos
            </button>
          </form>
          </>
          )}
          {editorTab === "prices" && (
          <form onSubmit={onSavePricing} className="admin-card grid gap-3 md:grid-cols-3">
            <Field label="Triple sharing price in rupees" required>
              <input name="triple" type="number" required defaultValue={priceFor("Triple", Number(detail.data.startingPricePaise ?? 0))} placeholder="Example: 18999" className="admin-input" />
            </Field>
            <Field label="Double sharing price in rupees" required>
              <input name="double" type="number" required defaultValue={priceFor("Double", Number(detail.data.startingPricePaise ?? 0))} placeholder="Example: 20999" className="admin-input" />
            </Field>
            <Field label="Quad sharing price in rupees" required>
              <input name="quad" type="number" required defaultValue={priceFor("Quad", Number(detail.data.startingPricePaise ?? 0))} placeholder="Example: 17999" className="admin-input" />
            </Field>
            <button type="submit" className="admin-btn md:col-span-3">
              Save occupancy prices
            </button>
            <button
              type="button"
              className="admin-btn-ghost md:col-span-3"
              onClick={() =>
                run(
                  () =>
                    saveAdminTripPricing(selected, [
                      { roomType: "Triple", adultPricePaise: Number(detail.data?.startingPricePaise ?? 0) },
                      { roomType: "Double", adultPricePaise: Number(detail.data?.startingPricePaise ?? 0) },
                      { roomType: "Quad", adultPricePaise: Number(detail.data?.startingPricePaise ?? 0) },
                    ]),
                  "Occupancy prices saved",
                )
              }
            >
              Reset occupancy prices from trip price
            </button>
          </form>
          )}
          {editorTab === "dates" && (
          <>
          <form onSubmit={onDeparture} className="admin-card grid gap-3 md:grid-cols-2">
            <Field label="Start date" required><input name="startDate" type="date" required className="admin-input" /></Field>
            <Field label="End date" required><input name="endDate" type="date" required className="admin-input" /></Field>
            <Field label="Pickup point" required><input name="pickupLocation" required placeholder="Example: Srinagar airport" className="admin-input" /></Field>
            <Field label="Total seats" required><input name="capacity" type="number" min={1} required placeholder="Example: 16" className="admin-input" /></Field>
            <button type="submit" className="admin-btn md:col-span-2">
              Add departure
            </button>
          </form>
          <div className="grid gap-2">
            {((detail.data.departures as Array<Record<string, unknown>> | undefined) ?? []).map((row) => (
              <form
                key={asId(row)}
                className="admin-card grid gap-3 text-sm md:grid-cols-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  void run(
                    () =>
                      updateAdminDeparture(asId(row), {
                        startDate: String(form.get("startDate")),
                        endDate: String(form.get("endDate")),
                        pickupLocation: String(form.get("pickupLocation")),
                        capacity: Number(form.get("capacity")),
                        seatsAvailable: Number(form.get("seatsAvailable")),
                        status: String(form.get("status")),
                      }),
                    "Departure updated",
                  );
                }}
              >
                <Field label="Start date" required><input name="startDate" type="date" required defaultValue={asText(row.startDate).slice(0, 10)} className="admin-input" /></Field>
                <Field label="End date" required><input name="endDate" type="date" required defaultValue={asText(row.endDate).slice(0, 10)} className="admin-input" /></Field>
                <Field label="Pickup point" required><input name="pickupLocation" required defaultValue={asText(row.pickupLocation)} placeholder="Example: Srinagar airport" className="admin-input" /></Field>
                <Field label="Total seats" required><input name="capacity" type="number" min={1} required defaultValue={Number(row.capacity ?? 0)} placeholder="Example: 16" className="admin-input" /></Field>
                <Field label="Seats left" required><input name="seatsAvailable" type="number" min={0} required defaultValue={Number(row.seatsAvailable ?? 0)} placeholder="Example: 8" className="admin-input" /></Field>
                <Field label="Date status" required>
                  <select name="status" required defaultValue={asText(row.status)} className="admin-input">
                    {["DRAFT", "OPEN", "FILLING_FAST", "SOLD_OUT", "CLOSED", "CANCELLED", "COMPLETED"].map((status) => (
                      <option key={status} value={status}>{friendlyStatus(status)}</option>
                    ))}
                  </select>
                </Field>
                <button type="submit" className="admin-btn">Save departure</button>
                <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminDeparture(asId(row), { status: "OPEN" }), "Departure opened")}>
                  Open
                </button>
                <button
                  type="button"
                  className="admin-btn-danger"
                  onClick={async () => {
                    if (!(await confirmDelete("this trip date"))) return;
                    void run(() => deleteAdminDeparture(asId(row)), "Departure deleted");
                  }}
                >
                  Delete
                </button>
                <span className="md:col-span-5 text-slate-500">
                  {formatDate(asText(row.startDate))} · {asText(row.seatsAvailable)} seats · {friendlyStatus(row.status)}
                </span>
              </form>
            ))}
          </div>
          </>
          )}
        </div>
            ) : null}
          </ExpandCard>
        ))}
        {!(trips.data ?? []).length && <EmptyState>No trips yet. Tap Add a new trip and fill the 4 steps.</EmptyState>}
        {(trips.data ?? []).length > 0 && !(trips.data ?? []).filter((row) => matches(query, row.title, row.status)).length && (
          <EmptyState>No trips match that search. Try the trip name, for example Kashmir.</EmptyState>
        )}
      </div>
    </div>
  );
}

function DestinationsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-destinations"], queryFn: getAdminDestinations });
  const [createKey, setCreateKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [openId, setOpenId] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!filterOpen) return;
    function closeFilter(event: MouseEvent) {
      if (!filterRef.current?.contains(event.target as Node)) setFilterOpen(false);
    }
    document.addEventListener("mousedown", closeFilter);
    return () => document.removeEventListener("mousedown", closeFilter);
  }, [filterOpen]);
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const name = String(form.get("name") || "").trim();
    const summary = String(form.get("summary") || "").trim();
    const bestTimeToVisit = String(form.get("bestTimeToVisit") || "").trim();
    const images = destinationImagesFromForm(form);
    const saved = await run(async () => {
      if (name.length < 2) throw new Error("Please type a destination name with at least 2 letters. Example: Manali");
      const duplicate = (list.data ?? []).find((row) => asText(row.name).toLowerCase() === name.toLowerCase());
      if (duplicate) throw new Error(`${name} is already added. Tap the pencil to edit it.`);
      const place = destinationPlaceFromForm(form);
      if (!images.length) throw new Error("Please upload at least one destination photo.");
      if (summary && summary.length < 4) throw new Error("Summary needs at least 4 letters, or leave it blank.");
      return createAdminDestination({
        name,
        scope: place.scope,
        region: place.region,
        summary: summary || `${name} journeys`,
        description: `Trips to ${name}`,
        bestTimeToVisit: bestTimeToVisit || undefined,
        heroImageUrl: images[0],
        images,
        isPublished: true,
      });
    }, "Destination saved successfully");
    if (!saved) return;
    formEl.reset();
    setCreateKey((value) => value + 1);
    setCreateOpen(false);
  }
  if (list.isLoading) return <PageLoader label="Loading destinations…" />;
  const rows = (list.data ?? []).filter((row) => matches(query, row.name, row.region, row.scope) && destinationFilterMatch(filter, row));
  const visibleRows = openId ? rows.filter((row) => asId(row) === openId) : rows;
  const fillingDetails = createOpen || Boolean(openId);
  return (
    <div className="admin-destination-panel">
      <PanelHeader
        icon={Mountain}
        title="Destinations"
        hint="Add a place with its name, photos, and optional details. Use the pencil to edit, or the delete icon to remove it."
      />
      {fillingDetails ? null : (
        <div className="admin-destination-toolbar">
          <div className="admin-destination-search">
            <SearchField
              live
              value={query}
              onChange={setQuery}
              placeholder="Example: search Manali"
              action={
                <div className="admin-destination-filter-wrap">
                  <div className="admin-destination-filter" ref={filterRef}>
                    <button
                      type="button"
                      className={`admin-btn admin-destination-filter-btn ${filter !== "all" ? "is-active" : ""}`.trim()}
                      aria-expanded={filterOpen}
                      aria-haspopup="menu"
                      onClick={() => setFilterOpen((open) => !open)}
                    >
                      <Filter size={16} strokeWidth={2.4} aria-hidden="true" />
                      Filter
                    </button>
                    {filterOpen ? (
                      <div className="admin-destination-filter-menu" role="menu">
                        {destinationFilters.map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            role="menuitem"
                            className={filter === id ? "is-active" : ""}
                            onClick={() => {
                              setFilter(id);
                              setFilterOpen(false);
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  {filter !== "all" ? (
                    <p className="admin-destination-applied-filter">
                      Applied: {destinationFilters.find(([id]) => id === filter)?.[1]}
                      <button type="button" aria-label="Clear filter" onClick={() => setFilter("all")}>
                        ×
                      </button>
                    </p>
                  ) : null}
                </div>
              }
            />
          </div>
          <button type="button" className="admin-btn admin-destination-add" aria-expanded={createOpen} onClick={() => setCreateOpen(true)}>
            <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
            Add a new destination
          </button>
        </div>
      )}
      {createOpen ? (
        <div className="mt-4">
          <CreateCard
            title="Add a new destination"
            hint="Add the place name, upload photos, choose India and a region. Summary and best time to visit are optional."
            open={createOpen}
            onToggle={() => setCreateOpen((open) => !open)}
          >
            <form key={createKey} onSubmit={onCreate} className="admin-destination-form">
              <div className="admin-destination-col">
                <Field label="Destination name" required>
                  <input name="name" required minLength={2} data-invalid-message="Please type a destination name with at least 2 letters. Example: Manali" placeholder="Example: Manali" className="admin-input" />
                </Field>
                <DestinationPlaceFields />
              </div>
              <div className="admin-destination-col">
                <Field label="Summary">
                  <input name="summary" minLength={4} data-invalid-message="Summary needs at least 4 letters, or leave it blank." placeholder="Example: Snow peaks, cafes and river walks" className="admin-input" />
                </Field>
                <Field label="Best time to visit">
                  <input name="bestTimeToVisit" placeholder="Example: October to February" className="admin-input" />
                </Field>
                <DestinationImagesField required />
              </div>
              <div className="admin-actions admin-destination-actions">
                <button type="submit" className="admin-btn">
                  <Save size={16} strokeWidth={2.4} aria-hidden="true" />
                  Save new destination
                </button>
              </div>
            </form>
          </CreateCard>
        </div>
      ) : null}
      <div className="admin-destination-grid">
        {visibleRows.map((row) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.name)}
            image={destinationImageUrls(row)[0]}
            images={destinationImageUrls(row)}
            meta={`${friendlyStatus(row.scope)}${asText(row.region) ? ` · ${asText(row.region)}` : ""}`}
            detail={asText(row.bestTimeToVisit) ? `Best time: ${asText(row.bestTimeToVisit)}` : undefined}
            open={openId === asId(row)}
            iconActions
            playingCard
            published={Boolean(row.isPublished)}
            onTogglePublish={() =>
              void run(() => updateAdminDestination(asId(row), { isPublished: !row.isPublished }), row.isPublished ? "Destination hidden from the website" : "Destination is live on the website")
            }
            onToggle={() => setOpenId(openId === asId(row) ? "" : asId(row))}
            onDelete={async () => {
              if (!(await confirmDelete(asText(row.name), `Delete ${asText(row.name)}? All trips for this place will also be deleted. This cannot be undone.`))) return;
              void run(() => deleteAdminDestination(asId(row)), "Destination deleted successfully");
            }}
          >
            <form
              className="admin-destination-form"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const name = String(form.get("name") || "").trim();
                const summary = String(form.get("summary") || "").trim();
                const bestTimeToVisit = String(form.get("bestTimeToVisit") || "").trim();
                const images = destinationImagesFromForm(form);
                void run(
                  () => {
                    if (name.length < 2) throw new Error("Please type a destination name with at least 2 letters. Example: Manali");
                    const place = destinationPlaceFromForm(form);
                    if (!images.length) throw new Error("Please upload at least one destination photo.");
                    if (summary && summary.length < 4) throw new Error("Summary needs at least 4 letters, or leave it blank.");
                    return updateAdminDestination(asId(row), {
                      name,
                      scope: place.scope,
                      region: place.region,
                      summary: summary || `${name} journeys`,
                      description: asText(row.description) || `Trips to ${name}`,
                      bestTimeToVisit: bestTimeToVisit || null,
                      heroImageUrl: images[0] || null,
                      images,
                    });
                  },
                  "Destination updated successfully",
                );
              }}
            >
              <div className="admin-destination-col">
                <Field label="Destination name" required>
                  <input name="name" required minLength={2} defaultValue={asText(row.name)} placeholder="Example: Manali" className="admin-input" />
                </Field>
                <DestinationPlaceFields defaultRegion={asText(row.region)} />
              </div>
              <div className="admin-destination-col">
                <Field label="Summary">
                  <input name="summary" minLength={4} defaultValue={asText(row.summary)} placeholder="Example: Snow peaks, cafes and river walks" className="admin-input" />
                </Field>
                <Field label="Best time to visit">
                  <input name="bestTimeToVisit" defaultValue={asText(row.bestTimeToVisit)} placeholder="Example: October to February" className="admin-input" />
                </Field>
                <DestinationImagesField required defaultUrls={destinationImageUrls(row)} />
              </div>
              <div className="admin-actions admin-destination-actions">
                <button type="submit" className="admin-btn">
                  <Save size={16} strokeWidth={2.4} aria-hidden="true" />
                  Save destination
                </button>
                <button
                  type="button"
                  className={`admin-icon-btn ${row.isPublished ? "is-live" : "is-hidden"}`}
                  aria-label={row.isPublished ? "Hide from website" : "Show on website"}
                  title={row.isPublished ? "Live on website" : "Hidden from website"}
                  onClick={() => run(() => updateAdminDestination(asId(row), { isPublished: !row.isPublished }), row.isPublished ? "Destination hidden from the website" : "Destination is live on the website")}
                >
                  {row.isPublished ? <Eye size={16} strokeWidth={2.4} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={2.4} aria-hidden="true" />}
                </button>
              </div>
            </form>
          </ExpandCard>
        ))}
        {!fillingDetails && !(list.data ?? []).length && <EmptyState>No destinations yet. Tap Add a new destination and type a place name.</EmptyState>}
        {!fillingDetails && (list.data ?? []).length > 0 && !rows.length && (
          <EmptyState>{query.trim() ? "No destination found with this name." : "No destination found for this filter."}</EmptyState>
        )}
      </div>
    </div>
  );
}

function UsersPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
  const wishlists = useQuery({ queryKey: ["admin-wishlists"], queryFn: getAdminWishlists });
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminUser({
          fullName: String(form.get("fullName")),
          email: String(form.get("email")),
          phone: String(form.get("phone") || "") || undefined,
          password: String(form.get("password")),
          role: String(form.get("role") || "") || undefined,
        }),
      "User created",
    );
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading users…" />;
  return (
    <div>
      <PanelHeader title="Users" hint="Create traveller or staff accounts, block access, reset a password, or remove a saved wishlist trip." />
      <SearchField value={query} onChange={setQuery} placeholder="Example: Asha or 9876543210" />
      <form onSubmit={onCreate} className="admin-card mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Full name" required><input name="fullName" required minLength={2} placeholder="Example: Asha Rao" className="admin-input" /></Field>
        <Field label="Email" required><input name="email" type="email" required placeholder="Example: asha@email.com" className="admin-input" /></Field>
        <Field label="Mobile"><input name="phone" inputMode="tel" pattern="[6-9][0-9]{9}" placeholder="Example: 9876543210" className="admin-input" /></Field>
        <Field label="Temporary password" required><input name="password" type="password" required minLength={8} placeholder="Example: Welcome@123" className="admin-input" /></Field>
        <Field label="Role">
          <select name="role" className="admin-input">
            <option value="">Traveller</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="SUPPORT_EXECUTIVE">Support executive</option>
          </select>
        </Field>
        <button type="submit" className="admin-btn md:col-span-2">
          Create user
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? [])
          .filter((row) => matches(query, row.fullName, row.email, row.phone, row.status))
          .map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.fullName)}
            meta={`${asText(row.email)} · ${friendlyStatus(row.status)}`}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () =>
                    updateAdminUser(asId(row), {
                      fullName: String(form.get("fullName")),
                      phone: String(form.get("phone") || "") || undefined,
                      role: String(form.get("role") || "") || null,
                    }),
                  "User updated",
                );
              }}
            >
              <p className="font-medium">
                {asText(row.fullName)} · {friendlyStatus(row.status)}
              </p>
              <Field label="Full name" required><input name="fullName" required minLength={2} defaultValue={asText(row.fullName)} placeholder="Example: Asha Rao" className="admin-input" /></Field>
              <Field label="Mobile"><input name="phone" inputMode="tel" pattern="[6-9][0-9]{9}" defaultValue={asText(row.phone)} placeholder="Example: 9876543210" className="admin-input" /></Field>
              <Field label="Role">
                <select name="role" defaultValue={(row.roles as string[] | undefined)?.[0] ?? ""} className="admin-input">
                  <option value="">Traveller</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                  <option value="SUPPORT_EXECUTIVE">Support executive</option>
                </select>
              </Field>
              <p className="text-sm">
                {asText(row.email)} · {((row.roles as string[] | undefined) ?? []).map(friendlyRole).join(", ") || "Traveller"}
              </p>
              <button type="submit" className="admin-btn">
                Save user
              </button>
            </form>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminUser(asId(row), { status: "BLOCKED" }), "User blocked")}>
                Block
              </button>
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminUser(asId(row), { status: "ACTIVE" }), "User activated")}>
                Activate
              </button>
              <button
                type="button"
                className="admin-btn-ghost"
                onClick={() => run(() => updateAdminUser(asId(row), { password: "ChangeMeNow!23" }), "Password reset")}
              >
                Reset password
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.fullName)))) return;
                  void run(() => deleteAdminUser(asId(row)), "User deleted");
                }}
              >
                Delete
              </button>
            </div>
          </ExpandCard>
        ))}
        {!(list.data ?? []).length && <EmptyState>No users yet. Create a traveller above.</EmptyState>}
        {(list.data ?? []).length > 0 && !(list.data ?? []).filter((row) => matches(query, row.fullName, row.email, row.phone, row.status)).length && (
          <EmptyState>No users match that search. Try a name, email, or mobile number.</EmptyState>
        )}
      </div>
      <div className="mt-6 grid gap-3">
        <h3 className="text-xl">Wishlists</h3>
        {(wishlists.data ?? []).map((row) => (
          <article key={`${asText(row.userId)}-${asText(row.tripId)}`} className="admin-card flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              {asText((row.user as { fullName?: string } | undefined)?.fullName)} saved {asText((row.trip as { title?: string } | undefined)?.title)}
            </p>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete("this saved trip"))) return;
                void run(() => deleteAdminWishlist(asText(row.userId), asText(row.tripId)), "Wishlist item removed");
              }}
            >
              Remove
            </button>
          </article>
        ))}
        {!wishlists.data?.length && <EmptyState>No saved wishlist trips yet.</EmptyState>}
      </div>
    </div>
  );
}

function TicketsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-tickets"], queryFn: getAdminTickets });
  const [openId, setOpenId] = useState("");
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(() => createAdminTicket({ subject: String(form.get("subject")), message: String(form.get("message")), priority: String(form.get("priority") || "MEDIUM") }), "Ticket created");
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading support tickets…" />;
  return (
    <div>
      <PanelHeader title="Support" hint="Open a ticket, reply to the traveller, and mark it resolved when the issue is done." />
      <form onSubmit={onCreate} className="admin-card mt-4 grid gap-3">
        <Field label="Subject" required><input name="subject" required placeholder="Example: Need invoice for Kashmir trip" className="admin-input" /></Field>
        <Field label="First note" required><input name="message" required placeholder="Example: Please call the traveller today" className="admin-input" /></Field>
        <Field label="Priority">
          <select name="priority" className="admin-input">
            {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => (
              <option key={priority} value={priority}>{friendlyStatus(priority)}</option>
            ))}
          </select>
        </Field>
        <button type="submit" className="admin-btn">
          Create ticket
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.subject)}
            meta={`${friendlyStatus(row.status)} · ${friendlyStatus(row.priority || "MEDIUM")}`}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <div className="mt-2 grid gap-2">
              {((row.messages as Array<{ body: string }> | undefined) ?? []).map((message, index) => (
                <p key={index} className="text-sm">
                  {message.body}
                </p>
              ))}
            </div>
            <form
              className="mt-3 grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () =>
                    updateAdminTicket(asId(row), {
                      status: String(form.get("status")),
                      priority: String(form.get("priority")),
                      reply: String(form.get("reply") || "") || undefined,
                    }),
                  "Ticket updated",
                );
              }}
            >
              <Field label="Status" required>
                <select name="status" required defaultValue={asText(row.status)} className="admin-input">
                  {["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"].map((status) => (
                    <option key={status} value={status}>{friendlyStatus(status)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Priority">
                <select name="priority" defaultValue={asText(row.priority) || "MEDIUM"} className="admin-input">
                  {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => (
                    <option key={priority} value={priority}>{friendlyStatus(priority)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Reply to traveller"><input name="reply" placeholder="Example: Invoice sent on WhatsApp" className="admin-input" /></Field>
              <button type="submit" className="admin-btn">
                Save ticket
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminTicket(asId(row), { status: "RESOLVED", reply: "Resolved by Super Admin" }), "Ticket updated")}>
                Resolve
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.subject) || "this ticket"))) return;
                  void run(() => deleteAdminTicket(asId(row)), "Ticket deleted");
                }}
              >
                Delete
              </button>
            </div>
          </ExpandCard>
        ))}
        {!(list.data ?? []).length && <EmptyState>No support tickets yet.</EmptyState>}
      </div>
    </div>
  );
}

function ReviewsPanel() {
  const run = useAdminAction();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
  const trips = useQuery({ queryKey: ["admin-trips"], queryFn: getAdminTrips });
  const list = useQuery({ queryKey: ["admin-reviews"], queryFn: getAdminReviews });
  const [openId, setOpenId] = useState("");
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminReview({
          userId: String(form.get("userId")),
          tripId: String(form.get("tripId")),
          rating: Number(form.get("rating")),
          body: String(form.get("body")),
        }),
      "Review created",
    );
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading reviews…" />;
  return (
    <div>
      <PanelHeader title="Reviews" hint="Add or edit guest reviews, then hide anything that should not appear on the website." />
      <form onSubmit={onCreate} className="admin-card mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Traveller" required>
          <select name="userId" required className="admin-input">
            <option value="">Traveller</option>
            {(users.data ?? []).map((row) => (
              <option key={asId(row)} value={asId(row)}>
                {asText(row.fullName)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Trip" required>
          <select name="tripId" required className="admin-input">
            <option value="">Trip</option>
            {(trips.data ?? []).map((row) => (
              <option key={asId(row)} value={asId(row)}>
                {asText(row.title)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Rating" required><input name="rating" type="number" min={1} max={5} required defaultValue={5} className="admin-input" /></Field>
        <Field label="Review" required><input name="body" required placeholder="Example: The trip captain was excellent" className="admin-input" /></Field>
        <button type="submit" className="admin-btn md:col-span-2">
          Add review
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText((row.user as { fullName?: string } | undefined)?.fullName) || "Guest review"}
            meta={`${asText((row.trip as { title?: string } | undefined)?.title)} · ${asText(row.rating)} stars`}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () => updateAdminReview(asId(row), { body: String(form.get("body")), rating: Number(form.get("rating")), title: String(form.get("title") || "") || null }),
                  "Review updated",
                );
              }}
            >
              <Field label="Title"><input name="title" defaultValue={asText(row.title)} placeholder="Example: Best winter trip" className="admin-input" /></Field>
              <Field label="Review" required><textarea name="body" required defaultValue={asText(row.body)} placeholder="Example: The trip captain was excellent" className="admin-input" /></Field>
              <Field label="Rating" required><input name="rating" type="number" min={1} max={5} required defaultValue={Number(row.rating ?? 5)} className="admin-input" /></Field>
              <p className="text-sm text-slate-500">
                {asText((row.user as { fullName?: string } | undefined)?.fullName)} · {asText((row.trip as { title?: string } | undefined)?.title)}
              </p>
              <button type="submit" className="admin-btn">
                Save review
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminReview(asId(row), !row.isPublished), "Review updated")}>
                {row.isPublished ? "Hide" : "Publish"}
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete("this review"))) return;
                  void run(() => deleteAdminReview(asId(row)), "Review deleted");
                }}
              >
                Delete
              </button>
            </div>
          </ExpandCard>
        ))}
        {!(list.data ?? []).length && <EmptyState>No reviews yet.</EmptyState>}
      </div>
    </div>
  );
}

function ContentPanel() {
  const run = useAdminAction();
  const blogs = useQuery({ queryKey: ["admin-blogs"], queryFn: getAdminBlogs });
  const faqs = useQuery({ queryKey: ["admin-faqs"], queryFn: getAdminFaqs });
  const pages = useQuery({ queryKey: ["admin-pages"], queryFn: getAdminPages });
  const testimonials = useQuery({ queryKey: ["admin-testimonials"], queryFn: getAdminTestimonials });
  const newsletter = useQuery({ queryKey: ["admin-newsletter"], queryFn: getAdminNewsletter });
  const categories = useQuery({ queryKey: ["admin-categories"], queryFn: getAdminCategories });
  const uploads = useQuery({ queryKey: ["admin-uploads"], queryFn: getAdminUploads });
  const banners = useQuery({ queryKey: ["admin-banners"], queryFn: getAdminBanners });
  const sections = useQuery({ queryKey: ["admin-sections"], queryFn: getAdminSections });
  const tripTypes = useQuery({ queryKey: ["admin-trip-types"], queryFn: getAdminTripTypes });
  const [tab, setTab] = useState("blogs");
  const [openId, setOpenId] = useState("");

  async function onBlog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminBlog({
          title: String(form.get("title")),
          excerpt: String(form.get("excerpt")),
          body: String(form.get("body")),
          coverImageUrl: String(form.get("coverImageUrl") || "") || undefined,
        }),
      "Blog published",
    );
    formEl.reset();
  }
  async function onFaq(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(() => createAdminFaq({ question: String(form.get("question")), answer: String(form.get("answer")) }), "FAQ added");
    formEl.reset();
  }
  async function onTestimonial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () => createAdminTestimonial({ authorName: String(form.get("authorName")), quote: String(form.get("quote")), tripName: String(form.get("tripName") || "") }),
      "Testimonial added",
    );
    formEl.reset();
  }
  async function onCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(() => createAdminCategory({ name: String(form.get("name")), slug: String(form.get("slug") || "") || undefined }), "Category created");
    formEl.reset();
  }
  async function onBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminBanner({
          title: String(form.get("title")),
          subtitle: String(form.get("subtitle") || "") || undefined,
          imageUrl: String(form.get("imageUrl")),
          ctaLabel: String(form.get("ctaLabel") || "") || undefined,
          ctaHref: String(form.get("ctaHref") || "") || undefined,
        }),
      "Banner added",
    );
    formEl.reset();
  }
  async function onSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () => createAdminSection({ key: String(form.get("key")), title: String(form.get("title")), body: String(form.get("body")) }),
      "Homepage section added",
    );
    formEl.reset();
  }
  async function onTripType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(() => createAdminTripType({ name: String(form.get("name")), slug: String(form.get("slug") || "") || undefined }), "Trip type created");
    formEl.reset();
  }

  if (blogs.isLoading || faqs.isLoading || pages.isLoading) return <PageLoader label="Loading content…" />;
  return (
    <div className="grid gap-6">
      <PanelHeader title="Website content" hint="Pick one content type. Super Admin can add, edit, hide, or delete every public item." />
      <AdminTabs
        tabs={[
          ["blogs", "Blogs"],
          ["faqs", "FAQs"],
          ["pages", "Pages"],
          ["stories", "Stories"],
          ["categories", "Categories"],
          ["types", "Trip types"],
          ["banners", "Banners"],
          ["sections", "Homepage"],
          ["photos", "Photos"],
          ["newsletter", "Newsletter"],
        ]}
        value={tab}
        onChange={(next) => {
          setTab(next);
          setOpenId("");
        }}
      />
      {tab === "blogs" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onBlog} className="grid gap-2">
        <h3>Blogs</h3>
        <Field label="Title" required><input name="title" required placeholder="Example: What to pack for Kashmir" className="admin-input" /></Field>
        <Field label="Excerpt" required><input name="excerpt" required placeholder="Example: Warm layers, shoes and ID proof" className="admin-input" /></Field>
        <Field label="Body" required><textarea name="body" required placeholder="Example: Carry a jacket, gloves and a power bank." className="admin-input" /></Field>
        <Field label="Cover image URL"><input name="coverImageUrl" placeholder="Example: /places/manali.jpg" className="admin-input" /></Field>
        <button type="submit" className="admin-btn">
          Publish blog
        </button>
        </form>
        {(blogs.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.title)}
            image={asText(row.coverImageUrl) || undefined}
            meta={row.isPublished ? "Live on website" : "Hidden"}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="grid gap-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(
                () =>
                  updateAdminBlog(asId(row), {
                    title: String(form.get("title")),
                    excerpt: String(form.get("excerpt")),
                    body: String(form.get("body")),
                    coverImageUrl: String(form.get("coverImageUrl") || "") || null,
                    slug: String(form.get("slug") || "") || undefined,
                  }),
                "Blog updated",
              );
            }}
          >
            <Field label="Title" required><input name="title" required defaultValue={asText(row.title)} placeholder="Example: What to pack for Kashmir" className="admin-input" /></Field>
            <Field label="Website link name"><input name="slug" defaultValue={asText(row.slug)} placeholder="Example: what-to-pack-for-kashmir" className="admin-input" /></Field>
            <Field label="Excerpt" required><input name="excerpt" required defaultValue={asText(row.excerpt)} placeholder="Example: Warm layers, shoes and ID proof" className="admin-input" /></Field>
            <Field label="Body" required><textarea name="body" required defaultValue={asText(row.body)} placeholder="Example: Carry a jacket, gloves and a power bank." className="admin-input" /></Field>
            <ImageField name="coverImageUrl" label="Cover photo" defaultValue={asText(row.coverImageUrl)} />
            <button type="submit" className="admin-btn">
              Save blog
            </button>
            <span className="flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminBlog(asId(row), { isPublished: !row.isPublished }), "Blog updated")}>
                {row.isPublished ? "Hide from website" : "Show on website"}
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.title) || "this blog"))) return;
                  void run(() => deleteAdminBlog(asId(row)), "Blog deleted");
                }}
              >
                Delete
              </button>
            </span>
          </form>
          </ExpandCard>
        ))}
        {!(blogs.data ?? []).length && <EmptyState>No blogs yet. Write one above.</EmptyState>}
      </div>
      )}
      {tab === "faqs" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onFaq} className="grid gap-2">
        <h3>FAQs</h3>
        <Field label="Question" required><input name="question" required placeholder="Example: How do I book a trip?" className="admin-input" /></Field>
        <Field label="Answer" required><input name="answer" required placeholder="Example: Choose a date and pay the advance." className="admin-input" /></Field>
        <button type="submit" className="admin-btn">
          Add FAQ
        </button>
        </form>
        {(faqs.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.question)}
            meta={row.isPublished ? "Live on website" : "Hidden"}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="grid gap-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => updateAdminFaq(asId(row), { question: String(form.get("question")), answer: String(form.get("answer")), sortOrder: Number(form.get("sortOrder") || 0) }), "FAQ updated");
            }}
          >
            <Field label="Question" required><input name="question" required defaultValue={asText(row.question)} placeholder="Example: How do I book a trip?" className="admin-input" /></Field>
            <Field label="Answer" required><input name="answer" required defaultValue={asText(row.answer)} placeholder="Example: Choose a date and pay the advance." className="admin-input" /></Field>
            <Field label="Sort order"><input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} placeholder="Example: 1" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">Save FAQ</button>
            <span className="flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminFaq(asId(row), { isPublished: !row.isPublished }), "FAQ updated")}>
                {row.isPublished ? "Hide from website" : "Show on website"}
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.question) || "this FAQ"))) return;
                  void run(() => deleteAdminFaq(asId(row)), "FAQ deleted");
                }}
              >
                Delete
              </button>
            </span>
          </form>
          </ExpandCard>
        ))}
        {!(faqs.data ?? []).length && <EmptyState>No FAQs yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "pages" && (
      <div className="grid gap-3">
        {(pages.data ?? []).map((row, index) => (
          <ExpandCard
            key={asText(row.key)}
            title={asText(row.title) || asText(row.key)}
            meta="Website page"
            open={cardOpen(openId, asText(row.key), index)}
            onToggle={() => setOpenId(cardOpen(openId, asText(row.key), index) ? "closed" : asText(row.key))}
          >
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => saveAdminPage(asText(row.key), { title: String(form.get("title")), body: String(form.get("body")) }), "Page saved");
            }}
          >
            <Field label="Page title" required><input name="title" required defaultValue={asText(row.title)} placeholder="Example: Terms and conditions" className="admin-input" /></Field>
            <Field label="Page body" required><textarea name="body" required defaultValue={asText(row.body)} placeholder="Example: Pay the advance to confirm your seats." className="admin-input min-h-28" /></Field>
            <button type="submit" className="admin-btn">
              Save page
            </button>
          </form>
          </ExpandCard>
        ))}
        {!(pages.data ?? []).length && <EmptyState>No website pages yet.</EmptyState>}
      </div>
      )}
      {tab === "stories" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onTestimonial} className="grid gap-2">
        <h3>Testimonials</h3>
        <Field label="Author" required><input name="authorName" required placeholder="Example: Rohit Sharma" className="admin-input" /></Field>
        <Field label="Quote" required><input name="quote" required placeholder="Example: The houseboat stay was perfect." className="admin-input" /></Field>
        <Field label="Trip"><input name="tripName" placeholder="Example: Kashmir Winter Journey" className="admin-input" /></Field>
        <button type="submit" className="admin-btn">
          Add testimonial
        </button>
        </form>
        {(testimonials.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.authorName)}
            meta={asText(row.tripName) || (row.isPublished ? "Live on website" : "Hidden")}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="grid gap-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(
                () =>
                  updateAdminTestimonial(asId(row), {
                    authorName: String(form.get("authorName")),
                    quote: String(form.get("quote")),
                    tripName: String(form.get("tripName") || ""),
                    sortOrder: Number(form.get("sortOrder") || 0),
                  }),
                "Testimonial updated",
              );
            }}
          >
            <Field label="Author" required><input name="authorName" required defaultValue={asText(row.authorName)} placeholder="Example: Rohit Sharma" className="admin-input" /></Field>
            <Field label="Quote" required><input name="quote" required defaultValue={asText(row.quote)} placeholder="Example: The houseboat stay was perfect." className="admin-input" /></Field>
            <Field label="Trip"><input name="tripName" defaultValue={asText(row.tripName)} placeholder="Example: Kashmir Winter Journey" className="admin-input" /></Field>
            <Field label="Sort order"><input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} placeholder="Example: 1" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">Save testimonial</button>
            <span className="flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminTestimonial(asId(row), { isPublished: !row.isPublished }), "Testimonial updated")}>
                {row.isPublished ? "Hide from website" : "Show on website"}
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.authorName) || "this story"))) return;
                  void run(() => deleteAdminTestimonial(asId(row)), "Testimonial deleted");
                }}
              >
                Delete
              </button>
            </span>
          </form>
          </ExpandCard>
        ))}
        {!(testimonials.data ?? []).length && <EmptyState>No traveller stories yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "categories" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onCategory} className="grid gap-2">
        <h3>Trip categories</h3>
        <Field label="Category name" required><input name="name" required placeholder="Example: Backpacking" className="admin-input" /></Field>
        <Field label="Website link name"><input name="slug" placeholder="Example: backpacking" className="admin-input" /></Field>
        <button type="submit" className="admin-btn">
          Add category
        </button>
        </form>
        {(categories.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.name)}
            meta="Trip category"
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="flex flex-wrap gap-2 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => updateAdminCategory(asId(row), { name: String(form.get("name")), slug: String(form.get("slug")) }), "Category updated");
            }}
          >
            <Field label="Category name" required><input name="name" required defaultValue={asText(row.name)} placeholder="Example: Backpacking" className="admin-input" /></Field>
            <Field label="Website link name"><input name="slug" defaultValue={asText(row.slug)} placeholder="Example: backpacking" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">Save category</button>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete(asText(row.name) || "this category"))) return;
                void run(() => deleteAdminCategory(asId(row)), "Category deleted");
              }}
            >
              Delete
            </button>
          </form>
          </ExpandCard>
        ))}
        {!(categories.data ?? []).length && <EmptyState>No trip categories yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "types" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onTripType} className="grid gap-2">
          <h3>Trip types</h3>
          <Field label="Trip type name" required><input name="name" required placeholder="Example: Weekend trek" className="admin-input" /></Field>
          <Field label="Website link name"><input name="slug" placeholder="Example: weekend-trek" className="admin-input" /></Field>
          <button type="submit" className="admin-btn">
            Add trip type
          </button>
        </form>
        {(tripTypes.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.name)}
            meta="Trip type"
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="flex flex-wrap gap-2 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => updateAdminTripType(asId(row), { name: String(form.get("name")), slug: String(form.get("slug")) }), "Trip type updated");
            }}
          >
            <Field label="Trip type name" required><input name="name" required defaultValue={asText(row.name)} placeholder="Example: Weekend trek" className="admin-input" /></Field>
            <Field label="Website link name"><input name="slug" defaultValue={asText(row.slug)} placeholder="Example: weekend-trek" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">Save trip type</button>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete(asText(row.name) || "this trip type"))) return;
                void run(() => deleteAdminTripType(asId(row)), "Trip type deleted");
              }}
            >
              Delete
            </button>
          </form>
          </ExpandCard>
        ))}
        {!(tripTypes.data ?? []).length && <EmptyState>No trip types yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "banners" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onBanner} className="grid gap-2">
          <h3>Homepage banners</h3>
          <Field label="Banner title" required><input name="title" required placeholder="Example: Winter trips are open" className="admin-input" /></Field>
          <Field label="Banner subtitle"><input name="subtitle" placeholder="Example: Book Kashmir before seats fill" className="admin-input" /></Field>
          <Field label="Banner image URL" required><input name="imageUrl" required placeholder="Example: /places/manali.jpg" className="admin-input" /></Field>
          <Field label="Button label"><input name="ctaLabel" placeholder="Example: See trips" className="admin-input" /></Field>
          <Field label="Button link"><input name="ctaHref" placeholder="Example: /trips" className="admin-input" /></Field>
          <button type="submit" className="admin-btn">
            Add banner
          </button>
        </form>
        {(banners.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.title)}
            image={asText(row.imageUrl) || undefined}
            meta={row.isEnabled ? "Live on website" : "Hidden"}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
          <form
            className="grid gap-2 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(
                () =>
                  updateAdminBanner(asId(row), {
                    title: String(form.get("title")),
                    subtitle: String(form.get("subtitle") || "") || null,
                    imageUrl: String(form.get("imageUrl")),
                    ctaLabel: String(form.get("ctaLabel") || "") || null,
                    ctaHref: String(form.get("ctaHref") || "") || null,
                    sortOrder: Number(form.get("sortOrder") || 0),
                  }),
                "Banner updated",
              );
            }}
          >
            <Field label="Banner title" required><input name="title" required defaultValue={asText(row.title)} placeholder="Example: Winter trips are open" className="admin-input" /></Field>
            <Field label="Banner subtitle"><input name="subtitle" defaultValue={asText(row.subtitle)} placeholder="Example: Book Kashmir before seats fill" className="admin-input" /></Field>
            <Field label="Banner image URL" required><input name="imageUrl" required defaultValue={asText(row.imageUrl)} placeholder="Example: /places/manali.jpg" className="admin-input" /></Field>
            <Field label="Button label"><input name="ctaLabel" defaultValue={asText(row.ctaLabel)} placeholder="Example: See trips" className="admin-input" /></Field>
            <Field label="Button link"><input name="ctaHref" defaultValue={asText(row.ctaHref)} placeholder="Example: /trips" className="admin-input" /></Field>
            <Field label="Sort order"><input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} placeholder="Example: 1" className="admin-input" /></Field>
            <button type="submit" className="admin-btn">Save banner</button>
            <span className="flex gap-2">
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminBanner(asId(row), { isEnabled: !row.isEnabled }), "Banner updated")}>
                {row.isEnabled ? "Hide from website" : "Show on website"}
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={async () => {
                  if (!(await confirmDelete(asText(row.title) || "this banner"))) return;
                  void run(() => deleteAdminBanner(asId(row)), "Banner deleted");
                }}
              >
                Delete
              </button>
            </span>
          </form>
          </ExpandCard>
        ))}
        {!(banners.data ?? []).length && <EmptyState>No homepage banners yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "sections" && (
      <div className="admin-card grid gap-3">
        <form onSubmit={onSection} className="grid gap-2">
          <h3>Homepage sections</h3>
          <Field label="Section key" required hint="A short name with no spaces."><input name="key" required placeholder="Example: why-us" className="admin-input" /></Field>
          <Field label="Section title" required><input name="title" required placeholder="Example: Why travel with us" className="admin-input" /></Field>
          <Field label="Section text" required><textarea name="body" required placeholder="Example: Small groups, local captains and clear prices." className="admin-input" /></Field>
          <button type="submit" className="admin-btn">
            Add homepage section
          </button>
        </form>
        {(sections.data ?? []).map((row, index) => {
          const payload = row.payload as { body?: string } | undefined;
          return (
          <ExpandCard
            key={asId(row)}
            title={asText(row.title)}
            meta={row.isEnabled ? "Live on website" : "Hidden"}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2 text-sm"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () =>
                    updateAdminSection(asId(row), {
                      key: String(form.get("key")),
                      title: String(form.get("title")),
                      body: String(form.get("body")),
                      sortOrder: Number(form.get("sortOrder") || 0),
                    }),
                  "Homepage section updated",
                );
              }}
            >
              <Field label="Section key" required hint="A short name with no spaces."><input name="key" required defaultValue={asText(row.key)} placeholder="Example: why-us" className="admin-input" /></Field>
              <Field label="Section title" required><input name="title" required defaultValue={asText(row.title)} placeholder="Example: Why travel with us" className="admin-input" /></Field>
              <Field label="Section text" required><textarea name="body" required defaultValue={asText(payload?.body)} placeholder="Example: Small groups, local captains and clear prices." className="admin-input" /></Field>
              <Field label="Sort order"><input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} placeholder="Example: 1" className="admin-input" /></Field>
              <button type="submit" className="admin-btn">Save homepage section</button>
              <span className="flex gap-2">
                <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminSection(asId(row), { isEnabled: !row.isEnabled }), "Homepage section updated")}>
                  {row.isEnabled ? "Hide from website" : "Show on website"}
                </button>
                <button
                  type="button"
                  className="admin-btn-danger"
                  onClick={async () => {
                    if (!(await confirmDelete(asText(row.title) || "this homepage section"))) return;
                    void run(() => deleteAdminSection(asId(row)), "Homepage section deleted");
                  }}
                >
                  Delete
                </button>
              </span>
            </form>
          </ExpandCard>
          );
        })}
        {!(sections.data ?? []).length && <EmptyState>No homepage sections yet. Add one above.</EmptyState>}
      </div>
      )}
      {tab === "photos" && (
      <div className="admin-card">
        <h3>Uploaded photos</h3>
        {(uploads.data ?? []).map((row) => (
          <article key={asId(row)} className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span>{asText(row.url)}</span>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete("this photo"))) return;
                void run(() => deleteAdminUpload(asId(row)), "Upload removed");
              }}
            >
              Remove
            </button>
          </article>
        ))}
        {!(uploads.data ?? []).length && <EmptyState>No uploaded photos yet.</EmptyState>}
      </div>
      )}
      {tab === "newsletter" && (
      <div className="admin-card">
        <h3>Newsletter</h3>
        {(newsletter.data ?? []).map((row) => (
          <article key={asId(row)} className="mt-2 flex justify-between text-sm">
            <span>{asText(row.email)}</span>
            <button
              type="button"
              className="admin-btn-danger"
              onClick={async () => {
                if (!(await confirmDelete(asText(row.email) || "this subscriber"))) return;
                void run(() => deleteAdminSubscriber(asId(row)), "Subscriber removed");
              }}
            >
              Remove
            </button>
          </article>
        ))}
        {!(newsletter.data ?? []).length && <EmptyState>No newsletter emails yet.</EmptyState>}
      </div>
      )}
    </div>
  );
}

function CouponsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-coupons"], queryFn: getAdminCoupons });
  const [openId, setOpenId] = useState("");
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const amount = Number(form.get("amount") || 0);
    const percent = Number(form.get("percent") || 0);
    await run(
      () =>
        createAdminCoupon({
          code: String(form.get("code")),
          description: String(form.get("description")),
          amountOffPaise: amount ? amount * 100 : undefined,
          percentOff: percent || undefined,
          maxRedemptions: optionalNumber(form.get("maxRedemptions")) ?? undefined,
          startsAt: String(form.get("startsAt") || "") || undefined,
          endsAt: String(form.get("endsAt") || "") || undefined,
        }),
      "Coupon created",
    );
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading coupons…" />;
  return (
    <div>
      <PanelHeader title="Coupons and discounts" hint="Create a code, set rupees or percent off, and pause it when the offer ends." />
      <form onSubmit={onCreate} className="admin-card mt-4 grid gap-3 md:grid-cols-3">
        <Field label="Coupon code" required><input name="code" required placeholder="Example: WINTER500" className="admin-input" /></Field>
        <Field label="Description"><input name="description" placeholder="Example: Winter sale for group trips" className="admin-input" /></Field>
        <Field label="Rupees off"><input name="amount" type="number" placeholder="Example: 500" className="admin-input" /></Field>
        <Field label="Percent off"><input name="percent" type="number" placeholder="Example: 10" className="admin-input" /></Field>
        <Field label="Max uses"><input name="maxRedemptions" type="number" placeholder="Example: 50" className="admin-input" /></Field>
        <Field label="Starts on"><input name="startsAt" type="date" className="admin-input" /></Field>
        <Field label="Ends on"><input name="endsAt" type="date" className="admin-input" /></Field>
        <button type="submit" className="admin-btn md:col-span-3">
          Create coupon
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row, index) => (
          <ExpandCard
            key={asId(row)}
            title={asText(row.code)}
            meta={row.isActive ? "Active" : "Paused"}
            open={cardOpen(openId, asId(row), index)}
            onToggle={() => setOpenId(cardOpen(openId, asId(row), index) ? "closed" : asId(row))}
          >
            <form
              className="grid gap-2 md:grid-cols-3"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const amount = Number(form.get("amount") || 0);
                const percent = Number(form.get("percent") || 0);
                void run(
                  () =>
                    updateAdminCoupon(asId(row), {
                      code: String(form.get("code")),
                      description: String(form.get("description") || ""),
                      amountOffPaise: amount ? amount * 100 : null,
                      percentOff: percent || null,
                      maxRedemptions: optionalNumber(form.get("maxRedemptions")),
                      startsAt: String(form.get("startsAt") || "") || null,
                      endsAt: String(form.get("endsAt") || "") || null,
                    }),
                  "Coupon updated",
                );
              }}
            >
              <Field label="Coupon code" required><input name="code" required defaultValue={asText(row.code)} placeholder="Example: WINTER500" className="admin-input" /></Field>
              <Field label="Description"><input name="description" defaultValue={asText(row.description)} placeholder="Example: Winter sale for group trips" className="admin-input" /></Field>
              <Field label="Rupees off"><input name="amount" type="number" defaultValue={row.amountOffPaise ? rupees(row.amountOffPaise) : ""} placeholder="Example: 500" className="admin-input" /></Field>
              <Field label="Percent off"><input name="percent" type="number" defaultValue={asText(row.percentOff)} placeholder="Example: 10" className="admin-input" /></Field>
              <Field label="Max uses"><input name="maxRedemptions" type="number" defaultValue={asText(row.maxRedemptions)} placeholder="Example: 50" className="admin-input" /></Field>
              <Field label="Starts on"><input name="startsAt" type="date" defaultValue={asText(row.startsAt).slice(0, 10)} className="admin-input" /></Field>
              <Field label="Ends on"><input name="endsAt" type="date" defaultValue={asText(row.endsAt).slice(0, 10)} className="admin-input" /></Field>
              <button type="submit" className="admin-btn md:col-span-3">
                Save coupon
              </button>
            </form>
            <div className="mt-2 flex justify-between">
              <span>
                {asText(row.code)} · {row.isActive ? "Active" : "Paused"}
              </span>
              <span className="flex gap-2">
                <button type="button" className="admin-btn-ghost" onClick={() => run(() => updateAdminCoupon(asId(row), { isActive: !row.isActive }), "Coupon updated")}>
                  {row.isActive ? "Pause" : "Activate"}
                </button>
                <button
                  type="button"
                  className="admin-btn-danger"
                  onClick={async () => {
                    if (!(await confirmDelete(asText(row.code)))) return;
                    void run(() => deleteAdminCoupon(asId(row)), "Coupon deleted");
                  }}
                >
                  Delete
                </button>
              </span>
            </div>
          </ExpandCard>
        ))}
        {!(list.data ?? []).length && <EmptyState>No coupons yet. Create a code above.</EmptyState>}
      </div>
    </div>
  );
}

function SettingsPanel() {
  const run = useAdminAction();
  const settings = useQuery({ queryKey: ["admin-settings"], queryFn: getAdminSettings });
  if (settings.isLoading) return <PageLoader label="Loading settings…" />;
  if (!settings.data) return <p>Could not load settings.</p>;
  return (
    <form
      className="admin-card grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const payload = Object.fromEntries(
          [...settingFields, "logoUrl", "heroImageUrl"].map((key) => [key, String(form.get(key) || "")]),
        );
        void run(() => saveAdminSettings(payload), "Settings saved");
      }}
    >
      <PanelHeader title="Website and business settings" hint="These details appear across the website: brand, contact, homepage titles, and photos." />
      <h3 className="text-lg">Brand and contact</h3>
      <ImageField name="logoUrl" label="Logo" defaultValue={settings.data.logoUrl ?? "/brand/logo.jpg"} />
      <ImageField name="heroImageUrl" label="Homepage hero photo" defaultValue={settings.data.heroImageUrl ?? ""} />
      {settingFields.slice(0, 8).map((key) => (
        <Field key={key} label={settingLabels[key] ?? key} required={["brandName", "ownerName", "phone", "whatsapp", "email"].includes(key)}>
          <input name={key} required={["brandName", "ownerName", "phone", "whatsapp", "email"].includes(key)} defaultValue={settings.data[key] ?? ""} placeholder={settingExamples[key]} className="admin-input" />
        </Field>
      ))}
      <h3 className="text-lg">Homepage copy</h3>
      {settingFields.slice(8).map((key) => (
        <Field key={key} label={settingLabels[key] ?? key}>
          <input name={key} defaultValue={settings.data[key] ?? ""} placeholder={settingExamples[key]} className="admin-input" />
        </Field>
      ))}
      <button type="submit" className="admin-btn">
        Save settings
      </button>
    </form>
  );
}

function AuditPanel() {
  const list = useQuery({ queryKey: ["admin-audit"], queryFn: getAdminAudit });
  if (list.isLoading) return <PageLoader label="Loading audit log…" />;
  return (
    <div>
      <PanelHeader title="Audit log" hint="A simple history of Super Admin changes, newest first." />
      <div className="mt-4 grid gap-2">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="admin-card text-sm">
            {asText(row.action)} · {asText(row.entityType)} · {asText((row.actor as { email?: string } | undefined)?.email)}
          </article>
        ))}
        {!list.data?.length && <EmptyState>No admin actions recorded yet.</EmptyState>}
      </div>
    </div>
  );
}
