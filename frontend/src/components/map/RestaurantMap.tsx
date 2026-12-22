import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Restaurant } from '../../data/restaurants';
import { directionsUrl, distanceKm, formatDistance, pinOf, type LatLng } from '../../lib/geo';
import { TILE_CREDIT, TILE_URL, restaurantIcon, youIcon } from './mapParts';

interface RestaurantMapProps {
  /** Nearest first when userLocation is given. */
  restaurants: Restaurant[];
  userLocation?: LatLng | null;
  className?: string;
  /** One restaurant on its own page: no links back to itself, and scrolling moves the page. */
  single?: boolean;
}

export default function RestaurantMap({ restaurants, userLocation, className = 'h-[60vh] min-h-80', single = false }: RestaurantMapProps) {
  const [map, setMap] = useState<L.Map | null>(null);

  useEffect(() => {
    if (!map) return;
    const pins = restaurants.map(pinOf).filter((p) => p !== null);
    // Around the visitor, frame the closest few rather than every pin in the world.
    const framed = userLocation ? [userLocation, ...pins.slice(0, 5)] : pins;
    if (framed.length > 0) map.fitBounds(L.latLngBounds(framed), { padding: [50, 50], maxZoom: 16 });
  }, [map, restaurants, userLocation]);

  return (
    <MapContainer center={[0, 20]} zoom={2} scrollWheelZoom={!single} className={`dc-map w-full ${className}`} ref={setMap}>
      <TileLayer attribution={TILE_CREDIT} url={TILE_URL} maxZoom={19} />
      {userLocation && (
        <Marker position={userLocation} icon={youIcon} title="You are here">
          <Popup>You are here</Popup>
        </Marker>
      )}
      {restaurants.map((r) => {
        const pin = pinOf(r);
        if (!pin) return null;
        if (single) return <Marker key={r.id} position={pin} icon={restaurantIcon} title={r.name} interactive={false} />;
        return (
          <Marker key={r.id} position={pin} icon={restaurantIcon} title={r.name} alt={r.name}>
            <Popup>
              <strong className="block text-base leading-tight">{r.name}</strong>
              <span className="mt-1 block">
                {[r.cuisine, r.priceRange, userLocation && formatDistance(distanceKm(userLocation, pin))].filter(Boolean).join(' · ')}
              </span>
              <span className="mt-3 flex gap-4 font-semibold">
                <Link to={`/restaurants/${r.id}`} data-track="select_restaurant" data-track-label={r.name} data-track-source="map">
                  View and book
                </Link>
                <a href={directionsUrl(r) ?? undefined} target="_blank" rel="noopener noreferrer" data-track="directions_click" data-track-label={r.name} data-track-source="map">
                  Directions
                </a>
              </span>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
