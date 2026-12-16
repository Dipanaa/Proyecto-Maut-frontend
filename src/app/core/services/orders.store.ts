import { Injectable, computed, inject, signal } from '@angular/core';
import { INITIAL_ORDERS } from '../mocks/orders.dummy';
import {
  BillingStatus,
  CreateOrderInput,
  DriverExpense,
  OperationalStatus,
  OrderHistoryEntry,
  PodReference,
  TransportOrder,
} from '../models/order.model';
import { FleetStore } from './fleet.store';

const ACTIVE_OPERATIONAL_STATUSES: ReadonlySet<OperationalStatus> = new Set([
  'ASIGNADA',
  'EN_TRANSITO',
  'INCIDENCIA',
]);

@Injectable({ providedIn: 'root' })
export class OrdersStore {
  private readonly fleetStore = inject(FleetStore);
  private readonly _orders = signal<TransportOrder[]>(INITIAL_ORDERS);

  readonly orders = this._orders.asReadonly();

  readonly draftOrders = computed(() =>
    this._orders().filter((order) => order.operationalStatus === 'BORRADOR'),
  );

  readonly assignedOrders = computed(() =>
    this._orders().filter((order) => order.operationalStatus === 'ASIGNADA'),
  );

  readonly inTransitOrders = computed(() =>
    this._orders().filter((order) => order.operationalStatus === 'EN_TRANSITO'),
  );

  readonly incidentOrders = computed(() =>
    this._orders().filter((order) => order.operationalStatus === 'INCIDENCIA'),
  );

  readonly deliveredOrders = computed(() =>
    this._orders().filter((order) => order.operationalStatus === 'ENTREGADA'),
  );

  /** Órdenes entregadas con respaldo POD verificado que aún no han sido facturadas. */
  readonly billableOrders = computed(() =>
    this._orders().filter(
      (order) =>
        order.operationalStatus === 'ENTREGADA' &&
        order.podReference !== null &&
        order.billingStatus === 'NO_FACTURADA',
    ),
  );

  readonly stats = computed(() => {
    const list = this._orders();
    return {
      total: list.length,
      draft: list.filter((o) => o.operationalStatus === 'BORRADOR').length,
      assigned: list.filter((o) => o.operationalStatus === 'ASIGNADA').length,
      inTransit: list.filter((o) => o.operationalStatus === 'EN_TRANSITO').length,
      incident: list.filter((o) => o.operationalStatus === 'INCIDENCIA').length,
      delivered: list.filter((o) => o.operationalStatus === 'ENTREGADA').length,
      billableCount: this.billableOrders().length,
      totalFreight: list.reduce((sum, o) => sum + o.freightAmount, 0),
      totalEstimatedAllowance: list.reduce((sum, o) => sum + o.estimatedAllowance, 0),
    };
  });

  getOrderById(orderId: string): TransportOrder | undefined {
    return this._orders().find((o) => o.id === orderId);
  }

  getOrdersForDriver(driverId: string): TransportOrder[] {
    return this._orders().filter((o) => o.driverId === driverId);
  }

  getActiveOrdersForDriver(driverId: string): TransportOrder[] {
    return this._orders().filter(
      (o) => o.driverId === driverId && ACTIVE_OPERATIONAL_STATUSES.has(o.operationalStatus),
    );
  }

  /** Verifica si un código POD ya fue registrado en otra orden (garantiza unicidad). */
  isPodCodeTaken(podCode: string, excludeOrderId?: string): boolean {
    const normalized = podCode.trim().toUpperCase();
    if (!normalized) return false;
    return this._orders().some(
      (o) => o.id !== excludeOrderId && o.podReference?.code.toUpperCase() === normalized,
    );
  }

  /**
   * Determina si una OT está habilitada para pago al chofer:
   * requiere entrega confirmada, código POD único registrado y orden facturada.
   */
  isEligibleForDriverPayout(order: TransportOrder): boolean {
    return (
      order.operationalStatus === 'ENTREGADA' &&
      Boolean(order.podReference?.code?.trim()) &&
      order.billingStatus !== 'NO_FACTURADA'
    );
  }

  /** Calcula el monto total a pagar al chofer por una OT (consumos asociados o viático). */
  getDriverPayoutForOrder(order: TransportOrder): number {
    if (!this.isEligibleForDriverPayout(order)) return 0;
    if (order.driverExpenses.length > 0) {
      return order.driverExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    }
    return order.actualAllowance ?? order.estimatedAllowance;
  }

  /** Fecha de referencia para agrupar viajes por mes (fecha de entrega POD o creación). */
  getOrderReferenceDate(order: TransportOrder): string {
    return order.podReference?.deliveredAt ?? order.createdAt;
  }

  getActiveOrdersForVehicle(plate: string): TransportOrder[] {
    return this._orders().filter(
      (o) => o.vehiclePlate === plate && ACTIVE_OPERATIONAL_STATUSES.has(o.operationalStatus),
    );
  }

  createOrder(input: CreateOrderInput): TransportOrder {
    const nextNumber = this.extractMaxOrderNumber() + 1;
    const code = `OT-2026-${String(nextNumber).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const id = `ord-${Date.now()}`;

    const created: TransportOrder = {
      id,
      code,
      clientName: input.clientName.trim(),
      origin: input.origin.trim(),
      destination: input.destination.trim(),
      estimatedAllowance: Number(input.estimatedAllowance),
      actualAllowance: null,
      driverExpenses: [],
      products: input.products.map((product, index) => ({
        id: `prod-${Date.now()}-${index + 1}`,
        name: product.name.trim(),
        quantity: Number(product.quantity),
        unit: product.unit,
        notes: product.notes?.trim() || undefined,
      })),
      freightAmount: Number(input.freightAmount),
      operationalStatus: 'BORRADOR',
      billingStatus: 'NO_FACTURADA',
      driverId: null,
      vehiclePlate: null,
      podReference: null,
      invoiceId: null,
      incidentReason: null,
      createdAt: now,
      history: [
        this.buildHistoryEntry(
          'OPERATIONAL',
          null,
          'BORRADOR',
          'Operaciones MauT',
          `Orden ingresada (${input.products.length} ítem(s) de carga · Viático est. $${Number(input.estimatedAllowance).toLocaleString('en-US')}).`,
        ),
      ],
    };

    this._orders.update((list) => [created, ...list]);
    return created;
  }

  assignFleet(orderId: string, driverId: string, vehiclePlate: string): boolean {
    const order = this.getOrderById(orderId);
    const driver = this.fleetStore.getDriverById(driverId);
    const vehicle = this.fleetStore.getVehicleByPlate(vehiclePlate);

    if (!order || !driver || !vehicle || order.operationalStatus === 'ENTREGADA') {
      return false;
    }

    const previousDriverId = order.driverId;
    const previousPlate = order.vehiclePlate;
    const nextStatus: OperationalStatus =
      order.operationalStatus === 'BORRADOR' ? 'ASIGNADA' : order.operationalStatus;

    const actionVerb = order.driverId ? 'Reasignación de flota' : 'Asignación inicial';
    const historyEntry = this.buildHistoryEntry(
      'OPERATIONAL',
      order.operationalStatus,
      nextStatus,
      'Torre de Despacho',
      `${actionVerb}: ${driver.fullName} · Patente ${vehicle.plate}.`,
    );

    this._orders.update((list) =>
      list.map((item) =>
        item.id === orderId
          ? {
              ...item,
              driverId: driver.id,
              vehiclePlate: vehicle.plate,
              operationalStatus: nextStatus,
              history: [historyEntry, ...item.history],
            }
          : item,
      ),
    );

    // Sincronizar disponibilidad de flota (ocupa los nuevos y libera los previos si quedaron sin viajes activos).
    this.fleetStore.setDriverStatus(driver.id, 'EN_RUTA');
    this.fleetStore.setVehicleStatus(vehicle.plate, 'EN_RUTA');

    if (previousDriverId && previousDriverId !== driver.id) {
      this.releaseDriverIfIdle(previousDriverId);
    }
    if (previousPlate && previousPlate !== vehicle.plate) {
      this.releaseVehicleIfIdle(previousPlate);
    }

    return true;
  }

  startTransit(orderId: string): boolean {
    const order = this.getOrderById(orderId);
    if (!order || order.operationalStatus !== 'ASIGNADA' || !order.driverId || !order.vehiclePlate) {
      return false;
    }

    const historyEntry = this.buildHistoryEntry(
      'OPERATIONAL',
      'ASIGNADA',
      'EN_TRANSITO',
      'Torre de Despacho',
      `Inicio de ruta desde ${order.origin} hacia ${order.destination}.`,
    );

    this._orders.update((list) =>
      list.map((item) =>
        item.id === orderId
          ? {
              ...item,
              operationalStatus: 'EN_TRANSITO',
              incidentReason: null,
              history: [historyEntry, ...item.history],
            }
          : item,
      ),
    );
    return true;
  }

  reportIncident(orderId: string, reason: string): boolean {
    const order = this.getOrderById(orderId);
    const trimmedReason = reason.trim();
    if (
      !order ||
      !trimmedReason ||
      (order.operationalStatus !== 'EN_TRANSITO' && order.operationalStatus !== 'ASIGNADA')
    ) {
      return false;
    }

    const historyEntry = this.buildHistoryEntry(
      'OPERATIONAL',
      order.operationalStatus,
      'INCIDENCIA',
      'Torre de Despacho',
      `Incidencia en ruta: ${trimmedReason}`,
    );

    this._orders.update((list) =>
      list.map((item) =>
        item.id === orderId
          ? {
              ...item,
              operationalStatus: 'INCIDENCIA',
              incidentReason: trimmedReason,
              history: [historyEntry, ...item.history],
            }
          : item,
      ),
    );
    return true;
  }

  resolveIncident(orderId: string, resolutionNote: string): boolean {
    const order = this.getOrderById(orderId);
    if (!order || order.operationalStatus !== 'INCIDENCIA') {
      return false;
    }

    const note = resolutionNote.trim() || 'Incidencia superada; camión retoma ruta.';
    const historyEntry = this.buildHistoryEntry(
      'OPERATIONAL',
      'INCIDENCIA',
      'EN_TRANSITO',
      'Torre de Despacho',
      note,
    );

    this._orders.update((list) =>
      list.map((item) =>
        item.id === orderId
          ? {
              ...item,
              operationalStatus: 'EN_TRANSITO',
              incidentReason: null,
              history: [historyEntry, ...item.history],
            }
          : item,
      ),
    );
    return true;
  }

  /** Exige código de respaldo POD único antes de permitir el paso a ENTREGADA y habilitar facturación. */
  completeDelivery(
    orderId: string,
    podInput: Omit<PodReference, 'deliveredAt'>,
    actualAllowance?: number | null,
  ): boolean {
    const order = this.getOrderById(orderId);
    const podCode = podInput.code.trim().toUpperCase();
    if (!order || !podCode || !order.driverId || !order.vehiclePlate) {
      return false;
    }
    if (order.operationalStatus === 'BORRADOR' || order.operationalStatus === 'ENTREGADA') {
      return false;
    }
    if (this.isPodCodeTaken(podCode, orderId)) {
      return false;
    }

    const normalizedAllowance =
      actualAllowance !== undefined && actualAllowance !== null && Number.isFinite(actualAllowance) && actualAllowance >= 0
        ? Number(actualAllowance)
        : order.actualAllowance;

    const podReference: PodReference = {
      code: podCode,
      receiverName: podInput.receiverName.trim() || 'Recepción en destino',
      deliveredAt: new Date().toISOString(),
      notes: podInput.notes?.trim() || undefined,
    };

    const historyEntry = this.buildHistoryEntry(
      'OPERATIONAL',
      order.operationalStatus,
      'ENTREGADA',
      'Torre de Despacho',
      `Entrega certificada con POD ${podReference.code} (${podReference.receiverName}). Habilitada para facturación.`,
    );

    const assignedDriverId = order.driverId;
    const assignedPlate = order.vehiclePlate;

    this._orders.update((list) =>
      list.map((item) =>
        item.id === orderId
          ? {
              ...item,
              operationalStatus: 'ENTREGADA',
              podReference,
              actualAllowance: normalizedAllowance,
              incidentReason: null,
              history: [historyEntry, ...item.history],
            }
          : item,
      ),
    );

    this.releaseDriverIfIdle(assignedDriverId);
    this.releaseVehicleIfIdle(assignedPlate);
    return true;
  }

  /** Agrega un consumo asociado a una OT entregada con POD para el cálculo de pago al chofer. */
  addDriverExpense(orderId: string, input: Omit<DriverExpense, 'id'>): boolean {
    const order = this.getOrderById(orderId);
    const amount = Number(input.amount);
    const description = input.description.trim();

    if (
      !order ||
      order.operationalStatus !== 'ENTREGADA' ||
      !order.podReference ||
      !description ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return false;
    }

    const expense: DriverExpense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: input.category,
      description,
      amount,
    };

    this._orders.update((list) =>
      list.map((item) => {
        if (item.id !== orderId) return item;
        const nextExpenses = [...item.driverExpenses, expense];
        const total = nextExpenses.reduce((sum, e) => sum + e.amount, 0);
        return {
          ...item,
          driverExpenses: nextExpenses,
          actualAllowance: total,
        };
      }),
    );
    return true;
  }

  /** Elimina un consumo asociado de una OT entregada y recalcula el total a pagar. */
  removeDriverExpense(orderId: string, expenseId: string): boolean {
    const order = this.getOrderById(orderId);
    if (!order || order.operationalStatus !== 'ENTREGADA' || !order.podReference) {
      return false;
    }

    this._orders.update((list) =>
      list.map((item) => {
        if (item.id !== orderId) return item;
        const nextExpenses = item.driverExpenses.filter((e) => e.id !== expenseId);
        const total = nextExpenses.reduce((sum, e) => sum + e.amount, 0);
        return {
          ...item,
          driverExpenses: nextExpenses,
          actualAllowance: nextExpenses.length > 0 ? total : 0,
        };
      }),
    );
    return true;
  }

  /** Actualización atómica invocada por BillingStore al emitir factura o registrar abonos. */
  updateBillingStatus(
    orderIds: string[],
    newStatus: BillingStatus,
    invoiceId: string,
    note: string,
  ): void {
    const targetIds = new Set(orderIds);

    this._orders.update((list) =>
      list.map((order) => {
        if (!targetIds.has(order.id)) return order;

        // Al facturar una OT entregada con POD, se carga automáticamente el valor base de consumos si aún no tiene ítems.
        let nextExpenses = order.driverExpenses;
        let nextActualAllowance = order.actualAllowance;
        if (
          newStatus === 'FACTURADA' &&
          order.operationalStatus === 'ENTREGADA' &&
          order.podReference &&
          order.driverExpenses.length === 0
        ) {
          const baseAmount = order.actualAllowance ?? order.estimatedAllowance;
          if (baseAmount > 0) {
            nextExpenses = [
              {
                id: `exp-base-${order.id}`,
                category: 'VIATICO',
                description: 'Viático y consumos base de viaje',
                amount: baseAmount,
              },
            ];
            nextActualAllowance = baseAmount;
          }
        }

        const historyEntry = this.buildHistoryEntry(
          'BILLING',
          order.billingStatus,
          newStatus,
          'Finanzas MauT',
          note,
        );

        return {
          ...order,
          billingStatus: newStatus,
          invoiceId,
          driverExpenses: nextExpenses,
          actualAllowance: nextActualAllowance,
          history: [historyEntry, ...order.history],
        };
      }),
    );
  }

  private releaseDriverIfIdle(driverId: string): void {
    const driver = this.fleetStore.getDriverById(driverId);
    if (!driver || driver.status === 'INACTIVO') return;
    if (this.getActiveOrdersForDriver(driverId).length === 0) {
      this.fleetStore.setDriverStatus(driverId, 'DISPONIBLE');
    }
  }

  private releaseVehicleIfIdle(plate: string): void {
    const vehicle = this.fleetStore.getVehicleByPlate(plate);
    if (!vehicle || vehicle.status === 'MANTENIMIENTO') return;
    if (this.getActiveOrdersForVehicle(plate).length === 0) {
      this.fleetStore.setVehicleStatus(plate, 'DISPONIBLE');
    }
  }

  private extractMaxOrderNumber(): number {
    return this._orders().reduce((max, order) => {
      const match = order.code.match(/(\d+)$/);
      const numeric = match ? Number(match[1]) : 0;
      return Math.max(max, numeric);
    }, 0);
  }

  private buildHistoryEntry(
    scope: 'OPERATIONAL' | 'BILLING',
    previousStatus: OperationalStatus | BillingStatus | null,
    newStatus: OperationalStatus | BillingStatus,
    actor: string,
    note: string,
  ): OrderHistoryEntry {
    return {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      previousStatus,
      newStatus,
      scope,
      note,
    };
  }
}
