import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../../services/auth';
import type { UserRole } from '../../types';

function dashboardPath(role: UserRole): string {
  if (role === 'super-admin') return '/admin';
  if (role === 'restaurant-admin') return '/restaurant';
  return '/customer';
}

const quiet =
  'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800';
const solid = 'btn action-primary px-4 py-2';

export default function PublicAccountControls() {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => auth.getSession());

  useEffect(() => auth.subscribeToAuthState(setSession), []);

  if (session) {
    return (
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            auth.logout();
            setSession(null);
            navigate('/');
          }}
          className={`${quiet} hidden sm:block`}
        >
          Sign out
        </button>
        <Link to={dashboardPath(session.role)} className={solid}>
          Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link to="/login" className={quiet} data-track="sign_in_click" data-track-source="header">
        Sign in
      </Link>
      <Link to="/signup" className={`${solid} hidden sm:inline-flex`} data-track="sign_up_click" data-track-source="header">
        Sign up
      </Link>
    </div>
  );
}
