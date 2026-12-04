import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { BrowseMenuPage } from './pages/BrowseMenuPage';
import { ItemDetailsPage } from './pages/ItemDetailsPage';
import { AdminAuthPage, SignInPage, SignUpPage, VendorAuthPage } from './pages/AuthPages';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { VendorDashboard } from './pages/VendorDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { PaymentCancelPage, PaymentSuccessPage, StripeCheckoutPage } from './pages/PaymentPages';
import { NotFoundPage } from './pages/NotFoundPage';

function DashboardRedirect() {
  const { authReady, currentUser, navigate, getDashboardPathForRole } = useApp();
  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/signin', { replace: true });
    } else {
      navigate(getDashboardPathForRole(currentUser.role), { replace: true });
    }
  }, [authReady, currentUser, navigate, getDashboardPathForRole]);
  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }
  return null;
}

function ProfileRedirect() {
  const { authReady, currentUser, navigate, getDashboardPathForRole } = useApp();
  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/signin?redirect=/profile', { replace: true });
    } else {
      navigate(`${getDashboardPathForRole(currentUser.role)}?tab=profile`, { replace: true });
    }
  }, [authReady, currentUser, navigate, getDashboardPathForRole]);
  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }
  return null;
}

function AppRouter() {
  const { currentPath, toasts, dismissToast } = useApp();

  const renderPage = () => {
    const cleanPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

    if (cleanPath === '/') return <HomePage />;
    if (cleanPath === '/menu') return <BrowseMenuPage />;
    if (cleanPath.startsWith('/menu/')) {
      const id = decodeURIComponent(cleanPath.slice('/menu/'.length));
      return <ItemDetailsPage itemId={id} />;
    }
    if (cleanPath === '/signin' || cleanPath === '/login') return <SignInPage />;
    if (cleanPath === '/signup') return <SignUpPage />;
    if (cleanPath === '/vendor' || cleanPath === '/vendor/signin' || cleanPath === '/vendor/login') {
      return <VendorAuthPage defaultMode="signin" />;
    }
    if (cleanPath === '/vendor/register' || cleanPath === '/vendor/signup') {
      return <VendorAuthPage defaultMode="signup" />;
    }
    if (cleanPath === '/admin' || cleanPath === '/admin/signin' || cleanPath === '/admin/login') {
      return <AdminAuthPage />;
    }
    if (cleanPath === '/dashboard') return <DashboardRedirect />;
    if (cleanPath === '/profile') return <ProfileRedirect />;

    if (
      cleanPath === '/customer/dashboard' ||
      cleanPath === '/customer/orders' ||
      cleanPath === '/customer/wishlist' ||
      cleanPath === '/customer/profile' ||
      cleanPath === '/dashboard/customer' ||
      cleanPath.startsWith('/dashboard/customer/')
    ) {
      const tabMap: Record<string, string> = {
        '/customer/dashboard': 'overview',
        '/customer/orders': 'orders',
        '/customer/wishlist': 'wishlist',
        '/customer/profile': 'profile',
        '/dashboard/customer': 'overview',
        '/dashboard/customer/orders': 'orders',
        '/dashboard/customer/wishlist': 'wishlist',
        '/dashboard/customer/profile': 'profile',
      };
      return <CustomerDashboard routeTab={tabMap[cleanPath]} />;
    }

    if (
      cleanPath === '/vendor/dashboard' ||
      cleanPath === '/vendor/menu' ||
      cleanPath === '/vendor/menu/add' ||
      cleanPath === '/vendor/orders' ||
      cleanPath === '/vendor/subscription' ||
      cleanPath === '/vendor/profile' ||
      cleanPath === '/dashboard/vendor' ||
      cleanPath.startsWith('/dashboard/vendor/')
    ) {
      const tabMap: Record<string, string> = {
        '/vendor/dashboard': 'overview',
        '/vendor/menu': 'items',
        '/vendor/menu/add': 'add',
        '/vendor/orders': 'orders',
        '/vendor/subscription': 'subscription',
        '/vendor/profile': 'profile',
        '/dashboard/vendor': 'overview',
        '/dashboard/vendor/menu': 'items',
        '/dashboard/vendor/menu/add': 'add',
        '/dashboard/vendor/orders': 'orders',
        '/dashboard/vendor/subscription': 'subscription',
        '/dashboard/vendor/profile': 'profile',
      };
      return <VendorDashboard routeTab={tabMap[cleanPath]} />;
    }

    if (
      cleanPath === '/admin/dashboard' ||
      cleanPath === '/admin/users' ||
      cleanPath === '/admin/menu-items' ||
      cleanPath === '/admin/transactions' ||
      cleanPath === '/admin/profile' ||
      cleanPath === '/dashboard/admin' ||
      cleanPath.startsWith('/dashboard/admin/')
    ) {
      const tabMap: Record<string, string> = {
        '/admin/dashboard': 'overview',
        '/admin/users': 'users',
        '/admin/menu-items': 'items',
        '/admin/transactions': 'transactions',
        '/admin/profile': 'profile',
        '/dashboard/admin': 'overview',
        '/dashboard/admin/users': 'users',
        '/dashboard/admin/menu-items': 'items',
        '/dashboard/admin/transactions': 'transactions',
        '/dashboard/admin/profile': 'profile',
      };
      return <AdminDashboard routeTab={tabMap[cleanPath]} />;
    }

    if (cleanPath === '/stripe-checkout') return <StripeCheckoutPage />;
    if (cleanPath === '/payment/success') return <PaymentSuccessPage />;
    if (cleanPath === '/payment/cancel') return <PaymentCancelPage />;

    return <NotFoundPage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] transition-colors duration-200">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>
      <Footer />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
