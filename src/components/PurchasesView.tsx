import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { formatDateShort, formatINR, todayISO } from '../utils/calculations';

export const PurchasesView: React.FC = () => {
  const { data, lang, addPurchase, deletePurchase, showToast } = useStore();
  const t = getT(lang);

  const [modalOpen, setModalOpen] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [billNo, setBillNo] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierMobile, setSupplierMobile] = useState('');
  const [productId, setProductId] = useState(data.products[0]?.id ?? '');
  const [qty, setQty] = useState('10');
  const [rate, setRate] = useState(String(data.products[0]?.purchasePrice ?? 0));
  const [cashPaid, setCashPaid] = useState('');
  const [upiPaid, setUpiPaid] = useState('');
  const [notes, setNotes] = useState('');

  const totalPurchase = useMemo(
    () => (Number(qty) || 0) * (Number(rate) || 0),
    [qty, rate]
  );
  const cashNum = Math.max(0, Number(cashPaid) || 0);
  const upiNum = Math.max(0, Number(upiPaid) || 0);
  const creditDue = Math.max(0, totalPurchase - cashNum - upiNum);

  const summary = useMemo(
    () =>
      data.purchases.reduce(
        (acc, p) => ({
          total: acc.total + p.totalAmount,
          paid: acc.paid + p.cashPaid + p.upiPaid,
          due: acc.due + p.creditAmount,
        }),
        { total: 0, paid: 0, due: 0 }
      ),
    [data.purchases]
  );

  const openModal = () => {
    const first = data.products[0];
    setDate(todayISO());
    setBillNo('');
    setSupplierName('');
    setSupplierMobile('');
    setProductId(first?.id ?? '');
    setQty('10');
    setRate(String(first?.purchasePrice ?? 0));
    setCashPaid('');
    setUpiPaid('');
    setNotes('');
    setModalOpen(true);
  };

  const handleProductChange = (pid: string) => {
    setProductId(pid);
    const p = data.products.find((x) => x.id === pid);
    if (p) setRate(String(p.purchasePrice));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = data.products.find((p) => p.id === productId);
    if (!prod || !supplierName.trim()) return;
    if (cashNum + upiNum > totalPurchase) return;

    addPurchase({
      billNo: billNo.trim() || `PUR-${Date.now().toString().slice(-4)}`,
      date,
      supplierName: supplierName.trim(),
      supplierMobile: supplierMobile.trim(),
      productId: prod.id,
      productName: prod.name,
      qty: Math.max(1, Number(qty) || 0),
      purchasePrice: Math.max(0, Number(rate) || 0),
      totalAmount: totalPurchase,
      cashPaid: cashNum,
      upiPaid: upiNum,
      creditAmount: creditDue,
      notes: notes.trim(),
    });
    setModalOpen(false);
    showToast(t.common.saved);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="grid grid-cols-3 gap-2.5 flex-1 max-w-xl">
          <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3">
            <div className="text-[11px] text-slate-500">{t.common.total}</div>
            <div className="font-mono font-bold text-sm lg:text-lg text-[#0F2942] tabular-nums">
              {formatINR(summary.total)}
            </div>
          </div>
          <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3">
            <div className="text-[11px] text-slate-500">{t.common.paid}</div>
            <div className="font-mono font-bold text-sm lg:text-lg text-emerald-700 tabular-nums">
              {formatINR(summary.paid)}
            </div>
          </div>
          <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3">
            <div className="text-[11px] text-slate-500">{t.common.balance}</div>
            <div className="font-mono font-bold text-sm lg:text-lg text-amber-700 tabular-nums">
              {formatINR(summary.due)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>{t.purchases.newPurchase}</span>
        </button>
      </div>

      {data.purchases.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-500">{t.purchases.empty}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.purchases.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-[#E2E6EC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900">{p.productName}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {p.supplierName} · <span className="font-mono">{p.billNo}</span> ·{' '}
                  {formatDateShort(p.date)}
                </div>
                <div className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                  {p.qty} {t.common.pcs} × {formatINR(p.purchasePrice)} · {t.common.cash}:{' '}
                  {formatINR(p.cashPaid)} · {t.common.upi}: {formatINR(p.upiPaid)}
                  {p.creditAmount > 0 ? ` · ${t.common.credit}: ${formatINR(p.creditAmount)}` : ''}
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="text-right">
                  <div className="font-mono font-bold text-base text-[#0F2942] tabular-nums">
                    {formatINR(p.totalAmount)}
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      p.creditAmount > 0 ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {p.creditAmount > 0 ? `${t.common.balance}: ${formatINR(p.creditAmount)}` : t.common.paid}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deletePurchase(p.id)}
                  className="min-w-[38px] min-h-[38px] rounded-lg border border-[#E2E6EC] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F2942]">{t.purchases.newPurchase}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-3.5 pb-safe">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.date}
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.billNo}
                  </label>
                  <input
                    type="text"
                    value={billNo}
                    onChange={(e) => setBillNo(e.target.value)}
                    placeholder="SUP-501"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.supplier} *
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.supplierMobile}
                  </label>
                  <input
                    type="tel"
                    value={supplierMobile}
                    onChange={(e) => setSupplierMobile(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.purchases.product} *
                </label>
                <select
                  required
                  value={productId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.size}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.qty}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.rate}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="bg-[#EBF1F7] rounded-xl px-4 py-2.5 flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-700">{t.purchases.total}</span>
                <span className="font-mono font-bold text-lg text-[#0F2942] tabular-nums">
                  {formatINR(totalPurchase)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.cashPaid} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cashPaid}
                    onChange={(e) => setCashPaid(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.purchases.upiPaid} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={upiPaid}
                    onChange={(e) => setUpiPaid(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-between text-xs px-1">
                <span className="text-slate-600">{t.purchases.creditDue}</span>
                <span className="font-mono font-bold text-amber-700 tabular-nums">
                  {formatINR(creditDue)}
                </span>
              </div>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={`${t.common.notes} (${t.common.optional})`}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#E2E6EC] text-sm font-semibold"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0F2942] text-white text-sm font-semibold"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
