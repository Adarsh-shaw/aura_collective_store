/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminPage } from './components/AdminPage';
import { AtelierSection } from './components/AtelierSection';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { OrdersModal } from './components/OrdersModal';
import { ProductModal } from './components/ProductModal';
import { StoreProvider, useStore } from './context/StoreContext';

function StorefrontShell() {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { toastMessage, isAdminView } = useStore();

  const handleFocusSearch = () => {
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 250);
  };

  return (
    <>
      {isAdminView ? (
        <AdminPage />
      ) : (
        <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9] transition-colors">
          <Navbar onFocusSearch={handleFocusSearch} />

          <main className="flex-1">
            <HeroSection />
            <CatalogSection searchInputRef={searchInputRef} />
            <AtelierSection />
          </main>

          <Footer />

          <ProductModal />
          <CartDrawer />
          <OrdersModal />
        </div>
      )}

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg bg-[#171614] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#171614] text-xs font-medium shadow-lg"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <StoreProvider>
          <StorefrontShell />
        </StoreProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
