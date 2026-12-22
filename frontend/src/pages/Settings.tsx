import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, User, Shield, Sun, Moon, Heart, Star, Building2, ShoppingBag, Mail, Image as ImageIcon, Key } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import DashboardPageHeader from '../components/layout/DashboardPageHeader';

import { auth } from '../services/auth';
import { useTheme } from '../context/useTheme';
import { orderService, restaurantService, favoriteService } from '../firebase';
import type { Restaurant } from '../data/restaurants';
import type { UserRole } from '../types';

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const maxSize = 256;
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      const compressed = canvas.toDataURL('image/jpeg', 0.78);
      resolve(compressed.length > 90000 ? canvas.toDataURL('image/jpeg', 0.55) : compressed);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('The selected image could not be read.'));
    };
    image.src = objectUrl;
  });
}

export default function Settings() {

  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const session = auth.getSession();

  useEffect(() => {
    if (!session?.authenticated) {
      navigate('/login', { replace: true });
    }
  }, [session?.authenticated, navigate]);

  const role = session?.role as UserRole | undefined;
  const uid = session?.uid;

  // Email verification state
  const [verificationStep, setVerificationStep] = useState<'idle' | 'code-sent' | 'confirmed'>('idle');
  const [newEmail, setNewEmail] = useState('');
  
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  // Password reset state
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  // Profile picture state
  const [pictureUrl, setPictureUrl] = useState<string | null>(session?.profilePicture ?? null);
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [pictureLoading, setPictureLoading] = useState(false);

  const [pictureSuccess, setPictureSuccess] = useState<string | null>(null);
  const [favoriteCount, setFavoriteCount] = useState<number | null>(null);
  const [loyaltyPoints, setLoyaltyPoints] = useState<number | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);

  const [adminRestaurant, setAdminRestaurant] = useState<Restaurant | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [totalRestaurants, setTotalRestaurants] = useState<number | null>(null);
  const [totalOrders, setTotalOrders] = useState<number | null>(null);
  const [superLoading, setSuperLoading] = useState(false);

  useEffect(() => {
    if (role !== 'customer' || !uid) return;
    let cancelled = false;
    (async () => {
      setCustomerLoading(true);
      try {
        const orders = await orderService.getCustomerOrders(uid);
        const deliveredTotal = orders
          .filter((o) => o.status === 'delivered')
          .reduce((sum, o) => sum + o.total, 0);
        if (!cancelled) setLoyaltyPoints(Math.floor(deliveredTotal * 10));
        const favs = await favoriteService.getCustomerFavorites(uid);
        if (!cancelled) setFavoriteCount(favs.length);
      } catch (err) {
        console.error('Error loading customer data:', err);
      } finally {
        if (!cancelled) setCustomerLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [role, uid]);

  useEffect(() => {
    if (role !== 'restaurant-admin' || !uid) return;
    let cancelled = false;
    (async () => {
      setAdminLoading(true);
      try {
        const restaurants = await restaurantService.getRestaurantsByOwner(uid);
        if (!cancelled) {
          setAdminRestaurant(restaurants.length > 0 ? restaurants[0] : null);
        }
      } catch (err) {
        console.error('Error loading restaurant admin data:', err);
      } finally {
        if (!cancelled) setAdminLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [role, uid]);

  useEffect(() => {
    if (role !== 'super-admin') return;
    let cancelled = false;
    (async () => {
      setSuperLoading(true);
      try {
        const [restaurants, orders] = await Promise.all([
          restaurantService.getAllRestaurants(),
          orderService.getAllOrders(),
        ]);
        if (!cancelled) {
          setTotalRestaurants(restaurants.length);
          setTotalOrders(orders.length);
        }
      } catch (err) {
        console.error('Error loading super-admin data:', err);
      } finally {
        if (!cancelled) setSuperLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [role]);

  if (!session?.authenticated) {
    return null;
  }

  return (
    <DashboardLayout userRole={role} userName={session.username} title="Settings">
      <div className="max-w-3xl mx-auto space-y-6">
        <DashboardPageHeader
          eyebrow="Account"
          title="Settings"
          subtitle="Manage your account, preferences, and profile photo."
          icon={User}
        />

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><User className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Profile</h2>
          </div>
          <div className="px-6 py-5">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-12 w-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-600 dark:text-primary-300 font-bold text-xl">
                {session.username.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-gray-100">{session.username}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{session.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 rounded-lg px-3 py-2">
              <Shield className="h-4 w-4 text-primary-500" />
              <span>Role:</span>
              <span className="font-medium text-primary-600 dark:text-primary-400 capitalize">{session.role}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><Sun className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Appearance</h2>
          </div>
          <div className="px-6 py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                  {theme === 'dark' ? 'Dark mode' : 'Light mode'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {theme === 'dark' ? 'Dark theme is currently active' : 'Light theme is currently active'}
                </p>
              </div>
              <button
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm font-medium"
              >
                {theme === 'dark' ? (
                  <><Sun className="h-4 w-4" />Light</>
                ) : (
                  <><Moon className="h-4 w-4" />Dark</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ── Email ── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><Mail className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Email</h2>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              Current email: <span className="font-medium text-gray-900 dark:text-white">{session.email}</span>
            </p>

            {emailError && (
              <div className="mb-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-sm text-red-600 dark:text-red-300">{emailError}</p>
              </div>
            )}
            {emailSuccess && (
              <div className="mb-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <p className="text-sm text-green-600 dark:text-green-300">{emailSuccess}</p>
              </div>
            )}

            {verificationStep === 'idle' && (
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  placeholder="Enter new email address"
                  value={newEmail}
                  onChange={(e) => { setNewEmail(e.target.value); setEmailError(null); setEmailSuccess(null); }}
                  disabled={emailLoading}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white disabled:opacity-50"
                />
                <button
                  onClick={async () => {
                    setEmailError(null); setEmailSuccess(null);
                    if (!newEmail) return setEmailError('Please enter a new email address');
                    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newEmail.trim())) return setEmailError('Please enter a valid email address');
                    setEmailLoading(true);
                    try {
                      await auth.sendVerificationCode(newEmail);
                      setVerificationStep('code-sent');
                      setEmailSuccess('Verification code sent to your new email');
                    } catch (err) {
                      setEmailError((err instanceof Error && err.message) || 'Failed to send code');
                    } finally {
                      setEmailLoading(false);
                    }
                  }}
                  disabled={emailLoading}
                  className="px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50 transition-colors"
                >
                  {emailLoading ? 'Sending...' : 'Send Code'}
                </button>
              </div>
            )}

            {verificationStep === 'code-sent' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 px-4 py-3">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Check your new email address</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    Open the Firebase verification link we sent to {newEmail}, then return here and refresh the status.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={async () => {
                      setEmailError(null); setEmailSuccess(null); setEmailLoading(true);
                      try {
                        const result = await auth.confirmEmailChange();
                        setVerificationStep('confirmed');
                        setEmailSuccess(result.email);
                        setNewEmail('');
                      } catch (err) {
                        setEmailError((err instanceof Error && err.message) || 'The email is not verified yet.');
                      } finally {
                        setEmailLoading(false);
                      }
                    }}
                    disabled={emailLoading}
                    className="px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50 transition-colors"
                  >
                    {emailLoading ? 'Checking...' : 'Refresh status'}
                  </button>
                  <button
                    onClick={() => { setVerificationStep('idle'); setEmailError(null); setEmailSuccess(null); }}
                    className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {verificationStep === 'confirmed' && (
              <p className="text-sm text-green-600 dark:text-green-300">
                Email successfully updated to <span className="font-medium">{emailSuccess}</span>
              </p>
            )}
          </div>
        </div>

        {/* ── Profile Picture ── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><ImageIcon className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Profile Picture</h2>
          </div>
          <div className="px-6 py-5">
            <div className="flex items-center gap-4 mb-4">
              {pictureUrl ? (
                <img
                  src={pictureUrl}
                  alt="Profile"
                  className="h-16 w-16 rounded-full object-cover border-2 border-gray-200 dark:border-gray-600"
                  onError={(e) => { (e.target as HTMLImageElement).src = ''; setPictureUrl(null); }}
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-600 dark:text-primary-300 font-bold text-2xl">
                  {session.username?.charAt(0).toUpperCase() ?? '?'}
                </div>
              )}
              <div className="flex-1">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {pictureUrl ? 'Custom picture set' : 'Using default avatar'}
                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Choose an image file. It will be resized securely for your profile.</p>

              </div>
            </div>

            {pictureSuccess && (
              <div className="mb-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                <p className="text-sm text-green-600 dark:text-green-300">{pictureSuccess}</p>
              </div>
            )}

                        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <label className="flex-1 flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-200 cursor-pointer hover:border-primary-400 transition-colors">
                <ImageIcon className="h-5 w-5 text-primary-500 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium truncate">{pictureFile ? pictureFile.name : 'Choose an image file'}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">PNG, JPG, or WEBP · up to 10 MB</span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setPictureFile(file);
                    setPictureSuccess(null);
                  }}
                  disabled={pictureLoading}
                  className="sr-only"
                />
              </label>
              <button
                onClick={async () => {
                  if (!pictureFile) return;
                  setPictureSuccess(null);
                  setPictureLoading(true);
                  try {
                    const compressedImage = await compressImage(pictureFile);
                    await auth.updateProfilePicture();
                    setPictureUrl(compressedImage);
                    setPictureFile(null);
                    setPictureSuccess('Profile picture uploaded successfully.');
                  } catch (err) {
                    setPictureSuccess((err instanceof Error && err.message) || 'Could not upload the profile picture.');
                  } finally {
                    setPictureLoading(false);
                  }
                }}
                disabled={pictureLoading || !pictureFile}
                className="px-4 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50 transition-colors"
              >
                {pictureLoading ? 'Uploading...' : 'Upload photo'}
              </button>
            </div>

          </div>
        </div>

        {/* ── Account ── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><LogOut className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Account</h2>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Sign out of your account. You will be redirected to the login page.
            </p>
            <button
              onClick={() => { auth.logout(); navigate('/login', { replace: true }); }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium text-sm transition-colors"
            >
              <LogOut className="h-4 w-4" />Sign out
            </button>
          </div>
        </div>

        {role === 'customer' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
              <div className="text-primary-600 dark:text-primary-400"><Star className="h-5 w-5" /></div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Your Rewards</h2>
            </div>
            <div className="px-6 py-5">
              {customerLoading ? (
                <div className="space-y-4">
                  <div className="h-10 w-32 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                  <div className="h-10 w-32 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/30 rounded-lg border border-primary-100 dark:border-primary-800">
                    <div className="flex items-center gap-3">
                      <Star className="h-6 w-6 text-primary-500" />
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Loyalty Points</p>
                        <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{loyaltyPoints?.toLocaleString() ?? '—'}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">10 pts per $1 spent on delivered orders</p>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/30 rounded-lg border border-primary-100 dark:border-primary-800">
                    <div className="flex items-center gap-3">
                      <Heart className="h-6 w-6 text-primary-500" />
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Favorite Restaurants</p>
                        <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{favoriteCount ?? '—'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {role === 'restaurant-admin' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
              <div className="text-primary-600 dark:text-primary-400"><Building2 className="h-5 w-5" /></div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Your Restaurant</h2>
            </div>
            <div className="px-6 py-5">
              {adminLoading ? (
                <div className="h-14 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
              ) : adminRestaurant ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100 text-lg">{adminRestaurant.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">{adminRestaurant.cuisine}</p>
                  </div>
                  <Link to="/restaurant" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition-colors">
                    Open Dashboard
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No restaurant found under your account.</p>
              )}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <div className="text-primary-600 dark:text-primary-400"><Key className="h-5 w-5" /></div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Security</h2>
          </div>
          <div className="px-6 py-5 space-y-4">
            {/* Password Reset Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">Password</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Reset your password via email</p>
                </div>
                <button
                  onClick={() => setResetEmail(session?.email || '')}
                  className="text-primary-600 dark:text-primary-400 hover:underline text-sm font-medium"
                >
                  Reset Password
                </button>
              </div>

              {resetEmail && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      disabled={resetLoading}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white disabled:opacity-50"
                    />
                  </div>

                  {resetError && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                      <p className="text-sm text-red-600 dark:text-red-300">{resetError}</p>
                    </div>
                  )}

                  {resetSuccess && (
                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                      <p className="text-sm text-green-600 dark:text-green-300">{resetSuccess}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        setResetError(null);
                        setResetSuccess(null);
                        if (!resetEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(resetEmail.trim())) {
                          return setResetError('Please enter a valid email address');
                        }
                        setResetLoading(true);
                        try {
                          await auth.forgotPassword(resetEmail.trim());
                          setResetSuccess('Password reset link sent to your email. Check your inbox and follow the instructions.');
                          setResetEmail('');
                        } catch (err) {
                          setResetError((err instanceof Error && err.message) || 'Failed to send reset link');
                        } finally {
                          setResetLoading(false);
                        }
                      }}
                      disabled={resetLoading}
                      className="flex-1 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50 transition-colors"
                    >
                      {resetLoading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                    <button
                      onClick={() => setResetEmail('')}
                      disabled={resetLoading}
                      className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium disabled:opacity-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {role === 'super-admin' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
              <div className="text-primary-600 dark:text-primary-400"><Shield className="h-5 w-5" /></div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Platform Stats</h2>
            </div>
            <div className="px-6 py-5">
              {superLoading ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-16 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                  <div className="h-16 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-4 bg-primary-50 dark:bg-primary-900/30 rounded-lg border border-primary-100 dark:border-primary-800">
                    <Building2 className="h-6 w-6 text-primary-500" />
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Restaurants</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{totalRestaurants?.toLocaleString() ?? '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-100 dark:border-green-800">
                    <ShoppingBag className="h-6 w-6 text-green-500" />
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Orders</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{totalOrders?.toLocaleString() ?? '—'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
