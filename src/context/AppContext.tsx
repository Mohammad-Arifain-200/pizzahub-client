import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  MenuItem,
  MenuItemStatus,
  Order,
  OrderPaymentMethod,
  PizzaCategory,
  Review,
  ToastMessage,
  Transaction,
  User,
  UserRole,
} from '../types/pizzahub';

const THEME_STORAGE_KEY = 'pizzahub_theme_v1';
const AUTH_TOKEN_STORAGE_KEY = 'pizzahub_auth_token_v1';
const MENU_CACHE_KEY = 'pizzahub_menu_cache_v1';
const REVIEWS_CACHE_KEY = 'pizzahub_reviews_cache_v1';

function loadInitialTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadStoredAuthToken(): string | null {
  try {
    const val = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

function loadCachedJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function persistAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browsers
  }
}

export interface ApiResult<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface AppContextValue {
  // Routing
  currentPath: string;
  queryString: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  // Auth Bootstrap
  authReady: boolean;
  // Data
  users: User[];
  menuItems: MenuItem[];
  orders: Order[];
  transactions: Transaction[];
  reviews: Review[];
  currentUser: User | null;
  favorites: string[];
  // Toasts
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Authenticated API Fetcher
  apiFetch: <T = unknown>(
    url: string,
    options?: RequestInit
  ) => Promise<{ ok: boolean; status: number; data: T | null; error?: string }>;
  // Auth Actions
  signIn: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  signUp: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'vendor';
    businessName?: string;
    image?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: User }>;
  signInWithGoogle: (
    role?: 'customer' | 'vendor',
    idToken?: string
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  completeGoogleOAuthCode: (
    code: string
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  claimAdmin: (payload: {
    email?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; user?: User }>;
  signOut: () => Promise<void>;
  updateProfile: (payload: {
    name: string;
    image?: string;
    businessName?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  // Image Upload (ImgBB proxy)
  uploadImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  // Menu Actions
  refreshPublicMenu: () => Promise<void>;
  refreshRoleData: (userOverride?: User | null) => Promise<void>;
  addMenuItem: (payload: {
    itemName: string;
    category: PizzaCategory;
    description: string;
    price: number;
    location: string;
    images: string[];
  }) => Promise<{ ok: boolean; error?: string; item?: MenuItem }>;
  updateMenuItem: (
    itemId: string,
    payload: Partial<
      Pick<MenuItem, 'itemName' | 'category' | 'description' | 'price' | 'location' | 'images'>
    >
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteMenuItem: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleMenuItemAvailability: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  moderateMenuItem: (
    itemId: string,
    status: MenuItemStatus
  ) => Promise<{ ok: boolean; error?: string }>;
  // Order Actions
  placeOrder: (payload: {
    itemId: string;
    deliveryDate: string;
    deliveryAddress: string;
    message: string;
    paymentMethod?: OrderPaymentMethod;
    paymentAccount?: string;
  }) => Promise<{ ok: boolean; error?: string; order?: Order }>;
  cancelOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  respondToOrder: (
    orderId: string,
    decision: 'accepted' | 'rejected'
  ) => Promise<{ ok: boolean; error?: string }>;
  // Admin Actions
  toggleBlockUser: (userId: string) => Promise<{ ok: boolean; error?: string }>;
  // Subscription
  createCheckoutSession: () => Promise<{ ok: boolean; error?: string; url?: string }>;
  verifyStripeSession: (sessionId: string) => Promise<{
    ok: boolean;
    pendingWebhook?: boolean;
    error?: string;
    transaction?: Transaction;
  }>;
  // Favorites & Reviews
  toggleFavorite: (itemId: string) => Promise<void>;
  addReview: (
    itemId: string,
    rating: number,
    comment: string
  ) => Promise<{ ok: boolean; error?: string }>;
  // Utility
  getDashboardPathForRole: (role: UserRole) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => loadCachedJson(MENU_CACHE_KEY, []));
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [reviews, setReviews] = useState<Review[]>(() => loadCachedJson(REVIEWS_CACHE_KEY, []));
  const [favorites, setFavorites] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  // Persisted JWT fallback alongside HttpOnly cookie for cross-origin reloads
  const authTokenRef = useRef<string | null>(loadStoredAuthToken());
  const setAuthToken = useCallback((token: string | null) => {
    authTokenRef.current = token;
    persistAuthToken(token);
  }, []);
  const currentUserRef = useRef<User | null>(null);
  currentUserRef.current = currentUser;
  const publicMenuPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const handlePopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const url = new URL(to, window.location.origin);
    if (options?.replace) {
      window.history.replaceState({}, '', url.pathname + url.search);
    } else {
      window.history.pushState({}, '', url.pathname + url.search);
    }
    setLocationState({
      pathname: url.pathname,
      search: url.search,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}) => {
      const apiBase = (
        (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
        (import.meta.env.VITE_API_URL as string | undefined) ||
        ''
      )
        .trim()
        .replace(/\/+$/, '');
      const targetUrl = url.startsWith('/api') && apiBase ? `${apiBase}${url}` : url;

      const headers = new Headers(options.headers || {});
      headers.set('X-Requested-With', 'PizzaHub');
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (authTokenRef.current && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${authTokenRef.current}`);
      }

      try {
        const res = await fetch(targetUrl, {
          ...options,
          headers,
          credentials: 'include',
        });
        let parsed: (T & { error?: string }) | null = null;
        let jsonParseFailed = false;
        const text = await res.text();
        if (text) {
          try {
            parsed = JSON.parse(text) as T & { error?: string };
          } catch {
            parsed = null;
            jsonParseFailed = true;
          }
        }
        const isAuthMutation =
          url.startsWith('/api/auth/login') ||
          url.startsWith('/api/auth/register') ||
          url.startsWith('/api/auth/google') ||
          url.startsWith('/api/auth/claim-admin');
        if (res.status === 401 && !isAuthMutation && (currentUserRef.current || authTokenRef.current)) {
          setAuthToken(null);
          setCurrentUser(null);
          setFavorites([]);
          setOrders([]);
          setUsers([]);
          setTransactions([]);
          setMenuItems((prev) => prev.filter((m) => m.status === 'approved'));
        }
        if (res.ok && jsonParseFailed) {
          return {
            ok: false,
            status: res.status,
            data: null,
            error:
              'Server returned HTML instead of API JSON. Check VITE_API_BASE_URL and server status.',
          };
        }
        return {
          ok: res.ok,
          status: res.status,
          data: parsed,
          error: !res.ok ? parsed?.error || `Request failed (${res.status})` : undefined,
        };
      } catch {
        return {
          ok: false,
          status: 0,
          data: null,
          error: 'Network error. Please check your connection.',
        };
      }
    },
    []
  );

  const refreshPublicMenu = useCallback(async () => {
    if (publicMenuPromiseRef.current) return publicMenuPromiseRef.current;

    publicMenuPromiseRef.current = (async () => {
      let [menuRes, revRes] = await Promise.all([
        apiFetch<{ items?: MenuItem[] }>('/api/menu?limit=100'),
        apiFetch<{ reviews?: Review[] }>('/api/menu/reviews'),
      ]);
      if (!menuRes.ok) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        menuRes = await apiFetch<{ items?: MenuItem[] }>('/api/menu?limit=100');
      }
      if (menuRes.ok && menuRes.data?.items) {
        const items = menuRes.data.items;
        try {
          localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(items));
        } catch {}
        setMenuItems((prev) => {
          const nonApprovedMine = prev.filter((p) => p.status !== 'approved');
          const approvedIds = new Set(items.map((i) => i.id));
          const kept = nonApprovedMine.filter((p) => !approvedIds.has(p.id));
          return [...items, ...kept];
        });
      }
      if (revRes.ok && revRes.data?.reviews) {
        try {
          localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(revRes.data.reviews));
        } catch {}
        setReviews(revRes.data.reviews);
      }
    })().finally(() => {
      publicMenuPromiseRef.current = null;
    });

    return publicMenuPromiseRef.current;
  }, [apiFetch]);

  const refreshRoleData = useCallback(
    async (userOverride?: User | null) => {
      const activeUser =
        userOverride !== undefined ? userOverride : currentUserRef.current;
      if (!activeUser) {
        setOrders([]);
        setUsers([]);
        setTransactions([]);
        return;
      }

      if (activeUser.role === 'customer') {
        const res = await apiFetch<{ orders?: Order[] }>('/api/orders/my');
        if (res.ok && res.data?.orders) {
          setOrders(res.data.orders);
        }
      } else if (activeUser.role === 'vendor') {
        const [menuRes, orderRes, txnRes] = await Promise.all([
          apiFetch<{ items?: MenuItem[] }>('/api/vendor/menu'),
          apiFetch<{ orders?: Order[] }>('/api/vendor/orders'),
          apiFetch<{ transactions?: Transaction[] }>('/api/transactions'),
        ]);
        if (menuRes.ok && menuRes.data?.items) {
          const myItems = menuRes.data.items;
          setMenuItems((prev) => {
            const approvedOthers = prev.filter(
              (m) => m.vendorId !== activeUser.id && m.status === 'approved'
            );
            return [...myItems, ...approvedOthers];
          });
        }
        if (orderRes.ok && orderRes.data?.orders) {
          setOrders(orderRes.data.orders);
        }
        if (txnRes.ok && txnRes.data?.transactions) {
          setTransactions(txnRes.data.transactions);
        }
      } else if (activeUser.role === 'admin') {
        const [usersRes, menuRes, txnRes] = await Promise.all([
          apiFetch<{ users?: User[] }>('/api/admin/users'),
          apiFetch<{ items?: MenuItem[] }>('/api/admin/menu'),
          apiFetch<{ transactions?: Transaction[] }>('/api/admin/transactions'),
        ]);
        if (usersRes.ok && usersRes.data?.users) {
          setUsers(usersRes.data.users);
        }
        if (menuRes.ok && menuRes.data?.items) {
          setMenuItems(menuRes.data.items);
        }
        if (txnRes.ok && txnRes.data?.transactions) {
          setTransactions(txnRes.data.transactions);
        }
      }
    },
    [apiFetch]
  );

  // Initial hydration: public menu + OAuth fallback code exchange / session restoration
  useEffect(() => {
    let mounted = true;
    async function init() {
      await refreshPublicMenu();

      const searchParams = new URLSearchParams(window.location.search);
      const oauthCode = searchParams.get('oauth_code');
      const oauthError = searchParams.get('oauth_error');

      if (oauthError) {
        searchParams.delete('oauth_error');
        const nextQuery = searchParams.toString();
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`
        );
        addToast({
          type: 'error',
          title: 'Google Sign-In failed',
          description: oauthError,
        });
      }

      if (oauthCode) {
        searchParams.delete('oauth_code');
        const nextQuery = searchParams.toString();
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`
        );
        const exchangeRes = await apiFetch<{
          user?: User;
          token?: string;
          favorites?: string[];
        }>('/api/auth/google/exchange', {
          method: 'POST',
          body: JSON.stringify({ code: oauthCode }),
        });
        if (!mounted) return;
        if (exchangeRes.ok && exchangeRes.data?.user) {
          if (exchangeRes.data.token) setAuthToken(exchangeRes.data.token);
          setCurrentUser(exchangeRes.data.user);
          setFavorites(exchangeRes.data.favorites ?? []);
          await refreshRoleData(exchangeRes.data.user);
          addToast({
            type: 'success',
            title: 'Google Sign-In verified',
            description: `Signed in as ${exchangeRes.data.user.name}.`,
          });
          if (mounted) {
            setAuthReady(true);
            const target =
              exchangeRes.data.user.role === 'admin'
                ? '/admin/dashboard'
                : exchangeRes.data.user.role === 'vendor'
                ? '/vendor/dashboard'
                : '/customer/dashboard';
            navigate(target);
          }
          return;
        }
      }

      const meRes = await apiFetch<{ user?: User; favorites?: string[] }>('/api/auth/me');
      if (!mounted) return;
      if (meRes.ok && meRes.data?.user) {
        setCurrentUser(meRes.data.user);
        setFavorites(meRes.data.favorites ?? []);
        await refreshRoleData(meRes.data.user);
      }
      if (mounted) setAuthReady(true);
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const getDashboardPathForRole = useCallback((role: UserRole) => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'vendor') return '/vendor/dashboard';
    return '/customer/dashboard';
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ user?: User; token?: string; favorites?: string[] }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }
      );
      if (!res.ok || !res.data?.user) {
        const errMsg = res.error || 'Invalid email or password.';
        addToast({
          type: 'error',
          title: 'Login failed',
          description: errMsg,
        });
        return { ok: false, error: errMsg };
      }
      if (res.data.token) setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setFavorites(res.data.favorites ?? []);
      await refreshRoleData(res.data.user);
      addToast({
        type: 'success',
        title: `Welcome back, ${res.data.user.name}`,
        description: `Signed in as ${
          res.data.user.role.charAt(0).toUpperCase() + res.data.user.role.slice(1)
        }.`,
      });
      return { ok: true, user: res.data.user };
    },
    [apiFetch, refreshRoleData, addToast]
  );

  const signUp = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: 'customer' | 'vendor';
      businessName?: string;
      image?: string;
    }) => {
      const res = await apiFetch<{ user?: User; token?: string; favorites?: string[] }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok || !res.data?.user) {
        const errMsg = res.error || 'Could not create account.';
        addToast({
          type: 'error',
          title: 'Registration failed',
          description: errMsg,
        });
        return { ok: false, error: errMsg };
      }
      if (res.data.token) setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setFavorites(res.data.favorites ?? []);
      await refreshRoleData(res.data.user);
      addToast({
        type: 'success',
        title: 'Account created',
        description: `Welcome to PizzaHub, ${res.data.user.name}!`,
      });
      return { ok: true, user: res.data.user };
    },
    [apiFetch, refreshRoleData, addToast]
  );

  const signInWithGoogle = useCallback(
    async (role: 'customer' | 'vendor' = 'customer', idToken?: string) => {
      const res = await apiFetch<{ user?: User; token?: string; favorites?: string[] }>(
        '/api/auth/google',
        {
          method: 'POST',
          body: JSON.stringify({ role, idToken }),
        }
      );
      if (!res.ok || !res.data?.user) {
        return { ok: false, error: res.error || 'Google Sign-In failed.' };
      }
      if (res.data.token) setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setFavorites(res.data.favorites ?? []);
      await refreshRoleData(res.data.user);
      addToast({
        type: 'success',
        title: 'Google Sign-In verified',
        description: `Signed in as ${res.data.user.name} (${res.data.user.role}).`,
      });
      return { ok: true, user: res.data.user };
    },
    [apiFetch, refreshRoleData, addToast]
  );

  const completeGoogleOAuthCode = useCallback(
    async (code: string) => {
      const res = await apiFetch<{ user?: User; token?: string; favorites?: string[] }>(
        '/api/auth/google/exchange',
        {
          method: 'POST',
          body: JSON.stringify({ code }),
        }
      );
      if (!res.ok || !res.data?.user) {
        return { ok: false, error: res.error || 'Could not complete Google Sign-In.' };
      }
      if (res.data.token) setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setFavorites(res.data.favorites ?? []);
      await refreshRoleData(res.data.user);
      addToast({
        type: 'success',
        title: 'Google Sign-In verified',
        description: `Signed in as ${res.data.user.name} (${res.data.user.role}).`,
      });
      return { ok: true, user: res.data.user };
    },
    [apiFetch, refreshRoleData, addToast]
  );

  const claimAdmin = useCallback(
    async (payload: { email?: string; password: string }) => {
      const res = await apiFetch<{ user?: User; token?: string; favorites?: string[] }>(
        '/api/auth/claim-admin',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok || !res.data?.user) {
        return { ok: false, error: res.error || 'Could not claim admin access.' };
      }
      if (res.data.token) setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setFavorites(res.data.favorites ?? []);
      await refreshRoleData(res.data.user);
      addToast({
        type: 'success',
        title: 'Admin access initialized',
        description: 'Signed in as Platform Administrator.',
      });
      return { ok: true, user: res.data.user };
    },
    [apiFetch, refreshRoleData, addToast]
  );

  const signOut = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
    setCurrentUser(null);
    setFavorites([]);
    setOrders([]);
    setUsers([]);
    setTransactions([]);
    setMenuItems((prev) => prev.filter((m) => m.status === 'approved'));
    await refreshPublicMenu();
    addToast({
      type: 'info',
      title: 'Signed out',
      description: 'You have been logged out safely.',
    });
    navigate('/');
  }, [apiFetch, refreshPublicMenu, addToast, navigate]);

  const updateProfile = useCallback(
    async (payload: { name: string; image?: string; businessName?: string }) => {
      if (!currentUser) return { ok: false, error: 'Authentication required.' };
      const res = await apiFetch<{ user?: User }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.user) {
        return { ok: false, error: res.error || 'Failed to update profile.' };
      }
      const updated = res.data.user;
      setCurrentUser(updated);
      if (updated.role === 'vendor' && updated.businessName) {
        setMenuItems((prev) =>
          prev.map((m) =>
            m.vendorId === updated.id ? { ...m, vendorName: updated.businessName! } : m
          )
        );
      }
      addToast({
        type: 'success',
        title: 'Profile updated',
        description: 'Your changes have been saved.',
      });
      return { ok: true };
    },
    [currentUser, apiFetch, addToast]
  );

  const uploadImage = useCallback(
    async (file: File): Promise<{ ok: boolean; url?: string; error?: string }> => {
      if (file.size > 5 * 1024 * 1024) {
        return { ok: false, error: 'Image size must be 5MB or smaller.' };
      }
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Failed to read file'));
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      }).catch(() => '');

      if (!base64Data) {
        return { ok: false, error: 'Unable to read image file.' };
      }

      // If unauthenticated (e.g. Sign Up photo before registration), validate locally
      if (!currentUser) {
        return { ok: true, url: base64Data };
      }

      const res = await apiFetch<{ url?: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ imageBase64: base64Data, fileName: file.name }),
      });
      if (!res.ok || !res.data?.url) {
        return { ok: false, error: res.error || 'Image upload failed.' };
      }
      return { ok: true, url: res.data.url };
    },
    [currentUser, apiFetch]
  );

  const addMenuItem = useCallback(
    async (payload: {
      itemName: string;
      category: PizzaCategory;
      description: string;
      price: number;
      location: string;
      images: string[];
    }) => {
      const res = await apiFetch<{ item?: MenuItem }>('/api/vendor/menu', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.item) {
        return { ok: false, error: res.error || 'Could not add menu item.' };
      }
      setMenuItems((prev) => [res.data!.item!, ...prev]);
      addToast({
        type: 'success',
        title: 'Menu item submitted',
        description: 'Status is Pending until an administrator reviews and approves it.',
      });
      return { ok: true, item: res.data.item };
    },
    [apiFetch, addToast]
  );

  const updateMenuItem = useCallback(
    async (
      itemId: string,
      payload: Partial<
        Pick<MenuItem, 'itemName' | 'category' | 'description' | 'price' | 'location' | 'images'>
      >
    ) => {
      const res = await apiFetch<{ item?: MenuItem }>(`/api/vendor/menu/${encodeURIComponent(itemId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.item) {
        return { ok: false, error: res.error || 'Failed to update item.' };
      }
      setMenuItems((prev) => prev.map((m) => (m.id === itemId ? res.data!.item! : m)));
      addToast({ type: 'success', title: 'Menu item updated' });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const deleteMenuItem = useCallback(
    async (itemId: string) => {
      if (!currentUser) return { ok: false, error: 'Unauthorized.' };
      const endpoint =
        currentUser.role === 'admin'
          ? `/api/admin/menu/${encodeURIComponent(itemId)}`
          : `/api/vendor/menu/${encodeURIComponent(itemId)}`;
      const res = await apiFetch(endpoint, { method: 'DELETE' });
      if (!res.ok) {
        return { ok: false, error: res.error || 'Could not delete item.' };
      }
      setMenuItems((prev) => prev.filter((m) => m.id !== itemId));
      addToast({ type: 'info', title: 'Menu item removed' });
      return { ok: true };
    },
    [currentUser, apiFetch, addToast]
  );

  const toggleMenuItemAvailability = useCallback(
    async (itemId: string) => {
      const res = await apiFetch<{ item?: MenuItem }>(
        `/api/vendor/menu/${encodeURIComponent(itemId)}/availability`,
        { method: 'PATCH' }
      );
      if (!res.ok || !res.data?.item) {
        return { ok: false, error: res.error || 'Failed to update availability.' };
      }
      const updated = res.data.item;
      setMenuItems((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
      addToast({
        type: 'success',
        title: updated.status === 'approved' ? 'Item marked Active' : 'Item marked Inactive',
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const moderateMenuItem = useCallback(
    async (itemId: string, status: MenuItemStatus) => {
      const res = await apiFetch<{ item?: MenuItem }>(
        `/api/admin/menu/${encodeURIComponent(itemId)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      if (!res.ok || !res.data?.item) {
        return { ok: false, error: res.error || 'Moderation update failed.' };
      }
      setMenuItems((prev) => prev.map((m) => (m.id === itemId ? res.data!.item! : m)));
      addToast({
        type: 'success',
        title: `Menu item ${status}`,
        description: 'Visibility has been updated across PizzaHub.',
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const placeOrder = useCallback(
    async (payload: {
      itemId: string;
      deliveryDate: string;
      deliveryAddress: string;
      message: string;
      paymentMethod?: OrderPaymentMethod;
      paymentAccount?: string;
    }) => {
      const res = await apiFetch<{ order?: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.order) {
        return { ok: false, error: res.error || 'Could not place order.' };
      }
      const order = res.data.order;
      setOrders((prev) => [order, ...prev]);
      addToast({
        type: 'success',
        title: 'Order confirmed!',
        description: `${order.itemName} from ${order.vendorName} is now Pending vendor acceptance.`,
      });
      return { ok: true, order };
    },
    [apiFetch, addToast]
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      const res = await apiFetch<{ ok?: boolean; order?: Order }>(
        `/api/orders/${encodeURIComponent(orderId)}/cancel`,
        { method: 'PATCH' }
      );
      if (!res.ok) {
        return { ok: false, error: res.error || 'Could not cancel order.' };
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
      addToast({
        type: 'info',
        title: 'Order cancelled',
        description: `Order #${orderId} has been cancelled.`,
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const respondToOrder = useCallback(
    async (orderId: string, decision: 'accepted' | 'rejected') => {
      const res = await apiFetch<{ order?: Order }>(
        `/api/vendor/orders/${encodeURIComponent(orderId)}/respond`,
        {
          method: 'PATCH',
          body: JSON.stringify({ decision }),
        }
      );
      if (!res.ok || !res.data?.order) {
        return { ok: false, error: res.error || 'Could not update order.' };
      }
      const updated = res.data.order;
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      addToast({
        type: decision === 'accepted' ? 'success' : 'info',
        title: `Order ${decision}`,
        description: `Customer ${updated.customerName} order status updated.`,
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const toggleBlockUser = useCallback(
    async (userId: string) => {
      const res = await apiFetch<{ user?: User }>(
        `/api/admin/users/${encodeURIComponent(userId)}/block`,
        { method: 'PATCH' }
      );
      if (!res.ok || !res.data?.user) {
        return { ok: false, error: res.error || 'Could not update user access.' };
      }
      const updated = res.data.user;
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      addToast({
        type: updated.isBlocked ? 'warning' : 'success',
        title: updated.isBlocked ? `${updated.name} blocked` : `${updated.name} unblocked`,
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const createCheckoutSession = useCallback(async () => {
    const res = await apiFetch<{ url?: string }>('/api/payments/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (!res.ok || !res.data?.url) {
      return { ok: false, error: res.error || 'Could not start Stripe Checkout session.' };
    }
    return { ok: true, url: res.data.url };
  }, [apiFetch]);

  const verifyStripeSession = useCallback(
    async (sessionId: string) => {
      const res = await apiFetch<{
        verified?: boolean;
        pendingWebhook?: boolean;
        message?: string;
        transaction?: Transaction;
        user?: User;
      }>('/api/payments/verify-session', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      });
      if (res.data?.pendingWebhook) {
        return {
          ok: false,
          pendingWebhook: true,
          error:
            res.data.message ||
            'Waiting for Stripe webhook confirmation. Your Premium subscription activates once Stripe delivers the webhook.',
        };
      }
      if (!res.ok || !res.data?.verified || !res.data?.transaction) {
        return {
          ok: false,
          error: res.error || 'Payment confirmation could not be verified.',
        };
      }
      const txn = res.data.transaction;
      if (res.data.user) {
        setCurrentUser(res.data.user);
      }
      setMenuItems((prev) =>
        prev.map((m) =>
          m.vendorId === txn.vendorId ? { ...m, vendorPlan: 'premium' } : m
        )
      );
      setTransactions((prev) =>
        prev.some((t) => t.stripeSessionId === txn.stripeSessionId) ? prev : [txn, ...prev]
      );
      addToast({
        type: 'success',
        title: 'Premium Subscription Activated',
        description: 'Stripe webhook verified! You can now publish unlimited menu items.',
      });
      return { ok: true, transaction: txn };
    },
    [apiFetch, addToast]
  );

  const toggleFavorite = useCallback(
    async (itemId: string) => {
      if (!currentUser) {
        addToast({
          type: 'info',
          title: 'Sign in to save favorites',
          description: 'Create or sign into an account to save pizzas to your wishlist.',
        });
        navigate('/signin');
        return;
      }
      const res = await apiFetch<{ favorites?: string[] }>(
        `/api/menu/${encodeURIComponent(itemId)}/favorite`,
        { method: 'POST' }
      );
      if (res.ok && res.data?.favorites) {
        setFavorites(res.data.favorites);
      }
    },
    [currentUser, apiFetch, addToast, navigate]
  );

  const addReview = useCallback(
    async (itemId: string, rating: number, comment: string) => {
      const res = await apiFetch<{ review?: Review }>(
        `/api/menu/${encodeURIComponent(itemId)}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({ rating, comment }),
        }
      );
      if (!res.ok || !res.data?.review) {
        return { ok: false, error: res.error || 'Could not submit review.' };
      }
      setReviews((prev) => [res.data!.review!, ...prev]);
      addToast({
        type: 'success',
        title: 'Review published',
        description: 'Thanks for sharing your feedback!',
      });
      return { ok: true };
    },
    [apiFetch, addToast]
  );

  const value: AppContextValue = {
    currentPath: locationState.pathname,
    queryString: locationState.search,
    navigate,
    theme,
    toggleTheme,
    authReady,
    users,
    menuItems,
    orders,
    transactions,
    reviews,
    currentUser,
    favorites,
    toasts,
    addToast,
    dismissToast,
    apiFetch,
    signIn,
    signUp,
    signInWithGoogle,
    completeGoogleOAuthCode,
    claimAdmin,
    signOut,
    updateProfile,
    uploadImage,
    refreshPublicMenu,
    refreshRoleData,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    moderateMenuItem,
    placeOrder,
    cancelOrder,
    respondToOrder,
    toggleBlockUser,
    createCheckoutSession,
    verifyStripeSession,
    toggleFavorite,
    addReview,
    getDashboardPathForRole,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
