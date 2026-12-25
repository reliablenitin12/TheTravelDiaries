import { useState } from "react";
import { X } from "lucide-react";
import { Field, RequiredMark } from "./AdminUi";
import { uploadAdminImage } from "../../services/adminApi";
import { notifyError } from "../../lib/notify";

const maxDestinationPhotos = 5;

function photoNameFromUrl(url: string) {
  const part = url.split("/").filter(Boolean).at(-1) || url;
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

export function ImageField({
  name,
  label,
  defaultValue = "",
  required,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);

  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadAdminImage(file);
      setUrl(uploaded.url);
    } catch {
      notifyError("Could not upload that image. Try a JPG or PNG under 4 MB.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2 text-sm">
      <Field label={label} required={required} hint="Upload a JPG, PNG, or WEBP photo.">
        {url ? <img src={url} alt="" className="h-28 w-full rounded-xl object-cover" /> : null}
        <input type="hidden" name={name} value={url} required={required} />
      </Field>
      <Field label="Upload photo">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={busy}
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
      </Field>
      {busy ? <span className="text-xs text-slate-500">Uploading photo…</span> : null}
    </div>
  );
}

export function DestinationImagesField({ defaultUrls = [], required }: { defaultUrls?: string[]; required?: boolean }) {
  const [photos, setPhotos] = useState(
    defaultUrls
      .filter(Boolean)
      .slice(0, maxDestinationPhotos)
      .map((url) => ({ url, name: photoNameFromUrl(url) })),
  );
  const [busy, setBusy] = useState(false);
  const remaining = Math.max(0, maxDestinationPhotos - photos.length);

  async function onFiles(input: HTMLInputElement) {
    const files = input.files;
    if (!files?.length) return;
    if (remaining === 0) {
      notifyError("You can upload up to 5 photos for a destination.");
      input.value = "";
      return;
    }
    const selected = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      notifyError("You can upload up to 5 photos for a destination.");
    }
    setBusy(true);
    try {
      for (const file of selected) {
        const uploaded = (await uploadAdminImage(file)).url;
        setPhotos((current) =>
          current.some((photo) => photo.url === uploaded) || current.length >= maxDestinationPhotos
            ? current
            : [...current, { url: uploaded, name: file.name }],
        );
      }
    } catch {
      notifyError("Could not upload that image. Try a JPG or PNG under 4 MB.");
    } finally {
      input.value = "";
      setBusy(false);
    }
  }

  return (
    <div className="admin-destination-photos">
      <span className="admin-field-label">
        Destination photos
        {required ? <RequiredMark /> : null}
      </span>
      <label className={`admin-upload-box ${remaining === 0 ? "is-disabled" : ""}`.trim()}>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          disabled={busy || remaining === 0}
          aria-label="Upload photos"
          onChange={(event) => void onFiles(event.currentTarget)}
        />
        <strong>{busy ? "Uploading photos…" : remaining === 0 ? "5 photos added" : "Choose photos"}</strong>
        <span>{remaining === 0 ? "Delete a photo to add another" : "JPG, PNG or WEBP · up to 5"}</span>
      </label>
      {photos.length > 0 && (
        <div className="admin-photo-list">
          {photos.map((photo, index) => (
            <div key={photo.url} className="admin-photo-row">
              <span className="admin-photo-name">{photo.name}</span>
              <input type="hidden" name="images" value={photo.url} />
              <button
                type="button"
                className="admin-panel-close"
                aria-label="Delete photo"
                onClick={() => setPhotos((current) => current.filter((item) => item.url !== photo.url))}
              >
                <X size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
              {index === 0 ? <span className="admin-photo-cover">Cover</span> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
