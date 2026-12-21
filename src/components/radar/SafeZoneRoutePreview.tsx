import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Route as RouteIcon, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { GeofenceZone } from '../../types';
import { getHaversineDistanceMeters } from '../../utils/geofence';

interface RouteInstanceLike {
  path?: Array<{ lat?: () => number; lng?: () => number } | { lat: number; lng: number }>;
  createPolylines?: () => Array<{ setMap: (map: google.maps.Map | null) => void }>;
}

interface RoutesLibraryLike {
  Route?: {
    computeRoutes: (req: {
      origin: string | google.maps.LatLngLiteral;
      destination: string;
      travelMode: 'WALKING';
      fields: string[];
    }) => Promise<{ routes?: RouteInstanceLike[] }>;
  };
}

export const SafeZoneRoutePreview: React.FC<{
  origin: google.maps.LatLngLiteral;
  geofenceZones: GeofenceZone[];
}> = ({ origin, geofenceZones }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as RoutesLibraryLike | null;
  const polylinesRef = useRef<Array<{ setMap: (map: google.maps.Map | null) => void }>>([]);

  const [destination, setDestination] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const clearPolylines = () => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  };

  useEffect(() => () => clearPolylines(), []);

  const handleComputeRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim() || !map || !routesLib?.Route?.computeRoutes) {
      setSummary('Routes library not ready yet. Try again in a moment.');
      return;
    }

    setBusy(true);
    setSummary(null);
    clearPolylines();
    try {
      const { routes } = await routesLib.Route.computeRoutes({
        origin,
        destination: destination.trim(),
        travelMode: 'WALKING',
        fields: ['path'],
      });
      const route = Array.isArray(routes) ? routes[0] : undefined;
      if (!route) {
        setSummary('No walking route found for that destination.');
        return;
      }

      if (typeof route.createPolylines === 'function') {
        const lines = route.createPolylines();
        lines.forEach((line) => line.setMap(map));
        polylinesRef.current = lines;
      }

      const rawPath = Array.isArray(route.path) ? route.path : [];
      const activeZones = geofenceZones.filter((z) => z.isActive);
      let crossedCount = 0;
      for (const zone of activeZones) {
        const intersects = rawPath.some((pt) => {
          const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
          const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
          if (typeof lat !== 'number' || typeof lng !== 'number') return false;
          return getHaversineDistanceMeters(lat, lng, zone.lat, zone.lng) <= zone.radiusMeters;
        });
        if (intersects) crossedCount++;
      }

      setSummary(
        `Walking route mapped · crosses ${crossedCount} active Safe Zone${crossedCount === 1 ? '' : 's'} (out of ${activeZones.length}).`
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
      setSummary('Unable to compute route right now. Check destination or API quota.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="absolute bottom-3 left-3 z-10 w-[calc(100%-1.5rem)] max-w-md bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 shadow-xl space-y-1.5">
      <form onSubmit={(e) => void handleComputeRoute(e)} className="flex items-center gap-2">
        <RouteIcon className="w-4 h-4 text-emerald-400 shrink-0" />
        <input
          id="input-safezone-route-dest"
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Preview walking route Safe-Zone coverage..."
          className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-white placeholder-slate-500 w-full focus:outline-none focus:border-emerald-500/60"
        />
        <button
          id="btn-compute-safezone-route"
          type="submit"
          disabled={busy || !destination.trim()}
          className="px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 transition cursor-pointer shrink-0"
        >
          {busy ? '...' : 'Route'}
        </button>
      </form>
      {summary && (
        <div className="text-[10px] font-mono text-emerald-300 flex items-center gap-1.5 px-0.5">
          <ShieldCheck className="w-3 h-3 shrink-0" />
          <span>{summary}</span>
        </div>
      )}
    </div>
  );
};
