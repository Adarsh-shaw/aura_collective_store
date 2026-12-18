import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  INITIAL_CATALOG,
  INITIAL_REVIEWS,
  PRIMARY_OWNER_EMAIL,
  STORE_NAME,
  STUDIO_ADMIN_EMAILS,
} from '../data/catalog';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { isGoogleDriveFolderUrl, normalizeProductImageUrl } from '../lib/imageUrl';
import { generatePaymentReference, generateUniqueOrderId } from '../lib/orderIds';
import {
  BLUEPRINT_LIMITS,
  type CartItem,
  type CategoryName,
  type CollectionName,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type Review,
  type UserProfile,
  type WishlistItem,
} from '../types/store';

interface CheckoutPayload {
  customerName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentScreenshotName?: string;
}

interface StoreContextValue {
  // Theme
  darkMode: boolean;
  toggleDarkMode: () => void;

  // Auth & Profile
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPrimaryOwner: boolean;
  profile: UserProfile | null;
  registeredUsers: UserProfile[];
  usersFetchError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveCustomMeasurements: (notes: string) => Promise<void>;

  // Primary Owner Private Cost & Profit (adarshshaw337@gmail.com ONLY)
  ownerCosts: Record<string, number>;
  upsertOwnerCost: (productId: string, buyingPrice: number | null) => Promise<void>;

  // Catalog & Filters
  products: Product[];
  allProducts: Product[];
  firestoreProductIds: string[];
  selectedCollection: CollectionName | 'All';
  setSelectedCollection: (col: CollectionName | 'All') => void;
  selectedCategory: CategoryName | 'All';
  setSelectedCategory: (cat: CategoryName | 'All') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  upsertProduct: (product: Product) => Promise<void>;
  updateProductStock: (productId: string, stock: number) => Promise<void>;
  toggleProductActive: (productId: string, active: boolean) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;

  // Cart & Wishlist (Real-Time Synced)
  cart: CartItem[];
  wishlist: WishlistItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, size: string, customNotes?: string) => Promise<void>;
  updateCartQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeFromCart: (cartItemId: string) => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
  isInWishlist: (productId: string) => boolean;

  // Orders (Real-Time Synced)
  orders: Order[];
  placeOrder: (payload: CheckoutPayload) => Promise<Order>;
  cancelOrder: (orderId: string) => Promise<void>;
  updateOrderStatusAsAdmin: (orderId: string, status: OrderStatus) => Promise<void>;
  verifyOrderPaymentAsAdmin: (orderId: string, verified: boolean) => Promise<void>;
  fetchOrderItems: (orderId: string) => Promise<OrderItem[]>;

  // Reviews (Real-Time Synced)
  reviews: Review[];
  submitReview: (
    productId: string,
    rating: number,
    sizePurchased: string,
    comment: string
  ) => Promise<void>;
  updateReview: (
    reviewId: string,
    rating: number,
    sizePurchased: string,
    comment: string
  ) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;

  // UI Overlays & Navigation
  isAdminView: boolean;
  setIsAdminView: (open: boolean) => void;
  activeProduct: Product | null;
  preferredProductMedia: 'image' | 'video';
  setActiveProduct: (product: Product | null, media?: 'image' | 'video') => void;
  shareProduct: (product: Product) => Promise<'shared' | 'copied'>;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isOrdersOpen: boolean;
  setIsOrdersOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const GUEST_CART_KEY = 'aura_collective_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'aura_collective_guest_wishlist_v1';
const THEME_KEY = 'aura_collective_theme';
const DELETED_PRODUCTS_KEY = 'aura_collective_deleted_products_v1';

export function getProductShareUrl(productId: string): string {
  if (typeof window === 'undefined') {
    return `?product=${encodeURIComponent(productId)}`;
  }
  const url = new URL(window.location.href);
  url.hash = '';
  url.searchParams.set('product', productId);
  return url.toString();
}

function buildCleanStorefrontUrl(hash = ''): string {
  const url = new URL(window.location.href);
  url.searchParams.delete('product');
  url.hash = hash;
  return `${url.pathname}${url.search}${url.hash}`;
}

function buildProductRelativeUrl(productId: string): string {
  const url = new URL(window.location.href);
  url.hash = '';
  url.searchParams.set('product', productId);
  return `${url.pathname}${url.search}`;
}

function sanitizeIdPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'item';
}

function makeCartItemId(productId: string, size: string): string {
  return sanitizeIdPart(`${productId}__${size}`).slice(0, 120);
}

function toDate(val: unknown): Date | undefined {
  if (!val) return undefined;
  if (val instanceof Date) return val;
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate();
  }
  return undefined;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAdminRegistryDoc, setHasAdminRegistryDoc] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [usersFetchError, setUsersFetchError] = useState<string | null>(null);
  const [ownerCosts, setOwnerCosts] = useState<Record<string, number>>({});

  const [firestoreProducts, setFirestoreProducts] = useState<Record<string, Product>>({});
  const [deletedProductIds, setDeletedProductIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(DELETED_PRODUCTS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedCollection, setSelectedCollection] = useState<CollectionName | 'All'>('All');
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as WishlistItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);

  const [isAdminView, setIsAdminViewState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.location.hash === '#admin';
    }
    return false;
  });
  const [requestedProductId, setRequestedProductId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('product');
  });
  const [preferredProductMedia, setPreferredProductMedia] = useState<'image' | 'video'>('image');
  const [isCartOpen, setIsCartOpenState] = useState(false);
  const [isOrdersOpen, setIsOrdersOpenState] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const historyActionTokenRef = useRef(0);

  // If visitor opened a shared ?product=... URL directly, keep a storefront base entry
  // behind it so pressing the device Back button returns to the store instead of exiting.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialPid = new URLSearchParams(window.location.search).get('product');
    if (initialPid && !window.history.state?.auraSeeded) {
      const baseUrl = buildCleanStorefrontUrl();
      const productUrl = buildProductRelativeUrl(initialPid);
      window.history.replaceState({ auraBase: true }, '', baseUrl);
      window.history.pushState(
        { auraOverlay: 'product', productId: initialPid, auraSeeded: true },
        '',
        productUrl
      );
    }
  }, []);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const overlayState = (event.state ?? window.history.state) as
        | { auraOverlay?: string; productId?: string }
        | null;
      const params = new URLSearchParams(window.location.search);
      setRequestedProductId(params.get('product'));
      setIsAdminViewState(window.location.hash === '#admin');
      setIsCartOpenState(overlayState?.auraOverlay === 'cart');
      setIsOrdersOpenState(overlayState?.auraOverlay === 'orders');
    };
    const onHashChange = () => {
      setIsAdminViewState(window.location.hash === '#admin');
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const scheduleOverlayBack = (expectedOverlay: 'product' | 'cart' | 'orders' | 'admin') => {
    if (typeof window === 'undefined') return;
    const token = ++historyActionTokenRef.current;
    queueMicrotask(() => {
      if (
        historyActionTokenRef.current === token &&
        window.history.state?.auraOverlay === expectedOverlay
      ) {
        window.history.back();
      }
    });
  };

  const setActiveProduct = (product: Product | null, media: 'image' | 'video' = 'image') => {
    if (product) {
      historyActionTokenRef.current += 1;
      setPreferredProductMedia(media === 'video' && product.videoUrl ? 'video' : 'image');
      setRequestedProductId(product.id);
      if (typeof window !== 'undefined') {
        const productUrl = buildProductRelativeUrl(product.id);
        const currentOverlay = window.history.state?.auraOverlay;
        const nextState = { auraOverlay: 'product', productId: product.id, auraSeeded: true };
        if (currentOverlay === 'product' || currentOverlay === 'orders' || currentOverlay === 'cart') {
          window.history.replaceState(nextState, '', productUrl);
        } else {
          window.history.pushState(nextState, '', productUrl);
        }
      }
      return;
    }

    setPreferredProductMedia('image');
    setRequestedProductId(null);
    if (typeof window !== 'undefined') {
      if (window.history.state?.auraOverlay === 'product') {
        scheduleOverlayBack('product');
      } else if (new URLSearchParams(window.location.search).has('product')) {
        historyActionTokenRef.current += 1;
        window.history.replaceState(null, '', buildCleanStorefrontUrl(window.location.hash));
      }
    }
  };

  const setIsCartOpen = (open: boolean) => {
    if (open) {
      historyActionTokenRef.current += 1;
      setIsCartOpenState(true);
      if (typeof window !== 'undefined' && window.history.state?.auraOverlay !== 'cart') {
        const cleanUrl = buildCleanStorefrontUrl(window.location.hash);
        const currentOverlay = window.history.state?.auraOverlay;
        if (currentOverlay === 'orders' || currentOverlay === 'product') {
          window.history.replaceState({ auraOverlay: 'cart' }, '', cleanUrl);
        } else {
          window.history.pushState({ auraOverlay: 'cart' }, '', cleanUrl);
        }
      }
      return;
    }

    setIsCartOpenState(false);
    if (typeof window !== 'undefined' && window.history.state?.auraOverlay === 'cart') {
      scheduleOverlayBack('cart');
    }
  };

  const setIsOrdersOpen = (open: boolean) => {
    if (open) {
      historyActionTokenRef.current += 1;
      setIsOrdersOpenState(true);
      if (typeof window !== 'undefined' && window.history.state?.auraOverlay !== 'orders') {
        const cleanUrl = buildCleanStorefrontUrl(window.location.hash);
        const currentOverlay = window.history.state?.auraOverlay;
        if (currentOverlay === 'cart' || currentOverlay === 'product') {
          window.history.replaceState({ auraOverlay: 'orders' }, '', cleanUrl);
        } else {
          window.history.pushState({ auraOverlay: 'orders' }, '', cleanUrl);
        }
      }
      return;
    }

    setIsOrdersOpenState(false);
    if (typeof window !== 'undefined' && window.history.state?.auraOverlay === 'orders') {
      scheduleOverlayBack('orders');
    }
  };

  const setIsAdminView = (open: boolean) => {
    if (open) {
      historyActionTokenRef.current += 1;
      setIsAdminViewState(true);
      if (typeof window !== 'undefined') {
        const adminUrl = buildCleanStorefrontUrl('#admin');
        if (window.history.state?.auraOverlay === 'admin') {
          window.history.replaceState({ auraOverlay: 'admin' }, '', adminUrl);
        } else {
          window.history.pushState({ auraOverlay: 'admin' }, '', adminUrl);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setIsAdminViewState(false);
    if (typeof window !== 'undefined') {
      if (window.history.state?.auraOverlay === 'admin') {
        scheduleOverlayBack('admin');
      } else if (window.location.hash === '#admin') {
        historyActionTokenRef.current += 1;
        window.history.replaceState(null, '', buildCleanStorefrontUrl());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const shareProduct = async (product: Product): Promise<'shared' | 'copied'> => {
    const shareUrl = getProductShareUrl(product.id);
    const priceText = `₹${product.price.toLocaleString('en-IN')}`;
    const shareText = `${product.title} (${priceText}) — ${STORE_NAME}`;
    const isTouchMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);

    if (
      isTouchMobile &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: product.title,
          text: shareText,
          url: shareUrl,
        });
        showToast('Product link shared.');
        return 'shared';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'shared';
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Unique product link copied — ready to share.');
      return 'copied';
    } catch {
      showToast(`Product link: ${shareUrl}`);
      return 'copied';
    }
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Apply dark mode class + localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (user && user.emailVerified) {
      const userRef = doc(db, 'users', user.uid);
      void updateDoc(userRef, {
        darkMode: next,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Ignore if profile doc isn't initialized yet
      });
    }
  };

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      ((user.email && STUDIO_ADMIN_EMAILS.includes(user.email.toLowerCase())) ||
        hasAdminRegistryDoc)
  );

  const isPrimaryOwner = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === PRIMARY_OWNER_EMAIL
  );

  // Persist deleted built-in product IDs locally
  useEffect(() => {
    try {
      localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deletedProductIds));
    } catch {
      // ignore storage quota errors
    }
  }, [deletedProductIds]);

  // Merge local instant catalog with real-time Firestore updates
  const allProducts = useMemo(() => {
    const deletedSet = new Set(deletedProductIds);
    const map = new Map<string, Product>();
    for (const p of INITIAL_CATALOG) {
      if (!deletedSet.has(p.id)) {
        map.set(p.id, p);
      }
    }
    for (const [id, fp] of Object.entries(firestoreProducts)) {
      if (deletedSet.has(id) && !fp.active) {
        continue;
      }
      const localMatch = INITIAL_CATALOG.find((p) => p.id === id);
      map.set(id, {
        ...fp,
        imageUrl:
          (fp.imageUrl === '/assets/aistudio/image_ac23073b.png' ||
            fp.imageUrl === '/assets/aistudio/image_5d5c24c1.png') &&
          localMatch
            ? localMatch.imageUrl
            : fp.imageUrl,
        galleryImages: fp.galleryImages ?? localMatch?.galleryImages,
        videoUrl: fp.videoUrl ?? localMatch?.videoUrl,
        variants: fp.variants ?? localMatch?.variants,
      });
    }
    return Array.from(map.values());
  }, [firestoreProducts, deletedProductIds]);

  const products = useMemo(
    () => allProducts.filter((p) => p.active),
    [allProducts]
  );

  const activeProduct = useMemo(() => {
    if (!requestedProductId) return null;
    return allProducts.find((p) => p.id === requestedProductId) ?? null;
  }, [allProducts, requestedProductId]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = activeProduct
      ? `${activeProduct.title} — ${STORE_NAME}`
      : `${STORE_NAME} — Handcrafted Purses & Leather Goods`;
  }, [activeProduct]);

  const firestoreProductIds = useMemo(
    () => Object.keys(firestoreProducts),
    [firestoreProducts]
  );

  // Merge seed reviews with real-time Firestore reviews
  const reviews = useMemo(() => {
    const byId = new Map<string, Review>();
    for (const r of INITIAL_REVIEWS) {
      byId.set(r.id, r);
    }
    for (const r of firestoreReviews) {
      byId.set(r.id, r);
    }
    return Array.from(byId.values()).sort((a, b) => {
      const ta = a.createdAt?.getTime() ?? 0;
      const tb = b.createdAt?.getTime() ?? 0;
      return tb - ta;
    });
  }, [firestoreReviews]);

  // Persist guest cart & wishlist locally when not signed in
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [cart, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlist));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [wishlist, user]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setHasAdminRegistryDoc(false);
        setRegisteredUsers([]);
        setUsersFetchError(null);
        setOrders([]);
        try {
          const savedCart = localStorage.getItem(GUEST_CART_KEY);
          setCart(savedCart ? (JSON.parse(savedCart) as CartItem[]) : []);
          const savedWish = localStorage.getItem(GUEST_WISHLIST_KEY);
          setWishlist(savedWish ? (JSON.parse(savedWish) as WishlistItem[]) : []);
        } catch {
          setCart([]);
          setWishlist([]);
        }
        return;
      }

      if (!nextUser.emailVerified) {
        setHasAdminRegistryDoc(false);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setHasAdminRegistryDoc(adminSnap.exists());
      } catch {
        setHasAdminRegistryDoc(false);
      }

      // Ensure UserProfile exists and merge any guest bag/wishlist items
      const profilePath = `users/${nextUser.uid}`;
      const profileRef = doc(db, 'users', nextUser.uid);
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || 'Aura Guest').slice(0, 100),
            email: (nextUser.email || '').slice(0, 160),
            darkMode,
            studentVerified: false,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      }

      // Merge guest cart into Firestore
      try {
        const guestCartRaw = localStorage.getItem(GUEST_CART_KEY);
        const guestCart: CartItem[] = guestCartRaw ? JSON.parse(guestCartRaw) : [];
        if (guestCart.length > 0) {
          const batch = writeBatch(db);
          for (const item of guestCart) {
            const itemId = makeCartItemId(item.productId, item.size);
            batch.set(doc(db, 'users', nextUser.uid, 'cart', itemId), {
              productId: item.productId,
              title: item.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
              collection: item.collection.slice(0, 60),
              price: item.price,
              size: item.size.slice(0, BLUEPRINT_LIMITS.SIZE_MAX),
              ...(item.customNotes
                ? { customNotes: item.customNotes.slice(0, BLUEPRINT_LIMITS.CUSTOM_NOTES_MAX) }
                : {}),
              quantity: Math.min(Math.max(1, Math.round(item.quantity)), BLUEPRINT_LIMITS.MAX_QUANTITY),
              imageUrl: item.imageUrl.slice(0, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          localStorage.removeItem(GUEST_CART_KEY);
        }

        const guestWishRaw = localStorage.getItem(GUEST_WISHLIST_KEY);
        const guestWish: WishlistItem[] = guestWishRaw ? JSON.parse(guestWishRaw) : [];
        if (guestWish.length > 0) {
          const batch = writeBatch(db);
          for (const w of guestWish) {
            batch.set(doc(db, 'users', nextUser.uid, 'wishlist', w.productId), {
              productId: w.productId,
              title: w.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
              price: w.price,
              imageUrl: w.imageUrl.slice(0, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
              addedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          localStorage.removeItem(GUEST_WISHLIST_KEY);
        }
      } catch (err) {
        console.warn('Guest state merge skipped:', err);
      }
    });

    return () => unsub();
  }, []);

  // Public real-time Firestore listeners (Catalog + Reviews)
  useEffect(() => {
    const productsQuery = isAdmin
      ? collection(db, 'products')
      : query(collection(db, 'products'), where('active', '==', true));
    const unsubProducts = onSnapshot(
      productsQuery,
      (snapshot) => {
        const validCats = new Set(['Totes', 'Crossbody', 'Clutches']);
        const nextMap: Record<string, Product> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const cat = String(data.category || '');
          if (!validCats.has(cat)) return;
          nextMap[docSnap.id] = {
            id: docSnap.id,
            title: String(data.title || ''),
            collection: data.collection as CollectionName,
            category: cat as CategoryName,
            price: Number(data.price || 0),
            originalPrice: data.originalPrice ? Number(data.originalPrice) : undefined,
            stock: Number(data.stock ?? 0),
            description: String(data.description || ''),
            fabric: String(data.fabric || ''),
            artisanNote: String(data.artisanNote || ''),
            imageUrl: String(data.imageUrl || ''),
            sizes: Array.isArray(data.sizes) ? data.sizes.map(String) : ['Medium'],
            tag: data.tag ? String(data.tag) : undefined,
            active: Boolean(data.active),
          };
        });
        setFirestoreProducts(nextMap);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );

    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('published', '==', true)
    );
    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const list: Review[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            productId: String(data.productId || ''),
            userId: String(data.userId || ''),
            authorName: String(data.authorName || 'Customer'),
            sizePurchased: String(data.sizePurchased || 'M'),
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            published: Boolean(data.published),
            createdAt: toDate(data.createdAt),
          };
        });
        setFirestoreReviews(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      }
    );

    return () => {
      unsubProducts();
      unsubReviews();
    };
  }, [isAdmin]);

  // Authenticated real-time listeners (Profile, Cart, Wishlist, Orders)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const uid = user.uid;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const nextProfile: UserProfile = {
            uid: String(d.uid || uid),
            displayName: String(d.displayName || user.displayName || ''),
            email: String(d.email || user.email || ''),
            darkMode: typeof d.darkMode === 'boolean' ? d.darkMode : undefined,
            studentVerified: Boolean(d.studentVerified),
            studentEmail: d.studentEmail ? String(d.studentEmail) : undefined,
            studentCode: d.studentCode ? String(d.studentCode) : undefined,
            savedMeasurements: d.savedMeasurements ? String(d.savedMeasurements) : undefined,
          };
          setProfile(nextProfile);
          if (typeof nextProfile.darkMode === 'boolean') {
            setDarkMode(nextProfile.darkMode);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubCart = onSnapshot(
      collection(db, 'users', uid, 'cart'),
      (snap) => {
        const items: CartItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            cartItemId: d.id,
            productId: String(data.productId || ''),
            title: String(data.title || ''),
            collection: String(data.collection || ''),
            price: Number(data.price || 0),
            size: String(data.size || 'M'),
            customNotes: data.customNotes ? String(data.customNotes) : undefined,
            quantity: Number(data.quantity || 1),
            imageUrl: String(data.imageUrl || ''),
          };
        });
        setCart(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/cart`);
      }
    );

    const unsubWishlist = onSnapshot(
      collection(db, 'users', uid, 'wishlist'),
      (snap) => {
        const items: WishlistItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            productId: String(data.productId || d.id),
            title: String(data.title || ''),
            price: Number(data.price || 0),
            imageUrl: String(data.imageUrl || ''),
          };
        });
        setWishlist(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/wishlist`);
      }
    );

    const ordersQuery = isAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', uid));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list: Order[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              customerName: String(data.customerName || ''),
              phone: String(data.phone || ''),
              address: String(data.address || ''),
              city: String(data.city || ''),
              postalCode: String(data.postalCode || ''),
              paymentMethod: (data.paymentMethod || 'COD') as PaymentMethod,
              paymentReference: data.paymentReference ? String(data.paymentReference) : undefined,
              promoCode: data.promoCode ? String(data.promoCode) : undefined,
              discountAmount: Number(data.discountAmount || 0),
              shippingAmount: Number(data.shippingAmount || 0),
              totalAmount: Number(data.totalAmount || 0),
              itemCount: Number(data.itemCount || 1),
              itemsSummary: String(data.itemsSummary || ''),
              status: (data.status || 'Placed') as OrderStatus,
              paymentVerified: typeof data.paymentVerified === 'boolean' ? data.paymentVerified : undefined,
              paymentVerifiedAt: toDate(data.paymentVerifiedAt),
              createdAt: toDate(data.createdAt),
              updatedAt: toDate(data.updatedAt),
            };
          })
          .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
        setOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => {
      unsubProfile();
      unsubCart();
      unsubWishlist();
      unsubOrders();
    };
  }, [authReady, user, isAdmin]);

  // Admin-only real-time listener for registered store users
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !isAdmin || !isAdminView) {
      return;
    }

    setUsersFetchError(null);
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: UserProfile[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: String(data.uid || d.id),
              displayName: String(data.displayName || 'Aura Guest'),
              email: String(data.email || ''),
              darkMode: typeof data.darkMode === 'boolean' ? data.darkMode : undefined,
              studentVerified: Boolean(data.studentVerified),
              studentEmail: data.studentEmail ? String(data.studentEmail) : undefined,
              studentCode: data.studentCode ? String(data.studentCode) : undefined,
              savedMeasurements: data.savedMeasurements ? String(data.savedMeasurements) : undefined,
              updatedAt: toDate(data.updatedAt),
            };
          })
          .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
        setRegisteredUsers(list);
      },
      (error) => {
        console.warn('Unable to list users collection:', error);
        setUsersFetchError(
          'Your signed-in account does not currently have Firestore rules permission to list all user profiles.'
        );
      }
    );

    return () => unsubUsers();
  }, [authReady, user, isAdmin, isAdminView]);

  // Primary-owner-only real-time listener for private buying costs (adarshshaw337@gmail.com ONLY)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !isPrimaryOwner || !isAdminView) {
      setOwnerCosts({});
      return;
    }

    const unsubCosts = onSnapshot(
      collection(db, 'ownerCosts'),
      (snap) => {
        const nextMap: Record<string, number> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          const val = Number(data.buyingPrice);
          if (Number.isFinite(val) && val >= 0) {
            nextMap[d.id] = val;
          }
        });
        setOwnerCosts(nextMap);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'ownerCosts');
      }
    );

    return () => unsubCosts();
  }, [authReady, user, isPrimaryOwner, isAdminView]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in. Bag, wishlist, and orders are synced in real time.');
    } catch (err) {
      console.error('Sign-in failed:', err);
      showToast('Sign-in was cancelled or blocked by your browser popup settings.');
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    showToast('Signed out of your AURA COLLECTIVE STORE account.');
  };

  const saveCustomMeasurements = async (notes: string) => {
    const cleanNotes = notes.trim().slice(0, BLUEPRINT_LIMITS.SAVED_MEASUREMENTS_MAX);
    if (!user || !user.emailVerified) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedMeasurements: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      showToast('Custom strap & monogram preferences saved to your profile.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const upsertProduct = async (product: Product, options?: { toastText?: string }) => {
    if (!isAdmin) {
      throw new Error('Only the studio owner can upload or edit products.');
    }
    const cleanId = sanitizeIdPart(product.id).slice(0, 64);
    const cleanTitle = product.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
    const cleanDesc = product.description.trim().slice(0, 800);
    const cleanFabric = product.fabric.trim().slice(0, 160);
    const cleanArtisan = product.artisanNote.trim().slice(0, 300);
    const cleanImg = normalizeProductImageUrl(product.imageUrl);
    const cleanTag = product.tag?.trim().slice(0, 40);
    const cleanPrice = Number(product.price);
    const cleanOriginalPrice = product.originalPrice ? Number(product.originalPrice) : undefined;
    const cleanStock = Math.min(10000, Math.max(0, Math.round(Number(product.stock))));
    const cleanSizes = product.sizes.map((s) => s.trim()).filter(Boolean).slice(0, 10);

    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(cleanId) || cleanId.length < 2) {
      throw new Error('Product ID must use letters, numbers, hyphens, or underscores.');
    }
    if (cleanTitle.length < 2) throw new Error('Product title must be at least 2 characters.');
    if (!Number.isFinite(cleanPrice) || cleanPrice <= 0 || cleanPrice > 500000) {
      throw new Error('Price must be between ₹1 and ₹500,000.');
    }
    if (cleanOriginalPrice !== undefined && (!Number.isFinite(cleanOriginalPrice) || cleanOriginalPrice < cleanPrice)) {
      throw new Error('Original price must be greater than or equal to the selling price.');
    }
    if (cleanDesc.length < 2) throw new Error('Please enter a handbag description.');
    if (cleanFabric.length < 2) throw new Error('Please specify the material or leather.');
    if (cleanArtisan.length < 2) throw new Error('Please enter a hardware & craft note.');
    if (isGoogleDriveFolderUrl(product.imageUrl)) {
      throw new Error('You pasted a Google Drive folder link. Open the specific image file in Google Drive, share it with "Anyone with the link", and paste the file link.');
    }
    if (cleanImg.length < 5) throw new Error('Please select, upload, or paste a valid product image or Google Drive image link.');
    if (cleanImg.length > BLUEPRINT_LIMITS.IMAGE_URL_MAX) {
      throw new Error('Product image is too large to store. Please upload a smaller photo or paste a Google Drive / image URL.');
    }
    if (cleanSizes.length === 0) throw new Error('Select at least one edition or strap option.');

    const path = `products/${cleanId}`;
    try {
      await setDoc(doc(db, 'products', cleanId), {
        id: cleanId,
        title: cleanTitle,
        collection: product.collection,
        category: product.category,
        price: cleanPrice,
        ...(cleanOriginalPrice !== undefined && cleanOriginalPrice >= cleanPrice
          ? { originalPrice: cleanOriginalPrice }
          : {}),
        stock: cleanStock,
        description: cleanDesc,
        fabric: cleanFabric,
        artisanNote: cleanArtisan,
        imageUrl: cleanImg,
        sizes: cleanSizes,
        ...(cleanTag ? { tag: cleanTag } : {}),
        active: Boolean(product.active),
        updatedAt: serverTimestamp(),
      });
      setDeletedProductIds((prev) => prev.filter((id) => id !== cleanId));
      showToast(options?.toastText ?? `Saved "${cleanTitle}" to Firestore catalog.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const upsertOwnerCost = async (productId: string, buyingPrice: number | null) => {
    if (!isPrimaryOwner) {
      throw new Error('Private buying prices are restricted to the primary studio owner.');
    }
    const cleanId = sanitizeIdPart(productId).slice(0, 64);
    if (!BLUEPRINT_LIMITS.ID_PATTERN.test(cleanId) || cleanId.length < 2) {
      throw new Error('Invalid product ID.');
    }
    const path = `ownerCosts/${cleanId}`;
    try {
      if (buyingPrice === null) {
        await deleteDoc(doc(db, 'ownerCosts', cleanId));
        showToast('Private buying price cleared.');
        return;
      }
      const cleanCost = Number(buyingPrice);
      if (!Number.isFinite(cleanCost) || cleanCost < 0 || cleanCost > 500000) {
        throw new Error('Actual buying price must be between ₹0 and ₹500,000.');
      }
      await setDoc(doc(db, 'ownerCosts', cleanId), {
        productId: cleanId,
        buyingPrice: Math.round(cleanCost * 100) / 100,
        updatedAt: serverTimestamp(),
      });
      showToast('Private buying price saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const updateProductStock = async (productId: string, stock: number) => {
    if (!isAdmin) {
      throw new Error('Only the studio owner can update stock.');
    }
    const existing = allProducts.find((p) => p.id === productId);
    if (!existing) {
      throw new Error('Product could not be found in inventory.');
    }
    const clamped = Math.min(10000, Math.max(0, Math.round(Number.isFinite(stock) ? stock : 0)));
    await upsertProduct(
      {
        ...existing,
        stock: clamped,
      },
      { toastText: `Updated "${existing.title}" stock to ${clamped}.` }
    );
  };

  const toggleProductActive = async (productId: string, active: boolean) => {
    if (!isAdmin) {
      throw new Error('Only the studio owner can update product visibility.');
    }
    const existing = allProducts.find((p) => p.id === productId);
    if (!existing) {
      throw new Error('Product could not be found in inventory.');
    }
    await upsertProduct(
      {
        ...existing,
        active,
      },
      {
        toastText: active
          ? `"${existing.title}" is now Live on storefront.`
          : `"${existing.title}" is now Hidden from storefront.`,
      }
    );
  };

  const deleteProduct = async (productId: string) => {
    if (!isAdmin) {
      throw new Error('Only the studio owner can delete products.');
    }
    const existing = allProducts.find((p) => p.id === productId);
    const isSeeded = INITIAL_CATALOG.some((p) => p.id === productId);

    if (isSeeded) {
      if (existing) {
        await upsertProduct(
          {
            ...existing,
            active: false,
          },
          { toastText: `Removed "${existing.title}" from storefront & inventory.` }
        );
      }
      setDeletedProductIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
      if (activeProduct?.id === productId) {
        setActiveProduct(null);
      }
      return;
    }

    const path = `products/${productId}`;
    try {
      await deleteDoc(doc(db, 'products', productId));
      if (activeProduct?.id === productId) {
        setActiveProduct(null);
      }
      showToast(`Deleted "${existing?.title || productId}" from Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addToCart = async (product: Product, size: string, customNotes?: string) => {
    const cleanSize = size.trim().slice(0, BLUEPRINT_LIMITS.SIZE_MAX) || 'Medium';
    const cleanNotes = customNotes?.trim().slice(0, BLUEPRINT_LIMITS.CUSTOM_NOTES_MAX);
    const matchedVariant = product.variants?.find((v) => v.label === cleanSize);
    const chosenImageUrl = matchedVariant?.imageUrl || product.imageUrl;
    const cartItemId = makeCartItemId(product.id, cleanSize);

    if (user && user.emailVerified) {
      const existingItem = cart.find((c) => c.cartItemId === cartItemId);
      const nextQty = Math.min(
        (existingItem?.quantity ?? 0) + 1,
        BLUEPRINT_LIMITS.MAX_QUANTITY
      );
      const path = `users/${user.uid}/cart/${cartItemId}`;
      try {
        if (existingItem) {
          await updateDoc(doc(db, 'users', user.uid, 'cart', cartItemId), {
            quantity: nextQty,
            size: cleanSize,
            price: product.price,
            ...(cleanNotes ? { customNotes: cleanNotes } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'cart', cartItemId), {
            productId: product.id,
            title: product.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
            collection: product.collection.slice(0, 60),
            price: product.price,
            size: cleanSize,
            ...(cleanNotes ? { customNotes: cleanNotes } : {}),
            quantity: 1,
            imageUrl: normalizeProductImageUrl(chosenImageUrl).slice(0, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    } else {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.cartItemId === cartItemId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(updated[idx].quantity + 1, BLUEPRINT_LIMITS.MAX_QUANTITY),
            customNotes: cleanNotes ?? updated[idx].customNotes,
            imageUrl: chosenImageUrl,
          };
          return updated;
        }
        return [
          ...prev,
          {
            cartItemId,
            productId: product.id,
            title: product.title,
            collection: product.collection,
            price: product.price,
            size: cleanSize,
            customNotes: cleanNotes,
            quantity: 1,
            imageUrl: chosenImageUrl,
          },
        ];
      });
    }
    showToast(`${product.title} (${cleanSize}) added to your bag.`);
  };

  const updateCartQuantity = async (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(cartItemId);
      return;
    }
    const clamped = Math.min(Math.max(1, Math.round(quantity)), BLUEPRINT_LIMITS.MAX_QUANTITY);
    if (user && user.emailVerified) {
      const path = `users/${user.uid}/cart/${cartItemId}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'cart', cartItemId), {
          quantity: clamped,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setCart((prev) =>
        prev.map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity: clamped } : item
        )
      );
    }
  };

  const removeFromCart = async (cartItemId: string) => {
    if (user && user.emailVerified) {
      const path = `users/${user.uid}/cart/${cartItemId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'cart', cartItemId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
    }
  };

  const isInWishlist = (productId: string) =>
    wishlist.some((w) => w.productId === productId);

  const toggleWishlist = async (product: Product) => {
    const exists = isInWishlist(product.id);
    if (user && user.emailVerified) {
      const path = `users/${user.uid}/wishlist/${product.id}`;
      try {
        if (exists) {
          await deleteDoc(doc(db, 'users', user.uid, 'wishlist', product.id));
          showToast(`Removed ${product.title} from wishlist.`);
        } else {
          await setDoc(doc(db, 'users', user.uid, 'wishlist', product.id), {
            productId: product.id,
            title: product.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
            price: product.price,
            imageUrl: normalizeProductImageUrl(product.imageUrl).slice(0, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
            addedAt: serverTimestamp(),
          });
          showToast(`Saved ${product.title} to your wishlist.`);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    } else {
      if (exists) {
        setWishlist((prev) => prev.filter((w) => w.productId !== product.id));
        showToast(`Removed ${product.title} from wishlist.`);
      } else {
        setWishlist((prev) => [
          ...prev,
          {
            productId: product.id,
            title: product.title,
            price: product.price,
            imageUrl: product.imageUrl,
          },
        ]);
        showToast(`Saved ${product.title} to your wishlist.`);
      }
    }
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const placeOrder = async (payload: CheckoutPayload): Promise<Order> => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with Google to place and track your order.');
    }
    if (cart.length === 0) {
      throw new Error('Your shopping bag is empty.');
    }

    const customerName = payload.customerName.trim().slice(0, BLUEPRINT_LIMITS.CUSTOMER_NAME_MAX);
    const phone = payload.phone.trim().slice(0, BLUEPRINT_LIMITS.PHONE_MAX);
    const address = payload.address.trim().slice(0, BLUEPRINT_LIMITS.ADDRESS_MAX);
    const city = payload.city.trim().slice(0, BLUEPRINT_LIMITS.CITY_MAX);
    const postalCode = payload.postalCode.trim().slice(0, BLUEPRINT_LIMITS.POSTAL_MAX);

    if (customerName.length < BLUEPRINT_LIMITS.CUSTOMER_NAME_MIN) {
      throw new Error('Please enter your full name.');
    }
    if (phone.length < BLUEPRINT_LIMITS.PHONE_MIN) {
      throw new Error('Please enter a valid 10-digit phone number.');
    }
    if (address.length < BLUEPRINT_LIMITS.ADDRESS_MIN) {
      throw new Error('Please enter your complete delivery address.');
    }
    if (city.length < BLUEPRINT_LIMITS.CITY_MIN || postalCode.length < BLUEPRINT_LIMITS.POSTAL_MIN) {
      throw new Error('Please enter a valid city and PIN code.');
    }

    if (payload.paymentMethod === 'Card') {
      throw new Error('Please choose Online Payment (UPI) or Cash on Delivery.');
    }
    const isOnlinePayment = payload.paymentMethod === 'UPI';
    const cleanScreenshotName = payload.paymentScreenshotName?.trim().slice(0, 80);
    if (isOnlinePayment && !cleanScreenshotName) {
      throw new Error('Please attach your online payment screenshot to receive the ₹20 discount and confirm your order.');
    }

    const discountAmount = isOnlinePayment && cartSubtotal > 20 ? 20 : 0;
    const cleanPromo = discountAmount > 0 ? 'ONLINE20' : undefined;
    const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
    const shippingAmount = discountedSubtotal >= 1999 ? 0 : 99;
    const totalAmount = Math.max(1, discountedSubtotal + shippingAmount);

    const itemCount = Math.min(
      50,
      cart.reduce((sum, item) => sum + item.quantity, 0)
    );
    const cleanProvidedRef = payload.paymentReference
      ?.trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toUpperCase()
      .slice(0, BLUEPRINT_LIMITS.PAYMENT_REFERENCE_MAX);
    const paymentReference =
      cleanProvidedRef && cleanProvidedRef.length >= 3
        ? cleanProvidedRef
        : generatePaymentReference(payload.paymentMethod);

    const screenshotSuffix =
      isOnlinePayment && cleanScreenshotName
        ? ` [Payment Screenshot: ${cleanScreenshotName}]`
        : '';
    const itemsSummary = (
      cart.map((i) => `${i.title} (${i.size}) x${i.quantity}`).join(', ') + screenshotSuffix
    ).slice(0, 600);

    const orderId = generateUniqueOrderId(payload.paymentMethod, paymentReference);
    const orderPath = `orders/${orderId}`;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), {
        id: orderId,
        userId: user.uid,
        customerName,
        phone,
        address,
        city,
        postalCode,
        paymentMethod: payload.paymentMethod,
        paymentReference,
        ...(cleanPromo ? { promoCode: cleanPromo } : {}),
        discountAmount,
        shippingAmount,
        totalAmount,
        itemCount,
        itemsSummary,
        status: 'Placed',
        paymentVerified: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      cart.forEach((item, index) => {
        const lineItemId = sanitizeIdPart(`item_${index}_${item.productId}`);
        batch.set(doc(db, 'orders', orderId, 'items', lineItemId), {
          userId: user.uid,
          productId: item.productId,
          title: item.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
          size: item.size.slice(0, BLUEPRINT_LIMITS.SIZE_MAX),
          ...(item.customNotes
            ? { customNotes: item.customNotes.slice(0, BLUEPRINT_LIMITS.CUSTOM_NOTES_MAX) }
            : {}),
          quantity: item.quantity,
          price: item.price,
        });
        batch.delete(doc(db, 'users', user.uid, 'cart', item.cartItemId));
      });

      await batch.commit();
      showToast(`Order ${orderId} confirmed!`);

      return {
        id: orderId,
        userId: user.uid,
        customerName,
        phone,
        address,
        city,
        postalCode,
        paymentMethod: payload.paymentMethod,
        paymentReference,
        promoCode: cleanPromo,
        discountAmount,
        shippingAmount,
        totalAmount,
        itemCount,
        itemsSummary,
        status: 'Placed',
        paymentVerified: false,
        createdAt: new Date(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, orderPath);
    }
  };

  const cancelOrder = async (orderId: string) => {
    if (!user || !user.emailVerified) return;
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast(`Order ${orderId} cancelled.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const updateOrderStatusAsAdmin = async (orderId: string, status: OrderStatus) => {
    if (!isAdmin) return;
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`Updated ${orderId} to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const verifyOrderPaymentAsAdmin = async (orderId: string, verified: boolean) => {
    if (!isAdmin) return;
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        paymentVerified: verified,
        ...(verified ? { paymentVerifiedAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      });
      showToast(
        verified
          ? `Payment verified for ${orderId} — official bill is now ready in history.`
          : `Payment verification reset for ${orderId}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const fetchOrderItems = async (orderId: string): Promise<OrderItem[]> => {
    if (!user || !user.emailVerified) return [];
    const path = `orders/${orderId}/items`;
    try {
      const snap = await getDocs(collection(db, 'orders', orderId, 'items'));
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          productId: String(data.productId || ''),
          title: String(data.title || ''),
          size: String(data.size || ''),
          customNotes: data.customNotes ? String(data.customNotes) : undefined,
          quantity: Number(data.quantity || 1),
          price: Number(data.price || 0),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const submitReview = async (
    productId: string,
    rating: number,
    sizePurchased: string,
    comment: string
  ) => {
    const cleanComment = comment.trim().slice(0, BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX);
    if (cleanComment.length < BLUEPRINT_LIMITS.REVIEW_COMMENT_MIN) {
      throw new Error('Please write at least 4 characters about craftsmanship and carry.');
    }

    let activeUser = user;
    if (!activeUser || !activeUser.emailVerified) {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
      } catch {
        throw new Error('Please complete Google sign-in to publish your review.');
      }
      if (!activeUser || !activeUser.emailVerified) {
        throw new Error('A verified Google account is required to post a review.');
      }
    }

    const rawAuthor = (activeUser.displayName || 'Verified Buyer').trim();
    const authorName = (rawAuthor.length >= 2 ? rawAuthor : 'Verified Buyer').slice(0, 80);
    const cleanSize = sizePurchased.trim().slice(0, BLUEPRINT_LIMITS.SIZE_MAX) || 'Medium';
    const reviewId = `rev_${Date.now()}_${sanitizeIdPart(activeUser.uid).slice(0, 8)}`;
    const path = `reviews/${reviewId}`;
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        id: reviewId,
        productId,
        userId: activeUser.uid,
        authorName,
        sizePurchased: cleanSize,
        rating: Math.min(5, Math.max(1, Math.round(rating))),
        comment: cleanComment,
        published: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Thank you! Your purse review is live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateReview = async (
    reviewId: string,
    rating: number,
    sizePurchased: string,
    comment: string
  ) => {
    if (!user || !user.emailVerified) {
      throw new Error('Sign in with Google to edit your review.');
    }
    const cleanComment = comment.trim().slice(0, BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX);
    if (cleanComment.length < BLUEPRINT_LIMITS.REVIEW_COMMENT_MIN) {
      throw new Error('Please write at least 4 characters about craftsmanship and carry.');
    }
    const cleanSize = sizePurchased.trim().slice(0, BLUEPRINT_LIMITS.SIZE_MAX) || 'Medium';
    const path = `reviews/${reviewId}`;
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        rating: Math.min(5, Math.max(1, Math.round(rating))),
        sizePurchased: cleanSize,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      });
      showToast('Your review has been updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteReview = async (reviewId: string) => {
    if (!user || !user.emailVerified) return;
    const path = `reviews/${reviewId}`;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      showToast('Review removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <StoreContext.Provider
      value={{
        darkMode,
        toggleDarkMode,
        user,
        authReady,
        isAdmin,
        isPrimaryOwner,
        profile,
        registeredUsers,
        usersFetchError,
        signInWithGoogle,
        signOutUser,
        saveCustomMeasurements,
        ownerCosts,
        upsertOwnerCost,
        products,
        allProducts,
        firestoreProductIds,
        selectedCollection,
        setSelectedCollection,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        upsertProduct,
        updateProductStock,
        toggleProductActive,
        deleteProduct,
        cart,
        wishlist,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
        isInWishlist,
        orders,
        placeOrder,
        cancelOrder,
        updateOrderStatusAsAdmin,
        verifyOrderPaymentAsAdmin,
        fetchOrderItems,
        reviews,
        submitReview,
        updateReview,
        deleteReview,
        isAdminView,
        setIsAdminView,
        activeProduct,
        preferredProductMedia,
        setActiveProduct,
        shareProduct,
        isCartOpen,
        setIsCartOpen,
        isOrdersOpen,
        setIsOrdersOpen,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
