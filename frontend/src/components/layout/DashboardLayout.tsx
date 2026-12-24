import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import ConfirmEmailNotice from './ConfirmEmailNotice';
import type { UserRole } from '../../types';
import { auth } from '../../services/auth';
import { reportService } from '../../firebase';
import type { IssueReport } from '../../firebase';
import { toDate } from '../../lib/dates';
import { useSeo } from '../../lib/useSeo';

interface DashboardLayoutProps {
  children: ReactNode;
  userRole?: UserRole;
  userName?: string;
  title?: string;
}

function reportTime(value: IssueReport['createdAt'] | null): number {
  return toDate(value)?.getTime() ?? 0;
}

export default function DashboardLayout({
  children,
  userRole = 'super-admin',
  userName = 'John Doe',
  title = 'Dashboard',
}: DashboardLayoutProps) {
  useSeo({ title: `${title} | DineConnect`, noindex: true });
  const [unreadReports, setUnreadReports] = useState(0);
  const sessionUid = auth.getSession()?.uid;
  const location = useLocation();

  useEffect(() => {
    // Only super-admins may read other people's reports.
    if (userRole !== 'super-admin' || !sessionUid) return;

    if (location.pathname === '/reports') {
      reportService.markSeen(sessionUid);
      return;
    }

    const lastSeenAt = reportService.getLastSeenAt(sessionUid);
    const unsubscribe = reportService.subscribeToReports(null, (reports) => {
      const unread = reports.filter((report) => {
        const createdAt = reportTime(report.createdAt);
        return report.reporterId !== sessionUid && createdAt > lastSeenAt;
      }).length;
      setUnreadReports(unread);
    });

    return () => unsubscribe();
  }, [location.pathname, sessionUid, userRole]);

  const visibleUnread = userRole === 'super-admin' && location.pathname !== '/reports' ? unreadReports : 0;

  const handleReportsOpened = () => {
    if (sessionUid) {
      reportService.markSeen(sessionUid);
      setUnreadReports(0);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-gray-900 transition-colors dark:bg-dark-bg dark:text-gray-100">
      <div className="flex min-h-screen min-w-0">
        <Sidebar userRole={userRole} unreadReports={visibleUnread} onReportsOpened={handleReportsOpened} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar userName={userName} userRole={userRole} title={title} />
          <main className="min-w-0 flex-1">
            <div className="p-4 pb-10 sm:p-6 sm:pb-12">
              <ConfirmEmailNotice />
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
