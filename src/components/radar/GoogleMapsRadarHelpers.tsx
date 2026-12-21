import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { GeofenceZone } from '../../types';

export interface ThreatMarker {
  id: string;
  name: string;
  type: 'cctv' | 'alpr' | 'glasses' | 'drone' | 'ble_beacon';
  lat: number;
  lng: number;
  threatLevel: 'HIGH' | 'MED' | 'LOW';
  distanceMeters: number;
  status: 'MASKED' | 'EXPOSED' | 'BLOCKING';
  lastSeen: string;
}

export const INITIAL_USER_POS = { lat: 37.7749, lng: -122.4194 };

export const DEFAULT_THREATS: ThreatMarker[] = [
  { id: 'cam-801', name: 'Ring City-Cam #801 (Facial Rec)', type: 'cctv', lat: 37.7758, lng: -122.418, threatLevel: 'HIGH', distanceMeters: 110, status: 'MASKED', lastSeen: '12s ago' },
  { id: 'alpr-94', name: 'Traffic ALPR License Reader', type: 'alpr', lat: 37.7735, lng: -122.421, threatLevel: 'MED', distanceMeters: 210, status: 'MASKED', lastSeen: '4s ago' },
  { id: 'glasses-03', name: 'Ray-Ban Meta Smart Glasses', type: 'glasses', lat: 37.7752, lng: -122.4202, threatLevel: 'HIGH', distanceMeters: 45, status: 'MASKED', lastSeen: '1s ago' },
  { id: 'drone-77', name: 'Commercial Aerial Drone (4K)', type: 'drone', lat: 37.7765, lng: -122.4225, threatLevel: 'MED', distanceMeters: 340, status: 'EXPOSED', lastSeen: '18s ago' },
  { id: 'ble-beacon-12', name: 'Unidentified BLE Tracking Beacon', type: 'ble_beacon', lat: 37.7741, lng: -122.4178, threatLevel: 'LOW', distanceMeters: 160, status: 'MASKED', lastSeen: '2m ago' },
];

export function PlaceSearchAndOverlay({
  onSelectPlace,
  userPos,
}: {
  onSelectPlace: (pos: { lat: number; lng: number }, name: string) => void;
  userPos: { lat: number; lng: number };
}) {
  const placesLib = useMapsLibrary('places');
  const map = useMap();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<
    Array<{ id: string; name: string; location: google.maps.LatLngLiteral; address?: string }>
  >([]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placesLib || !query.trim() || !map) return;
    setIsSearching(true);
    try {
      const response = await placesLib.Place.searchByText({
        textQuery: query,
        fields: ['displayName', 'location', 'formattedAddress'],
        locationBias: map.getCenter() || userPos,
        maxResultCount: 5,
      });
      const placesList = Array.isArray(response?.places) ? response.places : [];
      setResults(
        placesList.map((p) => ({
          id: p.id || Math.random().toString(),
          name: p.displayName || 'Selected Location',
          location: p.location ? { lat: p.location.lat(), lng: p.location.lng() } : userPos,
          address: p.formattedAddress || '',
        }))
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('OVER_QUERY_LIMIT') ||
        msg.includes('QuotaExceeded') ||
        msg.includes('429')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      console.error('Places Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="absolute top-3 left-3 right-3 z-10 max-w-md bg-slate-950/90 backdrop-blur-md border border-emerald-500/40 rounded-xl p-2.5 shadow-2xl">
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <Search className="w-4 h-4 text-emerald-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search location or venue for Privacy Shield..."
          className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white placeholder-slate-500 w-full focus:outline-none focus:border-emerald-500/60"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs px-3 py-1.5 rounded-lg transition cursor-pointer shrink-0 flex items-center gap-1"
        >
          {isSearching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Search'}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1 max-h-48 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                onSelectPlace(r.location, r.name);
                map?.panTo(r.location);
                map?.setZoom(15);
                setResults([]);
                setQuery('');
              }}
              className="w-full text-left p-1.5 hover:bg-slate-900/80 rounded border border-transparent hover:border-slate-800 transition flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-mono font-bold text-slate-200 block truncate">{r.name}</span>
                {r.address && (
                  <span className="text-[10px] font-mono text-slate-500 block truncate">{r.address}</span>
                )}
              </div>
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MapShieldCircle({
  center,
  radiusMeters,
}: {
  center: { lat: number; lng: number };
  radiusMeters: number;
}) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        strokeColor: '#10b981',
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: '#10b981',
        fillOpacity: 0.15,
        map,
        center,
        radius: radiusMeters,
      });
    } else {
      circleRef.current.setCenter(center);
      circleRef.current.setRadius(radiusMeters);
    }
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, center, radiusMeters]);

  return null;
}

export function GeofenceMapCircle({ zone }: { zone: GeofenceZone; key?: string }) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        strokeColor: zone.isActive ? '#f43f5e' : '#64748b',
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: zone.isActive ? '#f43f5e' : '#64748b',
        fillOpacity: zone.isActive ? 0.22 : 0.08,
        map,
        center: { lat: zone.lat, lng: zone.lng },
        radius: zone.radiusMeters,
      });
    } else {
      circleRef.current.setCenter({ lat: zone.lat, lng: zone.lng });
      circleRef.current.setRadius(zone.radiusMeters);
      circleRef.current.setOptions({
        strokeColor: zone.isActive ? '#f43f5e' : '#64748b',
        fillColor: zone.isActive ? '#f43f5e' : '#64748b',
        fillOpacity: zone.isActive ? 0.22 : 0.08,
      });
    }
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, zone.lat, zone.lng, zone.radiusMeters, zone.isActive]);

  return null;
}
