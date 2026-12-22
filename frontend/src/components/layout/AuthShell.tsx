import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../brand/Logo';
import ThemeToggle from './ThemeToggle';
import { useSeo } from '../../lib/useSeo';

interface AuthShellProps {
  pageTitle: string;
  heading: string;
  text: string;
  image: string;
  backTo?: string;
  backLabel?: string;
  children: ReactNode;
}

/** Shared frame for sign in, sign up and password pages. */
export default function AuthShell({
  pageTitle,
  heading,
  text,
  image,
  backTo = '/',
  backLabel = 'Back to home',
  children,
}: AuthShellProps) {
  useSeo({ title: `${pageTitle} | DineConnect`, noindex: true });

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 overflow-clip bg-white dark:bg-gray-950 lg:grid-cols-[5fr_6fr]">
      <aside className="relative z-10 hidden bg-primary-950 lg:block">
        {/* Opens like a menu: the cover lies over the form, then turns on the spine to show the photo. */}
        <div className="menu-cover sticky top-0 h-[100dvh]">
          <div className="menu-face absolute inset-0 flex flex-col justify-between overflow-hidden p-10 text-white xl:p-14">
            <img src={image} alt="" className="menu-photo absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary-950 via-primary-950/60 to-primary-950/40" />
            <Link to="/" aria-label="DineConnect home" className="relative w-fit">
              <Logo />
            </Link>
            <div className="relative max-w-md">
              <p className="text-4xl font-bold leading-tight tracking-tight">{heading}</p>
              <p className="mt-4 text-lg text-white/85">{text}</p>
            </div>
          </div>
          <div aria-hidden="true" className="menu-face menu-back absolute inset-0 grid place-items-center bg-primary-900 text-white">
            <div className="absolute inset-6 rounded-lg border border-primary-300/50" />
            <Logo />
          </div>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-5 sm:px-8">
        <div className="flex items-center justify-between">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-lg py-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
          >
            <ArrowLeft size={16} /> {backLabel}
          </Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 auth-rise">
          <Link to="/" aria-label="DineConnect home" className="mb-8 w-fit text-gray-900 dark:text-white lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
