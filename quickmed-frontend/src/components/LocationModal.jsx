import { useState } from 'react';
import { LocateFixed, MapPin, X } from 'lucide-react';
import { useLocationContext } from '../context/LocationContext';

export default function LocationModal({ open, onClose }) {
  const { location, locating, setLocation, clearLocation, detectBrowserLocation } = useLocationContext();
  const [city, setCity] = useState(location.city || '');
  const [lat, setLat] = useState(location.lat ?? '');
  const [lng, setLng] = useState(location.lng ?? '');
  const [radiusKm, setRadiusKm] = useState(Math.min(6, location.radiusKm || 6));
  const [error, setError] = useState('');

  if (!open) return null;

  const handleUseGps = async () => {
    setError('');
    try {
      await detectBrowserLocation();
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleApply = (e) => {
    e.preventDefault();
    const parsedLat = lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== '' ? Number(lng) : null;
    if ((parsedLat !== null && Number.isNaN(parsedLat)) || (parsedLng !== null && Number.isNaN(parsedLng))) {
      setError('Latitude and longitude must be valid numbers.');
      return;
    }
    const label = city.trim()
      ? city.trim()
      : parsedLat !== null && parsedLng !== null
      ? `${parsedLat.toFixed(3)}, ${parsedLng.toFixed(3)}`
      : 'All Connected Pharmacies';
    setLocation({
      label,
      city: city.trim(),
      lat: parsedLat,
      lng: parsedLng,
      radiusKm: Math.min(6, Number(radiusKm) || 6),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-900">Select Delivery Location</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors"
        >
          <LocateFixed className="h-4 w-4" />
          {locating ? 'Detecting GPS location...' : 'Use My Current Location'}
        </button>

        <form onSubmit={handleApply} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">City / Area Filter</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Bengaluru"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Latitude</label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="12.9716"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Longitude</label>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="77.5946"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Eligibility Radius (max 6 km straight-line)
            </label>
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Math.min(6, Number(e.target.value)))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
            >
              <option value={2}>Within 2 km</option>
              <option value={4}>Within 4 km</option>
              <option value={6}>Within 6 km (Max)</option>
            </select>
            <p className="mt-1 text-[11px] text-slate-400">
              QuickMed enforces a 6 km Haversine eligibility radius. Actual road distance &amp; ETA are shown separately.
            </p>
          </div>
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => { clearLocation(); onClose(); }}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Show All Stores
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Apply Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
