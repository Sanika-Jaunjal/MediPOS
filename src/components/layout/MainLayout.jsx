import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePharmacy } from '../../context/PharmacyContext';
import MorningAlertModal from '../common/MorningAlertModal';
import ToastContainer from '../common/ToastContainer';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [morningAlertOpen, setMorningAlertOpen] = useState(false);

  const { user } = useAuth();
  const { alertsSummary, backendStatus, medicines } = usePharmacy();

  useEffect(() => {
    if (!user?.id || backendStatus === 'checking') return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const storageKey = `medipos_morning_alert_${user.id}_${todayKey}`;
    if (sessionStorage.getItem(storageKey)) return;

    const hasAlerts = alertsSummary.totalAlerts > 0;
    if (hasAlerts) {
      setMorningAlertOpen(true);
      sessionStorage.setItem(storageKey, 'shown');
    } else if (medicines.length > 0) {
      sessionStorage.setItem(storageKey, 'shown');
    }
  }, [user?.id, backendStatus, alertsSummary.totalAlerts, medicines.length]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Navbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenMorningAlert={() => setMorningAlertOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-7xl animate-fade-in-up">
            <Outlet />
          </div>
        </main>
      </div>

      <MorningAlertModal
        isOpen={morningAlertOpen}
        onClose={() => setMorningAlertOpen(false)}
      />

      <ToastContainer />
    </div>
  );
}
