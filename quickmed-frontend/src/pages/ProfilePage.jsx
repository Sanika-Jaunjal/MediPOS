import { useEffect, useState } from 'react';
import { Check, MapPin, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { quickmedApi } from '../services/api';

const EMPTY_ADDR = { label: 'Home', recipientName: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', isDefault: true };

export default function ProfilePage() {
  const { customer, refreshProfile } = useAuth();
  const [profile, setProfile] = useState({ fullName: customer?.fullName || '', phone: customer?.phone || '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState(EMPTY_ADDR);
  const [showAddForm, setShowAddForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadAll = () => {
    quickmedApi.getProfile().then((res) => { if (res?.data) setProfile({ fullName: res.data.fullName || '', phone: res.data.phone || '' }); }).catch(() => {});
    quickmedApi.getAddresses().then((res) => setAddresses(res?.data || [])).catch(() => {});
  };

  useEffect(() => { loadAll(); }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault(); setError(''); setMsg('');
    try { await quickmedApi.updateProfile(profile); await refreshProfile(); setMsg('Profile updated.'); }
    catch (err) { setError(err.message); }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault(); setError('');
    try { await quickmedApi.addAddress(newAddr); setNewAddr(EMPTY_ADDR); setShowAddForm(false); loadAll(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="text-2xl font-extrabold text-slate-900">My Profile &amp; Saved Addresses</h1>
      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">{msg}</div>}
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">{error}</div>}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><User className="h-4 w-4 text-teal-600" /> Account Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input type="text" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Full Name" />
          <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Phone" />
          <input type="email" disabled value={customer?.email || ''} className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500" />
        </div>
        <button type="submit" className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white">Save Changes</button>
      </form>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><MapPin className="h-5 w-5 text-teal-600" /> Saved Addresses</h2>
          <button type="button" onClick={() => setShowAddForm(!showAddForm)} className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"><Plus className="h-3.5 w-3.5" /> Add Address</button>
        </div>
        {showAddForm && (
          <form onSubmit={handleAddAddress} className="rounded-2xl border border-teal-200 bg-teal-50/30 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"><option>Home</option><option>Work</option><option>Other</option></select>
            <input required placeholder="Recipient Name" value={newAddr.recipientName} onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <input required placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <input required placeholder="Address Line 1" value={newAddr.addressLine1} onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <input required placeholder="Postal Code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
            <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" onClick={() => setShowAddForm(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="submit" className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white">Save Address</button></div>
          </form>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
              <div className="flex items-center justify-between"><span className="text-xs font-extrabold uppercase text-teal-700">{a.label}</span>{a.default && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700"><Check className="h-3 w-3" /> Default</span>}</div>
              <p className="text-sm font-bold text-slate-900">{a.recipientName} • {a.phone}</p>
              <p className="text-xs text-slate-500">{a.addressLine1}, {a.city} - {a.postalCode}</p>
              <div className="flex items-center gap-3 pt-2 text-xs">
                {!a.default && <button type="button" onClick={() => quickmedApi.setDefaultAddress(a.id).then(loadAll)} className="font-semibold text-teal-700 hover:underline">Set Default</button>}
                <button type="button" onClick={() => quickmedApi.deleteAddress(a.id).then(loadAll)} className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
