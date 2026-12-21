import { Link, NavLink } from 'react-router-dom';
import Logo, { LogoMark } from '../brand/Logo';
import PublicAccountControls from './PublicAccountControls';
import ThemeToggle from './ThemeToggle';

const linkClass =
  'rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-300 dark:hover:text-white';

export default function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-6">
          <Link to="/" aria-label="DineConnect home" className="flex text-gray-900 dark:text-white">
            <Logo className="hidden sm:inline-flex" />
            <LogoMark className="h-9 w-9 sm:hidden" />
          </Link>
          <nav aria-label="Main" className="flex items-center">
            <NavLink
              to="/restaurants"
              className={({ isActive }) =>
                `${linkClass} ${isActive ? '!text-primary-700 dark:!text-primary-300' : ''}`
              }
            >
              Restaurants
            </NavLink>
            <Link to="/#owners" className={`${linkClass} hidden md:block`}>
              For owners
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <PublicAccountControls />
        </div>
      </div>
    </header>
  );
}
