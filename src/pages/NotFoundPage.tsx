import { Pizza } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function NotFoundPage() {
  const { navigate } = useApp();

  return (
    <div className="bg-[#F6F3EC] dark:bg-[#120F0D] text-[#1B1918] dark:text-[#F5F3EE] min-h-[75vh] flex items-center justify-center px-4 py-16 transition-colors duration-200">
      <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-8 sm:p-10 text-center space-y-5 shadow-xl">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#F6F3EC] dark:bg-[#221D1A] flex items-center justify-center text-[#EA6428]">
          <Pizza className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <p className="font-mono-tabular text-sm font-bold text-[#EA6428]">404 ERROR</p>
          <h1 className="font-display text-3xl font-bold uppercase text-[#1B1918] dark:text-white">
            Slice Not Found
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            The page you&apos;re looking for doesn&apos;t exist or has been moved out of the oven.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 py-2.5 px-5 rounded-full bg-[#EA6428] hover:bg-[#D55218] text-white text-xs font-semibold uppercase tracking-wide transition-colors"
          >
            Go Home
          </button>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="flex-1 py-2.5 px-5 rounded-full border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold uppercase tracking-wide hover:border-[#EA6428] transition-colors"
          >
            Browse Menu
          </button>
        </div>
      </div>
    </div>
  );
}
