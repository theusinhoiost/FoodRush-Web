import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { OrderResponse } from '../models';

@Injectable({
  providedIn: 'root',
})
export class ThermalReceiptService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  buildReceiptHtml(order: OrderResponse): string {
    const shortId = order.id.slice(0, 8).toUpperCase();
    const createdDate = new Date(order.createdAt).toLocaleString('pt-BR');
    const formatBrl = (val: number) =>
      Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const paymentLabel =
      order.paymentMethod === 'CASH_ON_DELIVERY'
        ? 'DINHEIRO NA ENTREGA'
        : order.paymentMethod === 'CARD_ON_DELIVERY'
        ? 'MAQUININHA NA ENTREGA'
        : 'PAGO ONLINE (PIX/CARTAO)';

    const changeLine =
      order.paymentMethod === 'CASH_ON_DELIVERY' && order.changeFor && order.changeFor > order.total
        ? `<div class="row bold"><span>TROCO P/ ${formatBrl(order.changeFor)}:</span><span>LEVAR ${formatBrl(order.changeFor - order.total)}</span></div>`
        : order.paymentMethod === 'CASH_ON_DELIVERY'
        ? `<div class="row"><span>TROCO:</span><span>NAO PRECISA</span></div>`
        : '';

    const itemsHtml = (order.items ?? [])
      .map((item) => {
        const sizePart = item.sizeName ? ` (${this.escapeHtml(item.sizeName)})` : '';
        const complementsHtml = (item.complements ?? [])
          .map(
            (c) =>
              `<div class="comp">+ ${c.quantity}x ${this.escapeHtml(c.name)} (${formatBrl(c.price * c.quantity)})</div>`
          )
          .join('');
        return `
          <div class="item">
            <div class="row bold">
              <span>${item.quantity}x ${this.escapeHtml(item.menuItemName)}${sizePart}</span>
              <span>${formatBrl(item.totalPrice)}</span>
            </div>
            ${complementsHtml}
          </div>
        `;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comanda #${shortId}</title>
  <style>
    @page { size: 80mm auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      width: 74mm;
      margin: 0 auto;
      padding: 4px;
      font-size: 12px;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .title { font-size: 15px; font-weight: bold; text-transform: uppercase; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; }
    .item { margin-bottom: 5px; }
    .comp { padding-left: 10px; font-size: 11px; }
    .total { font-size: 14px; font-weight: bold; margin-top: 4px; }
    .payment-box { border: 1px solid #000; padding: 4px; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="center title">${this.escapeHtml(order.restaurantName)}</div>
  <div class="center bold">COMANDA DE COZINHA #${shortId}</div>
  <div class="center">${this.escapeHtml(createdDate)}</div>
  <div class="divider"></div>
  <div><span class="bold">CLIENTE:</span> ${this.escapeHtml(order.customerName)}</div>
  ${order.deliveryAddress ? `<div><span class="bold">ENTREGA:</span> ${this.escapeHtml(order.deliveryAddress)}</div>` : ''}
  <div class="divider"></div>
  <div class="bold" style="margin-bottom: 4px;">ITENS DO PEDIDO</div>
  ${itemsHtml}
  <div class="divider"></div>
  <div class="row"><span>Subtotal:</span><span>${formatBrl(order.subtotal)}</span></div>
  <div class="row"><span>Taxa Entrega:</span><span>${formatBrl(order.deliveryFee)}</span></div>
  <div class="row total"><span>TOTAL:</span><span>${formatBrl(order.total)}</span></div>
  <div class="payment-box">
    <div class="center bold">${paymentLabel}</div>
    ${changeLine}
  </div>
  <div class="divider"></div>
  <div class="center" style="font-size: 10px;">FoodRush Delivery</div>
</body>
</html>`;
  }

  printOrderReceipt(order: OrderResponse): boolean {
    if (!this.isBrowser) return false;

    const html = this.buildReceiptHtml(order);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('data-testid', 'thermal-receipt-iframe');
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      return false;
    }

    doc.open();
    doc.write(html);
    doc.close();

    iframe.contentWindow.focus();
    iframe.contentWindow.print();

    setTimeout(() => {
      iframe.remove();
    }, 1000);

    return true;
  }

  private escapeHtml(text: string): string {
    return (text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
