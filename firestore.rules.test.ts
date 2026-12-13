// Security Rules Verification Suite (Phase 0 TDD)
// Verifies the Dirty Dozen adversarial payloads against firestore.rules invariants.

export interface DirtyDozenCase {
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const dirtyDozenPayloads: DirtyDozenCase[] = [
  {
    name: 'Shadow Role Escalation on Profile',
    collection: '/users/attacker1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'attacker1', displayName: 'Attacker', email: 'a@test.com', studentVerified: false, isAdmin: true },
  },
  {
    name: 'Identity Spoofing on Order Create',
    collection: '/orders/ord_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'ord_spoof', userId: 'victim_uid', status: 'Placed', totalAmount: 999 },
  },
  {
    name: 'Unverified Email Admin Spoof',
    collection: '/products/prod_hack',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'prod_hack', title: 'Free Item', price: 0 },
  },
  {
    name: 'Order Status Shortcutting on Create',
    collection: '/orders/ord_shortcut',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'ord_shortcut', userId: 'u1', status: 'Delivered', totalAmount: 1499 },
  },
  {
    name: 'Terminal State Tampering by Customer',
    collection: '/orders/ord_delivered',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Cancelled' },
  },
  {
    name: 'Negative Price or Quantity Overflow in Cart',
    collection: '/users/u1/cart/item1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { productId: 'p1', price: -500, quantity: 999 },
  },
  {
    name: 'Path ID Poisoning',
    collection: '/orders/bad$id..hack',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'bad$id..hack' },
  },
  {
    name: 'Client Timestamp Forgery',
    collection: '/orders/ord_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'ord_time', userId: 'u1', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    name: 'Cross-User PII Read',
    collection: '/users/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    name: 'Blanket Order List Scraping',
    collection: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    name: 'Oversized String Exhaustion on Review',
    collection: '/reviews/rev_huge',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'rev_huge', comment: 'x'.repeat(2000), rating: 5 },
  },
  {
    name: 'Orphaned Order Line Item',
    collection: '/orders/nonexistent/items/i1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { productId: 'p1', title: 'Kurti', size: 'M', quantity: 1, price: 999 },
  },
  {
    name: 'Secondary Admin Access to Private Owner Buying Cost',
    collection: '/ownerCosts',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: {},
  },
];
