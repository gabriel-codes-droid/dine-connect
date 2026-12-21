import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutGrid, Map, Navigation, Search, X } from 'lucide-react';
import {
  cuisines,
  priceRanges,
  type Cuisine,
  type PriceRange,
  type Restaurant,
} from '../data/restaurants';
import { restaurantService } from '../firebase';
import RestaurantMap from '../components/map/RestaurantMap';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';
import RestaurantCard, { RestaurantCardSkeleton } from '../components/restaurant/RestaurantCard';
import { RESTAURANTS_SEO } from '../lib/restaurantSeo';
import { isOpenNow } from '../lib/hours';
import { useSeo } from '../lib/useSeo';
import { track } from '../services/analytics';

export default function Restaurants() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [cuisine, setCuisine] = useState<'All' | Cuisine>(
    () => cuisines.find((c) => c === params.get('cuisine')) ?? 'All',
  );
  const [price, setPrice] = useState<'Any' | PriceRange>('Any');
  const [showOpenOnly, setShowOpenOnly] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [useLocation, setUseLocation] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo(RESTAURANTS_SEO);

  // Record a search once typing has settled.
  useEffect(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return;
    const timer = setTimeout(() => track('search', { search_term: term.slice(0, 100) }), 1200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    // Timeout after 8s so the page doesn't spin forever if Firebase hangs
    const timeout = setTimeout(() => {
      if (active) {
        setLoading(false);
        setError('Restaurants are taking too long to load.');
      }
    }, 8000);
    restaurantService
      .getAllRestaurants()
      .then((data) => {
        if (!active) return;
        setRestaurants(data);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to load restaurants:', err);
        if (active) setError('Restaurants could not be loaded.');
      })
      .finally(() => {
        clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, []);

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Get user's current location
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocationError(null);
        setUseLocation(true);
      },
      (error) => {
        setLocationError('Unable to retrieve your location. Please enable location services.');
        console.error('Geolocation error:', error);
      }
    );
  };

  const clearLocation = () => {
    setUserLocation(null);
    setUseLocation(false);
    setLocationError(null);
  };

  const filtered = useMemo(() => {
    let results = restaurants.filter((r) => {
      const q = query.trim().toLowerCase();
      // Enhanced search: search name, cuisine, city, tagline, features, address
      const searchableText = `${r.name} ${r.cuisine} ${r.city} ${r.tagline} ${r.features.join(' ')} ${r.address}`.toLowerCase();
      if (q && !searchableText.includes(q)) return false;
      if (cuisine !== 'All' && r.cuisine !== cuisine) return false;
      if (price !== 'Any' && r.priceRange !== price) return false;
      if (showOpenOnly && !isOpenNow(r.hours)) return false;
      return true;
    });

    // Sort by distance if location is enabled
    if (useLocation && userLocation) {
      results = results
        .filter(r => r.latitude && r.longitude)
        .map(r => ({
          ...r,
          distance: calculateDistance(userLocation.lat, userLocation.lng, r.latitude!, r.longitude!)
        }))
        .sort((a, b) => a.distance - b.distance);
    }

    return results;
  }, [query, cuisine, price, showOpenOnly, useLocation, userLocation, restaurants]);

  const hasFilters = query.trim() !== '' || cuisine !== 'All' || price !== 'Any' || showOpenOnly || useLocation;

  const clearFilters = () => {
    setQuery('');
    setCuisine('All');
    setPrice('Any');
    setShowOpenOnly(false);
    clearLocation();
  };

  const selectClass = 'field h-11 px-3 font-medium';
  const viewClass = (mode: 'grid' | 'map') =>
    `inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${
      viewMode === mode
        ? 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-100'
        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
    }`;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/40">
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pt-10">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">Restaurants</h1>

            <div className="mt-6 flex flex-wrap gap-2">
              <label className="relative w-full lg:w-auto lg:flex-1">
                <span className="sr-only">Search restaurants</span>
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, cuisine, feature or address"
                  className="field h-11 w-full pl-10 pr-3 !text-base"
                />
              </label>
              <select
                aria-label="Cuisine"
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value as 'All' | Cuisine)}
                className={selectClass}
              >
                {cuisines.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All cuisines' : c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Price"
                value={price}
                onChange={(e) => setPrice(e.target.value as 'Any' | PriceRange)}
                className={selectClass}
              >
                {priceRanges.map((p) => (
                  <option key={p} value={p}>
                    {p === 'Any' ? 'Any price' : p}
                  </option>
                ))}
              </select>
              <label className={`${selectClass} inline-flex cursor-pointer items-center gap-2`}>
                <input
                  type="checkbox"
                  checked={showOpenOnly}
                  onChange={(e) => setShowOpenOnly(e.target.checked)}
                  className="h-4 w-4 accent-primary-600"
                />
                Open now
              </label>
              <button
                type="button"
                onClick={useLocation ? clearLocation : getUserLocation}
                aria-pressed={useLocation}
                data-track="near_me_click"
                className={`${selectClass} inline-flex items-center gap-2 ${
                  useLocation ? '!border-primary-600 !text-primary-700 dark:!border-primary-400 dark:!text-primary-300' : ''
                }`}
              >
                {useLocation ? <X size={16} /> : <Navigation size={16} />} Near me
              </button>
            </div>
            {locationError && (
              <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
                {locationError}
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
          {error ? (
            <div role="alert" className="py-16 text-center">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{error}</h2>
              <p className="mt-2 text-gray-600 dark:text-gray-300">Check your connection and try again.</p>
              <button type="button" onClick={() => window.location.reload()} className="btn action-primary mt-6">
                Reload page
              </button>
            </div>
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading restaurants">
              {Array.from({ length: 6 }, (_, i) => (
                <RestaurantCardSkeleton key={i} />
              ))}
            </div>
          ) : restaurants.length === 0 ? (
            <div className="mx-auto max-w-lg py-16 text-center">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">No restaurants listed yet</h2>
              <p className="mt-3 text-gray-600 dark:text-gray-300">
                New places will show up here as they join. If you run one, you can add it now.
              </p>
              <Link
                to="/signup?role=restaurant-admin"
                data-track="owner_signup_click"
                data-track-source="restaurants_empty"
                className="btn action-primary mt-6"
              >
                List your restaurant
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-gray-600 dark:text-gray-300" aria-live="polite">
                  <strong className="text-gray-900 dark:text-white">{filtered.length}</strong>{' '}
                  {filtered.length === 1 ? 'restaurant' : 'restaurants'}
                  {useLocation && ', nearest first'}
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="ml-3 text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300"
                    >
                      Clear filters
                    </button>
                  )}
                </p>
                <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
                  <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} className={viewClass('grid')}>
                    <LayoutGrid size={16} /> List
                  </button>
                  <button type="button" onClick={() => setViewMode('map')} aria-pressed={viewMode === 'map'} data-track="map_view_click" className={viewClass('map')}>
                    <Map size={16} /> Map
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="py-16 text-center">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Nothing matches those filters</h2>
                  <p className="mt-2 text-gray-600 dark:text-gray-300">Try a different cuisine or a wider price range.</p>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((r) => (
                    <RestaurantCard
                      key={r.id}
                      restaurant={r}
                      source="restaurants"
                      distance={
                        useLocation && userLocation && r.latitude && r.longitude
                          ? calculateDistance(userLocation.lat, userLocation.lng, r.latitude, r.longitude)
                          : undefined
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="isolate overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
                  <RestaurantMap
                    restaurants={filtered}
                    userLocation={userLocation}
                    onRestaurantClick={(restaurant) => {
                      track('select_restaurant', { label: restaurant.name, source: 'map' });
                      navigate(`/restaurants/${restaurant.id}`);
                    }}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
