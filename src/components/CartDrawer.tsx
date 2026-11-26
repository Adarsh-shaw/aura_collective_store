import { useEffect, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { BLUEPRINT_LIMITS, type Order, type PaymentMethod } from '../types/store';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    user,
    profile,
    signInWithGoogle,
    placeOrder,
    setIsOrdersOpen,
  } = useStore();

  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [promoCode, setPromoCode] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Kolkata');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile?.studentVerified && profile.studentCode && !promoCode) {
      setPromoCode(profile.studentCode);
    }
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [profile, user, promoCode, customerName]);

  useEffect(() => {
    if (!isCartOpen) {
      setErrorMsg(null);
      if (step === 'confirmed') setStep('bag');
    }
  }, [isCartOpen, step]);

  const normalizedPromo = promoCode.trim().toUpperCase();
  const appliedStudentDiscount =
    normalizedPromo === 'AURA15' || normalizedPromo === 'PREETIZEN15';
  const discountAmount = appliedStudentDiscount ? Math.round(cartSubtotal * 0.15) : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingAmount = cart.length === 0 ? 0 : discountedSubtotal >= 1999 ? 0 : 99;
  const finalTotal = discountedSubtotal + shippingAmount;
  const freeShippingRemaining = Math.max(0, 1999 - discountedSubtotal);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName,
        phone,
        address,
        city,
        postalCode,
        paymentMethod,
        promoCode: appliedStudentDiscount ? normalizedPromo : undefined,
      });
      setConfirmedOrder(order);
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
          <div
            className="flex-1"
            onClick={() => setIsCartOpen(false)}
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md bg-[#FAF9F6] dark:bg-[#121211] border-l border-stone-200 dark:border-stone-800 h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#9E3A2B] dark:text-[#D46A57]" />
                <h2 className="font-display text-2xl font-semibold text-[#171614] dark:text-[#F2EFE9]">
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
                className="p-2 rounded-md text-stone-500 hover:text-[#171614] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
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
                      {confirmedOrder.paymentMethod} ·{' '}
                      <span className="font-mono-tabular font-semibold">
                        ₹{confirmedOrder.totalAmount.toLocaleString('en-IN')}
                      </span>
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
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 object-cover rounded-md bg-stone-100 dark:bg-stone-900 shrink-0"
                        />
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

                  {/* Student Promo Code */}
                  <div className="pt-2">
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">
                      Student / Community Code (Try AURA15)
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="Enter promo code"
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9] uppercase"
                    />
                    {appliedStudentDiscount && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                        15% student discount applied (-₹{discountAmount.toLocaleString('en-IN')})
                      </p>
                    )}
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

                  <div className="grid grid-cols-2 gap-3">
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

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['COD', 'UPI', 'Card'] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            paymentMethod === method
                              ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                              : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {method === 'COD' ? 'Cash on Delivery' : method}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
                  )}
                </form>
              )}
            </div>

            {/* Footer Totals & Action */}
            {cart.length > 0 && step !== 'confirmed' && (
              <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Student Discount (15%)</span>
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
