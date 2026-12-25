import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CreateCard, ExpandCard, Field, MoreOptions, StatusPill } from "../components/admin/AdminUi";
import { DestinationImagesField, ImageField } from "../components/admin/ImageField";
import { CmsEnquiryPage } from "../pages/CmsEnquiryPage";
import { renderPage } from "./render";

vi.mock("../services/api", () => ({
  getPage: vi.fn(),
  submitEnquiry: vi.fn(),
}));

vi.mock("../services/adminApi", () => ({
  uploadAdminImage: vi.fn(),
}));

describe("cms editors", () => {
  it("loads enquiry copy from website pages and falls back when missing", async () => {
    const api = await import("../services/api");
    vi.mocked(api.getPage).mockResolvedValueOnce({ key: "contact", title: "Talk to us", body: "Send a note." });
    renderPage(<CmsEnquiryPage type="CONTACT" pageKey="contact" />);
    expect(await screen.findByText("Talk to us")).toBeInTheDocument();

    vi.mocked(api.getPage).mockRejectedValueOnce(new Error("missing"));
    renderPage(<CmsEnquiryPage type="CUSTOM" pageKey="customized" />);
    expect(await screen.findByText("Page not found.")).toBeInTheDocument();

    vi.mocked(api.getPage).mockImplementationOnce(() => new Promise(() => undefined));
    renderPage(<CmsEnquiryPage type="CORPORATE" pageKey="corporate" />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("uploads a photo into the image field", async () => {
    const adminApi = await import("../services/adminApi");
    const user = userEvent.setup();
    vi.mocked(adminApi.uploadAdminImage).mockResolvedValueOnce({ url: "/uploads/new.jpg", id: "up-2" });
    renderPage(<ImageField name="heroImageUrl" label="Hero photo" defaultValue="/places/manali.jpg" />);
    const file = new File(["abc"], "hero.png", { type: "image/png" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(await screen.findByDisplayValue("/uploads/new.jpg")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Example: /places/manali.jpg")).not.toBeInTheDocument();

    vi.mocked(adminApi.uploadAdminImage).mockRejectedValueOnce(new Error("fail"));
    renderPage(<ImageField name="heroImageUrl" label="Broken photo" />);
    const fileInputs = document.querySelectorAll('input[type="file"]');
    await user.upload(fileInputs[fileInputs.length - 1] as HTMLInputElement, file);
    expect(await screen.findByText("Could not upload that image. Try a JPG or PNG under 4 MB.")).toBeInTheDocument();
    await user.upload(fileInputs[fileInputs.length - 1] as HTMLInputElement, []);
  });

  it("uploads and removes destination photos", async () => {
    const adminApi = await import("../services/adminApi");
    const user = userEvent.setup();
    vi.mocked(adminApi.uploadAdminImage).mockResolvedValueOnce({ url: "/uploads/gallery.jpg", id: "up-3" });
    renderPage(<DestinationImagesField defaultUrls={["/places/manali.jpg", "/places/%E0%A4%A"]} />);
    expect(screen.getByText("manali.jpg")).toBeInTheDocument();
    expect(screen.getByText("%E0%A4%A")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Example: /places/manali.jpg")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add photo" })).not.toBeInTheDocument();
    const file = new File(["abc"], "gallery.png", { type: "image/png" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(await screen.findByDisplayValue("/uploads/gallery.jpg")).toBeInTheDocument();
    expect(screen.getByText("gallery.png")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete photo" })[0]);
    vi.mocked(adminApi.uploadAdminImage).mockResolvedValueOnce({ url: "/uploads/gallery.jpg", id: "up-3" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(await screen.findByDisplayValue("/uploads/gallery.jpg")).toBeInTheDocument();
    vi.mocked(adminApi.uploadAdminImage).mockResolvedValueOnce({ url: "/uploads/gallery.jpg", id: "up-3" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(screen.getAllByDisplayValue("/uploads/gallery.jpg")).toHaveLength(1);
    vi.mocked(adminApi.uploadAdminImage).mockRejectedValueOnce(new Error("fail"));
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(await screen.findByText("Could not upload that image. Try a JPG or PNG under 4 MB.")).toBeInTheDocument();
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, []);
  });

  it("allows only 5 destination photos and deletes with the cross button", async () => {
    const adminApi = await import("../services/adminApi");
    const user = userEvent.setup();
    vi.mocked(adminApi.uploadAdminImage)
      .mockResolvedValueOnce({ url: "/uploads/one.jpg", id: "up-1" })
      .mockResolvedValueOnce({ url: "/uploads/two.jpg", id: "up-2" });
    renderPage(<DestinationImagesField defaultUrls={["/a.jpg", "/b.jpg", "/c.jpg", "/d.jpg"]} />);
    const file = new File(["abc"], "gallery.png", { type: "image/png" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, [file, file]);
    expect(await screen.findByText("You can upload up to 5 photos for a destination.")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("/uploads/one.jpg")).toBeInTheDocument();
    expect(screen.getByText("gallery.png")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("/uploads/two.jpg")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("5 photos added")).toBeInTheDocument();
    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [file] } });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    await user.click(screen.getAllByRole("button", { name: "Delete photo" })[0]);
    expect(screen.getByText("Choose photos")).toBeInTheDocument();
  });

  it("shows a field title, required star, and optional hint", () => {
    renderPage(
      <Field label="Trip title" required hint="Shown on the website">
        <input name="title" />
      </Field>,
    );
    expect(screen.getByText("Trip title")).toBeInTheDocument();
    expect(screen.getByLabelText("Required")).toBeInTheDocument();
    expect(screen.getByText("Shown on the website")).toBeInTheDocument();
    renderPage(
      <Field label="Pickup">
        <input name="pickup" />
      </Field>,
    );
    expect(screen.getByText("Pickup")).toBeInTheDocument();
  });

  it("opens create, expand, and extra option cards", async () => {
    const user = userEvent.setup();
    renderPage(
      <CreateCard title="Add a new trip" hint="Fill the examples" open={false} onToggle={() => undefined}>
        <p>Create form</p>
      </CreateCard>,
    );
    expect(screen.queryByText("Create form")).not.toBeInTheDocument();
    renderPage(
      <CreateCard title="Add a new trip" hint="Fill the examples" open onToggle={() => undefined}>
        <p>Create form</p>
      </CreateCard>,
    );
    expect(screen.getByText("Create form")).toBeInTheDocument();
    const togglePublish = vi.fn();
    renderPage(
      <ExpandCard title="Manali" meta="India · North India" detail="Best time: March to June" images={["/places/manali.jpg", "/places/kasol.jpg"]} open={false} iconActions playingCard published onToggle={() => undefined} onTogglePublish={togglePublish} onDelete={() => undefined}>
        <p>Destination editor</p>
      </ExpandCard>,
    );
    expect(screen.getByText("Best time: March to June")).toBeInTheDocument();
    expect(document.querySelector(".photo-carousel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Manali from website" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide Manali from website" }));
    expect(togglePublish).toHaveBeenCalled();
    renderPage(
      <ExpandCard title="Spiti" meta="India · North India" open={false} iconActions playingCard published={false} onToggle={() => undefined} onTogglePublish={() => undefined}>
        <p>Hidden destination</p>
      </ExpandCard>,
    );
    expect(screen.getByRole("button", { name: "Show Spiti on website" })).toBeInTheDocument();
    expect(document.querySelector(".admin-playing-card.is-hidden-card")).toBeInTheDocument();
    renderPage(
      <ExpandCard title="Kashmir" meta="Live on website" open={false} onToggle={() => undefined}>
        <p>Trip editor</p>
      </ExpandCard>,
    );
    expect(screen.queryByText("Trip editor")).not.toBeInTheDocument();
    renderPage(
      <ExpandCard title="Kashmir" image="/places/manali.jpg" open onToggle={() => undefined}>
        <p>Trip editor</p>
      </ExpandCard>,
    );
    expect(screen.getByText("Trip editor")).toBeInTheDocument();
    renderPage(
      <MoreOptions>
        <p>Google title</p>
      </MoreOptions>,
    );
    expect(screen.getByText("Google title")).not.toBeVisible();
    await user.click(screen.getByRole("button", { name: "More options" }));
    expect(screen.getByText("Google title")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Hide extra options" }));
    expect(screen.getByText("Google title")).not.toBeVisible();
  });

  it("colors live, waiting, and hidden status pills", () => {
    renderPage(
      <>
        <StatusPill value="PUBLISHED" />
        <StatusPill value="PENDING_PAYMENT" />
        <StatusPill value="UNPUBLISHED" />
        <StatusPill value="CUSTOM_STATE" />
      </>,
    );
    expect(screen.getByText("Live on website")).toHaveClass("is-good");
    expect(screen.getByText("Waiting for payment")).toHaveClass("is-warn");
    expect(screen.getByText("Hidden")).toHaveClass("is-bad");
    expect(screen.getByText("CUSTOM STATE")).toHaveClass("admin-pill");
  });
});
