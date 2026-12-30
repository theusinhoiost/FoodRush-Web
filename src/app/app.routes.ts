import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { courierGuard } from './core/guards/courier.guard';
import { kdsGuard } from './core/guards/kds.guard';
import { mpAppReturnGuard } from './core/guards/mp-app-return.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'restaurants',
    pathMatch: 'full',
  },
  {
    path: 'restaurants',
    loadComponent: () =>
      import('./features/restaurants/restaurant-list/restaurant-list.component').then(
        (m) => m.RestaurantListComponent
      ),
  },
  {
    path: 'restaurants/:id',
    loadComponent: () =>
      import('./features/restaurants/restaurant-detail/restaurant-detail.component').then(
        (m) => m.RestaurantDetailComponent
      ),
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./features/orders/order-list/order-list.component').then(
        (m) => m.OrderListComponent
      ),
  },
  {
    path: 'kds',
    canActivate: [kdsGuard],
    loadComponent: () =>
      import('./features/orders/order-list/order-list.component').then(
        (m) => m.OrderListComponent
      ),
  },
  {
    path: 'clientes-sumidos',
    canActivate: [kdsGuard],
    loadComponent: () =>
      import('./features/customers/inactive-customers/inactive-customers.component').then(
        (m) => m.InactiveCustomersComponent
      ),
  },
  {
    path: 'entregas',
    canActivate: [courierGuard],
    loadComponent: () =>
      import('./features/courier/deliveries/deliveries.component').then((m) => m.DeliveriesComponent),
  },
  {
    path: 'entregador/convite/:token',
    loadComponent: () =>
      import('./features/courier/invite/courier-invite.component').then((m) => m.CourierInviteComponent),
  },
  {
    path: 'orders/:id',
    loadComponent: () =>
      import('./features/orders/order-detail/order-detail.component').then(
        (m) => m.OrderDetailComponent
      ),
  },
  {
    path: 'profile',
    canActivate: [mpAppReturnGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'app/mercado-pago',
    loadComponent: () =>
      import('./features/app-return/mercado-pago-return.component').then(
        (m) => m.MercadoPagoReturnComponent
      ),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'register/client',
    loadComponent: () =>
      import('./features/auth/register-client/register-client.component').then(
        (m) => m.RegisterClientComponent
      ),
  },
  {
    path: 'register/restaurant',
    loadComponent: () =>
      import('./features/restaurants/register-restaurant/register-restaurant.component').then(
        (m) => m.RegisterRestaurantComponent
      ),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-dashboard/admin-dashboard.component').then(
        (m) => m.AdminDashboardComponent
      ),
  },
  {
    path: 'terms',
    loadComponent: () =>
      import('./features/legal/terms-of-use/terms-of-use.component').then(
        (m) => m.TermsOfUseComponent
      ),
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./features/legal/privacy-policy/privacy-policy.component').then(
        (m) => m.PrivacyPolicyComponent
      ),
  },
  {
    path: 'planos',
    loadComponent: () =>
      import('./features/plans/plans.component').then((m) => m.PlansComponent),
  },
  {
    path: 'indique',
    loadComponent: () =>
      import('./features/referral/referral.component').then((m) => m.ReferralComponent),
  },
  {
    path: '**',
    redirectTo: 'restaurants',
  },
];
