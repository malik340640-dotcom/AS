import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Heart, Minus, Plus, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { formatPKR } from '../lib/formatters';
import type { PackOption, Product } from '../types';

interface ProductDetailModalProps {
  product: Product | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product, packOption: PackOption, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedOption, setSelectedOption] = useState<PackOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      const initialOpt =
        product.packOptions.find((o) => o.label === product.defaultPackSize) ||
        product.packOptions[0] || {
          label: product.defaultPackSize,
          price: product.basePrice,
        };
      setSelectedOption(initialOpt);
      setQuantity(1);
      setImgFailed(false);
      setAddedFeedback(false);
    }
  }, [product]);

  if (!product) return null;

  const activeOption = selectedOption || {
    label: product.defaultPackSize,
    price: product.basePrice,
  };
  const totalPrice = activeOption.price * quantity;

  const objectPositionClass =
    product.imagePosition === 'left'
      ? 'object-left'
      : product.imagePosition === 'right'
        ? 'object-right'
        : 'object-center';

  const handleConfirmAdd = () => {
    if (!product.inStock) return;
    onAddToCart(product, activeOption, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => {
      setAddedFeedback(false);
      onClose();
    }, 550);
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6 bg-black/75 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto glass-card rounded-t-3xl md:rounded-3xl border border-[#F6C177]/20 grid grid-cols-1 md:grid-cols-2"
        >
          {/* Left: Product Image */}
          <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-[#140E0B] overflow-hidden">
            {!imgFailed && product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`w-full h-full object-cover ${objectPositionClass}`}
              />
            ) : (
              <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#231914] to-[#120D0A]">
                <UtensilsCrossed className="w-12 h-12 text-[#F6C177]/60" />
                <span className="font-display text-lg text-[#FAF5EE]">{product.name}</span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#130E0B]/80 to-transparent md:hidden" />

            {/* Top Floating Controls */}
            <div className="absolute top-4 inset-x-4 flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to menu"
                className="w-11 h-11 rounded-full bg-[#0B0908]/75 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#FAF5EE] hover:border-[#F58220] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5 md:hidden" />
                <X className="w-5 h-5 hidden md:block" />
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(product.id)}
                aria-label="Toggle favorite"
                className="w-11 h-11 rounded-full bg-[#0B0908]/75 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#FAF5EE] hover:border-[#F58220] transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFavorite ? 'fill-[#F58220] text-[#F58220]' : 'text-[#FAF5EE]'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#140F0C]/95">
            <div className="space-y-5">
              {/* Unboxed metadata kicker */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#C7B8A6]">
                  <span className="text-[#F6C177] font-medium">{product.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>100% Homemade</span>
                  <span aria-hidden="true">·</span>
                  <span className={product.inStock ? 'text-[#FAF5EE]' : 'text-[#FCA5A5]'}>
                    {product.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
              </div>

              <div className="flex items-start justify-between gap-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE] leading-tight">
                  {product.name}
                </h2>
                <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#F58220] whitespace-nowrap">
                  {formatPKR(activeOption.price)}
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#C7B8A6] leading-relaxed">
                {product.description}
              </p>

              {/* Pack Size Selection */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-xs text-[#A99886]">
                  <span className="font-medium text-[#EDE5DA]">Select Pack Size</span>
                  <span>Price updates automatically</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.packOptions.map((opt) => {
                    const isSelected = activeOption.label === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedOption(opt)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 cursor-pointer border ${
                          isSelected
                            ? 'bg-[#F58220]/18 border-[#F58220] text-[#FAF5EE] shadow-sm shadow-[#F58220]/15'
                            : 'bg-white/5 border-white/10 text-[#C7B8A6] hover:border-white/25 hover:text-[#FAF5EE]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono-num text-xs text-[#F6C177]">
                          {formatPKR(opt.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Quantity & Add to Cart */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Quantity Stepper */}
              <div className="flex items-center justify-between sm:justify-start gap-2 bg-[#1E1612] border border-white/10 rounded-xl p-1.5">
                <button
                  type="button"
                  disabled={quantity <= 1 || !product.inStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#FAF5EE] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num w-8 text-center text-base font-semibold text-[#FAF5EE]">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#FAF5EE] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Primary Add to Cart CTA */}
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleConfirmAdd}
                className={`flex-1 min-h-[52px] px-6 py-3 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all ${
                  !product.inStock
                    ? 'bg-white/10 text-[#A99886] cursor-not-allowed'
                    : addedFeedback
                      ? 'bg-[#F6C177] text-[#0B0908] cursor-pointer'
                      : 'bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] shadow-lg shadow-[#F58220]/25 hover:brightness-110 active:scale-[0.98] cursor-pointer'
                }`}
              >
                {!product.inStock ? (
                  <span>Currently Out of Stock</span>
                ) : addedFeedback ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>Add to Cart</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num font-bold">{formatPKR(totalPrice)}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
