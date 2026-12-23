import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ImageField } from "../../components/admin/ImageField";
import { PageLoader } from "../../components/motion/PageLoader";
import { getApiErrorMessage } from "../../lib/apiError";
import { getUser, isSuperAdmin } from "../../lib/auth";
import { formatDate, formatInr } from "../../lib/money";
import { notifyError, notifySuccess } from "../../lib/notify";
import { getMe } from "../../services/api";
import {
  createAdminBlog,
  createAdminCategory,
  createAdminCoupon,
  createAdminDeparture,
  createAdminDestination,
  createAdminFaq,
  createAdminNotification,
  createAdminReview,
  createAdminTestimonial,
  createAdminTicket,
  createAdminTrip,
  createAdminUser,
  deleteAdminBlog,
  deleteAdminCategory,
  deleteAdminCoupon,
  deleteAdminDeparture,
  deleteAdminDestination,
  deleteAdminEnquiry,
  deleteAdminFaq,
  deleteAdminNotification,
  deleteAdminPayment,
  deleteAdminReview,
  deleteAdminSubscriber,
  deleteAdminTestimonial,
  deleteAdminTicket,
  deleteAdminTrip,
  deleteAdminUpload,
  deleteAdminUser,
  getAdminAudit,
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
  getAdminSettings,
  getAdminTestimonials,
  getAdminTickets,
  getAdminTrip,
  getAdminTrips,
  getAdminUploads,
  getAdminUsers,
  markAdminNotificationsRead,
  recordAdminPayment,
  saveAdminItinerary,
  saveAdminPage,
  saveAdminSettings,
  saveAdminTripLists,
  saveAdminTripPricing,
  updateAdminBlog,
  updateAdminBooking,
  updateAdminCategory,
  updateAdminCoupon,
  updateAdminDeparture,
  updateAdminDestination,
  updateAdminEnquiry,
  updateAdminFaq,
  updateAdminNotification,
  updateAdminPayment,
  updateAdminReview,
  updateAdminTestimonial,
  updateAdminTicket,
  updateAdminTrip,
  updateAdminUser,
} from "../../services/adminApi";

const sections = [
  ["dashboard", "Dashboard"],
  ["enquiries", "Queries"],
  ["notifications", "Notifications"],
  ["bookings", "Bookings"],
  ["payments", "Payments"],
  ["trips", "Trips"],
  ["destinations", "Destinations"],
  ["users", "Users"],
  ["tickets", "Support"],
  ["reviews", "Reviews"],
  ["content", "Content"],
  ["coupons", "Coupons"],
  ["settings", "Settings"],
  ["audit", "Audit"],
] as const;

type Section = (typeof sections)[number][0];

const settingFields = [
  "brandName",
  "ownerName",
  "phone",
  "whatsapp",
  "email",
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

function asText(value: unknown) {
  return value == null ? "" : String(value);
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

export function AdminConsole() {
  const user = getUser();
  const [params, setParams] = useSearchParams();
  const section = (params.get("section") as Section) || "dashboard";
  const me = useQuery({
    queryKey: ["auth-me"],
    queryFn: getMe,
    enabled: Boolean(user) && !isSuperAdmin(user),
    retry: false,
  });

  if (!user) return <Navigate to="/login" replace />;
  if (!isSuperAdmin(user) && me.isLoading) return <PageLoader label="Checking Super Admin access…" />;
  if (!isSuperAdmin(user) && !isSuperAdmin(me.data ?? null)) {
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
    <main className="mx-auto grid max-w-6xl gap-6 px-5 py-8 lg:grid-cols-[220px_1fr]">
      <aside className="border bg-white p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Super Admin</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl">Control room</h1>
        <nav className="mt-6 grid gap-1 text-sm">
          {sections.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`px-3 py-2 text-left ${section === id ? "bg-navy text-white" : "hover:bg-mist"}`}
              onClick={() => setParams({ section: id })}
            >
              {label}
            </button>
          ))}
        </nav>
        <Link to="/" className="mt-6 inline-block text-sm text-ocean">
          View website
        </Link>
      </aside>
      <section className="min-w-0">
        {section === "dashboard" && <DashboardPanel />}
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
      </section>
    </main>
  );
}

function useAdminAction() {
  const client = useQueryClient();
  return async (work: () => Promise<unknown>, success: string) => {
    try {
      await work();
      await client.invalidateQueries();
      notifySuccess(success);
    } catch (error) {
      notifyError(getApiErrorMessage(error, "Could not save that change. Try again."));
    }
  };
}

function DashboardPanel() {
  const dashboard = useQuery({ queryKey: ["admin-dashboard"], queryFn: getAdminDashboard });
  if (dashboard.isLoading) return <PageLoader label="Loading dashboard…" />;
  if (dashboard.isError || !dashboard.data) return <p>Could not load the dashboard.</p>;
  const cards = [
    ["New queries", dashboard.data.newEnquiries],
    ["Bookings", dashboard.data.bookings],
    ["Payments", dashboard.data.payments],
    ["Travellers", dashboard.data.users],
    ["Trips", dashboard.data.trips],
    ["Unread alerts", dashboard.data.unreadNotifications],
  ];
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Today at a glance</h2>
      <p className="mt-2 text-slate-600">Captured payments: {formatInr(dashboard.data.capturedPaise)}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <article key={label} className="border bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl">{value}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function EnquiriesPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-enquiries"], queryFn: getAdminEnquiries });
  if (list.isLoading) return <PageLoader label="Loading queries…" />;
  if (list.isError) return <p>Could not load queries.</p>;
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Queries</h2>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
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
              <p className="font-medium">
                {asText(row.name)} · {asText(row.type)} · {asText(row.status)}
              </p>
              <input name="name" defaultValue={asText(row.name)} className="border px-3 py-2" />
              <input name="email" defaultValue={asText(row.email)} className="border px-3 py-2" />
              <input name="phone" defaultValue={asText(row.phone)} className="border px-3 py-2" />
              <input name="destination" defaultValue={asText(row.destination)} className="border px-3 py-2" />
              <textarea name="message" defaultValue={asText(row.message)} className="border px-3 py-2" />
              <select name="status" defaultValue={asText(row.status)} className="border px-3 py-2">
                {["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save query
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {["IN_PROGRESS", "RESOLVED", "CLOSED"].map((status) => (
                <button
                  key={status}
                  type="button"
                  className="border px-3 py-1 text-sm"
                  onClick={() => run(() => updateAdminEnquiry(asId(row), status), "Query updated")}
                >
                  Mark {status.toLowerCase().replace("_", " ")}
                </button>
              ))}
              <button type="button" className="text-sm text-red-700" onClick={() => run(() => deleteAdminEnquiry(asId(row)), "Query deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
        {!list.data?.length && <p>No queries yet.</p>}
      </div>
    </div>
  );
}

function NotificationsPanel() {
  const run = useAdminAction();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
  const list = useQuery({ queryKey: ["admin-notifications"], queryFn: getAdminNotifications });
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
        <h2 className="font-[family-name:var(--font-display)] text-3xl">Notifications</h2>
        <button type="button" className="border px-3 py-2 text-sm" onClick={() => run(() => markAdminNotificationsRead(), "All alerts marked read")}>
          Mark mine read
        </button>
      </div>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4 md:grid-cols-4">
        <select name="userId" required className="border px-3 py-2">
          <option value="">Send to traveller</option>
          {(users.data ?? []).map((row) => (
            <option key={asId(row)} value={asId(row)}>
              {asText(row.fullName)} · {asText(row.email)}
            </option>
          ))}
        </select>
        <input name="title" required placeholder="Title" className="border px-3 py-2" />
        <input name="body" required placeholder="Message" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Send
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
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
              <input name="title" defaultValue={asText(row.title)} className="border px-3 py-2" />
              <textarea name="body" defaultValue={asText(row.body)} className="border px-3 py-2" />
              <label className="text-sm">
                <input name="isRead" type="checkbox" defaultChecked={Boolean(row.isRead)} /> Read
              </label>
              <p className="text-xs text-slate-500">{asText((row.user as { email?: string } | undefined)?.email)}</p>
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save notification
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" className="text-sm text-ocean" onClick={() => run(() => updateAdminNotification(asId(row), true), "Marked read")}>
                Mark read
              </button>
              <button type="button" className="text-sm text-red-700" onClick={() => run(() => deleteAdminNotification(asId(row)), "Notification deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function BookingsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-bookings"], queryFn: getAdminBookings });
  if (list.isLoading) return <PageLoader label="Loading bookings…" />;
  if (list.isError) return <p>Could not load bookings.</p>;
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Bookings</h2>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
            <p className="font-medium">
              {asText(row.bookingNumber)} · {asText(row.status)}
            </p>
            <p className="text-sm text-slate-600">
              {asText((row.user as { fullName?: string } | undefined)?.fullName)} · {asText((row.trip as { title?: string } | undefined)?.title)} ·{" "}
              {formatInr(Number(row.totalPaise ?? 0))} · paid {formatInr(Number(row.amountPaidPaise ?? 0))}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {asText(row.occupancy)} · {asText(row.travellerCount)} travellers · {asText((row.user as { email?: string } | undefined)?.email)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {["PENDING_PAYMENT", "PARTIALLY_PAID", "CONFIRMED", "COMPLETED", "CANCELLED", "REFUNDED"].map((status) => (
                <button
                  key={status}
                  type="button"
                  className="border px-3 py-1 text-sm"
                  onClick={() => run(() => updateAdminBooking(asId(row), status), "Booking updated")}
                >
                  {status.replaceAll("_", " ")}
                </button>
              ))}
              <button
                type="button"
                className="bg-ocean px-3 py-1 text-sm text-white"
                onClick={() => run(() => recordAdminPayment(asId(row), 100000, "Advance recorded by Super Admin"), "Payment recorded")}
              >
                Record ₹1,000
              </button>
            </div>
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () => recordAdminPayment(asId(row), Number(form.get("amount")) * 100, String(form.get("note") || "Payment recorded by Super Admin")),
                  "Payment recorded",
                );
              }}
            >
              <input name="amount" type="number" min="1" placeholder="Amount in rupees" className="border px-3 py-2" />
              <input name="note" placeholder="Payment note" className="border px-3 py-2" />
              <button type="submit" className="border px-3 py-2 text-sm">
                Record payment
              </button>
            </form>
          </article>
        ))}
        {!list.data?.length && <p>No bookings yet.</p>}
      </div>
    </div>
  );
}

function PaymentsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-payments"], queryFn: getAdminPayments });
  if (list.isLoading) return <PageLoader label="Loading payments…" />;
  if (list.isError) return <p>Could not load payments.</p>;
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Payments</h2>
      <div className="mt-4 overflow-x-auto border bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3">Traveller</th>
              <th className="p-3">Trip</th>
              <th className="p-3">When</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(list.data ?? []).map((row) => {
              const booking = row.booking as { user?: { fullName?: string }; trip?: { title?: string } } | undefined;
              return (
                <tr key={asId(row)} className="border-b">
                  <td className="p-3">{formatInr(Number(row.amountPaise ?? 0))}</td>
                  <td className="p-3">{asText(row.status)}</td>
                  <td className="p-3">{booking?.user?.fullName}</td>
                  <td className="p-3">{booking?.trip?.title}</td>
                  <td className="p-3">{row.createdAt ? formatDate(String(row.createdAt)) : ""}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {["CAPTURED", "FAILED", "REFUNDED"].map((status) => (
                        <button key={status} type="button" onClick={() => run(() => updateAdminPayment(asId(row), { status }), "Payment updated")}>
                          {status}
                        </button>
                      ))}
                      <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminPayment(asId(row)), "Payment deleted")}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.data?.length && <p className="p-4">No payments yet.</p>}
      </div>
    </div>
  );
}

function TripsPanel() {
  const run = useAdminAction();
  const destinations = useQuery({ queryKey: ["admin-destinations"], queryFn: getAdminDestinations });
  const categories = useQuery({ queryKey: ["admin-categories"], queryFn: getAdminCategories });
  const trips = useQuery({ queryKey: ["admin-trips"], queryFn: getAdminTrips });
  const [selected, setSelected] = useState("");
  const detail = useQuery({ queryKey: ["admin-trip", selected], queryFn: () => getAdminTrip(selected), enabled: Boolean(selected) });
  const itinerary = useMemo(() => ((detail.data?.itinerary as Array<Record<string, unknown>> | undefined) ?? []), [detail.data]);
  const selectedCategoryIds = ((detail.data?.categories as Array<{ categoryId?: string; category?: { id: string } }> | undefined) ?? []).map(
    (item) => item.category?.id || item.categoryId || "",
  );

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminTrip({
          destinationId: String(form.get("destinationId")),
          title: String(form.get("title")),
          summary: String(form.get("summary")),
          description: String(form.get("description")),
          durationNights: Number(form.get("durationNights")),
          durationDays: Number(form.get("durationDays")),
          startingPricePaise: Number(form.get("price")) * 100,
          compareAtPricePaise: optionalNumber(form.get("compareAt")) ? Number(form.get("compareAt")) * 100 : undefined,
          pickupLocation: String(form.get("pickupLocation")),
          dropLocation: String(form.get("dropLocation") || "") || undefined,
          badge: String(form.get("badge") || "") || undefined,
          heroImageUrl: String(form.get("heroImageUrl") || "") || undefined,
          status: String(form.get("status") || "PUBLISHED"),
        }),
      "Trip created",
    );
    formEl.reset();
  }

  async function onSaveTrip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    await run(
      () =>
        updateAdminTrip(selected, {
          destinationId: String(form.get("destinationId")),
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
          badge: String(form.get("badge") || "") || null,
          heroImageUrl: String(form.get("heroImageUrl") || "") || null,
          highlights: lines(form.get("highlights")),
          thingsToCarry: String(form.get("thingsToCarry") || "") || null,
          cancellationPolicy: String(form.get("cancellationPolicy") || "") || null,
          advancePerPersonPaise: Number(form.get("advance") || 1000) * 100,
          status: String(form.get("status")),
          isFeatured: form.get("isFeatured") === "on",
          seoTitle: String(form.get("seoTitle") || "") || null,
          seoDescription: String(form.get("seoDescription") || "") || null,
          categoryIds: categories.data ? form.getAll("categoryIds").map(String) : undefined,
        }),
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Trips and itineraries</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4 md:grid-cols-2">
        <select name="destinationId" required className="border px-3 py-2">
          <option value="">Destination</option>
          {(destinations.data ?? []).map((row) => (
            <option key={asId(row)} value={asId(row)}>
              {asText(row.name)}
            </option>
          ))}
        </select>
        <input name="title" required placeholder="Trip title" className="border px-3 py-2" />
        <input name="summary" required placeholder="Summary" className="border px-3 py-2" />
        <input name="description" required placeholder="Description" className="border px-3 py-2" />
        <input name="durationNights" type="number" required defaultValue={4} className="border px-3 py-2" />
        <input name="durationDays" type="number" required defaultValue={5} className="border px-3 py-2" />
        <input name="price" type="number" required placeholder="Price in rupees" className="border px-3 py-2" />
        <input name="compareAt" type="number" placeholder="Compare-at price in rupees" className="border px-3 py-2" />
        <input name="pickupLocation" placeholder="Pickup" defaultValue="Delhi" className="border px-3 py-2" />
        <input name="dropLocation" placeholder="Drop" className="border px-3 py-2" />
        <input name="badge" placeholder="Badge, e.g. Bestseller" className="border px-3 py-2" />
        <input name="heroImageUrl" placeholder="Hero image URL" className="border px-3 py-2" />
        <select name="status" defaultValue="PUBLISHED" className="border px-3 py-2">
          {["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
        <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-2">
          Create trip
        </button>
      </form>
      <div className="mt-4 grid gap-2">
        {(trips.data ?? []).map((row) => (
          <button
            key={asId(row)}
            type="button"
            className={`border bg-white p-3 text-left ${selected === asId(row) ? "border-ocean" : ""}`}
            onClick={() => setSelected(asId(row))}
          >
            {asText(row.title)} · {asText(row.status)} · {formatInr(Number(row.startingPricePaise ?? 0))}
          </button>
        ))}
      </div>
      {selected && detail.data && (
        <div className="mt-6 grid gap-4">
          <form onSubmit={onSaveTrip} className="grid gap-2 border bg-white p-4">
            <select name="destinationId" defaultValue={asText(detail.data.destinationId)} className="border px-3 py-2">
              {(destinations.data ?? []).map((row) => (
                <option key={asId(row)} value={asId(row)}>
                  {asText(row.name)}
                </option>
              ))}
            </select>
            <input name="title" defaultValue={asText(detail.data.title)} className="border px-3 py-2" />
            <input name="slug" defaultValue={asText(detail.data.slug)} className="border px-3 py-2" />
            <input name="summary" defaultValue={asText(detail.data.summary)} className="border px-3 py-2" />
            <textarea name="description" defaultValue={asText(detail.data.description)} className="border px-3 py-2" />
            <div className="grid gap-2 md:grid-cols-2">
              <input name="durationNights" type="number" defaultValue={Number(detail.data.durationNights ?? 0)} className="border px-3 py-2" />
              <input name="durationDays" type="number" defaultValue={Number(detail.data.durationDays ?? 0)} className="border px-3 py-2" />
              <input name="price" type="number" defaultValue={rupees(detail.data.startingPricePaise)} className="border px-3 py-2" />
              <input name="compareAt" type="number" defaultValue={detail.data.compareAtPricePaise ? rupees(detail.data.compareAtPricePaise) : ""} placeholder="Compare-at / discount price" className="border px-3 py-2" />
              <input name="advance" type="number" defaultValue={rupees(detail.data.advancePerPersonPaise ?? 100000)} className="border px-3 py-2" />
              <input name="badge" defaultValue={asText(detail.data.badge)} placeholder="Badge" className="border px-3 py-2" />
              <input name="pickupLocation" defaultValue={asText(detail.data.pickupLocation)} className="border px-3 py-2" />
              <input name="dropLocation" defaultValue={asText(detail.data.dropLocation)} className="border px-3 py-2" />
              <input name="difficulty" defaultValue={asText(detail.data.difficulty)} placeholder="Difficulty" className="border px-3 py-2" />
              <input name="minAge" type="number" defaultValue={asText(detail.data.minAge)} placeholder="Min age" className="border px-3 py-2" />
              <input name="maxAge" type="number" defaultValue={asText(detail.data.maxAge)} placeholder="Max age" className="border px-3 py-2" />
              <input name="maxGroupSize" type="number" defaultValue={asText(detail.data.maxGroupSize)} placeholder="Group size" className="border px-3 py-2" />
            </div>
            <ImageField name="heroImageUrl" label="Hero photo" defaultValue={asText(detail.data.heroImageUrl)} />
            <textarea
              name="highlights"
              defaultValue={Array.isArray(detail.data.highlights) ? (detail.data.highlights as string[]).join("\n") : ""}
              placeholder="Highlights, one per line"
              className="border px-3 py-2"
            />
            <textarea name="thingsToCarry" defaultValue={asText(detail.data.thingsToCarry)} placeholder="Things to carry" className="border px-3 py-2" />
            <textarea name="cancellationPolicy" defaultValue={asText(detail.data.cancellationPolicy)} placeholder="Cancellation policy" className="border px-3 py-2" />
            <input name="seoTitle" defaultValue={asText(detail.data.seoTitle)} placeholder="SEO title" className="border px-3 py-2" />
            <input name="seoDescription" defaultValue={asText(detail.data.seoDescription)} placeholder="SEO description" className="border px-3 py-2" />
            <div className="flex flex-wrap gap-3 text-sm">
              {(categories.data ?? []).map((row) => (
                <label key={asId(row)}>
                  <input name="categoryIds" type="checkbox" value={asId(row)} defaultChecked={selectedCategoryIds.includes(asId(row))} /> {asText(row.name)}
                </label>
              ))}
            </div>
            <select name="status" defaultValue={asText(detail.data.status)} className="border px-3 py-2">
              {["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <label className="text-sm">
              <input name="isFeatured" type="checkbox" defaultChecked={Boolean(detail.data.isFeatured)} /> Featured
            </label>
            <button type="submit" className="bg-ocean px-3 py-2 text-white">
              Save trip
            </button>
            <button type="button" className="text-sm text-red-700" onClick={() => run(() => deleteAdminTrip(selected), "Trip removed")}>
              Delete or archive trip
            </button>
          </form>
          <form onSubmit={onSaveItinerary} className="grid gap-2 border bg-white p-4">
            <h3 className="text-xl">Itinerary</h3>
            {itinerary.map((day, index) => (
              <div key={asText(day.id) || index} className="grid gap-2 border p-3">
                <input name={`title-${index}`} defaultValue={asText(day.title)} className="border px-3 py-2" />
                <textarea name={`description-${index}`} defaultValue={asText(day.description)} className="border px-3 py-2" />
                <input name={`meals-${index}`} defaultValue={asText(day.meals)} placeholder="Meals" className="border px-3 py-2" />
                <input name={`accommodation-${index}`} defaultValue={asText(day.accommodation)} placeholder="Stay" className="border px-3 py-2" />
                <input name={`imageUrl-${index}`} defaultValue={asText(day.imageUrl)} placeholder="Day photo URL" className="border px-3 py-2" />
              </div>
            ))}
            <input name="newTitle" placeholder="Add another day title" className="border px-3 py-2" />
            <input name="newDescription" placeholder="Add another day plan" className="border px-3 py-2" />
            <input name="newImageUrl" placeholder="New day photo URL" className="border px-3 py-2" />
            <button type="submit" className="bg-ocean px-3 py-2 text-white">
              Save itinerary
            </button>
          </form>
          <form onSubmit={onSaveLists} className="grid gap-2 border bg-white p-4">
            <textarea
              name="inclusions"
              defaultValue={((detail.data.inclusions as Array<{ label: string }> | undefined) ?? []).map((item) => item.label).join("\n")}
              placeholder="Inclusions, one per line"
              className="border px-3 py-2"
            />
            <textarea
              name="exclusions"
              defaultValue={((detail.data.exclusions as Array<{ label: string }> | undefined) ?? []).map((item) => item.label).join("\n")}
              placeholder="Exclusions, one per line"
              className="border px-3 py-2"
            />
            <textarea
              name="images"
              defaultValue={((detail.data.images as Array<{ url: string }> | undefined) ?? []).map((item) => item.url).join("\n")}
              placeholder="Image URLs, one per line"
              className="border px-3 py-2"
            />
            <textarea
              name="faqs"
              defaultValue={((detail.data.faqs as Array<{ question: string; answer: string }> | undefined) ?? []).map((item) => `${item.question} | ${item.answer}`).join("\n")}
              placeholder="Trip FAQs, question | answer"
              className="border px-3 py-2"
            />
            <button type="submit" className="bg-ocean px-3 py-2 text-white">
              Save inclusions, exclusions, and photos
            </button>
          </form>
          <form onSubmit={onSavePricing} className="grid gap-2 border bg-white p-4 md:grid-cols-3">
            <label className="text-sm">
              Triple ₹
              <input name="triple" type="number" defaultValue={priceFor("Triple", Number(detail.data.startingPricePaise ?? 0))} className="mt-1 w-full border px-3 py-2" />
            </label>
            <label className="text-sm">
              Double ₹
              <input name="double" type="number" defaultValue={priceFor("Double", Number(detail.data.startingPricePaise ?? 0) + 250000)} className="mt-1 w-full border px-3 py-2" />
            </label>
            <label className="text-sm">
              Quad ₹
              <input name="quad" type="number" defaultValue={priceFor("Quad", Math.max(Number(detail.data.startingPricePaise ?? 0) - 100000, 100000))} className="mt-1 w-full border px-3 py-2" />
            </label>
            <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-3">
              Save occupancy prices
            </button>
            <button
              type="button"
              className="border px-3 py-2 md:col-span-3"
              onClick={() =>
                run(
                  () =>
                    saveAdminTripPricing(selected, [
                      { roomType: "Triple", adultPricePaise: Number(detail.data?.startingPricePaise ?? 0) },
                      { roomType: "Double", adultPricePaise: Number(detail.data?.startingPricePaise ?? 0) + 250000 },
                      { roomType: "Quad", adultPricePaise: Math.max(Number(detail.data?.startingPricePaise ?? 0) - 100000, 100000) },
                    ]),
                  "Occupancy prices saved",
                )
              }
            >
              Reset occupancy prices from trip price
            </button>
          </form>
          <form onSubmit={onDeparture} className="grid gap-2 border bg-white p-4 md:grid-cols-2">
            <input name="startDate" type="date" required className="border px-3 py-2" />
            <input name="endDate" type="date" required className="border px-3 py-2" />
            <input name="pickupLocation" defaultValue="Delhi" className="border px-3 py-2" />
            <input name="capacity" type="number" defaultValue={18} className="border px-3 py-2" />
            <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-2">
              Add departure
            </button>
          </form>
          <div className="grid gap-2">
            {((detail.data.departures as Array<Record<string, unknown>> | undefined) ?? []).map((row) => (
              <form
                key={asId(row)}
                className="grid gap-2 border bg-white p-3 text-sm md:grid-cols-5"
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
                <input name="startDate" type="date" defaultValue={asText(row.startDate).slice(0, 10)} className="border px-2 py-1" />
                <input name="endDate" type="date" defaultValue={asText(row.endDate).slice(0, 10)} className="border px-2 py-1" />
                <input name="pickupLocation" defaultValue={asText(row.pickupLocation)} className="border px-2 py-1" />
                <input name="capacity" type="number" defaultValue={Number(row.capacity ?? 0)} className="border px-2 py-1" />
                <input name="seatsAvailable" type="number" defaultValue={Number(row.seatsAvailable ?? 0)} className="border px-2 py-1" />
                <select name="status" defaultValue={asText(row.status)} className="border px-2 py-1">
                  {["DRAFT", "OPEN", "FILLING_FAST", "SOLD_OUT", "CLOSED", "CANCELLED", "COMPLETED"].map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
                <button type="submit">Save departure</button>
                <button type="button" onClick={() => run(() => updateAdminDeparture(asId(row), { status: "OPEN" }), "Departure opened")}>
                  Open
                </button>
                <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminDeparture(asId(row)), "Departure deleted")}>
                  Delete
                </button>
                <span className="md:col-span-5 text-slate-500">
                  {formatDate(asText(row.startDate))} · {asText(row.seatsAvailable)} seats · {asText(row.status)}
                </span>
              </form>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DestinationsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-destinations"], queryFn: getAdminDestinations });
  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    await run(
      () =>
        createAdminDestination({
          name: String(form.get("name")),
          scope: String(form.get("scope")),
          region: String(form.get("region") || "") || undefined,
          summary: String(form.get("summary")),
          description: String(form.get("description")),
          bestTimeToVisit: String(form.get("bestTimeToVisit") || "") || undefined,
          heroImageUrl: String(form.get("heroImageUrl") || "") || undefined,
        }),
      "Destination created",
    );
    formEl.reset();
  }
  if (list.isLoading) return <PageLoader label="Loading destinations…" />;
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Destinations</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4">
        <input name="name" required placeholder="Name" className="border px-3 py-2" />
        <select name="scope" className="border px-3 py-2">
          <option>DOMESTIC</option>
          <option>INTERNATIONAL</option>
        </select>
        <input name="region" placeholder="Region" className="border px-3 py-2" />
        <input name="summary" required placeholder="Summary" className="border px-3 py-2" />
        <input name="description" required placeholder="Description" className="border px-3 py-2" />
        <input name="bestTimeToVisit" placeholder="Best time to visit" className="border px-3 py-2" />
        <input name="heroImageUrl" placeholder="Photo URL" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Create destination
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(
                  () =>
                    updateAdminDestination(asId(row), {
                      name: String(form.get("name")),
                      slug: String(form.get("slug") || "") || undefined,
                      scope: String(form.get("scope")),
                      region: String(form.get("region") || "") || null,
                      summary: String(form.get("summary")),
                      description: String(form.get("description")),
                      bestTimeToVisit: String(form.get("bestTimeToVisit") || "") || null,
                      heroImageUrl: String(form.get("heroImageUrl") || "") || null,
                      seoTitle: String(form.get("seoTitle") || "") || null,
                      seoDescription: String(form.get("seoDescription") || "") || null,
                    }),
                  "Destination updated",
                );
              }}
            >
              <input name="name" defaultValue={asText(row.name)} className="border px-3 py-2" />
              <input name="slug" defaultValue={asText(row.slug)} className="border px-3 py-2" />
              <select name="scope" defaultValue={asText(row.scope) || "DOMESTIC"} className="border px-3 py-2">
                <option>DOMESTIC</option>
                <option>INTERNATIONAL</option>
              </select>
              <input name="region" defaultValue={asText(row.region)} className="border px-3 py-2" />
              <input name="summary" defaultValue={asText(row.summary)} className="border px-3 py-2" />
              <textarea name="description" defaultValue={asText(row.description)} className="border px-3 py-2" />
              <input name="bestTimeToVisit" defaultValue={asText(row.bestTimeToVisit)} className="border px-3 py-2" />
              <ImageField name="heroImageUrl" label="Destination photo" defaultValue={asText(row.heroImageUrl)} />
              <input name="seoTitle" defaultValue={asText(row.seoTitle)} placeholder="SEO title" className="border px-3 py-2" />
              <input name="seoDescription" defaultValue={asText(row.seoDescription)} placeholder="SEO description" className="border px-3 py-2" />
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save destination
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="text-sm text-ocean"
                onClick={() => run(() => updateAdminDestination(asId(row), { isPublished: !row.isPublished }), "Destination updated")}
              >
                {row.isPublished ? "Unpublish" : "Publish"}
              </button>
              <button type="button" className="text-sm text-red-700" onClick={() => run(() => deleteAdminDestination(asId(row)), "Destination deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function UsersPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Users</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4 md:grid-cols-2">
        <input name="fullName" required placeholder="Full name" className="border px-3 py-2" />
        <input name="email" type="email" required placeholder="Email" className="border px-3 py-2" />
        <input name="phone" placeholder="Mobile" className="border px-3 py-2" />
        <input name="password" type="password" required minLength={8} placeholder="Temporary password" className="border px-3 py-2" />
        <select name="role" className="border px-3 py-2">
          <option value="">Traveller</option>
          <option>SUPER_ADMIN</option>
          <option>SUPPORT_EXECUTIVE</option>
        </select>
        <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-2">
          Create user
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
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
                {asText(row.fullName)} · {asText(row.status)}
              </p>
              <input name="fullName" defaultValue={asText(row.fullName)} className="border px-3 py-2" />
              <input name="phone" defaultValue={asText(row.phone)} className="border px-3 py-2" />
              <select name="role" defaultValue={(row.roles as string[] | undefined)?.[0] ?? ""} className="border px-3 py-2">
                <option value="">Traveller</option>
                <option>SUPER_ADMIN</option>
                <option>SUPPORT_EXECUTIVE</option>
              </select>
              <p className="text-sm">
                {asText(row.email)} · {(row.roles as string[] | undefined)?.join(", ")}
              </p>
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save user
              </button>
            </form>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="text-sm" onClick={() => run(() => updateAdminUser(asId(row), { status: "BLOCKED" }), "User blocked")}>
                Block
              </button>
              <button type="button" className="text-sm" onClick={() => run(() => updateAdminUser(asId(row), { status: "ACTIVE" }), "User activated")}>
                Activate
              </button>
              <button
                type="button"
                className="text-sm text-ocean"
                onClick={() => run(() => updateAdminUser(asId(row), { password: "ChangeMeNow!23" }), "Password reset")}
              >
                Reset password
              </button>
              <button type="button" className="text-sm text-red-700" onClick={() => run(() => deleteAdminUser(asId(row)), "User deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function TicketsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-tickets"], queryFn: getAdminTickets });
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Support</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4">
        <input name="subject" required placeholder="Subject" className="border px-3 py-2" />
        <input name="message" required placeholder="First note" className="border px-3 py-2" />
        <select name="priority" className="border px-3 py-2">
          {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => (
            <option key={priority}>{priority}</option>
          ))}
        </select>
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Create ticket
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
            <p className="font-medium">
              {asText(row.subject)} · {asText(row.status)} · {asText(row.priority)}
            </p>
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
              <select name="status" defaultValue={asText(row.status)} className="border px-3 py-2">
                {["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <select name="priority" defaultValue={asText(row.priority) || "MEDIUM"} className="border px-3 py-2">
                {["LOW", "MEDIUM", "HIGH", "URGENT"].map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
              <input name="reply" placeholder="Reply to traveller" className="border px-3 py-2" />
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save ticket
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => run(() => updateAdminTicket(asId(row), { status: "RESOLVED", reply: "Resolved by Super Admin" }), "Ticket updated")}>
                Resolve
              </button>
              <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminTicket(asId(row)), "Ticket deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ReviewsPanel() {
  const run = useAdminAction();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers });
  const trips = useQuery({ queryKey: ["admin-trips"], queryFn: getAdminTrips });
  const list = useQuery({ queryKey: ["admin-reviews"], queryFn: getAdminReviews });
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Reviews</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4 md:grid-cols-2">
        <select name="userId" required className="border px-3 py-2">
          <option value="">Traveller</option>
          {(users.data ?? []).map((row) => (
            <option key={asId(row)} value={asId(row)}>
              {asText(row.fullName)}
            </option>
          ))}
        </select>
        <select name="tripId" required className="border px-3 py-2">
          <option value="">Trip</option>
          {(trips.data ?? []).map((row) => (
            <option key={asId(row)} value={asId(row)}>
              {asText(row.title)}
            </option>
          ))}
        </select>
        <input name="rating" type="number" min={1} max={5} defaultValue={5} className="border px-3 py-2" />
        <input name="body" required placeholder="Review" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-2">
          Add review
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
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
              <input name="title" defaultValue={asText(row.title)} placeholder="Title" className="border px-3 py-2" />
              <textarea name="body" defaultValue={asText(row.body)} className="border px-3 py-2" />
              <input name="rating" type="number" min={1} max={5} defaultValue={Number(row.rating ?? 5)} className="border px-3 py-2" />
              <p className="text-sm text-slate-500">
                {asText((row.user as { fullName?: string } | undefined)?.fullName)} · {asText((row.trip as { title?: string } | undefined)?.title)}
              </p>
              <button type="submit" className="bg-ocean px-3 py-2 text-white">
                Save review
              </button>
            </form>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => run(() => updateAdminReview(asId(row), !row.isPublished), "Review updated")}>
                {row.isPublished ? "Hide" : "Publish"}
              </button>
              <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminReview(asId(row)), "Review deleted")}>
                Delete
              </button>
            </div>
          </article>
        ))}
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

  if (blogs.isLoading || faqs.isLoading || pages.isLoading) return <PageLoader label="Loading content…" />;
  return (
    <div className="grid gap-6">
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Website content</h2>
      <div className="grid gap-2 border bg-white p-4">
        <form onSubmit={onBlog} className="grid gap-2">
        <h3>Blogs</h3>
        <input name="title" required placeholder="Title" className="border px-3 py-2" />
        <input name="excerpt" required placeholder="Excerpt" className="border px-3 py-2" />
        <textarea name="body" required placeholder="Body" className="border px-3 py-2" />
        <input name="coverImageUrl" placeholder="Cover image URL" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Publish blog
        </button>
        </form>
        {(blogs.data ?? []).map((row) => (
          <form
            key={asId(row)}
            className="grid gap-2 border p-3 text-sm"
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
            <input name="title" defaultValue={asText(row.title)} className="border px-3 py-2" />
            <input name="slug" defaultValue={asText(row.slug)} className="border px-3 py-2" />
            <input name="excerpt" defaultValue={asText(row.excerpt)} className="border px-3 py-2" />
            <textarea name="body" defaultValue={asText(row.body)} className="border px-3 py-2" />
            <ImageField name="coverImageUrl" label="Cover photo" defaultValue={asText(row.coverImageUrl)} />
            <button type="submit" className="bg-ocean px-3 py-2 text-white">
              Save blog
            </button>
            <span className="flex gap-2">
              <button type="button" onClick={() => run(() => updateAdminBlog(asId(row), { isPublished: !row.isPublished }), "Blog updated")}>
                {row.isPublished ? "Unpublish" : "Publish"}
              </button>
              <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminBlog(asId(row)), "Blog deleted")}>
                Delete
              </button>
            </span>
          </form>
        ))}
      </div>
      <div className="grid gap-2 border bg-white p-4">
        <form onSubmit={onFaq} className="grid gap-2">
        <h3>FAQs</h3>
        <input name="question" required placeholder="Question" className="border px-3 py-2" />
        <input name="answer" required placeholder="Answer" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Add FAQ
        </button>
        </form>
        {(faqs.data ?? []).map((row) => (
          <form
            key={asId(row)}
            className="grid gap-2 border p-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => updateAdminFaq(asId(row), { question: String(form.get("question")), answer: String(form.get("answer")), sortOrder: Number(form.get("sortOrder") || 0) }), "FAQ updated");
            }}
          >
            <input name="question" defaultValue={asText(row.question)} className="border px-3 py-2" />
            <input name="answer" defaultValue={asText(row.answer)} className="border px-3 py-2" />
            <input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} className="border px-3 py-2" />
            <button type="submit">Save FAQ</button>
            <span className="flex gap-2">
              <button type="button" onClick={() => run(() => updateAdminFaq(asId(row), { isPublished: !row.isPublished }), "FAQ updated")}>
                Toggle
              </button>
              <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminFaq(asId(row)), "FAQ deleted")}>
                Delete
              </button>
            </span>
          </form>
        ))}
      </div>
      <div className="grid gap-3">
        {(pages.data ?? []).map((row) => (
          <form
            key={asText(row.key)}
            className="grid gap-2 border bg-white p-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => saveAdminPage(asText(row.key), { title: String(form.get("title")), body: String(form.get("body")) }), "Page saved");
            }}
          >
            <p className="text-xs uppercase tracking-[0.16em]">{asText(row.key)}</p>
            <input name="title" defaultValue={asText(row.title)} className="border px-3 py-2" />
            <textarea name="body" defaultValue={asText(row.body)} className="min-h-28 border px-3 py-2" />
            <button type="submit" className="bg-ocean px-3 py-2 text-white">
              Save page
            </button>
          </form>
        ))}
      </div>
      <div className="grid gap-2 border bg-white p-4">
        <form onSubmit={onTestimonial} className="grid gap-2">
        <h3>Testimonials</h3>
        <input name="authorName" required placeholder="Author" className="border px-3 py-2" />
        <input name="quote" required placeholder="Quote" className="border px-3 py-2" />
        <input name="tripName" placeholder="Trip" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Add testimonial
        </button>
        </form>
        {(testimonials.data ?? []).map((row) => (
          <form
            key={asId(row)}
            className="grid gap-2 border p-3 text-sm"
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
            <input name="authorName" defaultValue={asText(row.authorName)} className="border px-3 py-2" />
            <input name="quote" defaultValue={asText(row.quote)} className="border px-3 py-2" />
            <input name="tripName" defaultValue={asText(row.tripName)} className="border px-3 py-2" />
            <input name="sortOrder" type="number" defaultValue={Number(row.sortOrder ?? 0)} className="border px-3 py-2" />
            <button type="submit">Save testimonial</button>
            <span className="flex gap-2">
              <button type="button" onClick={() => run(() => updateAdminTestimonial(asId(row), { isPublished: !row.isPublished }), "Testimonial updated")}>
                Toggle
              </button>
              <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminTestimonial(asId(row)), "Testimonial deleted")}>
                Delete
              </button>
            </span>
          </form>
        ))}
      </div>
      <div className="grid gap-2 border bg-white p-4">
        <form onSubmit={onCategory} className="grid gap-2">
        <h3>Trip categories</h3>
        <input name="name" required placeholder="Category name" className="border px-3 py-2" />
        <input name="slug" placeholder="Slug" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white">
          Add category
        </button>
        </form>
        {(categories.data ?? []).map((row) => (
          <form
            key={asId(row)}
            className="flex flex-wrap gap-2 border p-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void run(() => updateAdminCategory(asId(row), { name: String(form.get("name")), slug: String(form.get("slug")) }), "Category updated");
            }}
          >
            <input name="name" defaultValue={asText(row.name)} className="border px-3 py-2" />
            <input name="slug" defaultValue={asText(row.slug)} className="border px-3 py-2" />
            <button type="submit">Save category</button>
            <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminCategory(asId(row)), "Category deleted")}>
              Delete
            </button>
          </form>
        ))}
      </div>
      <div className="border bg-white p-4">
        <h3>Uploaded photos</h3>
        {(uploads.data ?? []).map((row) => (
          <article key={asId(row)} className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span>{asText(row.url)}</span>
            <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminUpload(asId(row)), "Upload removed")}>
              Remove
            </button>
          </article>
        ))}
      </div>
      <div className="border bg-white p-4">
        <h3>Newsletter</h3>
        {(newsletter.data ?? []).map((row) => (
          <article key={asId(row)} className="mt-2 flex justify-between text-sm">
            <span>{asText(row.email)}</span>
            <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminSubscriber(asId(row)), "Subscriber removed")}>
              Remove
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function CouponsPanel() {
  const run = useAdminAction();
  const list = useQuery({ queryKey: ["admin-coupons"], queryFn: getAdminCoupons });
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Coupons and discounts</h2>
      <form onSubmit={onCreate} className="mt-4 grid gap-2 border bg-white p-4 md:grid-cols-3">
        <input name="code" required placeholder="Code" className="border px-3 py-2" />
        <input name="description" placeholder="Description" className="border px-3 py-2" />
        <input name="amount" type="number" placeholder="Rupees off" className="border px-3 py-2" />
        <input name="percent" type="number" placeholder="Percent off" className="border px-3 py-2" />
        <input name="maxRedemptions" type="number" placeholder="Max uses" className="border px-3 py-2" />
        <input name="startsAt" type="date" className="border px-3 py-2" />
        <input name="endsAt" type="date" className="border px-3 py-2" />
        <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-3">
          Create coupon
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-4">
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
              <input name="code" defaultValue={asText(row.code)} className="border px-3 py-2" />
              <input name="description" defaultValue={asText(row.description)} className="border px-3 py-2" />
              <input name="amount" type="number" defaultValue={row.amountOffPaise ? rupees(row.amountOffPaise) : ""} className="border px-3 py-2" />
              <input name="percent" type="number" defaultValue={asText(row.percentOff)} className="border px-3 py-2" />
              <input name="maxRedemptions" type="number" defaultValue={asText(row.maxRedemptions)} className="border px-3 py-2" />
              <input name="startsAt" type="date" defaultValue={asText(row.startsAt).slice(0, 10)} className="border px-3 py-2" />
              <input name="endsAt" type="date" defaultValue={asText(row.endsAt).slice(0, 10)} className="border px-3 py-2" />
              <button type="submit" className="bg-ocean px-3 py-2 text-white md:col-span-3">
                Save coupon
              </button>
            </form>
            <div className="mt-2 flex justify-between">
              <span>
                {asText(row.code)} · {row.isActive ? "Active" : "Paused"}
              </span>
              <span className="flex gap-2">
                <button type="button" onClick={() => run(() => updateAdminCoupon(asId(row), { isActive: !row.isActive }), "Coupon updated")}>
                  Toggle
                </button>
                <button type="button" className="text-red-700" onClick={() => run(() => deleteAdminCoupon(asId(row)), "Coupon deleted")}>
                  Delete
                </button>
              </span>
            </div>
          </article>
        ))}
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
      className="grid gap-2 border bg-white p-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const payload = Object.fromEntries(
          [...settingFields, "logoUrl", "heroImageUrl"].map((key) => [key, String(form.get(key) || "")]),
        );
        void run(() => saveAdminSettings(payload), "Settings saved");
      }}
    >
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Website and business settings</h2>
      <ImageField name="logoUrl" label="Logo" defaultValue={settings.data.logoUrl ?? "/brand/logo.jpg"} />
      <ImageField name="heroImageUrl" label="Homepage hero photo" defaultValue={settings.data.heroImageUrl ?? ""} />
      {settingFields.map((key) => (
        <label key={key} className="grid gap-1 text-sm">
          {key}
          <input name={key} defaultValue={settings.data[key] ?? ""} className="border px-3 py-2" />
        </label>
      ))}
      <button type="submit" className="bg-ocean px-3 py-2 text-white">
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
      <h2 className="font-[family-name:var(--font-display)] text-3xl">Audit log</h2>
      <div className="mt-4 grid gap-2">
        {(list.data ?? []).map((row) => (
          <article key={asId(row)} className="border bg-white p-3 text-sm">
            {asText(row.action)} · {asText(row.entityType)} · {asText((row.actor as { email?: string } | undefined)?.email)}
          </article>
        ))}
        {!list.data?.length && <p>No admin actions recorded yet.</p>}
      </div>
    </div>
  );
}
