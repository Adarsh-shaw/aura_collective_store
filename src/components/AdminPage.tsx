import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Minus,
  Moon,
  Package,
  Pencil,
  Phone,
  Plus,
  PlusCircle,
  ReceiptText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import {
  PRIMARY_OWNER_EMAIL,
  STORE_NAME,
  STUDIO_ADMIN_ACCOUNTS,
  STUDIO_ADMIN_EMAILS,
} from '../data/catalog';
import { uploadProductImageFile } from '../lib/firebase';
import {
  isGoogleDriveFolderUrl,
  isGoogleDriveImageUrl,
  normalizeProductImageUrl,
} from '../lib/imageUrl';
import { getOrderPaymentReference, isOrderPaymentVerified } from '../lib/orderIds';
import {
  BLUEPRINT_LIMITS,
  type CategoryName,
  type CollectionName,
  type OrderItem,
  type OrderStatus,
  type Product,
} from '../types/store';
import { BillModal } from './BillModal';
import { SafeImage } from './SafeImage';

type AdminTab = 'upload' | 'inventory' | 'orders' | 'access' | 'owner-profit';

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
    isPrimaryOwner,
    ownerCosts,
    upsertOwnerCost,
    registeredUsers,
    usersFetchError,
    signInWithGoogle,
    signOutUser,
    setIsAdminView,
    allProducts,
    firestoreProductIds,
    upsertProduct,
    updateProductStock,
    toggleProductActive,
    deleteProduct,
    orders,
    updateOrderStatusAsAdmin,
    verifyOrderPaymentAsAdmin,
    fetchOrderItems,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('upload');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Product>(EMPTY_FORM);
  const [formBuyingPrice, setFormBuyingPrice] = useState<string>('');
  const [idTouched, setIdTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadedImageNote, setUploadedImageNote] = useState<string | null>(null);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<CategoryName | 'All'>('All');
  const [busyProductIds, setBusyProductIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [inventoryError, setInventoryError] = useState<string | null>(null);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [orderItemsMap, setOrderItemsMap] = useState<Record<string, OrderItem[]>>({});
  const fetchingOrdersRef = useRef<Set<string>>(new Set());
  const [billOrderId, setBillOrderId] = useState<string | null>(null);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);

  const [accessSearch, setAccessSearch] = useState('');
  const [accessRoleFilter, setAccessRoleFilter] = useState<'All' | 'Admins' | 'Customers'>('All');

  // Primary-owner-only private cost & profit visibility (default hidden; auto-hides every 3 min)
  const [isCostVisible, setIsCostVisible] = useState(false);
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [savingCostIds, setSavingCostIds] = useState<Record<string, boolean>>({});
  const [profitOrderFilter, setProfitOrderFilter] = useState<'Active' | 'Delivered' | 'All'>('Active');
  const [profitSearch, setProfitSearch] = useState('');
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  // Ensure non-primary admins can never stay on the primary-owner profit tab
  useEffect(() => {
    if (!isPrimaryOwner) {
      setIsCostVisible(false);
      setFormBuyingPrice('');
      setCostDrafts({});
      if (activeTab === 'owner-profit') {
        setActiveTab('upload');
      }
    }
  }, [isPrimaryOwner, activeTab]);

  // Default to hidden whenever switching tabs
  useEffect(() => {
    setIsCostVisible(false);
  }, [activeTab]);

  // Automatically re-hide private buying price & profit after every 3 minutes
  useEffect(() => {
    if (!isCostVisible || !isPrimaryOwner) return;
    const timer = window.setTimeout(() => {
      setIsCostVisible(false);
      showToastRef.current('Private buying prices & profit hidden automatically (3-minute timer).');
    }, 3 * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [isCostVisible, isPrimaryOwner]);

  // Hide immediately if browser tab is backgrounded
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        setIsCostVisible(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Auto-generate slug ID while creating a new product unless manually edited
  useEffect(() => {
    if (!editingId && !idTouched) {
      setForm((prev) => ({
        ...prev,
        id: slugifyId(prev.title),
      }));
    }
  }, [form.title, editingId, idTouched]);

  // Automatically fetch line items for all orders when viewing Live Orders or Owner Profit
  useEffect(() => {
    const needsOrderItems =
      activeTab === 'orders' || (activeTab === 'owner-profit' && isPrimaryOwner);
    if (!needsOrderItems || !isAdmin || orders.length === 0) return;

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
  }, [activeTab, isAdmin, isPrimaryOwner, orders, orderItemsMap, fetchOrderItems]);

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
        getOrderPaymentReference(o).toLowerCase().includes(q) ||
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

  // Exclusive primary-owner profit analytics (computed only when adarshshaw337@gmail.com is signed in)
  const ownerProfitAnalytics = useMemo(() => {
    if (!isPrimaryOwner) {
      return {
        orderRows: [],
        deliveredProfit: 0,
        activeProfit: 0,
        totalCogs: 0,
        totalRevenue: 0,
        avgMarginPct: 0,
        uncostedProductsCount: 0,
      };
    }

    const uncostedProductsCount = allProducts.filter(
      (p) => ownerCosts[p.id] === undefined
    ).length;

    let deliveredProfit = 0;
    let activeProfit = 0;
    let totalCogs = 0;
    let totalRevenue = 0;

    const orderRows = orders.map((order) => {
      const items = orderItemsMap[order.id];
      const itemRevenue = Math.max(0, order.totalAmount - order.shippingAmount);

      if (!items) {
        return {
          order,
          items: undefined as OrderItem[] | undefined,
          itemRevenue,
          totalCost: null as number | null,
          netProfit: null as number | null,
          marginPct: null as number | null,
          costStatus: 'loading' as const,
        };
      }

      if (items.length === 0) {
        return {
          order,
          items,
          itemRevenue,
          totalCost: null as number | null,
          netProfit: null as number | null,
          marginPct: null as number | null,
          costStatus: 'missing' as const,
        };
      }

      let missingCost = false;
      let orderCost = 0;
      for (const item of items) {
        const unitCost = ownerCosts[item.productId];
        if (unitCost === undefined) {
          missingCost = true;
          break;
        }
        orderCost += unitCost * item.quantity;
      }

      if (missingCost) {
        return {
          order,
          items,
          itemRevenue,
          totalCost: null as number | null,
          netProfit: null as number | null,
          marginPct: null as number | null,
          costStatus: 'missing' as const,
        };
      }

      const netProfit = itemRevenue - orderCost;
      const marginPct = itemRevenue > 0 ? (netProfit / itemRevenue) * 100 : 0;

      if (order.status !== 'Cancelled') {
        totalCogs += orderCost;
        totalRevenue += itemRevenue;
        activeProfit += netProfit;
        if (order.status === 'Delivered') {
          deliveredProfit += netProfit;
        }
      }

      return {
        order,
        items,
        itemRevenue,
        totalCost: orderCost,
        netProfit,
        marginPct,
        costStatus: 'ready' as const,
      };
    });

    const avgMarginPct = totalRevenue > 0 ? (activeProfit / totalRevenue) * 100 : 0;

    return {
      orderRows,
      deliveredProfit,
      activeProfit,
      totalCogs,
      totalRevenue,
      avgMarginPct,
      uncostedProductsCount,
    };
  }, [isPrimaryOwner, allProducts, ownerCosts, orders, orderItemsMap]);

  const filteredProfitOrders = useMemo(() => {
    const q = profitSearch.trim().toLowerCase();
    return ownerProfitAnalytics.orderRows.filter(({ order }) => {
      const statusOk =
        profitOrderFilter === 'All'
          ? true
          : profitOrderFilter === 'Delivered'
          ? order.status === 'Delivered'
          : order.status !== 'Cancelled';
      const qOk =
        !q ||
        order.id.toLowerCase().includes(q) ||
        getOrderPaymentReference(order).toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.itemsSummary.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [ownerProfitAnalytics.orderRows, profitOrderFilter, profitSearch]);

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

  const adminAccessData = useMemo(() => {
    const userByEmail = new Map(
      registeredUsers
        .filter((u) => Boolean(u.email))
        .map((u) => [u.email.toLowerCase(), u])
    );

    const admins = STUDIO_ADMIN_ACCOUNTS.map((acct) => {
      const matchedUser = userByEmail.get(acct.email.toLowerCase());
      const isCurrentUser =
        Boolean(user?.email) && user?.email?.toLowerCase() === acct.email.toLowerCase();
      return {
        ...acct,
        matchedUser,
        isCurrentUser,
        hasSignedIn: Boolean(matchedUser) || isCurrentUser,
      };
    });

    const firestoreSyncedCount = admins.filter((a) => a.firestoreRuleSynced).length;
    const signedInAdminsCount = admins.filter((a) => a.hasSignedIn).length;

    const q = accessSearch.trim().toLowerCase();
    const filteredUsers = registeredUsers.filter((u) => {
      const userIsAdmin = STUDIO_ADMIN_EMAILS.includes(u.email.toLowerCase());
      const roleOk =
        accessRoleFilter === 'All' ||
        (accessRoleFilter === 'Admins' && userIsAdmin) ||
        (accessRoleFilter === 'Customers' && !userIsAdmin);
      const qOk =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q);
      return roleOk && qOk;
    });

    return {
      admins,
      totalAdmins: admins.length,
      firestoreSyncedCount,
      signedInAdminsCount,
      filteredUsers,
    };
  }, [registeredUsers, user, accessSearch, accessRoleFilter]);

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

  const handleAddCustomSize = () => {
    const clean = customSizeInput.trim().slice(0, BLUEPRINT_LIMITS.SIZE_MAX);
    if (!clean) return;
    setForm((prev) => {
      if (prev.sizes.includes(clean) || prev.sizes.length >= 10) return prev;
      return { ...prev, sizes: [...prev.sizes, clean] };
    });
    setCustomSizeInput('');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, or WEBP).');
      return;
    }

    setFormError(null);
    setUploadedImageNote(null);
    setUploadingImage(true);
    try {
      const { url, via } = await uploadProductImageFile(file, form.id || form.title || 'handbag');
      setForm((f) => ({ ...f, imageUrl: url }));
      setUploadedImageNote(
        via === 'storage'
          ? `Uploaded "${file.name}" to Firebase Storage.`
          : `Ready: "${file.name}" optimized for storefront & Firestore storage.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process the selected image file.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const formatSaveError = (err: unknown): string => {
    if (!(err instanceof Error)) return 'Could not save product.';
    try {
      const parsed = JSON.parse(err.message) as { error?: string; path?: string };
      if (parsed?.error) {
        if (
          parsed.error.toLowerCase().includes('permission') ||
          parsed.error.toLowerCase().includes('insufficient')
        ) {
          return 'Firestore permission denied while saving. Deploy the updated firestore.rules to your Firebase project so your owner email and uploaded image size are permitted.';
        }
        return parsed.error;
      }
    } catch {
      // plain error message
    }
    return err.message;
  };

  const handleStartEdit = (product: Product) => {
    setEditingId(product.id);
    setIdTouched(true);
    setForm({
      ...product,
      originalPrice: product.originalPrice || undefined,
      tag: product.tag || '',
    });
    if (isPrimaryOwner) {
      const existingCost = ownerCosts[product.id];
      setFormBuyingPrice(existingCost !== undefined ? String(existingCost) : '');
    } else {
      setFormBuyingPrice('');
    }
    setIsCostVisible(false);
    setUploadedImageNote(null);
    setFormError(null);
    setFormSuccess(null);
    setActiveTab('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetForm = () => {
    setEditingId(null);
    setIdTouched(false);
    setForm(EMPTY_FORM);
    setFormBuyingPrice('');
    setIsCostVisible(false);
    setUploadedImageNote(null);
    setCustomSizeInput('');
    setFormError(null);
    setFormSuccess(null);
    setActiveTab('upload');
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingImage) {
      setFormError('Please wait for the selected image to finish processing.');
      return;
    }
    setFormError(null);
    setFormSuccess(null);
    setSaving(true);
    try {
      await upsertProduct(form);
      if (isPrimaryOwner) {
        const cleanProductId = (form.id.replace(/[^a-zA-Z0-9_-]/g, '_') || 'item').slice(0, 64);
        const trimmedCost = formBuyingPrice.trim();
        if (trimmedCost !== '') {
          const parsedCost = Number(trimmedCost);
          if (Number.isFinite(parsedCost) && parsedCost >= 0) {
            await upsertOwnerCost(cleanProductId, parsedCost);
          }
        } else if (editingId && ownerCosts[cleanProductId] !== undefined) {
          await upsertOwnerCost(cleanProductId, null);
        }
      }
      setFormSuccess(
        editingId
          ? `Updated "${form.title}" in Firestore.`
          : `Published "${form.title}" to the live storefront.`
      );
      if (!editingId) {
        setForm(EMPTY_FORM);
        setFormBuyingPrice('');
        setIsCostVisible(false);
        setIdTouched(false);
        setUploadedImageNote(null);
        setCustomSizeInput('');
      }
    } catch (err) {
      setFormError(formatSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRowCost = async (productId: string) => {
    if (!isPrimaryOwner || savingCostIds[productId]) return;
    const raw =
      costDrafts[productId] ??
      (ownerCosts[productId] !== undefined ? String(ownerCosts[productId]) : '');
    const trimmed = raw.trim();

    setSavingCostIds((prev) => ({ ...prev, [productId]: true }));
    try {
      if (trimmed === '') {
        if (ownerCosts[productId] !== undefined) {
          await upsertOwnerCost(productId, null);
        }
      } else {
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 500000) {
          showToast('Actual buying price must be between ₹0 and ₹500,000.');
          return;
        }
        await upsertOwnerCost(productId, parsed);
      }
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    } catch (err) {
      showToast(formatSaveError(err));
    } finally {
      setSavingCostIds((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const setProductBusy = (productId: string, busy: boolean) => {
    setBusyProductIds((prev) => ({ ...prev, [productId]: busy }));
  };

  const handleAdjustStock = async (product: Product, nextStock: number) => {
    if (busyProductIds[product.id]) return;
    const clamped = Math.min(10000, Math.max(0, Math.round(nextStock)));
    setInventoryError(null);
    setProductBusy(product.id, true);
    try {
      await updateProductStock(product.id, clamped);
      setStockDrafts((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
    } catch (err) {
      const msg = formatSaveError(err);
      setInventoryError(msg);
      showToast(msg);
    } finally {
      setProductBusy(product.id, false);
    }
  };

  const handleCommitStockDraft = async (product: Product) => {
    const draft = stockDrafts[product.id];
    if (draft === undefined) return;
    const parsed = Number(draft.trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      setStockDrafts((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
      return;
    }
    const clamped = Math.min(10000, Math.max(0, Math.round(parsed)));
    if (clamped === product.stock) {
      setStockDrafts((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
      return;
    }
    await handleAdjustStock(product, clamped);
  };

  const handleToggleVisibility = async (product: Product) => {
    if (busyProductIds[product.id]) return;
    setInventoryError(null);
    setProductBusy(product.id, true);
    try {
      await toggleProductActive(product.id, !product.active);
    } catch (err) {
      const msg = formatSaveError(err);
      setInventoryError(msg);
      showToast(msg);
    } finally {
      setProductBusy(product.id, false);
    }
  };

  const handleConfirmDelete = async (product: Product) => {
    if (busyProductIds[product.id]) return;
    setInventoryError(null);
    setProductBusy(product.id, true);
    try {
      await deleteProduct(product.id);
      setConfirmDeleteId(null);
      if (editingId === product.id) {
        setEditingId(null);
        setIdTouched(false);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      const msg = formatSaveError(err);
      setInventoryError(msg);
      showToast(msg);
    } finally {
      setProductBusy(product.id, false);
    }
  };

  // Owner Gate: If not signed in or not an authorized owner account
  if (!user || !isAdmin) {
    return (
      <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9] flex flex-col">
        <header className="h-14 sm:h-16 px-4 sm:px-8 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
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

        <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-12">
          <div className="max-w-md w-full p-6 sm:p-8 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-5">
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
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9] flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] flex flex-col justify-between">
        <div className="p-4 sm:p-5 space-y-4 sm:space-y-6">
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

            <button
              type="button"
              onClick={() => setActiveTab('access')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'access'
                  ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Access ({adminAccessData.totalAdmins})</span>
            </button>

            {isPrimaryOwner && (
              <button
                type="button"
                onClick={() => setActiveTab('owner-profit')}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'owner-profit'
                    ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Owner Profit</span>
              </button>
            )}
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
                : activeTab === 'orders'
                ? 'Customer Orders (Full Details)'
                : activeTab === 'owner-profit' && isPrimaryOwner
                ? 'Private Profit & Buying Cost'
                : 'Admin Studio Access'}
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
              onClick={() => setIsAdminView(false)}
              className="lg:hidden px-3 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Store
            </button>
          </div>
        </header>

        {/* KPI Summary Strip */}
        <div className="px-4 sm:px-8 py-4 border-b border-stone-200 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-white/50 dark:bg-[#1C1B19]/40">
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
          <button
            type="button"
            onClick={() => setActiveTab('access')}
            className="text-left group cursor-pointer"
          >
            <p className="text-xs text-stone-500 dark:text-stone-400 group-hover:text-[#9E3A2B] dark:group-hover:text-[#D46A57] transition-colors">
              Admin Studio Access
            </p>
            <p className="font-mono-tabular text-xl font-semibold mt-0.5">
              {adminAccessData.totalAdmins}{' '}
              <span className="text-xs font-sans font-normal text-stone-500 dark:text-stone-400">
                people
              </span>
            </p>
          </button>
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
                      pattern="^[a-zA-Z0-9_-]+$"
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
                      value={form.price > 0 ? form.price : ''}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          price: e.target.value ? Number(e.target.value) : 0,
                        }))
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
                      value={Number.isFinite(form.stock) ? form.stock : ''}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          stock: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)),
                        }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                  </div>
                </div>

                {isPrimaryOwner && (
                  <div className="p-4 rounded-lg border border-[#9E3A2B]/30 dark:border-[#D46A57]/30 bg-[#FAF9F6] dark:bg-[#121211] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="owner-buying-price-input"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171614] dark:text-[#F2EFE9]"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#9E3A2B] dark:text-[#D46A57]" />
                        <span>My Actual Buying Price (₹)</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => setIsCostVisible((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        {isCostVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Show</span>
                          </>
                        )}
                      </button>
                    </div>

                    <input
                      id="owner-buying-price-input"
                      type={isCostVisible ? 'number' : 'password'}
                      inputMode="decimal"
                      min={0}
                      max={500000}
                      step="any"
                      autoComplete="off"
                      value={formBuyingPrice}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^0-9.]/g, '');
                        setFormBuyingPrice(clean);
                      }}
                      placeholder={
                        isCostVisible
                          ? 'Enter your actual buying price (e.g., 750)'
                          : '•••• (Hidden — editable)'
                      }
                      className="w-full sm:max-w-xs px-3 py-2 text-sm font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                      <span>
                        Visible only to {PRIMARY_OWNER_EMAIL}. Hidden by default &amp; auto-hides every 3 min.
                      </span>
                      {isCostVisible &&
                        formBuyingPrice.trim() !== '' &&
                        Number.isFinite(Number(formBuyingPrice)) &&
                        form.price > 0 && (() => {
                          const cost = Number(formBuyingPrice);
                          const unitProfit = form.price - cost;
                          const margin = (unitProfit / form.price) * 100;
                          return (
                            <span
                              className={`font-mono-tabular font-semibold ${
                                unitProfit >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              Est. Profit: {unitProfit >= 0 ? '+' : ''}₹
                              {unitProfit.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (
                              {margin.toFixed(1)}%)
                            </span>
                          );
                        })()}
                    </div>
                  </div>
                )}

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
                <div className="space-y-2.5">
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Available Editions & Strap Options ({form.sizes.length}/10 selected) *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(new Set([...sizePool, ...form.sizes])).map((sz) => {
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
                  <div className="flex gap-2 max-w-sm">
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.SIZE_MAX}
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomSize();
                        }
                      }}
                      placeholder="Add custom edition or strap..."
                      className="flex-1 px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSize}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Upload New Photo + Google Drive Link + Studio Lookbook Presets */}
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Handbag Image (Google Drive Link, Device Photo Upload, or Studio Preset) *
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-dashed border-[#9E3A2B]/60 dark:border-[#D46A57]/60 bg-[#9E3A2B]/5 dark:bg-[#D46A57]/10 text-xs font-semibold text-[#9E3A2B] dark:text-[#D46A57] hover:bg-[#9E3A2B]/10 dark:hover:bg-[#D46A57]/15 transition-colors cursor-pointer">
                      {uploadingImage ? (
                        <Upload className="w-4 h-4 animate-pulse" />
                      ) : (
                        <ImagePlus className="w-4 h-4" />
                      )}
                      <span>
                        {uploadingImage ? 'Processing & Uploading Photo...' : 'Upload New Photo from Device'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={(e) => void handleImageFileUpload(e)}
                        className="sr-only"
                      />
                    </label>

                    {form.imageUrl.startsWith('data:image/') && (
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Uploaded photo attached ({Math.round(form.imageUrl.length / 1024)} KB)
                      </span>
                    )}
                    {isGoogleDriveImageUrl(form.imageUrl) && (
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Google Drive image link linked (preview updates live)
                      </span>
                    )}
                  </div>

                  {uploadedImageNote && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      {uploadedImageNote}
                    </p>
                  )}

                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {STUDIO_IMAGES.map((img) => {
                      const selected = form.imageUrl === img.url;
                      return (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => {
                            setUploadedImageNote(null);
                            setForm((f) => ({ ...f, imageUrl: img.url }));
                          }}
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
                    maxLength={BLUEPRINT_LIMITS.IMAGE_URL_MAX}
                    value={form.imageUrl}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (isGoogleDriveFolderUrl(raw)) {
                        setUploadedImageNote(null);
                        setFormError(
                          'That is a Google Drive folder link. Open the individual image file in Drive -> Share -> Anyone with the link -> Copy link.'
                        );
                        setForm((f) => ({ ...f, imageUrl: raw }));
                        return;
                      }
                      const normalized = normalizeProductImageUrl(raw);
                      setFormError(null);
                      if (isGoogleDriveImageUrl(raw) && normalized !== raw.trim()) {
                        setUploadedImageNote(
                          'Google Drive share link converted automatically for storefront display. Ensure Drive access is set to "Anyone with the link (Viewer)".'
                        );
                      } else {
                        setUploadedImageNote(null);
                      }
                      setForm((f) => ({ ...f, imageUrl: normalized }));
                    }}
                    placeholder="Paste Google Drive link (https://drive.google.com/file/d/.../view) or image URL"
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                  />
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Tip for Google Drive images: right-click the photo in Google Drive &rarr; Share &rarr; set General access to{' '}
                    <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">Anyone with the link (Viewer)</span>{' '}
                    and paste the link above.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
                    className="w-full sm:w-auto px-6 py-2.5 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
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
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono-tabular text-sm font-semibold">
                          ₹{(Number(form.price) || 0).toLocaleString('en-IN')}
                        </span>
                        {form.originalPrice && form.originalPrice > form.price && (
                          <>
                            <span className="font-mono-tabular text-xs text-stone-400 line-through">
                              ₹{Number(form.originalPrice).toLocaleString('en-IN')}
                            </span>
                            <span className="font-mono-tabular text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {Math.round(
                                ((Number(form.originalPrice) - Number(form.price)) /
                                  Number(form.originalPrice)) *
                                  100
                              )}
                              % OFF
                            </span>
                          </>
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
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] cursor-pointer"
                  >
                    + Upload New
                  </button>
                </div>
              </div>

              {inventoryError && (
                <div
                  role="alert"
                  className="p-4 rounded-lg border border-red-300/80 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-800 dark:text-red-300 flex items-center justify-between gap-3"
                >
                  <span>{inventoryError}</span>
                  <button
                    type="button"
                    onClick={() => setInventoryError(null)}
                    className="underline font-medium shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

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
                    {filteredInventory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-10 px-4 text-center text-sm text-stone-500 dark:text-stone-400"
                        >
                          No inventory items match your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredInventory.map((p) => {
                        const isBusy = Boolean(busyProductIds[p.id]);
                        const isConfirmingDelete = confirmDeleteId === p.id;
                        const isSynced = firestoreProductIds.includes(p.id);
                        const draftVal = stockDrafts[p.id] ?? String(p.stock);

                        return (
                          <tr
                            key={p.id}
                            className={`hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors ${
                              isBusy ? 'opacity-60' : ''
                            }`}
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <div className="w-12 h-9 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                                  <SafeImage
                                    src={p.imageUrl}
                                    alt={p.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
                                    {p.title}
                                  </p>
                                  <p className="font-mono-tabular text-xs text-stone-500 truncate">
                                    {p.id}
                                    {isSynced ? ' · Synced' : ' · Local'}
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
                                  disabled={isBusy || p.stock <= 0}
                                  onClick={() => void handleAdjustStock(p, p.stock - 1)}
                                  aria-label={`Decrease stock for ${p.title}`}
                                  className="p-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={10000}
                                  disabled={isBusy}
                                  aria-label={`Stock quantity for ${p.title}`}
                                  value={draftVal}
                                  onChange={(e) =>
                                    setStockDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: e.target.value,
                                    }))
                                  }
                                  onBlur={() => void handleCommitStockDraft(p)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="font-mono-tabular text-xs w-12 text-center py-1 rounded border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211]"
                                />
                                <button
                                  type="button"
                                  disabled={isBusy || p.stock >= 10000}
                                  onClick={() => void handleAdjustStock(p, p.stock + 1)}
                                  aria-label={`Increase stock for ${p.title}`}
                                  className="p-1 rounded border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleVisibility(p)}
                                className={`inline-flex items-center gap-1 text-xs font-medium disabled:opacity-50 cursor-pointer ${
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
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleConfirmDelete(p)}
                                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                                  >
                                    {isBusy ? 'Deleting...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 text-xs cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleStartEdit(p)}
                                    aria-label={`Edit ${p.title}`}
                                    className="p-1.5 rounded border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:text-[#171614] dark:hover:text-white disabled:opacity-40 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(p.id)}
                                    aria-label={`Delete ${p.title}`}
                                    className="p-1.5 rounded border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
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
                    const paymentRef = getOrderPaymentReference(order);
                    const verified = isOrderPaymentVerified(order);
                    const verifying = verifyingOrderId === order.id;

                    return (
                      <article
                        key={order.id}
                        className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-hidden"
                      >
                        {/* Order Header Strip */}
                        <div className="px-5 py-4 bg-stone-50/70 dark:bg-[#171614] border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9] break-all">
                                {order.id}
                              </span>
                              <span className="text-xs px-2 py-0.5 rounded bg-[#9E3A2B]/10 dark:bg-[#D46A57]/15 text-[#9E3A2B] dark:text-[#D46A57] font-semibold">
                                {order.status}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 rounded bg-stone-200/70 dark:bg-stone-800 font-mono-tabular font-medium text-stone-700 dark:text-stone-300">
                                {order.paymentMethod === 'UPI' ? 'Online ID' : 'Offline ID'}: {paymentRef}
                              </span>
                              {verified ? (
                                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Payment Verified</span>
                                </span>
                              ) : (
                                order.status !== 'Cancelled' && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 font-medium">
                                    Payment Pending
                                  </span>
                                )
                              )}
                            </div>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              Placed: {formatDateTime(order.createdAt)}
                              {order.updatedAt ? ` · Updated: ${formatDateTime(order.updatedAt)}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="text-right mr-1">
                              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                                Order Total
                              </p>
                              <p className="font-mono-tabular text-base font-semibold text-[#171614] dark:text-[#F2EFE9]">
                                ₹{order.totalAmount.toLocaleString('en-IN')}
                              </p>
                            </div>
                            {!verified && order.status !== 'Cancelled' && (
                              <button
                                type="button"
                                disabled={verifying}
                                onClick={async () => {
                                  setVerifyingOrderId(order.id);
                                  try {
                                    await verifyOrderPaymentAsAdmin(order.id, true);
                                  } finally {
                                    setVerifyingOrderId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-50 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{verifying ? 'Verifying...' : 'Verify Payment'}</span>
                              </button>
                            )}
                            {verified && (
                              <button
                                type="button"
                                onClick={() => setBillOrderId(order.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] hover:opacity-90 cursor-pointer"
                              >
                                <ReceiptText className="w-3.5 h-3.5" />
                                <span>View / Print Bill</span>
                              </button>
                            )}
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
                                {order.paymentMethod === 'COD'
                                  ? 'Cash on Delivery (Offline)'
                                  : order.paymentMethod === 'UPI'
                                  ? 'Online Payment (UPI)'
                                  : order.paymentMethod}
                              </span>
                            </div>
                            <div className="flex justify-between text-stone-600 dark:text-stone-300">
                              <span>{order.paymentMethod === 'UPI' ? 'Online Payment ID' : 'Offline ID'}</span>
                              <span className="font-mono-tabular font-semibold text-[#9E3A2B] dark:text-[#D46A57]">
                                {paymentRef}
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
                                        <div className="w-11 h-9 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                                          <SafeImage
                                            src={matchedProduct.imageUrl}
                                            alt={item.title}
                                            className="w-full h-full object-cover"
                                          />
                                        </div>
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

          {activeTab === 'access' && (
            <div className="space-y-8">
              {/* Access Summary Header & Cards */}
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                    Admin Studio Access
                  </h1>
                  <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
                    {adminAccessData.totalAdmins} people currently have access to the {STORE_NAME} Owner Admin Studio.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Authorized Admin Studio Accounts
                    </p>
                    <p className="font-mono-tabular text-2xl font-semibold mt-1 text-[#171614] dark:text-[#F2EFE9]">
                      {adminAccessData.totalAdmins}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      {adminAccessData.signedInAdminsCount} of {adminAccessData.totalAdmins} signed in to store
                    </p>
                  </div>

                  <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Firestore Rules Authorized
                    </p>
                    <p className="font-mono-tabular text-2xl font-semibold mt-1 text-emerald-700 dark:text-emerald-400">
                      {adminAccessData.firestoreSyncedCount} / {adminAccessData.totalAdmins}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      Full catalog, orders &amp; user read/write access
                    </p>
                  </div>

                  <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Total Signed-In Store Accounts
                    </p>
                    <p className="font-mono-tabular text-2xl font-semibold mt-1 text-[#9E3A2B] dark:text-[#D46A57]">
                      {registeredUsers.length}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      Live profiles synced in Firestore /users
                    </p>
                  </div>
                </div>
              </div>

              {/* Authorized Admin Studio List */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#9E3A2B] dark:text-[#D46A57]" />
                    <span>People with Admin Studio Access ({adminAccessData.totalAdmins})</span>
                  </h2>
                </div>

                <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        <th className="py-3 px-4">Person</th>
                        <th className="py-3 px-4">Google Email</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Permissions</th>
                        <th className="py-3 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {adminAccessData.admins.map((acct) => (
                        <tr
                          key={acct.email}
                          className="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                                {acct.matchedUser?.displayName ||
                                  (acct.isCurrentUser ? user.displayName || 'Studio Owner' : 'Pending Sign-In')}
                              </span>
                              {acct.isCurrentUser && (
                                <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-[#9E3A2B]/12 dark:bg-[#D46A57]/20 text-[#9E3A2B] dark:text-[#D46A57]">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-xs text-stone-700 dark:text-stone-300">
                            {acct.email}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-stone-600 dark:text-stone-300 whitespace-nowrap">
                            {acct.role}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {acct.firestoreRuleSynced ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                <Check className="w-3.5 h-3.5" />
                                <span>Full Studio &amp; Firestore DB</span>
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                Studio UI Only (Not in Firestore rules)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs whitespace-nowrap">
                            {acct.hasSignedIn ? (
                              <span className="text-stone-600 dark:text-stone-300">
                                {acct.matchedUser?.updatedAt
                                  ? `Active · ${formatDateTime(acct.matchedUser.updatedAt)}`
                                  : 'Signed In'}
                              </span>
                            ) : (
                              <span className="text-stone-400 dark:text-stone-500">
                                Not signed in yet
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* All Registered Store Users (from Firestore /users) */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                      <Users className="w-5 h-5 text-stone-600 dark:text-stone-300" />
                      <span>All Signed-In Store Accounts ({registeredUsers.length})</span>
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      Every Google account that has signed in to {STORE_NAME}, showing Admin Studio vs Customer access.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative sm:w-64">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={accessSearch}
                        onChange={(e) => setAccessSearch(e.target.value)}
                        placeholder="Search name, email, or UID..."
                        className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]"
                      />
                    </div>

                    {(['All', 'Admins', 'Customers'] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setAccessRoleFilter(role)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                          accessRoleFilter === role
                            ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {usersFetchError ? (
                  <div className="p-5 rounded-lg border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300">
                    {usersFetchError}
                  </div>
                ) : adminAccessData.filteredUsers.length === 0 ? (
                  <div className="p-8 text-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] text-sm text-stone-500">
                    {registeredUsers.length === 0
                      ? 'No signed-in user profiles found in Firestore yet.'
                      : 'No accounts match your current search or filter.'}
                  </div>
                ) : (
                  <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          <th className="py-3 px-4">Account</th>
                          <th className="py-3 px-4">Email</th>
                          <th className="py-3 px-4">Access Level</th>
                          <th className="py-3 px-4 text-right">Last Active</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                        {adminAccessData.filteredUsers.map((account) => {
                          const hasAdminAccess = STUDIO_ADMIN_EMAILS.includes(
                            account.email.toLowerCase()
                          );
                          const isSelf = account.uid === user.uid;
                          return (
                            <tr
                              key={account.uid}
                              className="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="min-w-[160px]">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                                      {account.displayName || 'Aura Guest'}
                                    </span>
                                    {isSelf && (
                                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-[#9E3A2B]/12 dark:bg-[#D46A57]/20 text-[#9E3A2B] dark:text-[#D46A57]">
                                        You
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-mono-tabular text-[11px] text-stone-400 truncate max-w-[200px]">
                                    {account.uid}
                                  </p>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono-tabular text-xs text-stone-700 dark:text-stone-300">
                                {account.email}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {hasAdminAccess ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-[#9E3A2B]/10 dark:bg-[#D46A57]/15 text-[#9E3A2B] dark:text-[#D46A57]">
                                    Admin Studio
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                                    Customer
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap">
                                {formatDateTime(account.updatedAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'owner-profit' && isPrimaryOwner && (
            <div className="space-y-8">
              {/* Top Vault Header & Show/Hide Toggle */}
              <div className="p-5 sm:p-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9E3A2B] dark:text-[#D46A57]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Primary Owner Private Vault · {PRIMARY_OWNER_EMAIL}</span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F2EFE9]">
                    Actual Buying Price &amp; Profit Ledger
                  </h1>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Hidden from all customers and other admins. Defaults to hidden and automatically re-hides every 3 minutes.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCostVisible((v) => !v)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    isCostVisible
                      ? 'border-stone-300 dark:border-stone-700 bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614]'
                      : 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                  }`}
                >
                  {isCostVisible ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span>Hide Buying Prices &amp; Profit</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      <span>Show Buying Prices &amp; Profit</span>
                    </>
                  )}
                </button>
              </div>

              {/* 4 Profit KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Delivered Net Profit
                  </p>
                  <p
                    className={`font-mono-tabular text-2xl font-semibold mt-1 ${
                      !isCostVisible
                        ? 'text-stone-500 dark:text-stone-400'
                        : ownerProfitAnalytics.deliveredProfit >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {isCostVisible
                      ? `${ownerProfitAnalytics.deliveredProfit >= 0 ? '+' : ''}₹${ownerProfitAnalytics.deliveredProfit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                      : '₹ •••••'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                    Completed &amp; delivered orders
                  </p>
                </div>

                <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Active Orders Net Profit
                  </p>
                  <p
                    className={`font-mono-tabular text-2xl font-semibold mt-1 ${
                      !isCostVisible
                        ? 'text-stone-500 dark:text-stone-400'
                        : ownerProfitAnalytics.activeProfit >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {isCostVisible
                      ? `${ownerProfitAnalytics.activeProfit >= 0 ? '+' : ''}₹${ownerProfitAnalytics.activeProfit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                      : '₹ •••••'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                    Across all non-cancelled costed orders
                  </p>
                </div>

                <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Total Buying Cost (COGS)
                  </p>
                  <p className="font-mono-tabular text-2xl font-semibold mt-1 text-[#171614] dark:text-[#F2EFE9]">
                    {isCostVisible
                      ? `₹${ownerProfitAnalytics.totalCogs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                      : '₹ •••••'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                    Item revenue:{' '}
                    <span className="font-mono-tabular">
                      {isCostVisible
                        ? `₹${ownerProfitAnalytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                        : '₹ •••••'}
                    </span>
                  </p>
                </div>

                <div className="p-5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Average Profit Margin
                  </p>
                  <p className="font-mono-tabular text-2xl font-semibold mt-1 text-[#9E3A2B] dark:text-[#D46A57]">
                    {isCostVisible
                      ? `${ownerProfitAnalytics.avgMarginPct.toFixed(1)}%`
                      : '•••%'}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                    {ownerProfitAnalytics.uncostedProductsCount === 0
                      ? 'All handbags have buying prices set'
                      : `${ownerProfitAnalytics.uncostedProductsCount} handbag(s) need buying price`}
                  </p>
                </div>
              </div>

              {/* Section 1: Editable Per-Product Buying Prices & Unit Profit */}
              <section className="space-y-3">
                <div>
                  <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#9E3A2B] dark:text-[#D46A57]" />
                    <span>Actual Buying Price &amp; Profit Per Handbag</span>
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Enter or update your actual buying price even while masked—saved privately in Firestore only for {PRIMARY_OWNER_EMAIL}.
                  </p>
                </div>

                <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        <th className="py-3 px-4">Handbag</th>
                        <th className="py-3 px-4 text-right">Selling Price</th>
                        <th className="py-3 px-4">My Actual Buying Price (₹)</th>
                        <th className="py-3 px-4 text-right">Profit / Bag</th>
                        <th className="py-3 px-4 text-right">Margin</th>
                        <th className="py-3 px-4 text-right">Stock Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {allProducts.map((p) => {
                        const savedCost = ownerCosts[p.id];
                        const draftCost =
                          costDrafts[p.id] ?? (savedCost !== undefined ? String(savedCost) : '');
                        const isDirty =
                          costDrafts[p.id] !== undefined &&
                          costDrafts[p.id].trim() !==
                            (savedCost !== undefined ? String(savedCost) : '');
                        const isSavingRow = Boolean(savingCostIds[p.id]);
                        const activeNumericCost =
                          draftCost.trim() !== '' && Number.isFinite(Number(draftCost))
                            ? Number(draftCost)
                            : savedCost;

                        const unitProfit =
                          activeNumericCost !== undefined ? p.price - activeNumericCost : null;
                        const upiNetProfit =
                          unitProfit !== null ? Math.max(0, p.price - 20) - activeNumericCost! : null;
                        const marginPct =
                          unitProfit !== null && p.price > 0 ? (unitProfit / p.price) * 100 : null;
                        const stockProfit =
                          unitProfit !== null ? unitProfit * p.stock : null;

                        return (
                          <tr
                            key={p.id}
                            className="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 min-w-[210px]">
                                <div className="w-11 h-9 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                                  <SafeImage
                                    src={p.imageUrl}
                                    alt={p.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-[#171614] dark:text-[#F2EFE9] truncate max-w-[220px]">
                                    {p.title}
                                  </p>
                                  <p className="font-mono-tabular text-[11px] text-stone-500">
                                    Stock: {p.stock} · {p.active ? 'Live' : 'Hidden'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                              ₹{p.price.toLocaleString('en-IN')}
                            </td>

                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5 min-w-[180px]">
                                <input
                                  type={isCostVisible ? 'number' : 'password'}
                                  inputMode="decimal"
                                  min={0}
                                  max={500000}
                                  step="any"
                                  autoComplete="off"
                                  aria-label={`Actual buying price for ${p.title}`}
                                  value={draftCost}
                                  disabled={isSavingRow}
                                  placeholder={isCostVisible ? 'Set cost' : '••••'}
                                  onChange={(e) => {
                                    const clean = e.target.value.replace(/[^0-9.]/g, '');
                                    setCostDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: clean,
                                    }));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      void handleSaveRowCost(p.id);
                                    }
                                  }}
                                  className="w-28 px-2.5 py-1.5 text-xs font-mono-tabular rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9]"
                                />
                                <button
                                  type="button"
                                  disabled={isSavingRow || !isDirty}
                                  onClick={() => void handleSaveRowCost(p.id)}
                                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                    isDirty
                                      ? 'bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                                      : 'border border-stone-200 dark:border-stone-700 text-stone-400 opacity-60 cursor-default'
                                  }`}
                                >
                                  {isSavingRow ? '...' : 'Save'}
                                </button>
                              </div>
                            </td>

                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {unitProfit === null ? (
                                <span className="text-xs text-stone-400">Not set</span>
                              ) : !isCostVisible ? (
                                <span className="font-mono-tabular text-xs text-stone-500">
                                  ₹ ••••
                                </span>
                              ) : (
                                <div>
                                  <span
                                    className={`font-mono-tabular font-semibold ${
                                      unitProfit >= 0
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {unitProfit >= 0 ? '+' : ''}₹
                                    {unitProfit.toLocaleString('en-IN', {
                                      maximumFractionDigits: 2,
                                    })}
                                  </span>
                                  {upiNetProfit !== null && (
                                    <p className="font-mono-tabular text-[10px] text-stone-500 dark:text-stone-400">
                                      UPI (-₹20): {upiNetProfit >= 0 ? '+' : ''}₹
                                      {upiNetProfit.toLocaleString('en-IN', {
                                        maximumFractionDigits: 2,
                                      })}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                              {marginPct === null ? (
                                <span className="text-xs text-stone-400">—</span>
                              ) : !isCostVisible ? (
                                <span className="text-xs text-stone-500">••%</span>
                              ) : (
                                <span
                                  className={
                                    marginPct >= 0
                                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                      : 'text-red-600 dark:text-red-400 font-medium'
                                  }
                                >
                                  {marginPct.toFixed(1)}%
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                              {stockProfit === null ? (
                                <span className="text-xs text-stone-400">—</span>
                              ) : !isCostVisible ? (
                                <span className="text-xs text-stone-500">₹ •••••</span>
                              ) : (
                                <span className="text-[#171614] dark:text-[#F2EFE9] font-medium">
                                  {stockProfit >= 0 ? '+' : ''}₹
                                  {stockProfit.toLocaleString('en-IN', {
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Section 2: Order-by-Order Actual Profit Breakdown */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold">
                      Actual Profit on Every Order ({filteredProfitOrders.length})
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      Item revenue (after any ₹20 UPI discount, excluding shipping) minus your actual buying cost.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative sm:w-60">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={profitSearch}
                        onChange={(e) => setProfitSearch(e.target.value)}
                        placeholder="Search order ID or buyer..."
                        className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19]"
                      />
                    </div>

                    {(['Active', 'Delivered', 'All'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setProfitOrderFilter(filterKey)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                          profitOrderFilter === filterKey
                            ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {filterKey}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredProfitOrders.length === 0 ? (
                  <div className="p-8 text-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] text-sm text-stone-500">
                    No matching orders found for this view.
                  </div>
                ) : (
                  <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-stone-200 dark:border-stone-800 text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          <th className="py-3 px-4">Order &amp; Buyer</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Item Revenue</th>
                          <th className="py-3 px-4 text-right">Shipping</th>
                          <th className="py-3 px-4 text-right">Buying Cost</th>
                          <th className="py-3 px-4 text-right">Final Actual Profit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                        {filteredProfitOrders.map(
                          ({
                            order,
                            itemRevenue,
                            totalCost,
                            netProfit,
                            marginPct,
                            costStatus,
                          }) => (
                            <tr
                              key={order.id}
                              className="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="min-w-[220px]">
                                  <p className="font-mono-tabular text-xs font-semibold text-[#171614] dark:text-[#F2EFE9] break-all">
                                    {order.id}
                                  </p>
                                  <p className="text-xs text-stone-600 dark:text-stone-300">
                                    {order.customerName} · {order.paymentMethod} ({getOrderPaymentReference(order)}) ·{' '}
                                    {order.itemCount} {order.itemCount === 1 ? 'bag' : 'bags'}
                                  </p>
                                  <p className="text-[11px] text-stone-400 line-clamp-1 max-w-[280px]">
                                    {order.itemsSummary}
                                  </p>
                                </div>
                              </td>

                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="flex flex-col items-start gap-1">
                                  <span className="text-xs px-2 py-0.5 rounded bg-[#9E3A2B]/10 dark:bg-[#D46A57]/15 text-[#9E3A2B] dark:text-[#D46A57] font-semibold">
                                    {order.status}
                                  </span>
                                  {isOrderPaymentVerified(order) && (
                                    <button
                                      type="button"
                                      onClick={() => setBillOrderId(order.id)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                    >
                                      <ReceiptText className="w-3 h-3" />
                                      <span>Verified Bill</span>
                                    </button>
                                  )}
                                </div>
                              </td>

                              <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                                {isCostVisible
                                  ? `₹${itemRevenue.toLocaleString('en-IN')}`
                                  : '₹ ••••'}
                              </td>

                              <td className="py-3 px-4 text-right font-mono-tabular text-xs text-stone-500 whitespace-nowrap">
                                {order.shippingAmount === 0
                                  ? 'Free'
                                  : `₹${order.shippingAmount.toLocaleString('en-IN')}`}
                              </td>

                              <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                                {costStatus === 'loading' ? (
                                  <span className="text-xs text-stone-400">Loading...</span>
                                ) : costStatus === 'missing' ? (
                                  <span className="text-xs text-amber-600 dark:text-amber-400">
                                    Cost missing
                                  </span>
                                ) : !isCostVisible ? (
                                  <span className="text-xs text-stone-500">₹ ••••</span>
                                ) : (
                                  `₹${(totalCost ?? 0).toLocaleString('en-IN', {
                                    maximumFractionDigits: 2,
                                  })}`
                                )}
                              </td>

                              <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                                {costStatus !== 'ready' ? (
                                  <span className="text-xs text-stone-400">—</span>
                                ) : !isCostVisible ? (
                                  <span className="text-xs text-stone-500">₹ ••••</span>
                                ) : (
                                  <div>
                                    <span
                                      className={`font-semibold ${
                                        (netProfit ?? 0) >= 0
                                          ? 'text-emerald-700 dark:text-emerald-400'
                                          : 'text-red-600 dark:text-red-400'
                                      }`}
                                    >
                                      {(netProfit ?? 0) >= 0 ? '+' : ''}₹
                                      {(netProfit ?? 0).toLocaleString('en-IN', {
                                        maximumFractionDigits: 2,
                                      })}
                                    </span>
                                    <p className="text-[10px] text-stone-500 dark:text-stone-400">
                                      {(marginPct ?? 0).toFixed(1)}% margin
                                    </p>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {(() => {
        const activeBillOrder = billOrderId
          ? orders.find((o) => o.id === billOrderId) ?? null
          : null;
        return (
          <BillModal
            order={activeBillOrder}
            items={activeBillOrder ? orderItemsMap[activeBillOrder.id] : undefined}
            loadingItems={Boolean(activeBillOrder && !orderItemsMap[activeBillOrder.id])}
            onClose={() => setBillOrderId(null)}
          />
        );
      })()}
    </div>
  );
}
