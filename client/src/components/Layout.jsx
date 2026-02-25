import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { useBranch } from '../context/BranchContext';
import { useLanguage } from '../context/LanguageContext';
import './Layout.css';

const STROKE_ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 5.5h14" />
      <path d="M3 10h14" />
      <path d="M3 14.5h14" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M4 4l10 10" />
      <path d="M14 4L4 14" />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <rect x="2" y="2" width="6" height="6" rx="1.5" />
      <rect x="10" y="2" width="6" height="6" rx="1.5" />
      <rect x="2" y="10" width="6" height="6" rx="1.5" />
      <rect x="10" y="10" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function ProductsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M3 6.5l6-4 6 4-6 4-6-4z" />
      <path d="M6 8.5v4l3 2 3-2v-4" />
    </svg>
  );
}

function InventoryIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2.5 6.5h13v8a1 1 0 01-1 1h-11a1 1 0 01-1-1v-8z" />
      <path d="M2.5 6.5l2.5-3h8l2.5 3" />
      <path d="M7 9h4" />
    </svg>
  );
}

function SalesIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M5 2.5h8v13l-1.6-1-1.4 1-1.4-1-1.4 1-1.6-1v-13z" />
      <path d="M7 6h4" />
      <path d="M7 9h4" />
      <path d="M7 12h3" />
    </svg>
  );
}

function ExpensesIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <rect x="2.5" y="5" width="13" height="8.5" rx="2" />
      <path d="M2.5 8h13" />
      <path d="M12.5 11h1.5" />
    </svg>
  );
}

function PaymentsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <rect x="2" y="4" width="14" height="10" rx="2" />
      <path d="M2 7.5h14" />
      <path d="M5 11h3" />
    </svg>
  );
}

function ReportsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2.5 15.5h13" />
      <rect x="4" y="9" width="2.5" height="6.5" rx="0.8" />
      <rect x="7.75" y="6.5" width="2.5" height="9" rx="0.8" />
      <rect x="11.5" y="4" width="2.5" height="11.5" rx="0.8" />
    </svg>
  );
}

function NotificationsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M5.5 7.5a3.5 3.5 0 117 0v2.6l1.2 1.6v.8H4.3v-.8l1.2-1.6V7.5z" />
      <path d="M7.4 14.1a1.6 1.6 0 003.2 0" />
    </svg>
  );
}

function SyncIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M14.8 8.1A5.9 5.9 0 004.2 5.8" />
      <path d="M4.2 5.8V3.3" />
      <path d="M4.2 5.8h2.5" />
      <path d="M3.2 9.9a5.9 5.9 0 0010.6 2.3" />
      <path d="M13.8 12.2v2.5" />
      <path d="M13.8 14.7h-2.5" />
    </svg>
  );
}

function TeamIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M2.5 15.5h13" />
      <path d="M3.5 15.5V7l3-2.2L9.5 7v8.5" />
      <path d="M9.5 15.5V5.2L13 3v12.5" />
      <circle cx="14.2" cy="11" r="1.3" />
      <path d="M12.6 15.5c.2-1.4 1-2.2 1.6-2.2s1.4.8 1.6 2.2" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" {...STROKE_ICON_PROPS}>
      <path d="M6 3H3a1 1 0 00-1 1v8a1 1 0 001 1h3" />
      <path d="M10 11l3-3-3-3" />
      <path d="M13 8H6" />
    </svg>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [locations, setLocations] = useState([]);
  const [logoFailed, setLogoFailed] = useState(false);
  const { selectedLocationId, setLocation } = useBranch();
  const { language, setLang, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const isCashier = user?.role === 'cashier';
  const isAdminDashboard = isAdmin && location.pathname.startsWith('/admin/dashboard');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    const fetchLocations = async () => {
      if (!user) return;
      try {
        const response = await api.get('/locations');
        const raw = response.data || [];
        const scoped = user?.role === 'admin' ? raw : raw.filter((loc) => Number(loc.id) === Number(user?.location_id));
        setLocations(scoped);
        if (!selectedLocationId && scoped.length > 0) {
          setLocation(scoped[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch locations:', err);
      }
    };

    fetchLocations();
  }, [user, selectedLocationId, setLocation]);

  const navItems = useMemo(() => {
    const role = user?.role;

    if (role === 'admin') {
      return [
        { to: '/admin/dashboard', icon: DashboardIcon, label: 'Dashboard' },
        { to: '/admin/products', icon: ProductsIcon, label: 'Products' },
        { to: '/admin/inventory', icon: InventoryIcon, label: 'Inventory' },
        { to: '/admin/batches', icon: InventoryIcon, label: 'Batch Tracking' },
        { to: '/admin/sales', icon: SalesIcon, label: 'Sales' },
        { to: '/admin/expenses', icon: ExpensesIcon, label: 'Expenses' },
        { to: '/admin/staff-payments', icon: PaymentsIcon, label: 'Staff Payments' },
        { to: '/admin/reports', icon: ReportsIcon, label: 'Reports' },
        { to: '/admin/notifications', icon: NotificationsIcon, label: 'Notifications' },
        { to: '/admin/sync', icon: SyncIcon, label: 'Sync Queue' },
        { to: '/admin/team', icon: TeamIcon, label: 'Staff Management' },
      ];
    }

    if (role === 'manager') {
      return [
        { to: '/manager/inventory', icon: InventoryIcon, label: 'Inventory' },
        { to: '/manager/batches', icon: InventoryIcon, label: 'Batches' },
        { to: '/manager/products', icon: ProductsIcon, label: 'Products' },
        { to: '/manager/notifications', icon: NotificationsIcon, label: 'Notifications' },
      ];
    }

    if (role === 'cashier') {
      return [
        { to: '/cashier/sales', icon: SalesIcon, label: 'New Sale' },
        { to: '/cashier/history', icon: ReportsIcon, label: 'Sales History' },
      ];
    }

    return [];
  }, [user?.role]);

  return (
    <div className={`layout ${isAdmin ? 'layout-admin' : 'layout-standard'}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className={`sidebar ${isAdmin || isCashier || user?.role === 'manager' ? 'sidebar-admin' : 'sidebar-standard'} ${sidebarOpen ? 'sidebar-open' : ''}`}>
        {(isAdmin || isCashier || user?.role === 'manager') ? (
          <div className="sidebar-brand">
            <img
              src="/images/sina-logo-light.svg"
              alt="Sina Sweets logo"
              className={`sidebar-logo ${logoFailed ? 'sidebar-logo-hidden' : ''}`}
              onError={() => setLogoFailed(true)}
              decoding="async"
              width="208"
              height="54"
            />
            <span className="sidebar-wordmark">Sina Sweets</span>
            <span className="sidebar-tagline">Operations System</span>
            <button
              type="button"
              className="sidebar-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <CloseIcon />
            </button>
          </div>
        ) : (
          <div className="sidebar-header">
            <h2>Bakery Ops</h2>
            <button
              type="button"
              className="sidebar-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <CloseIcon />
            </button>
          </div>
        )}

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-item-icon" aria-hidden="true">
                <item.icon />
              </span>
              <span className="nav-item-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {(isAdmin || isCashier || user?.role === 'manager') ? (
          <>
            <div className="sidebar-user">
              <div className="sidebar-user-avatar">
                <span>{user?.username?.charAt(0).toUpperCase()}</span>
              </div>
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">{user?.username}</span>
                <span className="sidebar-user-role">{user?.role}</span>
              </div>
            </div>
            <div className="sidebar-language-wrap">
              <label className="sidebar-language-label" htmlFor="sidebar-language-select">
                Language
              </label>
              <select
                id="sidebar-language-select"
                className="sidebar-language-select"
                value={language}
                onChange={(e) => setLang(e.target.value)}
              >
                <option value="en">English</option>
                <option value="am">Amharic</option>
              </select>
            </div>
            <button type="button" className="sidebar-logout" onClick={handleLogout}>
              <LogoutIcon />
              Sign out
            </button>
          </>
        ) : (
          <div className="sidebar-footer">
            <div className="user-info">
              <div className="user-avatar">{user?.username?.charAt(0).toUpperCase()}</div>
              <div className="user-details">
                <div className="user-name">{user?.username}</div>
                <div className="user-role">{user?.role}</div>
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogoutIcon />
              Logout
            </button>
          </div>
        )}
      </aside>

      <div className={`main-content ${(isAdmin || isCashier) ? 'main-content-admin' : ''}`}>
        {(isAdmin || isCashier) && !isAdminDashboard && (
          <button
            type="button"
            className="admin-mobile-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <MenuIcon />
          </button>
        )}

        <main id="main-content" className={`content ${(isAdmin || isCashier) ? 'admin-content' : ''}`}>
          <Outlet
            context={
              isAdmin
                ? {
                    locations,
                    selectedLocationId,
                    setLocation,
                    openSidebar: () => setSidebarOpen(true),
                  }
                : undefined
            }
          />
        </main>
      </div>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}
