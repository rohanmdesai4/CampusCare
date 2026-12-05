import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  Check,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Trash2,
} from 'lucide-react';
import type { ComplaintLocation } from '../types';

function createPinIcon(color = '#EA580C'): L.DivIcon {
  return L.divIcon({
    className: 'campuscare-leaflet-pin',
    html: `<div style="transform: translate(-50%, -100%); display:flex; flex-direction:column; align-items:center;">
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 2C8.268 2 2 8.268 2 16C2 26.5 16 38 16 38C16 38 30 26.5 30 16C30 8.268 23.732 2 16 2Z" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="16" cy="16" r="5" fill="#ffffff"/>
      </svg>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export interface PickedLocationValue {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: string | null;
  source: 'gps' | 'adjusted' | 'manual' | 'none';
  note: string;
  confirmed: boolean;
}

export function LocationPickerMap({
  value,
  onChange,
}: {
  value: PickedLocationValue;
  onChange: (next: PickedLocationValue) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);

  // Initialize Leaflet map only when real coordinates are present
  useEffect(() => {
    if (
      value.latitude === null ||
      value.longitude === null ||
      !mapContainerRef.current
    ) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        accuracyCircleRef.current = null;
      }
      return;
    }

    const latLng: [number, number] = [value.latitude, value.longitude];

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: latLng,
        zoom: 18,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker(latLng, {
        draggable: true,
        icon: createPinIcon('#0EA5E9'),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const cur = latestValueRef.current;
        onChange({
          ...cur,
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
          source: cur.source === 'manual' ? 'manual' : 'adjusted',
          timestamp: new Date().toISOString(),
          confirmed: true,
        });
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        const cur = latestValueRef.current;
        marker.setLatLng(e.latlng);
        onChange({
          ...cur,
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
          source: cur.source === 'manual' ? 'manual' : 'adjusted',
          timestamp: new Date().toISOString(),
          confirmed: true,
        });
      });

      mapRef.current = map;
      markerRef.current = marker;
      setTimeout(() => map.invalidateSize(), 150);
    } else {
      mapRef.current.setView(latLng, mapRef.current.getZoom());
      markerRef.current?.setLatLng(latLng);
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    }

    // Accuracy circle
    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.remove();
      accuracyCircleRef.current = null;
    }
    if (value.accuracy && value.accuracy > 0 && mapRef.current) {
      accuracyCircleRef.current = L.circle(latLng, {
        radius: Math.min(value.accuracy, 250),
        color: '#0EA5E9',
        fillColor: '#38BDF8',
        fillOpacity: 0.15,
        weight: 1.5,
      }).addTo(mapRef.current);
    }
  }, [value.latitude, value.longitude, value.accuracy, onChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleDetectLocation = () => {
    setGeoError(null);
    if (!window.isSecureContext) {
      setGeoError(
        'Browser GPS requires HTTPS (which works automatically when deployed on Render) or localhost. Please use Search Place or Manual Location Entry below.'
      );
      setManualMode(true);
      return;
    }
    if (!('geolocation' in navigator)) {
      setGeoError(
        'Browser Geolocation API is not supported on this device. Please use the Manual Location Entry option below.'
      );
      setManualMode(true);
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetecting(false);
        setManualMode(false);
        onChange({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy),
          timestamp: new Date(position.timestamp).toISOString(),
          source: 'gps',
          note: value.note,
          confirmed: false,
        });
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. Please allow location access in your browser site settings and try again, or enter location details manually below.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGeoError(
            'Current GPS position is unavailable on this device/network. You can enter coordinates or a landmark manually below.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError(
            'Location detection timed out. Please retry in an open area or use Manual Location Entry.'
          );
        } else {
          setGeoError(
            'Unable to retrieve your current location. Please use Manual Location Entry.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const applyManualCoordinates = () => {
    setGeoError(null);
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (
      !manualLat.trim() ||
      !manualLng.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setGeoError(
        'Please enter valid latitude (-90 to 90) and longitude (-180 to 180) values, or describe the landmark in the note field.'
      );
      return;
    }

    onChange({
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      accuracy: null,
      timestamp: new Date().toISOString(),
      source: 'manual',
      note: value.note,
      confirmed: true,
    });
  };

  const handleSearchPlace = async () => {
    if (!placeQuery.trim()) return;
    setGeoError(null);
    setSearchingPlace(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        placeQuery.trim()
      )}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Place search service is temporarily unavailable.');
      }
      const results = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;
      if (!results || results.length === 0) {
        setGeoError(
          'No matching campus or place found. Try a broader name (e.g. "Varur Hubli") or enter coordinates manually.'
        );
        return;
      }
      const best = results[0];
      const lat = Number(best.lat);
      const lng = Number(best.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setGeoError('Invalid coordinates returned for this place.');
        return;
      }
      onChange({
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        accuracy: null,
        timestamp: new Date().toISOString(),
        source: 'manual',
        note: value.note || best.display_name.split(',').slice(0, 3).join(', '),
        confirmed: true,
      });
    } catch (err) {
      setGeoError(
        err instanceof Error
          ? err.message
          : 'Unable to search place. Enter coordinates manually below.'
      );
    } finally {
      setSearchingPlace(false);
    }
  };

  const clearLocation = () => {
    setGeoError(null);
    setManualLat('');
    setManualLng('');
    onChange({
      latitude: null,
      longitude: null,
      accuracy: null,
      timestamp: null,
      source: 'none',
      note: '',
      confirmed: false,
    });
  };

  const hasCoords = value.latitude !== null && value.longitude !== null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
            <MapPin className="h-4 w-4 text-sky-600" />
            Live GPS Location & Map Pin (Optional, User-Initiated)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Location is captured only when you click Detect. Coordinates are
            shared strictly with authorized maintenance administrators.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={detecting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F294A] hover:bg-[#163a66] disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-all"
          >
            {detecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Crosshair className="h-3.5 w-3.5 text-sky-300" />
            )}
            {detecting ? 'Detecting GPS...' : 'Detect My Current Location'}
          </button>

          <button
            type="button"
            onClick={() => setManualMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Navigation className="h-3.5 w-3.5 text-slate-500" />
            {manualMode ? 'Hide Manual Entry' : 'Manual Location Entry'}
          </button>
        </div>
      </div>

      {geoError && (
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-2.5 text-xs text-orange-800">
          <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <span>{geoError}</span>
        </div>
      )}

      {manualMode && (
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-700">
            Search Campus / Place or Enter Coordinates Manually (for PCs without GPS)
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearchPlace();
                }
              }}
              placeholder="Search place on OpenStreetMap (e.g., AGM College Varur Hubli)"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              disabled={searchingPlace}
              onClick={() => void handleSearchPlace()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163a66] disabled:opacity-60 text-white text-xs font-semibold shrink-0"
            >
              {searchingPlace ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              Find on Map
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="number"
              step="any"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              placeholder="Latitude (e.g. 12.9716)"
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <input
              type="number"
              step="any"
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              placeholder="Longitude (e.g. 77.5946)"
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              onClick={applyManualCoordinates}
              className="px-3 py-2 rounded-lg bg-[#0EA5E9] hover:bg-sky-600 text-white text-xs font-semibold transition-colors"
            >
              Pin Coordinates on Map
            </button>
          </div>
          <div>
            <input
              type="text"
              value={value.note}
              onChange={(e) =>
                onChange({
                  ...value,
                  note: e.target.value,
                  source: hasCoords ? value.source : 'manual',
                })
              }
              placeholder="Or enter a campus landmark description (e.g., Near Central Library North Entrance)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
      )}

      {hasCoords && value.accuracy !== null && value.accuracy > 1000 && (
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-2.5 text-xs text-orange-900">
          <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Approximate PC/Network Location Detected (±
              {Math.round(value.accuracy / 1000)} km accuracy)
            </p>
            <p className="mt-0.5 text-orange-800">
              Desktop PCs without GPS hardware estimate location from your
              internet IP. On a mobile phone (over HTTPS), GPS accuracy is
              typically 5–25 m. Click <strong>Manual Location Entry</strong>{' '}
              above to search your campus (e.g. &ldquo;Varur Hubli&rdquo;) and
              drag the pin to your exact building.
            </p>
          </div>
        </div>
      )}

      {hasCoords && (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <div ref={mapContainerRef} className="h-64 w-full" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl p-3.5 border border-slate-200 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#0F294A]">
                  {value.latitude?.toFixed(6)}, {value.longitude?.toFixed(6)}
                </span>
                {value.accuracy !== null && (
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-medium">
                    ±{value.accuracy} m accuracy
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                  Source: {value.source}
                </span>
              </div>
              <p className="text-slate-500">
                Drag the pin or click anywhere on the map to adjust the exact
                spot.
                {value.timestamp &&
                  ` Captured: ${new Date(value.timestamp).toLocaleString()}`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!value.confirmed ? (
                <button
                  type="button"
                  onClick={() => onChange({ ...value, confirmed: true })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm Location
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  <Check className="h-3.5 w-3.5" />
                  Location Confirmed
                </span>
              )}
              <button
                type="button"
                onClick={clearLocation}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                title="Remove location"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function LocationViewerMap({
  location,
  label,
}: {
  location: ComplaintLocation;
  label?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const hasCoords =
    location.latitude !== null && location.longitude !== null;

  useEffect(() => {
    if (!hasCoords || !containerRef.current) return;

    const latLng: [number, number] = [
      location.latitude as number,
      location.longitude as number,
    ];

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: latLng,
      zoom: 18,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(latLng, {
      icon: createPinIcon('#EA580C'),
    }).addTo(map);

    if (label) {
      marker.bindPopup(label).openPopup();
    }

    if (location.accuracy && location.accuracy > 0) {
      L.circle(latLng, {
        radius: Math.min(location.accuracy, 250),
        color: '#0EA5E9',
        fillColor: '#38BDF8',
        fillOpacity: 0.14,
        weight: 1.5,
      }).addTo(map);
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [
    hasCoords,
    location.latitude,
    location.longitude,
    location.accuracy,
    label,
  ]);

  if (!hasCoords) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
        <p className="font-semibold text-slate-700">
          No GPS coordinates attached
        </p>
        {location.note ? (
          <p className="mt-1">Manual landmark note: {location.note}</p>
        ) : (
          <p className="mt-1">
            The student relied on Building, Floor, and Room details for this
            report.
          </p>
        )}
      </div>
    );
  }

  const osmUrl = `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=19/${location.latitude}/${location.longitude}`;

  return (
    <div className="space-y-3">
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={containerRef} className="h-64 w-full" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#0F294A]">
            Lat: {location.latitude?.toFixed(6)}, Lng:{' '}
            {location.longitude?.toFixed(6)}
            {location.accuracy ? ` (±${Math.round(location.accuracy)} m)` : ''}
          </p>
          <p className="text-[11px] text-slate-500">
            Source: <span className="capitalize">{location.source}</span>
            {location.timestamp
              ? ` · Captured ${new Date(location.timestamp).toLocaleString()}`
              : ''}
            {location.note ? ` · Note: ${location.note}` : ''}
          </p>
        </div>
        <a
          href={osmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[#0F294A] font-semibold"
        >
          Open in OpenStreetMap
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
