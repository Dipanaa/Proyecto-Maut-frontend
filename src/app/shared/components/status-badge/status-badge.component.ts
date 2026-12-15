import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DriverStatus, VehicleStatus } from '../../../core/models/fleet.model';
import { BillingStatus, OperationalStatus } from '../../../core/models/order.model';

export type AnyStatus = OperationalStatus | BillingStatus | DriverStatus | VehicleStatus;

interface BadgeMeta {
  label: string;
  classes: string;
  dotClass: string;
}

const STATUS_MAP: Record<AnyStatus, BadgeMeta> = {
  BORRADOR: {
    label: 'Borrador',
    classes: 'bg-slate-100 text-slate-700',
    dotClass: 'bg-slate-400',
  },
  ASIGNADA: {
    label: 'Asignada',
    classes: 'bg-blue-50 text-blue-700',
    dotClass: 'bg-blue-500',
  },
  EN_TRANSITO: {
    label: 'En Tránsito',
    classes: 'bg-cyan-50 text-cyan-700',
    dotClass: 'bg-cyan-500',
  },
  ENTREGADA: {
    label: 'Entregada',
    classes: 'bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  INCIDENCIA: {
    label: 'Incidencia',
    classes: 'bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
  NO_FACTURADA: {
    label: 'No Facturada',
    classes: 'bg-slate-100 text-slate-600',
    dotClass: 'bg-slate-400',
  },
  FACTURADA: {
    label: 'Facturada',
    classes: 'bg-blue-50 text-blue-700',
    dotClass: 'bg-blue-600',
  },
  ABONADA_PARCIAL: {
    label: 'Abonada Parcial',
    classes: 'bg-cyan-50 text-cyan-700',
    dotClass: 'bg-cyan-500',
  },
  PAGADA: {
    label: 'Pagada',
    classes: 'bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  DISPONIBLE: {
    label: 'Disponible',
    classes: 'bg-blue-50 text-blue-700',
    dotClass: 'bg-blue-600',
  },
  EN_RUTA: {
    label: 'En Ruta',
    classes: 'bg-cyan-50 text-cyan-700',
    dotClass: 'bg-cyan-500',
  },
  INACTIVO: {
    label: 'Inactivo',
    classes: 'bg-slate-100 text-slate-500',
    dotClass: 'bg-slate-400',
  },
  MANTENIMIENTO: {
    label: 'Mantenimiento',
    classes: 'bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
      [class]="meta().classes"
    >
      <span class="h-1.5 w-1.5 rounded-full" [class]="meta().dotClass"></span>
      {{ meta().label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<AnyStatus>();

  protected readonly meta = computed(() => STATUS_MAP[this.status()]);
}
