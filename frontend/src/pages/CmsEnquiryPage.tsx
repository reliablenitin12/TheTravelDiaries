import { useQuery } from "@tanstack/react-query";
import { EnquiryPage } from "./EnquiryPage";
import { getPage } from "../services/api";

export function CmsEnquiryPage({
  type,
  pageKey,
  title,
  intro,
}: {
  type: "CONTACT" | "CUSTOM" | "CORPORATE";
  pageKey: string;
  title: string;
  intro: string;
}) {
  const page = useQuery({ queryKey: ["page", pageKey], queryFn: () => getPage(pageKey) });
  return (
    <EnquiryPage
      type={type}
      title={page.data?.key === pageKey ? page.data.title : title}
      intro={page.data?.key === pageKey ? page.data.body : intro}
    />
  );
}
