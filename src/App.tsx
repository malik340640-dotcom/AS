import { useCallback, useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OrderConfirmationView } from './components/OrderConfirmationView';
import { OrdersHistoryView } from './components/OrdersHistoryView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from './data/initialCatalog';
import { formatPKR } from './lib/formatters';
import {
  getGuestOrderReceipts,
  getStoredFavoriteIds,
  saveStoredFavoriteIds,
  subscribeCategories,
  subscribeProducts,
} from './lib/storeService';
import type {
  ActiveView,
  CartItem,
  Category,
  GuestOrderReceipt,
  PackOption,
  Product,
} from './types';

const CART_STORAGE_KEY = 'as_foods_cart_v1';

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function AppContent() {
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [productsFromFirestore, setProductsFromFirestore] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(loadStoredCart);
  const [favorites, setFavorites] = useState<string[]>(getStoredFavoriteIds);
  const [guestOrders, setGuestOrders] = useState<GuestOrderReceipt[]>(getGuestOrderReceipts);
  const [latestOrderReceipt, setLatestOrderReceipt] = useState<GuestOrderReceipt | null>(
    () => getGuestOrderReceipts()[0] || null,
  );

  // Admin state (token stored strictly in React memory, never in localStorage)
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Subscribe to Firestore categories & products
  useEffect(() => {
    const unsubCats = subscribeCategories((cats) => {
      setCategories(cats);
    });
    const unsubProds = subscribeProducts((prods, fromDb) => {
      setProducts(prods);
      setProductsFromFirestore(fromDb);
    });
    return () => {
      unsubCats();
      unsubProds();
    };
  }, []);

  // Persist cart & favorites locally for guest convenience
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore
    }
  }, [cartItems]);

  useEffect(() => {
    saveStoredFavoriteIds(favorites);
  }, [favorites]);

  const handleNavigate = useCallback((view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleToggleFavorite = useCallback((productId: string) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, packOption: PackOption, quantity = 1) => {
      if (!product.inStock) return;
      const cartItemId = `${product.id}__${packOption.label}`;
      setCartItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.cartItemId === cartItemId);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
            unitPrice: packOption.price,
            availablePackOptions: product.packOptions,
          };
          return updated;
        }
        return [
          ...prev,
          {
            cartItemId,
            productId: product.id,
            productName: product.name,
            imageUrl: product.imageUrl,
            imagePosition: product.imagePosition,
            packSize: packOption.label,
            unitPrice: packOption.price,
            quantity,
            availablePackOptions: product.packOptions,
          },
        ];
      });
    },
    [],
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const defaultOpt =
        product.packOptions.find((o) => o.label === product.defaultPackSize) ||
        product.packOptions[0] || {
          label: product.defaultPackSize,
          price: product.basePrice,
        };
      handleAddToCart(product, defaultOpt, 1);
    },
    [handleAddToCart],
  );

  const handleUpdateCartQuantity = useCallback((cartItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const handleChangeCartPackSize = useCallback(
    (cartItemId: string, newPack: PackOption) => {
      setCartItems((prev) => {
        const target = prev.find((i) => i.cartItemId === cartItemId);
        if (!target) return prev;
        const nextCartItemId = `${target.productId}__${newPack.label}`;
        if (nextCartItemId === cartItemId) return prev;

        const duplicateTarget = prev.find((i) => i.cartItemId === nextCartItemId);
        if (duplicateTarget) {
          return prev
            .filter((i) => i.cartItemId !== cartItemId)
            .map((i) =>
              i.cartItemId === nextCartItemId
                ? { ...i, quantity: i.quantity + target.quantity, unitPrice: newPack.price }
                : i,
            );
        }

        return prev.map((item) =>
          item.cartItemId === cartItemId
            ? {
                ...item,
                cartItemId: nextCartItemId,
                packSize: newPack.label,
                unitPrice: newPack.price,
              }
            : item,
        );
      });
    },
    [],
  );

  const handleRemoveCartItem = useCallback((cartItemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const handleOrderConfirmed = useCallback((receipt: GuestOrderReceipt) => {
    setLatestOrderReceipt(receipt);
    setGuestOrders(getGuestOrderReceipts());
    setCartItems([]);
    setActiveView('confirmation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAdminLogout = useCallback(async () => {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setActiveView('home');
  }, [adminToken]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  if (activeView === 'admin' && adminToken) {
    return (
      <AdminDashboard
        adminToken={adminToken}
        categories={categories}
        products={products}
        productsFromFirestore={productsFromFirestore}
        onExitAdmin={() => setActiveView('home')}
        onLogout={handleAdminLogout}
        onTokenRefreshed={(newToken) => setAdminToken(newToken)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0908] text-[#FAF5EE]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {(activeView === 'home' || activeView === 'offers' || activeView === 'favorites') && (
          <HomeView
            categories={categories}
            products={products}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onOpenProduct={(prod) => setSelectedProduct(prod)}
            onQuickAdd={handleQuickAdd}
            initialFilterTab={
              activeView === 'offers' ? 'offers' : activeView === 'favorites' ? 'favorites' : 'all'
            }
          />
        )}

        {activeView === 'checkout' && (
          <CheckoutView
            items={cartItems}
            onBackToStore={() => handleNavigate('home', 'catalog')}
            onOrderConfirmed={handleOrderConfirmed}
          />
        )}

        {activeView === 'confirmation' && (
          <OrderConfirmationView
            receipt={latestOrderReceipt}
            onBackToMenu={() => handleNavigate('home', 'catalog')}
            onViewAllOrders={() => handleNavigate('orders')}
          />
        )}

        {activeView === 'orders' && (
          <OrdersHistoryView
            orders={guestOrders}
            onSelectOrder={(order) => {
              setLatestOrderReceipt(order);
              setActiveView('confirmation');
            }}
            onBrowseMenu={() => handleNavigate('home', 'catalog')}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onOpenAdminLogin={() => {
          if (adminToken) {
            setActiveView('admin');
          } else {
            setAdminLoginOpen(true);
          }
        }}
      />

      {/* Floating Quick-Access Cart Pill when items are in basket */}
      {cartCount > 0 && activeView !== 'checkout' && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label="Open floating shopping cart"
          className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-40 min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm shadow-2xl shadow-black/60 flex items-center gap-2.5 hover:brightness-110 active:scale-[0.97] transition-all cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="font-mono-num">{cartCount}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{formatPKR(cartTotal)}</span>
        </button>
      )}

      <MobileBottomNav
        activeView={activeView}
        onNavigate={(v) => handleNavigate(v)}
        favoritesCount={favorites.length}
        ordersCount={guestOrders.length}
      />

      <ProductDetailModal
        product={selectedProduct}
        isFavorite={selectedProduct ? favorites.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onChangePackSize={handleChangeCartPackSize}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          handleNavigate('checkout');
        }}
      />

      <AdminLoginModal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={(token) => {
          setAdminToken(token);
          setAdminLoginOpen(false);
          setActiveView('admin');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
