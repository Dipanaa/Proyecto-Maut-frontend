import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { OperationalStatus, TransportOrder } from '../../core/models/order.model';
import { FleetStore } from '../../core/services/fleet.store';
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

type DispatchFilter = 'ALL' | OperationalStatus;

const STATUS_PRIORITY: Record<OperationalStatus, number> = {
  BORRADOR: 0,
  INCIDENCIA: 1,
  EN_TRANSITO: 2,
  ASIGNADA: 3,
  ENTREGADA: 4,
};

@Component({
  selector: 'app-dispatch-page',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    OrderDetailDrawerComponent,
    MotionCardDirective,
    MotionModalDirective,
    MotionBackdropDirective,
    MotionFadeDirective,
    MotionTapDirective,
  ],
  templateUrl: './dispatch-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatchPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly ordersStore = inject(OrdersStore);
  protected readonly fleetStore = inject(FleetStore);

  protected readonly selectedFilter = signal<DispatchFilter>('ALL');
  protected readonly searchTerm = signal('');

  protected readonly detailOrderId = signal<string | null>(null);
  protected readonly assignModalOrderId = signal<string | null>(null);
  protected readonly podModalOrderId = signal<string | null>(null);
  protected readonly incidentModalOrderId = signal<string | null>(null);
  protected readonly podError = signal<string | null>(null);
  protected readonly feedbackBanner = signal<{ message: string; showBillingLink?: boolean } | null>(
    null,
  );

  protected readonly detailOrder = computed<TransportOrder | null>(() => {
    const id = this.detailOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly assignModalOrder = computed<TransportOrder | null>(() => {
    const id = this.assignModalOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly podModalOrder = computed<TransportOrder | null>(() => {
    const id = this.podModalOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly incidentModalOrder = computed<TransportOrder | null>(() => {
    const id = this.incidentModalOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly assignableDrivers = computed(() =>
    this.fleetStore
      .drivers()
      .filter((driver) => driver.status !== 'INACTIVO')
      .sort((a, b) => (a.status === 'DISPONIBLE' ? -1 : b.status === 'DISPONIBLE' ? 1 : 0)),
  );

  protected readonly assignableVehicles = computed(() =>
    this.fleetStore
      .vehicles()
      .filter((vehicle) => vehicle.status !== 'MANTENIMIENTO')
      .sort((a, b) => (a.status === 'DISPONIBLE' ? -1 : b.status === 'DISPONIBLE' ? 1 : 0)),
  );

  protected readonly filteredOrders = computed(() => {
    const filter = this.selectedFilter();
    const query = this.searchTerm().trim().toLowerCase();

    return [...this.ordersStore.orders()]
      .filter((order) => {
        if (filter !== 'ALL' && order.operationalStatus !== filter) {
          return false;
        }
        if (!query) return true;
        const driverName = this.getDriverName(order.driverId).toLowerCase();
        return (
          order.code.toLowerCase().includes(query) ||
          order.clientName.toLowerCase().includes(query) ||
          order.origin.toLowerCase().includes(query) ||
          order.destination.toLowerCase().includes(query) ||
          driverName.includes(query) ||
          (order.vehiclePlate ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => STATUS_PRIORITY[a.operationalStatus] - STATUS_PRIORITY[b.operationalStatus]);
  });

  protected readonly filterTabs = computed(() => {
    const stats = this.ordersStore.stats();
    return [
      { value: 'ALL' as DispatchFilter, label: 'Todas', count: stats.total },
      { value: 'BORRADOR' as DispatchFilter, label: 'Por Asignar', count: stats.draft },
      { value: 'ASIGNADA' as DispatchFilter, label: 'Asignadas', count: stats.assigned },
      { value: 'EN_TRANSITO' as DispatchFilter, label: 'En Tránsito', count: stats.inTransit },
      { value: 'INCIDENCIA' as DispatchFilter, label: 'Incidencias', count: stats.incident },
      { value: 'ENTREGADA' as DispatchFilter, label: 'Entregadas', count: stats.delivered },
    ];
  });

  protected readonly assignForm = this.fb.group({
    driverId: ['', [Validators.required]],
    vehiclePlate: ['', [Validators.required]],
  });

  protected readonly podForm = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(3)]],
    receiverName: ['', [Validators.required, Validators.minLength(2)]],
    actualAllowance: [0, [Validators.required, Validators.min(0)]],
    notes: [''],
  });

  protected readonly incidentForm = this.fb.group({
    reason: ['', [Validators.required, Validators.minLength(5)]],
  });

  protected getDriverName(driverId: string | null): string {
    return this.fleetStore.getDriverById(driverId)?.fullName ?? 'Sin asignar';
  }

  protected onSearchChange(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected openAssignModal(order: TransportOrder): void {
    this.assignModalOrderId.set(order.id);
    const defaultDriverId = order.driverId ?? this.assignableDrivers()[0]?.id ?? '';
    const defaultDriver = this.fleetStore.getDriverById(defaultDriverId);
    const defaultPlate =
      order.vehiclePlate ??
      (defaultDriver?.defaultVehiclePlate &&
      this.assignableVehicles().some((v) => v.plate === defaultDriver.defaultVehiclePlate)
        ? defaultDriver.defaultVehiclePlate
        : (this.assignableVehicles()[0]?.plate ?? ''));

    this.assignForm.reset({
      driverId: defaultDriverId,
      vehiclePlate: defaultPlate,
    });
  }

  protected onDriverSelectionChange(): void {
    const selectedDriverId = this.assignForm.controls.driverId.value;
    const driver = this.fleetStore.getDriverById(selectedDriverId);
    if (!driver?.defaultVehiclePlate) return;

    const plateExists = this.assignableVehicles().some(
      (v) => v.plate === driver.defaultVehiclePlate,
    );
    if (plateExists) {
      this.assignForm.controls.vehiclePlate.setValue(driver.defaultVehiclePlate);
    }
  }

  protected submitAssign(): void {
    const order = this.assignModalOrder();
    if (!order || this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      return;
    }

    const { driverId, vehiclePlate } = this.assignForm.getRawValue();
    const ok = this.ordersStore.assignFleet(order.id, String(driverId), String(vehiclePlate));
    if (ok) {
      this.feedbackBanner.set({
        message: `Flota asignada a ${order.code}: ${this.getDriverName(driverId)} · Patente ${vehiclePlate}.`,
      });
      this.assignModalOrderId.set(null);
    }
  }

  protected startTransit(order: TransportOrder): void {
    if (this.ordersStore.startTransit(order.id)) {
      this.feedbackBanner.set({
        message: `Orden ${order.code} despachada. Estado actualizado a EN TRÁNSITO.`,
      });
    }
  }

  protected openIncidentModal(order: TransportOrder): void {
    this.incidentModalOrderId.set(order.id);
    this.incidentForm.reset({ reason: '' });
  }

  protected submitIncident(): void {
    const order = this.incidentModalOrder();
    if (!order || this.incidentForm.invalid) {
      this.incidentForm.markAllAsTouched();
      return;
    }

    const reason = String(this.incidentForm.controls.reason.value ?? '');
    if (this.ordersStore.reportIncident(order.id, reason)) {
      this.feedbackBanner.set({
        message: `Incidencia registrada en ${order.code}.`,
      });
      this.incidentModalOrderId.set(null);
    }
  }

  protected resolveIncident(order: TransportOrder): void {
    if (this.ordersStore.resolveIncident(order.id, 'Incidencia resuelta en ruta; viaje retomado.')) {
      this.feedbackBanner.set({
        message: `Incidencia resuelta en ${order.code}. Camión de regreso EN TRÁNSITO.`,
      });
    }
  }

  protected openPodModal(order: TransportOrder): void {
    this.podModalOrderId.set(order.id);
    this.podError.set(null);
    const suggestedCode = `POD-${order.code.replace('OT-', '')}`;
    this.podForm.reset({
      code: suggestedCode,
      receiverName: '',
      actualAllowance: order.actualAllowance ?? order.estimatedAllowance,
      notes: '',
    });
  }

  protected submitPod(): void {
    const order = this.podModalOrder();
    if (!order || this.podForm.invalid) {
      this.podForm.markAllAsTouched();
      return;
    }

    const raw = this.podForm.getRawValue();
    const podCode = String(raw.code ?? '').trim().toUpperCase();

    if (this.ordersStore.isPodCodeTaken(podCode, order.id)) {
      this.podError.set(`El código POD "${podCode}" ya fue utilizado en otra orden. Ingresa un código único.`);
      return;
    }

    const actualAllowance = Number(raw.actualAllowance ?? order.estimatedAllowance);
    const ok = this.ordersStore.completeDelivery(
      order.id,
      {
        code: podCode,
        receiverName: String(raw.receiverName ?? ''),
        notes: String(raw.notes ?? '') || undefined,
      },
      actualAllowance,
    );

    if (ok) {
      this.podError.set(null);
      this.feedbackBanner.set({
        message: `Orden ${order.code} marcada como ENTREGADA con respaldo único ${podCode}. Ya está habilitada para facturación.`,
        showBillingLink: true,
      });
      this.podModalOrderId.set(null);
    }
  }
}
