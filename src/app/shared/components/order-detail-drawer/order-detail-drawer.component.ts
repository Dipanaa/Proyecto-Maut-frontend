import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TransportOrder } from '../../../core/models/order.model';
import { BillingStore } from '../../../core/services/billing.store';
import { FleetStore } from '../../../core/services/fleet.store';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import {
  MotionBackdropDirective,
  MotionCardDirective,
  MotionDrawerDirective,
  MotionTapDirective,
} from '../../animations/motion.directives';

@Component({
  selector: 'app-order-detail-drawer',
  imports: [
    CurrencyPipe,
    DatePipe,
    StatusBadgeComponent,
    MotionBackdropDirective,
    MotionDrawerDirective,
    MotionCardDirective,
    MotionTapDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (order(); as current) {
      <div
        appMotionBackdrop
        class="fixed inset-0 z-50 flex justify-end bg-[#0B1528]/40 backdrop-blur-[2px]"
        (click)="closed.emit()"
      >
        <aside
          appMotionDrawer
          class="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div class="flex items-start justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-semibold tracking-wide text-blue-600">
                  {{ current.code }}
                </span>
                <app-status-badge [status]="current.operationalStatus" />
                <app-status-badge [status]="current.billingStatus" />
              </div>
              <h2 class="mt-1.5 text-lg font-bold text-[#1A1A1A]">{{ current.clientName }}</h2>
              <p class="text-xs text-[#6C7A89]">
                Creada el {{ current.createdAt | date: 'dd/MM/yyyy HH:mm' }}
              </p>
            </div>
            <button
              appMotionTap
              type="button"
              aria-label="Cerrar detalle"
              (click)="closed.emit()"
              class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#F8F9FA] text-slate-500 transition-colors hover:bg-slate-200 hover:text-[#1A1A1A]"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>

          <!-- Content -->
          <div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <!-- Ruta y Montos -->
            <div
              appMotionCard
              [motionInteractive]="false"
              class="rounded-[20px] bg-gradient-to-br from-[#0F62FE] to-[#0052CC] p-5 text-white"
            >
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p class="text-[11px] font-medium uppercase tracking-wider text-blue-100">Inicio</p>
                  <p class="mt-0.5 text-sm font-semibold">{{ current.origin }}</p>
                </div>
                <div>
                  <p class="text-[11px] font-medium uppercase tracking-wider text-blue-100">Destino</p>
                  <p class="mt-0.5 text-sm font-semibold">{{ current.destination }}</p>
                </div>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
                <div>
                  <p class="text-[11px] text-blue-100">Flete Pactado</p>
                  <p class="text-xl font-bold tracking-tight">
                    {{ current.freightAmount | currency: 'USD' : 'symbol' : '1.0-0' }}
                  </p>
                </div>
                <div>
                  <p class="text-[11px] text-blue-100">
                    {{ current.actualAllowance !== null ? 'Consumos / Pago Chofer' : 'Viático Estimado' }}
                  </p>
                  <p class="text-xl font-bold tracking-tight">
                    {{
                      (current.actualAllowance ?? current.estimatedAllowance)
                        | currency: 'USD' : 'symbol' : '1.0-0'
                    }}
                  </p>
                  <p class="text-[10px] text-blue-100/80">
                    @if (current.actualAllowance !== null) {
                      Estimado: {{ current.estimatedAllowance | currency: 'USD' : 'symbol' : '1.0-0' }}
                    } @else {
                      Se liquida al completar entrega (POD) y facturar
                    }
                  </p>
                </div>
              </div>
            </div>

            <!-- Incidencia activa -->
            @if (current.incidentReason) {
              <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p class="text-xs font-semibold text-amber-800">Incidencia Reportada en Ruta</p>
                <p class="mt-1 text-xs text-amber-700">{{ current.incidentReason }}</p>
              </div>
            }

            <!-- Productos (variables) -->
            <div class="rounded-[20px] border border-slate-100 bg-[#F8F9FA] p-4">
              <div class="flex items-center justify-between">
                <h3 class="text-xs font-semibold uppercase tracking-wide text-[#6C7A89]">
                  Detalle de Productos ({{ current.products.length }})
                </h3>
              </div>
              <div class="mt-3 space-y-2">
                @for (product of current.products; track product.id) {
                  <div class="flex items-start justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
                    <div>
                      <p class="text-sm font-medium text-[#1A1A1A]">{{ product.name }}</p>
                      @if (product.notes) {
                        <p class="text-xs text-[#6C7A89]">{{ product.notes }}</p>
                      }
                    </div>
                    <span class="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {{ product.quantity }} {{ product.unit }}
                    </span>
                  </div>
                }
              </div>
            </div>

            <!-- Flota asignada y Respaldo POD -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="rounded-[20px] border border-slate-100 bg-white p-4 shadow-2xs">
                <p class="text-xs font-semibold uppercase tracking-wide text-[#6C7A89]">
                  Asignación de Flota
                </p>
                @if (assignedDriver(); as driver) {
                  <p class="mt-2 text-sm font-semibold text-[#1A1A1A]">{{ driver.fullName }}</p>
                  <p class="text-xs text-[#6C7A89]">Licencia {{ driver.licenseClass }} · {{ driver.phone }}</p>
                  <div class="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] px-2.5 py-1 text-xs font-semibold text-[#1A1A1A]">
                    <span>Patente:</span>
                    <span class="text-blue-600">{{ current.vehiclePlate }}</span>
                  </div>
                } @else {
                  <p class="mt-2 text-xs text-[#6C7A89]">
                    Sin chofer ni camión asignado. Asigna desde Torre de Despacho.
                  </p>
                }
              </div>

              <div class="rounded-[20px] border border-slate-100 bg-white p-4 shadow-2xs">
                <p class="text-xs font-semibold uppercase tracking-wide text-[#6C7A89]">
                  Respaldo Entrega (POD)
                </p>
                @if (current.podReference; as pod) {
                  <p class="mt-2 text-sm font-bold text-emerald-700">{{ pod.code }}</p>
                  <p class="text-xs text-[#1A1A1A]">Recibió: {{ pod.receiverName }}</p>
                  <p class="text-[11px] text-[#6C7A89]">
                    {{ pod.deliveredAt | date: 'dd/MM/yyyy HH:mm' }}
                  </p>
                  @if (pod.notes) {
                    <p class="mt-1 text-xs text-[#6C7A89]">{{ pod.notes }}</p>
                  }
                } @else {
                  <p class="mt-2 text-xs text-[#6C7A89]">
                    Pendiente de entrega y certificación POD.
                  </p>
                }
              </div>
            </div>

            <!-- Factura asociada -->
            @if (linkedInvoice(); as invoice) {
              <div class="rounded-[20px] border border-blue-100 bg-blue-50/50 p-4">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      Factura Vinculada
                    </p>
                    <p class="mt-0.5 text-base font-bold text-[#1A1A1A]">{{ invoice.folio }}</p>
                  </div>
                  <div class="text-right">
                    <p class="text-xs text-[#6C7A89]">Recaudado / Total</p>
                    <p class="text-sm font-bold text-[#1A1A1A]">
                      {{ invoice.paidAmount | currency: 'USD' : 'symbol' : '1.0-0' }} /
                      {{ invoice.totalAmount | currency: 'USD' : 'symbol' : '1.0-0' }}
                    </p>
                  </div>
                </div>
              </div>
            }

            <!-- Audit Trail -->
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wide text-[#6C7A89]">
                Historial de Auditoría ({{ current.history.length }})
              </h3>
              <ol class="mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
                @for (entry of current.history; track entry.id) {
                  <li class="relative">
                    <span
                      class="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white"
                      [class]="entry.scope === 'BILLING' ? 'bg-cyan-500' : 'bg-blue-600'"
                    ></span>
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-semibold text-[#1A1A1A]">
                        @if (entry.previousStatus) {
                          {{ entry.previousStatus }} → {{ entry.newStatus }}
                        } @else {
                          {{ entry.newStatus }}
                        }
                      </span>
                      <span class="text-[11px] text-[#6C7A89]">
                        {{ entry.timestamp | date: 'dd/MM HH:mm' }}
                      </span>
                    </div>
                    <p class="mt-0.5 text-xs text-[#6C7A89]">{{ entry.note }}</p>
                    <p class="text-[11px] font-medium text-slate-400">{{ entry.actor }}</p>
                  </li>
                }
              </ol>
            </div>
          </div>
        </aside>
      </div>
    }
  `,
})
export class OrderDetailDrawerComponent {
  private readonly fleetStore = inject(FleetStore);
  private readonly billingStore = inject(BillingStore);

  readonly order = input<TransportOrder | null>(null);
  readonly closed = output<void>();

  protected readonly assignedDriver = computed(() => {
    const current = this.order();
    return current ? this.fleetStore.getDriverById(current.driverId) : undefined;
  });

  protected readonly linkedInvoice = computed(() => {
    const current = this.order();
    return current?.invoiceId ? this.billingStore.getInvoiceById(current.invoiceId) : undefined;
  });
}
