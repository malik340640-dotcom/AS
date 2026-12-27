import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Package,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, googleProvider, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import { formatPKR, slugifyCategory } from '../lib/formatters';
import {
  deleteCategoryAdmin,
  deleteProductAdmin,
  ensureInitialCatalogSeeded,
  saveCategoryAdmin,
  saveProductAdmin,
  subscribeAdminOrders,
  updateOrderStatusAdmin,
  uploadProductImageFile,
} from '../lib/storeService';
import type { Category, Order, OrderStatus, PackOption, Product } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface AdminDashboardProps {
  adminToken: string;
  categories: Category[];
  products: Product[];
  productsFromFirestore: boolean;
  onExitAdmin: () => void;
  onLogout: () => void;
  onTokenRefreshed: (newToken: string) => void;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'categories' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Pending',
  'Confirmed',
  'Processing',
  'Completed',
  'Cancelled',
];

const CATEGORY_ICONS = ['Fish', 'Drumstick', 'Flame', 'UtensilsCrossed', 'Snowflake', 'Cookie', 'Package'];

function formatOrderDate(createdAt: unknown, fallbackIso?: string): string {
  if (createdAt && typeof createdAt === 'object' && 'toDate' in createdAt) {
    const d = (createdAt as { toDate: () => Date }).toDate();
    return d.toLocaleString();
  }
  if (fallbackIso) {
    return new Date(fallbackIso).toLocaleString();
  }
  return 'Just now';
}

export function AdminDashboard({
  adminToken,
  categories,
  products,
  productsFromFirestore,
  onExitAdmin,
  onLogout,
  onTokenRefreshed,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [seedingCatalog, setSeedingCatalog] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersError, setOrdersError] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Product modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productSaving, setProductSaving] = useState(false);
  const [productFormError, setProductFormError] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<Product | null>(null);

  // Category modal state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryFormError, setCategoryFormError] = useState('');
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<Category | null>(null);

  // Settings / Change Password state
  const [passwordSource, setPasswordSource] = useState<'env' | 'changed' | 'setup' | 'none'>('none');
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return unsub;
  }, []);

  // Verify backend Bearer token and fetch password metadata
  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          if (active) onLogout();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (data.passwordSource) setPasswordSource(data.passwordSource);
        setPasswordUpdatedAt(data.passwordUpdatedAt || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [adminToken, onLogout]);

  const isVerifiedAdminUser =
    Boolean(firebaseUser) &&
    firebaseUser?.emailVerified === true &&
    firebaseUser?.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();

  // Seed catalog automatically once verified admin connects if Firestore is empty
  useEffect(() => {
    if (!isVerifiedAdminUser || productsFromFirestore) return;
    let cancelled = false;
    setSeedingCatalog(true);
    ensureInitialCatalogSeeded()
      .then((seeded) => {
        if (!cancelled && seeded) {
          showToast('Initial 10 products and 6 categories synced to Cloud Firestore.');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOrdersError(err instanceof Error ? err.message : 'Could not seed catalog.');
        }
      })
      .finally(() => {
        if (!cancelled) setSeedingCatalog(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isVerifiedAdminUser, productsFromFirestore]);

  // Subscribe to live Firestore orders once verified admin is signed in
  useEffect(() => {
    if (!isVerifiedAdminUser) return;
    setOrdersError('');
    const unsub = subscribeAdminOrders(
      (list) => {
        setOrders(list);
      },
      (err) => {
        setOrdersError(
          err instanceof Error
            ? err.message
            : 'Unable to load orders from Firestore. Ensure your Google account has admin access.',
        );
      },
    );
    return unsub;
  }, [isVerifiedAdminUser]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in popup was cancelled or blocked.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setAuthError('');
    await signOut(auth);
    await handleGoogleSignIn();
  };

  const handleManualSeed = async () => {
    setSeedingCatalog(true);
    try {
      await ensureInitialCatalogSeeded();
      showToast('Catalog synced with Cloud Firestore.');
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Catalog sync failed.');
    } finally {
      setSeedingCatalog(false);
    }
  };

  // Overview KPIs
  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const newOrders = orders.filter((o) => o.status === 'New').length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing').length;
    const completedOrders = orders.filter((o) => o.status === 'Completed').length;
    const totalRevenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    return {
      totalOrders,
      newOrders,
      pendingOrders,
      completedOrders,
      totalRevenue,
      totalProducts: products.length,
    };
  }, [orders, products.length]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.phone} ${o.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatusAdmin(orderId, nextStatus);
      if (selectedOrder?.orderId === orderId) {
        setSelectedOrder({ ...selectedOrder, status: nextStatus });
      }
      showToast(`Order ${orderId} updated to ${nextStatus}.`);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Product Form Helpers
  const openNewProductModal = () => {
    const defaultCat = categories[0] || { id: 'cat-specials', name: 'Frozen Specials' };
    setIsNewProduct(true);
    setProductFormError('');
    setEditingProduct({
      id: `prod-${Date.now().toString(36)}`,
      name: '',
      description: '',
      categoryId: defaultCat.id,
      categoryName: defaultCat.name,
      imageUrl: '/src/assets/images/food_kabab_platter_1797593142680.jpg',
      imagePosition: 'center',
      basePrice: 499,
      defaultPackSize: '12 pcs',
      packOptions: [{ label: '12 pcs', price: 499 }],
      inStock: true,
      featured: false,
      bestSeller: false,
      specialOffer: false,
      offerLabel: '',
      sortOrder: products.length + 1,
    });
  };

  const openEditProductModal = (prod: Product) => {
    setIsNewProduct(false);
    setProductFormError('');
    setEditingProduct({
      ...prod,
      packOptions: prod.packOptions.map((o) => ({ ...o })),
    });
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    if (!file.type.startsWith('image/')) {
      setProductFormError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProductFormError('Image must be smaller than 5 MB.');
      return;
    }

    setProductFormError('');
    setImageUploading(true);
    try {
      const downloadUrl = await uploadProductImageFile(file, editingProduct.id);
      setEditingProduct({ ...editingProduct, imageUrl: downloadUrl });
      showToast('Image uploaded to Firebase Storage.');
    } catch (err) {
      setProductFormError(
        err instanceof Error
          ? `Firebase Storage upload failed (${err.message}). Verify Storage rules are enabled or paste an image URL below.`
          : 'Image upload failed. You can also paste a direct image URL.',
      );
    } finally {
      setImageUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setProductFormError('');

    if (!editingProduct.name.trim()) {
      setProductFormError('Product name is required.');
      return;
    }
    if (!editingProduct.description.trim()) {
      setProductFormError('Product description is required.');
      return;
    }
    if (editingProduct.packOptions.length === 0) {
      setProductFormError('At least one pack size option is required.');
      return;
    }
    const invalidPack = editingProduct.packOptions.find(
      (opt) => !opt.label.trim() || !Number.isFinite(opt.price) || opt.price <= 0,
    );
    if (invalidPack) {
      setProductFormError('Every pack size must have a label and a valid PKR price > 0.');
      return;
    }

    const matchedCat = categories.find((c) => c.id === editingProduct.categoryId);
    const primaryPack = editingProduct.packOptions[0];

    const finalProduct: Product = {
      ...editingProduct,
      categoryName: matchedCat?.name || editingProduct.categoryName,
      defaultPackSize: primaryPack.label.trim(),
      basePrice: Number(primaryPack.price),
    };

    setProductSaving(true);
    try {
      await saveProductAdmin(finalProduct, isNewProduct);
      showToast(`${finalProduct.name} saved to Firestore.`);
      setEditingProduct(null);
    } catch (err) {
      setProductFormError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setProductSaving(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!confirmDeleteProduct) return;
    try {
      await deleteProductAdmin(confirmDeleteProduct.id);
      showToast(`${confirmDeleteProduct.name} deleted. Historical orders preserved.`);
      setConfirmDeleteProduct(null);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  // Category Form Helpers
  const openNewCategoryModal = () => {
    setIsNewCategory(true);
    setCategoryFormError('');
    setEditingCategory({
      id: `cat-${Date.now().toString(36)}`,
      name: '',
      slug: '',
      iconName: 'UtensilsCrossed',
      sortOrder: categories.length + 1,
    });
  };

  const openEditCategoryModal = (cat: Category) => {
    setIsNewCategory(false);
    setCategoryFormError('');
    setEditingCategory({ ...cat });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setCategoryFormError('');
    if (!editingCategory.name.trim()) {
      setCategoryFormError('Category name is required.');
      return;
    }

    const finalCategory: Category = {
      ...editingCategory,
      slug: slugifyCategory(editingCategory.name),
    };

    setCategorySaving(true);
    try {
      await saveCategoryAdmin(finalCategory, isNewCategory);
      showToast(`Category "${finalCategory.name}" saved.`);
      setEditingCategory(null);
    } catch (err) {
      setCategoryFormError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!confirmDeleteCategory) return;
    try {
      await deleteCategoryAdmin(confirmDeleteCategory.id);
      showToast(`Category "${confirmDeleteCategory.name}" removed.`);
      setConfirmDeleteCategory(null);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    const cur = currentPassword.trim();
    const next = newPassword.trim();
    const conf = confirmPassword.trim();

    if (!cur) {
      setPwdError('Please enter your current admin password.');
      return;
    }
    if (next.length < 6) {
      setPwdError('New password must be at least 6 characters long.');
      return;
    }
    if (next !== conf) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    if (next === cur) {
      setPwdError('New password must be different from your current password.');
      return;
    }

    setPwdSaving(true);
    try {
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          currentPassword: cur,
          newPassword: next,
          confirmPassword: conf,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        if (response.status === 401 && data.errorCode === 'UNAUTHORIZED') {
          onLogout();
          return;
        }
        setPwdError(data.message || 'Could not update the admin password.');
        return;
      }

      if (data.token) {
        onTokenRefreshed(data.token);
      }
      if (data.source) {
        setPasswordSource(data.source);
      }
      if (data.updatedAt) {
        setPasswordUpdatedAt(data.updatedAt);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrentPwd(false);
      setShowNewPwd(false);
      setShowConfirmPwd(false);
      const message =
        data.message || 'Admin password changed successfully. Your previous password no longer works.';
      setPwdSuccess(message);
      showToast('Admin password updated successfully.');
    } catch {
      setPwdError('Could not reach the backend server. Please try again.');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0908] text-[#FAF5EE] pb-20">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#F6C177]/15 bg-[#0F0B09]/92 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-[#C7B8A6] hover:text-[#FAF5EE] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Storefront</span>
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#FAF5EE]">
                A&amp;S Foods Admin Portal
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white/5 border border-white/12 text-xs font-semibold text-[#FCA5A5] hover:bg-red-950/40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Lock &amp; Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Toast Banner */}
        {toastMsg && (
          <div className="p-3.5 rounded-2xl bg-[#F58220]/15 border border-[#F58220]/40 text-sm text-[#FAF5EE] flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#F58220] shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Firebase Admin Auth Connection Gate */}
        {!isVerifiedAdminUser ? (
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#F58220]/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#F58220]/18 border border-[#F58220]/35 flex items-center justify-center text-[#F58220] shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-bold text-[#FAF5EE]">
                    Connect Store Database (Google Sign-In)
                  </h2>
                  <p className="text-sm text-[#C7B8A6] max-w-2xl leading-relaxed">
                    Your backend passcode is verified. To satisfy Firestore Security Rules and protect customer orders, sign in with the authorized store owner Google account ({OWNER_ADMIN_EMAIL}).
                  </p>
                  {firebaseUser && !isVerifiedAdminUser && (
                    <p className="text-xs text-[#FCA5A5]">
                      Currently signed in as {firebaseUser.email || 'unknown'} — please sign in with {OWNER_ADMIN_EMAIL}.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={authLoading}
                onClick={firebaseUser ? handleSwitchGoogleAccount : handleGoogleSignIn}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                {authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{firebaseUser ? 'Switch Google Account' : 'Sign in with Google'}</span>
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-400/30 text-xs text-red-200">
                {authError}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#16100D] border border-[#F6C177]/15 text-xs text-[#C7B8A6]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F6C177]" />
              <span>
                Connected to Firestore as <strong className="text-[#FAF5EE]">{firebaseUser?.email}</strong>
              </span>
            </div>
            {!productsFromFirestore && (
              <button
                type="button"
                disabled={seedingCatalog}
                onClick={handleManualSeed}
                className="px-3 py-1.5 rounded-lg bg-[#F58220] text-[#0B0908] font-semibold cursor-pointer"
              >
                {seedingCatalog ? 'Syncing...' : 'Sync Initial Catalog'}
              </button>
            )}
          </div>
        )}

        {ordersError && (
          <div className="p-4 rounded-2xl bg-red-950/50 border border-red-400/35 flex items-start gap-3 text-sm text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <span>{ordersError}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-white/10">
          {(
            [
              { id: 'overview', label: 'Overview', icon: ShoppingBag },
              { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
              { id: 'products', label: `Products (${products.length})`, icon: Tag },
              { id: 'categories', label: `Categories (${categories.length})`, icon: FolderPlus },
              { id: 'settings', label: 'Settings', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F58220] text-[#0B0908]'
                    : 'bg-white/5 text-[#C7B8A6] hover:text-[#FAF5EE]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">Total Orders</div>
                <div className="font-mono-num text-3xl font-bold text-[#FAF5EE]">
                  {metrics.totalOrders}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">New Orders</div>
                <div className="font-mono-num text-3xl font-bold text-[#F58220]">
                  {metrics.newOrders}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">Pending / In Progress</div>
                <div className="font-mono-num text-3xl font-bold text-[#F6C177]">
                  {metrics.pendingOrders}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">Completed Orders</div>
                <div className="font-mono-num text-3xl font-bold text-[#FAF5EE]">
                  {metrics.completedOrders}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">Total Revenue</div>
                <div className="font-mono-num text-2xl sm:text-3xl font-bold text-[#F58220]">
                  {formatPKR(metrics.totalRevenue)}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-1">
                <div className="text-xs text-[#A99886]">Total Products</div>
                <div className="font-mono-num text-3xl font-bold text-[#FAF5EE]">
                  {metrics.totalProducts}
                </div>
              </div>
            </div>

            {/* Recent Orders Snapshot */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#FAF5EE]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-semibold text-[#F58220] hover:underline cursor-pointer"
                >
                  Manage All Orders
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-sm text-[#A99886] py-6 text-center">
                  {isVerifiedAdminUser
                    ? 'No website orders received yet.'
                    : 'Connect your authorized Google account above to view live orders.'}
                </p>
              ) : (
                <div className="divide-y divide-white/8">
                  {orders.slice(0, 5).map((ord) => (
                    <div
                      key={ord.orderId}
                      onClick={() => setSelectedOrder(ord)}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.02] px-2 rounded-lg"
                    >
                      <div>
                        <div className="font-mono-num text-sm font-bold text-[#F6C177]">
                          {ord.orderId}
                        </div>
                        <div className="text-xs text-[#C7B8A6]">
                          {ord.customerName} · {ord.phone}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-bold text-[#FAF5EE]">
                          {formatPKR(ord.totalAmount)}
                        </div>
                        <div className="text-xs text-[#F58220]">{ord.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#A99886] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order ID, customer, or phone..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#16100D] border border-white/12 text-sm text-[#FAF5EE] focus:outline-none focus:border-[#F58220]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(['All', ...ORDER_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderStatusFilter(status)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      orderStatusFilter === status
                        ? 'bg-[#F58220] text-[#0B0908]'
                        : 'bg-[#16100D] border border-white/10 text-[#C7B8A6]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="glass-card rounded-3xl p-10 text-center text-sm text-[#A99886]">
                No orders match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono-num text-base font-bold text-[#F6C177]">
                          {ord.orderId}
                        </span>
                        <span className="text-xs text-[#A99886]">
                          {formatOrderDate(ord.createdAt, ord.createdAtIso)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#FAF5EE]">
                        {ord.customerName} · <span className="font-mono-num">{ord.phone}</span>
                      </div>
                      <div className="text-xs text-[#A99886] truncate">{ord.address}</div>
                      <div className="text-xs text-[#C7B8A6] pt-1">
                        {ord.items.map((it) => `${it.productName} (${it.packSize}) ×${it.quantity}`).join(' · ')}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="font-mono-num text-lg font-bold text-[#F58220]">
                        {formatPKR(ord.totalAmount)}
                      </div>

                      <select
                        aria-label={`Order status for ${ord.orderId}`}
                        value={ord.status}
                        disabled={!isVerifiedAdminUser || updatingOrderId === ord.orderId}
                        onChange={(e) => handleUpdateOrderStatus(ord.orderId, e.target.value as OrderStatus)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#18120F] border border-white/15 text-xs font-semibold text-[#FAF5EE] focus:outline-none focus:border-[#F58220]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/6 border border-white/12 text-xs font-semibold text-[#FAF5EE] inline-flex items-center gap-1.5 hover:border-[#F58220] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FAF5EE]">Product Catalog</h2>
                <p className="text-xs text-[#A99886]">
                  Manage frozen food items, pack sizes, independent prices, stock, and photos.
                </p>
              </div>

              <button
                type="button"
                disabled={!isVerifiedAdminUser}
                onClick={openNewProductModal}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((prod) => (
                <div key={prod.id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
                  <div className="aspect-[16/10] bg-[#16100D] relative overflow-hidden">
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#0B0908]/80 text-xs font-semibold text-[#FAF5EE]">
                      {prod.inStock ? 'In Stock' : 'Out of Stock'}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs text-[#F6C177]">{prod.categoryName}</div>
                      <h3 className="font-display text-lg font-bold text-[#FAF5EE]">{prod.name}</h3>
                      <div className="text-xs text-[#A99886] space-y-0.5">
                        {prod.packOptions.map((opt) => (
                          <div key={opt.label} className="flex justify-between">
                            <span>{opt.label}</span>
                            <span className="font-mono-num text-[#F58220] font-semibold">
                              {formatPKR(opt.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isVerifiedAdminUser}
                        onClick={() => openEditProductModal(prod)}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-white/6 border border-white/12 text-xs font-semibold text-[#FAF5EE] inline-flex items-center justify-center gap-1.5 hover:border-[#F58220] disabled:opacity-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isVerifiedAdminUser}
                        onClick={() => setConfirmDeleteProduct(prod)}
                        aria-label={`Delete ${prod.name}`}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-red-950/35 border border-red-400/25 text-xs font-semibold text-red-300 inline-flex items-center justify-center hover:bg-red-950/60 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FAF5EE]">
                  Product Categories
                </h2>
                <p className="text-xs text-[#A99886]">
                  Create, rename, reorder, or remove categories shown on the storefront.
                </p>
              </div>
              <button
                type="button"
                disabled={!isVerifiedAdminUser}
                onClick={openNewCategoryModal}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#F58220]/15 border border-[#F58220]/30 flex items-center justify-center text-[#F58220] shrink-0">
                      <CategoryIcon iconName={cat.iconName} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#FAF5EE] truncate">{cat.name}</div>
                      <div className="text-xs text-[#A99886]">Order #{cat.sortOrder}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!isVerifiedAdminUser}
                      onClick={() => openEditCategoryModal(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="w-9 h-9 rounded-lg bg-white/6 border border-white/10 flex items-center justify-center text-[#FAF5EE] hover:border-[#F58220] disabled:opacity-50 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!isVerifiedAdminUser}
                      onClick={() => setConfirmDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="w-9 h-9 rounded-lg bg-red-950/35 border border-red-400/25 flex items-center justify-center text-red-300 hover:bg-red-950/60 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[#FAF5EE]">Admin Settings</h2>
              <p className="text-sm text-[#C7B8A6]">
                Manage your store portal password securely. Changes take effect immediately and invalidate older passwords.
              </p>
            </div>

            {/* Security Status Card */}
            <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#F6C177]/15">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F58220]/15 border border-[#F58220]/35 flex items-center justify-center text-[#F58220] shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#FAF5EE]">
                    Password Protection Active
                  </div>
                  <div className="text-xs text-[#A99886]">
                    {passwordSource === 'env'
                      ? 'Verified via server environment secret (ADMIN_PASSCODE)'
                      : passwordSource === 'changed'
                        ? 'Verified via salted server-side password hash (updated via Settings)'
                        : 'Verified via salted server-side password hash (initial setup)'}
                  </div>
                  {passwordUpdatedAt && (
                    <div className="text-xs text-[#F6C177]">
                      Last updated: {new Date(passwordUpdatedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-xs text-[#C7B8A6] sm:text-right shrink-0">
                Never stored in browser or public database
              </div>
            </div>

            {/* Change Password Form */}
            <form
              onSubmit={handleChangePassword}
              className="glass-card rounded-3xl p-5 sm:p-7 space-y-5 border border-[#F6C177]/20"
            >
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">
                <KeyRound className="w-5 h-5 text-[#F58220]" />
                <h3 className="font-display text-xl font-semibold text-[#FAF5EE]">
                  Change Password
                </h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-current-password"
                    className="block text-xs font-medium text-[#EDE5DA]"
                  >
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      id="settings-current-password"
                      type={showCurrentPwd ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        if (pwdSuccess) setPwdSuccess('');
                      }}
                      placeholder="Enter your current admin password"
                      autoComplete="current-password"
                      className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((prev) => !prev)}
                      aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                    >
                      {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-new-password"
                    className="block text-xs font-medium text-[#EDE5DA]"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="settings-new-password"
                      type={showNewPwd ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (pwdSuccess) setPwdSuccess('');
                      }}
                      placeholder="Enter a new password (min. 6 characters)"
                      autoComplete="new-password"
                      className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((prev) => !prev)}
                      aria-label={showNewPwd ? 'Hide new password' : 'Show new password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                    >
                      {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-confirm-password"
                    className="block text-xs font-medium text-[#EDE5DA]"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="settings-confirm-password"
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (pwdSuccess) setPwdSuccess('');
                      }}
                      placeholder="Re-enter your new password"
                      autoComplete="new-password"
                      className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((prev) => !prev)}
                      aria-label={showConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                    >
                      {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {pwdError && (
                <div className="p-3.5 rounded-2xl bg-red-950/50 border border-red-400/40 text-xs text-red-200 flex items-start gap-2.5 leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{pwdError}</span>
                </div>
              )}

              {pwdSuccess && (
                <div
                  role="status"
                  className="p-3.5 rounded-2xl bg-[#F58220]/15 border border-[#F58220]/45 text-xs sm:text-sm text-[#FAF5EE] flex items-start gap-2.5 leading-relaxed"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#F6C177] shrink-0 mt-0.5" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
                <p className="text-xs text-[#A99886]">
                  Other open admin sessions are signed out automatically when you change the password.
                </p>
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#F58220]/20 hover:brightness-110 disabled:opacity-60 transition-all shrink-0 cursor-pointer"
                >
                  {pwdSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* ORDER DETAIL MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card rounded-3xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-6 space-y-5 border border-[#F6C177]/25"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#F6C177]">
                  {selectedOrder.orderId}
                </div>
                <div className="text-xs text-[#A99886]">
                  {formatOrderDate(selectedOrder.createdAt, selectedOrder.createdAtIso)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-[#FAF5EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-[#16100D] border border-white/10">
                <div className="text-xs text-[#A99886]">Customer</div>
                <div className="font-semibold text-[#FAF5EE]">{selectedOrder.customerName}</div>
                <div className="font-mono-num text-xs text-[#F6C177] mt-0.5">
                  {selectedOrder.phone}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#16100D] border border-white/10">
                <div className="text-xs text-[#A99886]">Delivery Address</div>
                <div className="text-xs text-[#EDE5DA] leading-relaxed mt-0.5">
                  {selectedOrder.address}
                </div>
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="p-3.5 rounded-xl bg-[#16100D] border border-white/10 text-xs text-[#C7B8A6]">
                <span className="font-semibold text-[#FAF5EE]">Notes: </span>
                {selectedOrder.notes}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#EDE5DA]">Ordered Items (Snapshot)</div>
              <div className="divide-y divide-white/8 rounded-xl bg-[#16100D] border border-white/10">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-medium text-[#FAF5EE]">{item.productName}</div>
                      <div className="text-xs text-[#A99886]">
                        {item.packSize} · Qty {item.quantity} × {formatPKR(item.unitPrice)}
                      </div>
                    </div>
                    <div className="font-mono-num font-semibold text-[#F6C177]">
                      {formatPKR(item.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
              <div>
                <div className="text-xs text-[#A99886]">Total Amount</div>
                <div className="font-mono-num text-xl font-bold text-[#F58220]">
                  {formatPKR(selectedOrder.totalAmount)}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#A99886]">Status:</span>
                <select
                  value={selectedOrder.status}
                  disabled={!isVerifiedAdminUser || updatingOrderId === selectedOrder.orderId}
                  onChange={(e) =>
                    handleUpdateOrderStatus(selectedOrder.orderId, e.target.value as OrderStatus)
                  }
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#18120F] border border-white/15 text-sm font-semibold text-[#FAF5EE]"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT ADD / EDIT MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="glass-card rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-6 space-y-5 border border-[#F6C177]/25"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-xl font-bold text-[#FAF5EE]">
                {isNewProduct ? 'Add New Frozen Product' : `Edit ${editingProduct.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-[#FAF5EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#EDE5DA]">Product Name</label>
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  maxLength={100}
                  required
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#EDE5DA]">Category</label>
                <select
                  value={editingProduct.categoryId}
                  onChange={(e) => {
                    const cat = categories.find((c) => c.id === e.target.value);
                    setEditingProduct({
                      ...editingProduct,
                      categoryId: e.target.value,
                      categoryName: cat?.name || editingProduct.categoryName,
                    });
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#EDE5DA]">Description</label>
              <textarea
                rows={3}
                value={editingProduct.description}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, description: e.target.value })
                }
                maxLength={600}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
              />
            </div>

            {/* Product Image Upload + URL */}
            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-[#EDE5DA]">Product Image</label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <img
                  src={editingProduct.imageUrl}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-20 h-16 rounded-xl object-cover bg-[#16100D] border border-white/10 shrink-0"
                />
                <div className="flex-1 w-full space-y-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/8 border border-white/15 text-xs font-semibold text-[#FAF5EE] hover:border-[#F58220] cursor-pointer">
                    {imageUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#F58220]" />
                    ) : (
                      <Upload className="w-4 h-4 text-[#F58220]" />
                    )}
                    <span>{imageUploading ? 'Uploading to Firebase Storage...' : 'Upload Image File'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProductImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={editingProduct.imageUrl}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                    }
                    placeholder="Or paste image URL..."
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16100D] border border-white/15 text-xs text-[#FAF5EE]"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Pack Options */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#EDE5DA]">
                  Pack Sizes &amp; Independent PKR Prices
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProduct({
                      ...editingProduct,
                      packOptions: [...editingProduct.packOptions, { label: '', price: 499 }],
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#F58220]/20 border border-[#F58220]/40 text-xs font-semibold text-[#F6C177] cursor-pointer"
                >
                  + Add Pack Size
                </button>
              </div>

              <div className="space-y-2">
                {editingProduct.packOptions.map((opt: PackOption, idx: number) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const updated = [...editingProduct.packOptions];
                        updated[idx] = { ...opt, label: e.target.value };
                        setEditingProduct({ ...editingProduct, packOptions: updated });
                      }}
                      placeholder="e.g. 12 pcs or ½ Kg"
                      className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={opt.price}
                      onChange={(e) => {
                        const updated = [...editingProduct.packOptions];
                        updated[idx] = { ...opt, price: Number(e.target.value) };
                        setEditingProduct({ ...editingProduct, packOptions: updated });
                      }}
                      placeholder="Price PKR"
                      className="w-32 min-h-[42px] px-3 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm font-mono-num text-[#FAF5EE]"
                    />
                    {editingProduct.packOptions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = editingProduct.packOptions.filter((_, i) => i !== idx);
                          setEditingProduct({ ...editingProduct, packOptions: updated });
                        }}
                        className="w-10 h-10 rounded-xl bg-red-950/40 text-red-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Flags */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#16100D] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.inStock}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                  }
                />
                <span>In Stock</span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#16100D] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.featured}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, featured: e.target.checked })
                  }
                />
                <span>Featured</span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#16100D] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.bestSeller}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, bestSeller: e.target.checked })
                  }
                />
                <span>Best Seller</span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#16100D] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.specialOffer}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, specialOffer: e.target.checked })
                  }
                />
                <span>Special Offer</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#EDE5DA]">
                Offer Highlight Label (Optional)
              </label>
              <input
                type="text"
                value={editingProduct.offerLabel}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, offerLabel: e.target.value })
                }
                placeholder="e.g. Chef Signature or Family Pack"
                maxLength={40}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
              />
            </div>

            {productFormError && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-400/30 text-xs text-red-200">
                {productFormError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-white/6 text-sm font-medium text-[#C7B8A6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={productSaving}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {productSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Product</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORY ADD / EDIT MODAL */}
      {editingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setEditingCategory(null)}
        >
          <form
            onSubmit={handleSaveCategory}
            onClick={(e) => e.stopPropagation()}
            className="glass-card rounded-3xl max-w-md w-full p-6 space-y-5 border border-[#F6C177]/25"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-xl font-bold text-[#FAF5EE]">
                {isNewCategory ? 'Add Category' : `Edit ${editingCategory.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-[#FAF5EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#EDE5DA]">Category Name</label>
                <input
                  type="text"
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, name: e.target.value })
                  }
                  maxLength={60}
                  required
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#EDE5DA]">Icon</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setEditingCategory({ ...editingCategory, iconName: icon })}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer ${
                        editingCategory.iconName === icon
                          ? 'bg-[#F58220] border-[#F58220] text-[#0B0908]'
                          : 'bg-[#16100D] border-white/12 text-[#C7B8A6]'
                      }`}
                    >
                      <CategoryIcon iconName={icon} className="w-5 h-5" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#EDE5DA]">Display Order</label>
                <input
                  type="number"
                  min={1}
                  value={editingCategory.sortOrder}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      sortOrder: Number(e.target.value),
                    })
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16100D] border border-white/15 text-sm font-mono-num text-[#FAF5EE]"
                />
              </div>
            </div>

            {categoryFormError && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-400/30 text-xs text-red-200">
                {categoryFormError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-white/6 text-sm font-medium text-[#C7B8A6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={categorySaving}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm cursor-pointer"
              >
                {categorySaving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INLINE DELETE CONFIRMATION MODALS */}
      {confirmDeleteProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-card rounded-3xl max-w-sm w-full p-6 space-y-4 border border-red-400/30">
            <h3 className="font-display text-lg font-bold text-[#FAF5EE]">
              Delete {confirmDeleteProduct.name}?
            </h3>
            <p className="text-xs text-[#C7B8A6] leading-relaxed">
              This removes the product from the storefront catalog. Historical customer orders remain intact.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteProduct(null)}
                className="px-4 py-2 rounded-xl bg-white/6 text-xs font-semibold text-[#FAF5EE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProduct}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-card rounded-3xl max-w-sm w-full p-6 space-y-4 border border-red-400/30">
            <h3 className="font-display text-lg font-bold text-[#FAF5EE]">
              Delete Category &ldquo;{confirmDeleteCategory.name}&rdquo;?
            </h3>
            <p className="text-xs text-[#C7B8A6] leading-relaxed">
              Products assigned to this category can be reassigned anytime in Product Management.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteCategory(null)}
                className="px-4 py-2 rounded-xl bg-white/6 text-xs font-semibold text-[#FAF5EE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
