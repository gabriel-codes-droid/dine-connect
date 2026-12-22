import { MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Restaurant } from '../../data/restaurants';
import { formatDistance } from '../../lib/geo';
import { isOpenNow } from '../../lib/hours';

interface RestaurantCardProps {
  restaurant: Restaurant;
  /** Where the card is shown, recorded with the click. */
  source: string;
  /** Kilometres from the visitor. */
  distance?: number;
  large?: boolean;
}

export default function RestaurantCard({ restaurant: r, source, distance, large = false }: RestaurantCardProps) {
  return (
    <Link
      to={`/restaurants/${r.id}`}
      data-track="select_restaurant"
      data-track-label={r.name}
      data-track-source={source}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow hover:shadow-card dark:border-gray-800 dark:bg-gray-900"
    >
      <div className={`relative overflow-hidden ${r.imageUrl ? 'bg-gray-200 dark:bg-gray-800' : 'bg-primary-900'} ${large ? 'min-h-64 flex-1' : 'aspect-[3/2]'}`}>
        {r.imageUrl ? (
          <img
            src={r.imageUrl}
            alt={r.name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span aria-hidden="true" className="absolute -bottom-3 left-4 text-7xl font-extrabold leading-none tracking-tight text-primary-300">
            {r.cuisine}
          </span>
        )}
        {isOpenNow(r.hours) && (
          <span className="badge absolute left-3 top-3 bg-gray-950/80 text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-green-400" /> Open now
          </span>
        )}
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className={`font-bold text-gray-900 group-hover:text-primary-700 dark:text-white dark:group-hover:text-primary-300 ${large ? 'text-2xl' : 'text-lg'}`}>
            {r.name}
          </h3>
          {r.rating > 0 && (
            <span className="mt-1 flex shrink-0 items-center gap-1 text-sm font-semibold text-gray-900 dark:text-white">
              <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden="true" />
              {r.rating}
              <span className="font-normal text-gray-500 dark:text-gray-400">({r.reviewCount})</span>
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {[r.cuisine, r.priceRange].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{r.tagline}</p>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
          <MapPin size={14} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{r.city || r.address || 'Address not added yet'}</span>
          {distance !== undefined && <span className="ml-auto shrink-0">{formatDistance(distance)}</span>}
        </p>
      </div>
    </Link>
  );
}

export function RestaurantCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" aria-hidden="true">
      <div className="aspect-[3/2] animate-pulse bg-gray-200 dark:bg-gray-800" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      </div>
    </div>
  );
}
