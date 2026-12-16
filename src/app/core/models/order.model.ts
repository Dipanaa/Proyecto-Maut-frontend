export type OperationalStatus =
  | 'BORRADOR'
  | 'ASIGNADA'
  | 'EN_TRANSITO'
  | 'ENTREGADA'
  | 'INCIDENCIA';

export type BillingStatus =
  | 'NO_FACTURADA'
  | 'FACTURADA'
  | 'ABONADA_PARCIAL'
  | 'PAGADA';

export type ProductUnit = 'Pallets' | 'Cajas' | 'Toneladas' | 'Unidades' | 'Tambores' | 'm³';

export type DriverExpenseCategory = 'COMBUSTIBLE' | 'PEAJE' | 'VIATICO' | 'BONO_VIAJE' | 'OTRO';

export interface DriverExpense {
  id: string;
  category: DriverExpenseCategory;
  description: string;
  amount: number;
}

export interface OrderProduct {
  id: string;
  name: string;
  quantity: number;
  unit: ProductUnit;
  notes?: string;
}

export interface PodReference {
  code: string;
  receiverName: string;
  deliveredAt: string;
  notes?: string;
}

export interface OrderHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  previousStatus: OperationalStatus | BillingStatus | null;
  newStatus: OperationalStatus | BillingStatus;
  scope: 'OPERATIONAL' | 'BILLING';
  note: string;
}

export interface TransportOrder {
  id: string;
  code: string;
  clientName: string;
  origin: string;
  destination: string;
  estimatedAllowance: number;
  actualAllowance: number | null;
  driverExpenses: DriverExpense[];
  products: OrderProduct[];
  freightAmount: number;
  operationalStatus: OperationalStatus;
  billingStatus: BillingStatus;
  driverId: string | null;
  vehiclePlate: string | null;
  podReference: PodReference | null;
  invoiceId: string | null;
  incidentReason: string | null;
  createdAt: string;
  history: OrderHistoryEntry[];
}

export interface CreateOrderInput {
  clientName: string;
  origin: string;
  destination: string;
  estimatedAllowance: number;
  freightAmount: number;
  products: Omit<OrderProduct, 'id'>[];
}
