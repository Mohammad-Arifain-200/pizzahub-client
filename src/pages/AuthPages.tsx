import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PizzaHubStamp } from '../components/Navbar';

interface BootstrapStatus {
  adminClaimed: boolean;
  adminEnvConfigured: boolean;
  demoPasswordConfigured?: boolean;
  adminEmail: string;
  googleConfigured: boolean;
  googleCallbackUrl?: string;
}

type PortalKind = 'customer' | 'vendor' | 'admin';

function AuthCard({
  defaultMode,
  portal = 'customer',
}: {
  defaultMode: 'signin' | 'signup';
  portal?: PortalKind;
}) {
  const {
    signIn,
    signUp,
    completeGoogleOAuthCode,
    claimAdmin,
    uploadImage,
    apiFetch,
    navigate,
    queryString,
    getDashboardPathForRole,
    addToast,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'signup'>(
    portal === 'admin' ? 'signin' : defaultMode
  );

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Create Account fields (Customer or Vendor selection on /signup, Vendor on /vendor/register)
  const [selectedSignupRole, setSelectedSignupRole] = useState<'customer' | 'vendor'>(
    portal === 'vendor' ? 'vendor' : 'customer'
  );
  const effectiveSignupRole: 'customer' | 'vendor' =
    portal === 'vendor' ? 'vendor' : selectedSignupRole;
  const [businessName, setBusinessName] = useState('');
  const [name, setName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);

  // First-run admin claim state (only exposed on dedicated /admin/login portal when unclaimed)
  const [bootstrapStatus, setBootstrapStatus] = useState<BootstrapStatus | null>(null);
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [adminClaimEmail, setAdminClaimEmail] = useState('admin@pizzahub.bd');
  const [adminClaimPassword, setAdminClaimPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [blockedPopupUrl, setBlockedPopupUrl] = useState<string | null>(null);
  const [oauthCallbackHint, setOauthCallbackHint] = useState<string | null>(null);
  const [showOAuthHelpToggle, setShowOAuthHelpToggle] = useState(false);
  const [showOAuthHelpDrawer, setShowOAuthHelpDrawer] = useState(false);
  const [copiedCallbackUri, setCopiedCallbackUri] = useState(false);

  const loginPasswordInputRef = useRef<HTMLInputElement | null>(null);
  const popupRef = useRef<Window | null>(null);
  const popupPollRef = useRef<number | null>(null);
  const flowPollRef = useRef<number | null>(null);
  const earlyReleaseTimerRef = useRef<number | null>(null);
  const activeFlowIdRef = useRef<string | null>(null);
  const oauthOpenedAtRef = useRef<number>(0);
  const oauthHandledRef = useRef(false);

  useEffect(() => {
    setMode(portal === 'admin' ? 'signin' : defaultMode);
    if (portal === 'vendor') {
      setSelectedSignupRole('vendor');
    } else if (portal === 'customer') {
      setSelectedSignupRole('customer');
    }
  }, [defaultMode, portal]);

  useEffect(() => {
    let active = true;
    apiFetch<BootstrapStatus>('/api/auth/bootstrap-status').then((res) => {
      if (!active || !res.ok || !res.data) return;
      setBootstrapStatus(res.data);
      if (res.data.adminEmail) setAdminClaimEmail(res.data.adminEmail);
    });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const params = new URLSearchParams(queryString);
  const redirectTarget = params.get('redirect');
  const redirectTargetRef = useRef<string | null>(redirectTarget);
  redirectTargetRef.current = redirectTarget;

  const clearAllOAuthTimers = () => {
    if (popupPollRef.current !== null) {
      window.clearInterval(popupPollRef.current);
      popupPollRef.current = null;
    }
    if (flowPollRef.current !== null) {
      window.clearInterval(flowPollRef.current);
      flowPollRef.current = null;
    }
    if (earlyReleaseTimerRef.current !== null) {
      window.clearTimeout(earlyReleaseTimerRef.current);
      earlyReleaseTimerRef.current = null;
    }
  };

  const finishOAuthSuccessRef = useRef<(code: string) => Promise<void>>(async () => {});
  const finishOAuthErrorRef = useRef<(msg: string) => void>(() => {});

  finishOAuthSuccessRef.current = async (code: string) => {
    if (oauthHandledRef.current) return;
    oauthHandledRef.current = true;
    clearAllOAuthTimers();
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
    popupRef.current = null;
    setBlockedPopupUrl(null);
    setShowOAuthHelpToggle(false);
    setShowOAuthHelpDrawer(false);
    setError('');
    setSubmitting(true);
    const res = await completeGoogleOAuthCode(code);
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Could not complete Google Sign-In.');
      return;
    }
    navigate(redirectTargetRef.current || getDashboardPathForRole(res.user.role));
  };

  finishOAuthErrorRef.current = (msg: string) => {
    if (oauthHandledRef.current) return;
    oauthHandledRef.current = true;
    clearAllOAuthTimers();
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
    popupRef.current = null;
    setSubmitting(false);
    setError(msg);
    addToast({ type: 'error', title: 'Google Sign-In failed', description: msg });
  };

  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      let configuredApiOrigin = '';
      const rawApiBase =
        (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
        (import.meta.env.VITE_API_URL as string | undefined) ||
        '';
      if (rawApiBase.trim()) {
        try {
          configuredApiOrigin = new URL(rawApiBase.trim()).origin;
        } catch {
          configuredApiOrigin = '';
        }
      }

      const originAllowed =
        event.origin === window.location.origin ||
        (configuredApiOrigin !== '' && event.origin === configuredApiOrigin) ||
        /^https:\/\/ais-(dev|pre)-[^/]+\.run\.app$/i.test(event.origin) ||
        /^https:\/\/pizzahub-[a-z0-9-]+\.vercel\.app$/i.test(event.origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(event.origin);
      if (!originAllowed) return;

      const data = event.data as
        | { type?: string; code?: string; error?: string }
        | null
        | undefined;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'PIZZAHUB_OAUTH_SUCCESS' && typeof data.code === 'string') {
        await finishOAuthSuccessRef.current(data.code);
      } else if (data.type === 'PIZZAHUB_OAUTH_ERROR') {
        finishOAuthErrorRef.current(data.error || 'Google Sign-In was cancelled or failed.');
      }
    };

    window.addEventListener('message', handleOAuthMessage);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('pizzahub_oauth');
      bc.onmessage = (event: MessageEvent) => {
        const data = event.data as
          | { type?: string; code?: string; error?: string; flowId?: string }
          | null
          | undefined;
        if (!data || typeof data !== 'object') return;
        if (data.flowId && activeFlowIdRef.current && data.flowId !== activeFlowIdRef.current) {
          return;
        }
        if (data.type === 'PIZZAHUB_OAUTH_SUCCESS' && typeof data.code === 'string') {
          void finishOAuthSuccessRef.current(data.code);
        } else if (data.type === 'PIZZAHUB_OAUTH_ERROR') {
          finishOAuthErrorRef.current(data.error || 'Google Sign-In was cancelled or failed.');
        }
      };
    }

    return () => {
      window.removeEventListener('message', handleOAuthMessage);
      bc?.close();
      clearAllOAuthTimers();
    };
  }, []);

  const hasUpper = /[A-Z]/.test(signupPassword);
  const hasLower = /[a-z]/.test(signupPassword);
  const hasMinLen = signupPassword.length >= 6;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Login failed. Please check your email and password.');
      return;
    }
    navigate(redirectTarget || getDashboardPathForRole(res.user.role));
  };

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!name.trim()) {
      const msg =
        effectiveSignupRole === 'vendor'
          ? 'Owner full name is required.'
          : 'Full name is required.';
      setError(msg);
      addToast({ type: 'error', title: 'Missing name', description: msg });
      return;
    }
    if (effectiveSignupRole === 'vendor' && !businessName.trim()) {
      const msg = 'Restaurant / Business Name is required for Vendor accounts.';
      setError(msg);
      addToast({ type: 'error', title: 'Missing restaurant name', description: msg });
      return;
    }
    if (!hasMinLen || !hasUpper || !hasLower) {
      const msg =
        'Password must be at least 6 characters and contain at least one uppercase and one lowercase letter.';
      setError(msg);
      addToast({ type: 'error', title: 'Weak password', description: msg });
      return;
    }

    setSubmitting(true);
    const res = await signUp({
      name: name.trim(),
      email: signupEmail.trim(),
      password: signupPassword,
      role: effectiveSignupRole,
      businessName: effectiveSignupRole === 'vendor' ? businessName.trim() : undefined,
      image: photoUrl.trim() || undefined,
    });
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Could not create account.');
      return;
    }
    navigate(redirectTarget || getDashboardPathForRole(res.user.role));
  };

  const handleDemoFill = (demoRole: 'customer' | 'vendor' | 'admin') => {
    const demoEmails: Record<'customer' | 'vendor' | 'admin', string> = {
      customer: 'customer@pizzahub.com',
      vendor: 'vendor@pizzahub.com',
      admin: 'admin@pizzahub.com',
    };
    const labelMap: Record<'customer' | 'vendor' | 'admin', string> = {
      customer: 'Demo Customer',
      vendor: 'Demo Vendor',
      admin: 'Demo Admin',
    };
    setError('');
    setEmail(demoEmails[demoRole]);
    addToast({
      type: 'info',
      title: `${labelMap[demoRole]} selected`,
      description: bootstrapStatus?.demoPasswordConfigured
        ? `Filled ${demoEmails[demoRole]}. Enter your configured SEED_DEMO_PASSWORD to log in.`
        : `Filled ${demoEmails[demoRole]}. Set SEED_DEMO_PASSWORD in server secrets / .env to activate demo password login.`,
    });
    window.setTimeout(() => {
      loginPasswordInputRef.current?.focus();
    }, 30);
  };

  const handleAdminClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const res = await claimAdmin({
      email: adminClaimEmail,
      password: adminClaimPassword,
    });
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Could not initialize admin access.');
      return;
    }
    navigate('/admin/dashboard');
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const res = await uploadImage(file);
    setUploadingPhoto(false);
    if (!res.ok || !res.url) {
      addToast({ type: 'error', title: 'Upload failed', description: res.error });
      return;
    }
    setPhotoUrl(res.url);
  };

  const generateOAuthFlowId = () => {
    const bytes = new Uint8Array(16);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  };

  const handleGoogleAuth = async (roleChoice: 'customer' | 'vendor') => {
    if (submitting) return;
    clearAllOAuthTimers();
    setError('');
    setBlockedPopupUrl(null);
    setOauthCallbackHint(null);
    setShowOAuthHelpToggle(false);
    setShowOAuthHelpDrawer(false);
    setCopiedCallbackUri(false);
    oauthHandledRef.current = false;

    if (!bootstrapStatus?.googleConfigured) {
      const msg =
        'Google OAuth is not configured on this server. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env, or sign in with email and password.';
      setError(msg);
      addToast({ type: 'info', title: 'Google OAuth unavailable', description: msg });
      return;
    }

    const apiBase = (
      (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
      (import.meta.env.VITE_API_URL as string | undefined) ||
      ''
    )
      .trim()
      .replace(/\/+$/, '');
    const flowId = generateOAuthFlowId();
    activeFlowIdRef.current = flowId;

    const callbackUrl = apiBase
      ? `${apiBase}/api/auth/google/popup-complete?role=${roleChoice}&flow=${encodeURIComponent(flowId)}`
      : `/api/auth/google/popup-complete?role=${roleChoice}&flow=${encodeURIComponent(flowId)}`;

    const expectedRedirectUri =
      bootstrapStatus?.googleCallbackUrl ||
      `${apiBase || window.location.origin}/api/auth/better/callback/google`;

    setSubmitting(true);
    const res = await apiFetch<{ url?: string; redirect?: boolean }>(
      '/api/auth/better/sign-in/social',
      {
        method: 'POST',
        body: JSON.stringify({
          provider: 'google',
          callbackURL: callbackUrl,
          disableRedirect: true,
        }),
      }
    );

    if (!res.ok || !res.data?.url) {
      setSubmitting(false);
      setError(res.error || 'Could not initiate Google OAuth sign-in.');
      return;
    }

    const width = 520;
    const height = 660;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const popup = window.open(
      res.data.url,
      'pizzahub_google_oauth',
      `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
    );

    if (!popup) {
      setSubmitting(false);
      setBlockedPopupUrl(res.data.url);
      setError('Popup was blocked by your browser. Use the Google Sign-In link below to continue.');
      return;
    }

    popupRef.current = popup;
    oauthOpenedAtRef.current = Date.now();

    let statusTicks = 0;
    const checkFlowStatus = async (): Promise<'pending' | 'resolved'> => {
      if (oauthHandledRef.current || activeFlowIdRef.current !== flowId) return 'resolved';
      const statusRes = await apiFetch<{
        status?: 'pending' | 'success' | 'error';
        code?: string;
        error?: string;
      }>(`/api/auth/google/status?flow=${encodeURIComponent(flowId)}`);
      if (!statusRes.ok || !statusRes.data) return 'pending';
      if (statusRes.data.status === 'success' && statusRes.data.code) {
        await finishOAuthSuccessRef.current(statusRes.data.code);
        return 'resolved';
      }
      if (statusRes.data.status === 'error') {
        finishOAuthErrorRef.current(statusRes.data.error || 'Google Sign-In failed.');
        return 'resolved';
      }
      return 'pending';
    };

    flowPollRef.current = window.setInterval(() => {
      statusTicks += 1;
      if (statusTicks > 75 || oauthHandledRef.current) {
        if (flowPollRef.current !== null) {
          window.clearInterval(flowPollRef.current);
          flowPollRef.current = null;
        }
        return;
      }
      void checkFlowStatus();
    }, 1200);

    popupPollRef.current = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        if (popupPollRef.current !== null) {
          window.clearInterval(popupPollRef.current);
          popupPollRef.current = null;
        }
        popupRef.current = null;

        const elapsed = Date.now() - oauthOpenedAtRef.current;
        if (elapsed < 3500) {
          // Google's Cross-Origin-Opener-Policy severs window handles immediately while
          // the popup stays open; release the button quietly without flashing a premature error.
          earlyReleaseTimerRef.current = window.setTimeout(() => {
            if (!oauthHandledRef.current) {
              setSubmitting(false);
              setOauthCallbackHint(expectedRedirectUri);
              setShowOAuthHelpToggle(true);
            }
          }, 1800);
          return;
        }

        window.setTimeout(() => {
          void (async () => {
            if (oauthHandledRef.current) return;
            const resolved = await checkFlowStatus();
            if (resolved === 'resolved' || oauthHandledRef.current) return;
            clearAllOAuthTimers();
            setSubmitting(false);
            setOauthCallbackHint(expectedRedirectUri);
            setShowOAuthHelpToggle(false);
            setError(
              'Google Sign-In did not finish. If Google showed Error 400 (redirect_uri_mismatch), add this Authorized Redirect URI in Google Cloud Console or sign in with email and password.'
            );
          })();
        }, 450);
      }
    }, 500);
  };

  const handleCopyCallbackUri = async () => {
    if (!oauthCallbackHint) return;
    try {
      await navigator.clipboard.writeText(oauthCallbackHint);
      setCopiedCallbackUri(true);
      window.setTimeout(() => setCopiedCallbackUri(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const googleIcon = (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.2-1.9 2.9l3 2.3c1.8-1.6 2.8-4.1 2.8-7 0-.7-.1-1.4-.2-2.1H12z"
      />
      <path
        fill="#34A853"
        d="M12 21c2.6 0 4.8-.9 6.4-2.4l-3-2.3c-.9.6-2 .9-3.4.9-2.6 0-4.9-1.8-5.7-4.2l-3.1 2.4C4.8 18.7 8.1 21 12 21z"
      />
      <path
        fill="#4A90E2"
        d="M6.3 13c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2L3.2 6.6C2.4 8 2 9.4 2 11s.4 3 1.2 4.4L6.3 13z"
      />
      <path
        fill="#FBBC05"
        d="M12 4.8c1.4 0 2.7.5 3.7 1.4l2.7-2.7C16.8 1.9 14.6 1 12 1 8.1 1 4.8 3.3 3.2 6.6l3.1 2.4C7.1 6.6 9.4 4.8 12 4.8z"
      />
    </svg>
  );

  const inputCls =
    'w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700/80 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-white placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428] transition-colors';

  const heading =
    portal === 'admin'
      ? 'Admin Portal'
      : portal === 'vendor'
      ? mode === 'signin'
        ? 'Vendor Login'
        : 'Vendor Registration'
      : mode === 'signin'
      ? 'Login to PizzaHub'
      : 'Create Account';

  const subheading =
    portal === 'admin'
      ? 'Sign in with administrator credentials to moderate PizzaHub'
      : portal === 'vendor'
      ? mode === 'signin'
        ? 'Manage your pizzeria catalog, incoming orders, and plan'
        : 'Register your neighborhood kitchen on PizzaHub Bangladesh'
      : mode === 'signin'
      ? 'Login with your account, continue with Google, or create a new account'
      : 'Join PizzaHub Bangladesh to order handcrafted wood-fired pizzas';

  const redirectSuffix = redirectTarget
    ? `?redirect=${encodeURIComponent(redirectTarget)}`
    : '';

  return (
    <div className="bg-stone-texture min-h-[calc(100vh-70px)] flex flex-col items-center px-4 pt-10 pb-14 sm:pt-12 sm:pb-16">
      <div className="max-w-md w-full my-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-7 sm:p-8 shadow-xl dark:shadow-2xl space-y-6 transition-colors">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <PizzaHubStamp className="w-12 h-12" />
          </div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-[#1B1918] dark:text-white">
            {heading}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">{subheading}</p>
        </div>

        {mode === 'signin' ? (
          <div className="space-y-4">
            {!(portal === 'admin' && showAdminClaim) ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                  >
                    Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
                  >
                    Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      ref={loginPasswordInputRef}
                      id="login-password"
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700/80 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-white placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <p>{error}</p>
                      {oauthCallbackHint && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-black/35 border border-red-200 dark:border-red-800/60 px-2 py-1.5">
                          <code className="text-[11px] font-mono-tabular break-all flex-1 text-stone-800 dark:text-stone-200">
                            {oauthCallbackHint}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyCallbackUri}
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EA6428] text-white text-[10px] font-semibold"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedCallbackUri ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      )}
                      {blockedPopupUrl && (
                        <a
                          href={blockedPopupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block font-semibold underline text-[#EA6428]"
                        >
                          Open Google Sign-In
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white font-display text-sm font-semibold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Login
                </button>

                {portal !== 'admin' && (
                  <>
                    <div className="relative flex items-center justify-center py-1">
                      <div className="border-t border-stone-200 dark:border-stone-800 w-full" />
                      <span className="px-3 text-xs text-stone-500 dark:text-stone-400 bg-white dark:bg-[#191513] uppercase">
                        Or
                      </span>
                      <div className="border-t border-stone-200 dark:border-stone-800 w-full" />
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        handleGoogleAuth(portal === 'vendor' ? 'vendor' : 'customer')
                      }
                      className="w-full py-2.5 rounded-full border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-sm font-medium text-stone-700 dark:text-stone-200 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      {googleIcon}
                      Continue with Google
                    </button>

                    {showOAuthHelpToggle && oauthCallbackHint && !error && (
                      <div className="text-center space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowOAuthHelpDrawer((prev) => !prev)}
                          className="text-[11px] font-medium text-stone-500 dark:text-stone-400 hover:text-[#EA6428] underline"
                        >
                          {showOAuthHelpDrawer
                            ? 'Hide Google OAuth callback URI'
                            : 'Google popup blocked or Error 400? View Authorized Redirect URI'}
                        </button>
                        {showOAuthHelpDrawer && (
                          <div className="flex items-center gap-1.5 rounded-lg bg-[#F6F3EC] dark:bg-[#120F0D] border border-stone-200 dark:border-stone-800 px-2.5 py-2 text-left">
                            <code className="text-[11px] font-mono-tabular break-all flex-1 text-stone-700 dark:text-stone-300">
                              {oauthCallbackHint}
                            </code>
                            <button
                              type="button"
                              onClick={handleCopyCallbackUri}
                              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EA6428] text-white text-[10px] font-semibold"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedCallbackUri ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {portal === 'vendor' && (
                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleDemoFill('vendor')}
                          className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-[#EA6428] underline"
                        >
                          Fill Demo Vendor Email
                        </button>
                      </div>
                    )}
                  </>
                )}

                {portal === 'admin' && bootstrapStatus && (
                  <div className="pt-1 flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleDemoFill('admin')}
                      className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-[#EA6428] underline"
                    >
                      Fill Demo Admin Email
                    </button>
                    {!bootstrapStatus.adminClaimed && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowAdminClaim(true);
                          setError('');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-[#EA6428]"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#EA6428]" />
                        First-time Admin setup
                      </button>
                    )}
                  </div>
                )}

                {portal === 'customer' && (
                  <p className="text-center text-xs text-stone-600 dark:text-stone-400 pt-2">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        navigate(`/signup${redirectSuffix}`);
                      }}
                      className="font-semibold text-[#EA6428] hover:underline"
                    >
                      Create Account
                    </button>
                  </p>
                )}

                {portal === 'vendor' && (
                  <p className="text-center text-xs text-stone-600 dark:text-stone-400 pt-2">
                    New restaurant partner?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        navigate(`/vendor/register${redirectSuffix}`);
                      }}
                      className="font-semibold text-[#EA6428] hover:underline"
                    >
                      Register your restaurant
                    </button>
                  </p>
                )}
              </form>
            ) : (
              <form onSubmit={handleAdminClaimSubmit} className="space-y-4">
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
                  Set the initial Admin password once to unlock platform moderation. This setup
                  locks automatically after completion.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={adminClaimEmail}
                      onChange={(e) => setAdminClaimEmail(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                    New Admin Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={adminClaimPassword}
                      onChange={(e) => setAdminClaimPassword(e.target.value)}
                      placeholder="Min 6 chars with A-Z & a-z"
                      className={inputCls}
                    />
                  </div>
                </div>
                {error && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminClaim(false);
                      setError('');
                    }}
                    className="w-1/3 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wider"
                  >
                    {submitting ? 'Saving...' : 'Claim Admin Access'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleCreateAccountSubmit} className="space-y-4">
            {portal !== 'vendor' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Account Role <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSignupRole('customer')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      effectiveSignupRole === 'customer'
                        ? 'bg-[#EA6428] text-white border-[#EA6428] shadow-sm'
                        : 'bg-[#F6F3EC] dark:bg-[#120F0D] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700/80 hover:border-[#EA6428]/60'
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSignupRole('vendor')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      effectiveSignupRole === 'vendor'
                        ? 'bg-[#EA6428] text-white border-[#EA6428] shadow-sm'
                        : 'bg-[#F6F3EC] dark:bg-[#120F0D] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700/80 hover:border-[#EA6428]/60'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    Vendor (Restaurant)
                  </button>
                </div>
              </div>
            )}

            {effectiveSignupRole === 'vendor' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Restaurant / Business Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Gulshan Artisan Woodfire"
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* Full Name * */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                {effectiveSignupRole === 'vendor' ? 'Owner Full Name' : 'Full Name'}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    effectiveSignupRole === 'vendor'
                      ? 'Enter owner full name'
                      : 'Enter your full name'
                  }
                  className={inputCls}
                />
              </div>
            </div>

            {/* Email * */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className={inputCls}
                />
              </div>
            </div>

            {/* Photo URL + Upload photo */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Photo URL
                </label>
                <label className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline transition-colors">
                  {uploadingPhoto ? 'Uploading...' : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <ImageIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={photoUrl.startsWith('data:') ? 'Uploaded photo ready' : photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="Paste image URL or upload photo (optional)"
                    className={inputCls}
                  />
                </div>
                {photoUrl && (
                  <img
                    src={photoUrl}
                    alt="Profile preview"
                    className="w-10 h-10 rounded-full object-cover border border-stone-300 dark:border-stone-700 shrink-0"
                  />
                )}
              </div>
            </div>

            {/* Password * */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showSignupPass ? 'text' : 'password'}
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Create a password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700/80 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-white placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPass((s) => !s)}
                  aria-label={showSignupPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  {showSignupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* PASSWORD REQUIREMENTS */}
            <div className="rounded-xl border border-stone-200 dark:border-stone-700/80 bg-[#F6F3EC] dark:bg-[#120F0D] p-3.5 space-y-2 transition-colors">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-700 dark:text-stone-200">
                PASSWORD REQUIREMENTS:
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    hasUpper
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Uppercase (A-Z)
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    hasLower
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Lowercase (a-z)
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    hasMinLen
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Min 6 characters
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p>{error}</p>
                  {oauthCallbackHint && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-black/35 border border-red-200 dark:border-red-800/60 px-2 py-1.5">
                      <code className="text-[11px] font-mono-tabular break-all flex-1 text-stone-800 dark:text-stone-200">
                        {oauthCallbackHint}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCallbackUri}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EA6428] text-white text-[10px] font-semibold"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedCallbackUri ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                  {blockedPopupUrl && (
                    <a
                      href={blockedPopupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold underline text-[#EA6428]"
                    >
                      Open Google Sign-In
                    </a>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white font-display text-sm font-semibold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {portal === 'vendor' ? 'Create Vendor Account' : 'Create Account'}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleGoogleAuth(effectiveSignupRole)}
              className="w-full py-2.5 rounded-full border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-sm font-medium text-stone-700 dark:text-stone-200 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {googleIcon}
              Continue with Google
            </button>

            {showOAuthHelpToggle && oauthCallbackHint && !error && (
              <div className="text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setShowOAuthHelpDrawer((prev) => !prev)}
                  className="text-[11px] font-medium text-stone-500 dark:text-stone-400 hover:text-[#EA6428] underline"
                >
                  {showOAuthHelpDrawer
                    ? 'Hide Google OAuth callback URI'
                    : 'Google popup blocked or Error 400? View Authorized Redirect URI'}
                </button>
                {showOAuthHelpDrawer && (
                  <div className="flex items-center gap-1.5 rounded-lg bg-[#F6F3EC] dark:bg-[#120F0D] border border-stone-200 dark:border-stone-800 px-2.5 py-2 text-left">
                    <code className="text-[11px] font-mono-tabular break-all flex-1 text-stone-700 dark:text-stone-300">
                      {oauthCallbackHint}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyCallbackUri}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#EA6428] text-white text-[10px] font-semibold"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedCallbackUri ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {portal === 'vendor' ? (
              <p className="text-center text-xs text-stone-600 dark:text-stone-400 pt-2">
                Already registered your restaurant?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    navigate(`/vendor/login${redirectSuffix}`);
                  }}
                  className="font-semibold text-[#EA6428] hover:underline"
                >
                  Vendor Login
                </button>
              </p>
            ) : (
              <p className="text-center text-xs text-stone-600 dark:text-stone-400 pt-2">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    navigate(`/signin${redirectSuffix}`);
                  }}
                  className="font-semibold text-[#EA6428] hover:underline"
                >
                  Login
                </button>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

export function SignInPage() {
  return <AuthCard defaultMode="signin" portal="customer" />;
}

export function SignUpPage() {
  return <AuthCard defaultMode="signup" portal="customer" />;
}

export function VendorAuthPage({ defaultMode }: { defaultMode: 'signin' | 'signup' }) {
  return <AuthCard defaultMode={defaultMode} portal="vendor" />;
}

export function AdminAuthPage() {
  return <AuthCard defaultMode="signin" portal="admin" />;
}
