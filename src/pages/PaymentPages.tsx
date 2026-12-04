import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PaymentMethod, Transaction } from '../types/pizzahub';

function formatMethodLabel(method?: PaymentMethod, account?: string): string {
  if (!method || method === 'stripe' || method === 'card') {
    return 'Stripe Checkout';
  }
  const label =
    method === 'nagad' ? 'Nagad' : method === 'rocket' ? 'Rocket' : 'bKash';
  return account ? `${label} (${account})` : label;
}

export function StripeCheckoutPage() {
  const { navigate } = useApp();

  useEffect(() => {
    navigate('/vendor/subscription', { replace: true });
  }, [navigate]);

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="flex items-center gap-3 text-sm font-medium text-stone-600 dark:text-stone-300">
        <Loader2 className="w-5 h-5 animate-spin text-[#EA6428]" />
        Redirecting to Vendor Subscription...
      </div>
    </div>
  );
}

export function PaymentSuccessPage() {
  const { currentUser, authReady, navigate, verifyStripeSession, queryString } = useApp();
  const [status, setStatus] = useState<'verifying' | 'pending' | 'verified' | 'error'>('verifying');
  const [errorMsg, setErrorMsg] = useState('');
  const [verifiedTxn, setVerifiedTxn] = useState<Transaction | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!authReady) return;
    if (!currentUser) {
      navigate('/vendor/login', { replace: true });
      return;
    }

    const params = new URLSearchParams(queryString);
    const sessionId = params.get('session_id')?.trim() || '';

    if (!sessionId) {
      setStatus('error');
      setErrorMsg('No Stripe checkout session ID was provided to verify.');
      return;
    }

    let active = true;
    let attempts = 0;
    const maxAttempts = 6;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const pollWebhookConfirmation = async () => {
      attempts += 1;
      const res = await verifyStripeSession(sessionId);
      if (!active) return;

      if (res.ok && res.transaction) {
        setVerifiedTxn(res.transaction);
        setStatus('verified');
        return;
      }

      if (res.pendingWebhook && attempts < maxAttempts) {
        timer = setTimeout(pollWebhookConfirmation, 2000);
        return;
      }

      if (res.pendingWebhook) {
        setStatus('pending');
        setErrorMsg(
          res.error ||
            'Payment was submitted to Stripe. Waiting for the verified Stripe webhook before activating Premium.'
        );
        return;
      }

      setStatus('error');
      setErrorMsg(res.error || 'Payment could not be verified by the server.');
    };

    setStatus('verifying');
    pollWebhookConfirmation();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [authReady, currentUser?.id, queryString, navigate, verifyStripeSession, retryTick]);

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[75vh] flex items-center justify-center px-4 py-16 transition-colors duration-200">
      <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-8 text-center space-y-5 shadow-xl">
        {status === 'verifying' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-[#EA6428]/15 text-[#EA6428] flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#EA6428]">
                Verifying Stripe Webhook
              </p>
              <h1 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
                Confirming Payment Session...
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Please wait while we confirm your verified Stripe webhook event and activate your
                Premium plan.
              </p>
            </div>
          </>
        )}

        {status === 'pending' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Loader2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                Awaiting Webhook Delivery
              </p>
              <h1 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
                Confirmation In Progress
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">{errorMsg}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="flex-1 py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Check Status Again
              </button>
              <button
                type="button"
                onClick={() => navigate('/vendor/subscription')}
                className="flex-1 py-3 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300 hover:border-[#EA6428]"
              >
                Back to Plans
              </button>
            </div>
          </>
        )}

        {status === 'verified' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Stripe Webhook Verified
              </p>
              <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
                Welcome to Premium!
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Your Stripe payment is confirmed, the transaction has been saved, and your Premium
                subscription is now active with unlimited menu items.
              </p>
            </div>

            {verifiedTxn && (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] p-4 text-left text-xs space-y-1.5 font-mono-tabular">
                <div className="flex justify-between">
                  <span className="text-stone-500 dark:text-stone-400">Transaction ID</span>
                  <span className="font-semibold text-[#1B1918] dark:text-white">
                    {verifiedTxn.id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 dark:text-stone-400">Method</span>
                  <span className="font-semibold text-[#1B1918] dark:text-white">
                    {formatMethodLabel(verifiedTxn.paymentMethod, verifiedTxn.paymentAccount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 dark:text-stone-400">Amount Paid</span>
                  <span className="font-semibold text-[#EA6428]">
                    ৳{verifiedTxn.amount.toLocaleString()} {verifiedTxn.currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 dark:text-stone-400">Status</span>
                  <span className="font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                    {verifiedTxn.status}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/vendor/dashboard')}
              className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
            >
              Return to Vendor Dashboard
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-red-600 dark:text-red-400">
                Verification Failed
              </p>
              <h1 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
                Subscription Not Updated
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/vendor/subscription')}
              className="w-full py-3 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
            >
              Back to Subscription Plans
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function PaymentCancelPage() {
  const { navigate } = useApp();

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[75vh] flex items-center justify-center px-4 py-16 transition-colors duration-200">
      <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-8 text-center space-y-5 shadow-xl">
        <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <XCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
            Checkout Cancelled
          </p>
          <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
            Payment Not Completed
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            No charges were made to your account. Your vendor account remains on its current plan
            and no transaction was recorded.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/vendor/subscription')}
            className="flex-1 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
          >
            Back to Plans
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300 hover:border-[#EA6428]"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
