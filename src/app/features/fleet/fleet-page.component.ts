import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Driver, Vehicle } from '../../core/models/fleet.model';
import { FleetStore } from '../../core/services/fleet.store';
import { OrdersStore } from '../../core/services/orders.store';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DriverDetailDrawerComponent } from './driver-detail-drawer/driver-detail-drawer.component';
import {
  MotionBackdropDirective,
  MotionCardDirective,
  MotionFadeDirective,
  MotionModalDirective,
  MotionTapDirective,
} from '../../shared/animations/motion.directives';

type FleetTab = 'drivers' | 'vehicles';

@Component({
  selector: 'app-fleet-page',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    StatusBadgeComponent,
    DriverDetailDrawerComponent,
    MotionCardDirective,
    MotionModalDirective,
    MotionBackdropDirective,
    MotionFadeDirective,
    MotionTapDirective,
  ],
  templateUrl: './fleet-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FleetPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly fleetStore = inject(FleetStore);
  protected readonly ordersStore = inject(OrdersStore);

  protected readonly activeTab = signal<FleetTab>('drivers');
  protected readonly showDriverModal = signal(false);
  protected readonly showVehicleModal = signal(false);
  protected readonly selectedDriverId = signal<string | null>(null);

  protected readonly selectedDriver = computed<Driver | null>(() => {
    const id = this.selectedDriverId();
    return id ? (this.fleetStore.getDriverById(id) ?? null) : null;
  });

  protected readonly driverForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    rut: ['', [Validators.required]],
    phone: ['', [Validators.required]],
    licenseClass: ['A5', [Validators.required]],
    licenseExpiry: ['2028-06-30', [Validators.required]],
  });

  protected readonly vehicleForm = this.fb.group({
    plate: ['', [Validators.required, Validators.minLength(5)]],
    brandModel: ['', [Validators.required]],
    type: ['Tractocamión + Rampla Plana', [Validators.required]],
    capacityTons: [25, [Validators.required, Validators.min(1)]],
    technicalReviewExpiry: ['2027-12-31', [Validators.required]],
  });

  protected setTab(tab: FleetTab): void {
    this.activeTab.set(tab);
  }

  protected openDriverDetail(driver: Driver): void {
    this.selectedDriverId.set(driver.id);
  }

  protected getDriverStats(driverId: string): {
    completedCount: number;
    currentMonthPayout: number;
  } {
    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const orders = this.ordersStore.getOrdersForDriver(driverId);

    let completedCount = 0;
    let currentMonthPayout = 0;

    for (const order of orders) {
      if (order.operationalStatus === 'ENTREGADA') {
        completedCount++;
      }
      const orderMonth = this.ordersStore.getOrderReferenceDate(order).slice(0, 7);
      if (orderMonth === currentYearMonth && this.ordersStore.isEligibleForDriverPayout(order)) {
        currentMonthPayout += this.ordersStore.getDriverPayoutForOrder(order);
      }
    }

    return { completedCount, currentMonthPayout };
  }

  protected toggleDriverAvailability(driver: Driver, event: Event): void {
    event.stopPropagation();
    if (driver.status === 'EN_RUTA') return;
    const nextStatus = driver.status === 'DISPONIBLE' ? 'INACTIVO' : 'DISPONIBLE';
    this.fleetStore.setDriverStatus(driver.id, nextStatus);
  }

  protected toggleVehicleMaintenance(vehicle: Vehicle): void {
    if (vehicle.status === 'EN_RUTA') return;
    const nextStatus = vehicle.status === 'DISPONIBLE' ? 'MANTENIMIENTO' : 'DISPONIBLE';
    this.fleetStore.setVehicleStatus(vehicle.plate, nextStatus);
  }

  protected submitDriver(): void {
    if (this.driverForm.invalid) {
      this.driverForm.markAllAsTouched();
      return;
    }

    const raw = this.driverForm.getRawValue();
    this.fleetStore.addDriver({
      fullName: String(raw.fullName ?? ''),
      rut: String(raw.rut ?? ''),
      phone: String(raw.phone ?? ''),
      licenseClass: String(raw.licenseClass ?? 'A5'),
      licenseExpiry: String(raw.licenseExpiry ?? ''),
    });

    this.driverForm.reset({
      fullName: '',
      rut: '',
      phone: '',
      licenseClass: 'A5',
      licenseExpiry: '2028-06-30',
    });
    this.showDriverModal.set(false);
  }

  protected submitVehicle(): void {
    if (this.vehicleForm.invalid) {
      this.vehicleForm.markAllAsTouched();
      return;
    }

    const raw = this.vehicleForm.getRawValue();
    this.fleetStore.addVehicle({
      plate: String(raw.plate ?? ''),
      brandModel: String(raw.brandModel ?? ''),
      type: String(raw.type ?? ''),
      capacityTons: Number(raw.capacityTons ?? 25),
      technicalReviewExpiry: String(raw.technicalReviewExpiry ?? ''),
    });

    this.vehicleForm.reset({
      plate: '',
      brandModel: '',
      type: 'Tractocamión + Rampla Plana',
      capacityTons: 25,
      technicalReviewExpiry: '2027-12-31',
    });
    this.showVehicleModal.set(false);
  }
}
