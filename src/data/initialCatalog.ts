import type { Category, Product } from '../types';

export const BRAND_LOGO_URL = '/assets/aistudio/file_00000000ce4c82108add941d7d1c4194_4e40dffd.png';

export const WHATSAPP_NUMBERS = [
  {
    id: 'primary',
    display: '0307-4769036',
    international: '923074769036',
    label: 'Primary Order Desk',
  },
  {
    id: 'secondary',
    display: '0303-4292794',
    international: '923034292794',
    label: 'Express Cantt Desk',
  },
] as const;

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-fish', name: 'Fish', slug: 'fish', iconName: 'Fish', sortOrder: 1 },
  { id: 'cat-chicken', name: 'Chicken', slug: 'chicken', iconName: 'Drumstick', sortOrder: 2 },
  { id: 'cat-kababs', name: 'Kababs', slug: 'kababs', iconName: 'Flame', sortOrder: 3 },
  { id: 'cat-snacks', name: 'Snacks', slug: 'snacks', iconName: 'UtensilsCrossed', sortOrder: 4 },
  { id: 'cat-specials', name: 'Frozen Specials', slug: 'frozen-specials', iconName: 'Snowflake', sortOrder: 5 },
  { id: 'cat-cookies', name: 'Cookies & Sweets', slug: 'cookies-sweets', iconName: 'Cookie', sortOrder: 6 },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-finger-fish',
    name: 'Finger Fish',
    description:
      'Crisp golden panko-crusted boneless fish fillets seasoned with coastal spices. Flash-frozen to lock in flaky tenderness—fry straight from frozen in minutes.',
    categoryId: 'cat-fish',
    categoryName: 'Fish',
    imageUrl: '/src/assets/images/food_finger_fish_1797593142467.jpg',
    imagePosition: 'center',
    basePrice: 1399,
    defaultPackSize: '½ Kg',
    packOptions: [
      { label: '½ Kg', price: 1399 },
      { label: '1 Kg', price: 2699 },
    ],
    inStock: true,
    featured: true,
    bestSeller: true,
    specialOffer: true,
    offerLabel: 'Chef Signature',
    sortOrder: 1,
  },
  {
    id: 'prod-rohu-fish',
    name: 'Rohu Fish',
    description:
      'Fresh-cut Lahore Rohu steaks marinated in traditional Lahori spices, turmeric, garlic, and ajwain. Ready for pan-frying, baking, or weekend family dastarkhwan.',
    categoryId: 'cat-fish',
    categoryName: 'Fish',
    imageUrl: '/src/assets/images/food_rohu_fish_1797593141628.jpg',
    imagePosition: 'center',
    basePrice: 1350,
    defaultPackSize: '1 Kg',
    packOptions: [
      { label: '1 Kg', price: 1350 },
      { label: '2 Kg', price: 2599 },
    ],
    inStock: true,
    featured: true,
    bestSeller: false,
    specialOffer: false,
    offerLabel: '',
    sortOrder: 2,
  },
  {
    id: 'prod-gola-kabab',
    name: 'Gola Kabab',
    description:
      'Juicy, smoky homemade Gola Kababs crafted with finely minced meat, roasted cumin, and caramelized onions. Rich aroma with melt-in-the-mouth texture.',
    categoryId: 'cat-kababs',
    categoryName: 'Kababs',
    imageUrl: '/src/assets/images/food_kabab_platter_1797593142680.jpg',
    imagePosition: 'center',
    basePrice: 799,
    defaultPackSize: '12 pcs',
    packOptions: [
      { label: '12 pcs', price: 799 },
      { label: '24 pcs', price: 1549 },
    ],
    inStock: true,
    featured: true,
    bestSeller: true,
    specialOffer: true,
    offerLabel: 'Best Value',
    sortOrder: 3,
  },
  {
    id: 'prod-seekh-kabab',
    name: 'Seekh Kabab',
    description:
      'Hand-skewered Lahori Seekh Kababs spiced with fresh green chilies, coriander, and aromatic garam masala. Sear on tawa or air-fry for instant BBQ flavor.',
    categoryId: 'cat-kababs',
    categoryName: 'Kababs',
    imageUrl: '/src/assets/images/food_kabab_platter_1797593142680.jpg',
    imagePosition: 'left',
    basePrice: 720,
    defaultPackSize: '6 pcs',
    packOptions: [
      { label: '6 pcs', price: 720 },
      { label: '12 pcs', price: 1390 },
    ],
    inStock: true,
    featured: false,
    bestSeller: true,
    specialOffer: false,
    offerLabel: '',
    sortOrder: 4,
  },
  {
    id: 'prod-crispy-nuggets',
    name: 'Crispy Nuggets',
    description:
      '100% pure chicken breast nuggets coated in a light, golden crunchy crumb. Zero fillers—ideal for quick tiffin boxes, evening chai, and family platters.',
    categoryId: 'cat-chicken',
    categoryName: 'Chicken',
    imageUrl: '/src/assets/images/food_crispy_chicken_1797593142496.jpg',
    imagePosition: 'left',
    basePrice: 499,
    defaultPackSize: '12 pcs',
    packOptions: [
      { label: '12 pcs', price: 499 },
      { label: '24 pcs', price: 949 },
    ],
    inStock: true,
    featured: true,
    bestSeller: true,
    specialOffer: true,
    offerLabel: 'Family Favorite',
    sortOrder: 5,
  },
  {
    id: 'prod-chicken-patty',
    name: 'Chicken Patty',
    description:
      'Thick, succulent homemade chicken patties seasoned with herbs and black pepper in a crisp golden crust. Perfect for gourmet burgers or protein meals.',
    categoryId: 'cat-chicken',
    categoryName: 'Chicken',
    imageUrl: '/src/assets/images/food_crispy_chicken_1797593142496.jpg',
    imagePosition: 'right',
    basePrice: 499,
    defaultPackSize: '5 pcs',
    packOptions: [
      { label: '5 pcs', price: 499 },
      { label: '10 pcs', price: 949 },
    ],
    inStock: true,
    featured: false,
    bestSeller: false,
    specialOffer: false,
    offerLabel: '',
    sortOrder: 6,
  },
  {
    id: 'prod-pancake-roll',
    name: 'Pancake Roll',
    description:
      'Delicate crepe-style pancake rolls stuffed with spiced shredded chicken, sweet corn, and crisp vegetables. Crispy outside, creamy savory filling inside.',
    categoryId: 'cat-snacks',
    categoryName: 'Snacks',
    imageUrl: '/src/assets/images/food_samosa_rolls_1797593141394.jpg',
    imagePosition: 'right',
    basePrice: 549,
    defaultPackSize: '6 pcs',
    packOptions: [
      { label: '6 pcs', price: 549 },
      { label: '12 pcs', price: 1049 },
    ],
    inStock: true,
    featured: false,
    bestSeller: false,
    specialOffer: true,
    offerLabel: 'Tea-Time Pick',
    sortOrder: 7,
  },
  {
    id: 'prod-shami-kabab',
    name: 'Shami Kabab',
    description:
      'Classic homemade Shami Kababs slow-simmered with tender meat, chana daal, and whole spices. Ideal alongside paratha, pulao, or crisp evening tea.',
    categoryId: 'cat-kababs',
    categoryName: 'Kababs',
    imageUrl: '/src/assets/images/food_kabab_platter_1797593142680.jpg',
    imagePosition: 'right',
    basePrice: 499,
    defaultPackSize: '12 pcs',
    packOptions: [
      { label: '12 pcs', price: 499 },
      { label: '24 pcs', price: 949 },
    ],
    inStock: true,
    featured: false,
    bestSeller: true,
    specialOffer: false,
    offerLabel: '',
    sortOrder: 8,
  },
  {
    id: 'prod-malai-boti-samosa',
    name: 'Malai Boti Samosa',
    description:
      'Flaky golden pastry triangles generously filled with creamy, mildly spiced chicken malai boti. Ready to crisp up in oil or air fryer for guests.',
    categoryId: 'cat-snacks',
    categoryName: 'Snacks',
    imageUrl: '/src/assets/images/food_samosa_rolls_1797593141394.jpg',
    imagePosition: 'left',
    basePrice: 499,
    defaultPackSize: '12 pcs',
    packOptions: [
      { label: '12 pcs', price: 499 },
      { label: '24 pcs', price: 949 },
    ],
    inStock: true,
    featured: true,
    bestSeller: true,
    specialOffer: true,
    offerLabel: 'Homemade Hit',
    sortOrder: 9,
  },
  {
    id: 'prod-crispy-sweet-cookies',
    name: 'Crispy Sweet Cookies',
    description:
      'Artisanal homemade sweet butter cookies finished with a ruby cherry center. Crisp, buttery, and nostalgic—crafted fresh in small batches.',
    categoryId: 'cat-cookies',
    categoryName: 'Cookies & Sweets',
    imageUrl: '/assets/images/food_sweet_cookies_1797593142726.jpg',
    imagePosition: 'center',
    basePrice: 499,
    defaultPackSize: '12 pcs',
    packOptions: [
      { label: '12 pcs', price: 499 },
      { label: '24 pcs', price: 949 },
    ],
    inStock: true,
    featured: true,
    bestSeller: false,
    specialOffer: false,
    offerLabel: '',
    sortOrder: 10,
  },
];

export function resolveProductImageUrl(url: string): string {
  // Generated images live at /src/assets/images/... in dev and copied to dist/src/assets/images/... in build
  if (url.startsWith('/assets/images/')) {
    return `/src${url}`;
  }
  return url;
}
