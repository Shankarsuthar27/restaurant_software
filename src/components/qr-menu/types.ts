export interface QrMenuItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  price: number;
  dietType: 'veg' | 'non_veg' | 'egg' | 'other';
  description: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  prepTime: string;
  calories: string;
  macros: string;
  isBestseller?: boolean;
}

export interface QrCartEntry {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  notes: string;
  dietType: QrMenuItem['dietType'];
  imageUrl: string;
}

export interface QrCategory {
  id: string;
  name: string;
}

const FALLBACK_FOOD_IMAGES: Record<string, string> = {
  veg: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
  non_veg: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
  egg: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
  other: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
};

export function resolveFoodImage(url: string | undefined, dietType: QrMenuItem['dietType']): string {
  if (url && url.trim().length > 0) return url;
  return FALLBACK_FOOD_IMAGES[dietType] || FALLBACK_FOOD_IMAGES.other;
}

export const SAMPLE_QR_MENU: QrMenuItem[] = [
  {
    id: 'sample-1',
    name: 'Paneer Tikka Angara',
    categoryId: 'cat-starters',
    categoryName: 'Starters & Tandoor',
    price: 295,
    dietType: 'veg',
    description: 'Char-grilled cottage cheese marinated in smoky Kashmiri chilli and hung curd.',
    imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
    rating: 4.8,
    reviewCount: 46,
    prepTime: '15 min',
    calories: '320 Kcal',
    macros: 'Protein-22gm, Carbs-14gm, Fats-18gm',
    isBestseller: true,
  },
  {
    id: 'sample-2',
    name: 'Creamy Alfredo Penne',
    categoryId: 'cat-pasta',
    categoryName: 'Pasta & Continental',
    price: 249,
    dietType: 'veg',
    description: 'Rich parmesan garlic cream sauce tossed with exotic bell peppers and olives.',
    imageUrl: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=600&q=80',
    rating: 4.6,
    reviewCount: 38,
    prepTime: '12 min',
    calories: '440 Kcal',
    macros: 'Protein-14gm, Carbs-48gm, Fats-20gm',
    isBestseller: true,
  },
  {
    id: 'sample-3',
    name: 'Hyderabadi Chicken Biryani',
    categoryId: 'cat-biryani',
    categoryName: 'Biryani & Rice',
    price: 390,
    dietType: 'non_veg',
    description: 'Slow-cooked dum basmati rice layered with saffron and spiced chicken, served with raita.',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    rating: 4.9,
    reviewCount: 84,
    prepTime: '18 min',
    calories: '540 Kcal',
    macros: 'Protein-34gm, Carbs-56gm, Fats-18gm',
    isBestseller: true,
  },
  {
    id: 'sample-4',
    name: 'Crispy Corn Salt & Pepper',
    categoryId: 'cat-starters',
    categoryName: 'Starters & Tandoor',
    price: 215,
    dietType: 'veg',
    description: 'Wok-tossed golden sweet corn kernels with scallions, crushed pepper, and chillies.',
    imageUrl: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80',
    rating: 4.5,
    reviewCount: 30,
    prepTime: '10 min',
    calories: '260 Kcal',
    macros: 'Protein-7gm, Carbs-36gm, Fats-9gm',
    isBestseller: false,
  },
];
