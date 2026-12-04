import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  LayoutDashboard,
  Loader2,
  MapPin,
  Package,
  Settings,
  ShoppingBag,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DashboardLayout, ProfileSettingsPanel } from './DashboardLayout';
import { DonutBreakdownChart, SimpleBarChart } from '../components/Charts';
import { PizzaCard } from '../components/PizzaCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Order } from '../types/pizzahub';

const CUSTOMER_TAB_ROUTES: Record<string, string> = {
  overview: '/customer/dashboard',
  orders: '/customer/orders',
  wishlist: '/customer/wishlist',
  profile: '/customer/profile',
};

export function CustomerDashboard({ routeTab }: { routeTab?: string }) {
  const {
    authReady,
    currentUser,
    orders,
    menuItems,
    favorites,
    cancelOrder,
    refreshRoleData,
    navigate,
    queryString,
    addToast,
  } = useApp();
  const initialTab = routeTab || new URLSearchParams(queryString).get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState<Order | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    const qsTab = new URLSearchParams(queryString).get('tab');
    const resolved = qsTab || routeTab || 'overview';
    setActiveTab(resolved);
  }, [routeTab, queryString]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    const nextRoute = CUSTOMER_TAB_ROUTES[tabId];
    if (nextRoute) {
      navigate(nextRoute);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/signin', { replace: true });
      return;
    }
    if (currentUser.role !== 'customer') {
      addToast({
        type: 'error',
        title: 'Access denied',
        description: 'Only Customer accounts can open the Customer Dashboard.',
      });
      navigate(currentUser.role === 'admin' ? '/admin/dashboard' : '/vendor/dashboard', {
        replace: true,
      });
    }
  }, [authReady, currentUser, navigate, addToast]);

  useEffect(() => {
    if (!authReady || !currentUser || currentUser.role !== 'customer') return;
    void refreshRoleData();
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshRoleData();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshRoleData();
      }
    }, 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.clearInterval(intervalId);
    };
  }, [authReady, currentUser?.id, currentUser?.role, activeTab, refreshRoleData]);

  const myOrders = useMemo(
    () =>
      orders
        .filter((o) => o.customerId === currentUser?.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders, currentUser]
  );

  const favoriteItems = useMemo(
    () => menuItems.filter((m) => favorites.includes(m.id) && m.status === 'approved'),
    [menuItems, favorites]
  );

  const spendData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; value: number }[] = [];
    for (let offset = 3; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({ key, label, value: 0 });
    }
    for (const o of myOrders) {
      if (o.status === 'cancelled' || o.status === 'rejected') continue;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.value += o.itemPrice;
    }
    return months.map(({ label, value }) => ({ label, value }));
  }, [myOrders]);

  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F6F3EC] dark:bg-[#120F0D]">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'customer') return null;

  const totalCount = myOrders.length;
  const pendingCount = myOrders.filter((o) => o.status === 'pending').length;
  const acceptedCount = myOrders.filter((o) => o.status === 'accepted').length;
  const rejectedCount = myOrders.filter((o) => o.status === 'rejected').length;
  const cancelledCount = myOrders.filter((o) => o.status === 'cancelled').length;

  const handleCancelOrder = async (orderId: string) => {
    if (cancellingId) return;
    setCancellingId(orderId);
    await cancelOrder(orderId);
    setCancellingId(null);
    setConfirmCancelOrder(null);
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'My Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'wishlist', label: 'Saved Pizzas', icon: <Heart className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const statusBadge = (status: Order['status']) => {
    const map: Record<Order['status'], { label: string; cls: string }> = {
      pending: {
        label: 'Pending',
        cls: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800/50',
      },
      accepted: {
        label: 'Accepted',
        cls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800/50',
      },
      rejected: {
        label: 'Rejected',
        cls: 'text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/50 border border-red-300 dark:border-red-800/50',
      },
      cancelled: {
        label: 'Cancelled',
        cls: 'text-stone-600 dark:text-stone-400 bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700',
      },
    };
    const item = map[status];
    return (
      <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${item.cls}`}>
        {item.label}
      </span>
    );
  };

  return (
    <DashboardLayout
      roleLabel="Customer"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={handleTabChange}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
                Welcome, {currentUser.name}
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Track your pizza orders, review status updates, and explore saved favorites.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-5 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors"
            >
              Find a Pizza
            </button>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Orders', value: totalCount, tone: 'text-[#1B1918] dark:text-white' },
              { label: 'Pending', value: pendingCount, tone: 'text-amber-600 dark:text-amber-400' },
              { label: 'Accepted', value: acceptedCount, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Rejected', value: rejectedCount, tone: 'text-red-600 dark:text-red-400' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-5 shadow-sm"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  {stat.label}
                </span>
                <p className={`font-mono-tabular text-3xl font-bold mt-2 ${stat.tone}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SimpleBarChart
              title="Monthly Pizza Spend"
              subtitle="Order value across recent months (৳)"
              data={spendData}
              valuePrefix="৳"
            />
            <DonutBreakdownChart
              title="Order Status Breakdown"
              subtitle="Live summary across all your orders"
              centerLabel="Orders"
              segments={[
                { label: 'Accepted', value: acceptedCount, color: '#16A34A' },
                { label: 'Pending', value: pendingCount, color: '#D97706' },
                { label: 'Rejected', value: rejectedCount, color: '#DC2626' },
                { label: 'Cancelled', value: cancelledCount, color: '#78716C' },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
                My Orders
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Inspect delivery details, track order timeline, or cancel pending requests.
              </p>
            </div>
          </div>

          {myOrders.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-12 text-center space-y-4 shadow-sm">
              <Package className="w-10 h-10 text-[#EA6428] mx-auto" />
              <p className="text-sm text-stone-600 dark:text-stone-400">
                You haven&apos;t placed any pizza orders yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={order.itemImage}
                      alt={order.itemName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-stone-800"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-base text-[#1B1918] dark:text-white">
                          {order.itemName}
                        </h3>
                        {statusBadge(order.status)}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-400">
                        {order.vendorName} ·{' '}
                        <span className="font-mono-tabular font-semibold text-[#EA6428]">
                          ৳{order.itemPrice.toFixed(0)}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Delivery: {order.deliveryDate}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {order.deliveryAddress}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="px-4 py-2 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-[#EA6428] transition-colors"
                    >
                      Timeline &amp; Details
                    </button>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => setConfirmCancelOrder(order)}
                        className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Saved Pizzas
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Your favorite pies from local neighborhoods
            </p>
          </div>

          {favoriteItems.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-12 text-center space-y-3 shadow-sm">
              <Heart className="w-9 h-9 text-[#EA6428] mx-auto" />
              <p className="text-sm text-stone-600 dark:text-stone-400">
                No saved items yet. Tap the heart icon on any menu card to add it here.
              </p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-5 py-2 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {favoriteItems.map((item) => (
                <PizzaCard
                  key={item.id}
                  item={item}
                  onViewDetails={(it) => navigate(`/menu/${it.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && <ProfileSettingsPanel />}

      {/* Order Details + Status Timeline Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                  Order #{selectedOrder.id}
                </p>
                <h3 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
                  {selectedOrder.itemName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-stone-500 dark:text-stone-400 hover:text-[#1B1918] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Status Timeline */}
            <div className="space-y-3 py-2 border-y border-stone-200 dark:border-stone-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Order Status Timeline
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#1B1918] dark:text-white">
                      Order Submitted
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Requested on {new Date(selectedOrder.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {selectedOrder.status === 'accepted' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : selectedOrder.status === 'rejected' || selectedOrder.status === 'cancelled' ? (
                    <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  ) : (
                    <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-semibold capitalize text-[#1B1918] dark:text-white">
                      Kitchen Status: {selectedOrder.status}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {selectedOrder.status === 'pending'
                        ? `Waiting for ${selectedOrder.vendorName} to confirm`
                        : selectedOrder.status === 'accepted'
                        ? `${selectedOrder.vendorName} confirmed for ${selectedOrder.deliveryDate}`
                        : `Order was ${selectedOrder.status}`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-400">
              <p>
                <strong className="text-[#1B1918] dark:text-stone-200">Kitchen:</strong>{' '}
                {selectedOrder.vendorName}
              </p>
              <p>
                <strong className="text-[#1B1918] dark:text-stone-200">Delivery Date:</strong>{' '}
                {selectedOrder.deliveryDate}
              </p>
              <p>
                <strong className="text-[#1B1918] dark:text-stone-200">Address:</strong>{' '}
                {selectedOrder.deliveryAddress}
              </p>
              {selectedOrder.paymentMethod && (
                <p>
                  <strong className="text-[#1B1918] dark:text-stone-200">Payment:</strong>{' '}
                  <span>
                    {selectedOrder.paymentMethod === 'nagad'
                      ? 'Nagad'
                      : selectedOrder.paymentMethod === 'rocket'
                      ? 'Rocket'
                      : selectedOrder.paymentMethod === 'visa'
                      ? 'Visa Card (Demo)'
                      : selectedOrder.paymentMethod === 'mastercard'
                      ? 'Mastercard (Demo)'
                      : selectedOrder.paymentMethod === 'amex'
                      ? 'Amex Card (Demo)'
                      : 'bKash'}
                  </span>
                  {selectedOrder.paymentAccount ? ` (${selectedOrder.paymentAccount})` : ''}
                </p>
              )}
              {selectedOrder.message && (
                <p>
                  <strong className="text-[#1B1918] dark:text-stone-200">Notes:</strong>{' '}
                  {selectedOrder.message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="w-full py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase"
            >
              Close
            </button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmCancelOrder)}
        title="Cancel Pending Order?"
        description={
          confirmCancelOrder
            ? `Are you sure you want to cancel your order for "${confirmCancelOrder.itemName}" scheduled on ${confirmCancelOrder.deliveryDate}?`
            : ''
        }
        confirmLabel="Yes, Cancel Order"
        cancelLabel="Keep Order"
        loading={Boolean(cancellingId)}
        onCancel={() => setConfirmCancelOrder(null)}
        onConfirm={() =>
          confirmCancelOrder ? handleCancelOrder(confirmCancelOrder.id) : undefined
        }
      />
    </DashboardLayout>
  );
}
