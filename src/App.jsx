import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GuestRoute from "./routes/GuestRoute";
import ProtectedRoute from "./routes/ProtectedRoute";
import LoginPage from "./pages/auth/LoginPage";
import DashboardLayout from "./layouts/DashboardLayout";
import DashboardPage from "./pages/DashboardPage";
import UserManagementPage from "./pages/users/UserManagementPage";
import BrandManagementPage from "./pages/products/BrandManagementPage";
import ModelManagementPage from "./pages/products/ModelManagementPage";
import ProductManagementPage from "./pages/products/ProductManagementPage";
import InventoryManagementPage from "./pages/inventory/InventoryManagementPage";
import CustomerManagementPage from "./pages/customers/CustomerManagementPage";
import PromoCodesPage from "./pages/promos/PromoCodesPage";
import StoreVisitationsPage from "./pages/storeVisitations/StoreVisitationsPage";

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
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/users" element={<UserManagementPage />} />

          {/* Products & SKU section */}
          <Route path="/products" element={<ProductManagementPage />} />
          <Route path="/products/brands" element={<BrandManagementPage />} />
          <Route path="/products/models" element={<ModelManagementPage />} />

          {/* Inventory */}
          <Route path="/inventory" element={<InventoryManagementPage />} />

          {/* Customers */}
          <Route path="/customers" element={<CustomerManagementPage />} />

          {/* Promo codes */}
          <Route path="/promos" element={<PromoCodesPage />} />

          {/* Store visitations */}
          <Route path="/store-visitations" element={<StoreVisitationsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
