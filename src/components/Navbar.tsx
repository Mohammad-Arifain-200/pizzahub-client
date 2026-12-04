import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShoppingBag,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PizzaHubStamp({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-full bg-white dark:bg-[#191513] text-[#1B1918] dark:text-white flex flex-col items-center justify-center border-2 border-[#EA6428] shadow-md shrink-0 select-none relative`}
      aria-hidden="true"
    >
      <span className="text-[7px] font-semibold tracking-[0.22em] uppercase text-stone-500 dark:text-stone-400 leading-none">
        ORIGINAL
      </span>
      <span className="font-display text-sm font-bold tracking-wider uppercase leading-none my-0.5">
        PIZZA
      </span>
      <div className="flex items-center gap-1 leading-none">
        <span className="text-[6px] text-[#EA6428] font-bold">EST</span>
        <span className="text-[8px] font-bold tracking-widest uppercase text-[#EA6428]">HUB</span>
        <span className="text-[6px] text-[#EA6428] font-bold">BD</span>
      </div>
    </div>
  );
}

export function Navbar() {
  const {
    currentUser,
    currentPath,
    queryString,
    navigate,
    signOut,
    getDashboardPathForRole,
    orders,
    menuItems,
    theme,
    toggleTheme,
  } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const dashboardPath = currentUser ? getDashboardPathForRole(currentUser.role) : '/signin';

  const badgeCount = (() => {
    if (!currentUser) return 0;
    if (currentUser.role === 'customer') {
      return orders.filter(
        (o) => o.customerId === currentUser.id && o.status === 'pending'
      ).length;
    }
    if (currentUser.role === 'vendor') {
      return orders.filter(
        (o) => o.vendorId === currentUser.id && o.status === 'pending'
      ).length;
    }
    return menuItems.filter((m) => m.status === 'pending').length;
  })();

  const handleBagClick = () => {
    if (!currentUser) {
      navigate('/menu');
      return;
    }
    if (currentUser.role === 'customer') {
      navigate('/customer/dashboard?tab=orders');
    } else if (currentUser.role === 'vendor') {
      navigate('/vendor/orders');
    } else {
      navigate('/admin/menu-items');
    }
  };

  // Strictly separated role navigation:
  // Public & Customer NEVER see Vendor or Admin links.
  const roleNavLinks = (() => {
    if (!currentUser) {
      return [
        { label: 'Home', path: '/' },
        { label: 'Browse Menu', path: '/menu' },
      ];
    }
    if (currentUser.role === 'customer') {
      return [
        { label: 'Home', path: '/' },
        { label: 'Browse Menu', path: '/menu' },
        { label: 'Dashboard', path: '/customer/dashboard' },
      ];
    }
    if (currentUser.role === 'vendor') {
      return [
        { label: 'Home', path: '/' },
        { label: 'Browse Menu', path: '/menu' },
        { label: 'My Menu', path: '/vendor/menu' },
        { label: 'Vendor Hub', path: '/vendor/dashboard' },
      ];
    }
    return [
      { label: 'Home', path: '/' },
      { label: 'Browse Menu', path: '/menu' },
      { label: 'Users', path: '/admin/users' },
      { label: 'Admin Panel', path: '/admin/dashboard' },
    ];
  })();

  const isActive = (linkPath: string) => {
    const [base, qs] = linkPath.split('?');
    if (base === '/') return currentPath === '/';
    if (qs) {
      return currentPath === base && queryString === `?${qs}`;
    }
    if (base.startsWith('/dashboard')) return currentPath === base && !queryString;
    return currentPath === base;
  };

  const firstName = currentUser?.name.split(' ')[0] || currentUser?.name || '';

  return (
    <header className="sticky top-0 z-[100] border-b border-stone-200 dark:border-stone-800/80 bg-[#F6F3EC]/95 dark:bg-[#120F0D]/95 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-6">
        {/* Left: Logo / Name: PizzaHub */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#EA6428] rounded-full"
        >
          <PizzaHubStamp className="w-10 h-10 sm:w-11 sm:h-11" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-[#1B1918] dark:text-white">
            PIZZA<span className="text-[#EA6428]">HUB</span>
          </span>
        </button>

        {/* Center: Clean Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {roleNavLinks.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => navigate(link.path)}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive(link.path)
                  ? 'text-[#EA6428] font-semibold'
                  : 'text-stone-700 dark:text-stone-300 hover:text-[#EA6428] dark:hover:text-[#EA6428]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Right: Theme Toggle + Bag Badge + Login Button OR User Profile Dropdown */}
        <div className="hidden md:flex items-center gap-3.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-9 h-9 rounded-full border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-[#191513] text-stone-700 dark:text-stone-200 hover:border-[#EA6428] hover:text-[#EA6428] flex items-center justify-center transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleBagClick}
            aria-label={currentUser ? 'View orders' : 'Browse pizza menu'}
            className="relative p-1.5 text-stone-700 dark:text-stone-200 hover:text-[#EA6428] transition-colors"
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.75]" />
            <span className="absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA6428] text-white text-[10px] font-bold flex items-center justify-center font-mono-tabular leading-none">
              {badgeCount}
            </span>
          </button>

          {!currentUser ? (
            <button
              type="button"
              onClick={() => navigate('/signin')}
              className="px-5 py-2 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Login
            </button>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2 py-1 pl-1 pr-2 rounded-full hover:bg-stone-200/70 dark:hover:bg-stone-800/80 transition-colors"
              >
                {currentUser.image ? (
                  <img
                    src={currentUser.image}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-stone-300 dark:border-stone-700"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#EA6428]/20 text-[#EA6428] text-xs font-bold flex items-center justify-center uppercase">
                    {currentUser.name.charAt(0)}
                  </div>
                )}
                <span className="text-sm font-medium text-[#1B1918] dark:text-stone-100 max-w-[110px] truncate">
                  {firstName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-stone-500 dark:text-stone-400 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] shadow-2xl py-1.5 z-[120]">
                  <div className="px-4 py-2.5 border-b border-stone-100 dark:border-stone-800 flex items-center gap-3">
                    {currentUser.image ? (
                      <img
                        src={currentUser.image}
                        alt={currentUser.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#EA6428]/20 text-[#EA6428] text-sm font-bold flex items-center justify-center uppercase shrink-0">
                        {currentUser.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1B1918] dark:text-white truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 capitalize truncate">
                        {currentUser.role === 'customer' ? 'Customer' : currentUser.role}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate(dashboardPath);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800/70 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#EA6428]" />
                    Dashboard
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate(`${dashboardPath}?tab=profile`);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800/70 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                    Profile Settings
                  </button>

                  <div className="my-1 border-t border-stone-100 dark:border-stone-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 rounded-full border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-[#191513] text-stone-700 dark:text-stone-200 flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleBagClick}
            aria-label="Orders"
            className="relative p-1.5 text-stone-700 dark:text-stone-200"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA6428] text-white text-[9px] font-bold flex items-center justify-center">
              {badgeCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="p-2 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] px-4 py-4 space-y-2">
          {roleNavLinks.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(link.path);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive(link.path)
                  ? 'bg-[#EA6428] text-white'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {link.label}
            </button>
          ))}
          {!currentUser ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/signin');
              }}
              className="w-full py-2.5 rounded-full bg-[#EA6428] text-white text-xs font-semibold uppercase tracking-wider mt-2"
            >
              Login
            </button>
          ) : (
            <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(`${dashboardPath}?tab=profile`);
                }}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm text-stone-700 dark:text-stone-300"
              >
                Profile Settings ({currentUser.name})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  signOut();
                }}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm text-red-600 dark:text-red-400"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
