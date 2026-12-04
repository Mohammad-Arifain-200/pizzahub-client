import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Edit3,
  LayoutDashboard,
  Loader2,
  PlusCircle,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LOCATIONS_LIST, PIZZA_CATEGORIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { DashboardLayout, ProfileSettingsPanel } from './DashboardLayout';
import { DonutBreakdownChart, SimpleBarChart } from '../components/Charts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MenuItem, Order, PizzaCategory } from '../types/pizzahub';

const VENDOR_TAB_ROUTES: Record<string, string> = {
  overview: '/vendor/dashboard',
  items: '/vendor/menu',
  add: '/vendor/menu/add',
  orders: '/vendor/orders',
  subscription: '/vendor/subscription',
  profile: '/vendor/profile',
};

export function VendorDashboard({ routeTab }: { routeTab?: string }) {
  const {
    authReady,
    currentUser,
    menuItems,
    orders,
    transactions,
    navigate,
    queryString,
    uploadImage,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    respondToOrder,
    createCheckoutSession,
    refreshRoleData,
    addToast,
  } = useApp();

  const initialTab = routeTab || new URLSearchParams(queryString).get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Add item form
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<PizzaCategory>('Classic Pizzas');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('850');
  const [location, setLocation] = useState(LOCATIONS_LIST[0]);
  const [uploadedImage, setUploadedImage] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [submittingItem, setSubmittingItem] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<MenuItem | null>(null);
  const [confirmRejectOrder, setConfirmRejectOrder] = useState<Order | null>(null);

  // Edit modal
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<PizzaCategory>('Classic Pizzas');
  const [editLocation, setEditLocation] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Stripe Checkout loading state
  const [startingCheckout, setStartingCheckout] = useState(false);

  useEffect(() => {
    const qsTab = new URLSearchParams(queryString).get('tab');
    const resolved = qsTab || routeTab || 'overview';
    setActiveTab(resolved);
  }, [routeTab, queryString]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    const nextRoute = VENDOR_TAB_ROUTES[tabId];
    if (nextRoute) {
      navigate(nextRoute);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/vendor/login', { replace: true });
      return;
    }
    if (currentUser.role !== 'vendor') {
      addToast({
        type: 'error',
        title: 'Access denied',
        description: 'Only Vendor accounts can open the Vendor Dashboard.',
      });
      navigate(currentUser.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard', {
        replace: true,
      });
    }
  }, [authReady, currentUser, navigate, addToast]);

  useEffect(() => {
    if (!authReady || !currentUser || currentUser.role !== 'vendor') return;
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

  const myItems = useMemo(
    () => menuItems.filter((m) => m.vendorId === currentUser?.id),
    [menuItems, currentUser]
  );

  const myOrders = useMemo(
    () =>
      orders
        .filter((o) => o.vendorId === currentUser?.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders, currentUser]
  );

  const revenueData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = days.map((label) => ({ label, value: 0 }));
    for (const o of myOrders) {
      if (o.status === 'cancelled' || o.status === 'rejected') continue;
      const d = new Date(o.deliveryDate || o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      buckets[d.getDay()].value += o.itemPrice;
    }
    return buckets;
  }, [myOrders]);

  if (!authReady) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F6F3EC] dark:bg-[#120F0D]">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'vendor') return null;

  const activeItemsCount = myItems.filter((m) => m.status === 'approved').length;
  const pendingItemsCount = myItems.filter((m) => m.status === 'pending').length;
  const freeSlotUsed = myItems.filter(
    (m) => m.status === 'approved' || m.status === 'pending'
  ).length;
  const pendingOrdersCount = myOrders.filter((o) => o.status === 'pending').length;
  const acceptedOrdersCount = myOrders.filter((o) => o.status === 'accepted').length;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    const res = await uploadImage(file);
    setImageUploading(false);
    if (!res.ok || !res.url) {
      addToast({
        type: 'error',
        title: 'Image upload failed',
        description: res.error || 'Could not upload pizza image.',
      });
      return;
    }
    setUploadedImage(res.url);
    addToast({
      type: 'success',
      title: 'Image uploaded',
      description: `${file.name} ready to publish.`,
    });
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingItem) return;
    if (!uploadedImage) {
      addToast({
        type: 'error',
        title: 'Image required',
        description: 'Please upload a pizza photo before submitting for admin review.',
      });
      return;
    }
    setSubmittingItem(true);
    const res = await addMenuItem({
      itemName,
      category,
      description,
      price: Number(price),
      location,
      images: [uploadedImage],
    });
    setSubmittingItem(false);
    if (!res.ok) {
      addToast({ type: 'error', title: 'Cannot add item', description: res.error });
      return;
    }
    setItemName('');
    setDescription('');
    setPrice('850');
    setUploadedImage('');
    void refreshRoleData();
    handleTabChange('items');
  };

  const openEdit = (item: MenuItem) => {
    setEditingItem(item);
    setEditName(item.itemName);
    setEditCategory(item.category);
    setEditLocation(item.location);
    setEditPrice(String(item.price));
    setEditDesc(item.description);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || savingEdit) return;
    setSavingEdit(true);
    const res = await updateMenuItem(editingItem.id, {
      itemName: editName,
      category: editCategory,
      location: editLocation,
      price: Number(editPrice),
      description: editDesc,
    });
    setSavingEdit(false);
    if (res.ok) setEditingItem(null);
  };

  const handleToggleAvailability = async (itemId: string) => {
    if (busyId) return;
    setBusyId(itemId);
    await toggleMenuItemAvailability(itemId);
    setBusyId(null);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (busyId) return;
    setBusyId(itemId);
    await deleteMenuItem(itemId);
    setBusyId(null);
    setConfirmDeleteItem(null);
  };

  const handleOrderDecision = async (orderId: string, decision: 'accepted' | 'rejected') => {
    if (busyId) return;
    setBusyId(orderId);
    await respondToOrder(orderId, decision);
    setBusyId(null);
    setConfirmRejectOrder(null);
  };

  const handleUpgradeToPremium = async () => {
    if (startingCheckout) return;
    setStartingCheckout(true);
    const res = await createCheckoutSession();
    if (!res.ok || !res.url) {
      setStartingCheckout(false);
      addToast({
        type: 'error',
        title: 'Checkout failed',
        description: res.error || 'Could not start Stripe Checkout.',
      });
      return;
    }
    if (/^https?:\/\//i.test(res.url)) {
      window.location.assign(res.url);
    } else {
      navigate(res.url);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'items', label: 'My Menu Items', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'add', label: 'Add Menu Item', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'orders', label: 'Customer Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'subscription', label: 'Subscription', icon: <Crown className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]';

  return (
    <DashboardLayout
      roleLabel={currentUser.businessName || 'Vendor'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={handleTabChange}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
                {currentUser.businessName || currentUser.name}
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Manage your menu catalog, customer orders, and subscription tier.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleTabChange('add')}
              className="px-5 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors"
            >
              + Add Menu Item
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Items', value: myItems.length },
              { label: 'Active Items', value: activeItemsCount },
              { label: 'Pending Orders', value: pendingOrdersCount },
              { label: 'Accepted Orders', value: acceptedOrdersCount },
              {
                label: 'Current Plan',
                value: currentUser.subscriptionPlan === 'premium' ? 'Premium' : 'Free',
                accent: true,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 shadow-sm"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  {stat.label}
                </span>
                <p
                  className={`font-mono-tabular text-2xl font-bold mt-1.5 ${
                    stat.accent ? 'text-[#EA6428]' : 'text-[#1B1918] dark:text-white'
                  }`}
                >
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SimpleBarChart
              title="Storefront Order Revenue by Day"
              subtitle="Confirmed & incoming pizza order totals (৳)"
              valuePrefix="৳"
              data={revenueData}
            />
            <DonutBreakdownChart
              title="Menu Approval Breakdown"
              subtitle="Visibility status across your menu items"
              centerLabel="Items"
              segments={[
                { label: 'Approved', value: activeItemsCount, color: '#16A34A' },
                { label: 'Pending', value: pendingItemsCount, color: '#D97706' },
                {
                  label: 'Inactive / Rejected',
                  value: myItems.filter((m) => m.status === 'inactive' || m.status === 'rejected')
                    .length,
                  color: '#78716C',
                },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'items' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
                My Menu Items
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                New items start as Pending until approved by Admin. Rejected items never appear to
                customers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleTabChange('add')}
              className="px-5 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase whitespace-nowrap shrink-0"
            >
              + Add Item
            </button>
          </div>

          {myItems.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-12 text-center space-y-4 shadow-sm">
              <UtensilsCrossed className="w-10 h-10 text-[#EA6428] mx-auto" />
              <div className="space-y-1">
                <p className="font-semibold text-base text-[#1B1918] dark:text-white">
                  No menu items submitted yet
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Add your first signature pizza to submit it for admin approval and start taking orders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTabChange('add')}
                className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase"
              >
                + Add Menu Item
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myItems.map((item) => (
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
                  <div className="min-w-0 space-y-1">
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
                      {item.category} · {item.location} ·{' '}
                      <span className="font-mono-tabular font-semibold text-[#EA6428]">
                        ৳{item.price.toFixed(0)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(item.status === 'approved' || item.status === 'inactive') && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleToggleAvailability(item.id)}
                      className="px-3.5 py-1.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-[#EA6428] disabled:opacity-60"
                    >
                      {item.status === 'approved' ? 'Set Inactive' : 'Set Active'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.itemName}`}
                    className="p-2 rounded-full border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-[#EA6428]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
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
            ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'add' && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-8 max-w-2xl space-y-6 shadow-sm">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Add Menu Item
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              {currentUser.subscriptionPlan === 'free'
                ? `Free Plan: ${freeSlotUsed} / 3 active or pending slots used.`
                : 'Premium Plan: Unlimited menu items unlocked.'}
            </p>
          </div>

          {currentUser.subscriptionPlan === 'free' && freeSlotUsed >= 3 ? (
            <div className="p-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-3">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                Free Plan Item Limit Reached (3 / 3)
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Upgrade to Premium to publish unlimited specialty and artisan pizzas.
              </p>
              <button
                type="button"
                onClick={() => handleTabChange('subscription')}
                className="px-5 py-2 rounded-full bg-[#EA6428] text-white text-xs font-semibold uppercase"
              >
                Upgrade to Premium
              </button>
            </div>
          ) : (
            <form onSubmit={handleAddItem} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Item Name
                  </label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Smoked Provolone Pie"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PizzaCategory)}
                    className={inputCls}
                  >
                    {PIZZA_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe crust style, cheeses, toppings..."
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Price (৳ BDT)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="10"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className={`${inputCls} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                    Location (Area / City in BD)
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Banani, Dhaka"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                  Item Image (Required — File Upload)
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-stone-400 dark:border-stone-700 bg-[#F6F3EC] dark:bg-[#120F0D] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-[#EA6428]">
                    <Upload className="w-4 h-4 text-[#EA6428]" />
                    {imageUploading ? 'Uploading...' : 'Upload Pizza Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadedImage && (
                    <img
                      src={uploadedImage}
                      alt="Uploaded preview"
                      className="w-24 h-16 rounded-xl object-cover border border-stone-300 dark:border-stone-700"
                    />
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={imageUploading || submittingItem}
                className="px-6 py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors disabled:opacity-60"
              >
                {submittingItem ? 'Submitting...' : 'Submit for Admin Review'}
              </button>
            </form>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
              Customer Orders
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Accept or reject incoming pending orders for your pizzeria.
            </p>
          </div>

          {myOrders.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-12 text-center text-sm text-stone-500 dark:text-stone-400 shadow-sm">
              No customer orders received yet.
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base text-[#1B1918] dark:text-white">
                        {order.itemName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold capitalize ${
                          order.status === 'accepted'
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50'
                            : order.status === 'rejected'
                            ? 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800/50'
                            : order.status === 'cancelled'
                            ? 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-300 dark:border-stone-700'
                            : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800/50'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Customer: <strong className="text-[#1B1918] dark:text-stone-200">{order.customerName}</strong> ({order.customerEmail})
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Delivery: {order.deliveryDate} · {order.deliveryAddress}
                    </p>
                    {order.paymentMethod && (
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Payment:{' '}
                        <span className="font-semibold text-[#1B1918] dark:text-stone-200">
                          {order.paymentMethod === 'nagad'
                            ? 'Nagad'
                            : order.paymentMethod === 'rocket'
                            ? 'Rocket'
                            : order.paymentMethod === 'visa'
                            ? 'Visa Card (Demo)'
                            : order.paymentMethod === 'mastercard'
                            ? 'Mastercard (Demo)'
                            : order.paymentMethod === 'amex'
                            ? 'Amex Card (Demo)'
                            : 'bKash'}
                        </span>
                        {order.paymentAccount ? ` (${order.paymentAccount})` : ''}
                      </p>
                    )}
                    {order.message && (
                      <p className="text-xs italic text-stone-500 dark:text-stone-400">
                        Note: &ldquo;{order.message}&rdquo;
                      </p>
                    )}
                  </div>

                  {order.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleOrderDecision(order.id, 'accepted')}
                        className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => setConfirmRejectOrder(order)}
                        className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'subscription' && (
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#EA6428]">
              Plans That Scale With You
            </p>
            <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white mt-1">
              Vendor Subscription
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {/* Free Plan */}
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
              <div className="space-y-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  The Starter
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold text-[#1B1918] dark:text-white">
                    ৳0
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400">/ forever</span>
                </div>
                <ul className="space-y-2.5 text-sm text-stone-600 dark:text-stone-300 pt-2">
                  <li>· Max 3 active menu items</li>
                  <li>· Basic vendor dashboard</li>
                  <li>· Incoming order management</li>
                </ul>
              </div>
              <div className="py-2.5 text-center rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold uppercase text-stone-500 dark:text-stone-400">
                {currentUser.subscriptionPlan === 'free' ? 'Current Plan' : 'Included'}
              </div>
            </div>

            {/* Premium Plan */}
            <div className="rounded-2xl border-2 border-[#EA6428] bg-[#FFF5EF] dark:bg-[#241812] text-[#1B1918] dark:text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-lg">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#EA6428] dark:text-orange-200">
                    The Full Oven
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white dark:text-[#EA6428] bg-[#EA6428] dark:bg-[#120F0D] px-2.5 py-0.5 rounded">
                    Most Popular
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold">৳1,499</span>
                  <span className="text-xs text-stone-600 dark:text-orange-200">/ month</span>
                </div>
                <ul className="space-y-2.5 text-sm text-stone-700 dark:text-orange-50 pt-2">
                  <li>· Unlimited active menu items</li>
                  <li>· Official &ldquo;Premium&rdquo; kitchen badge</li>
                  <li>· Featured placement on the homepage</li>
                  <li>· All Starter features included</li>
                </ul>
              </div>
              {currentUser.subscriptionPlan === 'premium' ? (
                <div className="py-3 text-center rounded-full bg-[#EA6428] text-white text-xs font-bold uppercase tracking-wider">
                  Active Premium Plan
                </div>
              ) : (
                <button
                  type="button"
                  disabled={startingCheckout}
                  onClick={handleUpgradeToPremium}
                  className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {startingCheckout ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Redirecting to Stripe...
                    </>
                  ) : (
                    'Upgrade to Premium'
                  )}
                </button>
              )}
            </div>
          </div>

          {transactions.length > 0 && (
            <div className="max-w-4xl rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] overflow-x-auto shadow-sm">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800">
                <h2 className="font-display text-lg font-bold uppercase text-[#1B1918] dark:text-white">
                  Billing &amp; Payment History
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase text-stone-500 dark:text-stone-400">
                  <tr>
                    <th className="py-3 px-5">Plan</th>
                    <th className="py-3 px-5">Method</th>
                    <th className="py-3 px-5">Session</th>
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800/60">
                  {transactions.map((txn) => (
                    <tr key={txn.id}>
                      <td className="py-3 px-5 capitalize font-medium text-[#1B1918] dark:text-white">
                        {txn.plan}
                      </td>
                      <td className="py-3 px-5 text-xs font-semibold text-stone-700 dark:text-stone-300">
                        {txn.paymentMethod === 'nagad'
                          ? 'Nagad'
                          : txn.paymentMethod === 'rocket'
                          ? 'Rocket'
                          : txn.paymentMethod === 'bkash'
                          ? 'bKash'
                          : 'Stripe'}
                        {txn.paymentAccount ? ` (${txn.paymentAccount})` : ''}
                      </td>
                      <td className="py-3 px-5 font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                        {txn.stripeSessionId}
                      </td>
                      <td className="py-3 px-5 font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                        {new Date(txn.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-5 text-right font-mono-tabular font-semibold text-[#EA6428]">
                        ৳{txn.amount.toLocaleString()} {txn.currency}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold capitalize bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/50">
                          {txn.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && <ProfileSettingsPanel />}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveEdit}
            className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase text-[#1B1918] dark:text-white">
                Edit Menu Item
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-stone-500 dark:text-stone-400 hover:text-[#1B1918] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500 dark:text-stone-400 mb-1">
                Item Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-stone-500 dark:text-stone-400 mb-1">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as PizzaCategory)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE]"
                >
                  {PIZZA_CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-stone-500 dark:text-stone-400 mb-1">
                  Price (৳ BDT)
                </label>
                <input
                  type="number"
                  required
                  min="100"
                  step="10"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] font-mono-tabular"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500 dark:text-stone-400 mb-1">
                Location
              </label>
              <input
                type="text"
                required
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500 dark:text-stone-400 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE]"
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="flex-1 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold uppercase text-stone-700 dark:text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="flex-1 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteItem)}
        title="Delete Menu Item?"
        description={
          confirmDeleteItem
            ? `Permanently delete "${confirmDeleteItem.itemName}" from your kitchen catalog? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Item"
        cancelLabel="Keep Item"
        loading={Boolean(confirmDeleteItem && busyId === confirmDeleteItem.id)}
        onCancel={() => setConfirmDeleteItem(null)}
        onConfirm={() => (confirmDeleteItem ? handleDeleteItem(confirmDeleteItem.id) : undefined)}
      />

      <ConfirmDialog
        open={Boolean(confirmRejectOrder)}
        title="Reject Customer Order?"
        description={
          confirmRejectOrder
            ? `Reject order for "${confirmRejectOrder.itemName}" requested by ${confirmRejectOrder.customerName} for ${confirmRejectOrder.deliveryDate}?`
            : ''
        }
        confirmLabel="Yes, Reject Order"
        cancelLabel="Cancel"
        loading={Boolean(confirmRejectOrder && busyId === confirmRejectOrder.id)}
        onCancel={() => setConfirmRejectOrder(null)}
        onConfirm={() =>
          confirmRejectOrder ? handleOrderDecision(confirmRejectOrder.id, 'rejected') : undefined
        }
      />
    </DashboardLayout>
  );
}
