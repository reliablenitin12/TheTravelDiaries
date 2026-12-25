import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { SiteLayout } from "../components/layout/SiteLayout";
import { ConfirmDialog } from "../components/motion/ConfirmDialog";
import { ToastViewport } from "../components/motion/ToastViewport";
import { AccountPage, LoginCallbackPage, LoginPage } from "../pages/AuthPages";
import { DestinationPage, DestinationsPage } from "../pages/DestinationPage";
import { CmsEnquiryPage } from "../pages/CmsEnquiryPage";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { AdminConsole } from "../pages/admin/AdminConsole";
import { AboutPage, BlogDetailPage, BlogsPage, FaqsPage, PolicyPage, ReviewsPage } from "../pages/SimplePages";
import { BookingPayPage } from "../pages/BookingPayPage";
import { TripDetailPage } from "../pages/TripDetailPage";
import { TripsPage } from "../pages/TripsPage";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastViewport />
        <ConfirmDialog />
        <Routes>
          <Route path="/admin" element={<AdminConsole />} />
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/trips/:slug" element={<TripDetailPage />} />
            <Route path="/destinations" element={<DestinationsPage />} />
            <Route path="/destinations/:slug" element={<DestinationPage />} />
            <Route path="/customized" element={<CmsEnquiryPage type="CUSTOM" pageKey="customized" />} />
            <Route path="/corporate" element={<CmsEnquiryPage type="CORPORATE" pageKey="corporate" />} />
            <Route path="/contact" element={<CmsEnquiryPage type="CONTACT" pageKey="contact" />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/blogs" element={<BlogsPage />} />
            <Route path="/blogs/:slug" element={<BlogDetailPage />} />
            <Route path="/policies/:key" element={<PolicyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/callback" element={<LoginCallbackPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/booking/:id" element={<BookingPayPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
