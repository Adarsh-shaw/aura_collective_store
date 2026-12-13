# Security Specification — Preetizen Storefront

## Data Invariants
1. **Owner-Isolated Profiles, Carts & Wishlists**: `users/{userId}`, `users/{userId}/cart/{cartItemId}`, and `users/{userId}/wishlist/{productId}` contain PII and personal bag state and are strictly readable and writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or admin.
2. **Order Ownership & State Machine**: `orders/{orderId}` can only be created by the verified owner (`incoming().userId == request.auth.uid`) with initial `status == 'Placed'` and server timestamps (`request.time`). Customers can only transition their own `Placed` order to `Cancelled`; studio admins handle `Crafting`, `Dispatched`, and `Delivered`.
3. **Order Line Item Master Gate**: `orders/{orderId}/items/{itemId}` inherits access strictly from its parent order via `getAfter(/databases/$(database)/documents/orders/$(orderId)).data.userId`.
4. **Catalog & Review Boundaries**: Only admins can create/update/delete `products/{productId}`. Reviews require verified authentication, valid `1..5` rating, bounded string length, and `published == true` for public listing.
5. **Primary Owner Cost Isolation**: `ownerCosts/{productId}` holds private buying cost data and is strictly readable and writable ONLY by verified email `adarshshaw337@gmail.com` (`isPrimaryOwner()`), blocked from all other admins and customers.
6. **Strict Key & Size Enforcement**: Every entity uses `isValid[Entity]` with `keys().hasAll(...)` + `keys().hasOnly(...)` and explicit `.size()` bounds on all strings and lists.

## The "Dirty Dozen" Adversarial Payloads
1. **Shadow Role Escalation on Profile**: `{ "uid": "u1", "displayName": "A", "email": "a@b.com", "studentVerified": false, "isAdmin": true, "updatedAt": "<ts>" }` -> Rejected by `hasOnly`.
2. **Identity Spoofing on Order Create**: `{ "id": "o1", "userId": "victim_uid", ... }` signed in as `attacker_uid` -> Rejected by `incoming().userId == request.auth.uid`.
3. **Unverified Email Bypass**: Admin email `adarshshaw336@gmail.com` with `email_verified: false` -> Rejected by `request.auth.token.email_verified == true`.
4. **Order Status Shortcutting**: Creating an order directly with `"status": "Delivered"` -> Rejected by `incoming().status == 'Placed'`.
5. **Terminal State Tampering**: Updating a `Delivered` order back to `Placed` as customer -> Rejected by terminal lock.
6. **Negative Price / Discount Injection**: Creating a cart item with `price: -500` or `quantity: 999` -> Rejected by range checks (`price > 0`, `quantity >= 1 && quantity <= 20`).
7. **ID Poisoning**: Creating `/orders/../../etc/passwd` or 1.5KB ID -> Rejected by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128`).
8. **Client Timestamp Forgery**: Creating an order with `createdAt` set to yesterday -> Rejected by `incoming().createdAt == request.time`.
9. **Cross-User PII Read**: Authenticated user `u2` attempting `get` on `/users/u1` or `/orders/o_belonging_to_u1` -> Rejected by `isOwner(userId)`.
10. **Blanket Order List Scraping**: Calling `list` on `/orders` without owner filter -> Rejected because `allow list` checks `resource.data.userId == request.auth.uid || isAdmin()`.
11. **Oversized String Exhaustion**: Injecting a 10KB string into `review.comment` -> Rejected by `comment.size() <= 500`.
12. **Orphaned Order Line Item**: Writing to `/orders/nonexistent/items/i1` -> Rejected by Master Gate `getAfter(...)` check.
13. **Secondary Admin Reading/Writing Private Buying Cost**: Secondary admin (`adarshshaw336@gmail.com`) reading or listing `/ownerCosts` -> Rejected by `isPrimaryOwner()` (`adarshshaw337@gmail.com` only).
