import { useState } from 'react';
import { ArrowRight, Clock, Lock, Mail, Phone, Pill, ShieldCheck, Truck, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AuthAmbientScene from '../components/three/AuthAmbientScene';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) await register({ fullName, email, phone, password });
      else await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/10">
        {/* Left 3D Molecular Showcase Panel */}
        <div className="hero-mesh relative lg:col-span-6 p-8 sm:p-10 text-white flex flex-col justify-between overflow-hidden min-h-[240px] lg:min-h-[540px]">
          <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-45" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-85">
            <AuthAmbientScene className="w-full h-full pointer-events-none" />
          </div>

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg shadow-teal-500/30">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold leading-none tracking-tight">QuickMed</p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-200/90">by MediPOS</p>
            </div>
          </div>

          <div className="relative z-10 space-y-4 mt-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              Healthcare synced with{' '}
              <span className="bg-gradient-to-r from-teal-300 to-sky-300 bg-clip-text text-transparent">
                real-time pharmacy stock.
              </span>
            </h2>
            <div className="hidden lg:grid grid-cols-1 gap-2.5 pt-2 text-xs text-slate-100/90">
              <div className="glass-dark inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                <span>Verified licensed pharmacies within 6 KM</span>
              </div>
              <div className="glass-dark inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5">
                <Clock className="h-4 w-4 text-sky-300 shrink-0" />
                <span>Live road-routed ETAs &amp; order tracking</span>
              </div>
              <div className="glass-dark inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5">
                <Truck className="h-4 w-4 text-teal-300 shrink-0" />
                <span>OTP-secured doorstep medicine delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          <div className="space-y-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
                {isRegister ? 'Customer Onboarding' : 'Customer Portal'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {isRegister ? 'Create QuickMed Account' : 'Welcome Back'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {isRegister
                  ? 'Order medicines, upload prescriptions, and track deliveries live.'
                  : 'Sign in to access your cart, prescriptions, and order history.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
                    />
                  </div>
                </>
              )}
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={isRegister ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 py-3 text-sm font-bold text-white shadow-lg shadow-teal-600/25 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 transition-all"
              >
                {submitting ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="text-center text-xs text-slate-500">
              {isRegister ? (
                <>
                  Already have an account?{' '}
                  <Link to="/login" className="font-bold text-teal-700 hover:underline">
                    Sign In
                  </Link>
                </>
              ) : (
                <>
                  New to QuickMed?{' '}
                  <Link to="/register" className="font-bold text-teal-700 hover:underline">
                    Create an account
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
