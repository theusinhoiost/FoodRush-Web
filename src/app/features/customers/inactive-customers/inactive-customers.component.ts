import {
  Component,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CurrencyPipe, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIcon } from '@ng-icons/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { AuthService } from '../../../core/services/auth.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { CouponService } from '../../../core/services/coupon.service';
import { InactiveCustomerService } from '../../../core/services/inactive-customer.service';
import {
  CouponResponse,
  InactiveCustomerResponse,
  InactiveCustomersSummaryResponse,
  InactiveDaysFilter,
  ProblemDetail,
  RestaurantResponse,
} from '../../../core/models';
import { SkeletonCardsComponent } from '../../../shared/skeleton/skeleton-cards.component';

export const DEFAULT_WHATSAPP_TEMPLATE =
  'Oi {nome}! Aqui é do {restaurante} 😊 Faz um tempinho que você não pede com a gente. Que tal matar a saudade do {pratoFavorito}? Peça pelo nosso cardápio: {linkCardapio}';

const DEMO_MODE_ERROR_TYPE = 'https://api.foodrush.com/errors/demo-mode';
const RECENT_CONTACT_MS = 7 * 24 * 60 * 60 * 1000;
const TEMPLATE_STORAGE_PREFIX = 'foodrush_inactive_template_';
const COUPON_LINE_MARKER = '\n\n🎁 Use o cupom *';

@Component({
  selector: 'app-inactive-customers',
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmBadgeImports,
    SkeletonCardsComponent,
  ],
  templateUrl: './inactive-customers.component.html',
  host: {
    '(document:keydown.escape)': 'closeWhatsAppModal()',
  },
})
export class InactiveCustomersComponent implements OnInit {
  private readonly inactiveCustomerService = inject(InactiveCustomerService);
  private readonly restaurantService = inject(RestaurantService);
  private readonly couponService = inject(CouponService);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly authService = inject(AuthService);

  protected readonly periodOptions: InactiveDaysFilter[] = [15, 30, 60];
  protected readonly templateVariables = [
    '{nome}',
    '{pratoFavorito}',
    '{restaurante}',
    '{linkCardapio}',
  ];

  protected readonly restaurants = signal<RestaurantResponse[]>([]);
  protected readonly isLoadingRestaurants = signal(true);
  protected readonly restaurantsError = signal(false);
  protected readonly selectedRestaurantId = signal<string>('');

  protected readonly availableRestaurants = computed(() => {
    const user = this.authService.currentUser();
    if (user?.role === 'RESTAURANT') {
      return this.restaurants().filter((r) => r.ownerId === user.id);
    }
    return this.restaurants();
  });

  protected readonly selectedRestaurant = computed(() =>
    this.availableRestaurants().find((r) => r.id === this.selectedRestaurantId()) ?? null
  );

  protected readonly selectedDays = signal<InactiveDaysFilter>(30);
  protected readonly hideRecentlyContacted = signal(false);
  protected readonly currentPage = signal(0);
  protected readonly pageSize = 20;

  protected readonly summary = signal<InactiveCustomersSummaryResponse | null>(null);
  protected readonly isLoadingSummary = signal(false);

  protected readonly customers = signal<InactiveCustomerResponse[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly isLoadingList = signal(false);
  protected readonly listError = signal<string | null>(null);

  protected readonly activeCoupons = signal<CouponResponse[]>([]);

  protected readonly showTemplateEditor = signal(false);
  protected readonly messageTemplate = signal(DEFAULT_WHATSAPP_TEMPLATE);

  // WhatsApp Modal state
  protected readonly activeModalCustomer = signal<InactiveCustomerResponse | null>(null);
  protected readonly modalMessage = signal('');
  protected readonly includeCoupon = signal(false);
  protected readonly selectedCouponCode = signal<string>('');
  protected readonly isSubmittingContact = signal(false);
  protected readonly modalError = signal<string | null>(null);
  protected readonly actionFeedback = signal<string | null>(null);

  protected readonly activePeriodRevenue = computed(() => {
    const s = this.summary();
    if (!s) return 0;
    switch (this.selectedDays()) {
      case 15:
        return s.inactive15DaysRevenue;
      case 60:
        return s.inactive60DaysRevenue;
      default:
        return s.inactive30DaysRevenue;
    }
  });

  protected readonly activePeriodCount = computed(() => {
    const s = this.summary();
    if (!s) return 0;
    switch (this.selectedDays()) {
      case 15:
        return s.inactive15DaysCount;
      case 60:
        return s.inactive60DaysCount;
      default:
        return s.inactive30DaysCount;
    }
  });

  protected readonly selectedCoupon = computed(() => {
    const code = this.selectedCouponCode();
    return this.activeCoupons().find((c) => c.code === code) ?? this.activeCoupons()[0] ?? null;
  });

  ngOnInit(): void {
    this.loadRestaurants();
  }

  protected loadRestaurants(): void {
    this.isLoadingRestaurants.set(true);
    this.restaurantsError.set(false);

    this.restaurantService.findAll().subscribe({
      next: (list) => {
        this.restaurants.set(list);
        this.isLoadingRestaurants.set(false);
        const mine = this.availableRestaurants();
        if (mine.length > 0) {
          this.selectRestaurant(mine[0].id);
        }
      },
      error: () => {
        this.isLoadingRestaurants.set(false);
        this.restaurantsError.set(true);
      },
    });
  }

  protected selectRestaurant(restaurantId: string): void {
    if (!restaurantId) return;
    this.selectedRestaurantId.set(restaurantId);
    this.currentPage.set(0);
    this.actionFeedback.set(null);
    this.loadSavedTemplate(restaurantId);
    this.loadSummary();
    this.loadCustomers();
    this.loadActiveCoupons(restaurantId);
  }

  protected setDaysFilter(days: InactiveDaysFilter): void {
    if (this.selectedDays() === days) return;
    this.selectedDays.set(days);
    this.currentPage.set(0);
    this.loadCustomers();
  }

  protected toggleHideRecentlyContacted(checked: boolean): void {
    this.hideRecentlyContacted.set(checked);
    this.currentPage.set(0);
    this.loadCustomers();
  }

  protected goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages()) return;
    this.currentPage.set(page);
    this.loadCustomers();
  }

  protected refreshAll(): void {
    if (!this.selectedRestaurantId()) return;
    this.loadSummary();
    this.loadCustomers();
    this.loadActiveCoupons(this.selectedRestaurantId());
  }

  protected toggleTemplateEditor(): void {
    this.showTemplateEditor.update((v) => !v);
  }

  protected onTemplateChange(value: string): void {
    this.messageTemplate.set(value);
    if (isPlatformBrowser(this.platformId) && this.selectedRestaurantId()) {
      localStorage.setItem(TEMPLATE_STORAGE_PREFIX + this.selectedRestaurantId(), value);
    }
  }

  protected resetTemplate(): void {
    this.onTemplateChange(DEFAULT_WHATSAPP_TEMPLATE);
  }

  protected insertTemplateVariable(variable: string): void {
    const current = this.messageTemplate();
    const spacer = current.length > 0 && !current.endsWith(' ') ? ' ' : '';
    this.onTemplateChange(current + spacer + variable);
  }

  protected openWhatsAppModal(customer: InactiveCustomerResponse): void {
    this.activeModalCustomer.set(customer);
    this.modalError.set(null);
    this.includeCoupon.set(false);
    const firstCoupon = this.activeCoupons()[0];
    this.selectedCouponCode.set(firstCoupon ? firstCoupon.code : '');
    this.modalMessage.set(this.renderMessage(customer, this.messageTemplate(), null));
  }

  protected closeWhatsAppModal(): void {
    if (this.isSubmittingContact()) return;
    this.activeModalCustomer.set(null);
    this.modalError.set(null);
  }

  protected resetModalMessage(): void {
    const customer = this.activeModalCustomer();
    if (!customer) return;
    const coupon = this.includeCoupon() ? this.selectedCoupon() : null;
    this.modalMessage.set(this.renderMessage(customer, this.messageTemplate(), coupon));
  }

  protected onToggleIncludeCoupon(checked: boolean): void {
    this.includeCoupon.set(checked);
    this.syncCouponIntoModalMessage();
  }

  protected onSelectCouponCode(code: string): void {
    this.selectedCouponCode.set(code);
    if (this.includeCoupon()) {
      this.syncCouponIntoModalMessage();
    }
  }

  protected confirmOpenWhatsApp(): void {
    const customer = this.activeModalCustomer();
    const restaurantId = this.selectedRestaurantId();
    if (!customer || !restaurantId) return;

    const text = this.modalMessage().trim();
    if (!text) {
      this.modalError.set('Escreva uma mensagem antes de abrir o WhatsApp.');
      return;
    }

    const url = this.buildWhatsAppUrl(customer.phone, text);
    if (isPlatformBrowser(this.platformId)) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    this.isSubmittingContact.set(true);
    this.modalError.set(null);

    this.inactiveCustomerService.markContacted(restaurantId, customer.customerId).subscribe({
      next: (res) => {
        this.isSubmittingContact.set(false);
        this.applyContactedTimestamp(customer.customerId, res.lastContactedAt);
        this.activeModalCustomer.set(null);
        this.actionFeedback.set(`Contato registrado para ${customer.name}.`);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmittingContact.set(false);
        const problem = err.error as ProblemDetail | undefined;
        if (err.status === 403 && problem?.type === DEMO_MODE_ERROR_TYPE) {
          // O authInterceptor já exibe o banner amigável de Modo Demonstração.
          this.activeModalCustomer.set(null);
          return;
        }
        this.modalError.set(
          problem?.detail || 'WhatsApp aberto, mas não foi possível registrar o contato.'
        );
      },
    });
  }

  protected isContactedRecently(lastContactedAt: string | null): boolean {
    if (!lastContactedAt) return false;
    const timestamp = new Date(lastContactedAt).getTime();
    if (Number.isNaN(timestamp)) return false;
    return Date.now() - timestamp <= RECENT_CONTACT_MS;
  }

  protected formatContactedAgo(lastContactedAt: string): string {
    const timestamp = new Date(lastContactedAt).getTime();
    if (Number.isNaN(timestamp)) return 'Contatado recentemente';
    const diffDays = Math.max(0, Math.floor((Date.now() - timestamp) / (24 * 60 * 60 * 1000)));
    if (diffDays === 0) return 'Contatado hoje';
    if (diffDays === 1) return 'Contatado ontem';
    return `Contatado há ${diffDays} dias`;
  }

  protected formatCouponLabel(coupon: CouponResponse): string {
    switch (coupon.discountType) {
      case 'PERCENTAGE':
        return `${coupon.discountValue}% OFF`;
      case 'FIXED':
        return `R$ ${coupon.discountValue.toFixed(2).replace('.', ',')} OFF`;
      case 'FREE_DELIVERY':
        return 'Frete grátis';
    }
  }

  protected buildWhatsAppUrl(phone: string, text: string): string {
    const digits = (phone || '').replace(/\D+/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  protected renderMessage(
    customer: InactiveCustomerResponse,
    template: string,
    coupon: CouponResponse | null
  ): string {
    const firstName = customer.name.trim().split(/\s+/)[0] || customer.name;
    const favoriteDish = customer.favoriteDish || 'seu prato favorito';
    const restaurantName = this.selectedRestaurant()?.tradeName || 'nosso restaurante';
    const menuLink = this.buildMenuLink();

    const base = (template || DEFAULT_WHATSAPP_TEMPLATE)
      .replaceAll('{nome}', firstName)
      .replaceAll('{pratoFavorito}', favoriteDish)
      .replaceAll('{restaurante}', restaurantName)
      .replaceAll('{linkCardapio}', menuLink);

    return coupon ? base + this.formatCouponSuffix(coupon) : base;
  }

  private syncCouponIntoModalMessage(): void {
    const stripped = this.stripCouponSuffix(this.modalMessage());
    if (this.includeCoupon() && this.selectedCoupon()) {
      this.modalMessage.set(stripped + this.formatCouponSuffix(this.selectedCoupon()!));
    } else {
      this.modalMessage.set(stripped);
    }
  }

  private stripCouponSuffix(message: string): string {
    const idx = message.indexOf(COUPON_LINE_MARKER);
    return idx >= 0 ? message.slice(0, idx) : message;
  }

  private formatCouponSuffix(coupon: CouponResponse): string {
    return `${COUPON_LINE_MARKER}${coupon.code}* (${this.formatCouponLabel(coupon)}) no seu próximo pedido!`;
  }

  private buildMenuLink(): string {
    const origin = isPlatformBrowser(this.platformId)
      ? window.location.origin
      : 'https://foodrushbr.com.br';
    return `${origin}/restaurants/${this.selectedRestaurantId()}`;
  }

  private loadSavedTemplate(restaurantId: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.messageTemplate.set(DEFAULT_WHATSAPP_TEMPLATE);
      return;
    }
    const saved = localStorage.getItem(TEMPLATE_STORAGE_PREFIX + restaurantId);
    this.messageTemplate.set(saved && saved.trim() ? saved : DEFAULT_WHATSAPP_TEMPLATE);
  }

  private loadSummary(): void {
    const restaurantId = this.selectedRestaurantId();
    if (!restaurantId) return;
    this.isLoadingSummary.set(true);
    this.inactiveCustomerService.getSummary(restaurantId).subscribe({
      next: (res) => {
        this.summary.set(res);
        this.isLoadingSummary.set(false);
      },
      error: () => {
        this.isLoadingSummary.set(false);
      },
    });
  }

  private loadCustomers(): void {
    const restaurantId = this.selectedRestaurantId();
    if (!restaurantId) return;
    this.isLoadingList.set(true);
    this.listError.set(null);

    this.inactiveCustomerService
      .list(
        restaurantId,
        this.selectedDays(),
        this.hideRecentlyContacted(),
        this.currentPage(),
        this.pageSize
      )
      .subscribe({
        next: (page) => {
          this.customers.set(page.content);
          this.totalElements.set(page.totalElements);
          this.totalPages.set(page.totalPages);
          this.isLoadingList.set(false);
        },
        error: (err: HttpErrorResponse) => {
          const problem = err.error as ProblemDetail | undefined;
          this.listError.set(
            problem?.detail || 'Não foi possível carregar os clientes sumidos. Tente novamente.'
          );
          this.isLoadingList.set(false);
        },
      });
  }

  private loadActiveCoupons(restaurantId: string): void {
    this.couponService.listForRestaurant(restaurantId).subscribe({
      next: (coupons) => {
        const now = Date.now();
        const active = coupons.filter((c) => {
          if (!c.active) return false;
          if (c.startsAt && new Date(c.startsAt).getTime() > now) return false;
          if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return false;
          if (c.maxUses != null && c.currentUses >= c.maxUses) return false;
          return true;
        });
        this.activeCoupons.set(active);
      },
      error: () => {
        this.activeCoupons.set([]);
      },
    });
  }

  private applyContactedTimestamp(customerId: string, lastContactedAt: string): void {
    if (this.hideRecentlyContacted()) {
      this.customers.update((list) => list.filter((c) => c.customerId !== customerId));
      this.totalElements.update((n) => Math.max(0, n - 1));
      return;
    }
    this.customers.update((list) =>
      list.map((c) => (c.customerId === customerId ? { ...c, lastContactedAt } : c))
    );
  }
}
