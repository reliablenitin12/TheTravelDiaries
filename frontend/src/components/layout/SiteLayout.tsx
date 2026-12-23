import { Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageFade } from "../motion/Reveal";
import { getPublicSettings } from "../../services/api";
import { FloatingActions } from "./FloatingActions";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SiteLayout() {
  const settings = useQuery({ queryKey: ["settings"], queryFn: getPublicSettings });
  const location = useLocation();
  return (
    <div className="min-h-screen bg-[#f7f5f1] pb-24 md:pb-0">
      <SiteHeader />
      <PageFade key={location.pathname}>
        <Outlet />
      </PageFade>
      <SiteFooter
        phone={settings.data?.phone ?? "9103369258"}
        email={settings.data?.email ?? "workwiththetraveldiaries@gmail.com"}
        brandName={settings.data?.brandName}
        tagline={settings.data?.tagline}
        ownerName={settings.data?.ownerName}
      />
      <FloatingActions phone={settings.data?.phone} whatsapp={settings.data?.whatsapp} />
    </div>
  );
}
