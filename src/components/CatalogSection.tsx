import { useMemo, useState, type RefObject } from 'react';
import { Check, Heart, Play, Search, Share2, SlidersHorizontal, Star, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES_LIST, COLLECTIONS_LIST } from '../data/catalog';
import type { CategoryName, CollectionName } from '../types/store';
import { SafeImage } from './SafeImage';

interface CatalogSectionProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

export function CatalogSection({ searchInputRef }: CatalogSectionProps) {
  const {
    products,
    reviews,
    selectedCollection,
    setSelectedCollection,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    setActiveProduct,
    shareProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
  } = useStore();

  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [cardImageIndices, setCardImageIndices] = useState<Record<string, number>>({});
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  const reviewStatsByProduct = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const rev of reviews) {
      const curr = map.get(rev.productId) || { sum: 0, count: 0 };
      curr.sum += rev.rating;
      curr.count += 1;
      map.set(rev.productId, curr);
    }
    return map;
  }, [reviews]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCol = selectedCollection === 'All' || p.collection === selectedCollection;
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCol && matchCat && matchSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, selectedCollection, selectedCategory, searchQuery, sortBy]);

  return (
    <section
      id="collections"
      className="adaptive-frame py-10 sm:py-12 md:py-16 border-t border-stone-200 dark:border-stone-800"
    >
      {/* Section Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 mb-6 sm:mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400">
            Curated Small-Batch Catalog
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F2EFE9] mt-1">
            Signature Collections
          </h2>
        </div>

        <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          {/* Live Search Input */}
          <div className="relative flex-1 sm:w-64 min-w-0">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search totes, crossbody, clutches..."
              aria-label="Search handbags and purses"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9E3A2B]/40 dark:focus:ring-[#D46A57]/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort Select */}
          <div className="flex items-center gap-2 border border-stone-200 dark:border-stone-800 rounded-md bg-white dark:bg-[#1C1B19] px-3 py-2 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="text-sm bg-transparent text-[#171614] dark:text-[#F2EFE9] focus:outline-none cursor-pointer w-full"
            >
              <option value="featured" className="dark:bg-[#1C1B19]">Featured</option>
              <option value="price-asc" className="dark:bg-[#1C1B19]">Price: Low to High</option>
              <option value="price-desc" className="dark:bg-[#1C1B19]">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category & Collection Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-6 sm:pb-8 border-b border-stone-200/80 dark:border-stone-800/80">
        {/* Category Segmented Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-stone-200/70 dark:bg-[#1C1B19] self-start max-w-full overflow-x-auto">
          {CATEGORIES_LIST.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat as CategoryName | 'All')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#2C2A27] text-[#171614] dark:text-[#F2EFE9] shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-[#171614] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Themed Collection Filter Buttons */}
        <div className="flex items-center gap-2 max-w-full overflow-x-auto pb-1 md:pb-0">
          {COLLECTIONS_LIST.map((col) => {
            const active = selectedCollection === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setSelectedCollection(col as CollectionName | 'All')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                    : 'border-stone-200 dark:border-stone-800 bg-transparent text-stone-600 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-600'
                }`}
              >
                {col}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl text-[#171614] dark:text-[#F2EFE9]">
            No purses match your current filter
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-2 mb-6">
            Reset filters to browse all small-batch handbags from AURA COLLECTIVE STORE.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCollection('All');
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-5 py-2.5 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-sm font-medium cursor-pointer"
          >
            View All Pieces
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5 sm:gap-8 pt-6 sm:pt-8">
          {filteredProducts.map((product) => {
            const wished = isInWishlist(product.id);
            const defaultSize = product.sizes.includes('Medium')
              ? 'Medium'
              : product.sizes[0];
            const variants = product.variants && product.variants.length > 0 ? product.variants : null;
            const gallery =
              variants
                ? variants.map((v) => v.imageUrl)
                : product.galleryImages && product.galleryImages.length > 0
                ? product.galleryImages
                : [product.imageUrl];
            const activeIdx = Math.min(cardImageIndices[product.id] ?? 0, gallery.length - 1);
            const displaySrc = gallery[activeIdx] || product.imageUrl;
            const selectedOption = variants?.[activeIdx]?.label || defaultSize;
            const revStat = reviewStatsByProduct.get(product.id);
            return (
              <motion.article
                key={product.id}
                layout
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="group flex flex-col bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80 rounded-lg overflow-hidden"
              >
                {/* Uniform 4:3 Image Frame */}
                <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActiveProduct(product)}
                    className="w-full h-full block text-left cursor-pointer focus:outline-none"
                    aria-label={`Inspect ${product.title}`}
                  >
                    <SafeImage
                      src={displaySrc}
                      alt={`${product.title}${variants ? ` — ${selectedOption}` : ''}`}
                      loading="lazy"
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  {product.videoUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveProduct(product, 'video');
                      }}
                      aria-label={`Watch video for ${product.title}`}
                      className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium backdrop-blur-xs transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Watch Video</span>
                    </button>
                  )}

                  {gallery.length > 1 && (
                    <div
                      className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/45 backdrop-blur-xs"
                      aria-label="Product photo switcher"
                    >
                      {gallery.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCardImageIndices((prev) => ({
                              ...prev,
                              [product.id]: idx,
                            }));
                          }}
                          aria-label={`Show photo ${idx + 1} for ${product.title}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === activeIdx
                              ? 'w-4 bg-white'
                              : 'w-1.5 bg-white/55 hover:bg-white/85'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void shareProduct(product).then(() => {
                          setCopiedProductId(product.id);
                          window.setTimeout(() => {
                            setCopiedProductId((curr) => (curr === product.id ? null : curr));
                          }, 2000);
                        });
                      }}
                      aria-label={`Share unique link for ${product.title}`}
                      title="Share product link"
                      className="p-2 rounded-md bg-white/90 dark:bg-[#121211]/85 text-[#171614] dark:text-[#F2EFE9] hover:scale-105 transition-transform cursor-pointer"
                    >
                      {copiedProductId === product.id ? (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleWishlist(product)}
                      aria-label={wished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
                      className="p-2 rounded-md bg-white/90 dark:bg-[#121211]/85 text-[#171614] dark:text-[#F2EFE9] hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wished ? 'fill-[#9E3A2B] text-[#9E3A2B] dark:fill-[#D46A57] dark:text-[#D46A57]' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Clean Unboxed Metadata + Consistent Field Order */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="truncate">
                        {product.collection} · {product.category}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {revStat && (
                          <span className="inline-flex items-center gap-0.5 text-[#171614] dark:text-[#F2EFE9] font-medium">
                            <Star className="w-3 h-3 fill-[#9E3A2B] text-[#9E3A2B] dark:fill-[#D46A57] dark:text-[#D46A57]" />
                            <span className="font-mono-tabular">
                              {(revStat.sum / revStat.count).toFixed(1)}
                            </span>
                          </span>
                        )}
                        {product.tag && (
                          <span className="text-[#9E3A2B] dark:text-[#D46A57] font-medium">
                            {product.tag}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="mt-1.5 text-left block w-full cursor-pointer"
                    >
                      <h3 className="text-base font-semibold text-[#171614] dark:text-[#F2EFE9] group-hover:text-[#9E3A2B] dark:group-hover:text-[#D46A57] transition-colors line-clamp-1">
                        {product.title}
                      </h3>
                    </button>

                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-1">
                      {product.fabric}
                    </p>

                    {variants && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          Color:
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {variants.map((variant, idx) => {
                            const selected = idx === activeIdx;
                            return (
                              <button
                                key={variant.label}
                                type="button"
                                onClick={() =>
                                  setCardImageIndices((prev) => ({
                                    ...prev,
                                    [product.id]: idx,
                                  }))
                                }
                                aria-pressed={selected}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B]/10 dark:bg-[#D46A57]/15 text-[#171614] dark:text-[#F2EFE9]'
                                    : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400'
                                }`}
                              >
                                {variant.colorHex && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-stone-400/60 shrink-0"
                                    style={{ backgroundColor: variant.colorHex }}
                                  />
                                )}
                                <span>{variant.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-nowrap items-center justify-between gap-1.5 pt-3 border-t border-stone-100 dark:border-stone-800/80 min-w-0">
                    <div className="flex flex-nowrap items-baseline gap-1 sm:gap-1.5 whitespace-nowrap min-w-0">
                      <span className="font-mono-tabular text-[13px] sm:text-[14px] font-semibold text-[#171614] dark:text-[#F2EFE9] whitespace-nowrap">
                        ₹{product.price.toLocaleString('en-IN')}
                      </span>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <>
                          <span className="font-mono-tabular text-[10px] sm:text-[11px] text-stone-400 line-through whitespace-nowrap">
                            ₹{product.originalPrice.toLocaleString('en-IN')}
                          </span>
                          <span className="font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {Math.round(
                              ((product.originalPrice - product.price) / product.originalPrice) * 100
                            )}
                            % OFF
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-md border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-stone-400 dark:hover:border-stone-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => void addToCart(product, selectedOption)}
                        disabled={product.stock <= 0}
                        className="px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#171614] hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {product.stock > 0
                          ? variants
                            ? `Add ${selectedOption}`
                            : 'Add to Bag'
                          : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
