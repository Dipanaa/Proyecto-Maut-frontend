import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Invoice, PaymentMethod } from '../../core/models/billing.model';
import { TransportOrder } from '../../core/models/order.model';
import { BillingStore } from '../../core/services/billing.store';
import { OrdersStore } from '../../core/services/orders.store';
import { OrderDetailDrawerComponent } from '../../shared/components/order-detail-drawer/order-detail-drawer.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  MotionBackdropDirective,
  MotionCardDirective,
  MotionFadeDirective,
  MotionModalDirective,
  MotionTapDirective,
} from '../../shared/animations/motion.directives';

@Component({
  selector: 'app-billing-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    StatusBadgeComponent,
    OrderDetailDrawerComponent,
    MotionCardDirective,
    MotionModalDirective,
    MotionBackdropDirective,
    MotionFadeDirective,
    MotionTapDirective,
  ],
  templateUrl: './billing-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BillingPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly ordersStore = inject(OrdersStore);
  protected readonly billingStore = inject(BillingStore);

  protected readonly paymentMethods: readonly PaymentMethod[] = [
    'Transferencia',
    'Cheque',
    'Efectivo',
    'Factoring',
  ];

  protected readonly selectedOrderIds = signal<string[]>([]);
  protected readonly activeInvoiceId = signal<string | null>(null);
  protected readonly detailOrderId = signal<string | null>(null);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly paymentError = signal<string | null>(null);

  protected readonly detailOrder = computed<TransportOrder | null>(() => {
    const id = this.detailOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly activeInvoice = computed<Invoice | null>(() => {
    const id = this.activeInvoiceId();
    return id ? (this.billingStore.getInvoiceById(id) ?? null) : null;
  });

  protected readonly activeInvoicePending = computed(() => {
    const invoice = this.activeInvoice();
    return invoice ? this.billingStore.getPendingBalance(invoice) : 0;
  });

  protected readonly selectedClientLock = computed<string | null>(() => {
    const firstId = this.selectedOrderIds()[0];
    if (!firstId) return null;
    return this.ordersStore.billableOrders().find((o) => o.id === firstId)?.clientName ?? null;
  });

  protected readonly selectedTotalAmount = computed(() => {
    const ids = new Set(this.selectedOrderIds());
    return this.ordersStore
      .billableOrders()
      .filter((order) => ids.has(order.id))
      .reduce((sum, order) => sum + order.freightAmount, 0);
  });

  protected readonly paymentForm = this.fb.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    method: ['Transferencia' as PaymentMethod, [Validators.required]],
    reference: ['', [Validators.required, Validators.minLength(3)]],
    date: [new Date().toISOString().slice(0, 10), [Validators.required]],
  });

  protected isOrderSelected(orderId: string): boolean {
    return this.selectedOrderIds().includes(orderId);
  }

  protected isOrderSelectable(order: TransportOrder): boolean {
    const lock = this.selectedClientLock();
    return lock === null || lock === order.clientName;
  }

  protected toggleOrderSelection(order: TransportOrder): void {
    if (!this.isOrderSelectable(order)) return;

    this.selectedOrderIds.update((ids) =>
      ids.includes(order.id) ? ids.filter((id) => id !== order.id) : [...ids, order.id],
    );
  }

  protected emitSingleInvoice(order: TransportOrder): void {
    const invoice = this.billingStore.emitInvoice([order.id]);
    if (invoice) {
      this.selectedOrderIds.update((ids) => ids.filter((id) => id !== order.id));
      this.feedbackMessage.set(
        `Factura ${invoice.folio} emitida para ${order.code}. Estado financiero actualizado automáticamente a FACTURADA.`,
      );
    }
  }

  protected emitConsolidatedInvoice(): void {
    const ids = this.selectedOrderIds();
    if (ids.length === 0) return;

    const invoice = this.billingStore.emitInvoice(ids);
    if (invoice) {
      this.selectedOrderIds.set([]);
      this.feedbackMessage.set(
        `Factura ${invoice.folio} emitida (${invoice.orderIds.length} órdenes de ${invoice.clientName}). Todas las órdenes pasaron a FACTURADA.`,
      );
    }
  }

  protected openPaymentsModal(invoice: Invoice): void {
    this.activeInvoiceId.set(invoice.id);
    this.paymentError.set(null);
    const pending = this.billingStore.getPendingBalance(invoice);

    this.paymentForm.reset({
      amount: pending,
      method: 'Transferencia',
      reference: '',
      date: new Date().toISOString().slice(0, 10),
    });
  }

  protected fillFullBalance(): void {
    this.paymentForm.controls.amount.setValue(this.activeInvoicePending());
  }

  protected submitPayment(): void {
    const invoice = this.activeInvoice();
    if (!invoice || this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    const raw = this.paymentForm.getRawValue();
    const amount = Number(raw.amount ?? 0);
    const pending = this.activeInvoicePending();

    if (amount > pending) {
      this.paymentError.set(
        `El abono no puede superar el saldo pendiente ($${pending.toLocaleString('en-US')}).`,
      );
      return;
    }

    const ok = this.billingStore.registerPayment({
      invoiceId: invoice.id,
      amount,
      method: (raw.method ?? 'Transferencia') as PaymentMethod,
      reference: String(raw.reference ?? ''),
      date: String(raw.date ?? ''),
    });

    if (ok) {
      this.paymentError.set(null);
      const updated = this.billingStore.getInvoiceById(invoice.id);
      const remaining = updated ? this.billingStore.getPendingBalance(updated) : 0;

      this.feedbackMessage.set(
        remaining === 0
          ? `Abono registrado en ${invoice.folio}. Factura y orden(es) actualizadas a PAGADA.`
          : `Abono parcial de $${amount.toLocaleString('en-US')} registrado en ${invoice.folio}. Saldo restante: $${remaining.toLocaleString('en-US')}.`,
      );

      this.paymentForm.reset({
        amount: remaining,
        method: 'Transferencia',
        reference: '',
        date: new Date().toISOString().slice(0, 10),
      });
    }
  }

  protected getOrderCodes(orderIds: string[]): string[] {
    return orderIds.map((id) => this.ordersStore.getOrderById(id)?.code ?? id);
  }

  protected getProgressPercent(invoice: Invoice): number {
    if (invoice.totalAmount <= 0) return 0;
    return Math.min(100, Math.round((invoice.paidAmount / invoice.totalAmount) * 100));
  }
}
