import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seed';
import {
  BackupSnapshot,
  BusinessData,
  Customer,
  CustomerPayment,
  Expense,
  Language,
  Product,
  Purchase,
  Sale,
  ShopSettings,
  StockReturn,
} from '../types';

const STORAGE_KEY = 'maharani_tirpal_data_v1';
const SNAPSHOTS_KEY = 'maharani_tirpal_snapshots_v1';
const MAX_SNAPSHOTS = 6;

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialData(): BusinessData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as BusinessData;
    if (!parsed || !Array.isArray(parsed.products) || !parsed.settings) {
      return createSeedData();
    }
    return {
      products: parsed.products ?? [],
      sales: parsed.sales ?? [],
      purchases: parsed.purchases ?? [],
      stockReturns: parsed.stockReturns ?? [],
      expenses: parsed.expenses ?? [],
      customers: parsed.customers ?? [],
      customerPayments: parsed.customerPayments ?? [],
      settings: {
        ...createSeedData().settings,
        ...parsed.settings,
      },
    };
  } catch {
    return createSeedData();
  }
}

function loadSnapshots(): BackupSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface StoreContextValue {
  data: BusinessData;
  lang: Language;
  snapshots: BackupSnapshot[];
  isLocked: boolean;
  unlock: () => void;
  lockNow: () => void;
  setLanguage: (lang: Language) => void;
  updateSettings: (patch: Partial<ShopSettings>) => void;
  // Products
  saveProduct: (product: Omit<Product, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteProduct: (id: string) => void;
  // Sales
  addSale: (sale: Omit<Sale, 'id' | 'createdAt' | 'invoiceNo'>) => Sale;
  deleteSale: (id: string) => void;
  // Purchases
  addPurchase: (purchase: Omit<Purchase, 'id' | 'createdAt'>) => void;
  deletePurchase: (id: string) => void;
  // Returns
  addStockReturn: (ret: Omit<StockReturn, 'id' | 'createdAt'>) => void;
  deleteStockReturn: (id: string) => void;
  // Expenses
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  deleteExpense: (id: string) => void;
  // Customers
  saveCustomer: (customer: Omit<Customer, 'id' | 'createdAt'> & { id?: string }) => Customer;
  deleteCustomer: (id: string) => void;
  addCustomerPayment: (payment: Omit<CustomerPayment, 'id' | 'createdAt'>) => void;
  deleteCustomerPayment: (id: string) => void;
  // Backup & Restore
  createSnapshot: (reason: string) => void;
  restoreSnapshot: (snapshotId: string) => void;
  importFullData: (incoming: BusinessData) => void;
  resetDemoData: () => void;
  clearAllData: () => void;
  nextInvoiceNo: () => string;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<BusinessData>(() => loadInitialData());
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>(() => loadSnapshots());
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const init = loadInitialData();
    return Boolean(init.settings.securityEnabled && init.settings.passwordHash);
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage quota full fallback notice
    }
  }, [data]);

  // Persist snapshots
  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore snapshot quota error
    }
  }, [snapshots]);

  const createSnapshot = useCallback(
    (reason: string) => {
      setData((current) => {
        const snap: BackupSnapshot = {
          id: genId('snap'),
          createdAt: new Date().toISOString(),
          reason,
          summary: {
            products: current.products.length,
            sales: current.sales.length,
            purchases: current.purchases.length,
            customers: current.customers.length,
            expenses: current.expenses.length,
          },
          data: current,
        };
        setSnapshots((prev) => [snap, ...prev].slice(0, MAX_SNAPSHOTS));
        return current;
      });
    },
    []
  );

  // Automatic daily local snapshot once per day on load if enabled
  useEffect(() => {
    if (!data.settings.autoBackupEnabled) return;
    const today = new Date().toISOString().slice(0, 10);
    const hasToday = snapshots.some((s) => s.createdAt.slice(0, 10) === today);
    if (!hasToday) {
      const snap: BackupSnapshot = {
        id: genId('snap'),
        createdAt: new Date().toISOString(),
        reason: 'Auto Daily Backup',
        summary: {
          products: data.products.length,
          sales: data.sales.length,
          purchases: data.purchases.length,
          customers: data.customers.length,
          expenses: data.expenses.length,
        },
        data,
      };
      setSnapshots((prev) => [snap, ...prev].slice(0, MAX_SNAPSHOTS));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextInvoiceNo = useCallback(() => {
    const nums = data.sales
      .map((s) => {
        const m = s.invoiceNo.match(/(\d+)$/);
        return m ? Number(m[1]) : 0;
      })
      .filter((n) => n > 0);
    const max = nums.length ? Math.max(...nums) : 1000;
    return `MT-${max + 1}`;
  }, [data.sales]);

  const setLanguage = useCallback((lang: Language) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, language: lang } }));
  }, []);

  const updateSettings = useCallback((patch: Partial<ShopSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const saveProduct = useCallback(
    (product: Omit<Product, 'id' | 'createdAt'> & { id?: string }) => {
      setData((prev) => {
        if (product.id) {
          return {
            ...prev,
            products: prev.products.map((p) =>
              p.id === product.id ? { ...p, ...product, id: p.id } : p
            ),
          };
        }
        const created: Product = {
          ...product,
          id: genId('p'),
          createdAt: new Date().toISOString(),
        };
        return { ...prev, products: [created, ...prev.products] };
      });
    },
    []
  );

  const deleteProduct = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const addSale = useCallback(
    (saleInput: Omit<Sale, 'id' | 'createdAt' | 'invoiceNo'>): Sale => {
      const nums = data.sales
        .map((s) => {
          const m = s.invoiceNo.match(/(\d+)$/);
          return m ? Number(m[1]) : 0;
        })
        .filter((n) => n > 0);
      const max = nums.length ? Math.max(...nums) : 1000;
      const invoiceNo = `MT-${max + 1}`;

      let resolvedCustomerId = saleInput.customerId;
      let newCustomer: Customer | null = null;

      if (!resolvedCustomerId && saleInput.customerName.trim()) {
        const match = data.customers.find(
          (c) =>
            c.name.trim().toLowerCase() === saleInput.customerName.trim().toLowerCase() ||
            (saleInput.customerMobile.trim() && c.mobile.trim() === saleInput.customerMobile.trim())
        );
        if (match) {
          resolvedCustomerId = match.id;
        } else {
          resolvedCustomerId = genId('c');
          newCustomer = {
            id: resolvedCustomerId,
            name: saleInput.customerName.trim(),
            mobile: saleInput.customerMobile.trim(),
            address: '',
            openingUdhaar: 0,
            notes: '',
            createdAt: new Date().toISOString(),
          };
        }
      }

      const sale: Sale = {
        ...saleInput,
        customerId: resolvedCustomerId,
        id: genId('s'),
        invoiceNo,
        createdAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        customers: newCustomer ? [newCustomer, ...prev.customers] : prev.customers,
        sales: [sale, ...prev.sales],
      }));
      return sale;
    },
    [data.customers, data.sales]
  );

  const deleteSale = useCallback((id: string) => {
    setData((prev) => ({ ...prev, sales: prev.sales.filter((s) => s.id !== id) }));
  }, []);

  const addPurchase = useCallback((purchaseInput: Omit<Purchase, 'id' | 'createdAt'>) => {
    const purchase: Purchase = {
      ...purchaseInput,
      id: genId('pur'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      purchases: [purchase, ...prev.purchases],
    }));
  }, []);

  const deletePurchase = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      purchases: prev.purchases.filter((p) => p.id !== id),
    }));
  }, []);

  const addStockReturn = useCallback((retInput: Omit<StockReturn, 'id' | 'createdAt'>) => {
    const ret: StockReturn = {
      ...retInput,
      id: genId('ret'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      stockReturns: [ret, ...prev.stockReturns],
    }));
  }, []);

  const deleteStockReturn = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      stockReturns: prev.stockReturns.filter((r) => r.id !== id),
    }));
  }, []);

  const addExpense = useCallback((expInput: Omit<Expense, 'id' | 'createdAt'>) => {
    const exp: Expense = {
      ...expInput,
      id: genId('e'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, expenses: [exp, ...prev.expenses] }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  }, []);

  const saveCustomer = useCallback(
    (customerInput: Omit<Customer, 'id' | 'createdAt'> & { id?: string }): Customer => {
      const existing = customerInput.id
        ? data.customers.find((c) => c.id === customerInput.id)
        : undefined;
      const saved: Customer = existing
        ? { ...existing, ...customerInput, id: existing.id }
        : {
            ...customerInput,
            id: genId('c'),
            createdAt: new Date().toISOString(),
          };

      setData((prev) => {
        if (existing) {
          return {
            ...prev,
            customers: prev.customers.map((c) => (c.id === saved.id ? saved : c)),
          };
        }
        return { ...prev, customers: [saved, ...prev.customers] };
      });
      return saved;
    },
    [data.customers]
  );

  const deleteCustomer = useCallback((id: string) => {
    setData((prev) => ({ ...prev, customers: prev.customers.filter((c) => c.id !== id) }));
  }, []);

  const addCustomerPayment = useCallback(
    (paymentInput: Omit<CustomerPayment, 'id' | 'createdAt'>) => {
      const payment: CustomerPayment = {
        ...paymentInput,
        id: genId('cp'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        customerPayments: [payment, ...prev.customerPayments],
      }));
    },
    []
  );

  const deleteCustomerPayment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      customerPayments: prev.customerPayments.filter((p) => p.id !== id),
    }));
  }, []);

  const restoreSnapshot = useCallback(
    (snapshotId: string) => {
      const snap = snapshots.find((s) => s.id === snapshotId);
      if (snap) {
        setData(snap.data);
      }
    },
    [snapshots]
  );

  const importFullData = useCallback((incoming: BusinessData) => {
    createSnapshot('Before Backup Restore');
    setData({
      ...incoming,
      settings: {
        ...createSeedData().settings,
        ...incoming.settings,
      },
    });
  }, [createSnapshot]);

  const resetDemoData = useCallback(() => {
    createSnapshot('Before Sample Reset');
    setData(createSeedData());
  }, [createSnapshot]);

  const clearAllData = useCallback(() => {
    createSnapshot('Before Clear All');
    setData((prev) => ({
      products: [],
      sales: [],
      purchases: [],
      stockReturns: [],
      expenses: [],
      customers: [],
      customerPayments: [],
      settings: {
        ...prev.settings,
        securityEnabled: false,
        passwordHash: '',
      },
    }));
  }, [createSnapshot]);

  const value = useMemo<StoreContextValue>(
    () => ({
      data,
      lang: data.settings.language,
      snapshots,
      isLocked,
      unlock: () => setIsLocked(false),
      lockNow: () => {
        if (data.settings.securityEnabled && data.settings.passwordHash) {
          setIsLocked(true);
        }
      },
      setLanguage,
      updateSettings,
      saveProduct,
      deleteProduct,
      addSale,
      deleteSale,
      addPurchase,
      deletePurchase,
      addStockReturn,
      deleteStockReturn,
      addExpense,
      deleteExpense,
      saveCustomer,
      deleteCustomer,
      addCustomerPayment,
      deleteCustomerPayment,
      createSnapshot,
      restoreSnapshot,
      importFullData,
      resetDemoData,
      clearAllData,
      nextInvoiceNo,
      toast,
      showToast,
    }),
    [
      data,
      snapshots,
      isLocked,
      setLanguage,
      updateSettings,
      saveProduct,
      deleteProduct,
      addSale,
      deleteSale,
      addPurchase,
      deletePurchase,
      addStockReturn,
      deleteStockReturn,
      addExpense,
      deleteExpense,
      saveCustomer,
      deleteCustomer,
      addCustomerPayment,
      deleteCustomerPayment,
      createSnapshot,
      restoreSnapshot,
      importFullData,
      resetDemoData,
      clearAllData,
      nextInvoiceNo,
      toast,
      showToast,
    ]
  );

  return React.createElement(StoreContext.Provider, { value }, children);
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
