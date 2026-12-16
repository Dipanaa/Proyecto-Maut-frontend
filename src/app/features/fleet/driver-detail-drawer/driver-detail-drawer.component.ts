import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Driver } from '../../../core/models/fleet.model';
import { DriverExpenseCategory, TransportOrder } from '../../../core/models/order.model';
import { OrdersStore } from '../../../core/services/orders.store';
import {
  MotionBackdropDirective,
  MotionCardDirective,
  MotionDrawerDirective,
  MotionFadeDirective,
  MotionTapDirective,
} from '../../../shared/animations/motion.directives';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type DriverDetailTab = 'info' | 'trips';
type TripStatusFilter = 'ALL' | 'ASSIGNED' | 'COMPLETED' | 'PAYABLE';
type DateSortOrder = 'desc' | 'asc';

const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const EXPENSE_CATEGORY_LABELS: Record<DriverExpenseCategory, string> = {
  COMBUSTIBLE: 'Combustible',
  PEAJE: 'Peaje',
  VIATICO: 'Viático / Alimentación',
  BONO_VIAJE: 'Pago / Bono Viaje',
  OTRO: 'Otro Consumo',
};

@Component({
  selector: 'app-driver-detail-drawer',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    StatusBadgeComponent,
    MotionBackdropDirective,
    MotionDrawerDirective,
    MotionCardDirective,
    MotionFadeDirective,
    MotionTapDirective,
  ],
  templateUrl: './driver-detail-drawer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverDetailDrawerComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly ordersStore = inject(OrdersStore);

  readonly driver = input<Driver | null>(null);
  readonly closed = output<void>();

  protected readonly activeTab = signal<DriverDetailTab>('info');
  protected readonly selectedMonth = signal<string>(this.getCurrentYearMonth());
  protected readonly statusFilter = signal<TripStatusFilter>('ALL');
  protected readonly sortOrder = signal<DateSortOrder>('desc');
  protected readonly expandedExpenseOrderId = signal<string | null>(null);

  protected readonly expenseCategories: readonly { value: DriverExpenseCategory; label: string }[] =
    [
      { value: 'COMBUSTIBLE', label: EXPENSE_CATEGORY_LABELS.COMBUSTIBLE },
      { value: 'PEAJE', label: EXPENSE_CATEGORY_LABELS.PEAJE },
      { value: 'VIATICO', label: EXPENSE_CATEGORY_LABELS.VIATICO },
      { value: 'BONO_VIAJE', label: EXPENSE_CATEGORY_LABELS.BONO_VIAJE },
      { value: 'OTRO', label: EXPENSE_CATEGORY_LABELS.OTRO },
    ];

  protected readonly expenseForm = this.fb.group({
    category: ['COMBUSTIBLE' as DriverExpenseCategory, [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(2)]],
    amount: [0, [Validators.required, Validators.min(1)]],
  });

  /** Todas las órdenes históricas y activas del chofer seleccionado. */
  protected readonly allDriverOrders = computed<TransportOrder[]>(() => {
    const current = this.driver();
    if (!current) return [];
    return this.ordersStore.getOrdersForDriver(current.id);
  });

  /** Meses disponibles con viajes del chofer (más el mes seleccionado) para facilitar la navegación sin mezclar meses. */
  protected readonly availableMonths = computed<string[]>(() => {
    const months = new Set<string>([this.selectedMonth(), this.getCurrentYearMonth()]);
    for (const order of this.allDriverOrders()) {
      months.add(this.extractYearMonth(this.ordersStore.getOrderReferenceDate(order)));
    }
    return [...months].sort((a, b) => b.localeCompare(a));
  });

  /** Órdenes estrictamente del mes seleccionado (nunca junta meses distintos). */
  protected readonly monthlyOrders = computed<TransportOrder[]>(() => {
    const month = this.selectedMonth();
    return this.allDriverOrders().filter(
      (order) => this.extractYearMonth(this.ordersStore.getOrderReferenceDate(order)) === month,
    );
  });

  /** Resumen financiero y operativo exclusivo del mes seleccionado. */
  protected readonly monthlySummary = computed(() => {
    const orders = this.monthlyOrders();
    const assigned = orders.filter((o) => o.operationalStatus !== 'ENTREGADA');
    const completed = orders.filter((o) => o.operationalStatus === 'ENTREGADA');
    const payable = orders.filter((o) => this.ordersStore.isEligibleForDriverPayout(o));
    const pendingInvoice = completed.filter((o) => !this.ordersStore.isEligibleForDriverPayout(o));

    const totalToPay = payable.reduce(
      (sum, o) => sum + this.ordersStore.getDriverPayoutForOrder(o),
      0,
    );

    const pendingInvoiceAmount = pendingInvoice.reduce(
      (sum, o) =>
        sum +
        (o.driverExpenses.length > 0
          ? o.driverExpenses.reduce((acc, e) => acc + e.amount, 0)
          : (o.actualAllowance ?? o.estimatedAllowance)),
      0,
    );

    return {
      totalCount: orders.length,
      assignedCount: assigned.length,
      completedCount: completed.length,
      payableCount: payable.length,
      pendingInvoiceCount: pendingInvoice.length,
      totalToPay,
      pendingInvoiceAmount,
    };
  });

  /** Órdenes del mes filtradas por estado y ordenadas cronológicamente según el selector de fechas. */
  protected readonly filteredMonthlyOrders = computed<TransportOrder[]>(() => {
    const filter = this.statusFilter();
    const direction = this.sortOrder() === 'desc' ? -1 : 1;

    return this.monthlyOrders()
      .filter((order) => {
        if (filter === 'ASSIGNED') return order.operationalStatus !== 'ENTREGADA';
        if (filter === 'COMPLETED') return order.operationalStatus === 'ENTREGADA';
        if (filter === 'PAYABLE') return this.ordersStore.isEligibleForDriverPayout(order);
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(this.ordersStore.getOrderReferenceDate(a)).getTime();
        const timeB = new Date(this.ordersStore.getOrderReferenceDate(b)).getTime();
        return (timeA - timeB) * direction;
      });
  });

  /** Patente actual o habitual del chofer para mostrar en su ficha personal. */
  protected readonly currentVehiclePlate = computed<string | null>(() => {
    const current = this.driver();
    if (!current) return null;
    const active = this.ordersStore.getActiveOrdersForDriver(current.id)[0];
    return active?.vehiclePlate ?? current.defaultVehiclePlate;
  });

  protected readonly selectedMonthLabel = computed(() =>
    this.formatYearMonth(this.selectedMonth()),
  );

  constructor() {
    // Al abrir un chofer distinto, reinicia filtros y enfoca el mes más reciente con viajes.
    effect(() => {
      const current = this.driver();
      if (!current) return;

      const orders = this.ordersStore.getOrdersForDriver(current.id);
      const latestMonth = orders
        .map((o) => this.extractYearMonth(this.ordersStore.getOrderReferenceDate(o)))
        .sort((a, b) => b.localeCompare(a))[0];

      this.activeTab.set('info');
      this.selectedMonth.set(latestMonth ?? this.getCurrentYearMonth());
      this.statusFilter.set('ALL');
      this.sortOrder.set('desc');
      this.expandedExpenseOrderId.set(null);
    });
  }

  protected setTab(tab: DriverDetailTab): void {
    this.activeTab.set(tab);
  }

  protected onMonthChange(event: Event): void {
    const value = (event.target as HTMLSelectElement | HTMLInputElement).value;
    if (value) {
      this.selectedMonth.set(value);
    }
  }

  protected stepMonth(delta: number): void {
    const [yearStr, monthStr] = this.selectedMonth().split('-');
    const date = new Date(Number(yearStr), Number(monthStr) - 1 + delta, 1);
    const nextYear = date.getFullYear();
    const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
    this.selectedMonth.set(`${nextYear}-${nextMonth}`);
  }

  protected toggleSortOrder(): void {
    this.sortOrder.update((order) => (order === 'desc' ? 'asc' : 'desc'));
  }

  protected toggleExpenseForm(orderId: string): void {
    if (this.expandedExpenseOrderId() === orderId) {
      this.expandedExpenseOrderId.set(null);
      return;
    }
    this.expandedExpenseOrderId.set(orderId);
    this.expenseForm.reset({
      category: 'COMBUSTIBLE',
      description: '',
      amount: 0,
    });
  }

  protected submitExpense(orderId: string): void {
    if (this.expenseForm.invalid) {
      this.expenseForm.markAllAsTouched();
      return;
    }

    const raw = this.expenseForm.getRawValue();
    const ok = this.ordersStore.addDriverExpense(orderId, {
      category: (raw.category ?? 'OTRO') as DriverExpenseCategory,
      description: String(raw.description ?? ''),
      amount: Number(raw.amount ?? 0),
    });

    if (ok) {
      this.expenseForm.reset({
        category: 'COMBUSTIBLE',
        description: '',
        amount: 0,
      });
      this.expandedExpenseOrderId.set(null);
    }
  }

  protected removeExpense(orderId: string, expenseId: string): void {
    this.ordersStore.removeDriverExpense(orderId, expenseId);
  }

  protected getCategoryLabel(category: DriverExpenseCategory): string {
    return EXPENSE_CATEGORY_LABELS[category];
  }

  protected formatYearMonth(yearMonth: string): string {
    const [year, month] = yearMonth.split('-');
    const monthIndex = Number(month) - 1;
    const monthName = MONTH_NAMES_ES[monthIndex] ?? month;
    return `${monthName} ${year}`;
  }

  protected getOrderTotalExpenses(order: TransportOrder): number {
    if (order.driverExpenses.length > 0) {
      return order.driverExpenses.reduce((sum, item) => sum + item.amount, 0);
    }
    return order.actualAllowance ?? order.estimatedAllowance;
  }

  private extractYearMonth(isoDate: string): string {
    return isoDate.slice(0, 7);
  }

  private getCurrentYearMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}
