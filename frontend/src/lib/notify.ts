export type ToastTone = "success" | "error" | "info";

export type ToastItem = {
  id: string;
  message: string;
  tone: ToastTone;
};

type Listener = (toasts: ToastItem[]) => void;

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) listener(toasts);
}

export function subscribeToasts(listener: Listener) {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: string) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

export function resetToasts() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  toasts = [];
  emit();
}

export function notify(message: string, tone: ToastTone = "info") {
  const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  toasts = [...toasts, { id, message, tone }].slice(-4);
  emit();
  timers.set(
    id,
    setTimeout(() => {
      dismissToast(id);
    }, 4200),
  );
  return id;
}

export function notifySuccess(message: string) {
  return notify(message, "success");
}

export function notifyError(message: string) {
  return notify(message, "error");
}

export function notifyInfo(message: string) {
  return notify(message, "info");
}
