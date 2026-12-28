import React, { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import {
  computePnLForSalesAndExpenses,
  computeStockSummaries,
  formatDateShort,
  formatINR,
  isDateInPeriod,
  todayISO,
} from '../utils/calculations';
import { exportFullExcelWorkbook, exportSalesCsv } from '../utils/export';

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';
type ReportTab = 'sales' | 'stock' | 'cash' | 'profit';

export const ReportsView: React.FC = () => {
  const { data, lang, showToast } = useStore();
  const t = getT(lang);

  const [period, setPeriod] = useState<Period>('monthly');
  const [reportTab, setReportTab] = useState<ReportTab>('sales');
  const [anchorDate, setAnchorDate] = useState(todayISO());

  const salesSubset = useMemo(
    () => data.sales.filter((s) => isDateInPeriod(s.date, period, anchorDate)),
    [data.sales, period, anchorDate]
  );

  const recoverySubset = useMemo(
    () => data.customerPayments.filter((p) => isDateInPeriod(p.date, period, anchorDate)),
    [data.customerPayments, period, anchorDate]
  );

  const purchaseSubset = useMemo(
    () => data.purchases.filter((p) => isDateInPeriod(p.date, period, anchorDate)),
    [data.purchases, period, anchorDate]
  );

  const expenseSubset = useMemo(
    () => data.expenses.filter((e) => isDateInPeriod(e.date, period, anchorDate)),
    [data.expenses, period, anchorDate]
  );

  const pnl = useMemo(
    () =>
      computePnLForSalesAndExpenses(
        data,
        salesSubset,
        (d) => isDateInPeriod(d, period, anchorDate),
        (d) => isDateInPeriod(d, period, anchorDate)
      ),
    [data, salesSubset, period, anchorDate]
  );

  const stockSummaries = useMemo(() => computeStockSummaries(data), [data]);

  const cashMetrics = useMemo(() => {
    const salesCash = salesSubset.reduce((s, x) => s + x.cashPaid, 0);
    const salesUpi = salesSubset.reduce((s, x) => s + x.upiPaid, 0);
    const salesCredit = salesSubset.reduce((s, x) => s + x.creditAmount, 0);
    const recCash = recoverySubset.reduce((s, x) => s + x.cashAmount, 0);
    const recUpi = recoverySubset.reduce((s, x) => s + x.upiAmount, 0);
    const purCash = purchaseSubset.reduce((s, x) => s + x.cashPaid, 0);
    const purUpi = purchaseSubset.reduce((s, x) => s + x.upiPaid, 0);
    const expCash = expenseSubset
      .filter((e) => e.paymentMode === 'cash')
      .reduce((s, e) => s + e.amount, 0);
    const expUpi = expenseSubset
      .filter((e) => e.paymentMode === 'upi')
      .reduce((s, e) => s + e.amount, 0);
    const totalBilled = salesSubset.reduce((s, x) => s + x.totalAmount, 0);
    const collected = salesCash + salesUpi;
    return {
      salesCash,
      salesUpi,
      salesCredit,
      recCash,
      recUpi,
      purCash,
      purUpi,
      expCash,
      expUpi,
      netCash: salesCash + recCash - purCash - expCash,
      netUpi: salesUpi + recUpi - purUpi - expUpi,
      collectionRate: totalBilled > 0 ? (collected / totalBilled) * 100 : 100,
    };
  }, [salesSubset, recoverySubset, purchaseSubset, expenseSubset]);

  const avgBill = salesSubset.length > 0 ? pnl.revenue / salesSubset.length : 0;

  return (
    <div className="space-y-4">
      {/* Export Actions Bar */}
      <div className="no-print bg-white border border-[#E2E6EC] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0F2942]">{t.reports.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.reports.downloadHint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportFullExcelWorkbook(data);
              showToast('Excel (.xlsx) downloaded');
            }}
            className="min-h-[42px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t.reports.downloadExcel}</span>
          </button>
          <button
            type="button"
            onClick={() => exportSalesCsv(data)}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-slate-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileDown className="w-4 h-4" />
            <span>{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#0F2942] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>{t.reports.downloadPdf}</span>
          </button>
        </div>
      </div>

      {/* Period & Date Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-xl overflow-x-auto no-scrollbar">
          {(['daily', 'weekly', 'monthly', 'yearly'] as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                period === p ? 'bg-[#0F2942] text-white' : 'text-slate-600'
              }`}
            >
              {t.reports[p]}
            </button>
          ))}
        </div>

        <input
          type="date"
          value={anchorDate}
          onChange={(e) => setAnchorDate(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-[#E2E6EC] text-sm font-mono"
        />
      </div>

      {/* Report Type Tabs */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            ['sales', t.reports.salesReport],
            ['stock', t.reports.stockReport],
            ['cash', t.reports.cashReport],
            ['profit', t.reports.profitReport],
          ] as [ReportTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setReportTab(id)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap ${
              reportTab === id
                ? 'bg-[#EBF1F7] text-[#0F2942] border border-[#0F2942]/30'
                : 'bg-white border border-[#E2E6EC] text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Print Header */}
      <div className="print-only mb-4 pb-3 border-b border-slate-300">
        <h1 className="text-xl font-bold">{data.settings.shopName || 'MAHARANI TIRPAL'}</h1>
        <p className="text-xs text-slate-600">
          {t.reports[reportTab === 'sales' ? 'salesReport' : reportTab === 'stock' ? 'stockReport' : reportTab === 'cash' ? 'cashReport' : 'profitReport']} ·{' '}
          {t.reports[period]} ({formatDateShort(anchorDate)})
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MiniStat label={t.pnl.revenue} value={formatINR(pnl.revenue)} color="text-[#0F2942]" />
        <MiniStat label={t.reports.totalBills} value={String(salesSubset.length)} color="text-slate-800" />
        <MiniStat label={t.reports.avgBill} value={formatINR(avgBill)} color="text-slate-800" />
        <MiniStat
          label={t.pnl.netProfit}
          value={formatINR(pnl.netProfit)}
          color={pnl.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}
        />
      </div>

      {/* Active Report Content */}
      <div className="print-card bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        {reportTab === 'sales' && (
          <div className="overflow-x-auto">
            {salesSubset.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F6F7F9] border-b border-[#E2E6EC] text-xs text-slate-600">
                    <th className="text-left px-4 py-3 font-semibold">{t.sales.invoiceNo}</th>
                    <th className="text-left px-3 py-3 font-semibold">{t.common.date}</th>
                    <th className="text-left px-3 py-3 font-semibold">{t.sales.customerName}</th>
                    <th className="text-right px-3 py-3 font-semibold">{t.common.cash}</th>
                    <th className="text-right px-3 py-3 font-semibold">{t.common.upi}</th>
                    <th className="text-right px-3 py-3 font-semibold">{t.common.credit}</th>
                    <th className="text-right px-4 py-3 font-semibold">{t.common.total}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesSubset.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{s.invoiceNo}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">{formatDateShort(s.date)}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">{s.customerName}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatINR(s.cashPaid)}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatINR(s.upiPaid)}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-700">{formatINR(s.creditAmount)}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#0F2942]">{formatINR(s.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {reportTab === 'stock' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F6F7F9] border-b border-[#E2E6EC] text-xs text-slate-600">
                  <th className="text-left px-4 py-3 font-semibold">{t.products.name}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.stock.opening}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.stock.purchase}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.stock.sold}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.stock.closing}</th>
                  <th className="text-right px-4 py-3 font-semibold">{t.stock.totalCostValue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockSummaries.map((s) => (
                  <tr key={s.product.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{s.product.name}</div>
                      <div className="text-xs text-slate-500">{s.product.size} · {s.product.brand}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{s.openingStock}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">+{s.purchasedQty}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-700">−{s.soldQty}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">{s.closingStock}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatINR(s.stockValueAtCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'cash' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-[#F6F7F9] rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-[#0F2942]">{t.common.cash}</h3>
              <Row label={t.payments.salesIn} value={formatINR(cashMetrics.salesCash)} />
              <Row label={t.payments.recoveryIn} value={formatINR(cashMetrics.recCash)} />
              <Row label={t.payments.purchaseOut} value={`−${formatINR(cashMetrics.purCash)}`} />
              <Row label={t.payments.expenseOut} value={`−${formatINR(cashMetrics.expCash)}`} />
              <div className="pt-2 border-t border-slate-300 flex justify-between font-bold text-emerald-700">
                <span>{t.payments.netCashFlow}</span>
                <span className="font-mono tabular-nums">{formatINR(cashMetrics.netCash)}</span>
              </div>
            </div>
            <div className="bg-[#F6F7F9] rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-[#0F2942]">{t.common.upi}</h3>
              <Row label={t.payments.salesIn} value={formatINR(cashMetrics.salesUpi)} />
              <Row label={t.payments.recoveryIn} value={formatINR(cashMetrics.recUpi)} />
              <Row label={t.payments.purchaseOut} value={`−${formatINR(cashMetrics.purUpi)}`} />
              <Row label={t.payments.expenseOut} value={`−${formatINR(cashMetrics.expUpi)}`} />
              <div className="pt-2 border-t border-slate-300 flex justify-between font-bold text-[#0F2942]">
                <span>{t.payments.netUpiFlow}</span>
                <span className="font-mono tabular-nums">{formatINR(cashMetrics.netUpi)}</span>
              </div>
            </div>
          </div>
        )}

        {reportTab === 'profit' && (
          <div className="p-5 space-y-3 text-sm max-w-lg">
            <Row label={t.pnl.revenue} value={formatINR(pnl.revenue)} bold />
            <Row label={t.pnl.cogs} value={`−${formatINR(pnl.cogs)}`} />
            <div className="pt-2 border-t border-slate-200">
              <Row
                label={`${t.pnl.grossProfit} (${pnl.marginPercent.toFixed(1)}%)`}
                value={formatINR(pnl.grossProfit)}
                bold
                color="text-emerald-700"
              />
            </div>
            <Row label={t.pnl.expenses} value={`−${formatINR(pnl.expenses)}`} color="text-red-700" />
            <div className="pt-3 border-t-2 border-slate-300">
              <Row
                label={`${t.pnl.netProfit} (${pnl.netMarginPercent.toFixed(1)}%)`}
                value={formatINR(pnl.netProfit)}
                bold
                color={pnl.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}
              />
            </div>
            <p className="text-xs text-slate-500 pt-2">
              {t.reports.collectionRate}: <span className="font-mono font-semibold">{cashMetrics.collectionRate.toFixed(1)}%</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const MiniStat: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="bg-white border border-[#E2E6EC] rounded-2xl p-3.5">
    <div className="text-[11px] text-slate-500">{label}</div>
    <div className={`text-lg lg:text-xl font-bold font-mono tabular-nums mt-0.5 ${color}`}>
      {value}
    </div>
  </div>
);

const Row: React.FC<{ label: string; value: string; bold?: boolean; color?: string }> = ({
  label,
  value,
  bold,
  color,
}) => (
  <div className={`flex justify-between gap-2 ${bold ? 'font-bold' : ''}`}>
    <span className="text-slate-700">{label}</span>
    <span className={`font-mono tabular-nums ${color || 'text-slate-900'}`}>{value}</span>
  </div>
);
