import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  Heart,
  Loader2,
  Lock,
  MapPin,
  Smartphone,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveDialPizzaImage } from '../data/seedData';
import { MenuItem, OrderPaymentMethod, Review } from '../types/pizzahub';

const DEMO_BANK_CARDS = [
  {
    id: 'visa' as const,
    network: 'VISA',
    bank: 'BRAC Bank Visa',
    masked: '4532 •••• •••• 4242',
    last4: '4242',
    expiry: '08/28',
    bgClass: 'from-[#16224E] via-[#1B3A7A] to-[#0E5A9E]',
  },
  {
    id: 'mastercard' as const,
    network: 'MASTERCARD',
    bank: 'City Bank Mastercard',
    masked: '5412 •••• •••• 8819',
    last4: '8819',
    expiry: '11/29',
    bgClass: 'from-[#1E1A18] via-[#4A2016] to-[#B8431B]',
  },
  {
    id: 'amex' as const,
    network: 'AMEX',
    bank: 'Eastern Bank Amex',
    masked: '3782 •••••• •4001',
    last4: '4001',
    expiry: '05/28',
    bgClass: 'from-[#0D3B3E] via-[#125C62] to-[#1D8088]',
  },
] as const;

export function ItemDetailsPage({ itemId }: { itemId: string }) {
  const {
    menuItems,
    currentUser,
    authReady,
    apiFetch,
    navigate,
    placeOrder,
    reviews,
    addReview,
    favorites,
    toggleFavorite,
    addToast,
  } = useApp();

  const cachedItem = menuItems.find((m) => m.id === itemId) ?? null;
  const [item, setItem] = useState<MenuItem | null>(cachedItem);
  const [itemReviews, setItemReviews] = useState<Review[]>(() =>
    reviews.filter((r) => r.itemId === itemId)
  );
  const [loadingItem, setLoadingItem] = useState(!cachedItem);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentCategory, setPaymentCategory] = useState<'wallet' | 'card'>('wallet');
  const [orderPaymentMethod, setOrderPaymentMethod] = useState<OrderPaymentMethod>('bkash');
  const [selectedCardId, setSelectedCardId] = useState<'visa' | 'mastercard' | 'amex'>('visa');
  const [walletAccount, setWalletAccount] = useState('01711000000');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Redirect to Sign In if logged out once session check completes
  useEffect(() => {
    if (authReady && !currentUser) {
      addToast({
        type: 'info',
        title: 'Authentication required',
        description: 'Please sign in to view item details and place orders.',
      });
      navigate(`/signin?redirect=${encodeURIComponent(`/menu/${itemId}`)}`, { replace: true });
    }
  }, [authReady, currentUser, itemId, navigate, addToast]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    apiFetch<{ item?: MenuItem; reviews?: Review[] }>(`/api/menu/${encodeURIComponent(itemId)}`).then(
      (res) => {
        if (!active) return;
        if (res.ok && res.data?.item) {
          setItem(res.data.item);
          setItemReviews(res.data.reviews ?? []);
        }
        setLoadingItem(false);
      }
    );
    return () => {
      active = false;
    };
  }, [currentUser, itemId, apiFetch]);

  if (!authReady) {
    return (
      <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#EA6428]" />
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  if (loadingItem && !item) {
    return (
      <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[70vh] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-stone-600 dark:text-stone-400">
          <Loader2 className="w-5 h-5 animate-spin text-[#EA6428]" />
          Loading menu item...
        </div>
      </div>
    );
  }

  // Invalid or non-approved item handling
  if (!item || (item.status !== 'approved' && currentUser.role === 'customer')) {
    return (
      <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-8 text-center space-y-4 shadow-md">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
            Menu Item Unavailable
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            This pizza item could not be found or is no longer active on the public menu.
          </p>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
          >
            Back to Browse Menu
          </button>
        </div>
      </div>
    );
  }

  const avgRating =
    itemReviews.length > 0
      ? (itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length).toFixed(1)
      : '4.8';
  const isFav = favorites.includes(item.id);
  const isOwnVendorItem = currentUser.id === item.vendorId;
  const canOrder = currentUser.role === 'customer' && item.status === 'approved' && !isOwnVendorItem;

  const handleOpenCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!canOrder) {
      setFormError(
        currentUser.role !== 'customer'
          ? 'Only customer accounts can place orders.'
          : 'This item cannot be ordered.'
      );
      return;
    }
    if (!deliveryDate) {
      setFormError('Please select a delivery date.');
      return;
    }
    if (!deliveryAddress.trim()) {
      setFormError('Please enter your delivery street address and city.');
      return;
    }
    setShowCheckoutModal(true);
  };

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;

    let finalMethod: OrderPaymentMethod = orderPaymentMethod;
    let finalAccount = '';

    if (paymentCategory === 'card') {
      const card =
        DEMO_BANK_CARDS.find((c) => c.id === selectedCardId) ?? DEMO_BANK_CARDS[0];
      finalMethod = card.id;
      finalAccount = `${card.bank} •••• ${card.last4}`;
    } else {
      const walletMethod =
        orderPaymentMethod === 'nagad' || orderPaymentMethod === 'rocket'
          ? orderPaymentMethod
          : 'bkash';
      finalMethod = walletMethod;
      const clean = walletAccount.replace(/\s+/g, '');
      const valid =
        walletMethod === 'rocket'
          ? /^01[3-9]\d{8,9}$/.test(clean)
          : /^01[3-9]\d{8}$/.test(clean);
      if (!valid) {
        addToast({
          type: 'error',
          title: 'Invalid wallet number',
          description:
            walletMethod === 'rocket'
              ? 'Enter a valid 11 or 12-digit Rocket number (01XXXXXXXXX).'
              : `Enter a valid 11-digit ${
                  walletMethod === 'bkash' ? 'bKash' : 'Nagad'
                } number (01XXXXXXXXX).`,
        });
        return;
      }
      finalAccount = clean;
    }

    setIsSubmitting(true);
    const res = await placeOrder({
      itemId: item.id,
      deliveryDate,
      deliveryAddress,
      message,
      paymentMethod: finalMethod,
      paymentAccount: finalAccount,
    });
    setIsSubmitting(false);
    setShowCheckoutModal(false);
    if (!res.ok) {
      setFormError(res.error || 'Could not place order.');
      addToast({ type: 'error', title: 'Order failed', description: res.error });
      return;
    }
    navigate('/customer/dashboard');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addReview(item.id, reviewRating, reviewComment);
    if (!res.ok) {
      addToast({ type: 'error', title: 'Review error', description: res.error });
      return;
    }
    setReviewComment('');
    const refreshed = await apiFetch<{ reviews?: Review[] }>(`/api/menu/${encodeURIComponent(item.id)}`);
    if (refreshed.ok && refreshed.data?.reviews) {
      setItemReviews(refreshed.data.reviews);
    }
  };

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-screen py-10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Back Breadcrumb */}
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-[#EA6428] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Browse Menu
        </button>

        {/* Main 2-Column Product Showcase & Contiguous Order Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Multi-Image Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800/80 bg-stone-200 dark:bg-[#221D1A] shadow-sm">
              <img
                src={
                  selectedImageIdx === 0
                    ? resolveDialPizzaImage(item)
                    : item.images[selectedImageIdx] || resolveDialPizzaImage(item)
                }
                alt={item.itemName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                aria-label="Toggle wishlist"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 dark:bg-[#120F0D]/90 border border-stone-200 dark:border-stone-700 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFav ? 'fill-[#EA6428] text-[#EA6428]' : 'text-stone-700 dark:text-stone-200'
                  }`}
                />
              </button>
            </div>

            {item.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {item.images.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-24 aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                      idx === selectedImageIdx
                        ? 'border-[#EA6428]'
                        : 'border-stone-200 dark:border-stone-800 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={idx === 0 ? resolveDialPizzaImage(item) : imgUrl}
                      alt={`${item.itemName} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Description & Details */}
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 space-y-4 shadow-sm">
              <h2 className="font-display text-xl font-bold uppercase text-[#1B1918] dark:text-white">
                Craft &amp; Ingredients
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {item.description}
              </p>
              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-stone-200 dark:border-stone-800/80 text-xs">
                <div>
                  <span className="text-stone-500 dark:text-stone-400 block">Prep Time</span>
                  <span className="font-semibold text-[#1B1918] dark:text-white inline-flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#EA6428]" />
                    {item.prepTime || '20 mins'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400 block">Energy</span>
                  <span className="font-semibold text-[#1B1918] dark:text-white inline-flex items-center gap-1 mt-0.5">
                    <Flame className="w-3.5 h-3.5 text-[#EA6428]" />
                    {item.calories || '800 kcal'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400 block">Rating</span>
                  <span className="font-semibold font-mono-tabular text-[#1B1918] dark:text-white inline-flex items-center gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-[#EA6428] text-[#EA6428]" />
                    {avgRating} ({itemReviews.length})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase / Order Module */}
          <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-7 space-y-5 lg:sticky lg:top-24 shadow-sm">
            <div className="space-y-2 border-b border-stone-200 dark:border-stone-800/80 pb-4">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-semibold text-[#EA6428]">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.location}</span>
              </div>
              <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-[#1B1918] dark:text-white">
                {item.itemName}
              </h1>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
                  <Store className="w-4 h-4 text-stone-400" />
                  <span className="font-medium">{item.vendorName}</span>
                </div>
                <span className="font-mono-tabular text-2xl font-bold text-[#EA6428]">
                  ৳{item.price.toFixed(0)}
                </span>
              </div>
            </div>

            {/* Order Form */}
            {currentUser.role !== 'customer' ? (
              <div className="rounded-xl border border-amber-300 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  {isOwnVendorItem
                    ? 'You cannot order your own menu item'
                    : 'Ordering is reserved for customer accounts'}
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Log in with a customer account to place delivery orders.
                </p>
              </div>
            ) : (
              <form onSubmit={handleOpenCheckout} className="space-y-4">
                <div>
                  <label
                    htmlFor="delivery-date"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5"
                  >
                    Delivery Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="delivery-date"
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="delivery-address"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5"
                  >
                    Delivery Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-3 pointer-events-none" />
                    <input
                      id="delivery-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House, road, sector/area, Dhaka or Chattogram..."
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="special-instructions"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5"
                  >
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    id="special-instructions"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Extra crispy, garlic dip on side, gate code..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-sm font-semibold uppercase tracking-wide transition-colors shadow-sm"
                >
                  Place Order · ৳{item.price.toFixed(0)}
                </button>
                <p className="text-[11px] text-center text-stone-500 dark:text-stone-400">
                  Order starts as Pending until {item.vendorName} confirms. You can cancel any
                  pending order from your dashboard.
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Customer Reviews & Ratings */}
        <section className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
                Customer Reviews
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Verified feedback from PizzaHub diners
              </p>
            </div>
            <span className="font-mono-tabular text-sm font-semibold text-[#1B1918] dark:text-white flex items-center gap-1.5">
              <Star className="w-4 h-4 fill-[#EA6428] text-[#EA6428]" />
              {avgRating} / 5.0
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-3">
              {itemReviews.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  No written reviews for this item yet. Be the first to review!
                </p>
              ) : (
                itemReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D]/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1B1918] dark:text-white">
                        {rev.userName}
                      </span>
                      <span className="flex items-center gap-1 font-mono-tabular text-[#EA6428] font-semibold">
                        <Star className="w-3.5 h-3.5 fill-[#EA6428]" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-stone-700 dark:text-stone-300">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            {currentUser.role === 'customer' && (
              <form
                onSubmit={handleReviewSubmit}
                className="lg:col-span-5 p-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D]/60 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#1B1918] dark:text-white">
                  Write a Review
                </h3>
                <div>
                  <label className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setReviewRating(num)}
                        aria-label={`Rate ${num} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            num <= reviewRating
                              ? 'fill-[#EA6428] text-[#EA6428]'
                              : 'text-stone-300 dark:text-stone-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share crust, sauce, and delivery experience..."
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-800 bg-white dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* Order Confirmation Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-lg w-full my-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold uppercase text-[#1B1918] dark:text-white">
                  Confirm Pizza Order
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Demo Checkout — Mobile Wallets &amp; Banking Cards
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="p-1 text-stone-500 dark:text-stone-400 hover:text-[#1B1918] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F6F3EC] dark:bg-[#120F0D] border border-stone-200 dark:border-stone-800">
              <img
                src={item.images[0]}
                alt={item.itemName}
                referrerPolicy="no-referrer"
                className="w-16 h-12 rounded-lg object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#1B1918] dark:text-white truncate">
                  {item.itemName}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                  {item.vendorName} · Delivery {deliveryDate}
                </p>
              </div>
              <span className="font-mono-tabular font-bold text-[#EA6428]">
                ৳{item.price.toFixed(0)}
              </span>
            </div>

            <div className="rounded-xl bg-[#F6F3EC] dark:bg-[#120F0D] border border-stone-200 dark:border-stone-800 text-[#1B1918] dark:text-white p-4 space-y-3.5">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {paymentCategory === 'card' ? (
                    <CreditCard className="w-4 h-4 text-[#EA6428]" />
                  ) : (
                    <Smartphone className="w-4 h-4 text-[#EA6428]" />
                  )}
                  Payment Option (Demo Showcase)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  No Real Charge
                </span>
              </div>

              {/* Payment Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white dark:bg-[#191513] border border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentCategory('wallet');
                    if (
                      orderPaymentMethod !== 'bkash' &&
                      orderPaymentMethod !== 'nagad' &&
                      orderPaymentMethod !== 'rocket'
                    ) {
                      setOrderPaymentMethod('bkash');
                    }
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    paymentCategory === 'wallet'
                      ? 'bg-[#EA6428] text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1B1918] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Mobile Wallet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentCategory('card');
                    setOrderPaymentMethod(selectedCardId);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    paymentCategory === 'card'
                      ? 'bg-[#EA6428] text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:text-[#1B1918] dark:hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Bank Cards (Demo)
                </button>
              </div>

              {paymentCategory === 'wallet' ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'bkash', label: 'bKash', activeCls: 'bg-[#E2136E] border-[#E2136E] text-white' },
                        { id: 'nagad', label: 'Nagad', activeCls: 'bg-[#F15A22] border-[#F15A22] text-white' },
                        { id: 'rocket', label: 'Rocket', activeCls: 'bg-[#8C3494] border-[#8C3494] text-white' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setOrderPaymentMethod(m.id)}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors ${
                          orderPaymentMethod === m.id
                            ? m.activeCls
                            : 'bg-white dark:bg-[#191513] border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-[#EA6428]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
                      {orderPaymentMethod === 'nagad'
                        ? 'Nagad'
                        : orderPaymentMethod === 'rocket'
                        ? 'Rocket'
                        : 'bKash'}{' '}
                      Account Number (Demo)
                    </label>
                    <input
                      type="tel"
                      value={walletAccount}
                      onChange={(e) => setWalletAccount(e.target.value)}
                      placeholder={orderPaymentMethod === 'rocket' ? '017XXXXXXXXX' : '017XXXXXXXX'}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#191513] text-xs font-mono-tabular text-[#1B1918] dark:text-white focus:outline-none focus:border-[#EA6428]"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Select a demo banking card for preview checkout:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {DEMO_BANK_CARDS.map((card) => {
                      const active = selectedCardId === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            setSelectedCardId(card.id);
                            setOrderPaymentMethod(card.id);
                          }}
                          className={`relative rounded-xl p-3 text-left text-white bg-gradient-to-br ${
                            card.bgClass
                          } transition-all border-2 ${
                            active
                              ? 'border-[#EA6428] ring-2 ring-[#EA6428]/40 scale-[1.02] shadow-lg'
                              : 'border-transparent opacity-80 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <span className="w-6 h-4 rounded-sm bg-amber-300/90 border border-amber-200/70 inline-block" />
                            <span className="font-display text-[11px] font-bold tracking-wider">
                              {card.network}
                            </span>
                          </div>
                          <p className="font-mono-tabular text-[11px] tracking-wider text-white/95 truncate">
                            {card.masked}
                          </p>
                          <div className="flex items-center justify-between mt-2 text-[10px] text-white/80">
                            <span className="truncate pr-1 font-medium">{card.bank}</span>
                            <span className="font-mono-tabular shrink-0">{card.expiry}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center justify-between pt-0.5">
                    <span>
                      Cardholder: <strong className="text-[#1B1918] dark:text-stone-200">{currentUser.name}</strong>
                    </span>
                    <span className="font-mono-tabular text-[#EA6428] font-semibold">
                      {DEMO_BANK_CARDS.find((c) => c.id === selectedCardId)?.bank} · Demo
                    </span>
                  </p>
                </div>
              )}

              <p className="font-mono-tabular text-xs tracking-wide text-stone-600 dark:text-stone-300 pt-1 border-t border-stone-200 dark:border-stone-800/70">
                DELIVER TO: {deliveryAddress}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="flex-1 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300 hover:border-stone-500"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmOrder}
                className="flex-1 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Submitting...' : `Confirm · ৳${item.price.toFixed(0)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
