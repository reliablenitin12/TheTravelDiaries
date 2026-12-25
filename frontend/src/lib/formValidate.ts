import { notifyError } from "./notify";

type Validatable = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

let installed = false;

function isValidatable(value: EventTarget | null): value is Validatable {
  return value instanceof HTMLInputElement || value instanceof HTMLSelectElement || value instanceof HTMLTextAreaElement;
}

function fieldLabel(field: Validatable) {
  const labelled = field.closest("label")?.querySelector(".admin-field-label, .site-field-label")?.textContent ?? "";
  const cleaned = labelled.replace(/\*/g, "").replace(/Required/gi, "").trim();
  return cleaned || field.getAttribute("aria-label") || field.getAttribute("placeholder") || field.name || "This field";
}

export function validationMessage(field: Validatable) {
  const label = fieldLabel(field);
  const validity = field.validity;
  const value = "value" in field ? String(field.value) : "";
  const custom = field.dataset.invalidMessage?.trim();
  if (custom && !field.checkValidity()) return custom;
  if (validity.valueMissing || (field.required && !value.trim() && field.type !== "checkbox" && field.type !== "radio")) {
    return `Enter ${label}.`;
  }
  if ((validity.typeMismatch && field.type === "email") || (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
    return "Enter a valid email.";
  }
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    if (validity.tooShort || (field.minLength > 0 && value.length > 0 && value.length < field.minLength)) {
      return `${label} needs at least ${field.minLength} letters.`;
    }
    if (validity.tooLong || (field.maxLength > 0 && value.length > field.maxLength)) {
      return `${label} must be ${field.maxLength} letters or fewer.`;
    }
  }
  if (field instanceof HTMLInputElement && field.type === "number" && value) {
    const amount = Number(value);
    if (field.min !== "" && amount < Number(field.min)) return `${label} must be at least ${field.min}.`;
    if (field.max !== "" && amount > Number(field.max)) return `${label} must be ${field.max} or less.`;
  }
  if (validity.rangeUnderflow && field instanceof HTMLInputElement) return `${label} must be at least ${field.min}.`;
  if (validity.rangeOverflow && field instanceof HTMLInputElement) return `${label} must be ${field.max} or less.`;
  if (validity.patternMismatch || (field instanceof HTMLInputElement && field.pattern && value && !new RegExp(`^(?:${field.pattern})$`).test(value))) {
    if (field.name === "phone" || field.inputMode === "tel") return "Enter a 10-digit Indian mobile number.";
    return `Enter a valid ${label}.`;
  }
  if (validity.badInput || validity.stepMismatch || validity.typeMismatch) return `Enter a valid ${label}.`;
  return field.validationMessage || `Check ${label}.`;
}

function onInvalid(event: Event) {
  const field = event.target;
  if (!isValidatable(field)) return;
  event.preventDefault();
  const form = field.form;
  if (form?.dataset.validating === "1") return;
  if (form) form.dataset.validating = "1";
  notifyError(validationMessage(field));
  field.focus();
  queueMicrotask(() => {
    if (form) delete form.dataset.validating;
  });
}

export function installFormValidation() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener("invalid", onInvalid, true);
}

export function resetFormValidation() {
  if (!installed || typeof document === "undefined") return;
  document.removeEventListener("invalid", onInvalid, true);
  installed = false;
}
