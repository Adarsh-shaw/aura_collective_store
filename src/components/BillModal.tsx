import { useMemo } from 'react';
import { CheckCircle2, Download, Printer, X } from 'lucide-react';
import { STORE_CONTACT_EMAIL, STORE_NAME, STORE_PAYMENT_PHONE } from '../data/catalog';
import { getOrderPaymentReference } from '../lib/orderIds';
import type { Order, OrderItem } from '../types/store';

interface BillModalProps {
  order: Order | null;
  items: OrderItem[] | undefined;
  loadingItems?: boolean;
  onClose: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBillDate(date?: Date): string {
  const d = date ?? new Date();
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function splitRupeesPaise(amount: number): { rs: string; p: string } {
  const safe = Math.max(0, amount);
  const whole = Math.floor(safe);
  const paise = Math.round((safe - whole) * 100);
  return {
    rs: whole.toLocaleString('en-IN'),
    p: String(paise).padStart(2, '0'),
  };
}

export function BillModal({ order, items, loadingItems, onClose }: BillModalProps) {
  const paymentRef = order ? getOrderPaymentReference(order) : '';
  const billDate = formatBillDate(order?.paymentVerifiedAt || order?.createdAt);
  const subtotal = order
    ? Math.max(0, order.totalAmount + order.discountAmount - order.shippingAmount)
    : 0;

  const downloadHref = useMemo(() => {
    if (!order) return '';
    const lineRows =
      items && items.length > 0
        ? items
            .map((item, idx) => {
              const lineTotal = splitRupeesPaise(item.price * item.quantity);
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td>
                    <strong>${escapeHtml(item.title)}</strong>
                    <div style="font-size:11px;color:#555;">Variant: ${escapeHtml(item.size)}${
                item.customNotes ? ` · Notes: ${escapeHtml(item.customNotes)}` : ''
              }</div>
                  </td>
                  <td style="text-align:center;">${item.quantity}</td>
                  <td style="text-align:right;">₹${Math.round(item.price).toLocaleString('en-IN')}</td>
                  <td style="text-align:right;">${lineTotal.rs}</td>
                  <td style="text-align:center;">${lineTotal.p}</td>
                </tr>
              `;
            })
            .join('')
        : `
          <tr>
            <td style="text-align:center;">1</td>
            <td>${escapeHtml(order.itemsSummary)}</td>
            <td style="text-align:center;">${order.itemCount}</td>
            <td style="text-align:right;">₹${subtotal.toLocaleString('en-IN')}</td>
            <td style="text-align:right;">${splitRupeesPaise(subtotal).rs}</td>
            <td style="text-align:center;">${splitRupeesPaise(subtotal).p}</td>
          </tr>
        `;

    const totalSplit = splitRupeesPaise(order.totalAmount);
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Bill - ${escapeHtml(order.id)}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #171614; margin: 24px; background: #fff; }
    .sheet { max-width: 760px; margin: 0 auto; border: 2px solid #171614; border-radius: 14px; overflow: hidden; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding: 18px 20px; border-bottom: 1.5px solid #171614; gap: 16px; }
    .logo { width: 58px; height: 58px; border: 2px solid #171614; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; letter-spacing: 0.08em; }
    .center { text-align: center; flex: 1; }
    .center h1 { margin: 2px 0; font-size: 20px; letter-spacing: 0.08em; }
    .meta { font-size: 12px; text-align: right; line-height: 1.55; }
    .customer { padding: 12px 20px; border-bottom: 1.5px solid #171614; font-size: 12.5px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { border: 1px solid #171614; padding: 7px 9px; vertical-align: top; }
    th { background: #f6f4ef; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
    .total-bar { display: flex; justify-content: space-between; align-items: center; padding: 11px 20px; border-top: 1.5px solid #171614; border-bottom: 1.5px solid #171614; font-weight: 700; font-size: 15px; background: #faf9f6; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; padding: 16px 20px; font-size: 11.5px; gap: 16px; }
    .stamp { display: inline-block; padding: 4px 10px; border: 1.5px solid #047857; color: #047857; font-weight: 700; border-radius: 4px; font-size: 11px; margin-bottom: 10px; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="logo">AURA</div>
      <div class="center">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;">BILL / CASH MEMO</div>
        <h1>${escapeHtml(STORE_NAME)}</h1>
        <div style="font-size:12px;">Small-Batch Handbags &amp; Leather Atelier</div>
        <div style="font-size:11px;color:#555;">Contact : ${escapeHtml(STORE_CONTACT_EMAIL)}</div>
      </div>
      <div class="meta">
        <div><strong>Phone :</strong> +91 ${escapeHtml(STORE_PAYMENT_PHONE)}</div>
        <div><strong>Bill No :</strong> ${escapeHtml(order.id)}</div>
        <div><strong>Date :</strong> ${escapeHtml(billDate)}</div>
      </div>
    </div>
    <div class="customer">
      <div><strong>To :</strong> ${escapeHtml(order.customerName)} &nbsp;|&nbsp; <strong>Phone :</strong> ${escapeHtml(order.phone)}</div>
      <div><strong>Address :</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)} — ${escapeHtml(order.postalCode)}</div>
      <div><strong>Payment Mode :</strong> ${
        order.paymentMethod === 'UPI' ? 'Online Payment (UPI)' : 'Cash on Delivery (Offline)'
      } &nbsp;|&nbsp; <strong>Payment ID :</strong> ${escapeHtml(paymentRef)}</div>
    </div>
    <table>
      <thead>
        <tr>
          <th rowspan="2" style="width:48px;">Sl.No</th>
          <th rowspan="2">Particulars</th>
          <th rowspan="2" style="width:52px;">Qty</th>
          <th rowspan="2" style="width:84px;">Rate</th>
          <th colspan="2">Amount</th>
        </tr>
        <tr>
          <th style="width:84px;">Rs.</th>
          <th style="width:42px;">P.</th>
        </tr>
      </thead>
      <tbody>
        ${lineRows}
        ${
          order.discountAmount > 0
            ? `<tr><td></td><td colspan="3" style="text-align:right;color:#047857;">Online Payment Discount (${escapeHtml(order.promoCode || 'ONLINE20')})</td><td style="text-align:right;color:#047857;">-${splitRupeesPaise(order.discountAmount).rs}</td><td style="text-align:center;">00</td></tr>`
            : ''
        }
        <tr>
          <td></td>
          <td colspan="3" style="text-align:right;">Shipping &amp; Packaging</td>
          <td style="text-align:right;">${order.shippingAmount === 0 ? 'Free' : splitRupeesPaise(order.shippingAmount).rs}</td>
          <td style="text-align:center;">${order.shippingAmount === 0 ? '--' : '00'}</td>
        </tr>
      </tbody>
    </table>
    <div class="total-bar">
      <span>TOTAL AMOUNT</span>
      <span>₹${totalSplit.rs}.${totalSplit.p}</span>
    </div>
    <div class="footer">
      <div>
        <strong>Terms and Conditions</strong>
        <div style="margin-top:4px;color:#555;max-width:380px;">
          1. Official cash memo issued upon verified payment.<br />
          2. For support write to Contact : ${escapeHtml(STORE_CONTACT_EMAIL)}.
        </div>
      </div>
      <div style="text-align:right;">
        <div class="stamp">PAYMENT VERIFIED</div>
        <div style="font-weight:700;">For ${escapeHtml(STORE_NAME)}</div>
        <div style="margin-top:18px;font-size:11px;color:#555;">Authorised Signatory</div>
      </div>
    </div>
  </div>
</body>
</html>`;
    return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
  }, [order, items, subtotal, paymentRef, billDate]);

  if (!order) return null;

  const totalSplit = splitRupeesPaise(order.totalAmount);
  const subtotalSplit = splitRupeesPaise(subtotal);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Official Bill ${order.id}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[#FAF9F6] dark:bg-[#171614] rounded-xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden my-auto"
      >
        {/* Modal Actions Bar (Hidden on Print) */}
        <div className="print:hidden px-4 sm:px-6 py-3 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1C1B19]">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-[#171614] dark:text-[#F2EFE9] truncate">
              Verified Bill / Cash Memo · {order.id}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadHref}
              download={`Aura-Bill-${order.id}.html`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#171614] dark:text-[#F2EFE9] hover:border-stone-500 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Bill</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bill"
              className="p-1.5 rounded-md text-stone-500 hover:text-[#171614] dark:hover:text-[#F2EFE9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Cash Memo Sheet */}
        <div className="p-3 sm:p-6 overflow-x-auto">
          <div
            id="printable-bill-sheet"
            className="bg-white text-[#171614] border-2 border-[#171614] rounded-2xl overflow-hidden min-w-[540px]"
          >
            {/* Cash Memo Top Header */}
            <div className="p-4 sm:p-5 border-b border-[#171614] grid grid-cols-12 gap-3 items-start">
              <div className="col-span-2 flex items-center justify-start">
                <div className="w-14 h-14 rounded-full border-2 border-[#171614] bg-[#171614] text-[#FAF9F6] flex flex-col items-center justify-center shrink-0">
                  <span className="font-display text-sm font-bold tracking-widest leading-none">
                    AURA
                  </span>
                  <span className="text-[8px] tracking-[0.18em] uppercase mt-0.5">
                    STUDIO
                  </span>
                </div>
              </div>

              <div className="col-span-6 text-center space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em]">
                  BILL / CASH MEMO
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] uppercase">
                  {STORE_NAME}
                </h2>
                <p className="text-[11px] text-stone-700">
                  Small-Batch Handbags &amp; Leather Atelier
                </p>
                <p className="text-[11px] text-stone-600">
                  Contact : {STORE_CONTACT_EMAIL}
                </p>
              </div>

              <div className="col-span-4 text-right text-[11px] space-y-1">
                <p>
                  <span className="font-semibold">Phone No :</span> +91 {STORE_PAYMENT_PHONE}
                </p>
                <p className="break-all">
                  <span className="font-semibold">Bill No :</span>{' '}
                  <span className="font-mono-tabular font-semibold">{order.id}</span>
                </p>
                <p>
                  <span className="font-semibold">Date :</span> {billDate}
                </p>
              </div>
            </div>

            {/* Recipient & Payment Metadata Strip */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#171614] text-xs space-y-1.5 bg-stone-50/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-semibold">To :</span> {order.customerName}
                </p>
                <p>
                  <span className="font-semibold">Phone :</span>{' '}
                  <span className="font-mono-tabular">{order.phone}</span>
                </p>
              </div>
              <p>
                <span className="font-semibold">Delivery Address :</span> {order.address},{' '}
                {order.city} — {order.postalCode}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-300">
                <p>
                  <span className="font-semibold">Payment Type :</span>{' '}
                  {order.paymentMethod === 'UPI'
                    ? 'Online Payment (UPI)'
                    : 'Cash on Delivery (Offline)'}
                </p>
                <p>
                  <span className="font-semibold">
                    {order.paymentMethod === 'UPI' ? 'Online Payment ID :' : 'Offline ID :'}
                  </span>{' '}
                  <span className="font-mono-tabular font-semibold">{paymentRef}</span>
                </p>
              </div>
            </div>

            {/* Cash Memo Particulars Table */}
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-stone-100 border-b border-[#171614] text-[11px] uppercase tracking-wider">
                  <th rowSpan={2} className="py-2 px-2.5 border-r border-[#171614] w-12 text-center">
                    SL.No
                  </th>
                  <th rowSpan={2} className="py-2 px-3 border-r border-[#171614] text-left">
                    PARTICULARS
                  </th>
                  <th rowSpan={2} className="py-2 px-2 border-r border-[#171614] w-14 text-center">
                    QTY
                  </th>
                  <th rowSpan={2} className="py-2 px-2.5 border-r border-[#171614] w-24 text-right">
                    RATE (₹)
                  </th>
                  <th colSpan={2} className="py-1 px-2 border-b border-[#171614] text-center">
                    Amount
                  </th>
                </tr>
                <tr className="bg-stone-100 border-b border-[#171614] text-[10px] uppercase">
                  <th className="py-1 px-2.5 border-r border-[#171614] w-24 text-right">Rs.</th>
                  <th className="py-1 px-2 w-12 text-center">P.</th>
                </tr>
              </thead>
              <tbody>
                {loadingItems ? (
                  <tr className="border-b border-stone-300">
                    <td colSpan={6} className="py-6 text-center text-stone-500">
                      Loading itemized bill details...
                    </td>
                  </tr>
                ) : items && items.length > 0 ? (
                  items.map((item, idx) => {
                    const lineSplit = splitRupeesPaise(item.price * item.quantity);
                    return (
                      <tr
                        key={`${order.id}-${item.productId}-${idx}`}
                        className="border-b border-stone-300"
                      >
                        <td className="py-2.5 px-2.5 border-r border-[#171614] text-center font-mono-tabular">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 border-r border-[#171614]">
                          <p className="font-semibold text-[#171614]">{item.title}</p>
                          <p className="text-[11px] text-stone-600">
                            Variant / Size: {item.size}
                            {item.customNotes ? ` · Note: ${item.customNotes}` : ''}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 border-r border-[#171614] text-center font-mono-tabular">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular">
                          ₹{Math.round(item.price).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular font-medium">
                          {lineSplit.rs}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono-tabular">
                          {lineSplit.p}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr className="border-b border-stone-300">
                    <td className="py-2.5 px-2.5 border-r border-[#171614] text-center font-mono-tabular">
                      1
                    </td>
                    <td className="py-2.5 px-3 border-r border-[#171614]">
                      <p className="font-semibold">{order.itemsSummary}</p>
                    </td>
                    <td className="py-2.5 px-2 border-r border-[#171614] text-center font-mono-tabular">
                      {order.itemCount}
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular font-medium">
                      {subtotalSplit.rs}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono-tabular">
                      {subtotalSplit.p}
                    </td>
                  </tr>
                )}

                {order.discountAmount > 0 && (
                  <tr className="border-b border-stone-300 text-emerald-700">
                    <td className="py-1.5 px-2.5 border-r border-[#171614]" />
                    <td colSpan={3} className="py-1.5 px-3 border-r border-[#171614] text-right font-medium">
                      Online Payment Discount ({order.promoCode || 'ONLINE20'})
                    </td>
                    <td className="py-1.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular">
                      -{splitRupeesPaise(order.discountAmount).rs}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono-tabular">00</td>
                  </tr>
                )}

                <tr className="border-b border-[#171614]">
                  <td className="py-1.5 px-2.5 border-r border-[#171614]" />
                  <td colSpan={3} className="py-1.5 px-3 border-r border-[#171614] text-right text-stone-700">
                    Shipping &amp; Packaging
                  </td>
                  <td className="py-1.5 px-2.5 border-r border-[#171614] text-right font-mono-tabular">
                    {order.shippingAmount === 0
                      ? 'Free'
                      : splitRupeesPaise(order.shippingAmount).rs}
                  </td>
                  <td className="py-1.5 px-2 text-center font-mono-tabular">
                    {order.shippingAmount === 0 ? '--' : '00'}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* TOTAL AMOUNT Bar */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#171614] bg-stone-50 flex items-center justify-between gap-4">
              <span className="text-sm sm:text-base font-bold tracking-wider uppercase">
                TOTAL AMOUNT
              </span>
              <span className="font-mono-tabular text-base sm:text-lg font-bold">
                ₹{totalSplit.rs}.{totalSplit.p}
              </span>
            </div>

            {/* Terms & Verified Signatory Footer */}
            <div className="p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4 text-[11px]">
              <div className="space-y-1 max-w-sm">
                <p className="font-bold uppercase tracking-wider text-stone-800">
                  Terms and Conditions
                </p>
                <p className="text-stone-600 leading-relaxed">
                  1. Official Cash Memo issued after studio payment verification.
                </p>
                <p className="text-stone-600 leading-relaxed">
                  2. For order assistance, write to Contact : {STORE_CONTACT_EMAIL}.
                </p>
              </div>

              <div className="text-right space-y-2 ml-auto">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-700 text-emerald-700 font-bold text-[10px] tracking-wider uppercase">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>PAYMENT VERIFIED</span>
                </span>
                <p className="font-bold text-xs uppercase tracking-wide">
                  For {STORE_NAME}
                </p>
                <p className="pt-3 text-[10px] text-stone-600 uppercase tracking-wider">
                  Authorised Signatory
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
