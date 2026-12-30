import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { LocationProvider } from './context/LocationContext';
import AuthPage from './pages/AuthPage';
import CartCheckoutPage from './pages/CartCheckoutPage';
import HomePage from './pages/HomePage';
import MedicinesPage from './pages/MedicinesPage';
import OrderDetailPage from './pages/OrderDetailPage';
import OrdersPage from './pages/OrdersPage';
import PharmaciesPage from './pages/PharmaciesPage';
import PharmacyDetailPage from './pages/PharmacyDetailPage';
import PrescriptionsPage from './pages/PrescriptionsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProfilePage from './pages/ProfilePage';
import TrackOrderPage from './pages/TrackOrderPage';

function RequireCustomer({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="pharmacies" element={<PharmaciesPage />} />
                <Route path="pharmacies/:pharmacyId" element={<PharmacyDetailPage />} />
                <Route path="pharmacies/:pharmacyId/medicines/:medicineId" element={<ProductDetailPage />} />
                <Route path="medicines" element={<MedicinesPage />} />
                <Route path="login" element={<AuthPage mode="login" />} />
                <Route path="register" element={<AuthPage mode="register" />} />
                <Route path="track" element={<TrackOrderPage />} />
                <Route
                  path="cart"
                  element={
                    <RequireCustomer>
                      <CartCheckoutPage />
                    </RequireCustomer>
                  }
                />
                <Route
                  path="prescriptions"
                  element={
                    <RequireCustomer>
                      <PrescriptionsPage />
                    </RequireCustomer>
                  }
                />
                <Route
                  path="orders"
                  element={
                    <RequireCustomer>
                      <OrdersPage />
                    </RequireCustomer>
                  }
                />
                <Route
                  path="orders/:orderId"
                  element={
                    <RequireCustomer>
                      <OrderDetailPage />
                    </RequireCustomer>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <RequireCustomer>
                      <ProfilePage />
                    </RequireCustomer>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
