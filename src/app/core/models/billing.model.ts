export type PaymentMethod = 'Transferencia' | 'Cheque' | 'Efectivo' | 'Factoring';

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
}

export interface Invoice {
  id: string;
  folio: string;
  orderIds: string[];
  clientName: string;
  issuedAt: string;
  totalAmount: number;
  paidAmount: number;
  payments: Payment[];
}

export interface RegisterPaymentInput {
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  date: string;
}
