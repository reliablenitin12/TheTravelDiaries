import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { getApiErrorMessage } from "../lib/apiError";
import { clearSession, getUser, isSuperAdmin, setSession } from "../lib/auth";
import { notifyError, notifySuccess } from "../lib/notify";
import { formatDate, formatInr } from "../lib/money";
import {
  applyCoupon,
  cancelBooking,
  exchangeOAuth,
  getAuthProviders,
  getMyBookings,
  getWishlist,
  login,
  oauthStartUrl,
  payAdvance,
  register,
  removeWishlist,
  updateProfile,
} from "../services/api";

const oauthMessages: Record<string, string> = {
  unavailable: "This social login is not configured yet. Use email, or add the provider keys and try again.",
  cancelled: "Social login was cancelled. You can try again or use email.",
  invalid_state: "Social login expired. Please start again.",
  failed: "Social login could not be completed. Please try again.",
  blocked: "This account cannot sign in.",
  unknown: "This login provider is not supported.",
};

const socialProviders = [
  { id: "google", label: "Continue with Google" },
  { id: "facebook", label: "Continue with Facebook" },
  { id: "instagram", label: "Continue with Instagram" },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState(oauthMessages[params.get("oauth") ?? ""] ?? "");
  const providers = useQuery({ queryKey: ["auth-providers"], queryFn: getAuthProviders });
  const oauthNotice = oauthMessages[params.get("oauth") ?? ""] ?? "";

  useEffect(() => {
    if (oauthNotice) notifyError(oauthNotice);
  }, [oauthNotice]);

  if (params.get("code")) {
    return <Navigate to={`/login/callback?code=${encodeURIComponent(params.get("code") ?? "")}`} replace />;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result =
        mode === "login"
          ? await login(String(form.get("email")), String(form.get("password")))
          : await register({
              fullName: String(form.get("fullName")),
              email: String(form.get("email")),
              phone: String(form.get("phone") || "") || undefined,
              password: String(form.get("password")),
            });
      setSession(result.token, result.user);
      notifySuccess(mode === "login" ? "You have logged in successfully" : "Your account has been created successfully");
      navigate(isSuperAdmin(result.user) ? "/admin" : "/account");
    } catch (error) {
      const message = getApiErrorMessage(error, "Could not continue. Check your details and try again.");
      setError(message);
      notifyError(message);
    }
  }

  function onSocialClick(event: MouseEvent<HTMLAnchorElement>, provider: (typeof socialProviders)[number]["id"]) {
    if (providers.data && !providers.data[provider]) {
      event.preventDefault();
      const message = `${provider[0].toUpperCase()}${provider.slice(1)} login is not configured yet. Use email, or add the provider keys and try again.`;
      setError(message);
      notifyError(message);
    }
  }

  return (
    <Reveal>
      <main className="mx-auto max-w-md px-5 py-12 pb-28">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">{mode === "login" ? "Login" : "Create account"}</h1>
        <div className="mt-6 space-y-2">
          {socialProviders.map((provider) => (
            <a
              key={provider.id}
              href={oauthStartUrl(provider.id)}
              onClick={(event) => onSocialClick(event, provider.id)}
              className="block w-full border border-navy/15 bg-white py-3 text-center text-sm font-medium text-navy"
            >
              {provider.label}
            </a>
          ))}
        </div>
        <p className="mt-4 text-center text-xs uppercase tracking-[0.18em] text-slate-500">or use email</p>
        <form onSubmit={onSubmit} className="mt-4 space-y-3 border bg-white p-5">
          {mode === "register" && <input name="fullName" required placeholder="Full name" className="w-full border px-3 py-2" />}
          <input name="email" type="email" required placeholder="Email" className="w-full border px-3 py-2" />
          {mode === "register" && <input name="phone" placeholder="Mobile" className="w-full border px-3 py-2" />}
          <input name="password" type="password" required minLength={8} placeholder="Password" className="w-full border px-3 py-2" />
          <button type="submit" className="w-full bg-ocean py-3 text-white">
            {mode === "login" ? "Login" : "Register"}
          </button>
          {error && <p className="text-sm text-red-700">{error}</p>}
        </form>
        <button type="button" className="mt-4 text-sm text-ocean" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Need an account? Register" : "Already registered? Login"}
        </button>
      </main>
    </Reveal>
  );
}

export function LoginCallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const code = params.get("code") ?? "";
  const exchange = useQuery({
    queryKey: ["oauth-exchange", code],
    queryFn: () => exchangeOAuth(code),
    enabled: code.length >= 16,
    retry: false,
  });

  useEffect(() => {
    if (!exchange.data) return;
    setSession(exchange.data.token, exchange.data.user);
    notifySuccess("You have logged in successfully");
    navigate(isSuperAdmin(exchange.data.user) ? "/admin" : "/account", { replace: true });
  }, [exchange.data, navigate]);

  if (!code || code.length < 16 || exchange.isError) {
    return <Navigate to="/login?oauth=failed" replace />;
  }

  return <PageLoader label="Completing social login…" />;
}

export function AccountPage() {
  const user = getUser();
  const bookings = useQuery({ queryKey: ["my-bookings"], queryFn: getMyBookings, enabled: Boolean(user) });
  const wishlist = useQuery({ queryKey: ["wishlist"], queryFn: getWishlist, enabled: Boolean(user) });
  const navigate = useNavigate();
  const [profileMessage, setProfileMessage] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [coupon, setCoupon] = useState("");

  if (!user) {
    return (
      <main className="px-5 py-12">
        <p>
          Please{" "}
          <Link to="/login" className="text-ocean">
            login
          </Link>{" "}
          to see bookings.
        </p>
      </main>
    );
  }

  if (bookings.isLoading || wishlist.isLoading) {
    return <PageLoader label="Loading your account…" />;
  }

  const currentUser = user;

  async function onProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const roles = currentUser.roles;
      const updated = await updateProfile({
        fullName: String(form.get("fullName")),
        phone: String(form.get("phone") || "") || undefined,
      });
      const token = localStorage.getItem("ttd_token");
      if (token) setSession(token, { id: updated.id, email: updated.email, fullName: updated.fullName, roles });
      setProfileMessage("Profile updated.");
      notifySuccess("Profile updated successfully");
    } catch {
      setProfileMessage("Could not update profile. Check the mobile number and try again.");
      notifyError("Could not update profile. Check the mobile number and try again.");
    }
  }

  return (
    <Reveal>
      <main className="mx-auto max-w-4xl px-5 py-10">
        <div className="flex items-center justify-between">
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Hello, {user.fullName}</h1>
          {isSuperAdmin(user) && (
            <Link to="/admin" className="text-ocean">
              Open Super Admin
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              clearSession();
              notifySuccess("You have logged out successfully");
              navigate("/");
            }}
          >
            Logout
          </button>
        </div>
        <form onSubmit={onProfile} className="mt-8 grid gap-3 border bg-white p-5 md:grid-cols-3">
          <input name="fullName" defaultValue={user.fullName} required minLength={2} className="border px-3 py-2" />
          <input name="phone" placeholder="Mobile" className="border px-3 py-2" />
          <button type="submit" className="bg-ocean px-4 py-2 text-white">
            Save profile
          </button>
          {profileMessage && <p className="text-sm text-ocean md:col-span-3">{profileMessage}</p>}
        </form>
        <h2 className="mt-10 text-2xl">Bookings</h2>
        {bookingMessage && <p className="mt-3 text-sm text-ocean">{bookingMessage}</p>}
        <div className="mt-4 space-y-3">
          {bookings.data?.map((booking) => (
            <article key={booking.id} className="border bg-white p-4">
              <p className="text-sm text-ocean">{booking.bookingNumber}</p>
              <h3 className="text-xl">{booking.trip.title}</h3>
              <p className="text-sm text-slate-500">
                {formatDate(booking.batch.startDate)} · {booking.occupancy} · {booking.status} · Advance {formatInr(booking.payableNowPaise)}
              </p>
              {booking.status === "PENDING_PAYMENT" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={coupon}
                    onChange={(event) => setCoupon(event.target.value)}
                    placeholder="Coupon code"
                    className="border px-3 py-2"
                  />
                  <button
                    type="button"
                    className="border px-4 py-2"
                    onClick={async () => {
                      try {
                        await applyCoupon(booking.id, coupon);
                        setBookingMessage("Coupon applied.");
                        notifySuccess("Coupon applied successfully");
                        bookings.refetch();
                      } catch {
                        setBookingMessage("Coupon could not be applied.");
                        notifyError("Coupon could not be applied.");
                      }
                    }}
                  >
                    Apply coupon
                  </button>
                  <button
                    type="button"
                    className="bg-sand px-4 py-2 text-navy"
                    onClick={async () => {
                      try {
                        await payAdvance(booking.id);
                        notifySuccess("Advance payment recorded successfully");
                        bookings.refetch();
                      } catch {
                        setBookingMessage("Could not record the advance.");
                        notifyError("Could not record the advance.");
                      }
                    }}
                  >
                    Pay advance
                  </button>
                </div>
              )}
              {["PENDING_PAYMENT", "PARTIALLY_PAID", "CONFIRMED"].includes(booking.status) && (
                <button
                  type="button"
                  className="mt-3 text-sm text-red-700"
                  onClick={async () => {
                    try {
                      await cancelBooking(booking.id);
                      setBookingMessage("Cancellation recorded.");
                      notifySuccess("Booking cancelled successfully");
                      bookings.refetch();
                    } catch {
                      setBookingMessage("This booking cannot be cancelled.");
                      notifyError("This booking cannot be cancelled.");
                    }
                  }}
                >
                  Cancel booking
                </button>
              )}
            </article>
          ))}
          {bookings.data?.length === 0 && <p>No bookings yet.</p>}
        </div>
        <h2 className="mt-10 text-2xl">Wishlist</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {wishlist.data?.map((trip) => (
            <div key={trip.id}>
              <TripCardView trip={trip} />
              <button
                type="button"
                className="mt-2 text-sm text-ocean"
                onClick={async () => {
                  try {
                    await removeWishlist(trip.id);
                    notifySuccess("Trip removed from your wishlist");
                    wishlist.refetch();
                  } catch {
                    notifyError("Could not remove this trip from your wishlist.");
                  }
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        {wishlist.data?.length === 0 && <p className="mt-3">No saved trips yet.</p>}
      </main>
    </Reveal>
  );
}
