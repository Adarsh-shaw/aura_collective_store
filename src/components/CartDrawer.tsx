import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { useStore } from '../context/StoreContext';
import { STORE_NAME, STORE_PAYMENT_PHONE, STORE_UPI_ID } from '../data/catalog';
import { useViewport } from '../hooks/useViewport';
import { generatePaymentReference, getOrderPaymentReference } from '../lib/orderIds';
import { BLUEPRINT_LIMITS, type Order } from '../types/store';
import { SafeImage } from './SafeImage';

type CheckoutPaymentMethod = 'UPI' | 'COD';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    user,
    signInWithGoogle,
    placeOrder,
    setIsOrdersOpen,
    showToast,
  } = useStore();

  const { isMobile: viewportIsMobile, isTouch } = useViewport();
  const isMobile = viewportIsMobile || (isTouch && typeof window !== 'undefined' && window.innerWidth < 900);

  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Kolkata');
  const [postalCode, setPostalCode] = useState('');
  // Online Payment (UPI) is pre-selected as Main Priority
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('UPI');
  const [screenshotFileName, setScreenshotFileName] = useState<string>('');
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrOnMobile, setShowQrOnMobile] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [onlinePaymentRef, setOnlinePaymentRef] = useState<string>(() =>
    generatePaymentReference('UPI')
  );

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (!isCartOpen) {
      setErrorMsg(null);
      if (step === 'confirmed') setStep('bag');
    }
  }, [isCartOpen, step]);

  // ₹20 instant discount when paying via Online Payment (UPI)
  const discountAmount = paymentMethod === 'UPI' && cartSubtotal > 20 ? 20 : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingAmount = cart.length === 0 ? 0 : discountedSubtotal >= 1999 ? 0 : 99;
  const finalTotal = cart.length === 0 ? 0 : Math.max(1, discountedSubtotal + shippingAmount);
  const freeShippingRemaining = Math.max(0, 1999 - discountedSubtotal);

  const upiQuery = useMemo(() => {
    if (finalTotal <= 0) return '';
    return [
      `pa=${encodeURIComponent(STORE_UPI_ID)}`,
      `pn=${encodeURIComponent(STORE_NAME)}`,
      `am=${encodeURIComponent(finalTotal.toFixed(2))}`,
      'cu=INR',
      `tr=${encodeURIComponent(onlinePaymentRef)}`,
      `tn=${encodeURIComponent(`Aura Order ${onlinePaymentRef}`)}`,
    ].join('&');
  }, [finalTotal, onlinePaymentRef]);

  const upiLink = useMemo(() => (upiQuery ? `upi://pay?${upiQuery}` : ''), [upiQuery]);

  const isAndroid =
    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const isInIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const upiAppLinks = useMemo(() => {
    if (!upiQuery) return [];
    return [
      {
        label: 'GPay',
        href: isAndroid
          ? `intent://pay?${upiQuery}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`
          : `tez://upi/pay?${upiQuery}`,
      },
      {
        label: 'PhonePe',
        href: isAndroid
          ? `intent://pay?${upiQuery}#Intent;scheme=upi;package=com.phonepe.app;end`
          : `phonepe://pay?${upiQuery}`,
      },
      {
        label: 'Paytm',
        href: isAndroid
          ? `intent://pay?${upiQuery}#Intent;scheme=upi;package=net.one97.paytm;end`
          : `paytmmp://pay?${upiQuery}`,
      },
    ];
  }, [upiQuery, isAndroid]);

  useEffect(() => {
    let active = true;
    if (!upiLink || paymentMethod !== 'UPI') {
      setQrDataUrl('');
      return;
    }
    void QRCode.toDataURL(upiLink, {
      width: 220,
      margin: 2,
      color: {
        dark: '#171614',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiLink, paymentMethod]);

  useEffect(() => {
    return () => {
      if (screenshotPreviewUrl) {
        URL.revokeObjectURL(screenshotPreviewUrl);
      }
    };
  }, [screenshotPreviewUrl]);

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please attach a valid image screenshot (PNG, JPG, or WEBP).');
      return;
    }
    if (screenshotPreviewUrl) {
      URL.revokeObjectURL(screenshotPreviewUrl);
    }
    setErrorMsg(null);
    setScreenshotFileName(file.name);
    setScreenshotPreviewUrl(URL.createObjectURL(file));
  };

  const clearScreenshot = () => {
    if (screenshotPreviewUrl) {
      URL.revokeObjectURL(screenshotPreviewUrl);
    }
    setScreenshotFileName('');
    setScreenshotPreviewUrl('');
  };

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(STORE_UPI_ID);
      showToast(`UPI ID (${STORE_UPI_ID}) copied.`);
    } catch {
      showToast(`Pay to UPI ID: ${STORE_UPI_ID}`);
    }
  };

  const handleCopyUpiLink = async () => {
    if (!upiLink) return;
    try {
      await navigator.clipboard.writeText(upiLink);
      showToast('Payment link copied to clipboard.');
    } catch {
      showToast('Copy failed — copy the UPI ID or save the QR code shown.');
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (paymentMethod === 'UPI' && !screenshotFileName) {
      setErrorMsg(
        'Please attach your online payment screenshot to apply the ₹20 discount and place your order.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName,
        phone,
        address,
        city,
        postalCode,
        paymentMethod,
        paymentReference: paymentMethod === 'UPI' ? onlinePaymentRef : undefined,
        paymentScreenshotName: paymentMethod === 'UPI' ? screenshotFileName : undefined,
      });
      setConfirmedOrder(order);
      setOnlinePaymentRef(generatePaymentReference('UPI'));
      clearScreenshot();
      setStep('confirmed');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <div className="flex-1" onClick={() => setIsCartOpen(false)} />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full sm:max-w-md bg-[#FAF9F6] dark:bg-[#121211] border-l border-stone-200 dark:border-stone-800 h-dvh flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingBag className="w-4 h-4 text-[#9E3A2B] dark:text-[#D46A57] shrink-0" />
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#171614] dark:text-[#F2EFE9] truncate">
                  {step === 'bag'
                    ? 'Shopping Bag'
                    : step === 'checkout'
                    ? 'Delivery & Payment'
                    : 'Order Confirmed'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close bag"
                className="p-2 rounded-md text-stone-500 hover:text-[#171614] dark:hover:text-[#F2EFE9] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
              {step === 'confirmed' && confirmedOrder ? (
                <div className="py-6 space-y-5">
                  <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                    <div>
                      <p className="font-semibold text-base text-[#171614] dark:text-[#F2EFE9]">
                        Order {confirmedOrder.id} Confirmed
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Preparing at AURA COLLECTIVE STORE · Real-time tracking active
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-2 text-sm">
                    <p className="text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">Unique Order ID:</span>{' '}
                      <span className="font-mono-tabular text-xs font-semibold text-[#171614] dark:text-[#F2EFE9] break-all">
                        {confirmedOrder.id}
                      </span>
                    </p>
                    <p className="text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                        {confirmedOrder.paymentMethod === 'UPI' ? 'Online Payment ID:' : 'Offline ID:'}
                      </span>{' '}
                      <span className="font-mono-tabular text-xs font-semibold text-[#9E3A2B] dark:text-[#D46A57]">
                        {getOrderPaymentReference(confirmedOrder)}
                      </span>
                    </p>
                    <p className="text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">Items:</span>{' '}
                      {confirmedOrder.itemsSummary}
                    </p>
                    <p className="text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">Deliver to:</span>{' '}
                      {confirmedOrder.customerName}, {confirmedOrder.address}, {confirmedOrder.city}{' '}
                      {confirmedOrder.postalCode}
                    </p>
                    <p className="text-stone-600 dark:text-stone-300">
                      <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">Payment:</span>{' '}
                      {confirmedOrder.paymentMethod === 'UPI'
                        ? 'Online Payment (UPI)'
                        : 'Cash on Delivery'}{' '}
                      ·{' '}
                      <span className="font-mono-tabular font-semibold">
                        ₹{confirmedOrder.totalAmount.toLocaleString('en-IN')}
                      </span>
                      {confirmedOrder.discountAmount > 0 && (
                        <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-400">
                          (Saved ₹{confirmedOrder.discountAmount})
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 pt-1 border-t border-stone-100 dark:border-stone-800">
                      Your Official Bill / Cash Memo unlocks in Order History once payment is verified in the studio dashboard.
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        setIsOrdersOpen(true);
                      }}
                      className="flex-1 py-2.5 px-4 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-sm font-medium cursor-pointer"
                    >
                      Track Live Order
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('bag');
                        setIsCartOpen(false);
                      }}
                      className="py-2.5 px-4 rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium text-[#171614] dark:text-[#F2EFE9] cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : cart.length === 0 ? (
                <div className="py-20 text-center space-y-4">
                  <p className="font-display text-2xl text-[#171614] dark:text-[#F2EFE9]">
                    Your shopping bag is empty
                  </p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Explore our Atelier, Structured, Canvas Edit, and Evening Silk handbag edits.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="px-5 py-2.5 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-sm font-medium cursor-pointer"
                  >
                    Browse Handbags
                  </button>
                </div>
              ) : step === 'bag' ? (
                <div className="space-y-4">
                  {/* Free Shipping Progress */}
                  <div className="p-3 rounded-md bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-300">
                    {freeShippingRemaining === 0
                      ? 'Complimentary pan-India insured shipping unlocked.'
                      : `Add ₹${freeShippingRemaining.toLocaleString('en-IN')} more for complimentary shipping.`}
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                    {cart.map((item) => (
                      <li key={item.cartItemId} className="py-4 flex gap-4">
                        <div className="w-20 h-20 rounded-md overflow-hidden bg-stone-100 dark:bg-stone-900 shrink-0">
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9] truncate">
                              {item.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => void removeFromCart(item.cartItemId)}
                              aria-label={`Remove ${item.title}`}
                              className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                            {item.collection} · {item.size}
                          </p>
                          {item.customNotes && (
                            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                              Custom: {item.customNotes}
                            </p>
                          )}

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-stone-200 dark:border-stone-700 rounded-md">
                              <button
                                type="button"
                                onClick={() =>
                                  void updateCartQuantity(item.cartItemId, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="p-1.5 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-mono-tabular text-[#171614] dark:text-[#F2EFE9]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateCartQuantity(item.cartItemId, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="p-1.5 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                              ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Online Payment Priority Perk Callout */}
                  <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/50 text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
                    <div>
                      <p className="font-semibold">
                        Online Payment Priority: Instant ₹20 Off
                      </p>
                      <p className="text-[11px] opacity-90 mt-0.5">
                        Pay online via auto-generated UPI link or QR code at checkout and attach your payment screenshot to get ₹20 off automatically.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Checkout Form */
                <form
                  id="checkout-form"
                  onSubmit={(e) => void handleCheckoutSubmit(e)}
                  className="space-y-4"
                >
                  {!user && (
                    <div className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-2">
                      <p className="text-xs text-stone-600 dark:text-stone-300">
                        Sign in with Google to sync your order history and track studio dispatch in real time.
                      </p>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="w-full py-2 px-3 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold cursor-pointer"
                      >
                        Sign in with Google
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Full Name
                    </label>
                    <input
                      required
                      minLength={BLUEPRINT_LIMITS.CUSTOMER_NAME_MIN}
                      maxLength={BLUEPRINT_LIMITS.CUSTOMER_NAME_MAX}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Recipient full name"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      required
                      minLength={BLUEPRINT_LIMITS.PHONE_MIN}
                      maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98300 00000"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Delivery Address
                    </label>
                    <textarea
                      required
                      rows={2}
                      minLength={BLUEPRINT_LIMITS.ADDRESS_MIN}
                      maxLength={BLUEPRINT_LIMITS.ADDRESS_MAX}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House / Street / Landmark"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                    />
                  </div>

                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                        City
                      </label>
                      <input
                        required
                        minLength={BLUEPRINT_LIMITS.CITY_MIN}
                        maxLength={BLUEPRINT_LIMITS.CITY_MAX}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                        PIN Code
                      </label>
                      <input
                        required
                        minLength={BLUEPRINT_LIMITS.POSTAL_MIN}
                        maxLength={BLUEPRINT_LIMITS.POSTAL_MAX}
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="700019"
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9]"
                      />
                    </div>
                  </div>

                  {/* 2 Payment Systems: Online Payment (Main Priority) & Cash on Delivery */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                      Payment System
                    </label>

                    <div className="space-y-2">
                      {/* Primary Option: Online Payment */}
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('UPI');
                          setErrorMsg(null);
                        }}
                        className={`w-full p-3.5 text-left rounded-lg border transition-colors cursor-pointer ${
                          paymentMethod === 'UPI'
                            ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B]/8 dark:bg-[#D46A57]/12'
                            : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                            Online Payment (UPI)
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-emerald-700 dark:bg-emerald-500 text-white dark:text-[#121211]">
                            Main Priority · ₹20 Off
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                          Auto-generated bill payment &amp; screenshot upload for instant ₹20 discount.
                        </p>
                      </button>

                      {/* Secondary Option: Cash on Delivery */}
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('COD');
                          setErrorMsg(null);
                        }}
                        className={`w-full p-3 text-left rounded-lg border transition-colors cursor-pointer ${
                          paymentMethod === 'COD'
                            ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B]/8 dark:bg-[#D46A57]/12'
                            : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[#171614] dark:text-[#F2EFE9]">
                            Cash on Delivery (COD)
                          </span>
                          <span className="text-[11px] text-stone-500 dark:text-stone-400">
                            Standard Rate
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Device-Aware Online Payment Block (Mobile Link / PC QR Code + Screenshot) */}
                  {paymentMethod === 'UPI' && (
                    <div className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9E3A2B] dark:text-[#D46A57]">
                          {isMobile && !showQrOnMobile ? (
                            <Smartphone className="w-4 h-4" />
                          ) : (
                            <QrCode className="w-4 h-4" />
                          )}
                          <span>
                            {isMobile && !showQrOnMobile
                              ? 'Mobile UPI Payment Link'
                              : 'Scan UPI QR Code'}
                          </span>
                        </div>

                        <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                          ₹{finalTotal.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                          <p className="truncate">
                            Pay to:{' '}
                            <span className="font-mono-tabular font-medium text-[#171614] dark:text-[#F2EFE9]">
                              {STORE_UPI_ID}
                            </span>
                            {STORE_PAYMENT_PHONE ? ` (${STORE_PAYMENT_PHONE})` : ''}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleCopyUpiId()}
                            className="inline-flex items-center gap-1 font-semibold text-[#9E3A2B] dark:text-[#D46A57] hover:underline shrink-0 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy ID</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          Payment Ref (attached to Order ID):{' '}
                          <span className="font-mono-tabular font-semibold text-[#171614] dark:text-[#F2EFE9]">
                            {onlinePaymentRef}
                          </span>
                        </p>
                      </div>

                      {isMobile && !showQrOnMobile ? (
                        <div className="space-y-2.5">
                          <a
                            href={upiLink}
                            target={isInIframe ? '_blank' : undefined}
                            rel={isInIframe ? 'noopener noreferrer' : undefined}
                            className="w-full py-2.5 px-4 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                          >
                            <span>Pay ₹{finalTotal.toLocaleString('en-IN')} via Any UPI App</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>

                          <div className="grid grid-cols-3 gap-2">
                            {upiAppLinks.map((app) => (
                              <a
                                key={app.label}
                                href={app.href}
                                target={isInIframe ? '_blank' : undefined}
                                rel={isInIframe ? 'noopener noreferrer' : undefined}
                                className="py-2 px-2 rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-[11px] font-semibold text-[#171614] dark:text-[#F2EFE9] text-center hover:border-[#9E3A2B] dark:hover:border-[#D46A57] transition-colors"
                              >
                                {app.label}
                              </a>
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => void handleCopyUpiLink()}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:underline cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy Payment Link</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowQrOnMobile(true)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E3A2B] dark:text-[#D46A57] hover:underline cursor-pointer"
                            >
                              <QrCode className="w-3 h-3" />
                              <span>Show / Save QR</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2.5 py-1">
                          {qrDataUrl ? (
                            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
                              <img
                                src={qrDataUrl}
                                alt={`UPI QR code for ₹${finalTotal}`}
                                className="w-44 h-44 object-contain"
                              />
                            </div>
                          ) : (
                            <div className="w-44 h-44 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-xs text-stone-500">
                              Generating QR code...
                            </div>
                          )}

                          <p className="text-[11px] text-center text-stone-500 dark:text-stone-400">
                            Scan or upload QR in GPay, PhonePe, Paytm, or BHIM to pay{' '}
                            <span className="font-mono-tabular font-semibold text-[#171614] dark:text-[#F2EFE9]">
                              ₹{finalTotal.toLocaleString('en-IN')}
                            </span>{' '}
                            (₹20 discount already deducted).
                          </p>

                          <div className="flex flex-wrap items-center justify-center gap-3">
                            {qrDataUrl && (
                              <a
                                href={qrDataUrl}
                                download={`aura-upi-qr-${Math.round(finalTotal)}.png`}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#171614] dark:text-[#F2EFE9] hover:underline"
                              >
                                <Download className="w-3 h-3" />
                                <span>Save QR Image</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleCopyUpiLink()}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:underline cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy UPI Link</span>
                            </button>
                            {isMobile && (
                              <button
                                type="button"
                                onClick={() => setShowQrOnMobile(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E3A2B] dark:text-[#D46A57] hover:underline cursor-pointer"
                              >
                                <Smartphone className="w-3 h-3" />
                                <span>Use UPI App Buttons</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Screenshot Attachment */}
                      <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2">
                        <label className="block text-xs font-semibold text-[#171614] dark:text-[#F2EFE9]">
                          Attach Payment Screenshot (Get ₹20 Discount) *
                        </label>

                        {!screenshotPreviewUrl ? (
                          <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-md border border-dashed border-stone-300 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-xs font-medium text-stone-600 dark:text-stone-300 hover:border-[#9E3A2B] dark:hover:border-[#D46A57] transition-colors cursor-pointer">
                            <ImagePlus className="w-4 h-4 text-[#9E3A2B] dark:text-[#D46A57]" />
                            <span>Upload UPI Payment Screenshot</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleScreenshotChange}
                              className="sr-only"
                            />
                          </label>
                        ) : (
                          <div className="flex items-center justify-between gap-3 p-2.5 rounded-md border border-emerald-300/70 dark:border-emerald-700/60 bg-emerald-50/50 dark:bg-emerald-950/20">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={screenshotPreviewUrl}
                                alt="Payment screenshot preview"
                                className="w-10 h-10 object-cover rounded border border-stone-200 dark:border-stone-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 truncate">
                                  {screenshotFileName}
                                </p>
                                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                                  Screenshot attached · ₹20 off applied
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={clearScreenshot}
                              aria-label="Remove screenshot"
                              className="p-1.5 text-stone-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
                  )}
                </form>
              )}
            </div>

            {/* Footer Totals & Action */}
            {cart.length > 0 && step !== 'confirmed' && (
              <div className="px-4 sm:px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Online Payment Discount</span>
                      <span className="font-mono-tabular">-₹{discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Shipping</span>
                    <span className="font-mono-tabular">
                      {shippingAmount === 0 ? 'Complimentary' : `₹${shippingAmount}`}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-base text-[#171614] dark:text-[#F2EFE9] pt-2 border-t border-stone-200 dark:border-stone-800">
                    <span>Total</span>
                    <span className="font-mono-tabular">₹{finalTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3 px-5 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="px-4 py-3 rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium text-[#171614] dark:text-[#F2EFE9] cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting || !user}
                      className="flex-1 py-3 px-5 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      {submitting
                        ? 'Confirming Order...'
                        : user
                        ? `Place Order · ₹${finalTotal.toLocaleString('en-IN')}`
                        : 'Sign in above to Place Order'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
