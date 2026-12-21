import { Link } from 'react-router-dom';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';
import { useSeo } from '../lib/useSeo';

export default function NotFound() {
  useSeo({ title: 'Page not found | DineConnect', noindex: true });

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center px-4 py-20 sm:px-6">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl">We can&apos;t find that page</h1>
        <p className="mt-4 max-w-md text-lg text-gray-600 dark:text-gray-300">
          The link may be old, or the restaurant may have been removed.
        </p>
        <Link to="/restaurants" className="btn action-primary mt-8">Browse restaurants</Link>
      </main>
      <PublicFooter />
    </div>
  );
}
