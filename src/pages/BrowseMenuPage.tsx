import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flame,
  Leaf,
  MapPin,
  Pizza,
  RotateCcw,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LOCATIONS_LIST, PIZZA_CATEGORIES } from '../data/seedData';
import { useApp } from '../context/AppContext';
import { PizzaCard } from '../components/PizzaCard';
import { MenuItem } from '../types/pizzahub';

interface MenuQueryResponse {
  items: MenuItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categoryCounts: Record<string, number>;
  locations: string[];
}

const PAGE_LIMIT = 8;

function filterAndSortApprovedItems(
  approved: MenuItem[],
  reviews: ReturnType<typeof useApp>['reviews'],
  opts: {
    search: string;
    category: string;
    locationFilter: string;
    sortBy: 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';
    page: number;
  }
) {
  const counts: Record<string, number> = { All: approved.length };
  for (const cat of PIZZA_CATEGORIES) {
    counts[cat.name] = approved.filter((m) => m.category === cat.name).length;
  }

  const q = opts.search.trim().toLowerCase();
  const filtered = approved.filter((m) => {
    if (opts.category !== 'All' && m.category !== opts.category) return false;
    if (
      opts.locationFilter !== 'All' &&
      m.location.toLowerCase() !== opts.locationFilter.toLowerCase()
    ) {
      return false;
    }
    if (q) {
      return (
        m.itemName.toLowerCase().includes(q) ||
        m.vendorName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getRating = (item: MenuItem) => {
    const revs = reviews.filter((r) => r.itemId === item.id);
    if (revs.length > 0) {
      return revs.reduce((sum, r) => sum + r.rating, 0) / revs.length;
    }
    return item.avgRating ?? 4.8;
  };

  filtered.sort((a, b) => {
    if (opts.sortBy === 'price_asc') return a.price - b.price;
    if (opts.sortBy === 'price_desc') return b.price - a.price;
    if (opts.sortBy === 'rating_desc') return getRating(b) - getRating(a);
    if (a.vendorPlan === 'premium' && b.vendorPlan !== 'premium') return -1;
    if (a.vendorPlan !== 'premium' && b.vendorPlan === 'premium') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const nextTotal = filtered.length;
  const nextTotalPages = Math.max(1, Math.ceil(nextTotal / PAGE_LIMIT));
  const safePage = Math.min(opts.page, nextTotalPages);
  const start = (safePage - 1) * PAGE_LIMIT;
  const locs = approved.map((m) => m.location).filter(Boolean);

  return {
    items: filtered.slice(start, start + PAGE_LIMIT),
    total: nextTotal,
    totalPages: nextTotalPages,
    categoryCounts: counts,
    locations: locs.length > 0 ? Array.from(new Set([...LOCATIONS_LIST, ...locs])) : LOCATIONS_LIST,
  };
}

export function BrowseMenuPage() {
  const { apiFetch, menuItems, reviews, queryString, navigate, currentUser, addToast } = useApp();

  const initialParams = useMemo(() => new URLSearchParams(queryString), [queryString]);
  const [search, setSearch] = useState(initialParams.get('search') || '');
  const [category, setCategory] = useState(initialParams.get('category') || 'All');
  const [locationFilter, setLocationFilter] = useState(initialParams.get('location') || 'All');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating_desc'>(
    'featured'
  );
  const [page, setPage] = useState(1);

  const initialApproved = useMemo(
    () => menuItems.filter((m) => m.status === 'approved'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialSnapshot = useMemo(
    () =>
      filterAndSortApprovedItems(initialApproved, reviews, {
        search: initialParams.get('search') || '',
        category: initialParams.get('category') || 'All',
        locationFilter: initialParams.get('location') || 'All',
        sortBy: 'featured',
        page: 1,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [items, setItems] = useState<MenuItem[]>(initialSnapshot.items);
  const [total, setTotal] = useState(initialSnapshot.total);
  const [totalPages, setTotalPages] = useState(initialSnapshot.totalPages);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(
    initialSnapshot.categoryCounts
  );
  const [serverLocations, setServerLocations] = useState<string[]>(initialSnapshot.locations);
  const [isLoading, setIsLoading] = useState(initialApproved.length === 0);
  const [fetchError, setFetchError] = useState('');
  const [reloadSeq, setReloadSeq] = useState(0);

  const prevSearchTrimmedRef = useRef(search.trim());
  const hasRenderedItemsRef = useRef(initialSnapshot.items.length > 0);
  hasRenderedItemsRef.current = items.length > 0;

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    if (params.has('search')) setSearch(params.get('search') || '');
    if (params.has('category')) setCategory(params.get('category') || 'All');
    if (params.has('location')) setLocationFilter(params.get('location') || 'All');
    setPage(1);
  }, [queryString]);

  useEffect(() => {
    let active = true;
    const trimmedSearch = search.trim();
    const searchChanged = trimmedSearch !== prevSearchTrimmedRef.current;
    prevSearchTrimmedRef.current = trimmedSearch;

    const approvedNow = menuItems.filter((m) => m.status === 'approved');
    if (approvedNow.length > 0 && !hasRenderedItemsRef.current) {
      const instant = filterAndSortApprovedItems(approvedNow, reviews, {
        search,
        category,
        locationFilter,
        sortBy,
        page,
      });
      setItems(instant.items);
      setTotal(instant.total);
      setTotalPages(instant.totalPages);
      setCategoryCounts(instant.categoryCounts);
      setServerLocations(instant.locations);
      setIsLoading(false);
    }

    const runFetch = async () => {
      if (!hasRenderedItemsRef.current && approvedNow.length === 0) {
        setIsLoading(true);
      }
      setFetchError('');

      const params = new URLSearchParams();
      if (trimmedSearch) params.set('search', trimmedSearch);
      if (category !== 'All') params.set('category', category);
      if (locationFilter !== 'All') params.set('location', locationFilter);
      params.set('sort', sortBy);
      params.set('page', String(page));
      params.set('limit', String(PAGE_LIMIT));

      let res = await apiFetch<MenuQueryResponse>(`/api/menu?${params.toString()}`);
      if (!active) return;

      if (!res.ok || !res.data || !Array.isArray(res.data.items)) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        if (!active) return;
        res = await apiFetch<MenuQueryResponse>(`/api/menu?${params.toString()}`);
        if (!active) return;
      }

      if (res.ok && res.data && Array.isArray(res.data.items)) {
        setItems(res.data.items);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
        setCategoryCounts(res.data.categoryCounts || {});
        if (res.data.locations && res.data.locations.length > 0) {
          setServerLocations(Array.from(new Set([...LOCATIONS_LIST, ...res.data.locations])));
        }
      } else {
        const approved = menuItems.filter((m) => m.status === 'approved');
        if (approved.length > 0) {
          const fallback = filterAndSortApprovedItems(approved, reviews, {
            search,
            category,
            locationFilter,
            sortBy,
            page,
          });
          setItems(fallback.items);
          setTotal(fallback.total);
          setTotalPages(fallback.totalPages);
          setCategoryCounts(fallback.categoryCounts);
          setServerLocations(fallback.locations);
        } else if (!hasRenderedItemsRef.current) {
          setFetchError(res.error || 'Could not load pizza menu items.');
        }
      }
      setIsLoading(false);
    };

    const delayMs = searchChanged ? 140 : 0;
    const timer = setTimeout(() => {
      void runFetch();
    }, delayMs);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [apiFetch, menuItems, reviews, search, category, locationFilter, sortBy, page, reloadSeq]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        setReloadSeq((s) => s + 1);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setLocationFilter('All');
    setSortBy('featured');
    setPage(1);
    navigate('/menu', { replace: true });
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

  const hasAnyFilter =
    Boolean(search.trim()) ||
    category !== 'All' ||
    locationFilter !== 'All' ||
    sortBy !== 'featured';

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-screen py-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Page Header Banner */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#EA6428]">
              Explore Local Ovens
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1B1918] dark:text-white">
              Browse Pizza Menu
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Search freshly baked pizzas, sides, and beverages across Bangladesh by name, style,
              location, or price.
            </p>
          </div>
          <div className="font-mono-tabular text-sm text-stone-700 dark:text-stone-300 shrink-0">
            <span className="font-bold text-2xl text-[#EA6428]">{total}</span>{' '}
            <span>{total === 1 ? 'item' : 'items'} available</span>
          </div>
        </div>

        {/* Clean Search + Location + Sort + Category Filter Bar */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search pizza, topping, crust, or pizzeria..."
                aria-label="Search pizza menu"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:border-[#EA6428]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#1B1918] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filter by Location */}
            <div className="md:col-span-3 relative">
              <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by location"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
              >
                <option value="All">All Locations</option>
                {serverLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div className="md:col-span-3 relative">
              <ArrowUpDown className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(
                    e.target.value as 'featured' | 'price_asc' | 'price_desc' | 'rating_desc'
                  );
                  setPage(1);
                }}
                aria-label="Sort menu items"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-800 bg-[#F6F3EC] dark:bg-[#120F0D] text-sm text-[#1B1918] dark:text-[#F5F3EE] focus:outline-none focus:border-[#EA6428]"
              >
                <option value="featured">Featured First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating_desc">Top Rated</option>
              </select>
            </div>
          </div>

          {/* Interactive Pizza Category Filter Pills */}
          <div className="flex items-start justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border inline-flex items-center gap-1.5 ${
                  category === 'All'
                    ? 'bg-[#EA6428] text-white border-[#EA6428]'
                    : 'bg-[#F6F3EC] dark:bg-[#120F0D] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-800 hover:border-[#EA6428]'
                }`}
              >
                <Pizza className="w-3.5 h-3.5" />
                All Menu ({categoryCounts['All'] ?? total})
              </button>
              {PIZZA_CATEGORIES.map((cat) => {
                const active = category === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => {
                      setCategory(cat.name);
                      setPage(1);
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#EA6428] text-white border-[#EA6428]'
                        : 'bg-[#F6F3EC] dark:bg-[#120F0D] text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-800 hover:border-[#EA6428]'
                    }`}
                  >
                    {cat.name === 'Classic Pizzas' && <Pizza className="w-3.5 h-3.5" />}
                    {cat.name === 'Vegetarian Pizzas' && <Leaf className="w-3.5 h-3.5" />}
                    {cat.name === 'Meat Lovers' && <Flame className="w-3.5 h-3.5" />}
                    {cat.name === 'Specialty / Gourmet Pizzas' && <Sparkles className="w-3.5 h-3.5" />}
                    {cat.name === 'Sides & Appetizers' && <UtensilsCrossed className="w-3.5 h-3.5" />}
                    {cat.name === 'Beverages & Desserts' && <Coffee className="w-3.5 h-3.5" />}
                    {cat.name} ({categoryCounts[cat.name] ?? 0})
                  </button>
                );
              })}
            </div>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA6428] hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeleton State */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-stone-200 dark:bg-[#221D1A]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-stone-200 dark:bg-[#221D1A] rounded" />
                  <div className="h-6 w-2/3 bg-stone-200 dark:bg-[#221D1A] rounded" />
                  <div className="h-3 w-1/2 bg-stone-200 dark:bg-[#221D1A] rounded" />
                  <div className="pt-3 flex justify-between items-center">
                    <div className="h-5 w-16 bg-stone-200 dark:bg-[#221D1A] rounded" />
                    <div className="h-8 w-24 bg-stone-200 dark:bg-[#221D1A] rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          /* Error State */
          <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#191513] p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400">
              <X className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
              Unable to Load Menu
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
              {fetchError}
            </p>
            <button
              type="button"
              onClick={() => setReloadSeq((n) => n + 1)}
              className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : items.length === 0 ? (
          /* Empty State */
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#F6F3EC] dark:bg-[#221D1A] flex items-center justify-center text-[#EA6428]">
              <Pizza className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase text-[#1B1918] dark:text-white">
              No Items Found
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
              No active menu items matched your current search or filter criteria. Try resetting
              your filters to explore all local kitchens.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="px-6 py-2.5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
              {items.map((item, idx) => (
                <PizzaCard
                  key={item.id}
                  item={item}
                  onViewDetails={handleViewDetails}
                  highlightButton={idx === 0}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#191513] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center gap-1 hover:border-[#EA6428] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>
                <span className="text-xs font-mono-tabular text-stone-600 dark:text-stone-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-4 py-2 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#191513] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center gap-1 hover:border-[#EA6428] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
