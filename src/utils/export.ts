import * as XLSX from 'xlsx';
import { BusinessData } from '../types';
import {
  computeCustomerLedgers,
  computePnLForSalesAndExpenses,
  computeProductProfitBreakdown,
  computeStockSummaries,
  todayISO,
} from './calculations';

export function exportFullExcelWorkbook(data: BusinessData, filePrefix = 'Maharani-Tirpal-Report') {
  const wb = XLSX.utils.book_new();

  // 1. Products
  const stockList = computeStockSummaries(data);
  const productsSheet = XLSX.utils.json_to_sheet(
    stockList.map((s) => ({
      'Product Name': s.product.name,
      Brand: s.product.brand,
      Type: s.product.type,
      Size: s.product.size,
      Color: s.product.color,
      GSM: s.product.gsm,
      'Purchase Price (INR)': s.product.purchasePrice,
      'Selling Price (INR)': s.product.sellingPrice,
      'Profit / Pc (INR)': s.product.sellingPrice - s.product.purchasePrice,
      'Opening Stock': s.openingStock,
      'Closing Stock': s.closingStock,
      'Low Stock Alert': s.product.lowStockAlert,
      'Stock Value Cost (INR)': s.stockValueAtCost,
    }))
  );
  XLSX.utils.book_append_sheet(wb, productsSheet, 'Products');

  // 2. Stock Register
  const stockSheet = XLSX.utils.json_to_sheet(
    stockList.map((s) => ({
      Product: s.product.name,
      Size: s.product.size,
      'Opening Stock': s.openingStock,
      'Purchase (+)': s.purchasedQty,
      'Sales Return (+)': s.salesReturnQty,
      'Sold (-)': s.soldQty,
      'Purchase Return (-)': s.purchaseReturnQty,
      'Closing Stock': s.closingStock,
      'Cost Value (INR)': s.stockValueAtCost,
      'Sale Value (INR)': s.stockValueAtSale,
    }))
  );
  XLSX.utils.book_append_sheet(wb, stockSheet, 'Stock Register');

  // 3. Sales
  const salesSheet = XLSX.utils.json_to_sheet(
    data.sales.map((s) => ({
      'Invoice No': s.invoiceNo,
      Date: s.date,
      Customer: s.customerName,
      Mobile: s.customerMobile,
      Items: s.items.map((i) => `${i.productName} (${i.qty})`).join('; '),
      Subtotal: s.subtotal,
      'Bill Discount': s.billDiscount,
      'Total Bill (INR)': s.totalAmount,
      'Cash Paid': s.cashPaid,
      'UPI Paid': s.upiPaid,
      'Credit Due': s.creditAmount,
      Notes: s.notes,
    }))
  );
  XLSX.utils.book_append_sheet(wb, salesSheet, 'Sales');

  // 4. Purchases
  const purchasesSheet = XLSX.utils.json_to_sheet(
    data.purchases.map((p) => ({
      'Bill No': p.billNo,
      Date: p.date,
      Supplier: p.supplierName,
      Mobile: p.supplierMobile,
      Product: p.productName,
      Qty: p.qty,
      'Rate (INR)': p.purchasePrice,
      'Total (INR)': p.totalAmount,
      'Cash Paid': p.cashPaid,
      'UPI Paid': p.upiPaid,
      'Credit Due': p.creditAmount,
      Notes: p.notes,
    }))
  );
  XLSX.utils.book_append_sheet(wb, purchasesSheet, 'Purchases');

  // 5. Expenses
  const expensesSheet = XLSX.utils.json_to_sheet(
    data.expenses.map((e) => ({
      Date: e.date,
      Category: e.category,
      Title: e.title,
      'Amount (INR)': e.amount,
      Mode: e.paymentMode.toUpperCase(),
      Notes: e.notes,
    }))
  );
  XLSX.utils.book_append_sheet(wb, expensesSheet, 'Expenses');

  // 6. Customers
  const ledgers = computeCustomerLedgers(data);
  const customersSheet = XLSX.utils.json_to_sheet(
    ledgers.map((c) => ({
      Customer: c.customer.name,
      Mobile: c.customer.mobile,
      Address: c.customer.address,
      'Opening Udhaar': c.customer.openingUdhaar,
      'Total Billed': c.totalBilled,
      'Total Paid': c.totalPaid,
      'Sales Return Credit': c.salesReturnCredit,
      'Balance Due (INR)': c.outstandingDue,
      'Total Bills': c.billCount,
    }))
  );
  XLSX.utils.book_append_sheet(wb, customersSheet, 'Customers');

  // 7. Profit & Loss
  const overall = computePnLForSalesAndExpenses(
    data,
    data.sales,
    () => true,
    () => true
  );
  const prodProfit = computeProductProfitBreakdown(data, data.sales);
  const pnlRows = [
    { Metric: 'Sales Revenue (INR)', Value: Math.round(overall.revenue) },
    { Metric: 'Cost of Goods Sold - COGS (INR)', Value: Math.round(overall.cogs) },
    { Metric: 'Gross Profit (INR)', Value: Math.round(overall.grossProfit) },
    { Metric: 'Business Expenses (INR)', Value: Math.round(overall.expenses) },
    { Metric: 'Net Profit (INR)', Value: Math.round(overall.netProfit) },
    { Metric: 'Gross Margin (%)', Value: Number(overall.marginPercent.toFixed(1)) },
    { Metric: '', Value: '' },
    { Metric: '--- Product-wise Gross Profit ---', Value: '' },
    ...prodProfit.map((p) => ({
      Metric: `${p.productName} (${p.size}) — ${p.qtySold} pcs`,
      Value: Math.round(p.grossProfit),
    })),
  ];
  const pnlSheet = XLSX.utils.json_to_sheet(pnlRows);
  XLSX.utils.book_append_sheet(wb, pnlSheet, 'Profit & Loss');

  XLSX.writeFile(wb, `${filePrefix}-${todayISO()}.xlsx`);
}

export function exportSalesCsv(data: BusinessData) {
  const headers = [
    'Invoice No',
    'Date',
    'Customer',
    'Mobile',
    'Total Amount',
    'Cash Paid',
    'UPI Paid',
    'Credit Due',
    'Items',
  ];
  const rows = data.sales.map((s) => [
    s.invoiceNo,
    s.date,
    s.customerName,
    s.customerMobile,
    s.totalAmount,
    s.cashPaid,
    s.upiPaid,
    s.creditAmount,
    s.items.map((i) => `${i.productName} x${i.qty}`).join(' | '),
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `Maharani-Tirpal-Sales-${todayISO()}.csv`);
}

export function downloadJsonBackup(data: BusinessData) {
  const payload = {
    app: 'MAHARANI_TIRPAL',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  downloadBlob(blob, `Maharani-Tirpal-Backup-${todayISO()}.json`);
}

export function parseJsonBackup(raw: string): BusinessData | null {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.data ?? parsed;
    if (
      !candidate ||
      !Array.isArray(candidate.products) ||
      !Array.isArray(candidate.sales) ||
      !Array.isArray(candidate.purchases) ||
      !Array.isArray(candidate.expenses) ||
      !Array.isArray(candidate.customers) ||
      !candidate.settings
    ) {
      return null;
    }
    return {
      products: candidate.products,
      sales: candidate.sales,
      purchases: candidate.purchases,
      stockReturns: Array.isArray(candidate.stockReturns) ? candidate.stockReturns : [],
      expenses: candidate.expenses,
      customers: candidate.customers,
      customerPayments: Array.isArray(candidate.customerPayments)
        ? candidate.customerPayments
        : [],
      settings: candidate.settings,
    };
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
