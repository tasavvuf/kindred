import { useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'motion/react';
import { LocateFixed, MapPin } from 'lucide-react';
import { SPRING_SNAPPY } from '../lib/motion';

const DEFAULT_COORDS = [-97.7431, 30.2672]; // [lng, lat]

function MapController({ flyToTarget, onMoveStart, onMoveEnd }) {
  const map = useMap();

  useEffect(() => {
    if (flyToTarget) {
      map.flyTo([flyToTarget[1], flyToTarget[0]], 14, { duration: 0.9 });
    }
  }, [flyToTarget, map]);

  useMapEvents({
    movestart: () => {
      onMoveStart();
    },
    moveend: () => {
      const center = map.getCenter();
      onMoveEnd([center.lng, center.lat]);
    },
  });

  return null;
}

export default function LocationMapPicker({ value, onChange, onConfirm }) {
  const hasInitial =
    Array.isArray(value?.coordinates) &&
    (value.coordinates[0] !== 0 || value.coordinates[1] !== 0);

  const initialCoords = hasInitial ? value.coordinates : DEFAULT_COORDS;

  const [coords, setCoords] = useState(initialCoords); // [lng, lat]
  const [flyTarget, setFlyTarget] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [resolved, setResolved] = useState({
    displayName: value?.displayName || value?.city || 'Austin, United States',
    neighborhood: value?.neighborhood || '',
    city: value?.city || 'Austin',
    country: value?.country || 'United States',
  });
  const [confirmed, setConfirmed] = useState(Boolean(value?.displayName));

  const debounceRef = useRef(null);

  const reverseGeocode = useCallback(
    async ([lng, lat]) => {
      setGeocoding(true);
      setGeoError('');
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`
        );
        if (!res.ok) throw new Error('Geocoding unavailable');
        const data = await res.json();
        const addr = data.address || {};

        const neighborhood =
          addr.suburb ||
          addr.neighbourhood ||
          addr.city_district ||
          addr.quarter ||
          '';
        const city =
          addr.city || addr.town || addr.village || addr.county || addr.state || '';
        const country = addr.country || '';

        const displayName =
          [neighborhood, city].filter(Boolean).join(', ') ||
          city ||
          country ||
          'Pinned Location';

        const nextLocation = {
          type: 'Point',
          coordinates: [lng, lat],
          displayName,
          neighborhood,
          city,
          country,
        };

        setResolved({ displayName, neighborhood, city, country });
        onChange?.(nextLocation);
      } catch {
        const fallback = {
          type: 'Point',
          coordinates: [lng, lat],
          displayName: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
          neighborhood: '',
          city: '',
          country: '',
        };
        setResolved({
          displayName: fallback.displayName,
          neighborhood: '',
          city: '',
          country: '',
        });
        onChange?.(fallback);
      } finally {
        setGeocoding(false);
      }
    },
    [onChange]
  );

  const handleMoveEnd = useCallback(
    (nextCoords) => {
      setIsDragging(false);
      setCoords(nextCoords);
      setConfirmed(false);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        reverseGeocode(nextCoords);
      }, 500);
    },
    [reverseGeocode]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = [pos.coords.longitude, pos.coords.latitude];
        setCoords(nextCoords);
        setFlyTarget(nextCoords);
        setConfirmed(false);
        setLocating(false);
        reverseGeocode(nextCoords);
      },
      (err) => {
        setGeoError(err.message || 'Location permission denied.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = () => {
    const locationObj = {
      type: 'Point',
      coordinates: coords,
      displayName: resolved.displayName,
      neighborhood: resolved.neighborhood,
      city: resolved.city,
      country: resolved.country,
    };
    setConfirmed(true);
    onChange?.(locationObj);
    onConfirm?.(locationObj);
  };

  return (
    <div className="space-y-3">
      {/* Interactive Carto Positron Map Viewport */}
      <div className="relative h-[300px] w-full rounded-[14px] border border-[#E8E5E0] overflow-hidden bg-[#F5F4F2]">
        <MapContainer
          center={[initialCoords[1], initialCoords[0]]}
          zoom={13}
          zoomControl={false}
          attributionControl={false}
          className="h-full w-full z-0"
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
          <MapController
            flyToTarget={flyTarget}
            onMoveStart={() => setIsDragging(true)}
            onMoveEnd={handleMoveEnd}
          />
        </MapContainer>

        {/* Fixed Aubergine Center Pin */}
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
          <div className="relative flex flex-col items-center -mt-6">
            <motion.div
              animate={isDragging ? { y: -8, scale: 1.08 } : { y: 0, scale: 1 }}
              transition={SPRING_SNAPPY}
              className="text-[#67295F]"
            >
              <MapPin
                className="w-9 h-9 fill-[#67295F] text-[#FFFFFF]"
                strokeWidth={1.75}
              />
            </motion.div>
            <motion.span
              animate={isDragging ? { scale: 0.7, opacity: 0.3 } : { scale: 1, opacity: 0.45 }}
              transition={SPRING_SNAPPY}
              className="w-2.5 h-1 rounded-full bg-[#1A1A1A] -mt-0.5"
            />
          </div>
        </div>

        {/* Floating "Use my GPS" Pill */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.93 }}
          transition={SPRING_SNAPPY}
          onClick={handleUseGPS}
          disabled={locating}
          className="absolute top-3 right-3 z-[400] bg-[#FFFFFF] text-[#1A1A1A] border border-[#E8E5E0] rounded-full shadow-sm px-3.5 py-2 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#67295F]" strokeWidth={2} />
          <span>{locating ? 'Locating...' : 'Use my GPS'}</span>
        </motion.button>
      </div>

      {geoError && (
        <p className="text-[12px] text-[#D45847]">{geoError}</p>
      )}

      {/* Selected Neighborhood Pill & Confirm Location CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F5F4F2] border border-[#EAE7E2] text-[13px] text-[#1A1A1A] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#67295F] shrink-0" />
          <span className="truncate font-medium">
            {geocoding ? 'Resolving neighborhood...' : `Selected: ${resolved.displayName}`}
          </span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          transition={SPRING_SNAPPY}
          onClick={handleConfirm}
          className={`px-4 h-10 rounded-full text-[13px] font-semibold shrink-0 cursor-pointer transition-colors ${
            confirmed
              ? 'bg-[#0E625E] text-[#FFFFFF]'
              : 'bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF]'
          }`}
        >
          {confirmed ? 'Location Confirmed' : 'Confirm Location'}
        </motion.button>
      </div>
    </div>
  );
}
