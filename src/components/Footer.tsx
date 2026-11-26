import { useStore } from '../context/StoreContext';
import { STORE_CONTACT_EMAIL, STORE_NAME } from '../data/catalog';
import type { CategoryName, CollectionName } from '../types/store';

export function Footer() {
  const { setSelectedCategory, setSelectedCollection, setIsAdminView } = useStore();

  const jumpToCollection = (col: CollectionName) => {
    setSelectedCategory('All');
    setSelectedCollection(col);
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
  };

  const jumpToCategory = (cat: CategoryName) => {
    setSelectedCollection('All');
    setSelectedCategory(cat);
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-stone-200 dark:border-stone-800 bg-white/70 dark:bg-[#171614] text-stone-600 dark:text-stone-400">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <p className="font-display text-xl font-semibold tracking-[0.12em] uppercase text-[#171614] dark:text-[#F2EFE9]">
            {STORE_NAME}
          </p>
          <p className="text-xs leading-relaxed max-w-xs">
            Independent leather and woven canvas purse house crafting small-batch totes, saddle
            crossbodies, and sculpted evening clutches.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#171614] dark:text-[#F2EFE9] mb-3">
            Collections
          </p>
          <ul className="space-y-2 text-xs">
            {(['Atelier', 'Structured', 'Canvas Edit', 'Evening Silk', 'Minimalist', 'Woven'] as const).map(
              (col) => (
                <li key={col}>
                  <button
                    type="button"
                    onClick={() => jumpToCollection(col)}
                    className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors cursor-pointer"
                  >
                    {col}
                  </button>
                </li>
              )
            )}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#171614] dark:text-[#F2EFE9] mb-3">
            Silhouettes
          </p>
          <ul className="space-y-2 text-xs">
            {(['Totes', 'Crossbody', 'Clutches'] as const).map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => jumpToCategory(cat)}
                  className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors cursor-pointer"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[#171614] dark:text-[#F2EFE9] mb-3">
            Contact & Studio
          </p>
          <p>
            <a
              href={`mailto:${STORE_CONTACT_EMAIL}`}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors font-medium text-[#171614] dark:text-[#F2EFE9]"
            >
              {STORE_CONTACT_EMAIL}
            </a>
          </p>
          <p>Small-Batch Leather Atelier & Dispatch</p>
          <p>Mon – Sat · 10:30 AM – 7:00 PM IST</p>
          <button
            type="button"
            onClick={() => setIsAdminView(true)}
            className="pt-1 inline-block font-medium text-[#9E3A2B] dark:text-[#D46A57] hover:underline cursor-pointer"
          >
            Owner Admin Studio
          </button>
        </div>
      </div>

      <div className="border-t border-stone-200 dark:border-stone-800 px-4 sm:px-8 py-4 text-xs text-center text-stone-500 dark:text-stone-400">
        © {new Date().getFullYear()} {STORE_NAME} · {STORE_CONTACT_EMAIL}
      </div>
    </footer>
  );
}
