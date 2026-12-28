import React from 'react';
import { MessageCircle, Printer, X } from 'lucide-react';
import { getT } from '../i18n';
import { useStore } from '../store/useStore';
import { Sale } from '../types';
import { formatDateShort, formatINR } from '../utils/calculations';

interface InvoiceModalProps {
  sale: Sale;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ sale, onClose }) => {
  const { data, lang } = useStore();
  const t = getT(lang);
  const { settings } = data;

  const whatsappText = encodeURIComponent(
    `*${settings.shopName || 'MAHARANI TIRPAL'}*\n` +
      `${t.sales.invoiceNo}: ${sale.invoiceNo}\n` +
      `${t.common.date}: ${formatDateShort(sale.date)}\n` +
      `${t.sales.customerName}: ${sale.customerName}\n` +
      `----------------\n` +
      sale.items
        .map(
          (i) =>
            `${i.productName} (${i.size}) x${i.qty} = ${formatINR(i.lineTotal)}`
        )
        .join('\n') +
      `\n----------------\n` +
      `${t.sales.grandTotal}: ${formatINR(sale.totalAmount)}\n` +
      `${t.common.cash}: ${formatINR(sale.cashPaid)} | ${t.common.upi}: ${formatINR(sale.upiPaid)}\n` +
      `${t.common.credit}: ${formatINR(sale.creditAmount)}\n` +
      (settings.upiId ? `UPI: ${settings.upiId}\n` : '') +
      `${settings.invoiceFooter || ''}`
  );

  const phone = sale.customerMobile.replace(/\D/g, '');
  const waHref = phone.length >= 10 ? `https://wa.me/91${phone.slice(-10)}?text=${whatsappText}` : `https://wa.me/?text=${whatsappText}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-[#E2E6EC]">
          <h3 className="font-bold text-[#0F2942]">{t.sales.viewReceipt}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 text-slate-900">
          <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
            <h2 className="text-xl font-bold text-[#0F2942]">
              {settings.shopName || 'MAHARANI TIRPAL'}
            </h2>
            {settings.address && (
              <p className="text-xs text-slate-600 mt-0.5">{settings.address}</p>
            )}
            <p className="text-xs text-slate-600 mt-0.5">
              {[settings.mobile && `Mo: ${settings.mobile}`, settings.gstNumber && `GST: ${settings.gstNumber}`]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="flex justify-between text-xs mb-4 gap-4">
            <div>
              <p className="text-slate-500">{t.sales.customerName}</p>
              <p className="font-semibold text-sm text-slate-900">{sale.customerName}</p>
              {sale.customerMobile && (
                <p className="font-mono text-slate-600">{sale.customerMobile}</p>
              )}
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono font-semibold text-[#0F2942]">{sale.invoiceNo}</p>
              <p className="text-slate-600 mt-0.5">{formatDateShort(sale.date)}</p>
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-2 mb-3">
            <div className="grid grid-cols-12 text-[11px] font-semibold text-slate-500 pb-1.5 border-b border-slate-100">
              <span className="col-span-6">{t.products.name}</span>
              <span className="col-span-2 text-right">{t.common.qty}</span>
              <span className="col-span-2 text-right">{t.sales.rate}</span>
              <span className="col-span-2 text-right">{t.common.total}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {sale.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="grid grid-cols-12 text-xs py-2 gap-1 items-start">
                  <div className="col-span-6 pr-1">
                    <div className="font-medium text-slate-900">{item.productName}</div>
                    <div className="text-[11px] text-slate-500">
                      {[item.size, item.color, item.discount > 0 ? `-${formatINR(item.discount)}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  <div className="col-span-2 text-right font-mono tabular-nums">{item.qty}</div>
                  <div className="col-span-2 text-right font-mono tabular-nums">{formatINR(item.unitPrice)}</div>
                  <div className="col-span-2 text-right font-mono font-medium tabular-nums">
                    {formatINR(item.lineTotal)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{t.sales.subtotal}</span>
              <span className="font-mono tabular-nums">{formatINR(sale.subtotal)}</span>
            </div>
            {sale.billDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t.sales.billDiscount}</span>
                <span className="font-mono tabular-nums">− {formatINR(sale.billDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-[#0F2942] pt-2 border-t border-slate-200">
              <span>{t.sales.grandTotal}</span>
              <span className="font-mono tabular-nums">{formatINR(sale.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-dashed border-slate-300 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-[#F6F7F9] rounded-lg py-2">
              <div className="text-slate-500">{t.common.cash}</div>
              <div className="font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                {formatINR(sale.cashPaid)}
              </div>
            </div>
            <div className="bg-[#F6F7F9] rounded-lg py-2">
              <div className="text-slate-500">{t.common.upi}</div>
              <div className="font-mono font-semibold text-[#0F2942] tabular-nums mt-0.5">
                {formatINR(sale.upiPaid)}
              </div>
            </div>
            <div className="bg-[#F6F7F9] rounded-lg py-2">
              <div className="text-slate-500">{t.common.credit}</div>
              <div className="font-mono font-semibold text-amber-700 tabular-nums mt-0.5">
                {formatINR(sale.creditAmount)}
              </div>
            </div>
          </div>

          {settings.upiId && (
            <p className="text-center text-xs text-slate-600 mt-3 font-mono">
              UPI ID: {settings.upiId}
            </p>
          )}
          {settings.invoiceFooter && (
            <p className="text-center text-xs text-slate-500 mt-2">{settings.invoiceFooter}</p>
          )}
        </div>

        {/* Actions */}
        <div className="no-print px-5 py-4 bg-[#F6F7F9] border-t border-[#E2E6EC] grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] rounded-xl bg-[#0F2942] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#173B5E]"
          >
            <Printer className="w-4 h-4" />
            <span>{t.common.print}</span>
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] rounded-xl bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#166534]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.sales.whatsappShare}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
