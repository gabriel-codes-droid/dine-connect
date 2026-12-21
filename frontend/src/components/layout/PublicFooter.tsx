import { Link } from 'react-router-dom';
import Logo from '../brand/Logo';
import { analyticsConfigured, openConsentSettings } from '../../services/analytics';

const linkClass = 'text-gray-600 transition-colors hover:text-primary-700 dark:text-gray-400 dark:hover:text-primary-300';

export default function PublicFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Logo className="text-gray-900 dark:text-white" />
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">© {new Date().getFullYear()} DineConnect</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
          <Link to="/restaurants" className={linkClass}>Restaurants</Link>
          <Link to="/#owners" className={linkClass}>For owners</Link>
          <Link to="/login" className={linkClass}>Sign in</Link>
          {analyticsConfigured && (
            <button type="button" onClick={openConsentSettings} className={linkClass}>Cookie settings</button>
          )}
        </nav>
      </div>
    </footer>
  );
}
