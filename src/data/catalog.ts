import type { AdminAccountInfo, Product, Review } from '../types/store';

export const STORE_NAME = 'AURA COLLECTIVE STORE';
export const STORE_CONTACT_EMAIL = 'auracollectivestore@gmail.com';
export const PRIMARY_OWNER_EMAIL = 'adarshshaw337@gmail.com';
export const STORE_PAYMENT_PHONE = (import.meta.env.VITE_MERCHANT_PHONE || '9674610546').trim();
export const STORE_UPI_ID =
  (import.meta.env.VITE_MERCHANT_UPI_ID || '9674610546@ptsbi').trim();

export const STUDIO_ADMIN_ACCOUNTS: AdminAccountInfo[] = [
  {
    email: 'adarshshaw337@gmail.com',
    role: 'Primary Studio Owner',
    firestoreRuleSynced: true,
  },
  {
    email: 'deblina.mondal.25@aot.edu.in',
    role: 'Studio Co-Owner',
    firestoreRuleSynced: true,
  },
  {
    email: 'iabhijit.swain@gmail.com',
    role: 'Studio Admin',
    firestoreRuleSynced: true,
  },
  {
    email: 'adarshshaw336@gmail.com',
    role: 'Studio Co-Owner',
    firestoreRuleSynced: true,
  },
];

export const STUDIO_ADMIN_EMAILS = STUDIO_ADMIN_ACCOUNTS.map((a) => a.email);

export const INITIAL_CATALOG: Product[] = [
  {
    id: 'gorgeous-stylish-giraffe-tote',
    title: 'Gorgeous Stylish Women Handbags — Giraffe Tote',
    collection: 'Canvas Edit',
    category: 'Totes',
    price: 1499,
    originalPrice: 1899,
    stock: 19,
    description:
      'Lightweight, spacious, and eco-friendly printed Giraffe Tote Bag crafted for daily essentials. No. of Compartments: 1. Pattern: Printed. Net Quantity (N): 1. Sizes: Free Size (Length Size: 16 in, Width Size: 10 in, Height Size: 16 in). Dispatch: 2 Days.',
    fabric: 'Eco-Friendly Printed Canvas · 1 Compartment',
    artisanNote:
      'Net Quantity (N): 1 · Pattern: Printed · Free Size (16 in L × 10 in W × 16 in H) · Dispatch: 2 Days.',
    imageUrl: '/assets/aistudio/image_36d08c50.png',
    galleryImages: [
      '/assets/aistudio/image_36d08c50.png',
      '/assets/aistudio/image_ca8c4c00.png',
    ],
    sizes: ['Free Size (16×10×16 in)'],
    tag: 'Dispatch: 2 Days',
    active: true,
  },
  {
    id: 'everyday-shoulder-tote-bag',
    title: 'Shoulder Tote Bag — Everyday Essential',
    collection: 'Canvas Edit',
    category: 'Totes',
    price: 1299,
    originalPrice: 1699,
    stock: 20,
    description:
      'Simple, stylish, and lightweight everyday shoulder tote bag with a spacious interior and outer slip pocket. Eco-friendly and durable—perfect for college, work, and daily use. Choose between White and Black varieties.',
    fabric: 'Eco-Friendly Durable Canvas · Lightweight Build',
    artisanNote:
      'Wide shoulder-friendly strap, front quick-access pocket, and reinforced stitching. Available in White and Black.',
    imageUrl: '/assets/aistudio/image_841804f0.png',
    galleryImages: [
      '/assets/aistudio/image_841804f0.png',
      '/assets/aistudio/image_8da5553f.png',
    ],
    variants: [
      {
        label: 'White',
        colorHex: '#F7F4ED',
        imageUrl: '/assets/aistudio/image_841804f0.png',
      },
      {
        label: 'Black',
        colorHex: '#181818',
        imageUrl: '/assets/aistudio/image_8da5553f.png',
      },
    ],
    sizes: ['White', 'Black'],
    tag: '2 Colors · White & Black',
    active: true,
  },
  {
    id: 'stylish-peacock-printed-handbag',
    title: 'Stylish Printed Handbag for Women & Girls',
    collection: 'Canvas Edit',
    category: 'Totes',
    price: 1599,
    originalPrice: 1999,
    stock: 24,
    description:
      'Where elegance meets everyday style—this vibrant peacock-inspired printed fabric handbag brings effortless charm and practical organization to every outing. Designed with three spacious compartments to neatly hold your daily essentials, it is lightweight, comfortable, and ideal for college, office, shopping, travel, parties, and thoughtful birthday or wedding gifting. Net Quantity: 1 · Free Size (16 in L × 4 in W × 11 in H) · Dispatch: Within 1 Day.',
    fabric: 'Printed Premium Fabric · 3 Spacious Compartments',
    artisanNote:
      'Peacock-inspired front print with coordinated knotted scarf accent, 3 spacious compartments, Net Quantity: 1, Free Size (16 in L × 4 in W × 11 in H). Dispatched within 1 day.',
    imageUrl: '/assets/aistudio/image_98db6da4.png',
    sizes: ['Free Size (16×4×11 in)'],
    tag: 'Dispatch: 1 Day',
    active: true,
  },
  {
    id: 'elite-classy-women-handbag',
    title: 'Elite Classy Women Handbags',
    collection: 'Structured',
    category: 'Totes',
    price: 1699,
    originalPrice: 2199,
    stock: 22,
    description:
      'Upgrade your everyday look with timeless elegance. Designed as a refined blend of style, comfort, and functionality, this structured handbag features an elegant solid pattern with contrast espresso trim, buckled shoulder straps, and a knotted scarf accent. Lightweight with one spacious compartment—perfect for college, office, shopping, and outings. Dispatch: Within 1 Day.',
    fabric: 'Premium PU Material · Solid Pattern · 1 Compartment',
    artisanNote:
      'Structured cream & espresso trim with brushed gold buckles, front pocket, knotted ribbon scarf accent, and 1 spacious lightweight compartment. Dispatched within 1 day.',
    imageUrl: '/assets/aistudio/image_15b91997.png',
    sizes: ['Free Size'],
    tag: 'Dispatch: 1 Day',
    active: true,
  },
  {
    id: 'women-two-tone-tote-scarf-bow',
    title: 'Women Two-Tone Tote Handbag with Front Pocket & Stylish Scarf Bow',
    collection: 'Structured',
    category: 'Totes',
    price: 1699,
    originalPrice: 2299,
    stock: 20,
    description:
      'Upgrade your everyday look with this elegant Cream & Brown Two-Tone Tote Handbag, featuring a textured finish, contrasting brown borders, sturdy dual shoulder handles, and an attractive decorative scarf bow. Its spacious single main compartment offers convenient storage for daily essentials—ideal for office, college, shopping, travel, casual outings, and everyday use. Material: Premium PU · Net Quantity: 1 Piece · Country of Origin: India.',
    fabric: 'Premium PU · Cream & Brown Textured Two-Tone · 1 Compartment',
    artisanNote:
      'Sturdy dual shoulder handles with brushed gold buckles, contrasting brown trim, stylish decorative scarf bow, and 1 spacious main compartment. Net Quantity: 1 Piece · Origin: India.',
    imageUrl: '/assets/aistudio/image_d6eaf8d3.png',
    sizes: ['Free Size'],
    tag: 'Cream & Brown · Free Size',
    active: true,
  },
  {
    id: 'maroon-cotton-handbag',
    title: 'Maroon Cotton Handbag',
    collection: 'Woven',
    category: 'Totes',
    price: 1499,
    originalPrice: 1899,
    stock: 20,
    description:
      'Where elegance meets everyday style! Upgrade your daily look with this Maroon Cotton Handbag, designed with a stylish self-design peacock motif, woven herringbone trim, 2 spacious zip compartments, and comfortable double handles. Lightweight and versatile for shopping, college, office, and casual outings.',
    fabric: 'Premium Maroon Cotton Fabric · Self-Design · 2 Zip Compartments',
    artisanNote:
      'Stylish maroon self-design cotton weave with contrast herringbone trim, comfortable double handles, and 2 spacious zip-closure compartments.',
    imageUrl: '/assets/aistudio/image_d3adbd27.png',
    galleryImages: [
      '/assets/aistudio/image_d3adbd27.png',
      '/assets/aistudio/image_50931cca.png',
    ],
    sizes: ['Free Size'],
    tag: '2 Zip Compartments',
    active: true,
  },
  {
    id: 'womens-sling-bag-pearl-chain',
    title: "Women's Sling Bag",
    collection: 'Minimalist',
    category: 'Crossbody',
    price: 1399,
    originalPrice: 1799,
    stock: 20,
    description:
      "Style that moves with you! Complete your everyday look with this trendy Women's Sling Bag. Lightweight, stylish, and practical—crafted with an elegant solid pleated design, lightweight PU finish, stylish pearl & tassel-inspired detailing, secure zipper pocket, and adjustable shoulder strap. Perfect for shopping, college, travel, and casual outings. Medium Size: 10 × 4 × 7 inches.",
    fabric: 'Lightweight PU Material · Elegant Solid Design · Secure Zip',
    artisanNote:
      'Medium Size (10 × 4 × 7 inches) · Pearl accent with gold chain links, secure zipper pocket, and adjustable shoulder strap.',
    imageUrl: '/assets/aistudio/image_ad3f2da5.png',
    videoUrl: '/assets/aistudio/Recording_2026-12-14_012540_98e92518.mp4',
    sizes: ['Medium (10×4×7 in)'],
    tag: 'Includes Video · Medium',
    active: true,
  },
];

export const INITIAL_REVIEWS: Review[] = [];

export const COLLECTIONS_LIST = [
  'All',
  'Atelier',
  'Structured',
  'Canvas Edit',
  'Evening Silk',
  'Minimalist',
  'Monogram',
  'Woven',
] as const;

export const CATEGORIES_LIST = ['All', 'Totes', 'Crossbody', 'Clutches'] as const;
