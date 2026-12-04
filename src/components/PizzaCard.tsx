import { useState } from 'react';
import { Crown, Heart, MapPin, Star, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveDialPizzaImage } from '../data/seedData';
import { MenuItem } from '../types/pizzahub';

interface PizzaCardProps {
  item: MenuItem;
  onViewDetails: (item: MenuItem) => void;
  highlightButton?: boolean;
}

export function PizzaCard({ item, onViewDetails, highlightButton = false }: PizzaCardProps) {
  const { favorites, toggleFavorite, reviews } = useApp();
  const [imgError, setImgError] = useState(false);

  const isFav = favorites.includes(item.id);
  const itemReviews = reviews.filter((r) => r.itemId === item.id);
  const avgRating =
    itemReviews.length > 0
      ? (itemReviews.reduce((sum, r) => sum + r.rating, 0) / itemReviews.length).toFixed(1)
      : item.avgRating
      ? item.avgRating.toFixed(1)
      : '4.8';

  const isVeg =
    item.category === 'Vegetarian Pizzas' ||
    item.category === 'Classic Pizzas' ||
    item.category === 'Sides & Appetizers' ||
    item.category === 'Beverages & Desserts';

  return (
    <article className="group h-full flex flex-col transition-transform duration-200 hover:-translate-y-1">
      {/* Top Pizza Photo Frame */}
      <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-stone-200 dark:bg-[#221D1A] shadow-sm">
        {!imgError && (item.images[0] || resolveDialPizzaImage(item)) ? (
          <img
            src={resolveDialPizzaImage(item)}
            alt={item.itemName}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
            <span className="font-display text-lg uppercase text-[#1B1918] dark:text-stone-200">
              {item.itemName}
            </span>
            <span className="text-xs text-stone-500 dark:text-stone-400 mt-1">{item.category}</span>
          </div>
        )}

        {item.vendorPlan === 'premium' && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#EA6428] text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 shadow-sm">
            <Crown className="w-2.5 h-2.5" />
            Premium
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(item.id);
          }}
          aria-label={
            isFav ? `Remove ${item.itemName} from favorites` : `Save ${item.itemName} to favorites`
          }
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 dark:bg-[#120F0D]/90 border border-stone-200 dark:border-stone-700/80 text-[#EA6428] flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#EA6428]' : ''}`} />
        </button>
      </div>

      {/* Overlapping Surface Card */}
      <div className="relative -mt-6 mx-3 flex-1 flex flex-col justify-between rounded-xl bg-white dark:bg-[#191513] border border-stone-200 dark:border-stone-800/80 px-3.5 pt-3.5 pb-6 text-center shadow-md dark:shadow-lg transition-colors">
        <span
          className={`absolute top-2.5 left-2.5 w-3.5 h-3.5 rounded-sm border flex items-center justify-center ${
            isVeg ? 'border-emerald-500' : 'border-[#EA6428]'
          }`}
          title={isVeg ? 'Vegetarian Friendly' : 'Meat / Specialty'}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isVeg ? 'bg-emerald-500' : 'bg-[#EA6428]'
            }`}
          />
        </span>

        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 text-[11px] font-mono-tabular text-stone-700 dark:text-stone-200">
          <Star className="w-3 h-3 fill-[#EA6428] text-[#EA6428]" />
          {avgRating}
        </span>

        <div className="pt-2 space-y-1">
          <h3 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[#1B1918] dark:text-[#F5F3EE] leading-tight line-clamp-1">
            {item.itemName}
          </h3>
          <p className="font-display text-xs font-semibold uppercase tracking-wider text-[#EA6428] font-mono-tabular">
            STARTING ৳{item.price}
          </p>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
            {item.category}
          </p>
          <div className="pt-1 space-y-0.5 text-[11px] text-stone-500 dark:text-stone-400">
            <p className="inline-flex items-center justify-center gap-1 max-w-full truncate">
              <Store className="w-3 h-3 shrink-0 text-stone-400 dark:text-stone-500" />
              <span className="truncate font-medium text-stone-700 dark:text-stone-200">
                {item.vendorName}
              </span>
            </p>
            <p className="flex items-center justify-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0 text-stone-400 dark:text-stone-500" />
              <span className="truncate">{item.location}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Centered Bottom Button */}
      <div className="-mt-3.5 flex justify-center relative z-[2]">
        <button
          type="button"
          onClick={() => onViewDetails(item)}
          className={`px-6 py-1.5 rounded-full font-display text-[11px] font-semibold uppercase tracking-wider shadow-sm transition-colors whitespace-nowrap ${
            highlightButton
              ? 'bg-[#EA6428] hover:bg-[#D55218] text-white'
              : 'bg-white dark:bg-[#221D1A] border border-stone-300 dark:border-stone-700 hover:bg-[#EA6428] hover:border-[#EA6428] hover:text-white text-[#1B1918] dark:text-[#F5F3EE]'
          }`}
        >
          VIEW DETAILS
        </button>
      </div>
    </article>
  );
}
