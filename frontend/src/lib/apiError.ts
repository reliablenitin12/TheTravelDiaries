import axios from "axios";

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as { error?: { message?: string } } | string | undefined;
    if (payload && typeof payload === "object" && payload.error?.message) {
      return payload.error.message;
    }
    if (error.response?.status === 429) {
      return "Too many attempts. Please wait a few minutes and try again.";
    }
  }
  return fallback;
}
