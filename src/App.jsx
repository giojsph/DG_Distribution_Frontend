import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GuestRoute from "./routes/GuestRoute";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import LoginPage from "./pages/auth/LoginPage";
import DashboardLayout from "./layouts/DashboardLayout";
import DashboardPage from "./pages/DashboardPage";
import UserManagementPage from "./pages/users/UserManagementPage";
import BrandManagementPage from "./pages/products/BrandManagementPage";
import ModelManagementPage from "./pages/products/ModelManagementPage";
import CategoryManagementPage from "./pages/products/CategoryManagementPage";
import ProductManagementPage from "./pages/products/ProductManagementPage";
import InventoryManagementPage from "./pages/inventory/InventoryManagementPage";
import CustomerManagementPage from "./pages/customers/CustomerManagementPage";
import PromoCodesPage from "./pages/promos/PromoCodesPage";
import StoreVisitationsPage from "./pages/storeVisitations/StoreVisitationsPage";
import DailyReportPage from "./pages/agent/DailyReportPage";
import PerformancePage from "./pages/agent/PerformancePage";
import DailyReportsAdminPage from "./pages/admin/DailyReportsAdminPage";
import AgentActivityPage from "./pages/admin/AgentActivityPage";
import ReportsPage from "./pages/admin/ReportsPage";
import ReportPrintPage from "./pages/admin/ReportPrintPage";
import OrdersPage from "./pages/admin/OrdersPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          {/* Shared — every authenticated role lands here; the page itself
              renders different content per role (see DashboardPage). */}
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Everything below is Admin-only per the System Administrator
              user stories (user management, product/SKU catalog, inventory
              adjustments, customers, promo codes, route assignment). Agents
              have no UI for these today, so they're gated at the route
              level, not just hidden from the nav. */}
          <Route
            path="/users"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <UserManagementPage />
              </RoleRoute>
            }
          />

          {/* Products & SKU section */}
          <Route
            path="/products"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <ProductManagementPage />
              </RoleRoute>
            }
          />
          <Route
            path="/products/brands"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <BrandManagementPage />
              </RoleRoute>
            }
          />
          <Route
            path="/products/models"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <ModelManagementPage />
              </RoleRoute>
            }
          />
          <Route
            path="/products/categories"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <CategoryManagementPage />
              </RoleRoute>
            }
          />

          {/* Inventory */}
          <Route
            path="/inventory"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <InventoryManagementPage />
              </RoleRoute>
            }
          />

          {/* Customers */}
          <Route
            path="/customers"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <CustomerManagementPage />
              </RoleRoute>
            }
          />

          {/* Promo codes */}
          <Route
            path="/promos"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <PromoCodesPage />
              </RoleRoute>
            }
          />

          {/* Store visitations */}
          <Route
            path="/store-visitations"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <StoreVisitationsPage />
              </RoleRoute>
            }
          />

          {/* Customer orders agents submit at store visits (read-only) */}
          <Route
            path="/orders"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <OrdersPage />
              </RoleRoute>
            }
          />

          {/* Daily-report review (admin side of the agent's Daily Report) */}
          <Route
            path="/daily-reports"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <DailyReportsAdminPage />
              </RoleRoute>
            }
          />

          {/* Agent activity — check-ins, transactions, GPS captures */}
          <Route
            path="/agent-activity"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <AgentActivityPage />
              </RoleRoute>
            }
          />

          {/* Sales / inventory / agent-performance reports */}
          <Route
            path="/reports"
            element={
              <RoleRoute allowedRoles={["ADMIN"]}>
                <ReportsPage />
              </RoleRoute>
            }
          />

          {/* Agent-only — Area Development Specialist user stories.
              "My routes" for the day lives at /dashboard itself (see
              DashboardPage); these are the other agent-only screens. */}
          <Route
            path="/daily-report"
            element={
              <RoleRoute allowedRoles={["USER"]}>
                <DailyReportPage />
              </RoleRoute>
            }
          />
          <Route
            path="/my-performance"
            element={
              <RoleRoute allowedRoles={["USER"]}>
                <PerformancePage />
              </RoleRoute>
            }
          />
        </Route>

        {/* Printable report view — deliberately outside DashboardLayout so
            there's no sidebar/header chrome to fight with @media print;
            still gated behind auth + ADMIN role. */}
        <Route
          path="/reports/print/:type"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["ADMIN"]}>
                <ReportPrintPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
