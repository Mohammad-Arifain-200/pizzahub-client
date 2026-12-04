import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { PIZZA_CATEGORIES } from '../data/seedData';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { navigate, currentUser } = useApp();

  const handleLocationLink = () => {
    navigate('/');
    setTimeout(() => {
      document.getElementById('locations')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleOffersLink = () => {
    navigate('/');
    setTimeout(() => {
      document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  // Public & Customer-safe links only (Vendor/Admin stay completely hidden from public footer)
  const usefulLinks = [
    { label: 'Home', action: () => navigate('/') },
    { label: 'Browse Menu', action: () => navigate('/menu') },
    { label: 'Our Locations', action: handleLocationLink },
    { label: 'Special Offers', action: handleOffersLink },
    currentUser?.role === 'customer'
      ? { label: 'My Orders', action: () => navigate('/customer/dashboard?tab=orders') }
      : { label: 'Login', action: () => navigate('/signin') },
  ];

  const DashedUnderline = () => (
    <div className="flex items-center gap-1.5 mt-2 mb-4" aria-hidden="true">
      <span className="h-[2px] w-7 bg-[#1B1918] dark:bg-white rounded-full" />
      <span className="h-[2px] w-2.5 bg-[#EA6428] rounded-full" />
      <span className="h-[2px] w-1.5 bg-stone-400 dark:bg-stone-500 rounded-full" />
    </div>
  );

  return (
    <footer className="mt-auto bg-[#EDE8DF] dark:bg-[#1B1918] text-[#1B1918] dark:text-white border-t-2 border-[#EA6428]/70 transition-colors duration-200">
      {/* 5-COLUMN FOOTER MATCHING REFERENCE LAYOUT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Col 1: Brand + Description + 5 Circular Social Icons */}
          <div className="lg:col-span-3 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-3xl font-bold tracking-wide text-left"
            >
              <span className="text-[#1B1918] dark:text-white">Pizza</span>
              <span className="text-[#EA6428]">Hub</span>
            </button>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed max-w-xs">
              Handcrafted wood-fired and Chicago thin-crust pizzas baked fresh across Dhaka,
              Chattogram, and Sylhet and delivered piping hot to your door.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="#fb"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                aria-label="Facebook"
                className="w-8 h-8 rounded-full bg-white text-[#1B1918] hover:bg-[#EA6428] hover:text-white border border-stone-200 dark:border-transparent flex items-center justify-center transition-colors shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
              </a>
              <a
                href="#ig"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-[#EA6428] text-white hover:opacity-90 flex items-center justify-center transition-opacity shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="#x"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                aria-label="X"
                className="w-8 h-8 rounded-full bg-white text-[#1B1918] hover:bg-[#EA6428] hover:text-white border border-stone-200 dark:border-transparent flex items-center justify-center transition-colors shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#in"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                aria-label="LinkedIn"
                className="w-8 h-8 rounded-full bg-white text-[#1B1918] hover:bg-[#EA6428] hover:text-white border border-stone-200 dark:border-transparent flex items-center justify-center transition-colors shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                  <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.22 8.22C14.37 8.22 13.52 9.24 13.06 9.97V8.5H9.69C9.73 9.48 9.69 19.5 9.69 19.5H13.06V13.36C13.06 13.02 13.09 12.69 13.19 12.45C13.46 11.78 14.08 11.09 15.13 11.09C16.51 11.09 17.06 12.14 17.06 13.68V19.5H20.44V13.02Z" />
                </svg>
              </a>
              <a
                href="#yt"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/menu');
                }}
                aria-label="YouTube"
                className="w-8 h-8 rounded-full bg-white text-[#1B1918] hover:bg-[#EA6428] hover:text-white border border-stone-200 dark:border-transparent flex items-center justify-center transition-colors shadow-xs"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.19 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15V9l5.2 3-5.2 3Z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Col 2: Our Menus (100% Pizza Categories) */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-base font-bold tracking-wide text-[#1B1918] dark:text-white">
              Our Menus
            </h3>
            <DashedUnderline />
            <ul className="space-y-2 text-xs">
              {PIZZA_CATEGORIES.map((cat, idx) => (
                <li key={cat.name}>
                  <button
                    type="button"
                    onClick={() => navigate(`/menu?category=${encodeURIComponent(cat.name)}`)}
                    className={`inline-flex items-center gap-1.5 transition-colors text-left ${
                      idx === 1
                        ? 'text-[#EA6428] font-medium'
                        : 'text-stone-700 dark:text-stone-300 hover:text-[#EA6428] dark:hover:text-[#EA6428]'
                    }`}
                  >
                    <ArrowRight className="w-3 h-3 shrink-0" />
                    <span>{cat.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Useful Links (Public & Customer Safe) */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-base font-bold tracking-wide text-[#1B1918] dark:text-white">
              Useful Links
            </h3>
            <DashedUnderline />
            <ul className="space-y-2 text-xs">
              {usefulLinks.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={item.action}
                    className="inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-300 hover:text-[#EA6428] dark:hover:text-[#EA6428] transition-colors text-left"
                  >
                    <ArrowRight className="w-3 h-3 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact Us (Bangladesh Details) */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-base font-bold tracking-wide text-[#1B1918] dark:text-white">
              Contact Us
            </h3>
            <DashedUnderline />
            <ul className="space-y-3 text-xs text-stone-700 dark:text-stone-300">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#EA6428] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Phone className="w-3.5 h-3.5" />
                </span>
                <div className="space-y-0.5 font-mono-tabular">
                  <p>+880 1711-224488</p>
                  <p>+880 1819-335577</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#EA6428] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-3.5 h-3.5" />
                </span>
                <div className="space-y-0.5">
                  <p>www.pizzahub.bd</p>
                  <p>Owners@pizzahub.bd</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#EA6428] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                </span>
                <p className="leading-relaxed">
                  House 42, Road 9/A, Dhanmondi, Dhaka 1209, Bangladesh
                </p>
              </li>
            </ul>
          </div>

          {/* Col 5: Download App */}
          <div className="lg:col-span-2 space-y-3">
            <div>
              <h3 className="font-display text-base font-bold tracking-wide text-[#1B1918] dark:text-white">
                Download App
              </h3>
              <DashedUnderline />
            </div>
            <p className="text-[11px] text-stone-700 dark:text-stone-300">
              Save ৳150 on your first app order
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="w-full px-3.5 py-2 rounded-lg bg-[#EA6428] hover:bg-[#D55218] text-white flex items-center gap-2.5 text-left transition-colors shadow-sm"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
                  <path d="M3.6 2.3c-.4.4-.6 1-.6 1.7v16c0 .7.2 1.3.6 1.7l.1.1 9-9v-.2l-9-9-.1.1zm12 12-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1-.1z" />
                </svg>
                <div className="leading-tight">
                  <span className="block text-[9px] uppercase opacity-90">Available on the</span>
                  <span className="block text-xs font-bold">Google Play</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="w-full px-3.5 py-2 rounded-lg bg-[#EA6428] hover:bg-[#D55218] text-white flex items-center gap-2.5 text-left transition-colors shadow-sm"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
                  <path d="M16.4 13c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.8-2.7-.7-1.4 0-2.7.8-3.4 2-1.5 2.6-.4 6.4 1 8.5.7 1 1.5 2.2 2.6 2.1 1 0 1.4-.7 2.7-.7 1.3 0 1.6.7 2.7.7 1.1 0 1.8-1 2.5-2 .8-1.2 1.1-2.3 1.1-2.4-.1 0-2.2-.9-2.2-3.4zM14.3 6.5c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.7-1 1.7-.9 2.7 1 .1 2-.5 2.6-1.3z" />
                </svg>
                <div className="leading-tight">
                  <span className="block text-[9px] uppercase opacity-90">Download on the</span>
                  <span className="block text-xs font-bold">App Store</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Bangladesh Payment Methods Strip */}
      <div className="bg-[#E2DDD3] dark:bg-[#2B2928] border-t border-stone-300 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-stone-700 dark:text-stone-300">
            © {new Date().getFullYear()}. All rights reserved by{' '}
            <span className="font-bold text-[#1B1918] dark:text-white">
              Pizza<span className="text-[#EA6428]">Hub</span> Bangladesh
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-700 dark:text-stone-300 mr-1">Accept For</span>
            {[
              { label: 'bKash', color: 'text-[#E2136E]' },
              { label: 'Nagad', color: 'text-[#F15A22]' },
              { label: 'Rocket', color: 'text-[#8C3494]' },
              { label: 'Visa', color: 'text-[#1A1F71]' },
              { label: 'Mastercard', color: 'text-[#EB001B]' },
              { label: 'Amex', color: 'text-[#006FCF]' },
            ].map((badge) => (
              <span
                key={badge.label}
                className={`px-2.5 py-1 rounded bg-white text-[10px] font-bold tracking-tight shadow-sm ${badge.color}`}
              >
                {badge.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
