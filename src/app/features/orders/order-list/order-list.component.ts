import { Component, inject, signal, OnInit, computed, effect } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderService } from '../../../core/services/order.service';
import { CourierService } from '../../../core/services/courier.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThermalReceiptService } from '../../../core/services/thermal-receipt.service';
import { Courier, OrderResponse, OrderStatus, ProblemDetail, RestaurantResponse } from '../../../core/models';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { NgIcon } from '@ng-icons/core';
import { SkeletonCardsComponent } from '../../../shared/skeleton/skeleton-cards.component';

@Component({
  selector: 'app-order-list',
  imports: [
    RouterLink,
    FormsModule,
    CurrencyPipe,
    DatePipe,
    HlmCardImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    NgIcon,
    SkeletonCardsComponent,
  ],
  templateUrl: './order-list.component.html',
})
export class OrderListComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly restaurantService = inject(RestaurantService);
  private readonly courierService = inject(CourierService);
  private readonly route = inject(ActivatedRoute);
  protected readonly authService = inject(AuthService);
  protected readonly notificationService = inject(NotificationService);
  protected readonly thermalReceiptService = inject(ThermalReceiptService);

  private readonly liveKdsSyncEffect = effect(() => {
    const ev = this.notificationService.lastEvent();
    if (!ev || !this.authService.isAuthenticated()) return;

    if (this.activeTab() === 'RESTAURANT') {
      if (!ev.restaurantId || ev.restaurantId === this.selectedRestaurantId()) {
        this.loadRestaurantOrders();
      }
    } else {
      this.loadCustomerOrders();
    }
  });

  protected readonly canAccessKds = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'RESTAURANT' || role === 'ADMIN';
  });

  protected readonly isRestaurantOwner = computed(() => {
    return this.authService.currentUser()?.role === 'RESTAURANT';
  });

  protected readonly availableRestaurants = computed(() => {
    const user = this.authService.currentUser();
    if (user?.role === 'RESTAURANT') {
      return this.restaurants().filter((r) => r.ownerId === user.id);
    }
    return this.restaurants();
  });

  protected readonly isAdmin = computed(() => {
    return this.authService.currentUser()?.role === 'ADMIN';
  });

  protected readonly activeTab = signal<'CUSTOMER' | 'RESTAURANT'>('CUSTOMER');
  protected readonly orders = signal<OrderResponse[]>([]);
  protected readonly restaurants = signal<RestaurantResponse[]>([]);
  protected readonly isLoading = signal(false);
  /** A última busca falhou; os pedidos já exibidos continuam na tela. */
  protected readonly ordersError = signal(false);
  protected readonly isLoadingRestaurants = signal(true);
  protected readonly restaurantsError = signal(false);
  /** Vazia para lojas sem entregadores: o KDS funciona normalmente sem equipe. */
  protected readonly couriers = signal<Courier[]>([]);
  protected readonly courierError = signal<string | null>(null);

  protected customerIdInput = '';
  protected readonly selectedRestaurantId = signal<string>('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1');
  protected readonly selectedStatus = signal<OrderStatus>('PAID');

  protected readonly allStatuses: { value: OrderStatus; label: string; icon: string }[] = [
    { value: 'CREATED', label: 'Criado', icon: 'lucideFileText' },
    { value: 'PAID', label: 'Pago', icon: 'lucideCreditCard' },
    { value: 'PREPARING', label: 'Preparando', icon: 'lucideFlame' },
    { value: 'READY', label: 'Pronto', icon: 'lucideCheckCircle2' },
    { value: 'IN_ROUTE', label: 'Em Rota', icon: 'lucideBike' },
    { value: 'DELIVERED', label: 'Entregue', icon: 'lucidePackageCheck' },
    { value: 'CANCELED', label: 'Cancelado', icon: 'lucideXCircle' },
  ];

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.id) {
      this.customerIdInput = user.id;
    }

    const isKdsRoute = this.route.snapshot.routeConfig?.path === 'kds';
    if (user?.role === 'RESTAURANT' || user?.role === 'ADMIN' || (isKdsRoute && this.canAccessKds())) {
      this.activeTab.set('RESTAURANT');
    } else {
      this.activeTab.set('CUSTOMER');
    }

    this.restaurantService.findAll().subscribe({
      next: (list) => {
        this.restaurants.set(list);
        this.isLoadingRestaurants.set(false);
        const myRestaurants = user?.role === 'RESTAURANT'
          ? list.filter((r) => r.ownerId === user.id)
          : list;
        if (myRestaurants.length > 0) {
          this.selectedRestaurantId.set(myRestaurants[0].id);
          if (this.activeTab() === 'RESTAURANT') {
            this.loadCouriers();
            this.loadRestaurantOrders();
          }
        }
      },
      error: () => {
        this.isLoadingRestaurants.set(false);
        this.restaurantsError.set(true);
      },
    });

    // The restaurant queue is loaded above, once we know which restaurants the user may see
    if (this.authService.isAuthenticated() && this.activeTab() === 'CUSTOMER') {
      this.loadCustomerOrders();
    }
  }

  reloadOrders(): void {
    if (this.activeTab() === 'CUSTOMER') {
      this.loadCustomerOrders();
    } else {
      this.loadRestaurantOrders();
    }
  }

  switchTab(tab: 'CUSTOMER' | 'RESTAURANT'): void {
    this.activeTab.set(tab);
    if (tab === 'CUSTOMER') {
      this.loadCustomerOrders();
    } else {
      this.loadRestaurantOrders();
    }
  }

  loadCustomerOrders(): void {
    const user = this.authService.currentUser();
    const customerId = this.customerIdInput.trim() || user?.id;
    if (!customerId) return;
    this.isLoading.set(true);
    this.orderService.getOrdersByCustomer(customerId).subscribe({
      next: (data) => {
        this.orders.set(data);
        this.ordersError.set(false);
        this.isLoading.set(false);
      },
      error: () => {
        this.ordersError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  selectRestaurantForKds(restaurantId: string): void {
    this.selectedRestaurantId.set(restaurantId);
    this.orders.set([]);
    this.loadCouriers();
    this.loadRestaurantOrders();
  }

  selectKdsStatus(status: OrderStatus): void {
    this.selectedStatus.set(status);
    this.orders.set([]);
    this.loadRestaurantOrders();
  }

  loadRestaurantOrders(): void {
    const restId = this.selectedRestaurantId();
    if (!restId) return;
    this.isLoading.set(true);
    this.orderService.getOrdersByRestaurant(restId, this.selectedStatus()).subscribe({
      next: (data) => {
        this.orders.set(data);
        this.ordersError.set(false);
        this.isLoading.set(false);
      },
      error: () => {
        this.ordersError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  private loadCouriers(): void {
    this.couriers.set([]);
    this.courierService.getTeam(this.selectedRestaurantId()).subscribe({
      next: (team) => this.couriers.set(team),
      error: () => this.couriers.set([]),
    });
  }

  canChooseCourier(order: OrderResponse): boolean {
    return (
      (this.couriers().length > 0 || !!order.deliveryIssue) &&
      (order.status === 'PAID' ||
        order.status === 'CONFIRMED' ||
        order.status === 'PREPARING' ||
        order.status === 'READY')
    );
  }

  assignCourier(order: OrderResponse, courierId: string | null): void {
    this.courierError.set(null);
    this.courierService.assignCourier(order.id, courierId).subscribe({
      next: (updated) =>
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o))),
      error: (err: HttpErrorResponse) => {
        this.courierError.set(
          (err.error as ProblemDetail | undefined)?.detail || 'Não foi possível escolher o entregador.'
        );
        this.loadRestaurantOrders();
      },
    });
  }

  advanceStatus(order: OrderResponse, nextStatus: OrderStatus): void {
    this.orderService.updateOrderStatus(order.id, nextStatus).subscribe({
      next: (updated) => {
        if (this.activeTab() === 'CUSTOMER') {
          this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        } else {
          this.loadRestaurantOrders();
        }
      },
    });
  }

  getNextStatus(current: OrderStatus): OrderStatus | null {
    const flow: Record<OrderStatus, OrderStatus | null> = {
      CREATED: 'PAID',
      PAID: 'PREPARING',
      CONFIRMED: 'PREPARING',
      PREPARING: 'READY',
      READY: 'IN_ROUTE',
      IN_ROUTE: 'DELIVERED',
      DELIVERED: null,
      CANCELED: null,
    };
    return flow[current] ?? null;
  }

  getStatusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
      CREATED: 'Criado',
      PAID: 'Pago',
      CONFIRMED: 'Confirmado',
      PREPARING: 'Em Preparo',
      READY: 'Pronto p/ Coleta',
      IN_ROUTE: 'Saiu p/ Entrega',
      DELIVERED: 'Entregue',
      CANCELED: 'Cancelado',
    };
    return labels[status] ?? status;
  }

  getStatusBadgeClass(status: OrderStatus): string {
    switch (status) {
      case 'DELIVERED':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'CANCELED':
        return 'bg-destructive/15 text-destructive border-destructive/30';
      case 'PREPARING':
      case 'READY':
      case 'IN_ROUTE':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
      default:
        return 'bg-primary/15 text-primary border-primary/30';
    }
  }
}
