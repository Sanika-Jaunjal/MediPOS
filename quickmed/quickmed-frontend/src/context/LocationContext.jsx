import { createContext, useContext, useState } from 'react';

const LOCATION_KEY = 'quickmed_location_v1';

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(() => {
    try {
      const raw = localStorage.getItem(LOCATION_KEY);
      return raw ? JSON.parse(raw) : { label: 'All Connected Pharmacies', city: '', lat: null, lng: null, radiusKm: 25 };
    } catch {
      return { label: 'All Connected Pharmacies', city: '', lat: null, lng: null, radiusKm: 25 };
    }
  });
  const [locating, setLocating] = useState(false);

  const setLocation = (next) => {
    setLocationState(next);
    localStorage.setItem(LOCATION_KEY, JSON.stringify(next));
  };

  const clearLocation = () => {
    setLocation({ label: 'All Connected Pharmacies', city: '', lat: null, lng: null, radiusKm: 25 });
  };

  const detectBrowserLocation = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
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
            radiusKm: 25,
          };
          setLocation(next);
          setLocating(false);
          resolve(next);
        },
        (err) => {
          setLocating(false);
          reject(new Error(err.message || 'Location permission denied'));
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
