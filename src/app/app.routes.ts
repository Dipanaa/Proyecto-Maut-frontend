import { Routes } from '@angular/router';
import { AppShellComponent } from './shared/layout/app-shell/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      {
        path: 'orders',
        title: 'Órdenes de Transporte · MauT ERP',
        loadComponent: () =>
          import('./features/orders/orders-page.component').then((m) => m.OrdersPageComponent),
      },
      {
        path: 'dispatch',
        title: 'Torre de Despacho · MauT ERP',
        loadComponent: () =>
          import('./features/dispatch/dispatch-page.component').then(
            (m) => m.DispatchPageComponent,
          ),
      },
      {
        path: 'fleet',
        title: 'Flota y Conductores · MauT ERP',
        loadComponent: () =>
          import('./features/fleet/fleet-page.component').then((m) => m.FleetPageComponent),
      },
      {
        path: 'billing',
        title: 'Facturación y Abonos · MauT ERP',
        loadComponent: () =>
          import('./features/billing/billing-page.component').then((m) => m.BillingPageComponent),
      },
      {
        path: '',
        redirectTo: 'orders',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'orders',
  },
];
