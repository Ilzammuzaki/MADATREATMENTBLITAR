import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { DeliverySettings } from '../types';
import { reverseGeocodeProxy } from '../lib/api';
import {
  buildWhatsappUrl,
  computeDeliveryFeeLocal,
  DEMO_LANDMARKS,
  estimateDemoRoadDistanceKm,
  formatRupiah,
} from '../lib/format';

export interface SelectedLocationResult {
  lat: number;
  lng: number;
  address: string;
  locationMode: 'gps' | 'manual' | 'demo';
  distanceMode: 'live_google_maps' | 'demo_simulation';
  distanceKm: number;
  durationText: string;
  inRange: boolean;
  deliveryFee: number;
  rangeLabel: string;
}

interface GoogleMapsDistancePickerProps {
  settings: DeliverySettings;
  mapsApiKey: string;
  value: SelectedLocationResult | null;
  onChange: (result: SelectedLocationResult | null) => void;
  quotaExceeded: boolean;
}

interface RouteOverlayProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  onRouteComputed: (distanceMeters: number, durationMillis: number) => void;
  onRouteError: (message: string) => void;
}

function serializeCoord(lat: number, lng: number): string {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

/**
 * Modern Routes API renderer via useMapsLibrary('routes') -> Route.computeRoutes().
 * Avoids legacy DirectionsService and prevents infinite React effect loops via primitive keys.
 */
function RoutePolylineController({
  originLat,
  originLng,
  destLat,
  destLng,
  onRouteComputed,
  onRouteError,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);
  const onComputedRef = useRef(onRouteComputed);
  const onErrorRef = useRef(onRouteError);

  useEffect(() => {
    onComputedRef.current = onRouteComputed;
    onErrorRef.current = onRouteError;
  });

  const originKey = serializeCoord(originLat, originLng);
  const destKey = serializeCoord(destLat, destLng);

  useEffect(() => {
    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onErrorRef.current('Rute kendaraan tidak ditemukan untuk titik ini.');
          return;
        }

        const primaryRoute = routes[0];
        const createdPolylines = primaryRoute.createPolylines();
        createdPolylines.forEach((poly) => {
          poly.setOptions({
            strokeColor: '#B6382B',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          poly.setMap(map);
        });
        polylinesRef.current = createdPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        onComputedRef.current(
          primaryRoute.distanceMeters ?? 0,
          primaryRoute.durationMillis ?? 0
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorRef.current('Rute live Google Maps tidak tersedia sementara. Anda dapat menggunakan Mode Simulasi DEMO.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, originLat, originLng, destLat, destLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

interface PlacesSearchInputProps {
  originLat: number;
  originLng: number;
  onPlaceChosen: (lat: number, lng: number, formattedAddress: string) => void;
}

function PlacesAutocompleteBox({ originLat, originLng, onPlaceChosen }: PlacesSearchInputProps) {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${originLat.toFixed(2)},${originLng.toFixed(2)}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setLoading(true);
      setErrorMsg(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['id'],
        language: 'id',
        locationBias: {
          center: { lat: originLat, lng: originLng },
          radius: 25000,
        },
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions ?? []);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setSuggestions([]);
          setLoading(false);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setErrorMsg('Pencarian alamat otomatis sedang tidak tersedia. Gunakan pilihan titik GPS atau DEMO.');
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, originLat, originLng]);

  const handleSelect = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const pred = suggestion.placePrediction;
      if (!pred) return;
      try {
        const place = pred.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (loc) {
          const address =
            place.formattedAddress || place.displayName || pred.text.text || query;
          onPlaceChosen(loc.lat(), loc.lng(), address);
          setQuery(address);
        }
        setSuggestions([]);
        sessionTokenRef.current = null;
        lastFetchedKeyRef.current = null;
      } catch (err) {
        console.error('Place detail fetch failed:', err);
        setErrorMsg('Gagal mengambil koordinat alamat terpilih.');
      }
    },
    [onPlaceChosen, query]
  );

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#765546] absolute left-4 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama jalan, desa, atau patokan di Blitar..."
          className="w-full pl-11 pr-10 py-3 text-sm bg-white border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E] placeholder:text-[#9A7B6D] focus:border-[#B6382B] focus:outline-none"
        />
        {loading && (
          <Loader2 className="w-4 h-4 text-[#B6382B] animate-spin absolute right-3.5" />
        )}
      </div>

      {errorMsg && (
        <p className="mt-1.5 text-xs text-[#B6382B]">{errorMsg}</p>
      )}

      {suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 mt-1.5 bg-white border border-[#4B2B1E]/15 rounded-xl shadow-lg z-30 max-h-56 overflow-y-auto divide-y divide-[#4B2B1E]/8">
          {suggestions.map((s) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handleSelect(s)}
                  className="w-full text-left px-4 py-2.5 text-sm text-[#4B2B1E] hover:bg-[#FFF8F1] transition-colors cursor-pointer"
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function GoogleMapsDistancePicker({
  settings,
  mapsApiKey,
  value,
  onChange,
  quotaExceeded,
}: GoogleMapsDistancePickerProps) {
  const canUseLiveMaps = Boolean(mapsApiKey) && !quotaExceeded;
  const [mode, setMode] = useState<'live' | 'demo'>(canUseLiveMaps ? 'live' : 'demo');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [pendingDest, setPendingDest] = useState<{
    lat: number;
    lng: number;
    address: string;
    locationMode: 'gps' | 'manual';
  } | null>(
    value && value.distanceMode === 'live_google_maps' && value.lat && value.lng
      ? {
          lat: value.lat,
          lng: value.lng,
          address: value.address,
          locationMode: value.locationMode === 'gps' ? 'gps' : 'manual',
        }
      : null
  );

  // Fall back automatically if Maps quota becomes exceeded
  useEffect(() => {
    if (quotaExceeded && mode === 'live') {
      setMode('demo');
      setStatusError(
        'Google Maps sedang mencapai batas kuota. Beralih sementara ke simulasi jarak DEMO agar alur booking tetap dapat diuji.'
      );
    }
  }, [quotaExceeded, mode]);

  const applyDemoLandmark = useCallback(
    (lat: number, lng: number, address: string) => {
      const est = estimateDemoRoadDistanceKm(
        settings.originLat,
        settings.originLng,
        lat,
        lng
      );
      const fee = computeDeliveryFeeLocal(est.distanceKm, settings);
      setStatusError(null);
      onChange({
        lat,
        lng,
        address,
        locationMode: 'demo',
        distanceMode: 'demo_simulation',
        distanceKm: est.distanceKm,
        durationText: `${est.durationMinutes} menit (Simulasi DEMO)`,
        inRange: fee.inRange,
        deliveryFee: fee.fee,
        rangeLabel: fee.label,
      });
    },
    [settings, onChange]
  );

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusError('Browser Anda tidak mendukung akses GPS. Silakan pilih alamat manual atau titik DEMO.');
      return;
    }

    setGpsLoading(true);
    setStatusError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let resolvedAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        if (canUseLiveMaps && mode === 'live') {
          try {
            const geo = await reverseGeocodeProxy(lat, lng);
            if (geo.formattedAddress) resolvedAddress = geo.formattedAddress;
          } catch {
            // Keep coordinates string if reverse geocoding proxy unavailable
          }
          setPendingDest({ lat, lng, address: resolvedAddress, locationMode: 'gps' });
          setRouteLoading(true);
        } else {
          applyDemoLandmark(lat, lng, `Titik GPS Anda (${resolvedAddress})`);
        }
        setGpsLoading(false);
      },
      (geoErr) => {
        setGpsLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setStatusError(
            'Izin lokasi GPS ditolak. Gunakan pencarian alamat manual atau pilih titik contoh DEMO di bawah.'
          );
        } else {
          setStatusError('Gagal membaca lokasi GPS. Silakan coba lagi atau gunakan alamat manual.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRouteComputed = useCallback(
    (distanceMeters: number, durationMillis: number) => {
      setRouteLoading(false);
      setStatusError(null);
      if (!pendingDest) return;
      const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
      const mins = Math.max(1, Math.round(durationMillis / 60000));
      const fee = computeDeliveryFeeLocal(distanceKm, settings);

      onChange({
        lat: pendingDest.lat,
        lng: pendingDest.lng,
        address: pendingDest.address,
        locationMode: pendingDest.locationMode,
        distanceMode: 'live_google_maps',
        distanceKm,
        durationText: `${mins} menit`,
        inRange: fee.inRange,
        deliveryFee: fee.fee,
        rangeLabel: fee.label,
      });
    },
    [pendingDest, settings, onChange]
  );

  const handleRouteError = useCallback(
    (message: string) => {
      setRouteLoading(false);
      setStatusError(message);
    },
    []
  );

  const handlePlaceChosen = useCallback(
    (lat: number, lng: number, formattedAddress: string) => {
      setPendingDest({ lat, lng, address: formattedAddress, locationMode: 'manual' });
      setRouteLoading(true);
      setStatusError(null);
    },
    []
  );

  const handleCustomMapClick = useCallback(
    async (lat: number, lng: number) => {
      let addr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const geo = await reverseGeocodeProxy(lat, lng);
        if (geo.formattedAddress) addr = geo.formattedAddress;
      } catch {
        // Fallback silently to coords
      }
      setPendingDest({ lat, lng, address: addr, locationMode: 'manual' });
      setRouteLoading(true);
      setStatusError(null);
    },
    []
  );

  const activeWa =
    settings.hubPreset === 'talun' ? settings.whatsappTalun : settings.whatsappNglegok;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-full bg-[#F4E1D1]" role="tablist" aria-label="Mode peta">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'live'}
            onClick={() => {
              if (!canUseLiveMaps) {
                setStatusError('Mode Google Maps live belum aktif atau kuota habis. Gunakan Mode DEMO.');
                return;
              }
              setMode('live');
              setStatusError(null);
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'live' ? 'bg-[#4B2B1E] text-[#FFF0E3]' : 'text-[#4B2B1E]/75'
            }`}
          >
            Live Google Maps
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'demo'}
            onClick={() => {
              setMode('demo');
              setStatusError(null);
            }}
            className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'demo' ? 'bg-[#4B2B1E] text-[#FFF0E3]' : 'text-[#4B2B1E]/75'
            }`}
          >
            Simulasi DEMO
          </button>
        </div>

        <span className="text-xs text-[#765546]">
          {mode === 'live'
            ? 'Rute kendaraan via Google Maps Routes API'
            : 'Mode simulasi — bukan hasil rute Google Maps live'}
        </span>
      </div>

      {/* Origin info */}
      <div className="flex items-start gap-2.5 text-xs text-[#4B2B1E]/80 pb-3 border-b border-[#D8B84E]/35">
        <MapPin className="w-4 h-4 text-[#B6382B] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <span className="font-semibold text-[#4B2B1E]">Titik Pusat: </span>
          <span>{settings.originName}</span>
          <span className="text-[#765546]"> — {settings.originAddress}</span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={gpsLoading}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#4B2B1E] hover:bg-[#3A2016] disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          {gpsLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Gunakan Lokasi Saya</span>
        </button>

        {mode === 'live' && canUseLiveMaps && (
          <div className="flex-1 text-xs text-[#765546] flex items-center">
            Atau cari alamat di bawah / klik langsung titik rumah pada peta.
          </div>
        )}
      </div>

      {statusError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F0] border border-[#B6382B]/30 text-xs text-[#962C21]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusError}</span>
        </div>
      )}

      {/* LIVE GOOGLE MAPS VIEW */}
      {mode === 'live' && canUseLiveMaps ? (
        <APIProvider apiKey={mapsApiKey} language="id" region="ID">
          <div className="space-y-3">
            <PlacesAutocompleteBox
              originLat={settings.originLat}
              originLng={settings.originLng}
              onPlaceChosen={handlePlaceChosen}
            />

            <div className="w-full h-[340px] sm:h-[380px] rounded-2xl overflow-hidden border border-[#D8B84E]/45 bg-[#F4E1D1] relative">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                defaultCenter={{ lat: settings.originLat, lng: settings.originLng }}
                defaultZoom={13}
                gestureHandling="greedy"
                onClick={(ev) => {
                  if (ev.detail.latLng) {
                    void handleCustomMapClick(ev.detail.latLng.lat, ev.detail.latLng.lng);
                  }
                }}
              >
                {/* Origin marker */}
                <AdvancedMarker
                  position={{ lat: settings.originLat, lng: settings.originLng }}
                  title={settings.originName}
                >
                  <Pin background="#4B2B1E" borderColor="#D8B84E" glyphColor="#FFF0E3" />
                </AdvancedMarker>

                {/* Customer destination marker */}
                {pendingDest && (
                  <AdvancedMarker
                    position={{ lat: pendingDest.lat, lng: pendingDest.lng }}
                    title="Lokasi Kunjungan Pelanggan"
                  >
                    <Pin background="#B6382B" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
                  </AdvancedMarker>
                )}

                {pendingDest && (
                  <RoutePolylineController
                    originLat={settings.originLat}
                    originLng={settings.originLng}
                    destLat={pendingDest.lat}
                    destLng={pendingDest.lng}
                    onRouteComputed={handleRouteComputed}
                    onRouteError={handleRouteError}
                  />
                )}
              </GoogleMap>

              {routeLoading && (
                <div className="absolute inset-x-4 bottom-4 flex items-center gap-2 px-4 py-2.5 bg-white/95 rounded-xl border border-[#4B2B1E]/10 shadow text-xs font-medium text-[#4B2B1E]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#B6382B]" />
                  <span>Menghitung rute kendaraan via Google Maps...</span>
                </div>
              )}
            </div>
          </div>
        </APIProvider>
      ) : (
        /* CLEARLY LABELED DEMO SIMULATION MODE */
        <div className="space-y-4 p-5 rounded-2xl bg-[#FFF8F1] border border-[#D8B84E]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B6382B] uppercase tracking-wider">
              Simulasi Jarak — Mode DEMO
            </p>
            <span className="text-[11px] text-[#765546]">
              Estimasi jarak contoh (bukan rute Google Maps live)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_LANDMARKS.map((lm) => {
              const est = estimateDemoRoadDistanceKm(
                settings.originLat,
                settings.originLng,
                lm.lat,
                lm.lng
              );
              const fee = computeDeliveryFeeLocal(est.distanceKm, settings);
              const active =
                value?.distanceMode === 'demo_simulation' && value.address === lm.address;

              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => applyDemoLandmark(lm.lat, lm.lng, lm.address)}
                  className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E]'
                      : 'bg-white text-[#4B2B1E] border-[#4B2B1E]/12 hover:border-[#DDA878]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold">{lm.name}</span>
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        active ? 'text-[#DDA878]' : 'text-[#765546]'
                      }`}
                    >
                      {est.distanceKm} km
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs ${
                      active ? 'text-[#FFF0E3]/75' : 'text-[#765546]'
                    }`}
                  >
                    {fee.inRange
                      ? fee.fee === 0
                        ? 'Ongkir Gratis'
                        : `Ongkir ${formatRupiah(fee.fee)}`
                      : `Di luar jangkauan (> ${settings.maxDistanceKm} km)`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Distance & Fee Summary Card */}
      {value && (
        <div
          className={`p-5 rounded-2xl border ${
            value.inRange
              ? 'bg-white border-[#D8B84E]/55'
              : 'bg-[#FDF2F0] border-[#B6382B]/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#4B2B1E]/10">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Navigation
                className={`w-4 h-4 ${value.inRange ? 'text-[#4B2B1E]' : 'text-[#B6382B]'}`}
                aria-hidden="true"
              />
              <span className={value.inRange ? 'text-[#4B2B1E]' : 'text-[#B6382B]'}>
                {value.inRange ? 'Dalam Jangkauan Homecare' : 'Di Luar Jangkauan Layanan'}
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#765546]">
              {value.distanceMode === 'live_google_maps'
                ? 'Hasil Rute Google Maps'
                : 'Simulasi DEMO'}
            </span>
          </div>

          <p className="mt-3 text-sm text-[#4B2B1E]/85">{value.address}</p>

          <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-[11px] text-[#765546]">Jarak Rute</p>
              <p className="font-mono font-semibold text-[#4B2B1E] tabular-nums">
                {value.distanceKm.toFixed(1)} km
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#765546]">Estimasi Waktu</p>
              <p className="font-medium text-[#4B2B1E]">{value.durationText}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#765546]">Ongkir</p>
              <p
                className={`font-mono font-semibold tabular-nums ${
                  value.inRange ? 'text-[#4B2B1E]' : 'text-[#B6382B]'
                }`}
              >
                {value.inRange
                  ? value.deliveryFee === 0
                    ? 'Gratis'
                    : formatRupiah(value.deliveryFee)
                  : 'Hubungi WA'}
              </p>
            </div>
          </div>

          {!value.inRange && (
            <div className="mt-4 pt-3 border-t border-[#B6382B]/20 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#962C21]">
                Jarak melebihi batas {settings.maxDistanceKm} km. Konfirmasi booking otomatis
                dinonaktifkan; silakan ajukan permintaan khusus via WhatsApp.
              </p>
              <a
                href={buildWhatsappUrl(
                  activeWa,
                  `Halo MADA TREATMENT, lokasi saya sekitar ${value.distanceKm.toFixed(
                    1
                  )} km di ${value.address}. Apakah bisa permintaan khusus kunjungan homecare?`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full whitespace-nowrap"
              >
                Ajukan via WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
