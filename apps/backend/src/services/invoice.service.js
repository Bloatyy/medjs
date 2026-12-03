
import { formatCurrency, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '@medicare/shared';

/**
 * Generates clean, printer-friendly HTML for an order invoice.
 */
export function generateInvoiceHtml(order, _customerName, customerEmail) {
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const itemsRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">
          <strong>${escapeHtml(item.name)}</strong><br>
          <span style="font-size: 12px; color: #64748b;">${escapeHtml(item.brand)}</span>
          ${item.requiresPrescription ? '<br><span style="font-size: 11px; color: #0284c7; font-weight: 600;">Prescription Verified</span>' : ''}
        </td>
        <td style="padding: 12px; text-align: center; border-bottom: 1px solid #e2e8f0;">${item.quantity}</td>
        <td style="padding: 12px; text-align: right; border-bottom: 1px solid #e2e8f0;">${formatCurrency(item.price)}</td>
        <td style="padding: 12px; text-align: right; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${formatCurrency(item.lineTotal)}</td>
      </tr>
    `,
    )
    .join('');

  const addr = order.deliveryAddress;
  const addressHtml = `
    <strong>${escapeHtml(addr.fullName)}</strong><br>
    ${escapeHtml(addr.line1)}<br>
    ${addr.line2 ? `${escapeHtml(addr.line2)}<br>` : ''}
    ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} - ${escapeHtml(addr.postalCode)}<br>
    ${escapeHtml(addr.country)}<br>
    Phone: ${escapeHtml(addr.phone)}
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${escapeHtml(order.orderNumber)} | MediCare+</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 40px;
      color: #0f172a;
      background-color: #fff;
      line-height: 1.5;
    }
    .invoice-card {
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 32px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand {
      font-size: 28px;
      font-weight: 800;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .brand span {
      color: #0284c7;
    }
    .tagline {
      font-size: 13px;
      color: #64748b;
      margin-top: 4px;
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h1 {
      margin: 0;
      font-size: 24px;
      color: #0f172a;
    }
    .invoice-title p {
      margin: 4px 0 0;
      font-size: 14px;
      color: #64748b;
    }
    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 32px;
    }
    .details-box h3 {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-top: 0;
      margin-bottom: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    th {
      background-color: #f8fafc;
      padding: 12px;
      text-align: left;
      font-size: 13px;
      font-weight: 600;
      color: #475569;
      border-bottom: 2px solid #cbd5e1;
    }
    .totals {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 32px;
    }
    .totals-table {
      width: 280px;
    }
    .totals-table td {
      padding: 6px 12px;
    }
    .grand-total {
      font-size: 18px;
      font-weight: 700;
      border-top: 2px solid #cbd5e1;
      color: #0284c7;
    }
    .footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
      font-size: 12px;
      color: #64748b;
      text-align: center;
    }
    @media print {
      body { padding: 0; }
      .invoice-card { border: none; padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="header">
      <div>
        <div class="brand">MediCare<span>+</span></div>
        <div class="tagline">Licensed Pharmacy & Healthcare Services</div>
      </div>
      <div class="invoice-title">
        <h1>TAX INVOICE</h1>
        <p><strong>Order #:</strong> ${escapeHtml(order.orderNumber)}</p>
        <p><strong>Date:</strong> ${escapeHtml(formattedDate)}</p>
      </div>
    </div>

    <div class="details-grid">
      <div class="details-box">
        <h3>Billed / Delivered To</h3>
        <div>${addressHtml}</div>
        ${customerEmail ? `<div style="margin-top: 6px; font-size: 13px; color: #475569;">Email: ${escapeHtml(customerEmail)}</div>` : ''}
      </div>
      <div class="details-box">
        <h3>Order & Payment Information</h3>
        <p style="margin: 0 0 6px;"><strong>Order Status:</strong> ${escapeHtml(ORDER_STATUS_LABELS[order.status] ?? order.status)}</p>
        <p style="margin: 0 0 6px;"><strong>Payment Method:</strong> ${escapeHtml(PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod)}</p>
        <p style="margin: 0 0 6px;"><strong>Payment Status:</strong> ${escapeHtml(PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus)}</p>
        ${order.paymentReference ? `<p style="margin: 0 0 6px;"><strong>Payment Reference:</strong> ${escapeHtml(order.paymentReference)}</p>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Item Description</th>
          <th style="text-align: center;">Qty</th>
          <th style="text-align: right;">Unit Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div class="totals">
      <table class="totals-table">
        <tr>
          <td>Subtotal:</td>
          <td style="text-align: right;">${formatCurrency(order.subtotal)}</td>
        </tr>
        <tr>
          <td>Shipping:</td>
          <td style="text-align: right;">${order.shipping > 0 ? formatCurrency(order.shipping) : 'FREE'}</td>
        </tr>
        <tr class="grand-total">
          <td>Total:</td>
          <td style="text-align: right;">${formatCurrency(order.total)}</td>
        </tr>
      </table>
    </div>

    <div class="footer">
      <p>Thank you for choosing MediCare+. For queries regarding this order, please contact 24/7 pharmacist support.</p>
      <p>This is a computer-generated invoice and requires no physical signature.</p>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
