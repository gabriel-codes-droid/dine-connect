import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useLocation } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';
import ConsentBanner from './components/seo/ConsentBanner';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <AppRoutes />
      <ConsentBanner />
      <Toaster
        position="top-center"
        toastOptions={{
          className: '!rounded-lg !bg-gray-900 !text-sm !font-medium !text-white dark:!bg-gray-100 dark:!text-gray-900',
        }}
      />
    </>
  );
}
