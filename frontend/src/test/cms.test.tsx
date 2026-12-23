import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImageField } from "../components/admin/ImageField";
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
    renderPage(<CmsEnquiryPage type="CONTACT" pageKey="contact" title="Contact us" intro="Fallback intro" />);
    expect(await screen.findByText("Talk to us")).toBeInTheDocument();

    vi.mocked(api.getPage).mockRejectedValueOnce(new Error("missing"));
    renderPage(<CmsEnquiryPage type="CUSTOM" pageKey="customized" title="Customized trips" intro="Share dates" />);
    expect(await screen.findByText("Customized trips")).toBeInTheDocument();
  });

  it("uploads a photo into the image field", async () => {
    const adminApi = await import("../services/adminApi");
    const user = userEvent.setup();
    vi.mocked(adminApi.uploadAdminImage).mockResolvedValueOnce({ url: "/uploads/new.jpg", id: "up-2" });
    renderPage(<ImageField name="heroImageUrl" label="Hero photo" defaultValue="/places/manali.jpg" />);
    const file = new File(["abc"], "hero.png", { type: "image/png" });
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
    expect(await screen.findByDisplayValue("/uploads/new.jpg")).toBeInTheDocument();
    await user.clear(screen.getByDisplayValue("/uploads/new.jpg"));
    await user.type(screen.getByPlaceholderText("Image URL or /places/manali.jpg"), "/places/kasol.jpg");

    vi.mocked(adminApi.uploadAdminImage).mockRejectedValueOnce(new Error("fail"));
    renderPage(<ImageField name="heroImageUrl" label="Broken photo" />);
    const fileInputs = document.querySelectorAll('input[type="file"]');
    await user.upload(fileInputs[fileInputs.length - 1] as HTMLInputElement, file);
    expect(await screen.findByText("Could not upload that image. Try a JPG or PNG under 4 MB.")).toBeInTheDocument();
  });
});
