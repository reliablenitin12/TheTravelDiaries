export type ConfirmTone = "danger" | "primary";

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
};

export type ConfirmRequest = Required<ConfirmOptions>;

type Listener = (request: ConfirmRequest | null) => void;

let current: { request: ConfirmRequest; resolve: (value: boolean) => void } | null = null;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener(current?.request ?? null);
}

function normalize(input: string | ConfirmOptions): ConfirmRequest {
  if (typeof input === "string") {
    return {
      title: "Please confirm",
      message: input,
      confirmLabel: "Yes, continue",
      cancelLabel: "Go back",
      tone: "primary",
    };
  }
  return {
    title: input.title,
    message: input.message,
    confirmLabel: input.confirmLabel ?? "Yes, continue",
    cancelLabel: input.cancelLabel ?? "Go back",
    tone: input.tone ?? "primary",
  };
}

export function subscribeConfirm(listener: Listener) {
  listeners.add(listener);
  listener(current?.request ?? null);
  return () => {
    listeners.delete(listener);
  };
}

export function resolveConfirm(value: boolean) {
  const pending = current;
  current = null;
  emit();
  pending?.resolve(value);
}

export function resetConfirm() {
  if (current) resolveConfirm(false);
}

export function confirmAction(input: string | ConfirmOptions) {
  if (current) resolveConfirm(false);
  const request = normalize(input);
  return new Promise<boolean>((resolve) => {
    current = { request, resolve };
    emit();
  });
}

export function confirmDelete(label: string, extra?: string) {
  return confirmAction({
    title: "Delete this?",
    message: extra ?? `Delete ${label}? This cannot be undone.`,
    confirmLabel: "Yes, delete",
    cancelLabel: "Keep it",
    tone: "danger",
  });
}
