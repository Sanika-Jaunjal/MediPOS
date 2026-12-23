import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Pill,
  ReceiptIndianRupee,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCog,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROLES, useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const ROLE_ICONS = {
  SUPER_ADMIN: Crown,
  ADMIN: UserCog,
  PHARMACIST: Pill,
  CASHIER: ReceiptIndianRupee,
  INVENTORY_MANAGER: Boxes,
  PURCHASE_MANAGER: Truck,
};

export default function Login() {
  const { login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [selectedRoleId, setSelectedRoleId] = useState('ADMIN');
  const [email, setEmail] = useState(ROLES[1].email);
  const [password, setPassword] = useState('MediPOS@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const selectedRole = ROLES.find((r) => r.id === selectedRoleId) || ROLES[1];

  const handleSelectRole = (role) => {
    setSelectedRoleId(role.id);
    setEmail(role.email);
    setPassword('MediPOS@2026');
    setError('');
  };

  const performLogin = async (roleToUse, emailToUse) => {
    try {
      const authUser = await login({ email: emailToUse, password, roleId: roleToUse.id });
      notify({
        title: `Welcome, ${authUser.name}`,
        message: `Signed in as ${authUser.roleLabel}.`,
        type: 'success',
      });
      navigate(authUser.defaultRoute || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    performLogin(selectedRole, email);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left: Navy-Blue Brand & 6-Role Selector */}
      <div className="relative lg:w-[54%] bg-gradient-to-br from-[#060e24] via-[#0b1739] to-[#163172] text-white p-6 sm:p-10 flex flex-col justify-between overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />

        <div className="relative z-10 space-y-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/30">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold tracking-tight">MediPOS</span>
                <span className="rounded-md bg-cyan-400/20 px-2 py-0.5 text-xs font-bold text-cyan-300 border border-cyan-400/30">
                  AI
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Smart Pharmacy Management, OCR Receiving & Billing Suite
              </p>
            </div>
          </div>

          <div className="pt-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200 border border-white/15 mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role-Based Access Control (6 Roles)
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
              Select a Role to Preview & Sign In
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 max-w-xl">
              Each role unlocks tailored modules and permissions across MediPOS AI. Click any role
              card below to auto-fill credentials.
            </p>
          </div>

          {/* 6 Role Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {ROLES.map((role) => {
              const Icon = ROLE_ICONS[role.id] || UserCog;
              const isSelected = role.id === selectedRoleId;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelectRole(role)}
                  className={`group text-left rounded-2xl p-3.5 border transition-all duration-150 ${
                    isSelected
                      ? 'bg-white text-[#0b1739] border-white shadow-xl scale-[1.01]'
                      : 'bg-white/6 text-white border-white/12 hover:bg-white/12 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? 'bg-[#0b1739] text-cyan-300'
                            : 'bg-white/10 text-cyan-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold truncate">{role.label}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />}
                  </div>
                  <p
                    className={`mt-2 text-[11px] leading-relaxed line-clamp-2 ${
                      isSelected ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    {role.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-8 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>MediPOS AI v2.0 • Final-Year Project Edition</span>
          <span>Spring Boot JWT & MySQL Ready</span>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-white">
        <div className="w-full max-w-md space-y-6 animate-fade-in-up">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${selectedRole.badgeClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {selectedRole.label}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-[#0b1739]">Sign in to your account</h2>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              {selectedRole.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Access Role
              </label>
              <select
                value={selectedRoleId}
                onChange={(e) => {
                  const found = ROLES.find((r) => r.id === e.target.value);
                  if (found) handleSelectRole(found);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-[#0b1739] focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@medipos.ai"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1739] py-3 text-sm font-bold text-white shadow-md hover:bg-[#1a326d] transition-colors"
            >
              Sign In as {selectedRole.shortLabel}
              <ArrowRight className="h-4 w-4 text-cyan-300" />
            </button>
          </form>

          {/* Permitted Modules Preview */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Permitted Modules for {selectedRole.shortLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selectedRole.allowedRoutes.map((route) => {
                const labelMap = {
                  '/': 'Dashboard',
                  '/medicines': 'Medicines',
                  '/smart-receiving': 'Smart OCR Receiving',
                  '/inventory': 'Inventory',
                  '/billing': 'Sales & Billing',
                  '/suppliers': 'Suppliers',
                  '/ai-insights': 'AI Insights',
                };
                return (
                  <span
                    key={route}
                    className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0b1739]"
                  >
                    {labelMap[route] || route}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
