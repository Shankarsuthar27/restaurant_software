import type {
  AddonGroup,
  AdvanceOrder,
  AggregatorChannel,
  Announcement,
  Customer,
  DiningTable,
  DiscountRule,
  FloorArea,
  KotTicket,
  MenuHead,
  MenuItem,
  Order,
  PropertySettings,
  StaffUser,
  TaxRule,
  TableReservation,
  InventoryItem,
  DayClose,
} from '../types';
import { addDaysISO, todayISO } from '../utils/format';

export interface HospitalityState {
  property: PropertySettings;
  staff: StaffUser[];
  floorAreas: FloorArea[];
  tables: DiningTable[];
  menuHeads: MenuHead[];
  onlineMenuHeads: MenuHead[];
  taxRules: TaxRule[];
  addonGroups: AddonGroup[];
  menuItems: MenuItem[];
  discounts: DiscountRule[];
  customers: Customer[];
  orders: Order[];
  kots: KotTicket[];
  advanceOrders: AdvanceOrder[];
  aggregators: AggregatorChannel[];
  tableReservations: TableReservation[];
  inventory: InventoryItem[];
  dayCloses: DayClose[];
  announcements: Announcement[];
  billCounter: number;
  kotCounter: number;
}

export function createSeedState(): HospitalityState {
  const today = todayISO();
  const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

  const property: PropertySettings = {
    name: 'Nivasa Restaurant',
    tagline: 'Restaurant & Dining',
    address: '42 Residency Road, Civil Lines, Jaipur, RJ 302006',
    phone: '+91 98290 44120',
    gstin: '08AABCS1429B1Z5',
    fssaiNo: '12224027001845',
    currency: 'INR',
    invoicePrefix: 'SC',
    whatsappConnected: true,
    whatsappNumber: '+91 98290 44120',
    planName: 'Restaurant Pro',
    planExpiry: '31-12-2027',
  };

  const staff: StaffUser[] = [
    { id: 'st-1', username: 'manager@1', password: '123', fullName: 'Aarav Mehta', role: 'manager', pinCode: '1234', isActive: true },
    { id: 'st-2', username: 'cashier@1', password: '123', fullName: 'Priya Sharma', role: 'cashier', pinCode: '2345', isActive: true },
    { id: 'st-3', username: 'host@1', password: '123', fullName: 'Rohan Verma', role: 'host', pinCode: '3456', isActive: true },
    { id: 'st-5', username: 'captain@1', password: '123', fullName: 'Vikram Singh', role: 'captain', pinCode: '5678', isActive: true },
    { id: 'st-6', username: 'rider@1', password: '123', fullName: 'Karan Patel', role: 'delivery_boy', pinCode: '6789', isActive: true },
  ];

  const floorAreas: FloorArea[] = [
    { id: 'area-dine', name: 'Dine In', sortOrder: 1 },
    { id: 'area-roof', name: 'RoofTop', sortOrder: 2 },
    { id: 'area-first-floor', name: 'First Floor', sortOrder: 3 },
    { id: 'area-ac', name: 'AC', sortOrder: 4 },
    { id: 'area-office', name: 'Office Space', sortOrder: 5 },
  ];

  const tables: DiningTable[] = [
    ...Array.from({ length: 24 }, (_, index) => {
      const number = index + 1;
      const status: DiningTable['status'] =
        [2, 7, 16, 22].includes(number) ? 'pending_tender' : [4, 6, 11, 13, 19].includes(number) ? 'running' : 'available';
      return {
        id: `tb-${number}`,
        areaId: 'area-dine',
        tableName: `T${number}`,
        pax: number % 5 === 0 ? 6 : number % 3 === 0 ? 2 : 4,
        description: number % 4 === 0 ? 'Family table' : number % 3 === 0 ? 'Couple table' : 'Main dining',
        status,
        isActive: true,
      };
    }),
    ...[
      ['area-roof', 'RT', 8],
      ['area-first-floor', 'F', 8],
      ['area-ac', 'AC', 8],
      ['area-office', 'O', 6],
    ].flatMap(([areaId, prefix, count]) =>
      Array.from({ length: count as number }, (_, index) => ({
        id: `tb-${String(areaId).replace('area-', '')}-${index + 1}`,
        areaId: areaId as string,
        tableName: `${prefix}${index + 1}`,
        pax: 4,
        description: `${prefix} service table`,
        status: (index === 1 ? 'running' : index === 4 ? 'pending_tender' : 'available') as DiningTable['status'],
        isActive: true,
      }))
    ),
  ];

  const taxRules: TaxRule[] = [
    { id: 'tax-gst5', name: 'GST@5', totalRatePct: 5, components: [{ name: 'CGST@2.5', rate: 2.5 }, { name: 'SGST@2.5', rate: 2.5 }], isActive: true },
    { id: 'tax-gst12', name: 'GST@12', totalRatePct: 12, components: [{ name: 'CGST@6', rate: 6 }, { name: 'SGST@6', rate: 6 }], isActive: true },
    { id: 'tax-gst18', name: 'GST@18', totalRatePct: 18, components: [{ name: 'CGST@9', rate: 9 }, { name: 'SGST@9', rate: 9 }], isActive: true },
    { id: 'tax-vat5', name: 'VAT@5', totalRatePct: 5, components: [{ name: 'VAT@5', rate: 5 }], isActive: true },
    { id: 'tax-none', name: 'NON_GST', totalRatePct: 0, components: [], isActive: true },
  ];

  const addonGroups: AddonGroup[] = [
    {
      id: 'ag-cheese',
      name: 'Extra Toppings & Sides',
      minSelect: 0,
      maxSelect: 3,
      options: [
        { id: 'ao-1', name: 'Extra Cheese', price: 45, isAvailable: true },
        { id: 'ao-2', name: 'Roasted Garlic Dip', price: 30, isAvailable: true },
        { id: 'ao-3', name: 'Jalapenos & Olives', price: 35, isAvailable: true },
        { id: 'ao-4', name: 'Extra Butter', price: 25, isAvailable: true },
      ],
    },
    {
      id: 'ag-spice',
      name: 'Prep Preferences',
      minSelect: 0,
      maxSelect: 2,
      options: [
        { id: 'ao-5', name: 'Less Spicy', price: 0, isAvailable: true },
        { id: 'ao-6', name: 'Jain (No Onion/Garlic)', price: 0, isAvailable: true },
        { id: 'ao-7', name: 'Extra Ghee Tadka', price: 40, isAvailable: true },
      ],
    },
  ];

  const menuHeads: MenuHead[] = [
    { id: 'cat-starters', name: 'Starters & Tandoor', sortOrder: 1, isActive: true },
    { id: 'cat-mains', name: 'Indian Curries', sortOrder: 2, isActive: true },
    { id: 'cat-breads', name: 'Breads & Naan', sortOrder: 3, isActive: true },
    { id: 'cat-biryani', name: 'Biryani & Rice', sortOrder: 4, isActive: true },
    { id: 'cat-pasta', name: 'Pasta & Continental', sortOrder: 5, isActive: true },
    { id: 'cat-dosa', name: 'South Indian', sortOrder: 6, isActive: true },
    { id: 'cat-chinese', name: 'Wok & Chinese', sortOrder: 7, isActive: true },
    { id: 'cat-beverages', name: 'Beverages', sortOrder: 8, isActive: true },
    { id: 'cat-desserts', name: 'Desserts', sortOrder: 9, isActive: true },
  ];

  const menuItems: MenuItem[] = [
    { id: 'mi-1', menuHeadId: 'cat-starters', itemName: 'Paneer Tikka Angara', itemCode: '101', hsnCode: '996331', pricePos: 295, priceOnline: 325, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Char-grilled cottage cheese with smoked spices', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, addonGroupIds: ['ag-spice'] },
    { id: 'mi-2', menuHeadId: 'cat-starters', itemName: 'Hara Bhara Kebab', itemCode: '102', hsnCode: '996331', pricePos: 240, priceOnline: 265, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Spinach and green pea patties', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-3', menuHeadId: 'cat-starters', itemName: 'Tandoori Chicken', itemCode: '103', hsnCode: '996331', pricePos: 0, priceOnline: 0, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'non_veg', description: 'Classic clay-oven roasted spiced chicken', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, variations: [{ id: 'v-tc-h', name: 'Half (4 pcs)', pricePos: 340, priceOnline: 370, isDefault: true }, { id: 'v-tc-f', name: 'Full (8 pcs)', pricePos: 620, priceOnline: 670 }], addonGroupIds: ['ag-spice'] },
    { id: 'mi-4', menuHeadId: 'cat-starters', itemName: 'Crispy Corn Salt & Pepper', itemCode: '104', hsnCode: '996331', pricePos: 215, priceOnline: 235, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Wok-tossed sweet corn kernels', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-5', menuHeadId: 'cat-mains', itemName: 'Dal Makhani', itemCode: '201', hsnCode: '996331', pricePos: 0, priceOnline: 0, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Slow-simmered overnight black lentils', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, variations: [{ id: 'v-dm-h', name: 'Half', pricePos: 195, priceOnline: 215, isDefault: true }, { id: 'v-dm-f', name: 'Full', pricePos: 320, priceOnline: 350 }], addonGroupIds: ['ag-spice'] },
    { id: 'mi-6', menuHeadId: 'cat-mains', itemName: 'Paneer Lababdar', itemCode: '202', hsnCode: '996331', pricePos: 345, priceOnline: 375, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Rich tomato-cashew gravy with paneer cubes', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, addonGroupIds: ['ag-spice'] },
    { id: 'mi-7', menuHeadId: 'cat-mains', itemName: 'Butter Chicken', itemCode: '203', hsnCode: '996331', pricePos: 0, priceOnline: 0, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'non_veg', description: 'Silky makhani gravy with char-grilled chicken tikka', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, variations: [{ id: 'v-bc-h', name: 'Half', pricePos: 320, priceOnline: 350, isDefault: true }, { id: 'v-bc-f', name: 'Full', pricePos: 540, priceOnline: 590 }] },
    { id: 'mi-8', menuHeadId: 'cat-mains', itemName: 'Rajasthani Laal Maas', itemCode: '204', hsnCode: '996331', pricePos: 560, priceOnline: 610, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'non_veg', description: 'Signature Mathania chilli mutton curry', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-9', menuHeadId: 'cat-breads', itemName: 'Butter Naan', itemCode: '301', hsnCode: '996331', pricePos: 75, priceOnline: 85, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Leavened tandoor flatbread brushed with butter', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-10', menuHeadId: 'cat-breads', itemName: 'Garlic Naan', itemCode: '302', hsnCode: '996331', pricePos: 95, priceOnline: 105, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Topped with roasted garlic and coriander', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-11', menuHeadId: 'cat-breads', itemName: 'Tandoori Roti', itemCode: '303', hsnCode: '996331', pricePos: 45, priceOnline: 50, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Whole wheat clay-oven roti', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-12', menuHeadId: 'cat-biryani', itemName: 'Subz Dum Biryani', itemCode: '401', hsnCode: '996331', pricePos: 310, priceOnline: 340, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Aromatic basmati rice sealed with saffron & vegetables', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-13', menuHeadId: 'cat-biryani', itemName: 'Hyderabadi Chicken Biryani', itemCode: '402', hsnCode: '996331', pricePos: 390, priceOnline: 420, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'non_veg', description: 'Served with burhani raita', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-14', menuHeadId: 'cat-biryani', itemName: 'Jeera Rice', itemCode: '403', hsnCode: '996331', pricePos: 180, priceOnline: 195, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Cumin tempered basmati rice', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-15', menuHeadId: 'cat-pasta', itemName: 'Creamy Alfredo Penne', itemCode: '501', hsnCode: '996331', pricePos: 0, priceOnline: 0, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Parmesan cream sauce with exotic veggies', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true, variations: [{ id: 'v-ap-h', name: 'Half', pricePos: 199, priceOnline: 219, isDefault: true }, { id: 'v-ap-f', name: 'Full', pricePos: 319, priceOnline: 349 }], addonGroupIds: ['ag-cheese'] },
    { id: 'mi-16', menuHeadId: 'cat-pasta', itemName: 'Penne Arrabbiata', itemCode: '502', hsnCode: '996331', pricePos: 269, priceOnline: 299, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Spicy herb-infused tomato basil sauce', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true, addonGroupIds: ['ag-cheese'] },
    { id: 'mi-17', menuHeadId: 'cat-pasta', itemName: 'Grilled Club Sandwich', itemCode: '503', hsnCode: '996331', pricePos: 225, priceOnline: 245, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Triple-decker toasted sandwich with fries', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true, addonGroupIds: ['ag-cheese'] },

    { id: 'mi-18', menuHeadId: 'cat-dosa', itemName: 'Mysore Masala Dosa', itemCode: '601', hsnCode: '996331', pricePos: 210, priceOnline: 230, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Crisp crepe with spiced potato & coconut chutney', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-19', menuHeadId: 'cat-dosa', itemName: 'Filter Coffee', itemCode: '602', hsnCode: '996331', pricePos: 95, priceOnline: 105, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Traditional frothy brass-tumbler coffee', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-20', menuHeadId: 'cat-chinese', itemName: 'Veg Hakka Noodles', itemCode: '701', hsnCode: '996331', pricePos: 230, priceOnline: 255, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Street-style wok tossed noodles', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-21', menuHeadId: 'cat-chinese', itemName: 'Chilli Paneer Dry', itemCode: '702', hsnCode: '996331', pricePos: 285, priceOnline: 310, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Bell peppers, scallions & soy garlic glaze', isPopular: false, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-22', menuHeadId: 'cat-beverages', itemName: 'Fresh Lime Soda', itemCode: '801', hsnCode: '996331', pricePos: 110, priceOnline: 120, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Sweet, salted or mixed', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-23', menuHeadId: 'cat-beverages', itemName: 'Cold Coffee with Ice Cream', itemCode: '802', hsnCode: '996331', pricePos: 175, priceOnline: 190, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Rich espresso shake topped with vanilla scoop', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },

    { id: 'mi-24', menuHeadId: 'cat-desserts', itemName: 'Hot Gulab Jamun (2 pcs)', itemCode: '901', hsnCode: '996331', pricePos: 130, priceOnline: 145, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'veg', description: 'Warm khoya dumplings in cardamom syrup', isPopular: true, ignoreSellingReport: false, inStock: true, isActive: true },
    { id: 'mi-25', menuHeadId: 'cat-desserts', itemName: 'Sizzling Brownie', itemCode: '902', hsnCode: '996331', pricePos: 245, priceOnline: 265, taxRuleId: 'tax-gst5', taxType: 'exclusive', itemType: 'egg', description: 'Walnut fudge brownie with hot chocolate sauce', isPopular: false, ignoreSellingReport: false, inStock: false, disabledFrom: today, disabledUntil: addDaysISO(today, 1), isActive: true },
  ];

  const foodImages: Record<string, string> = {
    'cat-starters': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=82',
    'cat-mains': 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=82',
    'cat-breads': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=82',
    'cat-biryani': 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=600&q=82',
    'cat-pasta': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=82',
    'cat-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5cf19b2?auto=format&fit=crop&w=600&q=82',
    'cat-chinese': 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=82',
    'cat-beverages': 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=82',
    'cat-desserts': 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=600&q=82',
  };
  menuItems.forEach((item) => {
    item.imageUrl = foodImages[item.menuHeadId];
  });

  const discounts: DiscountRule[] = [
    { id: 'disc-1', code: 'WELCOME10', name: 'Welcome 10% Off', discountType: 'pct', value: 10, channel: 'all', scope: 'all', isActive: true },
    { id: 'disc-2', code: 'FESTIVE20', name: 'Festive 20% Off', discountType: 'pct', value: 20, channel: 'pos', scope: 'all', isActive: true },
    { id: 'disc-3', code: 'FLAT150', name: 'Flat ₹150 Off', discountType: 'fixed', value: 150, channel: 'pos', scope: 'all', isActive: true },
    { id: 'disc-4', code: 'INHOUSE15', name: 'In-House Guest 15%', discountType: 'pct', value: 15, channel: 'pos', scope: 'all', isActive: true },
  ];

  const customers: Customer[] = [
    { id: 'cust-1', mobile: '9829011223', name: 'Ananya Kapoor', email: 'ananya.k@example.com', address: 'C-Scheme, Jaipur', gstNo: '08AAACA1234F1Z2', birthDate: today, anniversaryDate: '2021-12-10', gender: 'female', vipFlag: true, isBlacklisted: false, preferences: 'Jain meals', loyaltyPoints: 420 },
    { id: 'cust-2', mobile: '9811122334', name: 'Siddharth Nair', email: 'siddharth.nair@example.com', address: 'Indiranagar, Bengaluru', gstNo: '29AABCN5678K1Z9', birthDate: '1989-07-14', anniversaryDate: '', gender: 'male', vipFlag: false, isBlacklisted: false, preferences: 'Filter coffee', loyaltyPoints: 185 },
    { id: 'cust-3', mobile: '9987654321', name: 'Meera & Dev Joshi', email: 'dev.joshi@example.com', address: 'Bandra West, Mumbai', gstNo: '', birthDate: '1992-03-22', anniversaryDate: today, gender: 'male', vipFlag: true, isBlacklisted: false, preferences: 'Quiet table', loyaltyPoints: 610 },
    { id: 'cust-4', mobile: '9765432109', name: 'Raghavendra Rao', email: 'raghav.rao@example.com', address: 'Jubilee Hills, Hyderabad', gstNo: '36AAACR9012M1Z1', birthDate: '1984-09-05', anniversaryDate: '', gender: 'male', vipFlag: false, isBlacklisted: false, preferences: 'Corporate GST invoice required', loyaltyPoints: 95 },
    { id: 'cust-5', mobile: '9123456780', name: 'Saurav Bansal', email: 'saurav.b@example.com', address: 'Malviya Nagar, Jaipur', gstNo: '', birthDate: '1995-01-19', anniversaryDate: '', gender: 'male', vipFlag: false, isBlacklisted: false, preferences: 'Local regular diner', loyaltyPoints: 250 },
  ];

  // Live restaurant orders
  const orders: Order[] = [
    {
      id: 'ord-101',
      billNo: 'SC-741',
      orderType: 'dine_in',
      tableId: 'tb-2',
      tableLabel: 'T2',
      customerId: 'cust-5',
      customerName: 'Saurav Bansal',
      customerPhone: '9123456780',
      waiterName: 'Vikram Singh',
      pax: 3,
      billComment: '',
      status: 'pending_tender',
      items: [
        { id: 'oi-3', menuItemId: 'mi-1', itemName: 'Paneer Tikka Angara', addons: [], qty: 1, unitPrice: 295, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-2', status: 'kot' },
        { id: 'oi-4', menuItemId: 'mi-5', itemName: 'Dal Makhani', variationName: 'Half', addons: [], qty: 1, unitPrice: 195, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-2', status: 'kot' },
        { id: 'oi-5', menuItemId: 'mi-10', itemName: 'Garlic Naan', addons: [], qty: 2, unitPrice: 95, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-2', status: 'kot' },
      ],
      discountType: 'fixed',
      discountValue: 0,
      discountAmount: 0,
      serviceChargePct: 0,
      serviceChargeAmount: 0,
      deliveryCharge: 0,
      containerCharge: 0,
      waiterTip: 0,
      taxRemoved: false,
      loyaltyRedeemedPts: 0,
      loyaltyRedeemedAmount: 0,
      earnedPoints: 7,
      subTotal: 680,
      taxAmount: 34,
      cgstAmount: 17,
      sgstAmount: 17,
      roundOff: 0,
      total: 714,
      paidAmount: 0,
      creditDue: 0,
      cashReturn: 0,
      payments: [],
      ebillSent: false,
      createdAt: minsAgo(48),
      createdBy: 'Priya Sharma',
    },
    {
      id: 'ord-102',
      orderType: 'dine_in',
      tableId: 'tb-4',
      tableLabel: 'T4',
      customerName: 'Walk-in Guest',
      waiterName: 'Vikram Singh',
      pax: 4,
      billComment: 'Serve starters first',
      status: 'running',
      items: [
        { id: 'oi-6', menuItemId: 'mi-3', itemName: 'Tandoori Chicken', variationName: 'Half (4 pcs)', addons: [], qty: 1, unitPrice: 340, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-3', status: 'kot' },
        { id: 'oi-7', menuItemId: 'mi-13', itemName: 'Hyderabadi Chicken Biryani', addons: [], qty: 1, unitPrice: 390, taxRatePct: 5, taxType: 'exclusive', comment: 'Extra raita', kotId: 'kot-3', status: 'kot' },
      ],
      discountType: 'fixed',
      discountValue: 0,
      discountAmount: 0,
      serviceChargePct: 0,
      serviceChargeAmount: 0,
      deliveryCharge: 0,
      containerCharge: 0,
      waiterTip: 0,
      taxRemoved: false,
      loyaltyRedeemedPts: 0,
      loyaltyRedeemedAmount: 0,
      earnedPoints: 0,
      subTotal: 730,
      taxAmount: 36.5,
      cgstAmount: 18.25,
      sgstAmount: 18.25,
      roundOff: -0.5,
      total: 766,
      paidAmount: 0,
      creditDue: 0,
      cashReturn: 0,
      payments: [],
      ebillSent: false,
      createdAt: minsAgo(24),
      createdBy: 'Vikram Singh',
    },
    {
      id: 'ord-103',
      orderType: 'dine_in',
      tableId: 'tb-6',
      tableLabel: 'T6',
      customerName: 'Neha Verma',
      waiterName: 'Vikram Singh',
      pax: 2,
      billComment: '',
      status: 'running',
      items: [
        { id: 'oi-8', menuItemId: 'mi-15', itemName: 'Creamy Alfredo Penne', variationName: 'Half', addons: [{ name: 'Extra Cheese', price: 45 }], qty: 1, unitPrice: 199, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-4', status: 'kot' },
        { id: 'oi-9', menuItemId: 'mi-23', itemName: 'Cold Coffee with Ice Cream', addons: [], qty: 2, unitPrice: 175, taxRatePct: 5, taxType: 'exclusive', comment: '', kotId: 'kot-4', status: 'kot' },
      ],
      discountType: 'fixed',
      discountValue: 0,
      discountAmount: 0,
      serviceChargePct: 0,
      serviceChargeAmount: 0,
      deliveryCharge: 0,
      containerCharge: 0,
      waiterTip: 0,
      taxRemoved: false,
      loyaltyRedeemedPts: 0,
      loyaltyRedeemedAmount: 0,
      earnedPoints: 0,
      subTotal: 594,
      taxAmount: 29.7,
      cgstAmount: 14.85,
      sgstAmount: 14.85,
      roundOff: 0.3,
      total: 624,
      paidAmount: 0,
      creditDue: 0,
      cashReturn: 0,
      payments: [],
      ebillSent: false,
      createdAt: minsAgo(14),
      createdBy: 'Priya Sharma',
    },
    {
      id: 'ord-105',
      billNo: 'SC-739',
      orderType: 'self_service',
      tableLabel: 'Counter #12',
      customerName: 'Walk-in',
      pax: 1,
      billComment: '',
      status: 'complete',
      items: [
        { id: 'oi-12', menuItemId: 'mi-20', itemName: 'Veg Hakka Noodles', addons: [], qty: 2, unitPrice: 230, taxRatePct: 5, taxType: 'exclusive', comment: '', status: 'kot' },
        { id: 'oi-13', menuItemId: 'mi-21', itemName: 'Chilli Paneer Dry', addons: [], qty: 1, unitPrice: 285, taxRatePct: 5, taxType: 'exclusive', comment: '', status: 'kot' },
      ],
      discountType: 'fixed',
      discountValue: 0,
      discountAmount: 0,
      serviceChargePct: 0,
      serviceChargeAmount: 0,
      deliveryCharge: 0,
      containerCharge: 30,
      waiterTip: 0,
      taxRemoved: false,
      loyaltyRedeemedPts: 0,
      loyaltyRedeemedAmount: 0,
      earnedPoints: 8,
      subTotal: 745,
      taxAmount: 37.25,
      cgstAmount: 18.63,
      sgstAmount: 18.62,
      roundOff: -0.25,
      total: 812,
      paidAmount: 812,
      creditDue: 0,
      cashReturn: 0,
      payments: [{ id: 'pay-2', method: 'upi', amount: 812, txnNumber: 'UPI41982210', paidAt: minsAgo(150) }],
      ebillSent: true,
      createdAt: minsAgo(160),
      settledAt: minsAgo(150),
      createdBy: 'Priya Sharma',
    },
  ];

  const kots: KotTicket[] = [
    {
      id: 'kot-3',
      kotNo: 'KOT-312',
      orderId: 'ord-102',
      orderType: 'dine_in',
      tableLabel: 'T4',
      customerName: 'Walk-in Guest',
      isNcKot: false,
      status: 'preparing',
      items: [
        { itemName: 'Tandoori Chicken', variationName: 'Half (4 pcs)', addons: [], qty: 1, comment: '' },
        { itemName: 'Hyderabadi Chicken Biryani', addons: [], qty: 1, comment: 'Extra raita' },
      ],
      createdAt: minsAgo(24),
      createdBy: 'Vikram Singh',
    },
    {
      id: 'kot-4',
      kotNo: 'KOT-313',
      orderId: 'ord-103',
      orderType: 'dine_in',
      tableLabel: 'T6',
      customerName: 'Neha Verma',
      isNcKot: false,
      status: 'running',
      items: [
        { itemName: 'Creamy Alfredo Penne', variationName: 'Half', addons: ['Extra Cheese'], qty: 1, comment: '' },
        { itemName: 'Cold Coffee with Ice Cream', addons: [], qty: 2, comment: '' },
      ],
      createdAt: minsAgo(14),
      createdBy: 'Priya Sharma',
    },
    {
      id: 'kot-2',
      kotNo: 'KOT-311',
      orderId: 'ord-101',
      orderType: 'dine_in',
      tableLabel: 'T2',
      customerName: 'Saurav Bansal',
      customerPhone: '9123456780',
      isNcKot: false,
      status: 'pending_for_bill',
      items: [
        { itemName: 'Paneer Tikka Angara', addons: [], qty: 1, comment: '' },
        { itemName: 'Dal Makhani', variationName: 'Half', addons: [], qty: 1, comment: '' },
        { itemName: 'Garlic Naan', addons: [], qty: 2, comment: '' },
      ],
      createdAt: minsAgo(48),
      createdBy: 'Priya Sharma',
    },
  ];

  const advanceOrders: AdvanceOrder[] = [
    {
      id: 'adv-1',
      orderNo: 'ADV-201',
      orderType: 'catering',
      orderDate: today,
      deliveryDate: addDaysISO(today, 2),
      deliveryTime: '19:30',
      customerName: 'Dr. Kavita Choudhary',
      phone: '9829077889',
      username: 'manager@1',
      status: 'scheduled',
      advancePaid: 5000,
      netAmount: 18500,
      notes: '35 pax dinner buffet — Veg Rajasthani menu',
    },
    {
      id: 'adv-2',
      orderNo: 'ADV-202',
      orderType: 'take_away',
      orderDate: today,
      deliveryDate: addDaysISO(today, 1),
      deliveryTime: '13:00',
      customerName: 'Apex Tech Solutions',
      phone: '9810023456',
      username: 'cashier@1',
      status: 'preparing',
      advancePaid: 2000,
      netAmount: 6400,
      notes: '20 executive lunch thali boxes',
    },
  ];

  const aggregators: AggregatorChannel[] = [
    { id: 'agg-1', name: 'Food Aggregator A (Delivery)', isOnline: true, lastToggledAt: minsAgo(180) },
    { id: 'agg-2', name: 'Food Aggregator B (Delivery)', isOnline: true, lastToggledAt: minsAgo(180) },
    { id: 'agg-3', name: 'Direct QR & Web Ordering', isOnline: true, lastToggledAt: minsAgo(180) },
  ];

  return {
    property,
    staff,
    floorAreas,
    tables,
    menuHeads,
    onlineMenuHeads: [],
    taxRules,
    addonGroups,
    menuItems,
    discounts,
    customers,
    orders,
    kots,
    advanceOrders,
    aggregators,
    tableReservations: [],
    inventory: [],
    dayCloses: [],
    announcements: [],
    billCounter: 742,
    kotCounter: 315,
  };
}

export function createBlankState(propertyOverrides: Partial<PropertySettings> = {}): HospitalityState {
  return {
    property: {
      name: propertyOverrides.name || 'New Restaurant',
      tagline: propertyOverrides.tagline || 'Restaurant Operations',
      address: propertyOverrides.address || '',
      phone: propertyOverrides.phone || '',
      gstin: propertyOverrides.gstin || '',
      fssaiNo: propertyOverrides.fssaiNo || '',
      currency: 'INR',
      invoicePrefix: propertyOverrides.invoicePrefix || 'INV',
      whatsappConnected: false,
      whatsappNumber: '',
      planName: propertyOverrides.planName || 'PRO',
      planExpiry: propertyOverrides.planExpiry || '2027-12-31',
    },
    staff: [],
    floorAreas: [],
    tables: [],
    menuHeads: [],
    onlineMenuHeads: [],
    taxRules: [
      { id: 'tax-gst5', name: 'GST@5', totalRatePct: 5, components: [{ name: 'CGST@2.5', rate: 2.5 }, { name: 'SGST@2.5', rate: 2.5 }], isActive: true },
      { id: 'tax-gst12', name: 'GST@12', totalRatePct: 12, components: [{ name: 'CGST@6', rate: 6 }, { name: 'SGST@6', rate: 6 }], isActive: true },
      { id: 'tax-gst18', name: 'GST@18', totalRatePct: 18, components: [{ name: 'CGST@9', rate: 9 }, { name: 'SGST@9', rate: 9 }], isActive: true },
      { id: 'tax-none', name: 'NON_GST', totalRatePct: 0, components: [], isActive: true },
    ],
    addonGroups: [],
    menuItems: [],
    discounts: [],
    customers: [],
    orders: [],
    kots: [],
    advanceOrders: [],
    aggregators: [],
    tableReservations: [],
    inventory: [],
    dayCloses: [],
    announcements: [],
    billCounter: 1,
    kotCounter: 1,
  };
}

