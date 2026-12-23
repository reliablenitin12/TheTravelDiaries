const KEY = "ttd_recent";

export function rememberTrip(slug: string) {
  const current = getRecentTrips().filter((item) => item !== slug);
  localStorage.setItem(KEY, JSON.stringify([slug, ...current].slice(0, 6)));
}

export function getRecentTrips() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
