import { useState } from "react";
import { uploadAdminImage } from "../../services/adminApi";
import { notifyError } from "../../lib/notify";

export function ImageField({
  name,
  label,
  defaultValue = "",
  placeholder = "Image URL or /places/manali.jpg",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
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
    <label className="grid gap-2 text-sm">
      {label}
      {url ? <img src={url} alt="" className="h-28 w-full object-cover" /> : null}
      <input name={name} value={url} onChange={(event) => setUrl(event.target.value)} placeholder={placeholder} className="border px-3 py-2" />
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={busy}
        onChange={(event) => void onFile(event.target.files?.[0])}
      />
      {busy ? <span className="text-xs text-slate-500">Uploading photo…</span> : null}
    </label>
  );
}
