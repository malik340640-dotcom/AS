import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL, WHATSAPP_NUMBERS } from '../data/initialCatalog';
import { formatPKR } from '../lib/formatters';
import type { Category, Product } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  favorites: string[];
  onToggleFavorite: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  initialFilterTab?: 'all' | 'offers' | 'favorites';
}

export function HomeView({
  categories,
  products,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onQuickAdd,
  initialFilterTab = 'all',
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [catalogMode, setCatalogMode] = useState<'all' | 'bestsellers' | 'offers'>(
    initialFilterTab === 'offers' ? 'offers' : 'all',
  );

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured),
    [products],
  );

  const offerSpotlightProduct = useMemo(
    () => products.find((p) => p.specialOffer && p.inStock) || products[0] || null,
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (initialFilterTab === 'favorites' && !favorites.includes(p.id)) return false;
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      if (catalogMode === 'bestsellers' && !p.bestSeller) return false;
      if (catalogMode === 'offers' && !p.specialOffer) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categoryName} ${p.defaultPackSize}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, initialFilterTab, favorites, selectedCategoryId, catalogMode, searchQuery]);

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Dedicated Focused Views for Mobile Tabs (Offers / Favorites)
  if (initialFilterTab === 'favorites') {
    const favList = products.filter((p) => favorites.includes(p.id));
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-16 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#FAF5EE]">Saved Favorites</h1>
          <p className="text-sm text-[#C7B8A6]">
            Your handpicked homemade frozen items for quick repeat ordering.
          </p>
        </div>

        {favList.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-4">
            <p className="text-base text-[#C7B8A6]">
              Tap the heart icon on any product to save your family favorites here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favList.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                isFavorite={true}
                onToggleFavorite={onToggleFavorite}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  if (initialFilterTab === 'offers') {
    const offersList = products.filter((p) => p.specialOffer || p.bestSeller);
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-16 space-y-8">
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#F58220]/30 bg-gradient-to-br from-[#2B1B11]/90 to-[#130D0A]/95 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold tracking-wider text-[#F6C177] uppercase">
              Homemade Value Packs
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF5EE]">
              Special Offers &amp; Best Sellers
            </h1>
            <p className="text-sm sm:text-base text-[#C7B8A6] max-w-xl">
              Save more when upgrading to family 24-piece or 2 Kg packs across our signature fish, kabab, and snack range.
            </p>
          </div>
          {offerSpotlightProduct && (
            <button
              type="button"
              onClick={() => onOpenProduct(offerSpotlightProduct)}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm shrink-0 cursor-pointer"
            >
              Order {offerSpotlightProduct.name}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offersList.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              isFavorite={favorites.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
              onOpenProduct={onOpenProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="pb-24 md:pb-12">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#F6C177]/10">
        {/* Subtle warm radial background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#F58220]/12 blur-[120px]"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-5"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[#F6C177]">
              <span>100% Homemade</span>
              <span aria-hidden="true">·</span>
              <span>Saddar Cantt, Lahore</span>
              <span aria-hidden="true">·</span>
              <span>Cash on Delivery</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#FAF5EE] leading-[1.1] text-balance">
              Fresh Taste.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F58220] to-[#F6C177]">
                Frozen Perfection.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#C7B8A6] leading-relaxed max-w-xl">
              Crafted fresh in Saddar Cantt with authentic Lahori spices and pure ingredients. From crispy Finger Fish and juicy Gola Kababs to Malai Boti Samosas—ready in minutes from your freezer.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="min-h-[48px] px-7 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm sm:text-base inline-flex items-center gap-2 shadow-lg shadow-[#F58220]/25 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={`https://wa.me/${WHATSAPP_NUMBERS[0].international}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1A130F] border border-[#F6C177]/25 text-[#FAF5EE] font-semibold text-sm inline-flex items-center gap-2 hover:border-[#F58220] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#F58220]" />
                <span>WhatsApp: {WHATSAPP_NUMBERS[0].display}</span>
              </a>
            </div>
          </motion.div>

          {/* Right Hero Visual Showcase */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="glass-card rounded-3xl p-3 sm:p-4 relative overflow-hidden">
              <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden bg-[#150F0C]">
                <img
                  src="/src/assets/images/food_kabab_platter_1797593142680.jpg"
                  alt="A&S Foods homemade Seekh Kabab, Gola Kabab, and Shami Kabab platter"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0908]/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#F6C177] font-medium">
                      Just One Bite, and You&apos;ll Want More!
                    </div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#FAF5EE]">
                      Handcrafted Frozen Range
                    </div>
                  </div>
                  <img
                    src={BRAND_LOGO_URL}
                    alt="A&S Foods Crest"
                    referrerPolicy="no-referrer"
                    className="h-12 w-auto rounded-lg bg-white/95 p-0.5 shadow-lg hidden sm:block"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. SEARCH + CATEGORY CARDS + SPECIAL OFFER BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Search Bar */}
        <div className="max-w-2xl">
          <div className="relative">
            <Search className="w-5 h-5 text-[#A99886] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Finger Fish, Rohu, Kababs, Nuggets, Samosa..."
              aria-label="Search frozen food products"
              className="w-full min-h-[52px] pl-12 pr-12 py-3 rounded-2xl bg-[#16100D] border border-[#F6C177]/18 text-sm sm:text-base text-[#FAF5EE] placeholder:text-[#8E7F70] focus:outline-none focus:border-[#F58220] shadow-inner"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Category Icon Cards (Mobile App Reference Style) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FAF5EE]">
              Categories
            </h2>
            {selectedCategoryId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className="text-xs font-medium text-[#F58220] hover:underline cursor-pointer"
              >
                Show All
              </button>
            )}
          </div>

          <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`min-w-[84px] sm:min-w-[104px] px-3 py-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-gradient-to-b from-[#F58220]/25 to-[#D97706]/10 border-[#F58220] text-[#FAF5EE] shadow-md shadow-[#F58220]/15'
                  : 'bg-[#16100D] border-white/10 text-[#C7B8A6] hover:border-[#F6C177]/35'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  selectedCategoryId === 'all'
                    ? 'bg-[#F58220] text-[#0B0908]'
                    : 'bg-white/6 text-[#F6C177]'
                }`}
              >
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold whitespace-nowrap">All Items</span>
            </button>

            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`min-w-[88px] sm:min-w-[112px] px-3 py-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#F58220]/25 to-[#D97706]/10 border-[#F58220] text-[#FAF5EE] shadow-md shadow-[#F58220]/15'
                      : 'bg-[#16100D] border-white/10 text-[#C7B8A6] hover:border-[#F6C177]/35'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      active ? 'bg-[#F58220] text-[#0B0908]' : 'bg-white/6 text-[#F6C177]'
                    }`}
                  >
                    <CategoryIcon iconName={cat.iconName} className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold whitespace-nowrap">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Special Offers Promotional Card (Reference App Card Inspiration) */}
        {offerSpotlightProduct && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="glass-card rounded-3xl p-5 sm:p-7 border border-[#F58220]/30 bg-gradient-to-r from-[#26170E]/95 via-[#1B120D]/95 to-[#120D0A]/95 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            <div className="md:col-span-7 space-y-3">
              <div className="text-xs font-semibold text-[#F6C177]">
                Special Offer · Family Pack Savings
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE] leading-tight">
                {offerSpotlightProduct.name}{' '}
                <span className="text-[#F58220]">Value Pack</span>
              </h2>
              <p className="text-sm text-[#C7B8A6] max-w-lg leading-relaxed">
                Stock your freezer with larger family portions and save on every pack. Freshly prepared daily in Saddar Cantt, Lahore.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenProduct(offerSpotlightProduct)}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
                >
                  Order Now · {formatPKR(offerSpotlightProduct.basePrice)}
                </button>
                <span className="text-xs text-[#A99886]">
                  Available in {offerSpotlightProduct.packOptions.map((o) => o.label).join(' & ')}
                </span>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-[#140E0B] border border-white/10">
                <img
                  src={offerSpotlightProduct.imageUrl}
                  alt={offerSpotlightProduct.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </motion.div>
        )}
      </section>

      {/* 3. FEATURED CAROUSEL (Horizontal Mobile Scroll + Desktop Row) */}
      {featuredProducts.length > 0 && !searchQuery && selectedCategoryId === 'all' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#FAF5EE]">Featured Favorites</h2>
              <p className="text-xs sm:text-sm text-[#A99886]">
                Most requested homemade selections across Lahore
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToCatalog}
              className="text-xs sm:text-sm font-medium text-[#F58220] hover:underline cursor-pointer whitespace-nowrap"
            >
              View All ({products.length})
            </button>
          </div>

          <div className="flex lg:grid lg:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-2 snap-x">
            {featuredProducts.slice(0, 3).map((product, index) => (
              <div key={product.id} className="min-w-[268px] sm:min-w-[300px] lg:min-w-0 snap-start">
                <ProductCard
                  product={product}
                  index={index}
                  isFavorite={favorites.includes(product.id)}
                  onToggleFavorite={onToggleFavorite}
                  onOpenProduct={onOpenProduct}
                  onQuickAdd={onQuickAdd}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. COMPLETE PRODUCT CATALOG GRID (All 10 Products, Searchable & Filterable) */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE]">
              {selectedCategoryId === 'all'
                ? 'Our Frozen Food Menu'
                : categories.find((c) => c.id === selectedCategoryId)?.name || 'Menu'}
            </h2>
            <p className="text-xs sm:text-sm text-[#A99886] mt-1">
              Showing {filteredProducts.length} of {products.length} homemade items · Select any item to choose pack sizes
            </p>
          </div>

          {/* Filter Mode Segmented Tabs */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#16100D] border border-white/10 self-start">
            {(
              [
                { id: 'all', label: 'All Menu' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'offers', label: 'Special Offers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatalogMode(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  catalogMode === tab.id
                    ? 'bg-[#F58220] text-[#0B0908]'
                    : 'text-[#C7B8A6] hover:text-[#FAF5EE]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#FAF5EE]">
              No matching frozen items found
            </h3>
            <p className="text-sm text-[#A99886]">
              Try clearing your search or switching back to All Menu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
                setCatalogMode('all');
              }}
              className="px-5 py-2.5 rounded-xl bg-[#F58220] text-[#0B0908] font-semibold text-sm cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. WHY CHOOSE A&S FOODS & EASY ORDERING */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Why Choose Us */}
          <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#F6C177]">Crafted in Saddar Cantt</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE]">
                Why Choose A&amp;S Foods
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#F58220] font-semibold text-sm">
                  <ShieldCheck className="w-4 h-4" />
                  <span>100% Homemade Purity</span>
                </div>
                <p className="text-xs sm:text-sm text-[#C7B8A6] leading-relaxed">
                  Prepared in clean home kitchens with hand-picked halal meats, fresh fish, and zero preservatives.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#F58220] font-semibold text-sm">
                  <Snowflake className="w-4 h-4" />
                  <span>Locked-In Freshness</span>
                </div>
                <p className="text-xs sm:text-sm text-[#C7B8A6] leading-relaxed">
                  Flash-frozen at peak freshness so crisp coatings and tender spices taste freshly made every time.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#F58220] font-semibold text-sm">
                  <Award className="w-4 h-4" />
                  <span>Authentic Lahori Taste</span>
                </div>
                <p className="text-xs sm:text-sm text-[#C7B8A6] leading-relaxed">
                  Balanced traditional recipes—from Seekh &amp; Gola Kababs to creamy Malai Boti Samosas.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#F58220] font-semibold text-sm">
                  <Clock className="w-4 h-4" />
                  <span>Ready in Minutes</span>
                </div>
                <p className="text-xs sm:text-sm text-[#C7B8A6] leading-relaxed">
                  Cook straight from the freezer in a pan, deep fryer, or air fryer—ideal for busy families and guests.
                </p>
              </div>
            </div>
          </div>

          {/* Easy Ordering Instructions */}
          <div className="lg:col-span-5 glass-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#F6C177]">Simple Guest Ordering</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE]">
                How to Order
              </h2>
            </div>

            <ol className="space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="font-mono-num w-7 h-7 rounded-lg bg-[#F58220]/20 border border-[#F58220]/40 text-[#F58220] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  01
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#FAF5EE]">Pick Items &amp; Pack Sizes</div>
                  <p className="text-xs text-[#A99886] mt-0.5">
                    Tap any frozen item to choose your pack weight or piece count and add it to your basket.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="font-mono-num w-7 h-7 rounded-lg bg-[#F58220]/20 border border-[#F58220]/40 text-[#F58220] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  02
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#FAF5EE]">Enter Delivery Details</div>
                  <p className="text-xs text-[#A99886] mt-0.5">
                    No account or password needed—just provide your name, phone number, and Lahore address.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="font-mono-num w-7 h-7 rounded-lg bg-[#F58220]/20 border border-[#F58220]/40 text-[#F58220] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  03
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#FAF5EE]">Confirm via WhatsApp or Website</div>
                  <p className="text-xs text-[#A99886] mt-0.5">
                    Send your pre-filled order directly on WhatsApp or submit on the website for an instant Order ID.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 6. WHATSAPP ORDERING BANNER & CONTACT */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="glass-card rounded-3xl p-6 sm:p-10 border border-[#F58220]/30 bg-gradient-to-br from-[#27180E]/90 to-[#120D0A]/95 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F6C177]">
              <CheckCircle2 className="w-4 h-4 text-[#F58220]" />
              <span>Direct Kitchen Dispatch · Saddar Cantt, Lahore</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF5EE]">
              Prefer Ordering Directly on WhatsApp?
            </h2>
            <p className="text-sm sm:text-base text-[#C7B8A6] max-w-xl leading-relaxed">
              Reach our Saddar Cantt order desks anytime for bulk party packs, custom orders, or instant home delivery across Lahore.
            </p>
            <div className="flex items-center gap-2 text-sm text-[#EDE5DA] pt-1">
              <MapPin className="w-4 h-4 text-[#F58220]" />
              <span>A&amp;S Foods · Saddar Cantt, Lahore, Pakistan</span>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {WHATSAPP_NUMBERS.map((num) => (
              <a
                key={num.id}
                href={`https://wa.me/${num.international}?text=${encodeURIComponent(
                  'Assalam-o-Alaikum A&S Foods! I would like to place an order.',
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[56px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold flex items-center justify-between gap-3 shadow-lg shadow-[#F58220]/20 hover:brightness-110 transition-all"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-mono-num text-sm font-bold">{num.display}</div>
                    <div className="text-[11px] font-medium opacity-80">{num.label}</div>
                  </div>
                </div>
                <Phone className="w-4 h-4 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
