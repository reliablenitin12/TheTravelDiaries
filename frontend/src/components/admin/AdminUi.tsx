import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Pencil, Search, Trash2, X, type LucideIcon } from "lucide-react";
import { PhotoCarousel } from "../media/PhotoCarousel";

export function PanelHeader({
  title,
  hint,
  action,
  icon: Icon,
}: {
  title: string;
  hint: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="admin-panel-head">
      <h2>
        {Icon ? (
          <span className="admin-panel-title">
            <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
            {title}
          </span>
        ) : (
          title
        )}
      </h2>
      <div className="admin-panel-head-row">
        <p>{hint}</p>
        {action}
      </div>
    </div>
  );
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
  PENDING: "Waiting for confirmation",
  FAILED: "Not received",
  ACTIVE: "Active",
  BLOCKED: "Blocked",
};

const goodStatuses = new Set(["PUBLISHED", "ACTIVE", "CAPTURED", "CONFIRMED", "COMPLETED", "RESOLVED", "PARTIALLY_PAID"]);
const warnStatuses = new Set(["DRAFT", "NEW", "PENDING_PAYMENT", "PENDING", "IN_PROGRESS", "OPEN", "FILLING_FAST"]);
const badStatuses = new Set(["UNPUBLISHED", "ARCHIVED", "BLOCKED", "FAILED", "CANCELLED", "REFUNDED", "SOLD_OUT", "CLOSED"]);

function statusTone(value: string) {
  if (goodStatuses.has(value)) return "is-good";
  if (warnStatuses.has(value)) return "is-warn";
  if (badStatuses.has(value)) return "is-bad";
  return "";
}

export function StatusPill({ value }: { value: string }) {
  const tone = statusTone(value);
  return <span className={`admin-pill ${tone}`.trim()}>{statusLabels[value] ?? value.replaceAll("_", " ")}</span>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="admin-empty">
      <p>{children}</p>
    </div>
  );
}

export function RequiredMark() {
  return (
    <span className="admin-required" title="Required" aria-label="Required">
      *
    </span>
  );
}

export function Field({
  label,
  required,
  hint,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`admin-field ${className ?? ""}`.trim()}>
      <span className="admin-field-label">
        {label}
        {required ? <RequiredMark /> : null}
      </span>
      {children}
      {hint ? <span className="admin-field-hint">{hint}</span> : null}
    </label>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  live,
  action,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  live?: boolean;
  action?: ReactNode;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const canSearch = draft.trim().length > 0;
  const showIcon = !focused && !draft;
  function applySearch() {
    if (!canSearch) return;
    onChange(draft);
  }
  return (
    <div className="admin-field">
      <div className="admin-search-row">
        <span className={`admin-search-wrap ${showIcon ? "" : "is-active"}`.trim()}>
          {showIcon ? <Search size={16} strokeWidth={2.3} aria-hidden="true" /> : null}
          <input
            value={draft}
            onChange={(event) => {
              const next = event.target.value;
              setDraft(next);
              if (live || !next.trim()) onChange(next.trim() ? next : "");
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (!live) applySearch();
              }
            }}
            placeholder={placeholder}
            className="admin-input admin-search"
            aria-label={placeholder}
          />
        </span>
        {live ? action : (
          <button type="button" className="admin-btn" disabled={!canSearch} onClick={applySearch}>
            Search
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<[string, string]>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="admin-tabs" role="tablist">
      {tabs.map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} className={value === id ? "is-active" : ""} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function AdminFade({ id, children }: { id: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={id}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function ExpandCard({
  title,
  meta,
  detail,
  image,
  images,
  open,
  onToggle,
  onDelete,
  onTogglePublish,
  published,
  iconActions,
  playingCard,
  children,
}: {
  title: string;
  meta?: ReactNode;
  detail?: ReactNode;
  image?: string;
  images?: string[];
  open: boolean;
  onToggle: () => void;
  onDelete?: () => void;
  onTogglePublish?: () => void;
  published?: boolean;
  iconActions?: boolean;
  playingCard?: boolean;
  children: ReactNode;
}) {
  const photos = (images?.length ? images : image ? [image] : []).map((url) => ({ url, alt: title }));
  const media =
    photos.length > 1 && !open ? (
      <PhotoCarousel images={photos} alt={title} />
    ) : photos[0] ? (
      <img src={photos[0].url} alt="" />
    ) : (
      <span className="admin-expand-fallback" aria-hidden="true" />
    );
  if (iconActions) {
    return (
      <article className={`admin-card admin-expand-card ${playingCard ? "admin-playing-card" : ""} ${open ? "is-open" : ""} ${playingCard && published === false ? "is-hidden-card" : ""}`.trim()}>
        <div className="admin-expand-toggle">
          <button type="button" className="admin-expand-main" aria-expanded={open} onClick={onToggle}>
            {media}
            <span className="admin-expand-copy">
              <strong>{title}</strong>
              {meta ? <span>{meta}</span> : null}
              {detail ? <span className="admin-expand-detail">{detail}</span> : null}
            </span>
          </button>
          <div className="admin-expand-icons">
            {onTogglePublish ? (
              <button
                type="button"
                className={`admin-icon-btn ${published ? "is-live" : "is-hidden"}`}
                aria-label={published ? `Hide ${title} from website` : `Show ${title} on website`}
                title={published ? "Live on website" : "Hidden from website"}
                onClick={onTogglePublish}
              >
                {published ? <Eye size={16} strokeWidth={2.4} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={2.4} aria-hidden="true" />}
              </button>
            ) : null}
            <button
              type="button"
              className="admin-icon-btn"
              aria-label={open ? `Close ${title}` : `Edit ${title}`}
              aria-expanded={open}
              onClick={onToggle}
            >
              {open ? <X size={16} strokeWidth={2.4} aria-hidden="true" /> : <Pencil size={16} strokeWidth={2.4} aria-hidden="true" />}
            </button>
            {onDelete ? (
              <button type="button" className="admin-icon-btn is-danger" aria-label={`Delete ${title}`} onClick={onDelete}>
                <Trash2 size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
        {open ? <div className="admin-expand-body">{children}</div> : null}
      </article>
    );
  }
  return (
    <article className={`admin-card admin-expand-card ${open ? "is-open" : ""}`}>
      <button type="button" className="admin-expand-toggle" aria-expanded={open} aria-label={open ? `Close ${title}` : undefined} onClick={onToggle}>
        {media}
        <span className="admin-expand-copy">
          <strong>{title}</strong>
          {meta ? <span>{meta}</span> : null}
          {detail ? <span className="admin-expand-detail">{detail}</span> : null}
        </span>
        <span className={`admin-expand-action ${open ? "is-close" : ""}`.trim()}>
          {open ? <X size={16} strokeWidth={2.4} aria-hidden="true" /> : "Edit"}
        </span>
      </button>
      {open ? <div className="admin-expand-body">{children}</div> : null}
    </article>
  );
}

export function CreateCard({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <article className="admin-card admin-create-card">
      <div className={`admin-create-head ${open ? "is-open" : ""}`.trim()}>
        <div>
          <h3>{title}</h3>
          <p>{hint}</p>
        </div>
        {open ? (
          <button type="button" className="admin-panel-close" aria-label="Close" aria-expanded={open} onClick={onToggle}>
            <X size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : (
          <div className="admin-actions">
            <button type="button" className="admin-btn" aria-expanded={open} onClick={onToggle}>
              {title}
            </button>
          </div>
        )}
      </div>
      {open ? <div className="admin-create-body">{children}</div> : null}
    </article>
  );
}

export function MoreOptions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="admin-more">
      <button type="button" className="admin-btn-ghost" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Hide extra options" : "More options"}
      </button>
      <div className="admin-more-body" hidden={!open}>
        {children}
      </div>
    </div>
  );
}

export function CountValue({ value }: { value: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.p
      className="text-3xl"
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {value}
    </motion.p>
  );
}
