import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ConfirmDialog } from "../components/motion/ConfirmDialog";
import { ToastViewport } from "../components/motion/ToastViewport";

export function renderPage(ui: ReactElement, route = "/") {
  cleanup();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastViewport />
        <ConfirmDialog />
        {ui}
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

export function renderRoute(path: string, element: ReactElement, route = path) {
  cleanup();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastViewport />
        <ConfirmDialog />
        <Routes>
          <Route path={path} element={element} />
          <Route path="/login" element={<p>Login screen</p>} />
          <Route path="/login/callback" element={<p>Callback screen</p>} />
          <Route path="/account" element={<p>Account screen</p>} />
          <Route path="/booking/:id" element={<p>Booking screen</p>} />
          <Route path="/trips/:slug" element={<p>Trip screen</p>} />
          <Route path="/admin" element={<p>Admin screen</p>} />
          <Route path="/" element={<p>Home screen</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
