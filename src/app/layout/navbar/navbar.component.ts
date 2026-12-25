import { Component, ElementRef, inject, PLATFORM_ID, signal, computed, viewChild } from '@angular/core';
import { isPlatformBrowser, CurrencyPipe, DatePipe, DOCUMENT } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../core/services/notification.service';
import { WebPushService } from '../../core/services/web-push.service';
import { NotificationEvent } from '../../core/models';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, CurrencyPipe, DatePipe, HlmButtonImports, HlmBadgeImports, NgIcon],
  templateUrl: './navbar.component.html',
  host: {
    '(document:keydown.escape)': 'closeNotifications()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class NavbarComponent {
  protected readonly authService = inject(AuthService);
  protected readonly cartService = inject(CartService);
  protected readonly notificationService = inject(NotificationService);
  protected readonly webPushService = inject(WebPushService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly isDark = signal(false);
  protected readonly showNotifications = signal(false);

  private readonly notificationArea = viewChild<ElementRef<HTMLElement>>('notificationArea');
  private readonly notificationBell = viewChild('notificationBell', { read: ElementRef<HTMLElement> });

  /** Logo após o login, o perfil ainda não chegou: as abas de cada perfil esperam por ele. */
  private readonly isProfilePending = computed(
    () => this.authService.isAuthenticated() && !this.authService.currentUser()
  );

  /** Só na barra do celular, onde o card de parceiros da home não aparece. */
  protected readonly canSeePartnerLink = computed(() => {
    const role = this.authService.currentUser()?.role;
    return !this.isProfilePending() && role !== 'RESTAURANT' && role !== 'ADMIN' && role !== 'COURIER';
  });

  protected readonly isClient = computed(() => this.authService.currentUser()?.role === 'CLIENT');

  protected readonly canOrder = computed(() => {
    const role = this.authService.currentUser()?.role;
    return !this.isProfilePending() && role !== 'RESTAURANT' && role !== 'ADMIN';
  });

  /** Leva até a sacola, que fica na página do restaurante dos itens. */
  protected async openCart(): Promise<void> {
    const target = `/restaurants/${this.cartService.restaurantId()}`;
    const current = this.router.url.split(/[?#]/)[0];
    if (current === target) {
      this.document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // O Angular reaproveita a tela entre dois restaurantes; passar pela lista força carregar o certo.
    if (current.startsWith('/restaurants/')) {
      await this.router.navigateByUrl('/restaurants', { skipLocationChange: true });
    }
    await this.router.navigate([target], { fragment: 'checkout' });
  }

  protected readonly canAccessKds = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'RESTAURANT' || role === 'ADMIN';
  });

  protected readonly isAdmin = computed(() => {
    return this.authService.currentUser()?.role === 'ADMIN';
  });

  protected readonly isCourier = computed(() => {
    return this.authService.currentUser()?.role === 'COURIER';
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem('foodrush_theme');
      if (saved === 'dark') {
        this.isDark.set(true);
        document.documentElement.classList.add('dark');
      }
    }
  }

  toggleTheme(): void {
    const next = !this.isDark();
    this.isDark.set(next);
    if (isPlatformBrowser(this.platformId)) {
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('foodrush_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('foodrush_theme', 'light');
      }
    }
  }

  toggleNotifications(): void {
    const next = !this.showNotifications();
    this.showNotifications.set(next);
    if (next) {
      void this.webPushService.refreshStatus();
    }
  }

  /** Fecha o painel e devolve o foco ao sino, sem tirá-lo de outro campo que o usuário escolheu. */
  closeNotifications(): void {
    if (!isPlatformBrowser(this.platformId) || !this.showNotifications()) return;
    const focused = document.activeElement;
    const area = this.notificationArea()?.nativeElement;
    this.showNotifications.set(false);
    if (!focused || focused === document.body || area?.contains(focused)) {
      this.notificationBell()?.nativeElement.focus({ preventScroll: true });
    }
  }

  onDocumentClick(event: Event): void {
    const area = this.notificationArea()?.nativeElement;
    // composedPath: o botão clicado pode já ter saído da tela (ex.: "Marcar lidas")
    if (area && !event.composedPath().includes(area)) {
      this.closeNotifications();
    }
  }

  async toggleWebPush(): Promise<void> {
    if (this.webPushService.isSubscribed()) {
      await this.webPushService.unsubscribe();
    } else {
      await this.webPushService.subscribe();
    }
  }

  openNotification(item: NotificationEvent): void {
    this.notificationService.markAsRead(item.id);
    this.showNotifications.set(false);
    if (item.audience === 'COURIER') {
      this.router.navigate(['/entregas']);
    } else if (item.audience === 'RESTAURANT' && item.type === 'NEW_PAID_ORDER') {
      this.router.navigate(['/kds']);
    } else {
      this.router.navigate(['/orders', item.orderId]);
    }
  }

  onLogout(): void {
    this.showNotifications.set(false);
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
