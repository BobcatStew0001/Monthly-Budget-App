import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Home, LogOut, Menu, PiggyBank, Settings, TrendingDown, TrendingUp } from 'lucide-react';
import { MonthProvider } from '../../hooks/useMonth';
import { getCurrentUser, logout } from '../../services/loginService';
import { MonthPicker } from './MonthPicker';

const navItems = [
  { path: '/', label: 'Overview', icon: Home },
  { path: '/income', label: 'Income', icon: TrendingUp },
  { path: '/expenses', label: 'Expenses', icon: TrendingDown },
  { path: '/savings', label: 'Savings', icon: PiggyBank },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCheckingLogin, setIsCheckingLogin] = useState(true);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Every page lives inside Layout, so checking here protects them all.
  // When the app opens nobody is logged in yet, so this sends them to the login screen.
  useEffect(() => {
    getCurrentUser().then((user) => {
      if (user) {
        setIsCheckingLogin(false);
      } else {
        navigate('/login', { replace: true });
      }
    });
  }, [navigate]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  // Don't flash the dashboard before we know who is logged in.
  if (isCheckingLogin) {
    return null;
  }

  const links = navItems.map(({ path, label, icon: Icon }) => (
    <NavLink
      key={path}
      to={path}
      end={path === '/'}
      onClick={() => setIsMobileMenuOpen(false)}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-lg px-3 py-2.5 font-medium transition-colors ${
          isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground'
        }`
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  ));

  const logoutButton = (
    <button type="button" onClick={handleLogout}
      className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-medium text-muted-foreground hover:text-foreground">
      <LogOut className="h-4 w-4" />
      Logout
    </button>
  );

  return (
    <MonthProvider>
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-3">
              <div aria-hidden className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-xl font-bold text-primary-foreground">$</div>
              <p className="text-xl font-bold">Budget Tracker</p>
            </div>

            <nav className="hidden items-center gap-1 lg:flex">{links}</nav>

            {/* Settings aren't about a month, so the picker would only confuse there. */}
            {pathname !== '/settings' && <MonthPicker />}

            <div className="hidden lg:block">{logoutButton}</div>

            <button type="button" aria-label="Menu" aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="rounded-lg p-2 text-muted-foreground hover:text-foreground lg:hidden">
              <Menu className="h-6 w-6" />
            </button>
          </div>

          {isMobileMenuOpen && (
            <nav className="space-y-1 border-t px-4 py-3 lg:hidden">
              {links}
              {logoutButton}
            </nav>
          )}
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </MonthProvider>
  );
}
