import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Layers,
  LogOut,
  MapPin,
  Minus,
  Moon,
  Package,
  Pencil,
  Phone,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { STORE_NAME } from '../data/catalog';
import {
  BLUEPRINT_LIMITS,
  type CategoryName,
  type CollectionName,
  type OrderItem,
  type OrderStatus,
  type Product,
} from '../types/store';
import { SafeImage } from './SafeImage';

type AdminTab = 'upload' | 'inventory' | 'orders';

const STUDIO_IMAGES = [
  {
    label: 'Valence Structured Tote',
    url: '/src/assets/images/purse_tote_structured_1795556410907.jpg',
  },
  {
    label: 'Solis Saddle Crossbody',
    url: '/src/assets/images/purse_crossbody_saddle_1795556411357.jpg',
  },
  {
    label: 'Celeste Evening Clutch',
    url: '/src/assets/images/purse_clutch_evening_1795556411996.jpg',
  },
  {
    label: 'Nocturne Crescent Bag',
    url: '/src/assets/images/purse_shoulder_crescent_1795556412303.jpg',
  },
  {
    label: 'Solstice Canvas Tote',
    url: '/src/assets/images/purse_woven_canvas_1795556412996.jpg',
  },
  {
    label: 'Verve Mini Bucket',
    url: '/src/assets/images/purse_mini_bucket_1795556413022.jpg',
  },
  {
    label: 'Aura Sculpted Tote',
    url: '/src/assets/images/hero_aura_handbags_1795556410537.jpg',
  },
  {
    label: 'Leather Atelier Craft',
    url: '/src/assets/images/atelier_leather_craft_1795556414280.jpg',
  },
];

const ALL_COLLECTIONS: CollectionName[] = [
  'Atelier',
  'Structured',
  'Canvas Edit',
  'Evening Silk',
  'Minimalist',
  'Monogram',
  'Woven',
];

const ALL_CATEGORIES: CategoryName[] = ['Totes', 'Crossbody', 'Clutches'];

const BAG_SIZES = ['Mini', 'Medium', 'Carryall', 'Custom Strap & Monogram'];
const CLUTCH_SIZES = ['Standard Clutch', 'With Chain Strap', 'Custom Monogram'];

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function formatDateTime(date?: Date): string {
  if (!date) return 'Syncing timestamp...';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const EMPTY_FORM: Product = {
  id: '',
  title: '',
  collection: 'Atelier',
  category: 'Totes',
  price: 2999,
  originalPrice: undefined,
  stock: 10,
  description: '',
  fabric: 'Full-Grain Pebble Vegetable-Tanned Leather',
  artisanNote: 'Hand-assembled edge-painted seams with brushed brass hardware.',
  imageUrl: STUDIO_IMAGES[0].url,
  sizes: ['Medium', 'Carryall', 'Custom Strap & Monogram'],
  tag: 'Small Batch',
  active: true,
};

export function AdminPage() {
  const {
    darkMode,
    toggleDarkMode,
    user,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    setIsAdminView,
    allProducts,
    firestoreProductIds,
    upsertProduct,
    updateProductStock,
    toggleProductActive,
    deleteProduct,
    syncCatalogToFirestore,
    orders,
    updateOrderStatusAsAdmin,
    fetchOrderItems,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('upload');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Product>(EMPTY_FORM);
  const [idTouched, setIdTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<CategoryName | 'All'>('All');
  const [syncingAll, setSyncingAll] = useState(false);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [orderItemsMap, setOrderItemsMap] = useState<Record<string, OrderItem[]>>({});
  const fetchingOrdersRef = useRef<Set<string>>(new Set());

  // Auto-generate slug ID while creating a new product unless manually edited
  useEffect(() => {
    if (!editingId && !idTouched) {
      setForm((prev) => ({
        ...prev,
        id: slugifyId(prev.title),
      }));
    }
  }, [form.title, editingId, idTouched]);

  // Automatically fetch line items for all orders when viewing Live Orders
  useEffect(() => {
    if (activeTab !== 'orders' || !isAdmin || orders.length === 0) return;

    for (const order of orders) {
      if (orderItemsMap[order.id] || fetchingOrdersRef.current.has(order.id)) {
        continue;
      }
      fetchingOrdersRef.current.add(order.id);
      void fetchOrderItems(order.id)
        .then((items) => {
          setOrderItemsMap((prev) => ({ ...prev, [order.id]: items }));
        })
        .finally(() => {
          fetchingOrdersRef.current.delete(order.id);
        });
    }
  }, [activeTab, isAdmin, orders, orderItemsMap, fetchOrderItems]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      const catOk = invCategory === 'All' || p.category === invCategory;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allProducts, invSearch, invCategory]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'All' || o.status === orderStatusFilter;
      const qOk =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const productLookup = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of allProducts) {
      map.set(p.id, p);
    }
    return map;
  }, [allProducts]);

  const stats = useMemo(() => {
    const activeCount = allProducts.filter((p) => p.active).length;
    const lowStock = allProducts.filter((p) => p.active && p.stock < 5).length;
    const openOrders = orders.filter(
      (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
    ).length;
    return {
      total: allProducts.length,
      activeCount,
      lowStock,
      syncedCount: firestoreProductIds.length,
      openOrders,
    };
  }, [allProducts, firestoreProductIds, orders]);

  const handleToggleSize = (size: string) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(size);
      if (exists) {
        if (prev.sizes.length === 1) return prev;
        return { ...prev, sizes: prev.sizes.filter((s) => s !== size) };
      }
      if (prev.sizes.length >= 10) return prev;
      return { ...prev, sizes: [...prev.sizes, size] };
    });
  };

  const handleStartEdit = (product: Product) => {
    setEditingId(product.id);
    setIdTouched(true);
    setForm({
      ...product,
      originalPrice: product.originalPrice || undefined,
      tag: product.tag || '',
    });
    setFormError(null);
    setFormSuccess(null);
    setActiveTab('upload');
  };

  const handleResetForm = () => {
    setEditingId(null);
    setIdTouched(false);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormSuccess(null);
    setActiveTab('upload');
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSaving(true);
    try {
      await upsertProduct(form);
      setFormSuccess(
        editingId
          ? `Updated "${form.title}" in Firestore.`
          : `Published "${form.title}" to the live storefront.`
      );
      if (!editingId) {
        setForm(EMPTY_FORM);
        setIdTouched(false);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDefaults = async () => {
    setSyncingAll(true);
    try {
      await syncCatalogToFirestore();
    } finally {
      setSyncingAll(false);
    }
  };

  // Owner Gate: If not signed in or not an authorized owner account
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9] flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsAdminView(false)}
            className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-[#171614] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </button>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle color theme"
            className="p-2 rounded-md border border-stone-200 dark:border-stone-800 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full p-8 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-5">
            <div className="flex items-center gap-2.5 text-[#9E3A2B] dark:text-[#D46A57]">
              <ShieldAlert className="w-5 h-5" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">
                {STORE_NAME} · Owner Studio
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold text-[#171614] dark:text-[#F2EFE9]">
              {user ? 'Owner Account Required' : 'Owner Studio Sign In'}
            </h1>

            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {user
                ? `You are signed in as ${user.email}. Uploading products and inspecting full customer orders is restricted to authorized ${STORE_NAME} studio owners.`
                : `Sign in with an authorized ${STORE_NAME} owner Google account to publish handbags, manage stock, and view full order details in real time.`}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {!user ? (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="flex-1 py-2.5 px-4 rounded-md bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211] text-sm font-semibold cursor-pointer"
                >
                  Sign in with Google
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="flex-1 py-2.5 px-4 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-sm font-semibold cursor-pointer"
                >
                  Switch Google Account
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAdminView(false)}
                className="py-2.5 px-4 rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium cursor-pointer"
              >
                Return to Store
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const sizePool = form.category === 'Clutches' ? CLUTCH_SIZES : BAG_SIZES;

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9] flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-semibold tracking-[0.1em] uppercase">
                AURA COLLECTIVE
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Owner Admin Studio
              </p>
            </div>
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="lg:hidden p-2 rounded-md border border-stone-200 dark:border-stone-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <nav aria-label="Admin sections" className="flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{editingId ? 'Edit Purse' : 'Upload Purse'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Inventory ({allProducts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Live Orders ({orders.length})</span>
            </button>
          </nav>
        </div>

        <div className="hidden lg:block p-5 border-t border-stone-200 dark:border-stone-800 space-y-3">
          <div className="text-xs text-stone-500 dark:text-stone-400">
            <p className="font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
              {user.displayName || 'Studio Owner'}
            </p>
            <p className="truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAdminView(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-stone-200 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              aria-label="Sign out"
              className="p-2 rounded-md border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-[#171614] dark:hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F6]/90 dark:bg-[#121211]/90 flex items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 truncate">
            <span>{STORE_NAME}</span>
            <span className="mx-2">/</span>
            <span>Owner Studio</span>
            <span className="mx-2">/</span>
            <span className="text-[#171614] dark:text-[#F2EFE9] font-medium">
              {activeTab === 'upload'
                ? editingId
                  ? 'Edit Handbag'
                  : 'Upload New Handbag'
                : activeTab === 'inventory'
                ? 'Catalog Inventory'
                : 'Customer Orders (Full Details)'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="hidden lg:inline-flex p-2 rounded-md border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void handleSyncDefaults()}
              disabled={syncingAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-200 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
              <span>{syncingAll ? 'Syncing...' : 'Sync Default Catalog'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAdminView(false)}
              className="lg:hidden px-3 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Store
            </button>
          </div>
        </header>

        {/* KPI Summary Strip */}
        <div className="px-4 sm:px-8 py-4 border-b border-stone-200 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white/50 dark:bg-[#1C1B19]/40">
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">Active Handbags</p>
            <p className="font-mono-tabular text-xl font-semibold mt-0.5">
              {stats.activeCount} / {stats.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">Cloud Synced (Firestore)</p>
            <p className="font-mono-tabular text-xl font-semibold mt-0.5">
              {stats.syncedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">Low Stock (&lt; 5)</p>
            <p className="font-mono-tabular text-xl font-semibold mt-0.5 text-amber-700 dark:text-amber-400">
              {stats.lowStock}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">Open Orders</p>
            <p className="font-mono-tabular text-xl font-semibold mt-0.5 text-[#9E3A2B] dark:text-[#D46A57]">
              {stats.openOrders}
            </p>
          </div>
        </div>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full">
          {activeTab === 'upload' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => void handleSubmitProduct(e)}
                className="xl:col-span-8 p-6 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-5"
              >
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
                  <div>
                    <h1 className="font-display text-2xl font-semibold">
                      {editingId ? `Editing: ${form.title || editingId}` : 'Upload New Handbag'}
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      Saves directly to Firestore collection /products/&#123;productId&#125; and updates {STORE_NAME} live.
                    </p>
                  </div>
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 cursor-pointer"
                    >
                      + New Handbag
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Purse Title *
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g., Valence Espresso Structured Tote"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Product Document ID (Slug) *
                    </label>
                    <input
                      required
                      disabled={Boolean(editingId)}
                      maxLength={64}
                      pattern="^[a-zA-Z0-9_\-]+$"
                      value={form.id}
                      onChange={(e) => {
                        setIdTouched(true);
                        setForm((f) => ({ ...f, id: e.target.value }));
                      }}
                      placeholder="valence-espresso-tote"
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Collection *
                    </label>
                    <select
                      value={form.collection}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, collection: e.target.value as CollectionName }))
                      }
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    >
                      {ALL_COLLECTIONS.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => {
                        const nextCat = e.target.value as CategoryName;
                        setForm((f) => ({
                          ...f,
                          category: nextCat,
                          sizes:
                            nextCat === 'Clutches'
                              ? [...CLUTCH_SIZES]
                              : ['Medium', 'Carryall', 'Custom Strap & Monogram'],
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    >
                      {ALL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Optional Tag
                    </label>
                    <input
                      maxLength={40}
                      value={form.tag || ''}
                      onChange={(e) => setForm((f) => ({ ...f, tag: e.target.value }))}
                      placeholder="Small Batch / Bestseller"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={500000}
                      value={form.price}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, price: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Original Price (₹, optional)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500000}
                      value={form.originalPrice ?? ''}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          originalPrice: e.target.value ? Number(e.target.value) : undefined,
                        }))
                      }
                      placeholder="Leave blank if not on sale"
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Studio Batch Stock *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={10000}
                      value={form.stock}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, stock: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Leather / Material Specification *
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={160}
                      value={form.fabric}
                      onChange={(e) => setForm((f) => ({ ...f, fabric: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Hardware & Craft Note *
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={300}
                      value={form.artisanNote}
                      onChange={(e) => setForm((f) => ({ ...f, artisanNote: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    Purse Description *
                  </label>
                  <textarea
                    required
                    rows={3}
                    minLength={2}
                    maxLength={800}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Describe silhouette, compartments, clasp closure, and laptop/phone capacity..."
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                  />
                </div>

                {/* Size & Strap Editions */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-2">
                    Available Editions & Strap Options ({form.sizes.length}/10 selected) *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {sizePool.map((sz) => {
                      const active = form.sizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => handleToggleSize(sz)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                              : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Studio Lookbook Image Picker + Custom URL */}
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Handbag Image (Choose Studio Lookbook Preset or Paste Image URL) *
                  </label>

                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {STUDIO_IMAGES.map((img) => {
                      const selected = form.imageUrl === img.url;
                      return (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, imageUrl: img.url }))}
                          title={img.label}
                          className={`relative aspect-[4/3] rounded overflow-hidden border-2 transition-all cursor-pointer ${
                            selected
                              ? 'border-[#9E3A2B] dark:border-[#D46A57] scale-[1.03]'
                              : 'border-stone-200 dark:border-stone-700 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={img.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <input
                    required
                    minLength={5}
                    maxLength={500}
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://... or /src/assets/images/..."
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                      className="w-4 h-4 accent-[#9E3A2B]"
                    />
                    <span>Publish immediately to public storefront</span>
                  </label>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {saving
                      ? 'Saving to Firestore...'
                      : editingId
                      ? 'Save Changes'
                      : 'Publish Handbag'}
                  </button>
                </div>

                {formError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>
                )}
                {formSuccess && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                    <Check className="w-4 h-4" />
                    <span>{formSuccess}</span>
                  </p>
                )}
              </form>

              {/* Live Storefront Card Preview */}
              <div className="xl:col-span-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                  Live Storefront Card Preview
                </p>

                <motion.div
                  layout
                  className="bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                    <SafeImage
                      src={form.imageUrl}
                      alt={form.title || 'New Aura Collective Purse'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        {form.collection} · {form.category}
                      </span>
                      {form.tag && (
                        <span className="text-[#9E3A2B] dark:text-[#D46A57] font-medium">
                          {form.tag}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#171614] dark:text-[#F2EFE9]">
                      {form.title || 'Untitled Aura Handbag'}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                      {form.fabric}
                    </p>
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-tabular text-sm font-semibold">
                          ₹{(Number(form.price) || 0).toLocaleString('en-IN')}
                        </span>
                        {form.originalPrice && form.originalPrice >= form.price && (
                          <span className="font-mono-tabular text-xs text-stone-400 line-through">
                            ₹{Number(form.originalPrice).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono-tabular text-stone-500">
                        Stock: {form.stock}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative sm:w-72">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Filter by title, SKU, or collection..."
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {(['All', 'Totes', 'Crossbody', 'Clutches'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setInvCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                        invCategory === cat
                          ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                          : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="ml-2 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] cursor-pointer"
                  >
                    + Upload New
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      <th className="py-3 px-4">Handbag</th>
                      <th className="py-3 px-4">Collection</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-center">Stock</th>
                      <th className="py-3 px-4 text-center">Visibility</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {filteredInventory.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <img
                              src={p.imageUrl}
                              alt={p.title}
                              className="w-12 h-9 object-cover rounded bg-stone-100 dark:bg-stone-800 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
                                {p.title}
                              </p>
                              <p className="font-mono-tabular text-xs text-stone-500 truncate">
                                {p.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-600 dark:text-stone-300 whitespace-nowrap">
                          {p.collection} · {p.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                          ₹{p.price.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void updateProductStock(p.id, p.stock - 1)}
                              aria-label={`Decrease stock for ${p.title}`}
                              className="p-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono-tabular text-xs w-8 text-center">
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => void updateProductStock(p.id, p.stock + 1)}
                              aria-label={`Increase stock for ${p.title}`}
                              className="p-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => void toggleProductActive(p.id, !p.active)}
                            className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                              p.active
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-stone-400'
                            }`}
                          >
                            {p.active ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Live</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Hidden</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(p)}
                              aria-label={`Edit ${p.title}`}
                              className="p-1.5 rounded border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:text-[#171614] dark:hover:text-white cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteProduct(p.id)}
                              aria-label={`Delete or archive ${p.title}`}
                              className="p-1.5 rounded border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-5">
              {/* Order Search & Status Filter */}
              {orders.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative sm:w-80">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order ID, customer, phone, city..."
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(['All', 'Placed', 'Crafting', 'Dispatched', 'Delivered', 'Cancelled'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderStatusFilter(st)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                            orderStatusFilter === st
                              ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                              : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {orders.length === 0 ? (
                <div className="p-12 text-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                  <p className="font-display text-2xl">No customer orders yet</p>
                  <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                    Every order placed on {STORE_NAME} appears here automatically with complete customer, delivery, payment, and item details.
                  </p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="p-10 text-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] text-sm text-stone-500">
                  No orders match your current filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const lineItems = orderItemsMap[order.id];
                    const subtotalBeforePromo =
                      order.totalAmount + order.discountAmount - order.shippingAmount;

                    return (
                      <article
                        key={order.id}
                        className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-hidden"
                      >
                        {/* Order Header Strip */}
                        <div className="px-5 py-4 bg-stone-50/70 dark:bg-[#171614] border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                                {order.id}
                              </span>
                              <span className="text-xs px-2 py-0.5 rounded bg-[#9E3A2B]/10 dark:bg-[#D46A57]/15 text-[#9E3A2B] dark:text-[#D46A57] font-semibold">
                                {order.status}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              Placed: {formatDateTime(order.createdAt)}
                              {order.updatedAt ? ` · Updated: ${formatDateTime(order.updatedAt)}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                                Order Total
                              </p>
                              <p className="font-mono-tabular text-base font-semibold text-[#171614] dark:text-[#F2EFE9]">
                                ₹{order.totalAmount.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <select
                              aria-label={`Update status for ${order.id}`}
                              value={order.status}
                              onChange={(e) =>
                                void updateOrderStatusAsAdmin(
                                  order.id,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="px-3 py-2 text-xs font-semibold rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121211]"
                            >
                              {(
                                ['Placed', 'Crafting', 'Dispatched', 'Delivered', 'Cancelled'] as const
                              ).map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Complete Customer, Shipping, and Payment Breakdown */}
                        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5 border-b border-stone-100 dark:border-stone-800 text-xs">
                          <div className="space-y-1.5">
                            <p className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                              <UserIcon className="w-3.5 h-3.5" />
                              <span>Customer Details</span>
                            </p>
                            <p className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                              {order.customerName}
                            </p>
                            <p className="flex items-center gap-1.5 text-stone-600 dark:text-stone-300 font-mono-tabular">
                              <Phone className="w-3 h-3 text-stone-400" />
                              <span>{order.phone}</span>
                            </p>
                            <p className="text-[11px] font-mono-tabular text-stone-400 break-all">
                              UID: {order.userId}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <p className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5" />
                              <span>Delivery Address</span>
                            </p>
                            <p className="text-stone-700 dark:text-stone-200 leading-relaxed">
                              {order.address}
                            </p>
                            <p className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                              {order.city} — PIN <span className="font-mono-tabular">{order.postalCode}</span>
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <p className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                              Payment & Totals
                            </p>
                            <div className="flex justify-between text-stone-600 dark:text-stone-300">
                              <span>Method</span>
                              <span className="font-semibold text-[#171614] dark:text-[#F2EFE9]">
                                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentMethod}
                              </span>
                            </div>
                            <div className="flex justify-between text-stone-600 dark:text-stone-300">
                              <span>Items ({order.itemCount})</span>
                              <span className="font-mono-tabular">
                                ₹{Math.max(0, subtotalBeforePromo).toLocaleString('en-IN')}
                              </span>
                            </div>
                            {order.discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>Promo ({order.promoCode || 'APPLIED'})</span>
                                <span className="font-mono-tabular">
                                  -₹{order.discountAmount.toLocaleString('en-IN')}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between text-stone-600 dark:text-stone-300">
                              <span>Shipping</span>
                              <span className="font-mono-tabular">
                                {order.shippingAmount === 0
                                  ? 'Complimentary'
                                  : `₹${order.shippingAmount.toLocaleString('en-IN')}`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Purchased Handbags Line-Item Breakdown */}
                        <div className="p-5 space-y-2.5 bg-[#FAF9F6]/60 dark:bg-[#121211]/60">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                              Ordered Items ({order.itemCount})
                            </span>
                            <span className="text-stone-500 dark:text-stone-400 truncate max-w-md">
                              {order.itemsSummary}
                            </span>
                          </div>

                          {!lineItems ? (
                            <p className="text-xs text-stone-400 py-2">
                              Loading full line-item details from Firestore...
                            </p>
                          ) : lineItems.length === 0 ? (
                            <p className="text-xs text-stone-500 py-2">
                              Summary: {order.itemsSummary}
                            </p>
                          ) : (
                            <div className="divide-y divide-stone-200/70 dark:divide-stone-800 rounded-md border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                              {lineItems.map((item, idx) => {
                                const matchedProduct = productLookup.get(item.productId);
                                return (
                                  <div
                                    key={`${order.id}_${item.productId}_${idx}`}
                                    className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      {matchedProduct && (
                                        <img
                                          src={matchedProduct.imageUrl}
                                          alt={item.title}
                                          className="w-11 h-9 object-cover rounded bg-stone-100 dark:bg-stone-800 shrink-0"
                                        />
                                      )}
                                      <div className="min-w-0">
                                        <p className="font-semibold text-[#171614] dark:text-[#F2EFE9]">
                                          {item.title}
                                        </p>
                                        <p className="text-stone-500 dark:text-stone-400 mt-0.5">
                                          SKU: <span className="font-mono-tabular">{item.productId}</span> · Edition:{' '}
                                          <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                                            {item.size}
                                          </span>{' '}
                                          · Qty:{' '}
                                          <span className="font-mono-tabular font-semibold">
                                            {item.quantity}
                                          </span>{' '}
                                          × ₹{item.price.toLocaleString('en-IN')}
                                        </p>
                                        {item.customNotes && (
                                          <p className="text-[#9E3A2B] dark:text-[#D46A57] mt-1 font-medium">
                                            Custom Strap / Monogram Note: {item.customNotes}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9] shrink-0">
                                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
