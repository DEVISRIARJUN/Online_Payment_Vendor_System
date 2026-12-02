import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { HomePage } from "./pages/public/HomePage";
import { ExplorePage } from "./pages/public/ExplorePage";
import { VendorsDirectoryPage } from "./pages/public/VendorsDirectoryPage";
import { VendorDetailPage } from "./pages/public/VendorDetailPage";
import { LoginPage, RegisterPage } from "./pages/public/AuthPages";
import { CustomerBookingsPage } from "./pages/customer/CustomerBookingsPage";
import {
  VendorBookingsPage,
  VendorCalendarPage,
  VendorOverviewPage,
  VendorProfilePage,
  VendorServicesPage,
  VendorWalletPage,
} from "./pages/vendor/VendorStudioPages";
import {
  AdminOverviewPage,
  AdminPayoutsPage,
  AdminSettingsPage,
  AdminVendorsPage,
} from "./pages/admin/AdminCommandPages";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <Routes>
          {/* Public Marketplace */}
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/vendors" element={<VendorsDirectoryPage />} />
          <Route path="/vendors/:slug" element={<VendorDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Customer Portal */}
          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER", "ADMIN"]}>
                <CustomerBookingsPage />
              </ProtectedRoute>
            }
          />

          {/* Vendor Studio */}
          <Route
            path="/vendor"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/services"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorServicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/calendar"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorCalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/bookings"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/wallet"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorWalletPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/profile"
            element={
              <ProtectedRoute allowedRoles={["VENDOR"]}>
                <VendorProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Admin Command Center */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/vendors"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminVendorsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payouts"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminPayoutsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
