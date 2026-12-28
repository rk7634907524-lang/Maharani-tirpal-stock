import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, X } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { StockReturnType } from '../types';
import { computeStockSummaries, formatDateShort, formatINR, todayISO } from '../utils/calculations';

export const StockView: React.FC = () => {
  const { data, lang, addStockReturn, deleteStockReturn, showToast } = useStore();
  const t = getT(lang);

  const [lowOnly, setLowOnly] = useState(false);
  const [returnModal, setReturnModal] = useState(false);
  const [retType, setRetType] = useState<StockReturnType>('sales_return');
  const [productId, setProductId] = useState(data.products[0]?.id ?? '');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [partyName, setPartyName] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(todayISO());

  const summaries = useMemo(() => computeStockSummaries(data), [data]);
  const visible = useMemo(
    () => (lowOnly ? summaries.filter((s) => s.isLowStock) : summaries),
    [summaries, lowOnly]
  );

  const totals = useMemo(() => {
    return summaries.reduce(
      (acc, s) => ({
        pieces: acc.pieces + Math.max(0, s.closingStock),
        costValue: acc.costValue + s.stockValueAtCost,
        saleValue: acc.saleValue + s.stockValueAtSale,
      }),
      { pieces: 0, costValue: 0, saleValue: 0 }
    );
  }, [summaries]);

  const openReturnModal = (type: StockReturnType) => {
    setRetType(type);
    const first = data.products[0];
    setProductId(first?.id ?? '');
    setUnitPrice(
      first
        ? String(type === 'sales_return' ? first.sellingPrice : first.purchasePrice)
        : ''
    );
    setQty('1');
    setPartyName('');
    setReason('');
    setDate(todayISO());
    setReturnModal(true);
  };

  const handleProductChange = (pid: string) => {
    setProductId(pid);
    const p = data.products.find((x) => x.id === pid);
    if (p) {
      setUnitPrice(String(retType === 'sales_return' ? p.sellingPrice : p.purchasePrice));
    }
  };

  const handleSaveReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const product = data.products.find((p) => p.id === productId);
    const q = Math.max(1, Number(qty) || 0);
    const rate = Math.max(0, Number(unitPrice) || 0);
    if (!product || q <= 0) return;

    addStockReturn({
      type: retType,
      date,
      productId: product.id,
      productName: product.name,
      qty: q,
      unitPrice: rate,
      totalAmount: q * rate,
      partyName: partyName.trim(),
      reason: reason.trim(),
    });
    setReturnModal(false);
    showToast(t.common.saved);
  };

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 lg:gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-500">{t.stock.totalPieces}</div>
          <div className="text-lg lg:text-2xl font-bold font-mono text-[#0F2942] tabular-nums mt-0.5">
            {totals.pieces}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-500">{t.stock.totalCostValue}</div>
          <div className="text-base lg:text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
            {formatINR(totals.costValue)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-500">{t.stock.totalSaleValue}</div>
          <div className="text-base lg:text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
            {formatINR(totals.saleValue)}
          </div>
        </div>
      </div>

      {/* Formula Bar & Actions */}
      <div className="bg-[#EBF1F7] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-[#0F2942]">{t.stock.formulaTitle}</div>
          <div className="text-xs font-mono text-slate-700 mt-0.5">{t.stock.formulaText}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => openReturnModal('sales_return')}
            className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#E2E6EC] text-xs font-semibold text-[#0F2942] flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.stock.salesReturn}</span>
          </button>
          <button
            type="button"
            onClick={() => openReturnModal('purchase_return')}
            className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#E2E6EC] text-xs font-semibold text-[#0F2942] flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.stock.purchaseReturn}</span>
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLowOnly(false)}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
            !lowOnly ? 'bg-[#0F2942] text-white' : 'bg-white border border-[#E2E6EC] text-slate-600'
          }`}
        >
          {t.common.all} ({summaries.length})
        </button>
        <button
          type="button"
          onClick={() => setLowOnly(true)}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
            lowOnly ? 'bg-amber-600 text-white' : 'bg-white border border-[#E2E6EC] text-slate-600'
          }`}
        >
          {t.stock.lowOnly} ({summaries.filter((s) => s.isLowStock).length})
        </button>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F6F7F9] border-b border-[#E2E6EC] text-xs text-slate-600">
                <th className="text-left px-4 py-3 font-semibold">{t.products.name}</th>
                <th className="text-right px-3 py-3 font-semibold">{t.stock.opening}</th>
                <th className="text-right px-3 py-3 font-semibold text-emerald-700">{t.stock.purchase}</th>
                <th className="text-right px-3 py-3 font-semibold text-emerald-700">{t.stock.salesReturn}</th>
                <th className="text-right px-3 py-3 font-semibold text-red-700">{t.stock.sold}</th>
                <th className="text-right px-3 py-3 font-semibold text-red-700">{t.stock.purchaseReturn}</th>
                <th className="text-right px-4 py-3 font-semibold text-[#0F2942]">{t.stock.closing}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((s) => (
                <tr key={s.product.id} className="hover:bg-[#F6F7F9]/60">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{s.product.name}</div>
                    <div className="text-xs text-slate-500">
                      {s.product.size} · {s.product.color} · {s.product.brand}
                    </div>
                  </td>
                  <td className="text-right px-3 py-3 font-mono tabular-nums">{s.openingStock}</td>
                  <td className="text-right px-3 py-3 font-mono tabular-nums text-emerald-700">
                    +{s.purchasedQty}
                  </td>
                  <td className="text-right px-3 py-3 font-mono tabular-nums text-emerald-700">
                    +{s.salesReturnQty}
                  </td>
                  <td className="text-right px-3 py-3 font-mono tabular-nums text-red-700">
                    −{s.soldQty}
                  </td>
                  <td className="text-right px-3 py-3 font-mono tabular-nums text-red-700">
                    −{s.purchaseReturnQty}
                  </td>
                  <td
                    className={`text-right px-4 py-3 font-mono font-bold tabular-nums ${
                      s.isLowStock ? 'text-amber-700' : 'text-[#0F2942]'
                    }`}
                  >
                    {s.closingStock}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {visible.map((s) => (
          <div key={s.product.id} className="bg-white border border-[#E2E6EC] rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="font-bold text-slate-900">{s.product.name}</div>
                <div className="text-xs text-slate-500">
                  {s.product.size} · {s.product.color}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`text-lg font-bold font-mono tabular-nums ${
                    s.isLowStock ? 'text-amber-700' : 'text-[#0F2942]'
                  }`}
                >
                  {s.closingStock}
                </div>
                <div className="text-[11px] text-slate-500">{t.stock.closing}</div>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center text-[11px] pt-2.5 border-t border-slate-100">
              <div>
                <div className="text-slate-500">Opn</div>
                <div className="font-mono font-semibold tabular-nums">{s.openingStock}</div>
              </div>
              <div>
                <div className="text-emerald-700">Pur</div>
                <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                  +{s.purchasedQty}
                </div>
              </div>
              <div>
                <div className="text-emerald-700">S.Ret</div>
                <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                  +{s.salesReturnQty}
                </div>
              </div>
              <div>
                <div className="text-red-700">Sold</div>
                <div className="font-mono font-semibold text-red-700 tabular-nums">
                  −{s.soldQty}
                </div>
              </div>
              <div>
                <div className="text-red-700">P.Ret</div>
                <div className="font-mono font-semibold text-red-700 tabular-nums">
                  −{s.purchaseReturnQty}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Return History */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-bold text-[#0F2942]">{t.stock.returnHistory}</h2>
        </div>
        {data.stockReturns.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">{t.common.noData}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.stockReturns.map((ret) => {
              const isSalesRet = ret.type === 'sales_return';
              return (
                <div key={ret.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSalesRet ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {isSalesRet ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {ret.productName} ({isSalesRet ? '+' : '−'}
                        {ret.qty})
                      </div>
                      <div className="text-xs text-slate-500">
                        {isSalesRet ? t.stock.salesReturnLabel : t.stock.purchaseReturnLabel} ·{' '}
                        {formatDateShort(ret.date)}
                        {ret.partyName ? ` · ${ret.partyName}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold text-sm text-slate-800 tabular-nums">
                      {formatINR(ret.totalAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteStockReturn(ret.id)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Log Return Modal */}
      {returnModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F2942]">
                {retType === 'sales_return'
                  ? t.stock.salesReturnLabel
                  : t.stock.purchaseReturnLabel}
              </h3>
              <button
                type="button"
                onClick={() => setReturnModal(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveReturn} className="p-5 space-y-3.5 pb-safe">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.sales.selectProduct}
                </label>
                <select
                  value={productId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  required
                >
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.size})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.qty}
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
                    {t.sales.rate} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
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
                    {t.stock.partyName}
                  </label>
                  <input
                    type="text"
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.stock.reason}
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReturnModal(false)}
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
