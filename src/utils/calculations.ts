import {
  BusinessData,
  CustomerLedgerSummary,
  ProductProfitSummary,
  ProductStockSummary,
  Sale,
} from '../types';

export function formatINR(value: number, showDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[Number(m) - 1] || m} ${y.slice(2)}`;
}

export function isDateInPeriod(
  dateStr: string,
  period: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all',
  anchorDate: string = todayISO()
): boolean {
  if (period === 'all') return true;
  if (!dateStr) return false;
  if (period === 'daily') return dateStr === anchorDate;
  if (period === 'monthly') return dateStr.slice(0, 7) === anchorDate.slice(0, 7);
  if (period === 'yearly') return dateStr.slice(0, 4) === anchorDate.slice(0, 4);

  // Weekly: last 7 days inclusive ending on anchorDate
  const d = new Date(`${dateStr}T00:00:00`);
  const a = new Date(`${anchorDate}T00:00:00`);
  const diffDays = Math.floor((a.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= 6;
}

/**
 * Formula:
 * Closing Stock = Opening Stock + Purchase + Sales Return - Sold Stock - Purchase Return
 */
export function computeStockSummaries(data: BusinessData): ProductStockSummary[] {
  return data.products.map((product) => {
    const purchasedQty = data.purchases
      .filter((p) => p.productId === product.id)
      .reduce((sum, p) => sum + p.qty, 0);

    const soldQty = data.sales.reduce((sum, sale) => {
      const qtyForProduct = sale.items
        .filter((item) => item.productId === product.id)
        .reduce((s, item) => s + item.qty, 0);
      return sum + qtyForProduct;
    }, 0);

    const salesReturnQty = data.stockReturns
      .filter((r) => r.type === 'sales_return' && r.productId === product.id)
      .reduce((sum, r) => sum + r.qty, 0);

    const purchaseReturnQty = data.stockReturns
      .filter((r) => r.type === 'purchase_return' && r.productId === product.id)
      .reduce((sum, r) => sum + r.qty, 0);

    const closingStock =
      product.openingStock +
      purchasedQty +
      salesReturnQty -
      soldQty -
      purchaseReturnQty;

    const safeQty = Math.max(0, closingStock);
    return {
      product,
      openingStock: product.openingStock,
      purchasedQty,
      salesReturnQty,
      soldQty,
      purchaseReturnQty,
      closingStock,
      stockValueAtCost: safeQty * product.purchasePrice,
      stockValueAtSale: safeQty * product.sellingPrice,
      isLowStock: closingStock <= product.lowStockAlert,
    };
  });
}

export function computeCustomerLedgers(data: BusinessData): CustomerLedgerSummary[] {
  return data.customers
    .map((customer) => {
      const customerSales = data.sales.filter((s) => s.customerId === customer.id);
      const totalBilled = customerSales.reduce((sum, s) => sum + s.totalAmount, 0);
      const paidAtSale = customerSales.reduce((sum, s) => sum + s.cashPaid + s.upiPaid, 0);
      const laterPayments = data.customerPayments
        .filter((p) => p.customerId === customer.id)
        .reduce((sum, p) => sum + p.totalAmount, 0);
      const salesReturnCredit = data.stockReturns
        .filter(
          (r) =>
            r.type === 'sales_return' &&
            r.partyName.trim().toLowerCase() === customer.name.trim().toLowerCase()
        )
        .reduce((sum, r) => sum + r.totalAmount, 0);

      const totalPaid = paidAtSale + laterPayments;
      const outstandingDue =
        customer.openingUdhaar + totalBilled - totalPaid - salesReturnCredit;

      const dates = [
        ...customerSales.map((s) => s.date),
        ...data.customerPayments
          .filter((p) => p.customerId === customer.id)
          .map((p) => p.date),
      ].sort();

      return {
        customer,
        totalBilled,
        paidAtSale,
        laterPayments,
        totalPaid,
        salesReturnCredit,
        outstandingDue,
        billCount: customerSales.length,
        lastDate: dates[dates.length - 1] || customer.createdAt.slice(0, 10),
      };
    })
    .sort((a, b) => b.outstandingDue - a.outstandingDue);
}

/**
 * Exact Revenue, COGS, Gross Profit, Expenses, and Net Profit
 * Gross Profit = Sales Revenue - Cost of Goods Sold
 * Net Profit = Gross Profit - Business Expenses
 */
export function computeSaleFinancials(sale: Sale) {
  const cogs = sale.items.reduce((sum, item) => sum + item.costPrice * item.qty, 0);
  const grossProfit = sale.totalAmount - cogs;
  return { revenue: sale.totalAmount, cogs, grossProfit };
}

export function computePnLForSalesAndExpenses(
  data: BusinessData,
  salesSubset: Sale[],
  expenseFilter: (date: string) => boolean,
  returnsFilter?: (date: string) => boolean
) {
  const grossSalesRevenue = salesSubset.reduce((sum, s) => sum + s.totalAmount, 0);
  const grossCOGS = salesSubset.reduce(
    (sum, s) => sum + s.items.reduce((is, item) => is + item.costPrice * item.qty, 0),
    0
  );

  // Subtract sales returns revenue & cost proportionally when returnsFilter is provided
  let salesReturnRevenue = 0;
  let salesReturnCOGS = 0;
  if (returnsFilter) {
    const productCostMap = new Map(data.products.map((p) => [p.id, p.purchasePrice]));
    data.stockReturns
      .filter((r) => r.type === 'sales_return' && returnsFilter(r.date))
      .forEach((r) => {
        salesReturnRevenue += r.totalAmount;
        salesReturnCOGS += (productCostMap.get(r.productId) ?? r.unitPrice) * r.qty;
      });
  }

  const revenue = Math.max(0, grossSalesRevenue - salesReturnRevenue);
  const cogs = Math.max(0, grossCOGS - salesReturnCOGS);
  const grossProfit = revenue - cogs;
  const expenses = data.expenses
    .filter((e) => expenseFilter(e.date))
    .reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - expenses;

  return {
    revenue,
    cogs,
    grossProfit,
    expenses,
    netProfit,
    marginPercent: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
    netMarginPercent: revenue > 0 ? (netProfit / revenue) * 100 : 0,
  };
}

export function computeProductProfitBreakdown(
  data: BusinessData,
  salesSubset: Sale[]
): ProductProfitSummary[] {
  const map = new Map<string, ProductProfitSummary>();

  // Initialize from catalog so active products appear nicely if sold
  data.products.forEach((p) => {
    map.set(p.id, {
      productId: p.id,
      productName: p.name,
      size: p.size,
      brand: p.brand,
      qtySold: 0,
      revenue: 0,
      cogs: 0,
      grossProfit: 0,
      marginPercent: 0,
    });
  });

  salesSubset.forEach((sale) => {
    const subtotalBeforeBillDiscount = sale.items.reduce((s, it) => s + it.lineTotal, 0);
    sale.items.forEach((item) => {
      // Distribute any bill-level discount proportionally so total product revenue matches exact bill revenue
      const share =
        subtotalBeforeBillDiscount > 0
          ? item.lineTotal / subtotalBeforeBillDiscount
          : 0;
      const itemNetRevenue = item.lineTotal - sale.billDiscount * share;
      const itemCogs = item.costPrice * item.qty;

      const existing = map.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        size: item.size,
        brand: '',
        qtySold: 0,
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
        marginPercent: 0,
      };
      existing.qtySold += item.qty;
      existing.revenue += itemNetRevenue;
      existing.cogs += itemCogs;
      existing.grossProfit = existing.revenue - existing.cogs;
      existing.marginPercent =
        existing.revenue > 0 ? (existing.grossProfit / existing.revenue) * 100 : 0;
      map.set(item.productId, existing);
    });
  });

  return Array.from(map.values())
    .filter((row) => row.qtySold > 0)
    .sort((a, b) => b.grossProfit - a.grossProfit);
}

export function computeCashAndUpiTotals(data: BusinessData) {
  const cashFromSales = data.sales.reduce((s, x) => s + x.cashPaid, 0);
  const upiFromSales = data.sales.reduce((s, x) => s + x.upiPaid, 0);
  const cashFromRecovery = data.customerPayments.reduce((s, x) => s + x.cashAmount, 0);
  const upiFromRecovery = data.customerPayments.reduce((s, x) => s + x.upiAmount, 0);

  const cashToSuppliers = data.purchases.reduce((s, x) => s + x.cashPaid, 0);
  const upiToSuppliers = data.purchases.reduce((s, x) => s + x.upiPaid, 0);
  const supplierDue = data.purchases.reduce((s, x) => s + x.creditAmount, 0);

  const cashExpenses = data.expenses
    .filter((e) => e.paymentMode === 'cash')
    .reduce((s, e) => s + e.amount, 0);
  const upiExpenses = data.expenses
    .filter((e) => e.paymentMode === 'upi')
    .reduce((s, e) => s + e.amount, 0);

  const cashIn = cashFromSales + cashFromRecovery;
  const upiIn = upiFromSales + upiFromRecovery;
  const cashOut = cashToSuppliers + cashExpenses;
  const upiOut = upiToSuppliers + upiExpenses;

  return {
    cashFromSales,
    upiFromSales,
    cashFromRecovery,
    upiFromRecovery,
    cashIn,
    upiIn,
    cashOut,
    upiOut,
    netCash: cashIn - cashOut,
    netUpi: upiIn - upiOut,
    supplierDue,
  };
}

export function getMonthlySeries(data: BusinessData, monthsCount = 6) {
  const now = new Date();
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const result: {
    monthKey: string;
    label: string;
    sales: number;
    expenses: number;
    grossProfit: number;
    netProfit: number;
  }[] = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const salesSubset = data.sales.filter((s) => s.date.slice(0, 7) === key);
    const pnl = computePnLForSalesAndExpenses(
      data,
      salesSubset,
      (date) => date.slice(0, 7) === key,
      (date) => date.slice(0, 7) === key
    );
    result.push({
      monthKey: key,
      label: `${labels[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`,
      sales: Math.round(pnl.revenue),
      expenses: Math.round(pnl.expenses),
      grossProfit: Math.round(pnl.grossProfit),
      netProfit: Math.round(pnl.netProfit),
    });
  }
  return result;
}
