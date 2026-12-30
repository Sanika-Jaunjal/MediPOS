import { Bike, History, LayoutDashboard, LogOut } from 'lucide-react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';

function DeliveryLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const navClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
      isActive ? 'bg-sky-50 text-sky-800' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <Bike className="h-4 w-4" />
            </div>
            <span className="text-sm">QuickMed <span className="text-sky-600">Delivery</span></span>
          </div>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}><LayoutDashboard className="h-3.5 w-3.5" /> Dispatch</NavLink>
            <NavLink to="/history" className={navClass}><History className="h-3.5 w-3.5" /> History</NavLink>
            <button
              type="button"
              onClick={() => { logout(); navigate('/login'); }}
              className="ml-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl w-full flex-1 px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

function RequirePartner({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<RequirePartner><DeliveryLayout /></RequirePartner>}>
            <Route index element={<DashboardPage />} />
            <Route path="history" element={<HistoryPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
