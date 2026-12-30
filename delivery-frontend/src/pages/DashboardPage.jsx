import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Power,
  RefreshCw,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deliveryApi, formatINR } from '../services/api';

const STATUS_STYLE = {
  OFFERED: 'bg-amber-100 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-blue-100 text-blue-800 border-blue-200',
  PICKED_UP: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  OUT_FOR_DELIVERY: 'bg-cyan-100 text-cyan-800 border-cyan-200',
};

export default function DashboardPage() {
  const { partner, refreshProfile } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [otpById, setOtpById] = useState({});
  const [sharingGps, setSharingGps] = useState(false);
  const [lastCoords, setLastCoords] = useState(null);
  const [msg, setMsg] = useState(null);
  const watchIdRef = useRef(null);
  const lastPushRef = useRef(0);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await deliveryApi.getAssignments();
      setAssignments(res?.data || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile().catch(() => {});
    loadAssignments();
    const timer = setInterval(loadAssignments, 15000);
    return () => clearInterval(timer);
  }, [loadAssignments, refreshProfile]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const toggleOnline = async () => {
    try {
      await deliveryApi.setAvailability(!partner?.onlineAvailable);
      await refreshProfile();
      setMsg({
        type: 'success',
        text: !partner?.onlineAvailable ? 'You are now ONLINE and eligible for nearby pickups.' : 'You are now OFFLINE.',
      });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const toggleGpsSharing = () => {
    if (sharingGps) {
      if (watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setSharingGps(false);
      return;
    }
    if (!navigator.geolocation) {
      setMsg({ type: 'error', text: 'Geolocation API is not supported on this device/browser.' });
      return;
    }
    setSharingGps(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        // Throttle API calls to max once every 10 seconds
        if (now - lastPushRef.current < 10000) return;
        lastPushRef.current = now;
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLastCoords({ lat, lng });
        try {
          await deliveryApi.updateLocation(lat, lng);
        } catch {
          // ignore transient network drop
        }
      },
      (err) => {
        setSharingGps(false);
        setMsg({
          type: 'error',
          text: err.code === 1
            ? 'Location permission denied. Enable GPS permission to share live location.'
            : 'Unable to read GPS coordinates.',
        });
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  };

  const runAction = async (id, fn, successText) => {
    setBusyId(id);
    setMsg(null);
    try {
      await fn();
      setMsg({ type: 'success', text: successText });
      await loadAssignments();
      await refreshProfile();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status & GPS Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Hello, {partner?.fullName}</h1>
          <p className="text-xs text-slate-500">
            {partner?.vehicleType} {partner?.vehicleNumber ? `• ${partner.vehicleNumber}` : ''} • Completed: <strong>{partner?.completedDeliveries ?? 0}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleGpsSharing}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              sharingGps
                ? 'border-sky-300 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LocateFixed className={`h-4 w-4 ${sharingGps ? 'text-sky-600 animate-pulse' : ''}`} />
            {sharingGps ? 'Sharing Live GPS' : 'Share Device GPS'}
          </button>
          <button
            type="button"
            onClick={toggleOnline}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors ${
              partner?.onlineAvailable ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-700 hover:bg-slate-800'
            }`}
          >
            <Power className="h-4 w-4" />
            {partner?.onlineAvailable ? 'Online (Tap to Go Offline)' : 'Offline (Go Online)'}
          </button>
        </div>
      </div>

      {lastCoords && (
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Navigation className="h-3.5 w-3.5 text-sky-600" />
          Last GPS broadcast: {lastCoords.lat}, {lastCoords.lng} (throttled every 10s, shared only during active deliveries)
        </p>
      )}

      {msg && (
        <div className={`rounded-xl border px-4 py-3 text-xs font-semibold ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Active &amp; Offered Deliveries</h2>
        <button type="button" onClick={loadAssignments} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {loading && assignments.length === 0 ? (
        <div className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : assignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No active delivery assignments right now. Stay online with GPS enabled to receive nearby pharmacy pickups.
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{a.orderNumber}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[a.status] || 'bg-slate-100'}`}>
                      {a.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {a.paymentMode} • {formatINR(a.totalAmount)}
                    {a.distanceToPickupKm != null ? ` • ${a.distanceToPickupKm} km to pickup` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                  <p className="font-bold text-slate-900 flex items-center gap-1.5"><Store className="h-4 w-4 text-sky-600" /> Pickup: {a.pharmacyName}</p>
                  <p className="text-slate-600">{a.pharmacyAddress}</p>
                  <p className="text-slate-500 flex items-center gap-1"><Phone className="h-3 w-3" /> {a.pharmacyPhone}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                  <p className="font-bold text-slate-900 flex items-center gap-1.5"><MapPin className="h-4 w-4 text-emerald-600" /> Drop: {a.recipientName}</p>
                  <p className="text-slate-600">{a.deliveryAddress}</p>
                  <p className="text-slate-500 flex items-center gap-1"><Phone className="h-3 w-3" /> {a.recipientPhone}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {a.status === 'OFFERED' && (
                  <>
                    <button type="button" disabled={busyId === a.id} onClick={() => runAction(a.id, () => deliveryApi.accept(a.id), 'Assignment accepted! Proceed to pharmacy for pickup.')} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Accept Delivery
                    </button>
                    <button type="button" disabled={busyId === a.id} onClick={() => {
                      const r = window.prompt('Reason for rejection:', 'Too far / Busy');
                      if (r !== null) runAction(a.id, () => deliveryApi.reject(a.id, r), 'Assignment rejected. Returned for reassignment.');
                    }} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </>
                )}

                {a.status === 'ACCEPTED' && (
                  <button type="button" disabled={busyId === a.id} onClick={() => runAction(a.id, () => deliveryApi.pickup(a.id), 'Order marked as picked up from pharmacy.')} className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700">
                    Confirm Pickup from Pharmacy
                  </button>
                )}

                {a.status === 'PICKED_UP' && (
                  <button type="button" disabled={busyId === a.id} onClick={() => runAction(a.id, () => deliveryApi.outForDelivery(a.id), 'Customer notified: Out for Delivery.')} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700">
                    Start Delivery (Out for Delivery)
                  </button>
                )}

                {(a.status === 'OUT_FOR_DELIVERY' || a.status === 'PICKED_UP') && (
                  <div className="flex flex-wrap items-center gap-2 ml-auto">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit OTP"
                      value={otpById[a.id] || ''}
                      onChange={(e) => setOtpById((prev) => ({ ...prev, [a.id]: e.target.value.replace(/\D/g, '') }))}
                      className="w-32 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tracking-widest text-center"
                    />
                    <button
                      type="button"
                      disabled={busyId === a.id || (otpById[a.id] || '').length !== 6}
                      onClick={() => runAction(a.id, () => deliveryApi.deliverWithOtp(a.id, otpById[a.id]), 'Delivery confirmed with customer OTP!')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-4 w-4" /> Verify OTP &amp; Deliver
                    </button>
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={() => {
                        const reason = window.prompt('Failure reason:', 'Customer unreachable');
                        if (reason !== null) runAction(a.id, () => deliveryApi.fail(a.id, reason), 'Failure logged; order returned to pharmacy for reassignment.');
                      }}
                      className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Mark Failed
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
