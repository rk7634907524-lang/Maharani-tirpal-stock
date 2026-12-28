import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { getT, PRODUCT_TYPE_LABELS } from '../i18n';
import { useStore } from '../store/useStore';
import { Product, ProductType } from '../types';
import { computeStockSummaries, formatINR } from '../utils/calculations';

const PRODUCT_TYPES: ProductType[] = [
  'HDPE',
  'Silpaulin',
  'PVC',
  'Canvas',
  'TruckCover',
  'Agri',
  'Other',
];

const EMPTY_FORM = {
  id: '',
  name: '',
  brand: '',
  type: 'HDPE' as ProductType,
  size: '',
  color: '',
  gsm: '',
  purchasePrice: '',
  sellingPrice: '',
  openingStock: '',
  lowStockAlert: '10',
  unit: 'pcs',
};

export const ProductsView: React.FC = () => {
  const { data, lang, saveProduct, deleteProduct, showToast } = useStore();
  const t = getT(lang);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const stockSummaries = useMemo(() => computeStockSummaries(data), [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockSummaries.filter(({ product }) => {
      if (typeFilter !== 'ALL' && product.type !== typeFilter) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.size.toLowerCase().includes(q) ||
        product.color.toLowerCase().includes(q)
      );
    });
  }, [stockSummaries, search, typeFilter]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand,
      type: p.type,
      size: p.size,
      color: p.color,
      gsm: p.gsm,
      purchasePrice: String(p.purchasePrice),
      sellingPrice: String(p.sellingPrice),
      openingStock: String(p.openingStock),
      lowStockAlert: String(p.lowStockAlert),
      unit: p.unit || 'pcs',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    saveProduct({
      id: form.id || undefined,
      name: form.name.trim(),
      brand: form.brand.trim() || 'Standard',
      type: form.type,
      size: form.size.trim() || 'Standard',
      color: form.color.trim() || 'Blue',
      gsm: form.gsm.trim(),
      purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(form.sellingPrice) || 0),
      openingStock: Math.max(0, Number(form.openingStock) || 0),
      lowStockAlert: Math.max(0, Number(form.lowStockAlert) || 0),
      unit: form.unit.trim() || 'pcs',
    });
    setModalOpen(false);
    showToast(t.common.saved);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E2E6EC] text-sm focus:outline-none focus:border-[#0F2942]"
          />
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>{t.products.addProduct}</span>
        </button>
      </div>

      {/* Interactive Type Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setTypeFilter('ALL')}
          className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
            typeFilter === 'ALL'
              ? 'bg-[#0F2942] text-white'
              : 'bg-white border border-[#E2E6EC] text-slate-600'
          }`}
        >
          {t.common.all} ({stockSummaries.length})
        </button>
        {PRODUCT_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTypeFilter(type)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              typeFilter === type
                ? 'bg-[#0F2942] text-white'
                : 'bg-white border border-[#E2E6EC] text-slate-600'
            }`}
          >
            {PRODUCT_TYPE_LABELS[type][lang]}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-500">{t.products.empty}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(({ product, closingStock, isLowStock }) => {
            const margin = product.sellingPrice - product.purchasePrice;
            return (
              <div
                key={product.id}
                className="bg-white border border-[#E2E6EC] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {[
                          product.brand,
                          PRODUCT_TYPE_LABELS[product.type][lang],
                          product.gsm,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono font-bold text-base tabular-nums ${
                          isLowStock ? 'text-amber-700' : 'text-[#0F2942]'
                        }`}
                      >
                        {closingStock} {product.unit}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isLowStock ? t.stock.lowOnly : t.products.available}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 mt-2">
                    {product.size} · {product.color}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="grid grid-cols-3 gap-3 text-xs flex-1">
                    <div>
                      <div className="text-slate-500">{lang === 'hi' ? 'खरीद' : 'Buy'}</div>
                      <div className="font-mono font-semibold text-slate-800 tabular-nums">
                        {formatINR(product.purchasePrice)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">{lang === 'hi' ? 'बिक्री' : 'Sell'}</div>
                      <div className="font-mono font-semibold text-[#0F2942] tabular-nums">
                        {formatINR(product.sellingPrice)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">{lang === 'hi' ? 'लाभ' : 'Profit'}</div>
                      <div
                        className={`font-mono font-semibold tabular-nums ${
                          margin >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {formatINR(margin)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-[#E2E6EC] flex items-center justify-center text-slate-600 hover:text-[#0F2942] hover:bg-slate-50"
                      aria-label={t.common.edit}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(product.id)}
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-[#E2E6EC] flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <h2 className="font-bold text-base text-[#0F2942]">
                {form.id ? t.products.editProduct : t.products.addProduct}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-3.5 pb-safe">
              <Field label={t.products.name} required>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputCls}
                  placeholder="e.g. HDPE Royal Blue Tarpaulin"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.products.brand}>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className={inputCls}
                    placeholder="Supreme / Maharani"
                  />
                </Field>
                <Field label={t.products.type}>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
                    className={inputCls}
                  >
                    {PRODUCT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {PRODUCT_TYPE_LABELS[type][lang]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Field label={t.products.size}>
                  <input
                    type="text"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className={inputCls}
                    placeholder="18×24 ft"
                  />
                </Field>
                <Field label={t.products.color}>
                  <input
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className={inputCls}
                    placeholder="Blue"
                  />
                </Field>
                <Field label={t.products.gsm}>
                  <input
                    type="text"
                    value={form.gsm}
                    onChange={(e) => setForm({ ...form, gsm: e.target.value })}
                    className={inputCls}
                    placeholder="150 GSM"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.products.purchasePrice} required>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.purchasePrice}
                    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label={t.products.sellingPrice} required>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.sellingPrice}
                    onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.products.openingStock}>
                  <input
                    type="number"
                    min="0"
                    value={form.openingStock}
                    onChange={(e) => setForm({ ...form, openingStock: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label={t.products.lowStockAlert}>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockAlert}
                    onChange={(e) => setForm({ ...form, lowStockAlert: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </Field>
              </div>
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[#E2E6EC] text-sm font-semibold text-slate-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0F2942] text-white text-sm font-semibold hover:bg-[#173B5E]"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-xs w-full space-y-4">
            <p className="text-sm font-semibold text-slate-900">{t.common.confirmDelete}</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmId(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#E2E6EC] text-sm font-semibold"
              >
                {t.common.no}
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProduct(confirmId);
                  setConfirmId(null);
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

const inputCls =
  'w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#0F2942]';

const Field: React.FC<{ label: string; required?: boolean; children: React.ReactNode }> = ({
  label,
  required,
  children,
}) => (
  <label className="block">
    <span className="block text-xs font-semibold text-slate-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </span>
    {children}
  </label>
);
