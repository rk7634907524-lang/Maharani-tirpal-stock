import React, { useMemo, useState } from 'react';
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
import {
  computePnLForSalesAndExpenses,
  computeProductProfitBreakdown,
  currentMonthISO,
  formatINR,
  getMonthlySeries,
} from '../utils/calculations';

export const ProfitLossView: React.FC = () => {
  const { data, lang } = useStore();
  const t = getT(lang);

  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO());

  const salesSubset = useMemo(
    () =>
      scope === 'all'
        ? data.sales
        : data.sales.filter((s) => s.date.slice(0, 7) === selectedMonth),
    [data.sales, scope, selectedMonth]
  );

  const pnl = useMemo(
    () =>
      computePnLForSalesAndExpenses(
        data,
        salesSubset,
        (d) => scope === 'all' || d.slice(0, 7) === selectedMonth,
        (d) => scope === 'all' || d.slice(0, 7) === selectedMonth
      ),
    [data, salesSubset, scope, selectedMonth]
  );

  const productProfits = useMemo(
    () => computeProductProfitBreakdown(data, salesSubset),
    [data, salesSubset]
  );

  const monthlySeries = useMemo(() => getMonthlySeries(data, 6), [data]);

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Period Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-xl">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              scope === 'month' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
            }`}
          >
            {t.common.thisMonth}
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              scope === 'all' ? 'bg-[#0F2942] text-white' : 'text-slate-600'
            }`}
          >
            {t.common.allTime}
          </button>
        </div>

        {scope === 'month' && (
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E6EC] text-sm font-mono"
          />
        )}
      </div>

      {/* Formula Statement Cards */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Stat label={t.pnl.revenue} value={formatINR(pnl.revenue)} color="text-[#0F2942]" />
          <Stat label={t.pnl.cogs} value={`−${formatINR(pnl.cogs)}`} color="text-slate-700" />
          <Stat
            label={t.pnl.grossProfit}
            value={formatINR(pnl.grossProfit)}
            sub={`${pnl.marginPercent.toFixed(1)}%`}
            color="text-emerald-700"
          />
          <Stat label={t.pnl.expenses} value={`−${formatINR(pnl.expenses)}`} color="text-red-700" />
          <Stat
            label={t.pnl.netProfit}
            value={formatINR(pnl.netProfit)}
            sub={`${pnl.netMarginPercent.toFixed(1)}%`}
            color={pnl.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}
            highlight
          />
        </div>
        <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 flex flex-col sm:flex-row sm:justify-between gap-1">
          <span>{t.pnl.formulaGross}</span>
          <span>{t.pnl.formulaNet}</span>
        </div>
      </div>

      {/* Monthly Trend Chart */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-4 lg:p-5">
        <h2 className="text-sm lg:text-base font-bold text-[#0F2942] mb-4">
          {t.pnl.monthTrend}
        </h2>
        <div className="h-60 w-full">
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
                contentStyle={{ borderRadius: '12px', border: '1px solid #E2E6EC', fontSize: '12px' }}
              />
              <Bar dataKey="grossProfit" name={t.pnl.grossProfit} fill="#0F2942" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name={t.pnl.expenses} fill="#DC2626" radius={[4, 4, 0, 0]} />
              <Bar dataKey="netProfit" name={t.pnl.netProfit} fill="#15803D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Product-wise Real Gross Profit Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        <div className="px-4 lg:px-5 py-3.5 border-b border-[#E2E6EC]">
          <h2 className="text-sm lg:text-base font-bold text-[#0F2942]">
            {t.pnl.productBreakdown}
          </h2>
        </div>
        {productProfits.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F6F7F9] border-b border-[#E2E6EC] text-xs text-slate-600">
                  <th className="text-left px-4 py-3 font-semibold">{t.products.name}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.pnl.soldQty}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.pnl.revenue}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.pnl.cogs}</th>
                  <th className="text-right px-3 py-3 font-semibold">{t.pnl.grossProfit}</th>
                  <th className="text-right px-4 py-3 font-semibold">{t.pnl.margin}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productProfits.map((row) => (
                  <tr key={row.productId} className="hover:bg-[#F6F7F9]/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{row.productName}</div>
                      <div className="text-xs text-slate-500">
                        {[row.size, row.brand].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="text-right px-3 py-3 font-mono tabular-nums">{row.qtySold}</td>
                    <td className="text-right px-3 py-3 font-mono tabular-nums">
                      {formatINR(row.revenue)}
                    </td>
                    <td className="text-right px-3 py-3 font-mono tabular-nums text-slate-600">
                      {formatINR(row.cogs)}
                    </td>
                    <td
                      className={`text-right px-3 py-3 font-mono font-bold tabular-nums ${
                        row.grossProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatINR(row.grossProfit)}
                    </td>
                    <td className="text-right px-4 py-3 font-mono tabular-nums text-slate-700">
                      {row.marginPercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const Stat: React.FC<{
  label: string;
  value: string;
  sub?: string;
  color: string;
  highlight?: boolean;
}> = ({ label, value, sub, color, highlight }) => (
  <div
    className={`rounded-xl p-3 ${
      highlight ? 'bg-[#EBF1F7] col-span-2 lg:col-span-1' : 'bg-[#F6F7F9]'
    }`}
  >
    <div className="text-[11px] font-medium text-slate-600">{label}</div>
    <div className={`text-lg lg:text-xl font-bold font-mono tabular-nums mt-0.5 ${color}`}>
      {value}
    </div>
    {sub && <div className="text-[11px] font-mono text-slate-500">{sub} margin</div>}
  </div>
);
