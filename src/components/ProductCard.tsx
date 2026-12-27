import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Heart, Plus, UtensilsCrossed } from 'lucide-react';
import { formatPKR } from '../lib/formatters';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  index: number;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  index,
  isFavorite,
  onToggleFavorite,
  onOpenProduct,
  onQuickAdd,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const objectPositionClass =
    product.imagePosition === 'left'
      ? 'object-left'
      : product.imagePosition === 'right'
        ? 'object-right'
        : 'object-center';

  const handleQuickAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.inStock) return;
    onQuickAdd(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(product.id);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24), ease: [0.16, 1, 0.3, 1] }}
      onClick={() => onOpenProduct(product)}
      className="group glass-card rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Food Photography Surface */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#17110E]">
        {!imgFailed && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${objectPositionClass} transition-transform duration-500 group-hover:scale-[1.04] ${
              !product.inStock ? 'opacity-50 grayscale-[40%]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#231914] to-[#120D0A] p-4 text-center">
            <UtensilsCrossed className="w-8 h-8 text-[#F6C177]/60" />
            <span className="font-display text-sm text-[#EDE5DA]">{product.name}</span>
          </div>
        )}

        {/* Measured bottom gradient scrim for clean visual grounding */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#130E0B]/85 to-transparent" />

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={isFavorite ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
          className="absolute top-2.5 right-2.5 w-10 h-10 rounded-full bg-[#0B0908]/65 backdrop-blur-md border border-white/10 flex items-center justify-center text-[#FAF5EE] hover:border-[#F58220]/50 transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? 'fill-[#F58220] text-[#F58220]' : 'text-[#FAF5EE]/85'
            }`}
          />
        </button>

        {/* Single subtle text highlight if Out of Stock or Offer */}
        {!product.inStock ? (
          <div className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-[#FCA5A5]">
            Out of Stock
          </div>
        ) : product.specialOffer && product.offerLabel ? (
          <div className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-[#F6C177]">
            {product.offerLabel}
          </div>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {/* Unboxed static metadata line */}
          <div className="flex items-center gap-1.5 text-xs text-[#A99886] truncate">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.defaultPackSize}</span>
            <span aria-hidden="true">·</span>
            <span className={product.inStock ? 'text-[#F6C177]' : 'text-[#FCA5A5]'}>
              {product.inStock ? 'In Stock' : 'Unavailable'}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#FAF5EE] leading-snug group-hover:text-[#F6C177] transition-colors">
            {product.name}
          </h3>

          <p className="text-xs sm:text-sm text-[#C7B8A6] line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Bottom Row: Price & Add Button */}
        <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-3">
          <div>
            <div className="font-mono-num text-base sm:text-lg font-bold text-[#F58220]">
              {formatPKR(product.basePrice)}
            </div>
            {product.packOptions.length > 1 && (
              <div className="text-[11px] text-[#A99886]">
                {product.packOptions.length} pack sizes
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleQuickAddClick}
            aria-label={`Add ${product.name} (${product.defaultPackSize}) to cart`}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              !product.inStock
                ? 'bg-white/5 text-[#A99886]/50 border border-white/10 cursor-not-allowed'
                : justAdded
                  ? 'bg-[#F6C177] text-[#0B0908] shadow-md shadow-[#F6C177]/20 cursor-pointer'
                  : 'bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] shadow-md shadow-[#F58220]/20 hover:brightness-110 active:scale-[0.96] cursor-pointer'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>{product.inStock ? 'Add' : 'Sold Out'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
