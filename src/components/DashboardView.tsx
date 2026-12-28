import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  IndianRupee,
  PackagePlus,
  ReceiptIndianRupee,
  ShoppingCart,
  Smartphone,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { Sale, TabRoute } from '../types';
import {
  computeCashAndUpiTotals,
  computeCustomerLedgers,
  computePnLForSalesAndExpenses,
  computeStockSummaries,
  currentMonthISO,
  formatDateShort,
  formatINR,
  getMonthlySeries,
  todayISO,
} from '../utils/calculations';
import { InvoiceModal } from './InvoiceModal';

interface DashboardViewProps {
  onNavigate: (tab: TabRoute) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { data, lang } = useStore();
  const t = getT(lang);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const today = todayISO();
  const month = currentMonthISO();

  const stockSummaries = useMemo(() => computeStockSummaries(data), [data]);
  const totalStockPieces = useMemo(
    () => stockSummaries.reduce((sum, s) => sum + Math.max(0, s.closingStock), 0),
    [stockSummaries]
  );
  const totalStockValue = useMemo(
    () => stockSummaries.reduce((sum, s) => sum + s.stockValueAtCost, 0),
    [stockSummaries]
  );
  const lowStockItems = useMemo(
    () => stockSummaries.filter((s) => s.isLowStock),
    [stockSummaries]
  );

  const todaySalesTotal = useMemo(
    () =>
      data.sales
        .filter((s) => s.date === today)
        .reduce((sum, s) => sum + s.totalAmount, 0),
    [data.sales, today]
  );

  const cashUpi = useMemo(() => computeCashAndUpiTotals(data), [data]);
  const customerLedgers = useMemo(() => computeCustomerLedgers(data), [data]);
  const totalUdhaar = useMemo(
    () =>
      customerLedgers.reduce(
        (sum, c) => sum + Math.max(0, c.outstandingDue),
        0
      ),
    [customerLedgers]
  );

  const monthPnL = useMemo(() => {
    const monthSales = data.sales.filter((s) => s.date.slice(0, 7) === month);
    return computePnLForSalesAndExpenses(
      data,
      monthSales,
      (date) => date.slice(0, 7) === month,
      (date) => date.slice(0, 7) === month
    );
  }, [data, month]);

  const monthlySeries = useMemo(() => getMonthlySeries(data, 6), [data]);
  const recentSales = data.sales.slice(0, 5);
  const topDueCustomers = customerLedgers.filter((c) => c.outstandingDue > 0).slice(0, 4);

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Primary Hero Metric Card: Monthly Net Profit */}
      <div className="bg-[#0F2942] text-white rounded-2xl p-5 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-300">
              {t.dashboard.monthNetProfit} · {month}
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-3xl lg:text-4xl font-bold font-mono tabular-nums tracking-tight">
                {formatINR(monthPnL.netProfit)}
              </span>
              <span
                className={`text-xs font-semibold flex items-center gap-1 ${
                  monthPnL.netProfit >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {monthPnL.netProfit >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {monthPnL.netProfit >= 0 ? t.pnl.profit : t.pnl.loss}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-2 font-mono tabular-nums">
              {t.dashboard.monthSales}: {formatINR(monthPnL.revenue)} · {t.dashboard.monthGrossProfit}:{' '}
              {formatINR(monthPnL.grossProfit)} · {t.dashboard.monthExpenses}:{' '}
              {formatINR(monthPnL.expenses)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('sales')}
            className="min-h-[48px] px-5 rounded-xl bg-[#C98A1C] hover:bg-[#b57b16] text-white font-semibold text-sm flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition"
          >
            <ReceiptIndianRupee className="w-4.5 h-4.5" />
            <span>{t.dashboard.newSale}</span>
          </button>
        </div>
      </div>

      {/* Core 6-KPI Grid (2 cols mobile, 3 cols desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
        <KpiCard
          label={t.dashboard.todaySales}
          value={formatINR(todaySalesTotal)}
          sub={`${data.sales.filter((s) => s.date === today).length} ${t.reports.totalBills}`}
          icon={ReceiptIndianRupee}
          accent="text-[#0F2942]"
          onClick={() => onNavigate('sales')}
        />
        <KpiCard
          label={t.dashboard.totalStock}
          value={`${totalStockPieces} ${t.common.pcs}`}
          sub={`${t.dashboard.stockValue}: ${formatINR(totalStockValue)}`}
          icon={Boxes}
          accent="text-[#0F2942]"
          onClick={() => onNavigate('stock')}
        />
        <KpiCard
          label={t.dashboard.totalCash}
          value={formatINR(cashUpi.netCash)}
          sub={`+${formatINR(cashUpi.cashIn)} / −${formatINR(cashUpi.cashOut)}`}
          icon={IndianRupee}
          accent="text-emerald-700"
          onClick={() => onNavigate('payments')}
        />
        <KpiCard
          label={t.dashboard.totalUpi}
          value={formatINR(cashUpi.netUpi)}
          sub={`+${formatINR(cashUpi.upiIn)} / −${formatINR(cashUpi.upiOut)}`}
          icon={Smartphone}
          accent="text-[#0F2942]"
          onClick={() => onNavigate('payments')}
        />
        <KpiCard
          label={t.dashboard.totalCredit}
          value={formatINR(totalUdhaar)}
          sub={`${customerLedgers.filter((c) => c.outstandingDue > 0).length} ${t.nav.customers}`}
          icon={Users}
          accent="text-amber-700"
          onClick={() => onNavigate('customers')}
        />
        <KpiCard
          label={t.dashboard.monthExpenses}
          value={formatINR(monthPnL.expenses)}
          sub={`${data.expenses.filter((e) => e.date.slice(0, 7) === month).length} entries`}
          icon={Wallet}
          accent="text-red-700"
          onClick={() => onNavigate('expenses')}
        />
      </div>

      {/* Quick Actions */}
      <section>
        <h2 className="text-sm font-bold text-slate-700 mb-2.5">{t.dashboard.quickActions}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <QuickBtn
            icon={ShoppingCart}
            label={t.dashboard.newPurchase}
            onClick={() => onNavigate('purchases')}
          />
          <QuickBtn
            icon={UserCheck}
            label={t.dashboard.receivePayment}
            onClick={() => onNavigate('customers')}
          />
          <QuickBtn
            icon={Wallet}
            label={t.dashboard.addExpense}
            onClick={() => onNavigate('expenses')}
          />
          <QuickBtn
            icon={PackagePlus}
            label={t.dashboard.addProduct}
            onClick={() => onNavigate('products')}
          />
        </div>
      </section>

      {/* Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <div className="lg:col-span-2 bg-white border border-[#E2E6EC] rounded-2xl p-4 lg:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm lg:text-base font-bold text-[#0F2942]">
              {t.dashboard.trendTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('pnl')}
              className="text-xs font-semibold text-[#0F2942] hover:underline flex items-center gap-1 whitespace-nowrap"
            >
              <span>{t.nav.pnl}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EC" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value))}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E6EC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="sales" name={t.nav.sales} fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name={t.nav.expenses} fill="#DC2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netProfit" name={t.pnl.netProfit} fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alert Card */}
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 lg:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm lg:text-base font-bold text-[#0F2942] flex items-center gap-2">
              <AlertTriangle className={`w-4 h-4 ${lowStockItems.length ? 'text-amber-600' : 'text-emerald-600'}`} />
              <span>{t.dashboard.lowStockAlert}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('stock')}
              className="text-xs font-semibold text-[#0F2942] hover:underline whitespace-nowrap"
            >
              {t.dashboard.viewAll}
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-sm text-emerald-700 py-8 text-center">
              {t.dashboard.allStockOk}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.slice(0, 5).map((item) => (
                <div key={item.product.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {item.product.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.product.size} · {item.product.brand}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-amber-700 tabular-nums">
                      {item.closingStock} {t.common.pcs}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Alert ≤ {item.product.lowStockAlert}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Sales & Pending Udhaar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
        <div className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
          <div className="px-4 lg:px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
            <h2 className="text-sm lg:text-base font-bold text-[#0F2942]">
              {t.dashboard.recentSales}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-xs font-semibold text-[#0F2942] hover:underline whitespace-nowrap"
            >
              {t.dashboard.viewAll}
            </button>
          </div>
          {recentSales.length === 0 ? (
            <p className="text-sm text-slate-500 p-6 text-center">{t.common.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentSales.map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => setSelectedSale(sale)}
                  className="w-full px-4 lg:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F6F7F9] text-left transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {sale.customerName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 font-mono">
                      {sale.invoiceNo} · {formatDateShort(sale.date)} · {sale.items.length} {t.sales.items}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-[#0F2942] tabular-nums">
                      {formatINR(sale.totalAmount)}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${
                        sale.creditAmount > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {sale.creditAmount > 0
                        ? `${t.common.credit}: ${formatINR(sale.creditAmount)}`
                        : t.common.paid}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
          <div className="px-4 lg:px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
            <h2 className="text-sm lg:text-base font-bold text-[#0F2942]">
              {t.dashboard.pendingUdhaar}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-xs font-semibold text-[#0F2942] hover:underline whitespace-nowrap"
            >
              {t.dashboard.viewAll}
            </button>
          </div>
          {topDueCustomers.length === 0 ? (
            <p className="text-sm text-emerald-700 p-6 text-center">
              {lang === 'hi' ? 'किसी ग्राहक पर उधार बकाया नहीं है।' : 'No pending customer udhaar.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {topDueCustomers.map((ledger) => (
                <button
                  key={ledger.customer.id}
                  type="button"
                  onClick={() => onNavigate('customers')}
                  className="w-full px-4 lg:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F6F7F9] text-left transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {ledger.customer.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 font-mono">
                      {ledger.customer.mobile || ledger.customer.address || '—'} · {ledger.billCount} bills
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-amber-700 tabular-nums">
                      {formatINR(ledger.outstandingDue)}
                    </div>
                    <div className="text-[11px] text-slate-500">{t.customers.due}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedSale && (
        <InvoiceModal sale={selectedSale} onClose={() => setSelectedSale(null)} />
      )}
    </div>
  );
};

interface KpiCardProps {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  onClick: () => void;
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, sub, icon: Icon, accent, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="bg-white border border-[#E2E6EC] rounded-2xl p-4 text-left hover:border-slate-300 active:scale-[0.99] transition flex flex-col justify-between min-h-[108px]"
  >
    <div className="flex items-center justify-between gap-2 w-full">
      <span className="text-xs font-medium text-slate-600 leading-tight">{label}</span>
      <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
    </div>
    <div className="mt-2">
      <div className={`text-xl lg:text-2xl font-bold font-mono tabular-nums leading-tight ${accent}`}>
        {value}
      </div>
      <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums truncate">
        {sub}
      </div>
    </div>
  </button>
);

const QuickBtn: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}> = ({ icon: Icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="min-h-[52px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E6EC] hover:border-[#0F2942] text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition"
  >
    <Icon className="w-4 h-4 text-[#0F2942] shrink-0" />
    <span className="truncate">{label}</span>
  </button>
);
