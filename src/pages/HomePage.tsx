import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bike,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Crown,
  Flame,
  Heart,
  Leaf,
  MapPin,
  Phone,
  Pizza,
  Search,
  Sparkles,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import {
  IMG_HERO_MARGHERITA,
  IMG_PIZZA_BIKE_MASCOT,
  LOCAL_SHOP_SPOTS,
  PIZZA_CATEGORIES,
  resolveDialPizzaImage,
} from '../data/seedData';
import { useApp } from '../context/AppContext';
import { MenuItem, PizzaCategory } from '../types/pizzahub';

const SIZES = [
  { label: 'S', multiplier: 0.85 },
  { label: 'M', multiplier: 1.0 },
  { label: 'L', multiplier: 1.2 },
  { label: 'XL', multiplier: 1.45 },
] as const;

export function HomePage() {
  const {
    menuItems,
    reviews,
    favorites,
    toggleFavorite,
    refreshPublicMenu,
    navigate,
    currentUser,
    addToast,
  } = useApp();
  const [selectedSize, setSelectedSize] = useState<'S' | 'M' | 'L' | 'XL'>('L');
  const [heroSearch, setHeroSearch] = useState('');
  const [activeLocationIdx, setActiveLocationIdx] = useState(0);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'All' | PizzaCategory>('All');

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshPublicMenu();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refreshPublicMenu]);

  const approvedItems = useMemo(() => {
    return menuItems
      .filter((m) => m.status === 'approved')
      .sort((a, b) => {
        if (a.vendorPlan === 'premium' && b.vendorPlan !== 'premium') return -1;
        if (a.vendorPlan !== 'premium' && b.vendorPlan === 'premium') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [menuItems]);

  const dialItems = useMemo(() => {
    const pizzaOnly = approvedItems.filter(
      (m) =>
        m.category === 'Classic Pizzas' ||
        m.category === 'Vegetarian Pizzas' ||
        m.category === 'Meat Lovers' ||
        m.category === 'Specialty / Gourmet Pizzas'
    );
    return pizzaOnly.slice(0, 8);
  }, [approvedItems]);
  const [activeDialIdx, setActiveDialIdx] = useState(0);
  const [controlsHoverPaused, setControlsHoverPaused] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const safeActiveDialIdx =
    dialItems.length > 0 ? Math.min(activeDialIdx, dialItems.length - 1) : 0;
  const activeHeroItem = dialItems[safeActiveDialIdx] ?? approvedItems[0];

  // Preload active and next dial pizza images so transitions never flash blank
  useEffect(() => {
    if (dialItems.length === 0) return;
    const nextIdx = (safeActiveDialIdx + 1) % dialItems.length;
    [dialItems[safeActiveDialIdx], dialItems[nextIdx]].forEach((item) => {
      if (!item) return;
      const preloader = new Image();
      preloader.src = resolveDialPizzaImage(item);
    });
  }, [dialItems, safeActiveDialIdx]);

  useEffect(() => {
    if (shouldReduceMotion || dialItems.length <= 1 || controlsHoverPaused) return;
    const timer = window.setTimeout(() => {
      setActiveDialIdx((prev) => (prev + 1) % dialItems.length);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion, dialItems.length, controlsHoverPaused, safeActiveDialIdx]);

  const selectDialIdx = (nextIdx: number) => {
    if (dialItems.length === 0) return;
    setActiveDialIdx(((nextIdx % dialItems.length) + dialItems.length) % dialItems.length);
  };

  const formatDialArcLabel = (rawName: string): string => {
    const clean = rawName.trim();
    if (clean.length <= 14) return clean;
    const compact = clean
      .replace(/\bPizza\b/gi, '')
      .replace(/\bClassic\b/gi, '')
      .replace(/\bFeast\b/gi, '')
      .replace(/\bPepperoni\b/gi, 'Pep.')
      .replace(/\s*&\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (compact.length <= 13) return compact;
    const words = compact.split(' ');
    if (words.length >= 3 && `${words[0]} ${words[2]}`.length <= 14) {
      return `${words[0]} ${words[2]}`;
    }
    if (words.length >= 2 && `${words[0]} ${words[1]}`.length <= 13) {
      return `${words[0]} ${words[1]}`;
    }
    return words[0].slice(0, 12);
  };

  const displayedMenuItems = useMemo(() => {
    const list =
      activeCategoryFilter === 'All'
        ? approvedItems
        : approvedItems.filter((m) => m.category === activeCategoryFilter);
    return list.slice(0, 6);
  }, [approvedItems, activeCategoryFilter]);

  const activeSpot = LOCAL_SHOP_SPOTS[activeLocationIdx] ?? LOCAL_SHOP_SPOTS[0];

  const getItemRating = (item: MenuItem) => {
    const itemReviews = reviews.filter((r) => r.itemId === item.id);
    if (itemReviews.length > 0) {
      return (itemReviews.reduce((sum, r) => sum + r.rating, 0) / itemReviews.length).toFixed(1);
    }
    return item.avgRating ? item.avgRating.toFixed(1) : '4.8';
  };

  const handleViewDetails = (item: MenuItem) => {
    if (!currentUser) {
      addToast({
        type: 'info',
        title: 'Login required',
        description: 'Please login to view pizza details or place an order.',
      });
      navigate(`/signin?redirect=${encodeURIComponent(`/menu/${item.id}`)}`);
      return;
    }
    navigate(`/menu/${item.id}`);
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/menu?search=${encodeURIComponent(q)}` : '/menu');
  };

  const sizeMultiplier = SIZES.find((s) => s.label === selectedSize)?.multiplier ?? 1;
  const heroPrice = activeHeroItem ? Math.round(activeHeroItem.price * sizeMultiplier) : 790;

  const getCategoryIcon = (cat: PizzaCategory) => {
    switch (cat) {
      case 'Classic Pizzas':
        return <Pizza className="w-3.5 h-3.5" />;
      case 'Vegetarian Pizzas':
        return <Leaf className="w-3.5 h-3.5" />;
      case 'Meat Lovers':
        return <Flame className="w-3.5 h-3.5" />;
      case 'Specialty / Gourmet Pizzas':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'Sides & Appetizers':
        return <UtensilsCrossed className="w-3.5 h-3.5" />;
      case 'Beverages & Desserts':
        return <Coffee className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] transition-colors duration-200">
      {/* 1. HERO SECTION — Unified Light/Dark Canvas + Orbital Pizza Dial */}
      <section className="isolate relative overflow-hidden bg-[#F6F3EC] dark:bg-[#120F0D] pt-10 pb-0 border-b border-stone-200 dark:border-stone-800/80 transition-colors duration-200">
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-0 w-[680px] h-[360px] rounded-full bg-[#EA6428]/10 dark:bg-[#EA6428]/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="max-w-5xl mx-auto px-4 text-center relative z-[2]">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-2.5 mb-6"
          >
            <span className="inline-block font-display text-[11px] font-semibold tracking-[0.22em] uppercase text-[#EA6428]">
              BANGLADESH&apos;S ARTISAN PIZZA PLATFORM
            </span>
            <h1
              className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-[#1B1918] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Hot &amp; Fresh <span className="text-[#EA6428]">Pizza</span> Delivered to Your Door
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-lg mx-auto">
              Wood-fired Margherita, crispy Chicago thin crust, smoky BBQ, and Naga Diavola crafted
              fresh across Dhaka and Chattogram.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white font-display text-xs font-semibold uppercase tracking-wider shadow-[0_0_20px_rgba(234,100,40,0.35)] transition-colors"
              >
                Explore Pizza Menu
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>

          {/* SELECT SIZE */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="space-y-2 mb-2"
          >
            <span className="block font-display text-[11px] font-semibold tracking-[0.18em] uppercase text-stone-600 dark:text-stone-400">
              SELECT SIZE
            </span>
            <div className="flex items-center justify-center gap-2.5">
              {SIZES.map((s) => {
                const active = selectedSize === s.label;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSize(s.label)}
                    className={`w-8 h-8 rounded-full font-display text-xs font-bold transition-all border ${
                      active
                        ? 'bg-[#EA6428] text-white border-[#EA6428] scale-110 shadow-[0_0_16px_rgba(234,100,40,0.45)]'
                        : 'bg-white dark:bg-[#191513] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:border-[#EA6428]'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* SEMICIRCULAR SCULPTED BEZEL DIAL + ANIMATED PIZZA CENTERPIECE */}
          {activeHeroItem && (() => {
            const totalSlots = Math.max(dialItems.length - 1, 1);
            const startAngleDeg = dialItems.length >= 6 ? 158 : 150;
            const endAngleDeg = dialItems.length >= 6 ? 22 : 30;
            const spanDeg = startAngleDeg - endAngleDeg;
            const cx = 410;
            const cy = 368;
            const rTrack = 266;
            const rOuter = rTrack + 19;
            const rInner = rTrack - 19;
            const toPoint = (deg: number, radius: number) => {
              const rad = (deg * Math.PI) / 180;
              return {
                x: cx + radius * Math.cos(rad),
                y: cy - radius * Math.sin(rad),
              };
            };

            const bezelPad = 9;
            const bezelStart = toPoint(startAngleDeg + bezelPad, rTrack);
            const bezelEnd = toPoint(endAngleDeg - bezelPad, rTrack);
            const outerStart = toPoint(startAngleDeg + bezelPad, rOuter);
            const outerEnd = toPoint(endAngleDeg - bezelPad, rOuter);
            const innerStart = toPoint(startAngleDeg + bezelPad, rInner);
            const innerEnd = toPoint(endAngleDeg - bezelPad, rInner);

            // Wide curved text path (168° -> 12° = 156° span) so outer labels never clip
            const textArcStartDeg = 168;
            const textArcEndDeg = 12;
            const textArcSpan = textArcStartDeg - textArcEndDeg;
            const textArcStart = toPoint(textArcStartDeg, rTrack);
            const textArcEnd = toPoint(textArcEndDeg, rTrack);

            const dialTicks = Array.from({ length: 37 }, (_, i) => {
              const deg = startAngleDeg + 4 - (i / 36) * (spanDeg + 8);
              const isMajor = i % 3 === 0;
              return {
                p1: toPoint(deg, rInner - 2),
                p2: toPoint(deg, rInner - (isMajor ? 7 : 4)),
                isMajor,
              };
            });

            const sizeScale =
              selectedSize === 'S'
                ? 0.9
                : selectedSize === 'M'
                ? 0.95
                : selectedSize === 'XL'
                ? 1.07
                : 1.0;

            return (
              <div className="relative left-1/2 -translate-x-1/2 w-[460px] sm:w-full max-w-[820px] aspect-[820/388] mt-2">
                <svg
                  viewBox="0 0 820 388"
                  className="w-full h-full overflow-visible"
                  aria-label="Signature pizza orbital selector"
                >
                  <defs>
                    <path
                      id="pizzahub-label-arc"
                      d={`M ${textArcStart.x.toFixed(1)} ${textArcStart.y.toFixed(1)} A ${rTrack} ${rTrack} 0 0 1 ${textArcEnd.x.toFixed(1)} ${textArcEnd.y.toFixed(1)}`}
                    />
                    <filter id="pizzahub-bezel-shadow" x="-10%" y="-15%" width="120%" height="140%">
                      <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#1B1918" floodOpacity="0.07" />
                    </filter>
                  </defs>

                  {/* Precision Inner Chronograph Tick Scale */}
                  {dialTicks.map((t, i) => (
                    <line
                      key={i}
                      x1={t.p1.x.toFixed(1)}
                      y1={t.p1.y.toFixed(1)}
                      x2={t.p2.x.toFixed(1)}
                      y2={t.p2.y.toFixed(1)}
                      className={
                        t.isMajor
                          ? 'stroke-stone-400/75 dark:stroke-stone-600'
                          : 'stroke-stone-300/60 dark:stroke-stone-700/70'
                      }
                      strokeWidth={t.isMajor ? 1.25 : 0.8}
                      strokeLinecap="round"
                    />
                  ))}

                  {/* Sculpted Warm Porcelain / Espresso Bezel Ribbon */}
                  <g filter="url(#pizzahub-bezel-shadow)">
                    <path
                      d={`M ${bezelStart.x.toFixed(1)} ${bezelStart.y.toFixed(1)} A ${rTrack} ${rTrack} 0 0 1 ${bezelEnd.x.toFixed(1)} ${bezelEnd.y.toFixed(1)}`}
                      fill="none"
                      className="stroke-[#FBF8F3] dark:stroke-[#1B1613] transition-colors"
                      strokeWidth="38"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Outer & Inner Bezel Hairline Borders */}
                  <path
                    d={`M ${outerStart.x.toFixed(1)} ${outerStart.y.toFixed(1)} A ${rOuter} ${rOuter} 0 0 1 ${outerEnd.x.toFixed(1)} ${outerEnd.y.toFixed(1)}`}
                    fill="none"
                    className="stroke-[#E6DFD3] dark:stroke-stone-800 transition-colors"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${innerStart.x.toFixed(1)} ${innerStart.y.toFixed(1)} A ${rInner} ${rInner} 0 0 1 ${innerEnd.x.toFixed(1)} ${innerEnd.y.toFixed(1)}`}
                    fill="none"
                    className="stroke-[#E6DFD3] dark:stroke-stone-800 transition-colors"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />

                  {/* True Curved Typography Along Bezel Arc (Clean, Zero Overlays) */}
                  {dialItems.map((item, idx) => {
                    const angleDeg =
                      dialItems.length === 1
                        ? 90
                        : startAngleDeg - (idx / totalSlots) * spanDeg;
                    const offsetPct = (((textArcStartDeg - angleDeg) / textArcSpan) * 100).toFixed(2);
                    const hitPt = toPoint(angleDeg, rTrack);
                    const hitRotateDeg = 90 - angleDeg;
                    const active = idx === safeActiveDialIdx;

                    return (
                      <g
                        key={item.id}
                        onClick={() => selectDialIdx(idx)}
                        className="cursor-pointer group"
                      >
                        <text
                          dominantBaseline="central"
                          className={`font-display uppercase select-none transition-colors ${
                            active
                              ? 'text-[11px] sm:text-[10.5px] tracking-[0.09em] fill-[#EA6428] dark:fill-[#FF8A50] font-bold'
                              : 'text-[10px] sm:text-[9.5px] tracking-[0.07em] fill-[#5C554F] dark:fill-stone-400 font-medium group-hover:fill-[#EA6428]'
                          }`}
                        >
                          <textPath
                            href="#pizzahub-label-arc"
                            startOffset={`${offsetPct}%`}
                            textAnchor="middle"
                          >
                            {formatDialArcLabel(item.itemName)}
                          </textPath>
                        </text>

                        <rect
                          x={hitPt.x - 42}
                          y={hitPt.y - 19}
                          width="84"
                          height="38"
                          fill="transparent"
                          transform={`rotate(${hitRotateDeg} ${hitPt.x} ${hitPt.y})`}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Breathing Wood-Fired Ambient Halo + Dual Rotating Artisan Rings */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : { scale: [0.96, 1.04, 0.96], opacity: [0.45, 0.82, 0.45] }
                  }
                  transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-53.5%] w-[56%] aspect-square rounded-full bg-[#EA6428]/22 blur-3xl"
                />

                <motion.div
                  aria-hidden="true"
                  animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-51.5%] w-[53.5%] aspect-square rounded-full border border-dashed border-[#EA6428]/35"
                />

                <motion.div
                  aria-hidden="true"
                  animate={shouldReduceMotion ? undefined : { rotate: -360 }}
                  transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-50.1%] w-[52.1%] aspect-square rounded-full border border-stone-400/20 dark:border-amber-500/20"
                />

                {/* Animated Centerpiece Pizza Platter — Seamless Overlapping Cross-Dissolve */}
                <motion.div
                  animate={{ scale: sizeScale }}
                  transition={{ type: 'spring', stiffness: 210, damping: 22 }}
                  className="absolute left-1/2 -translate-x-1/2 bottom-[-48.45%] w-[50.73%] aspect-square rounded-full overflow-hidden shadow-[0_24px_65px_-10px_rgba(234,100,40,0.34)] ring-1 ring-[#EA6428]/25 border-[5px] border-white dark:border-[#241E1B] pointer-events-auto bg-[#1B1613] transition-colors"
                >
                  <AnimatePresence initial={false}>
                    <motion.div
                      key={activeHeroItem.id}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, rotate: -12, scale: 0.96 }
                      }
                      animate={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, rotate: 0, scale: 1 }
                      }
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, rotate: 12, scale: 1.04 }
                      }
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 w-full h-full will-change-transform"
                    >
                      <motion.img
                        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                        transition={{ duration: 52, repeat: Infinity, ease: 'linear' }}
                        src={resolveDialPizzaImage(activeHeroItem)}
                        alt={activeHeroItem.itemName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center scale-[1.12]"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Soft Hearth Vignette + Contrast Scrim for Active Nameplate & CTA */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_36px_rgba(0,0,0,0.55)] bg-gradient-to-t from-[#120F0D]/90 via-[#120F0D]/35 to-transparent"
                    aria-hidden="true"
                  />
                </motion.div>

                {/* Active Signature Pizza Nameplate + Prev / Order Now CTA / Next Controls */}
                <div
                  onMouseEnter={() => setControlsHoverPaused(true)}
                  onMouseLeave={() => setControlsHoverPaused(false)}
                  className="absolute left-1/2 -translate-x-1/2 bottom-3 sm:bottom-6 z-[5] flex flex-col items-center gap-1.5 sm:gap-2 w-full max-w-[300px] sm:max-w-[340px] px-2"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeHeroItem.id}
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="text-center pointer-events-none"
                    >
                      <p className="font-display text-xs sm:text-base font-bold uppercase tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] truncate max-w-[230px] sm:max-w-[280px]">
                        {activeHeroItem.itemName}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-stone-200/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate max-w-[220px] sm:max-w-[270px]">
                        {activeHeroItem.vendorName} · {activeHeroItem.location}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => selectDialIdx(safeActiveDialIdx - 1)}
                      aria-label="Previous signature pizza"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1B1918]/85 dark:bg-[#120F0D]/90 hover:bg-[#EA6428] text-white border border-white/25 flex items-center justify-center shadow-md backdrop-blur-sm transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => handleViewDetails(activeHeroItem)}
                      className="px-4 sm:px-7 py-2 sm:py-2.5 rounded-full bg-[#1B1918]/92 dark:bg-[#120F0D]/92 hover:bg-[#EA6428] dark:hover:bg-[#EA6428] text-white font-display text-[11px] sm:text-xs font-semibold uppercase tracking-widest shadow-xl border border-[#EA6428]/80 transition-colors whitespace-nowrap font-mono-tabular"
                    >
                      ORDER NOW · ৳{heroPrice}
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => selectDialIdx(safeActiveDialIdx + 1)}
                      aria-label="Next signature pizza"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1B1918]/85 dark:bg-[#120F0D]/90 hover:bg-[#EA6428] text-white border border-white/25 flex items-center justify-center shadow-md backdrop-blur-sm transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>

                  {!shouldReduceMotion && dialItems.length > 1 && (
                    <div
                      aria-hidden="true"
                      className="w-20 h-[2px] rounded-full bg-white/20 overflow-hidden mt-0.5"
                    >
                      <motion.div
                        key={`progress-${activeDialIdx}-${controlsHoverPaused ? 'p' : 'r'}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: controlsHoverPaused ? 0 : 1 }}
                        transition={{ duration: 3.2, ease: 'linear' }}
                        style={{ transformOrigin: 'left center' }}
                        className="h-full w-full bg-[#EA6428]"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* 2. HANGING 3-PART SEARCH BAR */}
      <div className="isolate bg-[#F6F3EC] dark:bg-[#120F0D] relative z-[2] pb-4 transition-colors duration-200">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="max-w-xl mx-auto px-4 relative"
        >
          <div className="hidden sm:flex justify-between px-20 h-6 pointer-events-none" aria-hidden="true">
            <div className="flex flex-col items-center">
              <div className="w-[1px] h-4 bg-stone-400 dark:bg-stone-700" />
              <div className="w-3 h-2 rounded-t border border-stone-400 dark:border-stone-600 bg-stone-200 dark:bg-stone-800" />
            </div>
            <div className="flex flex-col items-center">
              <div className="w-[1px] h-4 bg-stone-400 dark:bg-stone-700" />
              <div className="w-3 h-2 rounded-t border border-stone-400 dark:border-stone-600 bg-stone-200 dark:bg-stone-800" />
            </div>
          </div>

          <form
            onSubmit={handleHeroSearchSubmit}
            className="flex flex-col sm:flex-row items-stretch rounded-2xl sm:rounded-full overflow-hidden shadow-xl bg-white dark:bg-[#191513] border border-stone-200 dark:border-stone-800 transition-colors"
          >
            <div className="bg-[#EA6428] px-6 py-3 flex items-center justify-center font-display text-base font-bold uppercase tracking-wider text-white whitespace-nowrap shrink-0">
              PIZZAHUB
            </div>
            <div className="flex-1 flex items-center px-4 bg-white dark:bg-[#191513]">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Dhanmondi, Banani or Pizza Name"
                aria-label="Search by area or pizza name"
                className="w-full bg-transparent text-xs sm:text-sm italic text-[#1B1918] dark:text-white placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none py-2.5"
              />
              <Search className="w-4 h-4 text-stone-400 ml-2 shrink-0" />
            </div>
            <div className="p-1.5 bg-white dark:bg-[#191513] flex items-center justify-center">
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2 rounded-xl sm:rounded-full bg-[#1B1918] dark:bg-[#2B2521] hover:bg-[#EA6428] dark:hover:bg-[#EA6428] text-white font-display text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0"
              >
                ORDER ONLINE
              </button>
            </div>
          </form>
        </motion.div>
      </div>

      {/* 3. NEIGHBORHOOD KITCHENS — BANGLADESH LOCATIONS + PIZZA MOTORBIKE MASCOT */}
      <section id="locations" className="isolate relative bg-[#F6F3EC] dark:bg-[#120F0D] py-14 overflow-hidden transition-colors duration-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3 }}
            className="text-center space-y-1.5 mb-9"
          >
            <span className="font-display text-[11px] font-semibold tracking-[0.2em] uppercase text-[#EA6428]">
              NEIGHBORHOOD KITCHENS · BANGLADESH
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold uppercase tracking-wide text-[#1B1918] dark:text-white">
              VISIT ANY OF OUR <span className="text-[#EA6428]">LOCATIONS</span>
            </h2>
          </motion.div>

          {/* Horizontal Timeline Stepper */}
          <div className="relative flex items-center justify-between max-w-3xl mx-auto mb-10 px-4">
            <div className="absolute left-8 right-12 top-[29px] h-[1px] bg-stone-300 dark:bg-stone-800" />
            <div className="flex-1 grid grid-cols-4 gap-2 relative z-[2]">
              {LOCAL_SHOP_SPOTS.map((spot, idx) => {
                const active = idx === activeLocationIdx;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveLocationIdx(idx)}
                    className="flex flex-col items-center gap-2 text-center group"
                  >
                    <span
                      className={`font-display text-[11px] sm:text-xs uppercase tracking-wider transition-colors whitespace-nowrap ${
                        active
                          ? 'text-[#EA6428] font-semibold'
                          : 'text-stone-500 dark:text-stone-400 group-hover:text-[#1B1918] dark:group-hover:text-stone-200'
                      }`}
                    >
                      {spot.area}
                    </span>
                    <span
                      className={`w-3.5 h-3.5 rounded-full border-2 transition-all bg-[#F6F3EC] dark:bg-[#120F0D] flex items-center justify-center ${
                        active ? 'border-[#EA6428]' : 'border-stone-400 dark:border-stone-700'
                      }`}
                    >
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-[#EA6428]" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setActiveLocationIdx((i) => (i + 1) % LOCAL_SHOP_SPOTS.length)}
              aria-label="Next location"
              className="ml-2 p-1 text-stone-500 dark:text-stone-400 hover:text-[#EA6428] relative z-[2]"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSpot.id}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center shadow-lg transition-colors"
            >
              {/* Left: Uploaded Pizza Motorbike Mascot */}
              <div className="md:col-span-4 flex justify-center">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                  className="w-44 h-44 rounded-2xl bg-white p-2 shadow-md border border-stone-200 dark:border-stone-700/40 flex items-center justify-center overflow-hidden"
                >
                  <img
                    src={IMG_PIZZA_BIKE_MASCOT}
                    alt="PizzaHub Express Delivery Rider"
                    className="w-full h-full object-contain"
                  />
                </motion.div>
              </div>

              <div className="md:col-span-4 space-y-2.5 text-left">
                <h3 className="font-display text-xl font-bold uppercase text-[#1B1918] dark:text-white">
                  {activeSpot.area}
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  {activeSpot.shopName}
                  <br />
                  {activeSpot.address}
                </p>
                <div className="pt-1">
                  <p className="font-display text-xs font-semibold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                    HOURS OF OPERATION
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    {activeSpot.hoursWeek}
                    <br />
                    {activeSpot.hoursWeekend}
                  </p>
                </div>
                <p className="font-display text-sm font-semibold text-[#EA6428] inline-flex items-center gap-1.5 pt-1">
                  <Phone className="w-3.5 h-3.5" />
                  {activeSpot.phone}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/menu?location=${encodeURIComponent(activeSpot.city)}`)}
                    className="text-xs font-semibold text-stone-800 dark:text-stone-200 hover:text-[#EA6428] underline"
                  >
                    Browse {activeSpot.area} pizzas →
                  </button>
                </div>
              </div>

              <div className="md:col-span-4">
                <div className="relative h-44 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#EDE8DF] dark:bg-[#120F0D] overflow-hidden p-4 flex flex-col justify-between shadow-inner">
                  <svg viewBox="0 0 300 170" className="absolute inset-0 w-full h-full" aria-hidden="true">
                    <path
                      d="M0 38 L300 58 M0 112 L300 88 M68 0 L92 170 M205 0 L182 170"
                      className="stroke-stone-300 dark:stroke-[#2D2622]"
                      strokeWidth="3"
                    />
                    <path
                      d="M120 0 L132 170 M0 78 L300 72"
                      className="stroke-stone-400/60 dark:stroke-[#3B322D]"
                      strokeWidth="5"
                    />
                    <rect x="198" y="95" width="70" height="45" rx="8" fill="#EA6428" opacity="0.18" />
                  </svg>
                  <div className="relative z-[2] flex items-center justify-between">
                    <span className="font-display text-xs uppercase tracking-widest text-stone-800 dark:text-stone-200 bg-white/90 dark:bg-[#191513]/90 px-2.5 py-0.5 rounded border border-stone-200 dark:border-stone-800">
                      {activeSpot.mapLabel}
                    </span>
                    <MapPin className="w-6 h-6 text-[#EA6428] fill-[#EA6428]/25" />
                  </div>
                  <div className="relative z-[2] bg-white/95 dark:bg-[#191513]/95 rounded-lg px-3 py-2 border border-stone-200 dark:border-stone-800 text-xs">
                    <p className="font-semibold text-[#1B1918] dark:text-white">{activeSpot.shopName}</p>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400">
                      {activeSpot.city} · ETA {activeSpot.deliveryEta}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 4. UNIFIED "OUR MENU" + "MORE THAN PIZZA" + "SPECIAL OFFER" */}
      <div className="isolate relative overflow-hidden bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-white border-t border-stone-200 dark:border-stone-800/70 transition-colors duration-200">
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-[#EA6428]/5 dark:bg-[#EA6428]/10 blur-3xl"
          aria-hidden="true"
        />

        {/* 4A. FRESH FROM THE OVEN — OUR MENU */}
        <section className="relative z-[2] py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35 }}
            className="text-center space-y-3 mb-9"
          >
            <div className="flex justify-center">
              <span className="w-9 h-9 rounded-full border border-[#EA6428]/60 bg-[#EA6428]/10 flex items-center justify-center text-[#EA6428]">
                <Pizza className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center justify-center gap-4">
              <span className="hidden sm:block h-[1px] w-16 bg-gradient-to-r from-transparent to-[#EA6428]" />
              <span className="font-display text-xs font-semibold tracking-[0.22em] uppercase text-[#EA6428]">
                FRESH FROM THE OVEN
              </span>
              <span className="hidden sm:block h-[1px] w-16 bg-gradient-to-l from-transparent to-[#EA6428]" />
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-wide">
              <span className="text-[#1B1918] dark:text-white">OUR </span>
              <span className="text-[#EA6428]">MENU</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
              Discover our delicious range of handcrafted pizzas across Bangladesh, baked fresh with
              premium toppings.
            </p>
          </motion.div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-10">
            <button
              type="button"
              onClick={() => setActiveCategoryFilter('All')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all border ${
                activeCategoryFilter === 'All'
                  ? 'bg-[#EA6428] text-white border-[#EA6428] shadow-[0_0_20px_rgba(234,100,40,0.3)]'
                  : 'bg-white dark:bg-[#191513] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-[#EA6428]/60'
              }`}
            >
              <Pizza className="w-3.5 h-3.5" />
              All Pizzas
            </button>
            {PIZZA_CATEGORIES.map((cat) => {
              const active = activeCategoryFilter === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setActiveCategoryFilter(cat.name)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all border ${
                    active
                      ? 'bg-[#EA6428] text-white border-[#EA6428] shadow-[0_0_20px_rgba(234,100,40,0.3)]'
                      : 'bg-white dark:bg-[#191513] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-[#EA6428]/60'
                  }`}
                >
                  {getCategoryIcon(cat.name)}
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* 3-Column Featured Artisan Cards (6 Items) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategoryFilter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {displayedMenuItems.map((item) => {
                const isFav = favorites.includes(item.id);
                const rating = getItemRating(item);
                return (
                  <motion.article
                    key={item.id}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="group rounded-2xl border border-stone-200 dark:border-stone-800/90 bg-white dark:bg-[#191513] overflow-hidden flex flex-col shadow-md dark:shadow-lg hover:border-[#EA6428]/60 transition-colors"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-[#221D1A]">
                      <img
                        src={resolveDialPizzaImage(item)}
                        alt={item.itemName}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(item.id);
                        }}
                        aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                        className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-white/85 dark:bg-black/65 backdrop-blur-sm text-[#EA6428] flex items-center justify-center hover:scale-105 transition-transform shadow-sm"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#EA6428]' : ''}`} />
                      </button>
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        {item.vendorPlan === 'premium' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EA6428] text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 shadow-sm">
                            <Crown className="w-2.5 h-2.5" />
                            Premium
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-black/75 backdrop-blur-sm text-xs font-mono-tabular font-semibold text-[#1B1918] dark:text-white inline-flex items-center gap-1 border border-stone-200 dark:border-white/10 shadow-sm">
                          <Star className="w-3 h-3 fill-[#EA6428] text-[#EA6428]" />
                          {rating}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 text-center flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1">
                        <h3 className="font-semibold text-sm sm:text-base text-[#1B1918] dark:text-white line-clamp-1">
                          {item.itemName}
                        </h3>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {item.vendorName} · {item.location}
                        </p>
                      </div>
                      <p className="font-display text-2xl font-bold text-[#EA6428] font-mono-tabular">
                        ৳{item.price}
                      </p>
                      <div>
                        <button
                          type="button"
                          onClick={() => handleViewDetails(item)}
                          className="w-full py-2 rounded-full border border-[#EA6428]/70 text-[#EA6428] hover:bg-[#EA6428] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          View Details
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* Centered Explore Full Menu Pill with Flanking Orange Lines */}
          <div className="mt-10 flex items-center justify-center gap-5">
            <span className="hidden sm:block h-[1px] w-28 bg-gradient-to-r from-transparent to-[#EA6428]/60" />
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() =>
                navigate(
                  activeCategoryFilter === 'All'
                    ? '/menu'
                    : `/menu?category=${encodeURIComponent(activeCategoryFilter)}`
                )
              }
              className="px-7 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-[0_0_24px_rgba(234,100,40,0.35)] transition-colors"
            >
              Explore Full Menu
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
            <span className="hidden sm:block h-[1px] w-28 bg-gradient-to-l from-transparent to-[#EA6428]/60" />
          </div>
        </section>

        {/* 4B. WHY CHOOSE PIZZAHUB? — MORE THAN PIZZA, IT'S AN EXPERIENCE */}
        <section className="relative z-[2] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 relative flex justify-center"
            >
              <div className="relative w-full max-w-md">
                <div
                  className="pointer-events-none absolute -inset-3 rounded-3xl border-t-2 border-l-2 border-[#EA6428]/70 opacity-80"
                  aria-hidden="true"
                />
                <div className="relative rounded-2xl overflow-hidden shadow-xl border border-stone-200 dark:border-stone-800">
                  <img
                    src={IMG_HERO_MARGHERITA}
                    alt="Fresh artisan pizza pulled hot from wood-fired oven"
                    referrerPolicy="no-referrer"
                    className="w-full h-72 sm:h-80 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 dark:from-[#120F0D]/80 via-transparent to-transparent" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 space-y-5"
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#EA6428]">
                  WHY CHOOSE PIZZAHUB?
                </span>
                <span className="h-[1px] w-16 bg-gradient-to-r from-[#EA6428] to-transparent" />
              </div>

              <h2
                className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide leading-[1.12] text-[#1B1918] dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                MORE THAN PIZZA,
                <br />
                IT&apos;S AN <span className="text-[#EA6428]">EXPERIENCE</span>
              </h2>

              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-md">
                We use fresh farm ingredients, 48-hour fermented dough, and authentic wood-fired
                ovens across Dhaka, Chattogram, and Sylhet to deliver unforgettable slices.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-4 text-center space-y-2 hover:border-[#EA6428]/50 transition-colors shadow-sm">
                  <Leaf className="w-5 h-5 text-[#EA6428] mx-auto" />
                  <p className="text-xs font-medium text-[#1B1918] dark:text-stone-200 leading-snug">
                    Fresh
                    <br />
                    Ingredients
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-4 text-center space-y-2 hover:border-[#EA6428]/50 transition-colors shadow-sm">
                  <Bike className="w-5 h-5 text-[#EA6428] mx-auto" />
                  <p className="text-xs font-medium text-[#1B1918] dark:text-stone-200 leading-snug">
                    Fast
                    <br />
                    Delivery
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-4 text-center space-y-2 hover:border-[#EA6428]/50 transition-colors shadow-sm">
                  <Heart className="w-5 h-5 text-[#EA6428] mx-auto" />
                  <p className="text-xs font-medium text-[#1B1918] dark:text-stone-200 leading-snug">
                    Loved by
                    <br />
                    Thousands
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 4B-2. HOW PIZZAHUB WORKS */}
        <section className="relative z-[2] pb-14 pt-2 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35 }}
            className="text-center space-y-2 mb-8"
          >
            <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#EA6428]">
              SIMPLE 3-STEP FLOW
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#1B1918] dark:text-white">
              HOW <span className="text-[#EA6428]">PIZZAHUB</span> WORKS
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Browse Local Kitchens',
                desc: 'Filter wood-fired pizzas, sides, and beverages by category, neighborhood, or price.',
              },
              {
                step: '02',
                title: 'Schedule Your Delivery',
                desc: 'Pick your delivery date, share your address, and submit your order directly to the kitchen.',
              },
              {
                step: '03',
                title: 'Fresh From Oven to Door',
                desc: 'Follow live order status updates from Pending to Accepted in your Customer Dashboard.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.08 }}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191513] p-6 space-y-2.5 shadow-sm hover:border-[#EA6428]/50 transition-colors"
              >
                <span className="inline-block font-mono-tabular text-xs font-bold text-[#EA6428] tracking-widest">
                  STEP {item.step}
                </span>
                <h3 className="font-display text-lg font-bold uppercase text-[#1B1918] dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 4C. SPECIAL OFFER BANNER */}
        <section id="offers" className="relative z-[2] pb-12 pt-2 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35 }}
            className="rounded-2xl border border-[#EA6428]/70 bg-gradient-to-r from-white via-[#FFF8F4] to-[#FDEEE6] dark:from-[#1B1512] dark:via-[#191411] dark:to-[#231610] p-6 sm:px-10 sm:py-7 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md dark:shadow-[0_0_30px_rgba(234,100,40,0.12)]"
          >
            <div className="space-y-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2.5">
                <span className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EA6428]">
                  SPECIAL OFFER
                </span>
                <span className="hidden sm:block h-[1px] w-14 bg-gradient-to-r from-[#EA6428] to-transparent" />
              </div>
              <h3 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#1B1918] dark:text-white">
                GET <span className="text-[#EA6428]">20%</span> OFF
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                On your first order anywhere in Dhaka &amp; Chattogram
              </p>
            </div>

            <div className="hidden md:block h-14 w-[1px] bg-stone-200 dark:bg-stone-800" />

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 overflow-hidden shadow border border-stone-200 dark:border-transparent">
                <img
                  src={IMG_PIZZA_BIKE_MASCOT}
                  alt="Free Delivery Rider"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left">
                <p className="font-display text-lg font-bold uppercase leading-tight text-[#1B1918] dark:text-white">
                  Free
                  <br />
                  Delivery
                </p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => navigate('/menu')}
              className="px-7 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-[0_0_20px_rgba(234,100,40,0.35)] transition-colors whitespace-nowrap"
            >
              Order Now
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
