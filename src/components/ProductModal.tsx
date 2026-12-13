import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Heart, Maximize2, Pencil, Play, Ruler, Share2, Star, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getProductShareUrl, useStore } from '../context/StoreContext';
import { useViewport } from '../hooks/useViewport';
import { BLUEPRINT_LIMITS } from '../types/store';
import { SafeImage, type ImageDimensions } from './SafeImage';

export function ProductModal() {
  const { isMobile } = useViewport();
  const {
    activeProduct,
    preferredProductMedia,
    setActiveProduct,
    shareProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    reviews,
    submitReview,
    updateReview,
    deleteReview,
    user,
    isAdmin,
    profile,
    saveCustomMeasurements,
    showToast,
  } = useStore();

  const [linkCopied, setLinkCopied] = useState(false);
  const [imageDims, setImageDims] = useState<ImageDimensions | null>(null);
  const [videoDims, setVideoDims] = useState<ImageDimensions | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  const [selectedSize, setSelectedSize] = useState('Medium');
  const [customNotes, setCustomNotes] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    if (!activeProduct) return;
    const defaultSz = activeProduct.sizes.includes('Medium')
      ? 'Medium'
      : activeProduct.sizes[0];
    setSelectedSize(defaultSz);
    setSelectedImageIndex(0);
    setImageDims(null);
    setVideoDims(null);
    setShowVideo(preferredProductMedia === 'video' && Boolean(activeProduct.videoUrl));
    setIsImageZoomed(false);
    setCustomNotes(profile?.savedMeasurements || '');
    setReviewError(null);
    setEditingReviewId(null);
    setLinkCopied(false);
  }, [activeProduct, preferredProductMedia, profile?.savedMeasurements]);

  useEffect(() => {
    setImageDims(null);
  }, [selectedImageIndex]);

  useEffect(() => {
    if (!activeProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isImageZoomed) {
          setIsImageZoomed(false);
        } else {
          setActiveProduct(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProduct, isImageZoomed, setActiveProduct]);

  const productReviews = useMemo(() => {
    if (!activeProduct) return [];
    return reviews.filter((r) => r.productId === activeProduct.id);
  }, [reviews, activeProduct]);

  const ratingSummary = useMemo(() => {
    if (productReviews.length === 0) return { avg: 0, count: 0 };
    const total = productReviews.reduce((sum, r) => sum + r.rating, 0);
    return {
      avg: total / productReviews.length,
      count: productReviews.length,
    };
  }, [productReviews]);

  if (!activeProduct) return null;

  const wished = isInWishlist(activeProduct.id);
  const isCustomEdition = selectedSize.toLowerCase().includes('custom');
  const displayedRating = hoverRating ?? reviewRating;

  const handleAddToBag = async () => {
    if (isCustomEdition && customNotes.trim() && user) {
      void saveCustomMeasurements(customNotes);
    }
    await addToCart(
      activeProduct,
      selectedSize,
      isCustomEdition ? customNotes : undefined
    );
    setActiveProduct(null);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setSubmittingReview(true);
    try {
      await submitReview(activeProduct.id, reviewRating, selectedSize, reviewComment);
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to publish review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStartEditReview = (id: string, rating: number, comment: string) => {
    setEditingReviewId(id);
    setEditRating(rating);
    setEditComment(comment);
    setReviewError(null);
  };

  const handleSaveEditReview = async (reviewId: string, sizePurchased: string) => {
    setReviewError(null);
    setEditSaving(true);
    try {
      await updateReview(reviewId, editRating, sizePurchased, editComment);
      setEditingReviewId(null);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to update review.');
    } finally {
      setEditSaving(false);
    }
  };

  const shareUrl = getProductShareUrl(activeProduct.id);

  const handleShareClick = async () => {
    await shareProduct(activeProduct);
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleCopyUrlOnly = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      showToast('Unique product link copied.');
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      showToast(`Product link: ${shareUrl}`);
    }
  };

  return (
    <AnimatePresence>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setActiveProduct(null);
          }
        }}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs ${
          isMobile ? 'p-0' : 'p-4 sm:p-6'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={activeProduct.title}
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full bg-[#FAF9F6] dark:bg-[#121211] border-stone-200 dark:border-stone-800 overflow-y-auto shadow-2xl ${
            isMobile
              ? 'h-dvh rounded-none border-0'
              : 'max-h-[92dvh] max-w-5xl rounded-xl border'
          }`}
        >
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#FAF9F6]/95 dark:bg-[#121211]/95 backdrop-blur-md border-b border-stone-200/70 dark:border-stone-800/70 md:border-b-0 md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:justify-end md:pb-0 md:pt-4">
            <span className="md:hidden text-xs font-semibold uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400 truncate">
              {activeProduct.collection} · {activeProduct.category}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleShareClick()}
                aria-label={`Share ${activeProduct.title}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md bg-white/95 dark:bg-[#1C1B19]/95 text-[#171614] dark:text-[#F2EFE9] border border-stone-200 dark:border-stone-800 text-xs font-medium cursor-pointer"
              >
                {linkCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Close product details"
                className="p-2 rounded-md bg-white/95 dark:bg-[#1C1B19]/95 text-[#171614] dark:text-[#F2EFE9] border border-stone-200 dark:border-stone-800 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 px-4 pb-6 pt-4 sm:px-8 sm:pb-8 sm:pt-2">
            {/* Gallery Left */}
            <div className="md:col-span-6">
              {(() => {
                const variants =
                  activeProduct.variants && activeProduct.variants.length > 0
                    ? activeProduct.variants
                    : null;
                const gallery = variants
                  ? variants.map((v) => v.imageUrl)
                  : activeProduct.galleryImages && activeProduct.galleryImages.length > 0
                  ? activeProduct.galleryImages
                  : [activeProduct.imageUrl];
                const currentImage = gallery[selectedImageIndex] || activeProduct.imageUrl;
                const hasVideo = Boolean(activeProduct.videoUrl);
                const activeDims = showVideo && hasVideo ? videoDims : imageDims;
                return (
                  <>
                    <div
                      className="relative w-full rounded-lg overflow-hidden bg-stone-100/80 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-800/80 flex items-center justify-center"
                      style={{
                        aspectRatio: activeDims ? `${activeDims.width} / ${activeDims.height}` : undefined,
                        maxHeight: isMobile ? '68dvh' : '74dvh',
                      }}
                    >
                      {showVideo && activeProduct.videoUrl ? (
                        <video
                          key={activeProduct.videoUrl}
                          src={activeProduct.videoUrl}
                          poster={currentImage}
                          controls
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={(e) => {
                            const vid = e.currentTarget;
                            if (vid.videoWidth > 0 && vid.videoHeight > 0) {
                              setVideoDims({
                                width: vid.videoWidth,
                                height: vid.videoHeight,
                              });
                            }
                          }}
                          className="w-full h-full max-h-[68dvh] md:max-h-[74dvh] object-contain bg-black"
                        />
                      ) : (
                        <SafeImage
                          src={currentImage}
                          alt={activeProduct.title}
                          onDimensionsDetected={setImageDims}
                          onClick={() => setIsImageZoomed(true)}
                          className="w-full h-full max-h-[68dvh] md:max-h-[74dvh] object-contain cursor-zoom-in"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setIsImageZoomed(true)}
                        aria-label={showVideo ? 'View full screen video' : 'View full screen image'}
                        title={showVideo ? 'Expand video' : 'Expand image'}
                        className="absolute top-2.5 right-2.5 p-2 rounded-md bg-black/55 text-white hover:bg-black/75 transition-colors backdrop-blur-xs cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {(gallery.length > 1 || hasVideo) && (
                      <div className="mt-3 flex items-center gap-2.5 overflow-x-auto pb-1">
                        {gallery.map((imgUrl, idx) => {
                          const isSelected = !showVideo && idx === selectedImageIndex;
                          const variantLabel = variants?.[idx]?.label;
                          return (
                            <button
                              key={`${imgUrl}-${idx}`}
                              type="button"
                              onClick={() => {
                                setShowVideo(false);
                                setSelectedImageIndex(idx);
                                if (variantLabel) {
                                  setSelectedSize(variantLabel);
                                }
                              }}
                              aria-label={`View ${variantLabel || `photo ${idx + 1}`} of ${activeProduct.title}`}
                              className={`relative w-16 h-16 rounded-md overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-[#9E3A2B] dark:border-[#D46A57] ring-2 ring-[#9E3A2B]/25 dark:ring-[#D46A57]/25'
                                  : 'border-stone-200 dark:border-stone-800 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <SafeImage
                                src={imgUrl}
                                alt={`${activeProduct.title} ${variantLabel || `view ${idx + 1}`}`}
                                className="w-full h-full object-cover"
                              />
                              {variantLabel && (
                                <span className="absolute inset-x-0 bottom-0 bg-black/65 text-white text-[10px] font-medium text-center py-0.5 leading-none">
                                  {variantLabel}
                                </span>
                              )}
                            </button>
                          );
                        })}

                        {hasVideo && (
                          <button
                            type="button"
                            onClick={() => setShowVideo(true)}
                            aria-label={`Play product video for ${activeProduct.title}`}
                            className={`relative w-16 h-16 rounded-md overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                              showVideo
                                ? 'border-[#9E3A2B] dark:border-[#D46A57] ring-2 ring-[#9E3A2B]/25 dark:ring-[#D46A57]/25'
                                : 'border-stone-200 dark:border-stone-800 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <SafeImage
                              src={activeProduct.imageUrl}
                              alt={`${activeProduct.title} video preview`}
                              className="w-full h-full object-cover brightness-75"
                            />
                            <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 text-white gap-0.5">
                              <Play className="w-4 h-4 fill-current" />
                              <span className="text-[10px] font-semibold leading-none">Video</span>
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
              <div className="mt-4 p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80">
                <p className="text-xs uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                  Hardware &amp; Craftsmanship
                </p>
                <p className="text-sm text-stone-700 dark:text-stone-300 mt-1.5 leading-relaxed">
                  {activeProduct.artisanNote}
                </p>
              </div>
            </div>

            {/* Contiguous Purchase Module Right */}
            <div className="md:col-span-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>
                    {activeProduct.collection} · {activeProduct.category} ·{' '}
                    <span className="text-[#9E3A2B] dark:text-[#D46A57] font-medium">
                      {activeProduct.stock > 0
                        ? `${activeProduct.stock} in studio batch`
                        : 'Sold out'}
                    </span>
                  </span>
                  {ratingSummary.count > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#171614] dark:text-[#F2EFE9]">
                      <Star className="w-3.5 h-3.5 fill-[#9E3A2B] text-[#9E3A2B] dark:fill-[#D46A57] dark:text-[#D46A57]" />
                      <span className="font-mono-tabular">
                        {ratingSummary.avg.toFixed(1)} ({ratingSummary.count})
                      </span>
                    </span>
                  )}
                </div>

                <h2 className="font-display text-3xl font-semibold text-[#171614] dark:text-[#F2EFE9] mt-1">
                  {activeProduct.title}
                </h2>

                <div className="flex flex-wrap items-baseline gap-2.5 mt-2">
                  <span className="font-mono-tabular text-xl font-semibold text-[#171614] dark:text-[#F2EFE9]">
                    ₹{activeProduct.price.toLocaleString('en-IN')}
                  </span>
                  {activeProduct.originalPrice && activeProduct.originalPrice > activeProduct.price && (
                    <>
                      <span className="font-mono-tabular text-sm text-stone-400 line-through">
                        ₹{activeProduct.originalPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {Math.round(
                          ((activeProduct.originalPrice - activeProduct.price) /
                            activeProduct.originalPrice) *
                            100
                        )}
                        % OFF
                      </span>
                    </>
                  )}
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    Inclusive of taxes
                  </span>
                </div>

                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mt-4">
                  {activeProduct.description}
                </p>

                <p className="text-xs text-stone-500 dark:text-stone-400 mt-3">
                  Material:{' '}
                  <span className="text-[#171614] dark:text-[#F2EFE9] font-medium">
                    {activeProduct.fabric}
                  </span>
                </p>

                {/* Carry Size / Color Variety & Monogram Edition Selector */}
                <div className="mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                      {activeProduct.variants && activeProduct.variants.length > 0
                        ? 'Select Color Variety'
                        : 'Select Carry Size / Finish'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                      <Ruler className="w-3.5 h-3.5" />
                      Dust bag included
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeProduct.sizes.map((sz) => {
                      const active = selectedSize === sz;
                      const variantIdx = activeProduct.variants?.findIndex((v) => v.label === sz) ?? -1;
                      const variant = variantIdx >= 0 ? activeProduct.variants?.[variantIdx] : undefined;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            setSelectedSize(sz);
                            if (variantIdx >= 0) {
                              setSelectedImageIndex(variantIdx);
                            }
                          }}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'border-[#9E3A2B] dark:border-[#D46A57] bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211]'
                              : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400'
                          }`}
                        >
                          {variant?.colorHex && (
                            <span
                              className="w-3 h-3 rounded-full border border-stone-400/70 shrink-0"
                              style={{ backgroundColor: variant.colorHex }}
                            />
                          )}
                          <span>{sz}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isCustomEdition && (
                    <div className="mt-3">
                      <label className="block text-xs text-stone-600 dark:text-stone-300 mb-1">
                        Gold-foil monogram initials &amp; strap drop notes
                      </label>
                      <textarea
                        rows={2}
                        maxLength={BLUEPRINT_LIMITS.CUSTOM_NOTES_MAX}
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        placeholder="e.g., Foil Initials: D.M., 22-inch crossbody strap drop"
                        className="w-full px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1B19] text-[#171614] dark:text-[#F2EFE9] focus:outline-none focus:ring-2 focus:ring-[#9E3A2B]/40"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Primary Purchase Actions & Share Link */}
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => void handleAddToBag()}
                    disabled={activeProduct.stock <= 0}
                    className="flex-1 py-3 px-5 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {activeProduct.stock > 0 ? 'Add to Shopping Bag' : 'Currently Sold Out'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareClick()}
                    aria-label="Share product link"
                    title="Share unique product link"
                    className="p-3 rounded-md border border-stone-200 dark:border-stone-700 text-[#171614] dark:text-[#F2EFE9] hover:border-stone-400 transition-colors cursor-pointer"
                  >
                    {linkCopied ? (
                      <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Share2 className="w-5 h-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleWishlist(activeProduct)}
                    aria-label="Toggle wishlist"
                    className="p-3 rounded-md border border-stone-200 dark:border-stone-700 text-[#171614] dark:text-[#F2EFE9] hover:border-stone-400 transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        wished ? 'fill-[#9E3A2B] text-[#9E3A2B] dark:fill-[#D46A57] dark:text-[#D46A57]' : ''
                      }`}
                    />
                  </button>
                </div>

                {/* Direct Unique Product Link */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80">
                  <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-stone-400 truncate flex-1 select-all">
                    {shareUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrlOnly()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold text-[#9E3A2B] dark:text-[#D46A57] hover:bg-[#9E3A2B]/10 dark:hover:bg-[#D46A57]/15 shrink-0 cursor-pointer"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Verified Owner Reviews (Real-Time Firestore Synced) */}
          <div className="border-t border-stone-200 dark:border-stone-800 p-5 sm:p-8 bg-white/60 dark:bg-[#1C1B19]/50 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#171614] dark:text-[#F2EFE9]">
                  Client Carry Reviews ({ratingSummary.count})
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Real-time verified ratings synced with Firestore
                </p>
              </div>

              {ratingSummary.count > 0 && (
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800">
                  <div className="flex items-center gap-0.5 text-[#9E3A2B] dark:text-[#D46A57]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= Math.round(ratingSummary.avg) ? 'fill-current' : 'opacity-30'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                    {ratingSummary.avg.toFixed(1)}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    / 5.0
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {productReviews.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Be the first to rate and share how this purse carries and wears.
                </p>
              ) : (
                productReviews.map((rev) => {
                  const canModify = Boolean(user && (user.uid === rev.userId || isAdmin));
                  const isEditing = editingReviewId === rev.id;

                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <div>
                          <span className="font-medium text-[#171614] dark:text-[#F2EFE9]">
                            {rev.authorName}
                          </span>
                          <span> · {rev.sizePurchased}</span>
                          {rev.createdAt && (
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              {rev.createdAt.toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className="inline-flex items-center gap-0.5 text-[#9E3A2B] dark:text-[#D46A57]"
                            aria-label={`${rev.rating} out of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= rev.rating ? 'fill-current' : 'opacity-25'
                                }`}
                              />
                            ))}
                          </span>

                          {canModify && !isEditing && (
                            <div className="flex items-center gap-1 ml-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleStartEditReview(rev.id, rev.rating, rev.comment)
                                }
                                aria-label="Edit review"
                                className="p-1 text-stone-400 hover:text-[#171614] dark:hover:text-white cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteReview(rev.id)}
                                aria-label="Delete review"
                                className="p-1 text-stone-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setEditRating(n)}
                                aria-label={`Set rating to ${n} stars`}
                                className="p-0.5 text-[#9E3A2B] dark:text-[#D46A57] cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    n <= editRating ? 'fill-current' : 'opacity-30'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            minLength={BLUEPRINT_LIMITS.REVIEW_COMMENT_MIN}
                            maxLength={BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX}
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={editSaving}
                              onClick={() => void handleSaveEditReview(rev.id, rev.sizePurchased)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#9E3A2B] dark:bg-[#D46A57] text-white dark:text-[#121211] text-xs font-medium cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>{editSaving ? 'Saving...' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingReviewId(null)}
                              className="px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Write a New Review Form */}
            <form
              onSubmit={(e) => void handleReviewSubmit(e)}
              className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                  Rate &amp; Review ({selectedSize})
                </span>

                <div
                  className="flex items-center gap-1"
                  onMouseLeave={() => setHoverRating(null)}
                  role="radiogroup"
                  aria-label="Star rating"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                      aria-checked={reviewRating === star}
                      role="radio"
                      className="p-1 text-[#9E3A2B] dark:text-[#D46A57] transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= displayedRating ? 'fill-current' : 'opacity-30'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1.5 font-mono-tabular text-xs font-medium text-stone-600 dark:text-stone-300">
                    {displayedRating}/5
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  minLength={BLUEPRINT_LIMITS.REVIEW_COMMENT_MIN}
                  maxLength={BLUEPRINT_LIMITS.REVIEW_COMMENT_MAX}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    user
                      ? 'Share leather texture, capacity, hardware finish, and strap comfort...'
                      : 'Write your review (Google sign-in prompts on submit)...'
                  }
                  className="flex-1 px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-sm font-medium whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {submittingReview
                    ? 'Publishing...'
                    : user
                    ? 'Post Review'
                    : 'Sign In & Post'}
                </button>
              </div>
              {reviewError && (
                <p className="text-xs text-red-600 dark:text-red-400">{reviewError}</p>
              )}
            </form>
          </div>
        </motion.div>
      </div>

      {/* Full-Screen Uncropped Image Lightbox */}
      {isImageZoomed && (() => {
        const variants =
          activeProduct.variants && activeProduct.variants.length > 0
            ? activeProduct.variants
            : null;
        const gallery = variants
          ? variants.map((v) => v.imageUrl)
          : activeProduct.galleryImages && activeProduct.galleryImages.length > 0
          ? activeProduct.galleryImages
          : [activeProduct.imageUrl];
        const currentImage = gallery[selectedImageIndex] || activeProduct.imageUrl;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeProduct.title} full image`}
            onClick={() => setIsImageZoomed(false)}
            className="fixed inset-0 z-[60] bg-black/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          >
            <button
              type="button"
              onClick={() => setIsImageZoomed(false)}
              aria-label="Close full image view"
              className="absolute top-4 right-4 z-10 p-2.5 rounded-md bg-white/15 hover:bg-white/25 text-white border border-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center max-w-full max-h-[92dvh]"
            >
              {showVideo && activeProduct.videoUrl ? (
                <video
                  src={activeProduct.videoUrl}
                  poster={currentImage}
                  controls
                  autoPlay
                  playsInline
                  loop
                  className="max-w-full max-h-[92dvh] w-auto h-auto object-contain rounded-lg shadow-2xl bg-black"
                />
              ) : (
                <SafeImage
                  src={currentImage}
                  alt={activeProduct.title}
                  className="max-w-full max-h-[92dvh] w-auto h-auto object-contain rounded-lg shadow-2xl"
                />
              )}
            </div>
          </div>
        );
      })()}
    </AnimatePresence>
  );
}
