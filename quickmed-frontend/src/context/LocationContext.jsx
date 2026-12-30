import { createContext, useContext, useState } from 'react';

const LOCATION_KEY = 'quickmed_location_v1';
const DEFAULT_LOCATION = {
  label: 'All Connected Pharmacies',
  city: '',
  lat: null,
  lng: null,
  radiusKm: 6,
};

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(() => {
    try {
      const raw = localStorage.getItem(LOCATION_KEY);
      return raw ? { ...DEFAULT_LOCATION, ...JSON.parse(raw) } : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });
  const [locating, setLocating] = useState(false);

  const setLocation = (next) => {
    const clamped = { ...next, radiusKm: Math.min(6, Number(next.radiusKm) || 6) };
    setLocationState(clamped);
    localStorage.setItem(LOCATION_KEY, JSON.stringify(clamped));
  };

  const clearLocation = () => setLocation(DEFAULT_LOCATION);

  const detectBrowserLocation = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('GPS Geolocation is not supported by your browser. Please enter your delivery location manually.'));
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            label: `Near me (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
            city: '',
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            radiusKm: 6,
          };
          setLocation(next);
          setLocating(false);
          resolve(next);
        },
        (err) => {
          setLocating(false);
          const msg =
            err.code === 1
              ? 'Location permission was denied. You can manually enter your city or coordinates below.'
              : 'GPS position unavailable. Please enter your delivery location manually.';
          reject(new Error(msg));
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });

  return (
    <LocationContext.Provider value={{ location, locating, setLocation, clearLocation, detectBrowserLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
