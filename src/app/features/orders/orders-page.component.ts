import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  OperationalStatus,
  ProductUnit,
  TransportOrder,
} from '../../core/models/order.model';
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

type StatusFilter = 'ALL' | OperationalStatus;

@Component({
  selector: 'app-orders-page',
  imports: [
    CurrencyPipe,
    DatePipe,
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
  templateUrl: './orders-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly ordersStore = inject(OrdersStore);

  protected readonly productUnits: readonly ProductUnit[] = [
    'Pallets',
    'Cajas',
    'Toneladas',
    'Unidades',
    'Tambores',
    'm³',
  ];

  protected readonly statusFilters: readonly { value: StatusFilter; label: string }[] = [
    { value: 'ALL', label: 'Todas' },
    { value: 'BORRADOR', label: 'Borrador' },
    { value: 'ASIGNADA', label: 'Asignada' },
    { value: 'EN_TRANSITO', label: 'En Tránsito' },
    { value: 'INCIDENCIA', label: 'Incidencia' },
    { value: 'ENTREGADA', label: 'Entregada' },
  ];

  protected readonly searchTerm = signal('');
  protected readonly selectedStatus = signal<StatusFilter>('ALL');
  protected readonly showCreateModal = signal(false);
  protected readonly selectedOrderId = signal<string | null>(null);
  protected readonly recentCreatedCode = signal<string | null>(null);

  protected readonly selectedOrder = computed<TransportOrder | null>(() => {
    const id = this.selectedOrderId();
    return id ? (this.ordersStore.getOrderById(id) ?? null) : null;
  });

  protected readonly filteredOrders = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.selectedStatus();

    return this.ordersStore.orders().filter((order) => {
      if (status !== 'ALL' && order.operationalStatus !== status) {
        return false;
      }
      if (!query) return true;

      const productNames = order.products.map((p) => p.name.toLowerCase()).join(' ');
      return (
        order.code.toLowerCase().includes(query) ||
        order.clientName.toLowerCase().includes(query) ||
        order.origin.toLowerCase().includes(query) ||
        order.destination.toLowerCase().includes(query) ||
        productNames.includes(query)
      );
    });
  });

  protected readonly orderForm = this.fb.group({
    clientName: ['', [Validators.required, Validators.minLength(2)]],
    origin: ['', [Validators.required, Validators.minLength(2)]],
    destination: ['', [Validators.required, Validators.minLength(2)]],
    estimatedAllowance: [100000, [Validators.required, Validators.min(0)]],
    freightAmount: [1500000, [Validators.required, Validators.min(1)]],
    products: this.fb.array([this.createProductGroup()]),
  });

  protected get productsArray(): FormArray<FormGroup> {
    return this.orderForm.controls.products as FormArray<FormGroup>;
  }

  protected openCreateModal(): void {
    this.showCreateModal.set(true);
  }

  protected closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  protected addProductRow(): void {
    this.productsArray.push(this.createProductGroup());
  }

  protected removeProductRow(index: number): void {
    if (this.productsArray.length <= 1) return;
    this.productsArray.removeAt(index);
  }

  protected submitOrder(): void {
    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      return;
    }

    const raw = this.orderForm.getRawValue();
    const products = this.productsArray.controls.map((group) => ({
      name: String(group.get('name')?.value ?? ''),
      quantity: Number(group.get('quantity')?.value ?? 1),
      unit: (group.get('unit')?.value ?? 'Pallets') as ProductUnit,
      notes: String(group.get('notes')?.value ?? '') || undefined,
    }));

    const created = this.ordersStore.createOrder({
      clientName: String(raw.clientName ?? ''),
      origin: String(raw.origin ?? ''),
      destination: String(raw.destination ?? ''),
      estimatedAllowance: Number(raw.estimatedAllowance ?? 0),
      freightAmount: Number(raw.freightAmount ?? 0),
      products,
    });

    this.recentCreatedCode.set(created.code);
    this.resetForm();
    this.showCreateModal.set(false);
  }

  protected openDetail(orderId: string): void {
    this.selectedOrderId.set(orderId);
  }

  protected closeDetail(): void {
    this.selectedOrderId.set(null);
  }

  protected onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
  }

  protected setStatusFilter(status: StatusFilter): void {
    this.selectedStatus.set(status);
  }

  private createProductGroup(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      quantity: [1, [Validators.required, Validators.min(1)]],
      unit: ['Pallets' as ProductUnit, [Validators.required]],
      notes: [''],
    });
  }

  private resetForm(): void {
    this.orderForm.reset({
      clientName: '',
      origin: '',
      destination: '',
      estimatedAllowance: 100000,
      freightAmount: 1500000,
    });
    while (this.productsArray.length > 1) {
      this.productsArray.removeAt(this.productsArray.length - 1);
    }
    this.productsArray.at(0).reset({
      name: '',
      quantity: 1,
      unit: 'Pallets',
      notes: '',
    });
  }
}
