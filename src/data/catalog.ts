import type { AdminAccountInfo, Product, Review } from '../types/store';

export const STORE_NAME = 'AURA COLLECTIVE STORE';
export const STORE_CONTACT_EMAIL = 'auracollectivestore@gmail.com';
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
    id: 'aura-espresso-arch-tote',
    title: 'Valence Espresso Structured Tote',
    collection: 'Structured',
    category: 'Totes',
    price: 3899,
    originalPrice: 4499,
    stock: 12,
    description:
      'Architectural work-to-weekend tote with a central padded 14-inch laptop divider, brushed brass turn-lock closure, and protective metal feet.',
    fabric: 'Full-Grain Pebble Vegetable-Tanned Leather',
    artisanNote: 'Hand-assembled edge-painted seams with solid brushed brass hardware.',
    imageUrl: '/src/assets/images/purse_tote_structured_1795556410907.jpg',
    sizes: ['Medium', 'Carryall', 'Custom Strap & Monogram'],
    tag: 'Bestseller',
    active: true,
  },
  {
    id: 'solis-camel-saddle-crossbody',
    title: 'Solis Camel Saddle Crossbody',
    collection: 'Atelier',
    category: 'Crossbody',
    price: 2699,
    originalPrice: 3199,
    stock: 16,
    description:
      'Curved everyday saddle purse featuring a magnetic hidden buckle, interior card organizer, and an adjustable 7-hole crossbody leather strap.',
    fabric: 'Supple Smooth Calfskin & Suede Lining',
    artisanNote: 'Hand-stitched stress points with waxed linen thread for lasting drape.',
    imageUrl: '/src/assets/images/purse_crossbody_saddle_1795556411357.jpg',
    sizes: ['Mini', 'Medium', 'Custom Strap & Monogram'],
    tag: 'Small Batch',
    active: true,
  },
  {
    id: 'celeste-champagne-silk-clutch',
    title: 'Celeste Pleated Champagne Clutch',
    collection: 'Evening Silk',
    category: 'Clutches',
    price: 2299,
    stock: 9,
    description:
      'Hand-pleated champagne satin evening clutch crowned with a sculpted antique brass floral clasp and concealed detachable snake chain.',
    fabric: 'Mulberry Silk Satin & Raw Linen Interlining',
    artisanNote: 'Individually pleated and framed in small batches at our studio.',
    imageUrl: '/src/assets/images/purse_clutch_evening_1795556411996.jpg',
    sizes: ['Standard Clutch', 'With Chain Strap', 'Custom Monogram'],
    tag: 'Evening Edit',
    active: true,
  },
  {
    id: 'nocturne-crescent-shoulder-bag',
    title: 'Nocturne Obsidian Crescent Bag',
    collection: 'Minimalist',
    category: 'Crossbody',
    price: 2999,
    stock: 14,
    description:
      'Sleek curved hobo-crescent silhouette contoured to sit effortlessly under the arm or across the body with a smooth top brass zip.',
    fabric: 'Matte Box-Calf Leather & Twill Lining',
    artisanNote: 'Minimal hardware architecture with reinforced gusset piping.',
    imageUrl: '/src/assets/images/purse_shoulder_crescent_1795556412303.jpg',
    sizes: ['Mini', 'Medium', 'Custom Strap & Monogram'],
    tag: 'New Arrival',
    active: true,
  },
  {
    id: 'solstice-woven-canvas-tote',
    title: 'Solstice Woven Canvas & Leather Tote',
    collection: 'Canvas Edit',
    category: 'Totes',
    price: 3199,
    originalPrice: 3699,
    stock: 10,
    description:
      'Heavy-loom unbleached cotton canvas reinforced with cognac leather base corners, rolled top handles, and detachable shoulder strap.',
    fabric: '18oz Handwoven Cotton Canvas & Cognac Leather',
    artisanNote: 'Double-riveted bridle straps engineered for daily carryall loads.',
    imageUrl: '/src/assets/images/purse_woven_canvas_1795556412996.jpg',
    sizes: ['Medium', 'Carryall', 'Custom Strap & Monogram'],
    tag: 'Signature Piece',
    active: true,
  },
  {
    id: 'verve-olive-drawstring-bucket',
    title: 'Verve Sage Mini Bucket Purse',
    collection: 'Monogram',
    category: 'Crossbody',
    price: 2499,
    stock: 18,
    description:
      'Soft drawstring bucket purse in muted sage pebble grain with structured flat base, top grab handle, and optional gold-foil monogram.',
    fabric: 'Soft Pebble Leather & Cotton Micro-Suede',
    artisanNote: 'Finished with custom brass grommets and hand-knotted cord ends.',
    imageUrl: '/src/assets/images/purse_mini_bucket_1795556413022.jpg',
    sizes: ['Mini', 'Medium', 'Custom Strap & Monogram'],
    active: true,
  },
  {
    id: 'aura-cognac-atelier-slouch-tote',
    title: 'Aura Cognac Sculpted Slouch Tote',
    collection: 'Atelier',
    category: 'Totes',
    price: 4299,
    stock: 7,
    description:
      'Our flagship asymmetrical shoulder tote crafted from supple cognac leather with central belted tab and removable interior zip pouch.',
    fabric: '100% Full-Grain Cognac Drum-Dyed Leather',
    artisanNote: 'Cut from a single continuous hide pattern for seamless side drape.',
    imageUrl: '/src/assets/images/hero_aura_handbags_1795556410537.jpg',
    sizes: ['Medium', 'Carryall', 'Custom Strap & Monogram'],
    tag: 'Flagship',
    active: true,
  },
  {
    id: 'marigold-woven-day-clutch',
    title: 'Noor Ivory Box Frame Clutch',
    collection: 'Woven',
    category: 'Clutches',
    price: 1999,
    stock: 15,
    description:
      'Compact evening-to-brunch box purse with interior mirror pocket, structured brass frame, and space for every smartphone size.',
    fabric: 'Textured Silk-Blend & Brushed Brass Frame',
    artisanNote: 'Hand-wrapped corners with delicate internal suede card slots.',
    imageUrl: '/src/assets/images/purse_clutch_evening_1795556411996.jpg',
    sizes: ['Standard Clutch', 'With Chain Strap', 'Custom Monogram'],
    active: true,
  },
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
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-aura-1',
    productId: 'aura-espresso-arch-tote',
    userId: 'seed-aura-1',
    authorName: 'Rhea Sengupta',
    sizePurchased: 'Carryall',
    rating: 5,
    comment: 'Fits my 14-inch MacBook, planner, and water bottle without losing its crisp upright silhouette. The brass clasp feels substantial.',
    published: true,
  },
  {
    id: 'rev-aura-2',
    productId: 'solis-camel-saddle-crossbody',
    userId: 'seed-aura-2',
    authorName: 'Ishita Roy',
    sizePurchased: 'Custom Strap & Monogram',
    rating: 5,
    comment: 'Requested a slightly shorter crossbody drop and gold-foil initials inside the flap — arrived beautifully packed in cotton dust bags.',
    published: true,
  },
  {
    id: 'rev-aura-3',
    productId: 'nocturne-crescent-shoulder-bag',
    userId: 'seed-aura-3',
    authorName: 'Kabir Mehta',
    sizePurchased: 'Medium',
    rating: 5,
    comment: 'Gifted the Nocturne Crescent to my sister. The leather grain is buttery smooth and the zip glides effortlessly.',
    published: true,
  },
];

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
