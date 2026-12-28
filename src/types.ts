export type Language = 'hi' | 'en';

export type TabRoute =
  | 'dashboard'
  | 'sales'
  | 'stock'
  | 'products'
  | 'purchases'
  | 'customers'
  | 'payments'
  | 'expenses'
  | 'pnl'
  | 'reports'
  | 'settings';

export type ProductType =
  | 'HDPE'
  | 'Silpaulin'
  | 'PVC'
  | 'Canvas'
  | 'TruckCover'
  | 'Agri'
  | 'Other';

export interface Product {
  id: string;
  name: string;
  brand: string;
  type: ProductType;
  size: string;
  color: string;
  gsm: string;
  purchasePrice: number;
  sellingPrice: number;
  openingStock: number;
  lowStockAlert: number;
  unit: string;
  createdAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
  costPrice: number; // snapshot at time of sale for accurate COGS & Gross Profit
  discount: number; // total discount on this line item
  lineTotal: number;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  items: SaleItem[];
  subtotal: number;
  billDiscount: number;
  totalAmount: number;
  cashPaid: number;
  upiPaid: number;
  creditAmount: number; // remaining udhaar on this bill
  notes: string;
}

export interface Purchase {
  id: string;
  billNo: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  supplierName: string;
  supplierMobile: string;
  productId: string;
  productName: string;
  qty: number;
  purchasePrice: number;
  totalAmount: number;
  cashPaid: number;
  upiPaid: number;
  creditAmount: number;
  notes: string;
}

export type StockReturnType = 'sales_return' | 'purchase_return';

export interface StockReturn {
  id: string;
  type: StockReturnType;
  date: string; // YYYY-MM-DD
  createdAt: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  totalAmount: number;
  partyName: string;
  reason: string;
}

export type ExpenseCategory =
  | 'rent'
  | 'wages'
  | 'transport'
  | 'electricity'
  | 'packaging'
  | 'other';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  paymentMode: 'cash' | 'upi';
  notes: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  address: string;
  openingUdhaar: number;
  notes: string;
  createdAt: string;
}

export interface CustomerPayment {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  customerId: string;
  customerName: string;
  cashAmount: number;
  upiAmount: number;
  totalAmount: number;
  notes: string;
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  mobile: string;
  address: string;
  upiId: string;
  gstNumber: string;
  invoiceFooter: string;
  language: Language;
  securityEnabled: boolean;
  passwordHash: string;
  autoBackupEnabled: boolean;
  lastBackupAt: string | null;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  reason: string;
  summary: {
    products: number;
    sales: number;
    purchases: number;
    customers: number;
    expenses: number;
  };
  data: BusinessData;
}

export interface BusinessData {
  products: Product[];
  sales: Sale[];
  purchases: Purchase[];
  stockReturns: StockReturn[];
  expenses: Expense[];
  customers: Customer[];
  customerPayments: CustomerPayment[];
  settings: ShopSettings;
}

export interface ProductStockSummary {
  product: Product;
  openingStock: number;
  purchasedQty: number;
  salesReturnQty: number;
  soldQty: number;
  purchaseReturnQty: number;
  closingStock: number;
  stockValueAtCost: number;
  stockValueAtSale: number;
  isLowStock: boolean;
}

export interface CustomerLedgerSummary {
  customer: Customer;
  totalBilled: number;
  paidAtSale: number;
  laterPayments: number;
  totalPaid: number;
  salesReturnCredit: number;
  outstandingDue: number;
  billCount: number;
  lastDate: string;
}

export interface ProductProfitSummary {
  productId: string;
  productName: string;
  size: string;
  brand: string;
  qtySold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  marginPercent: number;
}
