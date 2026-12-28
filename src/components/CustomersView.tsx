import React, { useMemo, useState } from 'react';
import { MessageCircle, Phone, Plus, Search, Trash2, X } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { CustomerLedgerSummary } from '../types';
import { computeCustomerLedgers, formatDateShort, formatINR, todayISO } from '../utils/calculations';

export const CustomersView: React.FC = () => {
  const { data, lang, saveCustomer, addCustomerPayment, deleteCustomerPayment, showToast } = useStore();
  const t = getT(lang);

  const [search, setSearch] = useState('');
  const [onlyDue, setOnlyDue] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [payLedger, setPayLedger] = useState<CustomerLedgerSummary | null>(null);
  const [viewLedger, setViewLedger] = useState<CustomerLedgerSummary | null>(null);

  // Add Customer form
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [openingUdhaar, setOpeningUdhaar] = useState('0');

  // Collect Payment form
  const [payDate, setPayDate] = useState(todayISO());
  const [payCash, setPayCash] = useState('');
  const [payUpi, setPayUpi] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const ledgers = useMemo(() => computeCustomerLedgers(data), [data]);
  const totalOutstanding = useMemo(
    () => ledgers.reduce((s, l) => s + Math.max(0, l.outstandingDue), 0),
    [ledgers]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledgers.filter((l) => {
      if (onlyDue && l.outstandingDue <= 0) return false;
      if (!q) return true;
      return (
        l.customer.name.toLowerCase().includes(q) ||
        l.customer.mobile.includes(q) ||
        l.customer.address.toLowerCase().includes(q)
      );
    });
  }, [ledgers, search, onlyDue]);

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveCustomer({
      name: name.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      openingUdhaar: Math.max(0, Number(openingUdhaar) || 0),
      notes: '',
    });
    setName('');
    setMobile('');
    setAddress('');
    setOpeningUdhaar('0');
    setAddOpen(false);
    showToast(t.common.saved);
  };

  const handleCollectPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payLedger) return;
    const c = Math.max(0, Number(payCash) || 0);
    const u = Math.max(0, Number(payUpi) || 0);
    if (c + u <= 0) return;

    addCustomerPayment({
      date: payDate,
      customerId: payLedger.customer.id,
      customerName: payLedger.customer.name,
      cashAmount: c,
      upiAmount: u,
      totalAmount: c + u,
      notes: payNotes.trim(),
    });
    setPayLedger(null);
    setPayCash('');
    setPayUpi('');
    setPayNotes('');
    showToast(t.common.saved);
  };

  const makeReminderUrl = (ledger: CustomerLedgerSummary) => {
    const phone = ledger.customer.mobile.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `नमस्ते ${ledger.customer.name},\n` +
        `${data.settings.shopName || 'MAHARANI TIRPAL'} से आपका कुल बकाया (Udhaar) राशि ${formatINR(
          ledger.outstandingDue
        )} है। कृपया सुविधा अनुसार भुगतान करने का कष्ट करें।\n` +
        (data.settings.upiId ? `UPI ID: ${data.settings.upiId}\n` : '') +
        `धन्यवाद!`
    );
    return phone.length >= 10
      ? `https://wa.me/91${phone.slice(-10)}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
  };

  return (
    <div className="space-y-4">
      {/* Total Outstanding Banner */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-slate-500">{t.dashboard.totalCredit}</div>
          <div className="text-2xl lg:text-3xl font-bold font-mono text-amber-700 tabular-nums mt-0.5">
            {formatINR(totalOutstanding)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {ledgers.filter((l) => l.outstandingDue > 0).length} / {ledgers.length} {t.nav.customers}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.customers.addCustomer}</span>
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyDue(false)}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold ${
              !onlyDue ? 'bg-[#0F2942] text-white' : 'bg-white border border-[#E2E6EC] text-slate-600'
            }`}
          >
            {t.common.all}
          </button>
          <button
            type="button"
            onClick={() => setOnlyDue(true)}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold ${
              onlyDue ? 'bg-amber-600 text-white' : 'bg-white border border-[#E2E6EC] text-slate-600'
            }`}
          >
            {t.customers.onlyDue}
          </button>
        </div>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-8 text-center text-sm text-slate-500">
          {t.customers.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((ledger) => (
            <div key={ledger.customer.id} className="bg-white border border-[#E2E6EC] rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 truncate">{ledger.customer.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                    {[ledger.customer.mobile, ledger.customer.address].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-mono font-bold text-lg tabular-nums ${
                      ledger.outstandingDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatINR(ledger.outstandingDue)}
                  </div>
                  <div className="text-[11px] text-slate-500">{t.customers.due}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
                <div>
                  <div className="text-slate-500">{t.customers.totalBilled}</div>
                  <div className="font-mono font-semibold text-slate-800 tabular-nums">
                    {formatINR(ledger.totalBilled + ledger.customer.openingUdhaar)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t.customers.totalPaid}</div>
                  <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatINR(ledger.totalPaid)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t.reports.totalBills}</div>
                  <div className="font-mono font-semibold text-slate-800 tabular-nums">
                    {ledger.billCount}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setPayLedger(ledger);
                    setPayDate(todayISO());
                    setPayCash(ledger.outstandingDue > 0 ? String(ledger.outstandingDue) : '');
                    setPayUpi('0');
                    setPayNotes('');
                  }}
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0F2942] text-white text-xs font-semibold"
                >
                  {t.customers.collectPayment}
                </button>
                <button
                  type="button"
                  onClick={() => setViewLedger(ledger)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#EBF1F7] text-[#0F2942] text-xs font-semibold"
                >
                  {t.customers.statement}
                </button>
                {ledger.customer.mobile && (
                  <a
                    href={`tel:${ledger.customer.mobile}`}
                    aria-label={t.customers.call}
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E2E6EC] flex items-center justify-center text-slate-700 hover:bg-slate-50"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
                {ledger.outstandingDue > 0 && (
                  <a
                    href={makeReminderUrl(ledger)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.customers.remind}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center hover:bg-emerald-100"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Customer Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F2942]">{t.customers.addCustomer}</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-5 space-y-3.5 pb-safe">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.name} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.mobile}
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.address}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.openingUdhaar} (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={openingUdhaar}
                  onChange={(e) => setOpeningUdhaar(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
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

      {/* Collect Payment Modal */}
      {payLedger && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#0F2942]">{t.customers.collectPayment}</h3>
                <p className="text-xs text-slate-500">
                  {payLedger.customer.name} · {t.customers.due}: {formatINR(payLedger.outstandingDue)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayLedger(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCollectPayment} className="p-5 space-y-3.5 pb-safe">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.common.date}
                </label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-700 mb-1">
                    {t.common.cash} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payCash}
                    onChange={(e) => setPayCash(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                    {t.common.upi} (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payUpi}
                    onChange={(e) => setPayUpi(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder={`${t.common.notes} (${t.common.optional})`}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0F2942] text-white text-sm font-semibold"
              >
                {t.common.save} · {formatINR((Number(payCash) || 0) + (Number(payUpi) || 0))}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Statement Modal */}
      {viewLedger && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#0F2942]">{viewLedger.customer.name}</h3>
                <p className="text-xs text-slate-500">
                  {t.customers.due}: <span className="font-mono font-bold text-amber-700">{formatINR(viewLedger.outstandingDue)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewLedger(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 space-y-4 pb-safe">
              {viewLedger.customer.openingUdhaar > 0 && (
                <div className="flex justify-between text-sm bg-[#F6F7F9] px-3.5 py-2.5 rounded-xl">
                  <span className="text-slate-600">{t.customers.openingUdhaar}</span>
                  <span className="font-mono font-semibold text-amber-700">
                    {formatINR(viewLedger.customer.openingUdhaar)}
                  </span>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-slate-500 mb-2">{t.sales.history}</h4>
                <div className="divide-y divide-slate-100 border border-[#E2E6EC] rounded-xl overflow-hidden">
                  {data.sales
                    .filter((s) => s.customerId === viewLedger.customer.id)
                    .map((s) => (
                      <div key={s.id} className="px-3.5 py-2.5 flex justify-between text-xs">
                        <div>
                          <div className="font-mono font-semibold text-slate-900">
                            {s.invoiceNo} · {formatDateShort(s.date)}
                          </div>
                          <div className="text-slate-500">
                            {t.common.paid}: {formatINR(s.cashPaid + s.upiPaid)}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-bold text-[#0F2942]">{formatINR(s.totalAmount)}</div>
                          {s.creditAmount > 0 && (
                            <div className="text-amber-700">Due: {formatINR(s.creditAmount)}</div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 mb-2">{t.payments.recoveryIn}</h4>
                {data.customerPayments.filter((p) => p.customerId === viewLedger.customer.id).length === 0 ? (
                  <p className="text-xs text-slate-400">{t.common.noData}</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-[#E2E6EC] rounded-xl overflow-hidden">
                    {data.customerPayments
                      .filter((p) => p.customerId === viewLedger.customer.id)
                      .map((p) => (
                        <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-mono text-slate-900">{formatDateShort(p.date)}</div>
                            <div className="text-slate-500">
                              Cash: {formatINR(p.cashAmount)} · UPI: {formatINR(p.upiAmount)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-700 tabular-nums">
                              +{formatINR(p.totalAmount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteCustomerPayment(p.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600"
                              aria-label={t.common.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
