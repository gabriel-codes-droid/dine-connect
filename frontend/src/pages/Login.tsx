import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Store, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import type { UserRole } from '../types';
import { auth } from '../services/auth';
import { preferences } from '../services/preferences';
import { useTheme } from '../context/useTheme';
import AuthShell from '../components/layout/AuthShell';
import { behindCurtain } from '../lib/curtain';
import { track } from '../services/analytics';

// Sign-in form lets the user pick which dashboard to land in for UX.
// The server is the authority on the actual role — the picker only
// affects the post-login redirect. The user's real role is read from
// the session returned by /auth/login.
const roles: { value: UserRole; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'customer', label: 'Customer', description: 'Browse and book tables', icon: UtensilsCrossed },
  { value: 'restaurant-admin', label: 'Restaurant owner', description: 'Manage your restaurant', icon: Store },
  { value: 'super-admin', label: 'Platform admin', description: 'Oversee every restaurant', icon: ShieldCheck },
];

const roleRoutes: Record<UserRole, string> = {
  customer: '/customer',
  'restaurant-admin': '/restaurant',
  'super-admin': '/admin',
};

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Where the links in our password and confirmation emails lead back to.
  const notice =
    params.get('password') === 'changed'
      ? 'Password changed? Sign in with your new one.'
      : params.get('email') === 'confirmed'
        ? 'Thanks for confirming your email. Sign in to carry on.'
        : '';
  const { setTheme } = useTheme();
  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }

    setLoading(true);
    try {
      const session = await auth.login({ email, password, role: selectedRole });
      track('login', { method: 'password', role: session.role });
      const dbTheme = await preferences.getTheme();
      void behindCurtain(
        () => {
          if (dbTheme) setTheme(dbTheme);
          // Always navigate to the dashboard that matches the server's role
          navigate(roleRoutes[session.role], { replace: true });
        },
        { title: `Welcome back, ${session.username}`, text: 'Everything is where you left it.' },
      );
    } catch (err) {
      setError((err as Error).message || 'Login failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AuthShell
      pageTitle="Sign in"
      heading="Good to see you again."
      text="Pick up your bookings, orders and saved restaurants where you left them."
      image="/images/site/hero.webp"
    >
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
            Sign in to your account
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base mb-6 sm:mb-8">
            New here?{' '}
            <Link to="/signup" className="text-primary-600 dark:text-primary-400 hover:underline font-semibold">
              Create an account
            </Link>
            {' · '}
            <Link to="/forgot-password" className="text-primary-600 dark:text-primary-400 hover:underline font-semibold">
              Forgot password?
            </Link>
          </p>

          <form onSubmit={handleLogin} className="space-y-4 mb-6 sm:mb-8" noValidate>
            {notice && !error && (
              <div
                role="status"
                className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-300 px-4 py-3 rounded-xl text-sm"
              >
                {notice}
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm"
              >
                <strong>Sign in failed:</strong> {error}
              </div>
            )}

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
                  className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  required
                />
              </div>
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
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-12 py-3 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-600 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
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
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Select your role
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
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/30 dark:border-primary-500'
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
              {loading ? 'Signing in...' : 'Sign in'} <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-4 sm:mt-6 text-center space-y-2">
            <Link
              to="/restaurants"
              className="block text-xs sm:text-sm font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700"
            >
              Browse restaurants without signing in
            </Link>
          </div>
    </AuthShell>
  );
}
