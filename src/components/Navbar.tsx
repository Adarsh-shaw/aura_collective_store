import { useState } from 'react';
import {
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import type { CategoryName } from '../types/store';

interface NavbarProps {
  onFocusSearch: () => void;
}

export function Navbar({ onFocusSearch }: NavbarProps) {
  const {
    darkMode,
    toggleDarkMode,
    user,
    isAdmin,
    setIsAdminView,
    cartCount,
    setIsCartOpen,
    setIsOrdersOpen,
    setSelectedCategory,
    setSelectedCollection,
  } = useStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateCategory = (cat: CategoryName | 'All') => {
    setSelectedCategory(cat);
    setSelectedCollection('All');
    setMobileMenuOpen(false);
    const el = document.getElementById('collections');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="sticky top-0 z-40">
      {bannerVisible && (
        <div className="h-8 bg-[#171614] dark:bg-[#1C1B19] text-[#FAF9F6] text-xs flex items-center justify-center px-10 relative border-b border-stone-800">
          <p className="truncate text-center tracking-wide">
            Small-batch leather &amp; canvas purses · Complimentary shipping over ₹1,999 · ₹20 Off on Online Payment
          </p>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-stone-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="h-14 md:h-16 bg-[#FAF9F6]/95 dark:bg-[#121211]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80 transition-colors">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Single-element Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 -ml-2 text-[#171614] dark:text-[#F2EFE9] hover:opacity-75 transition-opacity"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-display text-lg sm:text-xl font-semibold tracking-[0.12em] uppercase text-[#171614] dark:text-[#F2EFE9] whitespace-nowrap shrink-0"
            >
              AURA COLLECTIVE STORE
            </a>
          </div>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <button
              type="button"
              onClick={() => navigateCategory('All')}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => navigateCategory('Totes')}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Totes
            </button>
            <button
              type="button"
              onClick={() => navigateCategory('Crossbody')}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Crossbody
            </button>
            <button
              type="button"
              onClick={() => navigateCategory('Clutches')}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clutches
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('atelier')}
              className="hover:text-[#9E3A2B] dark:hover:text-[#D46A57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Atelier
            </button>
          </nav>

          {/* Zone 3: Utility affordances & primary Bag action */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onFocusSearch}
              aria-label="Search handbags"
              className="p-2.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsOrdersOpen(true)}
              aria-label="Account, wishlist, and orders"
              className="p-2.5 rounded-md text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <User className="w-4 h-4" />
              {user && (
                <span className="hidden lg:inline text-xs font-medium max-w-[90px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsAdminView(true)}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-md border border-[#9E3A2B] dark:border-[#D46A57] text-[#9E3A2B] dark:text-[#D46A57] text-xs font-semibold hover:bg-[#9E3A2B]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin Studio
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="ml-1 px-3.5 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#171614] text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Bag</span>
              <span className="font-mono-tabular">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="md:hidden bg-[#FAF9F6] dark:bg-[#121211] border-b border-stone-200 dark:border-stone-800 px-6 py-5 space-y-3"
            >
              {(['All', 'Totes', 'Crossbody', 'Clutches'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => navigateCategory(cat)}
                  className="block w-full text-left py-2 text-base font-medium text-[#171614] dark:text-[#F2EFE9] border-b border-stone-200/60 dark:border-stone-800/60"
                >
                  {cat === 'All' ? 'All Collections' : cat}
                </button>
              ))}
              <button
                type="button"
                onClick={() => scrollToSection('atelier')}
                className="block w-full text-left py-2 text-base font-medium text-[#171614] dark:text-[#F2EFE9] border-b border-stone-200/60 dark:border-stone-800/60"
              >
                Atelier &amp; Leather Craft
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsAdminView(true);
                  }}
                  className="block w-full text-left py-2 text-base font-medium text-[#9E3A2B] dark:text-[#D46A57]"
                >
                  Owner Admin Studio
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
