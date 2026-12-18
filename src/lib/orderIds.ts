import type { Order, PaymentMethod } from '../types/store';

const SAFE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomToken(length = 8): string {
  const chars: string[] = [];
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(length);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      chars.push(SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length]);
    }
    return chars.join('');
  }
  for (let i = 0; i < length; i++) {
    chars.push(SAFE_ALPHABET[Math.floor(Math.random() * SAFE_ALPHABET.length)]);
  }
  return chars.join('');
}

export function generatePaymentReference(method: PaymentMethod): string {
  const prefix = method === 'UPI' ? 'PAY' : 'OFF';
  return `${prefix}${generateRandomToken(8)}`;
}

export function generateUniqueOrderId(
  method: PaymentMethod,
  paymentReference: string
): string {
  const modePrefix = method === 'UPI' ? 'ONL' : 'OFF';
  const orderRand = generateRandomToken(6);
  const cleanRef = paymentReference.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase().slice(0, 24);
  return `AURA-${modePrefix}-${orderRand}-${cleanRef || generatePaymentReference(method)}`.slice(
    0,
    64
  );
}

export function getOrderPaymentReference(order: Pick<Order, 'id' | 'paymentMethod' | 'paymentReference'>): string {
  if (order.paymentReference) {
    return order.paymentReference;
  }
  const match = order.id.match(/-(PAY[A-Z0-9]+|OFF[A-Z0-9]+)$/i);
  if (match?.[1]) {
    return match[1].toUpperCase();
  }
  return order.paymentMethod === 'UPI' ? 'ONL-VERIFIED' : 'OFF-COD';
}

export function isOrderPaymentVerified(
  order: Pick<Order, 'status' | 'paymentVerified'>
): boolean {
  if (order.status === 'Cancelled') {
    return Boolean(order.paymentVerified);
  }
  return (
    Boolean(order.paymentVerified) ||
    order.status === 'Crafting' ||
    order.status === 'Dispatched' ||
    order.status === 'Delivered'
  );
}
