import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard | Widget Platform',
  description: 'View and manage your widget submissions',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">W</div>
          <span className="logo-text">WidgetHub</span>
        </div>
        <nav className="sidebar-nav">
          <a href="/dashboard" className="nav-link active">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1"></rect>
            </svg>
            Dashboard
          </a>
          <a href="/" className="nav-link">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            </svg>
            Home
          </a>
        </nav>
      </aside>
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
