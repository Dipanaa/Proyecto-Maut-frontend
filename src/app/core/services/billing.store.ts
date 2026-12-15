import { Injectable, computed, inject, signal } from '@angular/core';
import { INITIAL_INVOICES } from '../mocks/billing.dummy';
import { Invoice, Payment, RegisterPaymentInput } from '../models/billing.model';
import { BillingStatus } from '../models/order.model';
import { OrdersStore } from './orders.store';

@Injectable({ providedIn: 'root' })
export class BillingStore {
  private readonly ordersStore = inject(OrdersStore);
  private readonly _invoices = signal<Invoice[]>(INITIAL_INVOICES);

  readonly invoices = this._invoices.asReadonly();

  readonly summary = computed(() => {
    const list = this._invoices();
    const totalInvoiced = list.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalCollected = list.reduce(
      (sum, inv) => sum + this.calculatePaidAmount(inv.payments),
      0,
    );
    const totalPending = Math.max(0, totalInvoiced - totalCollected);
    const collectionRate = totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

    return {
      invoiceCount: list.length,
      paidInvoicesCount: list.filter((inv) => this.getInvoiceStatus(inv) === 'PAGADA').length,
      pendingInvoicesCount: list.filter((inv) => this.getInvoiceStatus(inv) !== 'PAGADA').length,
      totalInvoiced,
      totalCollected,
      totalPending,
      collectionRate,
    };
  });

  getInvoiceById(invoiceId: string): Invoice | undefined {
    return this._invoices().find((inv) => inv.id === invoiceId);
  }

  getInvoiceStatus(invoice: Invoice): BillingStatus {
    const paid = this.calculatePaidAmount(invoice.payments);
    if (paid <= 0) return 'FACTURADA';
    if (paid >= invoice.totalAmount) return 'PAGADA';
    return 'ABONADA_PARCIAL';
  }

  getPendingBalance(invoice: Invoice): number {
    return Math.max(0, invoice.totalAmount - this.calculatePaidAmount(invoice.payments));
  }

  /**
   * Emite una factura inmutable sobre una o varias órdenes entregadas del mismo cliente
   * y actualiza automáticamente el billingStatus de cada orden asociada a FACTURADA.
   */
  emitInvoice(orderIds: string[]): Invoice | null {
    if (orderIds.length === 0) return null;

    const billableMap = new Map(
      this.ordersStore.billableOrders().map((order) => [order.id, order]),
    );

    const selectedOrders = orderIds
      .map((id) => billableMap.get(id))
      .filter((order): order is NonNullable<typeof order> => Boolean(order));

    if (selectedOrders.length !== orderIds.length) {
      return null;
    }

    const clientName = selectedOrders[0].clientName;
    const sameClient = selectedOrders.every((order) => order.clientName === clientName);
    if (!sameClient) {
      return null;
    }

    const nextFolioNumber = this.extractMaxFolioNumber() + 1;
    const folio = `FAC-${nextFolioNumber}`;
    const totalAmount = selectedOrders.reduce((sum, order) => sum + order.freightAmount, 0);

    const invoice: Invoice = {
      id: `inv-${Date.now()}`,
      folio,
      orderIds: selectedOrders.map((o) => o.id),
      clientName,
      issuedAt: new Date().toISOString(),
      totalAmount,
      paidAmount: 0,
      payments: [],
    };

    this._invoices.update((list) => [invoice, ...list]);

    this.ordersStore.updateBillingStatus(
      invoice.orderIds,
      'FACTURADA',
      invoice.id,
      `Factura ${invoice.folio} emitida por $${totalAmount.toLocaleString('en-US')}.`,
    );

    return invoice;
  }

  /**
   * Registra un abono inmutable sobre una factura, recalcula el saldo desde la suma de abonos
   * y sincroniza el billingStatus de las órdenes vinculadas (ABONADA_PARCIAL o PAGADA).
   */
  registerPayment(input: RegisterPaymentInput): boolean {
    const invoice = this.getInvoiceById(input.invoiceId);
    const amount = Number(input.amount);
    if (!invoice || !Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    const pending = this.getPendingBalance(invoice);
    if (amount > pending) {
      return false;
    }

    const payment: Payment = {
      id: `pay-${Date.now()}`,
      date: input.date || new Date().toISOString().slice(0, 10),
      amount,
      method: input.method,
      reference: input.reference.trim() || `REF-${Date.now().toString().slice(-6)}`,
    };

    const nextPayments = [...invoice.payments, payment];
    const nextPaidAmount = this.calculatePaidAmount(nextPayments);
    const nextStatus: BillingStatus =
      nextPaidAmount >= invoice.totalAmount ? 'PAGADA' : 'ABONADA_PARCIAL';

    this._invoices.update((list) =>
      list.map((item) =>
        item.id === invoice.id
          ? {
              ...item,
              paidAmount: nextPaidAmount,
              payments: nextPayments,
            }
          : item,
      ),
    );

    const remaining = Math.max(0, invoice.totalAmount - nextPaidAmount);
    const note =
      nextStatus === 'PAGADA'
        ? `Abono final de $${amount.toLocaleString('en-US')} (${payment.method} · ${payment.reference}). Factura ${invoice.folio} saldada.`
        : `Abono parcial de $${amount.toLocaleString('en-US')} (${payment.method} · ${payment.reference}). Saldo pendiente: $${remaining.toLocaleString('en-US')}.`;

    this.ordersStore.updateBillingStatus(invoice.orderIds, nextStatus, invoice.id, note);
    return true;
  }

  private calculatePaidAmount(payments: Payment[]): number {
    return payments.reduce((sum, p) => sum + p.amount, 0);
  }

  private extractMaxFolioNumber(): number {
    return this._invoices().reduce((max, inv) => {
      const match = inv.folio.match(/(\d+)$/);
      const numeric = match ? Number(match[1]) : 4500;
      return Math.max(max, numeric);
    }, 4500);
  }
}
