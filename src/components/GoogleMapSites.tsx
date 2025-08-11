import { Circle, GoogleMap, InfoWindow, Marker, useLoadScript } from '@react-google-maps/api';
import React, { useMemo, useState } from 'react';

type RawSite = { name?: string; latitude?: number; longitude?: number; description?: string };

const containerStyle: React.CSSProperties = { width: '100%', height: '480px' };

const defaultCenter = { lat: 23.5880, lng: 58.3829 }; // Muscat

const towerSvg = `data:image/svg+xml;utf8,
<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%230F172A' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'>
  <path d='M12 2v20'/>
  <path d='M7 22h10'/>
  <path d='M8 16l4-6 4 6'/>
  <path d='M6 14l6-10 6 10'/>
</svg>`;

const GoogleMapSites: React.FC = () => {
  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || (window as any).REACT_APP_GOOGLE_MAPS_API_KEY || (process as any).env?.REACT_APP_GOOGLE_MAPS_API_KEY;
  const { isLoaded, loadError } = useLoadScript({ googleMapsApiKey: apiKey || '' });

  const [sites, setSites] = useState<RawSite[]>([]);
  const [selected, setSelected] = useState<RawSite | null>(null);
  const [coverageMeters, setCoverageMeters] = useState<number>(1000);

  React.useEffect(() => {
    const fetchSites = async () => {
      try {
        const res = await fetch('/api/analytics/site-locations?limit=1000', {
          headers: { Authorization: `Bearer ${localStorage.getItem('authToken') || 'demo-token'}` },
        });
        if (!res.ok) throw new Error('Failed to fetch site locations');
        const data: RawSite[] = await res.json();
        setSites(data.filter(s => typeof s.latitude === 'number' && typeof s.longitude === 'number'));
      } catch (e) {
        console.error(e);
      }
    };
    fetchSites();
  }, []);

  const center = useMemo(() => {
    if (!sites.length) return defaultCenter;
    const avgLat = sites.reduce((sum, s) => sum + (s.latitude || 0), 0) / sites.length;
    const avgLng = sites.reduce((sum, s) => sum + (s.longitude || 0), 0) / sites.length;
    return { lat: avgLat, lng: avgLng };
  }, [sites]);

  if (loadError) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 text-red-400">
        Failed to load Google Maps. Set REACT_APP_GOOGLE_MAPS_API_KEY (or VITE_GOOGLE_MAPS_API_KEY).
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 text-gray-300">Loading Google Maps...</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Google Map — Site Locations</h2>
          <p className="text-gray-400 text-sm">{sites.length} sites</p>
        </div>
        <div className="flex items-center space-x-2 text-sm">
          <label className="text-gray-300">Coverage diameter</label>
          <select
            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white"
            value={coverageMeters}
            onChange={(e) => setCoverageMeters(Number(e.target.value))}
          >
            <option value={500}>0.5 km</option>
            <option value={1000}>1 km</option>
            <option value={2000}>2 km</option>
            <option value={5000}>5 km</option>
          </select>
        </div>
      </div>

      <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
        <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={8} options={{ streetViewControl: false, mapTypeControl: true }}>
          {sites.map((s, idx) => (
            <React.Fragment key={`${s.name || 'site'}-${idx}`}>
              <Marker position={{ lat: s.latitude!, lng: s.longitude! }} onClick={() => setSelected(s)} />
              <Circle
                center={{ lat: s.latitude!, lng: s.longitude! }}
                radius={coverageMeters / 2}
                options={{ fillColor: '#3b82f6', fillOpacity: 0.15, strokeColor: '#3b82f6', strokeOpacity: 0.7 }}
              />
            </React.Fragment>
          ))}

          {selected && (
            <InfoWindow position={{ lat: selected.latitude!, lng: selected.longitude! }} onCloseClick={() => setSelected(null)}>
              <div style={{ maxWidth: 260 }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                  <img src={towerSvg} alt="Tower" width={40} height={40} style={{ marginRight: 8 }} />
                  <div>
                    <div style={{ fontWeight: 700 }}>{selected.name || 'Site'}</div>
                    <div style={{ fontSize: 12, color: '#555' }}>{selected.description || ''}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12 }}>
                  Lat/Lng: {selected.latitude?.toFixed(6)}, {selected.longitude?.toFixed(6)}
                </div>
                <div style={{ fontSize: 12 }}>
                  Coverage diameter: {(coverageMeters / 1000).toFixed(1)} km
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>
    </div>
  );
};

export default GoogleMapSites;


