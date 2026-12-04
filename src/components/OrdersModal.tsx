import { useState } from 'react';
import { Heart, LogOut, Mail, Package, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { STORE_CONTACT_EMAIL } from '../data/catalog';
import { useViewport } from '../hooks/useViewport';
import { SafeImage } from './SafeImage';

export function OrdersModal() {
  const {
    isOrdersOpen,
    setIsOrdersOpen,
    user,
    isAdmin,
    setIsAdminView,
    signInWithGoogle,
    signOutUser,
    orders,
    cancelOrder,
    syncCatalogToFirestore,
    wishlist,
    products,
    setActiveProduct,
  } = useStore();

  const { isMobile } = useViewport();
  const [tab, setTab] = useState<'orders' | 'wishlist'>('orders');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  if (!isOrdersOpen) return null;

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    try {
      await syncCatalogToFirestore();
    } finally {
      setSyncingCatalog(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs ${
          isMobile ? 'p-0' : 'p-4'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Account, Wishlist & Live Orders"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`w-full bg-[#FAF9F6] dark:bg-[#121211] border-stone-200 dark:border-stone-800 flex flex-col overflow-hidden shadow-2xl ${
            isMobile
              ? 'h-dvh rounded-none border-0'
              : 'max-w-2xl max-h-[88dvh] rounded-xl border'
          }`}
        >
          {/* Header */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#171614] dark:text-[#F2EFE9] truncate">
                {user ? user.displayName || 'Your Aura Collective Account' : 'Account & Saved Purses'}
              </h2>
              {user && (
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                  {user.email}
                  {isAdmin ? ' · Studio Admin' : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {user && (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  aria-label="Sign out"
                  className="p-2 rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:text-[#171614] dark:hover:text-white cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOrdersOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-md text-stone-500 hover:text-[#171614] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Segmented Tabs */}
          <div className="px-4 sm:px-6 pt-3.5 sm:pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-stone-200/70 dark:bg-[#1C1B19] max-w-full overflow-x-auto">
              <button
                type="button"
                onClick={() => setTab('orders')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'orders'
                    ? 'bg-white dark:bg-[#2C2A27] text-[#171614] dark:text-[#F2EFE9]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Live Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('wishlist')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'wishlist'
                    ? 'bg-white dark:bg-[#2C2A27] text-[#171614] dark:text-[#F2EFE9]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Wishlist ({wishlist.length})
              </button>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsOrdersOpen(false);
                    setIsAdminView(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211] hover:opacity-90 cursor-pointer"
                >
                  Open Admin Studio
                </button>
                <button
                  type="button"
                  onClick={() => void handleSyncCatalog()}
                  disabled={syncingCatalog}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-[#171614] dark:text-[#F2EFE9] hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingCatalog ? 'animate-spin' : ''}`} />
                  <span>{syncingCatalog ? 'Syncing...' : 'Sync Catalog'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
            {tab === 'orders' ? (
              !user ? (
                <div className="py-12 text-center space-y-4">
                  <Package className="w-8 h-8 mx-auto text-stone-400" />
                  <div>
                    <p className="font-display text-2xl text-[#171614] dark:text-[#F2EFE9]">
                      Sign in to sync your studio orders
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 max-w-sm mx-auto">
                      Access your shopping bag, custom strap preferences, and live order fulfillment updates across devices.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-5 py-2.5 rounded-md bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211] text-sm font-semibold cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center text-sm text-stone-500 dark:text-stone-400">
                  No orders placed yet. Your future AURA COLLECTIVE STORE dispatches will appear here in real time.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono-tabular text-xs font-semibold text-[#171614] dark:text-[#F2EFE9]">
                            {order.id}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-stone-400">
                            {order.customerName} · {order.city} ·{' '}
                            {order.paymentMethod === 'UPI' ? 'Online Payment (UPI)' : order.paymentMethod}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-semibold text-[#9E3A2B] dark:text-[#D46A57]">
                            Status: {order.status}
                          </span>
                          <p className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                            ₹{order.totalAmount.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-stone-600 dark:text-stone-300">
                        {order.itemsSummary}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800 text-xs">
                        {order.status === 'Placed' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void cancelOrder(order.id)}
                              className="font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                            >
                              Cancel Order
                            </button>
                            <span className="text-stone-500 dark:text-stone-400 inline-flex items-center gap-1.5">
                              <span>Need changes or follow-up order?</span>
                              <a
                                href={`mailto:${STORE_CONTACT_EMAIL}?subject=${encodeURIComponent(`Order Inquiry: ${order.id}`)}`}
                                className="inline-flex items-center gap-1 font-medium text-[#9E3A2B] dark:text-[#D46A57] hover:underline"
                              >
                                <Mail className="w-3 h-3" />
                                <span>{STORE_CONTACT_EMAIL}</span>
                              </a>
                            </span>
                          </>
                        ) : (
                          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-stone-500 dark:text-stone-400">
                            <span>
                              {order.status === 'Cancelled'
                                ? 'Order cancelled. To reorder or ask a question:'
                                : `Order announced by studio (${order.status}). To modify or place another order:`}
                            </span>
                            <a
                              href={`mailto:${STORE_CONTACT_EMAIL}?subject=${encodeURIComponent(`Order Support: ${order.id}`)}`}
                              className="inline-flex items-center gap-1 font-medium text-[#9E3A2B] dark:text-[#D46A57] hover:underline"
                            >
                              <Mail className="w-3 h-3" />
                              <span>{STORE_CONTACT_EMAIL}</span>
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : wishlist.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Heart className="w-7 h-7 mx-auto text-stone-400" />
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  No purses saved yet. Tap the heart icon on any handbag to keep it here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {wishlist.map((w) => {
                  const full = products.find((p) => p.id === w.productId);
                  return (
                    <button
                      key={w.productId}
                      type="button"
                      onClick={() => {
                        if (full) {
                          setIsOrdersOpen(false);
                          setActiveProduct(full);
                        }
                      }}
                      className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 text-left hover:border-stone-400 transition-colors cursor-pointer"
                    >
                      <div className="w-16 h-16 rounded-md overflow-hidden bg-stone-100 dark:bg-stone-900 shrink-0">
                        <SafeImage
                          src={w.imageUrl}
                          alt={w.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9] truncate">
                          {w.title}
                        </p>
                        <p className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                          ₹{w.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
