import React, { useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { Sale, SaleItem } from '../types';
import {
  computeSaleFinancials,
  computeStockSummaries,
  formatDateShort,
  formatINR,
  todayISO,
} from '../utils/calculations';
import { InvoiceModal } from './InvoiceModal';

interface DraftItem {
  productId: string;
  qty: string;
  unitPrice: string;
  discount: string;
}

export const SalesView: React.FC = () => {
  const { data, lang, addSale, deleteSale, showToast } = useStore();
  const t = getT(lang);

  const [mode, setMode] = useState<'list' | 'new'>('list');
  const [search, setSearch] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<Sale | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // New Bill Draft State
  const [date, setDate] = useState(todayISO());
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [draftItems, setDraftItems] = useState<DraftItem[]>(() => [
    {
      productId: data.products[0]?.id ?? '',
      qty: '1',
      unitPrice: String(data.products[0]?.sellingPrice ?? 0),
      discount: '0',
    },
  ]);
  const [billDiscount, setBillDiscount] = useState('0');
  const [cashPaid, setCashPaid] = useState('');
  const [upiPaid, setUpiPaid] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const stockMap = useMemo(() => {
    const map = new Map<string, number>();
    computeStockSummaries(data).forEach((s) => map.set(s.product.id, s.closingStock));
    return map;
  }, [data]);

  const computedItems = useMemo<SaleItem[]>(() => {
    return draftItems
      .map((d) => {
        const p = data.products.find((x) => x.id === d.productId);
        if (!p) return null;
        const q = Math.max(0, Number(d.qty) || 0);
        const rate = Math.max(0, Number(d.unitPrice) || 0);
        const disc = Math.max(0, Number(d.discount) || 0);
        const lineTotal = Math.max(0, q * rate - disc);
        return {
          productId: p.id,
          productName: p.name,
          size: p.size,
          color: p.color,
          qty: q,
          unitPrice: rate,
          costPrice: p.purchasePrice,
          discount: disc,
          lineTotal,
        };
      })
      .filter((x): x is SaleItem => x !== null && x.qty > 0);
  }, [draftItems, data.products]);

  const subtotal = useMemo(
    () => computedItems.reduce((s, i) => s + i.lineTotal, 0),
    [computedItems]
  );
  const billDiscNum = Math.max(0, Number(billDiscount) || 0);
  const grandTotal = Math.max(0, subtotal - billDiscNum);
  const cashNum = Math.max(0, Number(cashPaid) || 0);
  const upiNum = Math.max(0, Number(upiPaid) || 0);
  const creditAmount = Math.max(0, grandTotal - cashNum - upiNum);
  const estimatedCogs = computedItems.reduce((s, i) => s + i.costPrice * i.qty, 0);
  const estimatedProfit = grandTotal - estimatedCogs;

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.sales;
    return data.sales.filter(
      (s) =>
        s.customerName.toLowerCase().includes(q) ||
        s.invoiceNo.toLowerCase().includes(q) ||
        s.customerMobile.includes(q)
    );
  }, [data.sales, search]);

  const startNewBill = () => {
    setDate(todayISO());
    setCustomerId('');
    setCustomerName('');
    setCustomerMobile('');
    setDraftItems([
      {
        productId: data.products[0]?.id ?? '',
        qty: '1',
        unitPrice: String(data.products[0]?.sellingPrice ?? 0),
        discount: '0',
      },
    ]);
    setBillDiscount('0');
    setCashPaid('');
    setUpiPaid('');
    setNotes('');
    setErrorMsg('');
    setMode('new');
  };

  const handleSelectExistingCustomer = (cid: string) => {
    setCustomerId(cid);
    const c = data.customers.find((x) => x.id === cid);
    if (c) {
      setCustomerName(c.name);
      setCustomerMobile(c.mobile);
    }
  };

  const updateDraftItem = (idx: number, patch: Partial<DraftItem>) => {
    setDraftItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.productId) {
          const prod = data.products.find((p) => p.id === patch.productId);
          if (prod) next.unitPrice = String(prod.sellingPrice);
        }
        return next;
      })
    );
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!customerName.trim() || computedItems.length === 0) return;
    if (cashNum + upiNum > grandTotal) {
      setErrorMsg(t.sales.splitMismatch);
      return;
    }

    const saved = addSale({
      date,
      customerId,
      customerName: customerName.trim(),
      customerMobile: customerMobile.trim(),
      items: computedItems,
      subtotal,
      billDiscount: billDiscNum,
      totalAmount: grandTotal,
      cashPaid: cashNum,
      upiPaid: upiNum,
      creditAmount,
      notes: notes.trim(),
    });
    showToast(`${saved.invoiceNo} — ${t.common.saved}`);
    setMode('list');
    setActiveInvoice(saved);
  };

  return (
    <div className="space-y-4">
      {/* Mode Switch Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setMode('list')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold transition ${
            mode === 'list' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
          }`}
        >
          {t.sales.history} ({data.sales.length})
        </button>
        <button
          type="button"
          onClick={startNewBill}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition ${
            mode === 'new' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>{t.sales.newBill}</span>
        </button>
      </div>

      {mode === 'new' ? (
        <form onSubmit={handleSaveBill} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left: Customer & Items */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.date}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.nav.customers} ({t.common.optional})
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">{lang === 'hi' ? '— नया या मौजूदा ग्राहक चुनें —' : '— Select existing customer —'}</option>
                    {data.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.mobile ? `(${c.mobile})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.sales.customerName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (customerId) setCustomerId('');
                    }}
                    placeholder={lang === 'hi' ? 'ग्राहक का नाम लिखें' : 'Enter customer name'}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.sales.customerMobile}
                  </label>
                  <input
                    type="tel"
                    value={customerMobile}
                    onChange={(e) => setCustomerMobile(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#0F2942]">{t.sales.items}</h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftItems((prev) => [
                      ...prev,
                      {
                        productId: data.products[0]?.id ?? '',
                        qty: '1',
                        unitPrice: String(data.products[0]?.sellingPrice ?? 0),
                        discount: '0',
                      },
                    ])
                  }
                  className="min-h-[38px] px-3 rounded-lg bg-[#EBF1F7] text-[#0F2942] text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.sales.addItem}</span>
                </button>
              </div>

              <div className="space-y-3">
                {draftItems.map((row, idx) => {
                  const avail = stockMap.get(row.productId) ?? 0;
                  const q = Number(row.qty) || 0;
                  const lineTotal = Math.max(
                    0,
                    q * (Number(row.unitPrice) || 0) - (Number(row.discount) || 0)
                  );
                  const overStock = q > avail;
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <select
                          value={row.productId}
                          onChange={(e) => updateDraftItem(idx, { productId: e.target.value })}
                          className="flex-1 min-h-[42px] px-3 rounded-lg border border-slate-300 bg-white text-sm"
                          required
                        >
                          {data.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {p.size} ({stockMap.get(p.id) ?? 0} pcs)
                            </option>
                          ))}
                        </select>
                        {draftItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="min-w-[40px] min-h-[40px] rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <span className="text-[11px] text-slate-500 block mb-0.5">
                            {t.common.qty}
                          </span>
                          <input
                            type="number"
                            min="1"
                            required
                            value={row.qty}
                            onChange={(e) => updateDraftItem(idx, { qty: e.target.value })}
                            className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block mb-0.5">
                            {t.sales.rate}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={row.unitPrice}
                            onChange={(e) => updateDraftItem(idx, { unitPrice: e.target.value })}
                            className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block mb-0.5">
                            {t.common.discount} (₹)
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={row.discount}
                            onChange={(e) => updateDraftItem(idx, { discount: e.target.value })}
                            className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={overStock ? 'text-red-600 font-semibold' : 'text-slate-500'}>
                          {overStock
                            ? `${t.sales.stockWarning} (${avail})`
                            : `${t.products.available}: ${avail} ${t.common.pcs}`}
                        </span>
                        <span className="font-mono font-bold text-[#0F2942] tabular-nums">
                          {formatINR(lineTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Total & Multi-Payment Split */}
          <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 space-y-4 h-fit lg:sticky lg:top-20">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t.sales.subtotal}</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">{t.sales.billDiscount} (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={billDiscount}
                  onChange={(e) => setBillDiscount(e.target.value)}
                  className="w-28 min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-right font-mono text-sm"
                />
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-900">{t.sales.grandTotal}</span>
                <span className="text-2xl font-bold font-mono text-[#0F2942] tabular-nums">
                  {formatINR(grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-emerald-700">
                <span>{t.sales.grossProfitBill}</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatINR(estimatedProfit)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="text-xs font-bold text-slate-700">{t.sales.paymentSplit}</div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCashPaid(String(grandTotal));
                    setUpiPaid('0');
                  }}
                  className="min-h-[36px] rounded-lg bg-[#EBF1F7] text-[#0F2942] text-xs font-semibold"
                >
                  {t.sales.fullCash}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCashPaid('0');
                    setUpiPaid(String(grandTotal));
                  }}
                  className="min-h-[36px] rounded-lg bg-[#EBF1F7] text-[#0F2942] text-xs font-semibold"
                >
                  {t.sales.fullUpi}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCashPaid('0');
                    setUpiPaid('0');
                  }}
                  className="min-h-[36px] rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold"
                >
                  {t.sales.fullCredit}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                    {t.sales.cashReceived} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cashPaid}
                    onChange={(e) => setCashPaid(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#0F2942] mb-1">
                    {t.sales.upiReceived} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={upiPaid}
                    onChange={(e) => setUpiPaid(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-amber-50 text-sm">
                <span className="font-semibold text-amber-900">{t.sales.creditLeft}</span>
                <span className="font-mono font-bold text-amber-800 tabular-nums">
                  {formatINR(creditAmount)}
                </span>
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={`${t.common.notes} (${t.common.optional})`}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />

              {errorMsg && <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>}

              <button
                type="submit"
                disabled={computedItems.length === 0}
                className="w-full min-h-[48px] rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white font-semibold text-sm disabled:opacity-50"
              >
                {t.sales.saveBill} · {formatINR(grandTotal)}
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Bill History List */
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.search}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E2E6EC] text-sm"
              />
            </div>
          </div>

          {filteredSales.length === 0 ? (
            <div className="bg-white border border-[#E2E6EC] rounded-2xl p-8 text-center">
              <p className="text-sm text-slate-500">{t.sales.empty}</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredSales.map((sale) => {
                const fin = computeSaleFinancials(sale);
                return (
                  <div
                    key={sale.id}
                    className="bg-white border border-[#E2E6EC] rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {sale.customerName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono">
                          {sale.invoiceNo} · {formatDateShort(sale.date)}
                          {sale.customerMobile ? ` · ${sale.customerMobile}` : ''}
                        </div>
                        <div className="text-xs text-slate-600 mt-1.5">
                          {sale.items
                            .map((i) => `${i.productName} (${i.qty})`)
                            .join(', ')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold font-mono text-[#0F2942] tabular-nums">
                          {formatINR(sale.totalAmount)}
                        </div>
                        <div className="text-[11px] font-mono text-emerald-700 tabular-nums">
                          +{formatINR(fin.grossProfit)} profit
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-mono text-slate-600 tabular-nums">
                        {t.common.cash}: {formatINR(sale.cashPaid)} · {t.common.upi}:{' '}
                        {formatINR(sale.upiPaid)} ·{' '}
                        <span className={sale.creditAmount > 0 ? 'text-amber-700 font-semibold' : ''}>
                          {t.common.credit}: {formatINR(sale.creditAmount)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveInvoice(sale)}
                          className="min-h-[36px] px-3 rounded-lg bg-[#EBF1F7] text-[#0F2942] text-xs font-semibold flex items-center gap-1.5"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{t.sales.viewReceipt}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(sale.id)}
                          className="min-w-[36px] min-h-[36px] rounded-lg border border-[#E2E6EC] text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeInvoice && (
        <InvoiceModal sale={activeInvoice} onClose={() => setActiveInvoice(null)} />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-xs w-full space-y-4">
            <p className="text-sm font-semibold text-slate-900">{t.common.confirmDelete}</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#E2E6EC] text-sm font-semibold"
              >
                {t.common.no}
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSale(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-red-600 text-white text-sm font-semibold"
              >
                {t.common.yes}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
