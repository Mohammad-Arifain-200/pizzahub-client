import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DashboardLayout, ProfileSettingsPanel } from './DashboardLayout';
import { DonutBreakdownChart, SimpleBarChart } from '../components/Charts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MenuItem, MenuItemStatus, User, UserRole } from '../types/pizzahub';

const ADMIN_TAB_ROUTES: Record<string, string> = {
  overview: '/admin/dashboard',
  users: '/admin/users',
  items: '/admin/menu-items',
  transactions: '/admin/transactions',
  profile: '/admin/profile',
};

export function AdminDashboard({ routeTab }: { routeTab?: string }) {
  const {
    authReady,
    currentUser,
    users,
    menuItems,
    transactions,
    navigate,
    queryString,
    toggleBlockUser,
    moderateMenuItem,
    deleteMenuItem,
    refreshRoleData,
    addToast,
  } = useApp();

  const initialTab = routeTab || new URLSearchParams(queryString).get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuStatusFilter, setMenuStatusFilter] = useState<'all' | MenuItemStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmBlockUser, setConfirmBlockUser] = useState<User | null>(null);
  const [confirmRejectItem, setConfirmRejectItem] = useState<MenuItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    const qsTab = new URLSearchParams(queryString).get('tab');
    const resolved = qsTab || routeTab || 'overview';
    setActiveTab(resolved);
  }, [routeTab, queryString]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    const nextRoute = ADMIN_TAB_ROUTES[tabId];
    if (nextRoute) {
      navigate(nextRoute);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (currentUser.role !== 'admin') {
      addToast({
        type: 'error',
        title: 'Forbidden',
        description: 'Only Admin accounts can access the Admin Dashboard.',
      });
      navigate(currentUser.role === 'vendor' ? '/vendor/dashboard' : '/customer/dashboard', {
        replace: true,
      });
    }
  }, [authReady, currentUser, navigate, addToast]);

  useEffect(() => {
    if (!authReady || !currentUser || currentUser.role !== 'admin') return;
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

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      }
      return true;
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredMenuItems = useMemo(() => {
    return menuItems.filter((m) => {
      if (menuStatusFilter !== 'all' && m.status !== menuStatusFilter) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.trim().toLowerCase();
        return (
          m.itemName.toLowerCase().includes(q) || m.vendorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, menuSearch, menuStatusFilter]);

  const monthlyRevenueData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; value: number }[] = [];
    for (let offset = 3; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({ key, label, value: 0 });
    }
    for (const t of transactions) {
      if (t.status !== 'succeeded') continue;
      const d = new Date(t.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.value += t.amount;
    }
    return months.map(({ label, value }) => ({ label, value }));
  }, [transactions]);

  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F6F3EC] dark:bg-[#120F0D]">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') return null;

  const totalVendors = users.filter((u) => u.role === 'vendor').length;
  const totalCustomers = users.filter((u) => u.role === 'customer').length;
  const pendingMenuCount = menuItems.filter((m) => m.status === 'pending').length;
  const approvedMenuCount = menuItems.filter((m) => m.status === 'approved').length;
  const rejectedMenuCount = menuItems.filter((m) => m.status === 'rejected').length;

  const handleToggleBlock = async (userId: string) => {
    if (busyId) return;
    setBusyId(userId);
    await toggleBlockUser(userId);
    setBusyId(null);
    setConfirmBlockUser(null);
  };

  const handleModerate = async (itemId: string, status: MenuItemStatus) => {
    if (busyId) return;
    setBusyId(itemId);
    await moderateMenuItem(itemId, status);
    setBusyId(null);
    setConfirmRejectItem(null);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (busyId) return;
    setBusyId(itemId);
    await deleteMenuItem(itemId);
    setBusyId(null);
    setConfirmDeleteItem(null);
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Manage Users', icon: <Users className="w-4 h-4" /> },
    { id: 'items', label: 'Manage Menu Items', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <DashboardLayout
      roleLabel="Admin Control"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={handleTabChange}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Platform Control Overview
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Monitor registered users, review pending menu submissions, and audit subscription
              transactions.
            </p>
          </div>

          {/* 6 KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Users', value: users.length },
              { label: 'Vendors', value: totalVendors },
              { label: 'Customers', value: totalCustomers },
              { label: 'Menu Items', value: menuItems.length },
              { label: 'Pending Review', value: pendingMenuCount, accent: true },
              { label: 'Transactions', value: transactions.length },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 shadow-sm"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  {s.label}
                </span>
                <p
                  className={`font-mono-tabular text-2xl font-bold mt-1.5 ${
                    s.accent ? 'text-[#EA6428]' : 'text-[#1B1918] dark:text-white'
                  }`}
                >
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SimpleBarChart
              title="Monthly Subscription Revenue"
              subtitle="Verified vendor upgrades (৳)"
              valuePrefix="৳"
              data={monthlyRevenueData}
            />
            <DonutBreakdownChart
              title="Menu Moderation Queue"
              subtitle="Distribution across all submitted items"
              centerLabel="Items"
              segments={[
                { label: 'Approved', value: approvedMenuCount, color: '#16A34A' },
                { label: 'Pending', value: pendingMenuCount, color: '#D97706' },
                { label: 'Rejected', value: rejectedMenuCount, color: '#DC2626' },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Manage Users
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Search accounts by name or email, filter by role, and block or unblock access.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#191513] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
              />
            </div>
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value as 'all' | UserRole)}
              className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#191513] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
            >
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="vendor">Vendors</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-10 text-center text-sm text-stone-500 dark:text-stone-400 shadow-sm">
                No users matched your search or role filter.
              </div>
            ) : (
              filteredUsers.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F6F3EC] dark:bg-[#221D1A] text-[#EA6428] border border-stone-300 dark:border-stone-700 font-bold text-sm flex items-center justify-center uppercase shrink-0">
                    {u.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-[#1B1918] dark:text-white truncate">
                        {u.name}
                      </p>
                      <span className="text-xs capitalize font-medium text-[#EA6428]">
                        · {u.role}
                      </span>
                      {u.isBlocked && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Blocked
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400 truncate">
                      {u.email}
                      {u.businessName ? ` · ${u.businessName} (${u.subscriptionPlan})` : ''}
                    </p>
                  </div>
                </div>

                {u.role !== 'admin' && (
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => setConfirmBlockUser(u)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors shrink-0 disabled:opacity-60 ${
                      u.isBlocked
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                    }`}
                  >
                    {u.isBlocked ? 'Unblock User' : 'Block User'}
                  </button>
                )}
              </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'items' && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Manage Menu Items
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Review pending vendor submissions, approve or reject items, and remove violations.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu item or vendor..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#191513] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
              />
            </div>
            <select
              value={menuStatusFilter}
              onChange={(e) => setMenuStatusFilter(e.target.value as 'all' | MenuItemStatus)}
              className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#191513] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredMenuItems.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-10 text-center text-sm text-stone-500 dark:text-stone-400 shadow-sm">
                No menu items matched your current search or moderation filter.
              </div>
            ) : (
              filteredMenuItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.images[0]}
                    alt={item.itemName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-stone-800"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base text-[#1B1918] dark:text-white truncate">
                        {item.itemName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold capitalize ${
                          item.status === 'approved'
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50'
                            : item.status === 'pending'
                            ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800/50'
                            : item.status === 'rejected'
                            ? 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800/50'
                            : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-300 dark:border-stone-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      {item.vendorName} · {item.category} ·{' '}
                      <span className="font-mono-tabular font-semibold text-[#EA6428]">
                        ৳{item.price.toFixed(0)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleModerate(item.id, 'approved')}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}
                  {item.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setConfirmRejectItem(item)}
                      className="px-3.5 py-1.5 rounded-full border border-amber-400 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => setConfirmDeleteItem(item)}
                    aria-label={`Delete ${item.itemName}`}
                    className="p-2 rounded-full border border-stone-300 dark:border-stone-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Subscription Transactions
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Immutable audit log of vendor Premium upgrades. Payment records cannot be edited.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase text-stone-500 dark:text-stone-400">
                <tr>
                  <th className="py-3.5 px-5">Vendor</th>
                  <th className="py-3.5 px-5">Plan</th>
                  <th className="py-3.5 px-5">Method</th>
                  <th className="py-3.5 px-5">Session</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800/60">
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 px-5 text-center text-sm text-stone-500 dark:text-stone-400"
                    >
                      No subscription transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-[#F6F3EC]/60 dark:hover:bg-[#120F0D]/50">
                    <td className="py-3.5 px-5 font-medium text-[#1B1918] dark:text-white">
                      {txn.vendorName}
                    </td>
                    <td className="py-3.5 px-5 capitalize text-stone-700 dark:text-stone-300">
                      {txn.plan}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {txn.paymentMethod === 'nagad'
                        ? 'Nagad'
                        : txn.paymentMethod === 'rocket'
                        ? 'Rocket'
                        : txn.paymentMethod === 'bkash'
                        ? 'bKash'
                        : 'Stripe'}
                      {txn.paymentAccount ? ` (${txn.paymentAccount})` : ''}
                    </td>
                    <td className="py-3.5 px-5 font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                      {txn.stripeSessionId}
                    </td>
                    <td className="py-3.5 px-5 font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                      {new Date(txn.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-tabular font-semibold text-[#EA6428]">
                      ৳{txn.amount.toLocaleString()} {txn.currency}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold capitalize bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50">
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profile' && <ProfileSettingsPanel />}
      <ConfirmDialog
        open={Boolean(confirmBlockUser)}
        title={confirmBlockUser?.isBlocked ? 'Unblock User?' : 'Block User?'}
        description={
          confirmBlockUser
            ? confirmBlockUser.isBlocked
              ? `Restore platform access for ${confirmBlockUser.name} (${confirmBlockUser.email})?`
              : `Suspend ${confirmBlockUser.name} (${confirmBlockUser.email}) from accessing protected PizzaHub features?`
            : ''
        }
        confirmLabel={confirmBlockUser?.isBlocked ? 'Unblock User' : 'Block User'}
        tone={confirmBlockUser?.isBlocked ? 'warning' : 'danger'}
        loading={Boolean(confirmBlockUser && busyId === confirmBlockUser.id)}
        onCancel={() => setConfirmBlockUser(null)}
        onConfirm={() => (confirmBlockUser ? handleToggleBlock(confirmBlockUser.id) : undefined)}
      />

      <ConfirmDialog
        open={Boolean(confirmRejectItem)}
        title="Reject Menu Item?"
        description={
          confirmRejectItem
            ? `Reject "${confirmRejectItem.itemName}" from ${confirmRejectItem.vendorName}? Rejected items are hidden from all customers.`
            : ''
        }
        confirmLabel="Reject Item"
        tone="warning"
        loading={Boolean(confirmRejectItem && busyId === confirmRejectItem.id)}
        onCancel={() => setConfirmRejectItem(null)}
        onConfirm={() =>
          confirmRejectItem ? handleModerate(confirmRejectItem.id, 'rejected') : undefined
        }
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteItem)}
        title="Delete Menu Item?"
        description={
          confirmDeleteItem
            ? `Permanently delete "${confirmDeleteItem.itemName}" from PizzaHub? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Item"
        tone="danger"
        loading={Boolean(confirmDeleteItem && busyId === confirmDeleteItem.id)}
        onCancel={() => setConfirmDeleteItem(null)}
        onConfirm={() => (confirmDeleteItem ? handleDeleteItem(confirmDeleteItem.id) : undefined)}
      />
    </DashboardLayout>
  );
}
