import { toDate } from '../lib/dates';
import { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Clock,
  Star,
  Users,
  Calendar,
  Heart,
  Share2,
  Check,
  LogIn,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { Restaurant } from '../data/restaurants';
import {
  restaurantService,
  reviewService,
  reservationService,
  favoriteService,
  type Review,
} from '../firebase';
import { auth } from '../services/auth';
import { Timestamp } from 'firebase/firestore';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';
import NotFound from './NotFound';
import { restaurantJsonLd, restaurantSeo } from '../lib/restaurantSeo';
import { directionsUrl, pinOf } from '../lib/geo';
import { isOpenNow } from '../lib/hours';
import { SITE_URL, useSeo } from '../lib/useSeo';
import { track } from '../services/analytics';

const RestaurantMap = lazy(() => import('../components/map/RestaurantMap'));

const AVATAR_COLORS = [
  'bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-teal-500',
  'bg-yellow-500', 'bg-red-500', 'bg-orange-500', 'bg-green-500',
  'bg-blue-500', 'bg-cyan-500', 'bg-purple-500', 'bg-indigo-500',
];
const avatarColorFor = (seed: string) =>
  AVATAR_COLORS[Math.abs([...seed].reduce((a, c) => a + c.charCodeAt(0), 0)) % AVATAR_COLORS.length];

const formatReviewDate = (ts: Timestamp | Date | string | undefined) => {
  const d = toDate(ts);
  if (!d) return '';
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diff < 1) return 'Today';
  if (diff < 7) return `${diff} days ago`;
  if (diff < 30) return `${Math.floor(diff / 7)} weeks ago`;
  return d.toLocaleDateString();
};

const menuCategories = ['Starters', 'Mains', 'Desserts', 'Drinks'] as const;
type MenuCategory = (typeof menuCategories)[number];

// --- Time slot options from the restaurant's hours string ---
function buildTimeSlots(hours: string | undefined): string[] {
  const m = hours?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return ['17:00', '18:00', '19:00', '20:00', '21:00']; // sensible fallback
  const toMinutes = (h: string, mm: string, ap: string) => {
    let hh = parseInt(h, 10);
    if (ap.toUpperCase() === 'PM' && hh !== 12) hh += 12;
    if (ap.toUpperCase() === 'AM' && hh === 12) hh = 0;
    return hh * 60 + parseInt(mm, 10);
  };
  const openMin = toMinutes(m[1], m[2], m[3]);
  const closeMin = toMinutes(m[4], m[5], m[6]);
  const start = Math.max(openMin, 16 * 60); // not before 4pm
  const end = Math.min(closeMin > openMin ? closeMin : closeMin + 24 * 60, 23 * 60);
  const slots: string[] = [];
  for (let t = start; t <= end; t += 30) {
    const hh = Math.floor(t / 60) % 24;
    const mm = t % 60;
    slots.push(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
  }
  return slots.length ? slots : ['17:00', '18:00', '19:00', '20:00', '21:00'];
}

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export default function RestaurantDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [formRating, setFormRating] = useState(0);
  const [formComment, setFormComment] = useState('');
  const [formAuthor, setFormAuthor] = useState(() => auth.getSession()?.username || '');
  const [submitting, setSubmitting] = useState(false);

  const [chosenCategory, setActiveCategory] = useState<MenuCategory>('Mains');
  const [activeImage, setActiveImage] = useState(0);
  const [partySize, setPartySize] = useState(2);
  const [time, setTime] = useState('19:00');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [reserved, setReserved] = useState(false);
  const [reservationError, setReservationError] = useState('');

  const [savedFav, setIsFav] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  const session = auth.getSession();
  const isAuthed = !!session?.authenticated;
  const sessionUid = session?.uid;
  const isFav = isAuthed && savedFav;

  const seo = restaurant ? restaurantSeo(restaurant) : { title: 'DineConnect', description: '' };
  // Same array between renders, so the map does not re-centre itself.
  const mapped = useMemo(() => (restaurant ? [restaurant] : []), [restaurant]);

  useSeo({
    ...seo,
    image: restaurant?.imageUrl,
    jsonLd: restaurant ? restaurantJsonLd(restaurant, SITE_URL) : undefined,
    ready: !!restaurant,
  });

  // --- Restaurant data ---
  useEffect(() => {
    let active = true;
    restaurantService
      .getRestaurantById(id!)
      .then((data) => {
        if (active) {
          setRestaurant(data);
          // Default the time selector to the restaurant's earliest available slot
          if (data?.hours) {
            const slots = buildTimeSlots(data.hours);
            setTime(slots[0]);
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load restaurant:', err);
        toast.error('Could not load this restaurant.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  // --- Reviews (real-time) ---
  useEffect(() => {
    if (!id) return;
    const unsubscribe = reviewService.subscribeToReviews(id, (data) => {
      setReviews(data);
      setReviewsLoading(false);
    });
    return () => unsubscribe();
  }, [id]);

  // --- Favorite status ---
  useEffect(() => {
    if (!sessionUid || !id) return;
    let active = true;
    favoriteService
      .isFavorite(sessionUid, id)
      .then((v) => { if (active) setIsFav(v); })
      .catch(() => { if (active) setIsFav(false); });
    return () => { active = false; };
  }, [id, sessionUid]);

  const handleToggleFavorite = async () => {
    if (!isAuthed) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (!id || !session) return;
    setFavLoading(true);
    try {
      if (isFav) {
        await favoriteService.removeFavorite(session.uid, id);
        setIsFav(false);
        toast.success('Removed from favorites');
      } else {
        await favoriteService.addFavorite(session.uid, id);
        setIsFav(true);
        track('add_to_favorites', { restaurant_id: id, restaurant_name: restaurant?.name });
        toast.success('Added to favorites');
      }
    } catch (err) {
      toast.error((err as Error).message || 'Could not update favorite');
    } finally {
      setFavLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    track('share', { content_type: 'restaurant', item_id: id });
    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant?.name ?? 'DineConnect',
          text: restaurant?.tagline ?? 'Check out this restaurant',
          url,
        });
      } catch {
        // user cancelled — ignore
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      } catch {
        toast.error('Could not copy link');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  if (!restaurant) return <NotFound />;

  const r = restaurant;
  const directions = directionsUrl(r);
  // Open on Mains, or on the first category that has dishes.
  const activeCategory = r.menu.some((m) => m.category === chosenCategory) ? chosenCategory : r.menu[0]?.category;
  const filteredMenu = r.menu.filter((m) => m.category === activeCategory);
  const timeSlots = buildTimeSlots(r.hours);
  const openNow = isOpenNow(r.hours);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      {/* Hero */}
      <section className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
          {r.imageUrl ? (
            <img
              src={r.imageUrl}
              alt={r.name}
              className="h-56 w-full rounded-2xl bg-gray-200 object-cover dark:bg-gray-800 sm:h-80 lg:h-96"
            />
          ) : (
            <div aria-hidden="true" className="flex h-40 items-end overflow-hidden rounded-2xl bg-primary-900 px-6 sm:h-56 sm:px-10">
              <span className="-mb-3 truncate text-7xl font-extrabold leading-none tracking-tight text-primary-300 sm:-mb-6 sm:text-[9rem]">
                {r.cuisine}
              </span>
            </div>
          )}
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-5xl">{r.name}</h1>
              <p className="mt-2 max-w-2xl text-lg text-gray-600 dark:text-gray-300">{r.tagline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                {r.hours && (
                  <span
                    className={`badge ${
                      openNow
                        ? 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {openNow ? 'Open now' : 'Closed'}
                  </span>
                )}
                {r.rating > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Star size={16} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                    <strong className="text-gray-900 dark:text-white">{r.rating}</strong> ({r.reviewCount} reviews)
                  </span>
                )}
                <span>{[r.cuisine, r.priceRange].filter(Boolean).join(' · ')}</span>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <a href="#reserve" data-track="reserve_jump_click" data-track-label={r.name} className="btn action-primary px-4 py-2.5 lg:hidden">
                Reserve
              </a>
              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={favLoading}
                aria-pressed={isFav}
                className="btn action-secondary px-4 py-2.5"
              >
                <Heart size={16} className={isFav ? 'fill-primary-600 text-primary-600' : ''} />
                {isFav ? 'Saved' : 'Save'}
              </button>
              <button type="button" onClick={handleShare} className="btn action-secondary px-4 py-2.5">
                <Share2 size={16} /> Share
              </button>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
            {(r.address || r.city) && (
              <span className="flex items-center gap-1.5">
                <MapPin size={16} className="shrink-0" /> {[r.address, r.city].filter(Boolean).join(', ')}
              </span>
            )}
            {directions && (
              <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                data-track="directions_click"
                data-track-label={r.name}
                className="flex items-center gap-1.5 font-semibold text-primary-700 hover:underline dark:text-primary-300"
              >
                <Navigation size={16} className="shrink-0" /> Directions
              </a>
            )}
            {r.phone && (
              <a
                href={`tel:${r.phone.replace(/[^+\d]/g, '')}`}
                data-track="phone_click"
                data-track-label={r.name}
                className="flex items-center gap-1.5 hover:text-primary-700 dark:hover:text-primary-300"
              >
                <Phone size={16} className="shrink-0" /> {r.phone}
              </a>
            )}
            {r.hours && (
              <span className="flex items-center gap-1.5">
                <Clock size={16} className="shrink-0" /> {r.hours}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-10">
          {/* About */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">About</h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-lg">{r.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {r.features.map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-sm font-medium border border-primary-100 dark:border-primary-800"
                >
                  <Check size={14} /> {f}
                </span>
              ))}
            </div>
          </section>

          {/* Gallery */}
          {r.galleryImages && r.galleryImages.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Gallery</h2>
              <div className="rounded-2xl overflow-hidden mb-3 h-80 bg-gray-100 dark:bg-gray-800 shadow-lg">
                <img
                  src={r.galleryImages[activeImage]}
                  alt={`${r.name} gallery ${activeImage + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
              {r.galleryImages.length > 1 && (
                <div className="grid grid-cols-3 gap-3">
                  {r.galleryImages.map((g, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      className={`h-24 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 transition-all ${
                        activeImage === i
                          ? 'ring-2 ring-primary-600 ring-offset-2 dark:ring-offset-gray-950'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={g}
                        alt={`${r.name} gallery thumbnail ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Menu */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Menu</h2>
            {r.menu.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                The restaurant hasn't published its menu yet.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap sm:gap-2 mb-6 border-b border-gray-200 dark:border-gray-800">
                  {menuCategories
                    .filter((cat) => r.menu.some((m) => m.category === cat))
                    .map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 sm:px-5 py-2.5 text-sm font-semibold transition-colors border-b-2 ${
                          activeCategory === cat
                            ? 'text-primary-600 dark:text-primary-400 border-primary-600 dark:border-primary-400'
                            : 'text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                </div>
                <div className="space-y-3">
                  {filteredMenu.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-4">
                        {item.image ? (
                          <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-gray-800">
                            <img
                              src={item.image}
                              alt={item.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-lg flex-shrink-0 bg-gray-100 dark:bg-gray-800" />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white mb-0.5">{item.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">{item.description}</p>
                        </div>
                        <span className="font-bold text-primary-600 dark:text-primary-400 text-lg flex-shrink-0">
                          ${item.price}
                        </span>
                      </div>
                    </div>
                  ))}
                  {filteredMenu.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                      No items in this category yet.
                    </p>
                  )}
                </div>
              </>
            )}
          </section>

          {/* Reviews */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reviews</h2>
              <button
                onClick={() => {
                  if (!isAuthed) {
                    navigate('/login', { state: { from: location.pathname } });
                    return;
                  }
                  setShowReviewForm(true);
                }}
                className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700"
              >
                {isAuthed ? 'Write a review' : 'Sign in to write a review'}
              </button>
            </div>

            {reviews.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 mb-6">
              <div className="flex items-center gap-6">
                <div>
                  <div className="text-5xl font-extrabold text-gray-900 dark:text-white">
                    {reviews.length > 0 ? r.rating : '—'}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={16}
                        className={
                          s <= Math.round(r.rating || 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300 dark:text-gray-600'
                        }
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
                {reviews.length > 0 && (
                  <div className="flex-1 space-y-1">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = reviews.filter((rv) => Math.round(rv.rating) === stars).length;
                      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                      return (
                        <div key={stars} className="flex items-center gap-2 text-xs">
                          <span className="w-4 text-gray-600 dark:text-gray-300 font-medium">{stars}</span>
                          <Star size={12} className="fill-amber-400 text-amber-400" />
                          <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-10 text-right text-gray-600 dark:text-gray-300">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            )}

            <div className="space-y-4">
              {reviewsLoading ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                  <Loader2 className="animate-spin" size={14} /> Loading reviews…
                </p>
              ) : reviews.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No reviews yet. {isAuthed ? 'Be the first to write one.' : 'Sign in to leave the first one.'}
                </p>
              ) : (
                reviews.map((review) => (
                  <div
                    key={review.id}
                    className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 ${review.avatarColor || 'bg-primary-500'}`}
                      >
                        {(review.author || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-semibold text-gray-900 dark:text-white">{review.author}</h4>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{formatReviewDate(review.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-1 mb-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={14}
                              className={
                                s <= review.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-gray-300 dark:text-gray-600'
                              }
                            />
                          ))}
                        </div>
                        {review.comment && (
                          <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{review.comment}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right rail — booking */}
        <aside id="reserve" className="scroll-mt-20 lg:col-span-1">
          <div className="sticky top-24 space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-lg p-6">
              {reserved ? (
                <div className="text-center py-4">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <Check size={32} className="text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Request sent</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                    {partySize} {partySize === 1 ? 'guest' : 'guests'} on {date} at {time}. View it any time in My Reservations.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      to="/reservations"
                      className="flex-1 text-sm font-semibold text-center text-white bg-primary-600 hover:bg-primary-700 px-4 py-2 rounded-lg"
                    >
                      My reservations
                    </Link>
                    <button
                      onClick={() => setReserved(false)}
                      className="flex-1 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700"
                    >
                      Make another
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar size={18} className="text-primary-600 dark:text-primary-400" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Reserve a table</h3>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
                    {isAuthed ? 'The restaurant will confirm your request' : 'Sign in to book a table'}
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Date
                      </label>
                      <input
                        type="date"
                        value={date}
                        min={todayISO()}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                          Time
                        </label>
                        <select
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                        >
                          {timeSlots.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                          Guests
                        </label>
                        <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                          <button
                            onClick={() => setPartySize(Math.max(1, partySize - 1))}
                            className="px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                            type="button"
                            aria-label="Decrease party size"
                          >
                            −
                          </button>
                          <div className="flex-1 text-center text-sm font-semibold flex items-center justify-center gap-1 text-gray-900 dark:text-white">
                            <Users size={14} className="text-gray-400" />
                            {partySize}
                          </div>
                          <button
                            onClick={() => setPartySize(Math.min(r.capacity || 20, partySize + 1))}
                            className="px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                            type="button"
                            aria-label="Increase party size"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {isAuthed ? (
                      <button
                        onClick={async () => {
                          if (!session) return;
                          setReservationError('');
                          if (date < todayISO()) {
                            setReservationError('Pick a date in the future.');
                            return;
                          }
                          try {
                            await reservationService.createReservation(r.id, session.uid, partySize, date, time);
                            setReserved(true);
                            track('reservation_requested', { restaurant_id: r.id, restaurant_name: r.name, party_size: partySize });
                            toast.success('Reservation request sent');
                          } catch (err) {
                            const msg = (err as Error).message || 'Could not create reservation. Please try again.';
                            setReservationError(msg);
                            toast.error(msg);
                          }
                        }}
                        className="w-full mt-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-colors"
                      >
                        Request reservation
                      </button>
                    ) : (
                      <Link
                        to="/login"
                        state={{ from: location.pathname }}
                        data-track="sign_in_to_reserve"
                        data-track-label={r.name}
                        className="w-full mt-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <LogIn size={16} /> Sign in to reserve
                      </Link>
                    )}
                    {reservationError && (
                      <p className="text-xs text-center text-red-500 mt-2" role="alert">
                        {reservationError}
                      </p>
                    )}
                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">
                      Free cancellation up to 2 hours before
                    </p>
                  </div>
                </>
              )}
            </div>

            {pinOf(r) && directions && (
              <div className="isolate overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <Suspense fallback={<div className="h-56 animate-pulse bg-gray-200 dark:bg-gray-800" />}>
                  <RestaurantMap restaurants={mapped} single className="h-56" />
                </Suspense>
                <a
                  href={directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="directions_click"
                  data-track-label={r.name}
                  data-track-source="map"
                  className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-primary-700 hover:bg-gray-50 dark:text-primary-300 dark:hover:bg-gray-800"
                >
                  <Navigation size={16} /> Open in Google Maps
                </a>
              </div>
            )}

            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
              <h4 className="font-bold text-gray-900 dark:text-white mb-3">Quick info</h4>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-gray-400">Cuisine</dt>
                  <dd className="font-medium text-gray-900 dark:text-white">{r.cuisine}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-gray-400">Price range</dt>
                  <dd className="font-medium text-gray-900 dark:text-white">{r.priceRange}</dd>
                </div>
                {r.capacity > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500 dark:text-gray-400">Capacity</dt>
                    <dd className="font-medium text-gray-900 dark:text-white">{r.capacity} guests</dd>
                  </div>
                )}
                {r.phone && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500 dark:text-gray-400">Phone</dt>
                    <dd className="font-medium text-gray-900 dark:text-white">{r.phone}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </aside>
      </div>

      <PublicFooter />

      {showReviewForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Write a review</h3>
              <button
                onClick={() => setShowReviewForm(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex items-center gap-2 mb-4">
              <input
                value={formAuthor}
                onChange={(e) => setFormAuthor(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-900 dark:text-white text-sm"
                placeholder="Your name"
                maxLength={80}
              />
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFormRating(s)}
                    aria-label={`${s} star${s === 1 ? '' : 's'}`}
                    className="p-0.5"
                  >
                    <Star
                      size={20}
                      className={s <= formRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-gray-600'}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={formComment}
              onChange={(e) => setFormComment(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-900 dark:text-white text-sm resize-none"
              placeholder="What did you think?"
              rows={4}
              maxLength={1000}
            />
            <div className="flex gap-3 mt-5">
              <button
                onClick={async () => {
                  if (!formAuthor.trim() || formRating === 0) return;
                  setSubmitting(true);
                  try {
                    await reviewService.addReview(r.id, {
                      author: formAuthor.trim(),
                      rating: formRating,
                      comment: formComment.trim(),
                      avatarColor: avatarColorFor(formAuthor.trim()),
                    });
                    setFormAuthor(auth.getSession()?.username || '');
                    setFormRating(0);
                    setFormComment('');
                    setShowReviewForm(false);
                    toast.success('Review posted — thank you!');
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : 'Could not submit review.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                disabled={submitting || !formAuthor.trim() || formRating === 0}
                className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Submitting…' : 'Submit review'}
              </button>
              <button
                onClick={() => setShowReviewForm(false)}
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold py-2.5 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
