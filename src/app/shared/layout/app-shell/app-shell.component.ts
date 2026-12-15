import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { FleetStore } from '../../../core/services/fleet.store';
import { OrdersStore } from '../../../core/services/orders.store';
import {
  MotionBackdropDirective,
  MotionDrawerDirective,
  MotionFadeDirective,
  MotionModalDirective,
  MotionTapDirective,
} from '../../animations/motion.directives';

interface NavItem {
  label: string;
  route: string;
  icon: 'orders' | 'dispatch' | 'fleet' | 'billing';
  badgeCount: number;
  badgeHighlight?: boolean;
}

interface PageHeaderMeta {
  title: string;
  subtitle: string;
}

const ROUTE_HEADERS: Record<string, PageHeaderMeta> = {
  '/orders': { title: 'Órdenes', subtitle: 'Gestión comercial de solicitudes' },
  '/dispatch': { title: 'Despacho', subtitle: 'Asignación de flota y entregas POD' },
  '/fleet': { title: 'Flota', subtitle: 'Conductores y camiones activos' },
  '/billing': { title: 'Facturación', subtitle: 'Emisión de facturas y abonos' },
};

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MotionTapDirective,
    MotionFadeDirective,
    MotionBackdropDirective,
    MotionDrawerDirective,
    MotionModalDirective,
  ],
  templateUrl: './app-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  private readonly router = inject(Router);
  protected readonly ordersStore = inject(OrdersStore);
  protected readonly fleetStore = inject(FleetStore);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly sidebarProfileMenuOpen = signal(false);
  protected readonly topbarProfileMenuOpen = signal(false);
  protected readonly settingsPanelOpen = signal(false);
  protected readonly helpModalOpen = signal(false);

  // Estado dummy de perfil y ajustes para visualizar posicionamiento e interacción
  protected readonly activeProfile = signal({
    name: 'Diego Guerrero',
    initials: 'DG',
    accountType: 'Cuenta Operaciones',
    email: 'd.guerrero@maut-erp.cl',
    role: 'Administrador Logístico',
  });

  protected readonly accountProfiles = [
    { name: 'Diego Guerrero', initials: 'DG', accountType: 'Cuenta Operaciones', role: 'Jefe de Despacho' },
    { name: 'Camila Soto', initials: 'CS', accountType: 'Cuenta Finanzas', role: 'Control de Facturación' },
    { name: 'MauT Corporativo', initials: 'MT', accountType: 'Cuenta Administrador', role: 'Acceso Total' },
  ] as const;

  protected readonly settingsState = signal({
    requirePodOnDelivery: true,
    incidentAlerts: true,
    billingAutoSync: true,
    gpsAllowanceEstimate: false,
    compactTables: false,
  });

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: '/orders' },
  );

  protected readonly headerMeta = computed<PageHeaderMeta>(() => {
    const url = this.currentUrl();
    const matched = Object.keys(ROUTE_HEADERS).find((path) => url.startsWith(path));
    return matched ? ROUTE_HEADERS[matched] : ROUTE_HEADERS['/orders'];
  });

  protected readonly navItems = computed<NavItem[]>(() => {
    const orderStats = this.ordersStore.stats();
    const fleetSummary = this.fleetStore.summary();

    return [
      {
        label: 'Órdenes',
        route: '/orders',
        icon: 'orders',
        badgeCount: orderStats.total,
      },
      {
        label: 'Despacho',
        route: '/dispatch',
        icon: 'dispatch',
        badgeCount: orderStats.draft + orderStats.assigned + orderStats.inTransit + orderStats.incident,
        badgeHighlight: orderStats.draft > 0 || orderStats.incident > 0,
      },
      {
        label: 'Flota',
        route: '/fleet',
        icon: 'fleet',
        badgeCount: fleetSummary.availableDrivers,
      },
      {
        label: 'Facturación',
        route: '/billing',
        icon: 'billing',
        badgeCount: orderStats.billableCount,
        badgeHighlight: orderStats.billableCount > 0,
      },
    ];
  });

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected toggleSidebarProfileMenu(): void {
    this.topbarProfileMenuOpen.set(false);
    this.sidebarProfileMenuOpen.update((open) => !open);
  }

  protected toggleTopbarProfileMenu(): void {
    this.sidebarProfileMenuOpen.set(false);
    this.topbarProfileMenuOpen.update((open) => !open);
  }

  protected selectDummyAccount(account: (typeof this.accountProfiles)[number]): void {
    this.activeProfile.update((prev) => ({
      ...prev,
      name: account.name,
      initials: account.initials,
      accountType: account.accountType,
      role: account.role,
    }));
    this.sidebarProfileMenuOpen.set(false);
    this.topbarProfileMenuOpen.set(false);
  }

  protected openSettings(): void {
    this.sidebarProfileMenuOpen.set(false);
    this.topbarProfileMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.settingsPanelOpen.set(true);
  }

  protected openHelp(): void {
    this.sidebarProfileMenuOpen.set(false);
    this.topbarProfileMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.helpModalOpen.set(true);
  }

  protected toggleSetting(key: keyof ReturnType<typeof this.settingsState>): void {
    this.settingsState.update((state) => ({
      ...state,
      [key]: !state[key],
    }));
  }
}
