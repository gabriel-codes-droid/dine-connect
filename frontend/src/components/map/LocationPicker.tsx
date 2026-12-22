import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, Navigation, Search } from 'lucide-react';
import { findAddress, locate, type LatLng } from '../../lib/geo';
import { TILE_CREDIT, TILE_URL, restaurantIcon } from './mapParts';

interface LocationPickerProps {
  value: LatLng | null;
  onChange: (pin: LatLng) => void;
  address: string;
}

function ClickToPlace({ onPick }: { onPick: (pin: LatLng) => void }) {
  useMapEvents({
    click: (e) => {
      const { lat, lng } = e.latlng.wrap();
      onPick({ lat, lng });
    },
  });
  return null;
}

export default function LocationPicker({ value, onChange, address }: LocationPickerProps) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [start] = useState(value);
  const [busy, setBusy] = useState<'address' | 'here' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (map && start) map.setView(start, 16);
  }, [map, start]);

  const jump = async (kind: 'address' | 'here') => {
    setBusy(kind);
    setMessage(null);
    try {
      const pin = kind === 'here' ? await locate() : await findAddress(address.trim());
      if (pin) {
        onChange(pin);
        map?.setView(pin, 17);
      } else {
        setMessage('That address was not found. Zoom in and tap the map where you are.');
      }
    } catch (err) {
      setMessage(kind === 'here' ? (err as Error).message : 'Address search is not working right now. Tap the map instead.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => jump('address')} disabled={busy !== null || address.trim().length < 4} className="btn action-secondary px-3 py-2">
          {busy === 'address' ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Find address
        </button>
        <button type="button" onClick={() => jump('here')} disabled={busy !== null} className="btn action-secondary px-3 py-2">
          {busy === 'here' ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />} I'm there now
        </button>
      </div>
      <div className="isolate overflow-hidden rounded-xl border border-gray-200">
        <MapContainer center={[2, 20]} zoom={2} className="dc-map h-72 w-full" ref={setMap}>
          <TileLayer attribution={TILE_CREDIT} url={TILE_URL} maxZoom={19} />
          <ClickToPlace onPick={onChange} />
          {value && (
            <Marker
              position={value}
              icon={restaurantIcon}
              draggable
              title="Your restaurant"
              eventHandlers={{
                dragend: (e) => {
                  const { lat, lng } = e.target.getLatLng().wrap();
                  onChange({ lat, lng });
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="mt-2 text-sm text-gray-600" role="status">
        {message ?? (value ? 'Pin placed. Drag it if it is not exactly on your door.' : 'Tap the map to drop your pin.')}
      </p>
    </div>
  );
}
