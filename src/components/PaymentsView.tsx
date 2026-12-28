import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, IndianRupee, Smartphone } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import {
  computeCashAndUpiTotals,
  computeCustomerLedgers,
  formatDateShort,
  formatINR,
} from '../utils/calculations';

interface PaymentTx {
  id: string;
  date: string;
  direction: 'in' | 'out';
  title: string;
  subtitle: string;
  cash: number;
  upi: number;
  credit: number;
}

export const PaymentsView: React.FC = () => {
  const { data, lang } = useStore();
  const t = getT(lang);
  const [modeFilter, setModeFilter] = useState<'all' | 'cash' | 'upi' | 'credit'>('all');

  const totals = useMemo(() => computeCashAndUpiTotals(data), [data]);
  const customerDue = useMemo(
    () =>
      computeCustomerLedgers(data).reduce(
        (s, l) => s + Math.max(0, l.outstandingDue),
        0
      ),
    [data]
  );

  const transactions = useMemo<PaymentTx[]>(() => {
    const list: PaymentTx[] = [];
    data.sales.forEach((s) =>
      list.push({
        id: `s-${s.id}`,
        date: s.date,
        direction: 'in',
        title: `${t.nav.sales}: ${s.customerName}`,
        subtitle: s.invoiceNo,
        cash: s.cashPaid,
        upi: s.upiPaid,
        credit: s.creditAmount,
      })
    );
    data.customerPayments.forEach((p) =>
      list.push({
        id: `cp-${p.id}`,
        date: p.date,
        direction: 'in',
        title: `${t.payments.recoveryIn}: ${p.customerName}`,
        subtitle: p.notes || 'Khata Jama',
        cash: p.cashAmount,
        upi: p.upiAmount,
        credit: 0,
      })
    );
    data.purchases.forEach((p) =>
      list.push({
        id: `pur-${p.id}`,
        date: p.date,
        direction: 'out',
        title: `${t.nav.purchases}: ${p.supplierName}`,
        subtitle: p.billNo,
        cash: p.cashPaid,
        upi: p.upiPaid,
        credit: p.creditAmount,
      })
    );
    data.expenses.forEach((e) =>
      list.push({
        id: `e-${e.id}`,
        date: e.date,
        direction: 'out',
        title: `${t.nav.expenses}: ${e.title}`,
        subtitle: e.notes || e.category,
        cash: e.paymentMode === 'cash' ? e.amount : 0,
        upi: e.paymentMode === 'upi' ? e.amount : 0,
        credit: 0,
      })
    );
    return list
      .filter((tx) => {
        if (modeFilter === 'cash') return tx.cash > 0;
        if (modeFilter === 'upi') return tx.upi > 0;
        if (modeFilter === 'credit') return tx.credit > 0;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, modeFilter, t]);

  return (
    <div className="space-y-4">
      {/* Cash & UPI Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.payments.netCashFlow}</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-xl lg:text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
            {formatINR(totals.netCash)}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            +{formatINR(totals.cashIn)} / −{formatINR(totals.cashOut)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.payments.netUpiFlow}</span>
            <Smartphone className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-xl lg:text-2xl font-bold font-mono text-[#0F2942] tabular-nums mt-1">
            {formatINR(totals.netUpi)}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            +{formatINR(totals.upiIn)} / −{formatINR(totals.upiOut)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4">
          <div className="text-xs text-slate-500">{t.payments.pendingCustomer}</div>
          <div className="text-xl lg:text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1">
            {formatINR(customerDue)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4">
          <div className="text-xs text-slate-500">{t.payments.pendingSupplier}</div>
          <div className="text-xl lg:text-2xl font-bold font-mono text-red-700 tabular-nums mt-1">
            {formatINR(totals.supplierDue)}
          </div>
        </div>
      </div>

      {/* Mode Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(['all', 'cash', 'upi', 'credit'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModeFilter(m)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap ${
              modeFilter === m
                ? 'bg-[#0F2942] text-white'
                : 'bg-white border border-[#E2E6EC] text-slate-600'
            }`}
          >
            {m === 'all'
              ? t.payments.allModes
              : m === 'cash'
              ? t.common.cash
              : m === 'upi'
              ? t.common.upi
              : t.common.credit}
          </button>
        ))}
      </div>

      {/* Unified Ledger */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-bold text-[#0F2942]">{t.payments.ledger}</h2>
        </div>
        {transactions.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => {
              const totalPaid = tx.cash + tx.upi;
              return (
                <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.direction === 'in'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {tx.direction === 'in' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{tx.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatDateShort(tx.date)} · {tx.subtitle}
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                        {[
                          tx.cash > 0 ? `Cash: ${formatINR(tx.cash)}` : '',
                          tx.upi > 0 ? `UPI: ${formatINR(tx.upi)}` : '',
                          tx.credit > 0 ? `Udhaar: ${formatINR(tx.credit)}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`font-mono font-bold text-sm tabular-nums shrink-0 ${
                      tx.direction === 'in' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {tx.direction === 'in' ? '+' : '−'}
                    {formatINR(totalPaid > 0 ? totalPaid : tx.credit)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
