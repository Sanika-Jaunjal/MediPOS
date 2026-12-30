import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { PharmacyProvider } from './context/PharmacyContext';
import AIInsights from './pages/AIInsights';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Login from './pages/Login';
import Medicines from './pages/Medicines';
import QuickMedOrders from './pages/QuickMedOrders';
import SalesBilling from './pages/SalesBilling';
import SmartReceiving from './pages/SmartReceiving';
import Suppliers from './pages/Suppliers';

function ProtectedRoute({ children, routePath }) {
  const { isAuthenticated, user, canAccess } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (routePath && !canAccess(routePath)) {
    return <Navigate to={user?.defaultRoute || '/'} replace />;
  }
  return children;
}

function LoginGuard() {
  const { isAuthenticated, user } = useAuth();
  if (isAuthenticated) {
    return <Navigate to={user?.defaultRoute || '/'} replace />;
  }
  return <Login />;
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <PharmacyProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginGuard />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                <Route
                  index
                  element={
                    <ProtectedRoute routePath="/">
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="medicines"
                  element={
                    <ProtectedRoute routePath="/medicines">
                      <Medicines />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="smart-receiving"
                  element={
                    <ProtectedRoute routePath="/smart-receiving">
                      <SmartReceiving />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="inventory"
                  element={
                    <ProtectedRoute routePath="/inventory">
                      <Inventory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="billing"
                  element={
                    <ProtectedRoute routePath="/billing">
                      <SalesBilling />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="quickmed-orders"
                  element={
                    <ProtectedRoute routePath="/quickmed-orders">
                      <QuickMedOrders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="suppliers"
                  element={
                    <ProtectedRoute routePath="/suppliers">
                      <Suppliers />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="ai-insights"
                  element={
                    <ProtectedRoute routePath="/ai-insights">
                      <AIInsights />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </PharmacyProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}
