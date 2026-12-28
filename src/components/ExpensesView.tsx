import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { EXPENSE_CATEGORY_LABELS, getT } from '../i18n';
import { useStore } from '../store/useStore';
import { ExpenseCategory } from '../types';
import { currentMonthISO, formatDateShort, formatINR, todayISO } from '../utils/calculations';

const CATEGORIES: ExpenseCategory[] = [
  'rent',
  'wages',
  'transport',
  'electricity',
  'packaging',
  'other',
];

export const ExpensesView: React.FC = () => {
  const { data, lang, addExpense, deleteExpense, showToast } = useStore();
  const t = getT(lang);

  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState<ExpenseCategory>('rent');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi'>('cash');
  const [notes, setNotes] = useState('');

  const month = currentMonthISO();
  const monthTotal = useMemo(
    () =>
      data.expenses
        .filter((e) => e.date.slice(0, 7) === month)
        .reduce((s, e) => s + e.amount, 0),
    [data.expenses, month]
  );

  const visible = useMemo(
    () =>
      catFilter === 'ALL'
        ? data.expenses
        : data.expenses.filter((e) => e.category === catFilter),
    [data.expenses, catFilter]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    data.expenses
      .filter((e) => e.date.slice(0, 7) === month)
      .forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
    return map;
  }, [data.expenses, month]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    addExpense({
      date,
      category,
      title: title.trim() || EXPENSE_CATEGORY_LABELS[category][lang],
      amount: amt,
      paymentMode,
      notes: notes.trim(),
    });
    setModalOpen(false);
    setTitle('');
    setAmount('');
    setNotes('');
    showToast(t.common.saved);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-slate-500">
            {t.expenses.totalMonth} ({month})
          </div>
          <div className="text-2xl lg:text-3xl font-bold font-mono text-red-700 tabular-nums mt-0.5">
            {formatINR(monthTotal)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDate(todayISO());
            setModalOpen(true);
          }}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.expenses.addExpense}</span>
        </button>
      </div>

      {/* Category Totals Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCatFilter('ALL')}
          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
            catFilter === 'ALL'
              ? 'bg-[#0F2942] text-white'
              : 'bg-white border border-[#E2E6EC] text-slate-700'
          }`}
        >
          {t.common.all} ({data.expenses.length})
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              catFilter === cat
                ? 'bg-[#0F2942] text-white'
                : 'bg-white border border-[#E2E6EC] text-slate-700'
            }`}
          >
            {EXPENSE_CATEGORY_LABELS[cat][lang]} · {formatINR(categoryTotals.get(cat) ?? 0)}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-8 text-center text-sm text-slate-500">
          {t.expenses.empty}
        </div>
      ) : (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl divide-y divide-slate-100 overflow-hidden">
          {visible.map((exp) => (
            <div key={exp.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 truncate">{exp.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {EXPENSE_CATEGORY_LABELS[exp.category][lang]} · {formatDateShort(exp.date)} ·{' '}
                  {exp.paymentMode === 'cash' ? t.common.cash : t.common.upi}
                  {exp.notes ? ` · ${exp.notes}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono font-bold text-base text-red-700 tabular-nums">
                  −{formatINR(exp.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => deleteExpense(exp.id)}
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-[#E2E6EC] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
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
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F2942]">{t.expenses.addExpense}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 pb-safe">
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
                    {t.expenses.category}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {EXPENSE_CATEGORY_LABELS[c][lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.expenses.expenseTitle}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={EXPENSE_CATEGORY_LABELS[category][lang]}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.amount} (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.expenses.mode}
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F6F7F9] rounded-xl min-h-[44px]">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('cash')}
                      className={`rounded-lg text-xs font-semibold ${
                        paymentMode === 'cash' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.common.cash}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMode('upi')}
                      className={`rounded-lg text-xs font-semibold ${
                        paymentMode === 'upi' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.common.upi}
                    </button>
                  </div>
                </div>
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
