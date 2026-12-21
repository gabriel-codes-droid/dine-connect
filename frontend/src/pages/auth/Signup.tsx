import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Store,
  User as UserIcon,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '../../types';
import { auth } from '../../services/auth';
import AuthShell from '../../components/layout/AuthShell';
import { track } from '../../services/analytics';

const roles: { value: Exclude<UserRole, 'super-admin'>; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'customer', label: 'Customer', description: 'Browse and book tables', icon: UtensilsCrossed },
  { value: 'restaurant-admin', label: 'Restaurant owner', description: 'Manage your restaurant', icon: Store },
];

const roleRoutes: Record<UserRole, string> = {
  customer: '/customer',
  'restaurant-admin': '/restaurant',
  'super-admin': '/admin',
};

function validateEmail(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function passwordStrength(p: string): { score: 0 | 1 | 2 | 3 | 4; label: string; color: string } {
  if (!p) return { score: 0, label: '—', color: 'bg-gray-200 dark:bg-gray-700' };
  let score = 0;
  if (p.length >= 6) score++;
  if (p.length >= 10) score++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) score++;
  const map = [
    { label: 'Too short', color: 'bg-red-500' },
    { label: 'Weak', color: 'bg-red-500' },
    { label: 'Fair', color: 'bg-amber-500' },
    { label: 'Good', color: 'bg-primary-500' },
    { label: 'Strong', color: 'bg-green-500' },
  ] as const;
  return { score: score as 0 | 1 | 2 | 3 | 4, ...map[score] };
}

export default function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [selectedRole, setSelectedRole] = useState<Exclude<UserRole, 'super-admin'>>(
    params.get('role') === 'restaurant-admin' ? 'restaurant-admin' : 'customer',
  );
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [emailStatus, setEmailStatus] = useState<'unknown' | 'checking' | 'available' | 'taken'>('unknown');
  const [usernameStatus, setUsernameStatus] = useState<'unknown' | 'checking' | 'available' | 'taken'>('unknown');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  // debounced live availability checks
  useEffect(() => {
    const trimmed = email.trim();
    if (!trimmed || !validateEmail(trimmed)) {
      setEmailStatus('unknown');
      return;
    }
    setEmailStatus('checking');
    const t = setTimeout(async () => {
      try {
        const { exists } = await auth.checkEmail(trimmed);
        setEmailStatus(exists ? 'taken' : 'available');
      } catch {
        setEmailStatus('unknown');
      }
    }, 500);
    return () => clearTimeout(t);
  }, [email]);

  useEffect(() => {
    const trimmed = username.trim();
    if (!trimmed || trimmed.length < 3) {
      setUsernameStatus('unknown');
      return;
    }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      try {
        const { exists } = await auth.checkUsername(trimmed);
        setUsernameStatus(exists ? 'taken' : 'available');
      } catch {
        setUsernameStatus('unknown');
      }
    }, 500);
    return () => clearTimeout(t);
  }, [username]);

  const strength = useMemo(() => passwordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (!username || !email || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (username.trim().length < 3) {
      setFieldErrors({ username: 'Username must be at least 3 characters' });
      setError('Username must be at least 3 characters');
      return;
    }
    if (!/^[a-zA-Z0-9]{3,30}$/.test(username.trim())) {
      setFieldErrors({ username: 'Username can only contain letters and numbers (3-30 chars)' });
      setError('Username can only contain letters and numbers (3-30 chars)');
      return;
    }
    if (!validateEmail(email)) {
      setFieldErrors({ email: 'Please enter a valid email address' });
      setError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setFieldErrors({ password: 'Password must be at least 6 characters' });
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match' });
      setError('Passwords do not match');
      return;
    }
    if (emailStatus === 'taken' || usernameStatus === 'taken') {
      setError('That ' + (emailStatus === 'taken' ? 'email' : 'username') + ' is already taken');
      return;
    }

    setLoading(true);
    try {
      const session = await auth.signup({ username: username.trim(), email: email.trim(), password, role: selectedRole });
      track('sign_up', { method: 'password', role: session.role });
      // Always trust the role returned by the server, not the picker
      navigate(roleRoutes[session.role], { replace: true });
    } catch (err) {
      const reason = (err as Error).message || 'Signup failed. Please try again.';
      setError(reason);
      const field = (err as Error & { field?: string }).field;
      if (field === 'email' || field === 'username') {
        setFieldErrors({ [field]: reason });
        if (field === 'email') setEmailStatus('taken');
        if (field === 'username') setUsernameStatus('taken');
      }
      setLoading(false);
    }
  };

  return (
    <AuthShell
      pageTitle="Create an account"
      heading={selectedRole === 'customer' ? 'Your next table starts here.' : 'Bring your restaurant online.'}
      text={
        selectedRole === 'customer'
          ? 'Book tables, place orders and keep a list of the places you love.'
          : 'Publish your menu, then take bookings and orders in one dashboard.'
      }
      image="/images/restaurants/urban-bistro.jpg"
    >
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
            Create your account
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base mb-6 sm:mb-8">
            Already a member?{' '}
            <Link to="/login" className="text-primary-600 dark:text-primary-400 hover:underline font-semibold">
              Sign in
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 mb-6 sm:mb-8" noValidate>
            {error && (
              <div
                role="alert"
                className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm"
              >
                <strong>Signup failed:</strong> {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Username
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 30))}
                  placeholder="e.g. gabrielm"
                  autoComplete="username"
                  pattern="[a-zA-Z0-9]{3,30}"
                  title="Letters and numbers only (3-30 characters)"
                  className={`w-full pl-10 pr-10 py-3 bg-white dark:bg-gray-900 border rounded-xl focus:outline-none focus:ring-2 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 ${
                    fieldErrors.username || usernameStatus === 'taken'
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-primary-500 focus:border-transparent'
                  }`}
                  required
                  minLength={3}
                  maxLength={30}
                />
                {usernameStatus === 'available' && (
                  <Check size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
                )}
                {usernameStatus === 'taken' && (
                  <X size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />
                )}
              </div>
              {usernameStatus === 'checking' && (
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Checking availability…</p>
              )}
              {usernameStatus === 'available' && (
                <p className="mt-1.5 text-xs text-green-600 dark:text-green-400">Username available</p>
              )}
              {usernameStatus === 'taken' && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  Already taken. <Link to="/login" className="underline">Sign in?</Link>
                </p>
              )}
              {fieldErrors.username && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">
                  {fieldErrors.username}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className={`w-full pl-10 pr-10 py-3 bg-white dark:bg-gray-900 border rounded-xl focus:outline-none focus:ring-2 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 ${
                    fieldErrors.email || emailStatus === 'taken'
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-primary-500 focus:border-transparent'
                  }`}
                  required
                />
                {emailStatus === 'available' && (
                  <Check size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
                )}
                {emailStatus === 'taken' && (
                  <X size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />
                )}
              </div>
              {emailStatus === 'checking' && (
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Checking availability…</p>
              )}
              {emailStatus === 'available' && (
                <p className="mt-1.5 text-xs text-green-600 dark:text-green-400">Email available</p>
              )}
              {emailStatus === 'taken' && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  Already registered. <Link to="/login" className="underline">Sign in?</Link>
                </p>
              )}
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  className={`w-full pl-10 pr-12 py-3 bg-white dark:bg-gray-900 border rounded-xl focus:outline-none focus:ring-2 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 ${
                    fieldErrors.password
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-primary-500 focus:border-transparent'
                  }`}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i < strength.score ? strength.color : 'bg-gray-200 dark:bg-gray-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400 min-w-[3rem] text-right">
                    {strength.label}
                  </span>
                </div>
              )}
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  className={`w-full pl-10 pr-10 py-3 bg-white dark:bg-gray-900 border rounded-xl focus:outline-none focus:ring-2 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 ${
                    fieldErrors.confirmPassword
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-primary-500 focus:border-transparent'
                  }`}
                  required
                />
                {confirmPassword && confirmPassword === password && (
                  <Check size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
                )}
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                I am a…
              </label>
              <div className="space-y-2">
                {roles.map((role) => {
                  const active = selectedRole === role.value;
                  const Icon = role.icon;
                  return (
                    <label
                      key={role.value}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-primary-600 ${
                        active
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-500'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={role.value}
                        checked={active}
                        onChange={() => setSelectedRole(role.value)}
                        className="peer sr-only"
                      />
                      <Icon size={20} className="shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-white text-sm">{role.label}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{role.description}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                          active ? 'border-primary-600 bg-primary-600' : 'border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        {active && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 sm:py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account…' : 'Create account'} <ArrowRight size={16} />
            </button>
          </form>

    </AuthShell>
  );
}
