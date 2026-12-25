import { useQuery } from "@tanstack/react-query";
import { PageLoader } from "../components/motion/PageLoader";
import { EnquiryPage } from "./EnquiryPage";
import { getPage } from "../services/api";

export function CmsEnquiryPage({
  type,
  pageKey,
}: {
  type: "CONTACT" | "CUSTOM" | "CORPORATE";
  pageKey: string;
}) {
  const page = useQuery({ queryKey: ["page", pageKey], queryFn: () => getPage(pageKey) });
  if (page.isLoading) return <PageLoader label="Loading…" />;
  if (!page.data) return <p className="site-wrap py-16">Page not found.</p>;
  return <EnquiryPage type={type} title={page.data.title} intro={page.data.body} />;
}
