import { Invoice } from '../models/billing.model';

export const INITIAL_INVOICES: Invoice[] = [
  /* Mocks comentados para probar el flujo operativo desde cero
  {
    id: 'inv-1',
    folio: 'FAC-4501',
    orderIds: ['ord-1'],
    clientName: 'Agroindustrial Sur S.A.',
    issuedAt: '2026-11-25T10:00:00',
    totalAmount: 1850000,
    paidAmount: 1850000,
    payments: [
      {
        id: 'pay-101',
        date: '2026-11-28',
        amount: 1000000,
        method: 'Transferencia',
        reference: 'TRF-882104',
      },
      {
        id: 'pay-102',
        date: '2026-12-01',
        amount: 850000,
        method: 'Transferencia',
        reference: 'TRF-889412',
      },
    ],
  },
  {
    id: 'inv-2',
    folio: 'FAC-4502',
    orderIds: ['ord-2'],
    clientName: 'Minera Norte Pacífico',
    issuedAt: '2026-11-29T09:30:00',
    totalAmount: 3200000,
    paidAmount: 2000000,
    payments: [
      {
        id: 'pay-201',
        date: '2026-12-01',
        amount: 1200000,
        method: 'Transferencia',
        reference: 'TRF-901245',
      },
      {
        id: 'pay-202',
        date: '2026-12-03',
        amount: 800000,
        method: 'Factoring',
        reference: 'FCT-330918',
      },
    ],
  },
  {
    id: 'inv-3',
    folio: 'FAC-4503',
    orderIds: ['ord-3'],
    clientName: 'Distribuidora Andina Ltda.',
    issuedAt: '2026-12-01T11:20:00',
    totalAmount: 1420000,
    paidAmount: 600000,
    payments: [
      {
        id: 'pay-301',
        date: '2026-12-03',
        amount: 600000,
        method: 'Cheque',
        reference: 'CHQ-004921',
      },
    ],
  },
  */
];
