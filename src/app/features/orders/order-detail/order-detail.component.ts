import { Component, inject, signal, OnInit, OnDestroy, PLATFORM_ID, computed, effect } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderService } from '../../../core/services/order.service';
import { PaymentService } from '../../../core/services/payment.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ThermalReceiptService } from '../../../core/services/thermal-receipt.service';
import { OrderResponse, OrderStatus, PaymentResponse, ProblemDetail } from '../../../core/models';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { NgIcon } from '@ng-icons/core';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

declare const MercadoPago: any;

@Component({
  selector: 'app-order-detail',
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    UpperCasePipe,
    FormsModule,
    HlmCardImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
    SpinnerComponent,
  ],
  templateUrl: './order-detail.component.html',
})
export class OrderDetailComponent implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  private readonly paymentService = inject(PaymentService);
  protected readonly authService = inject(AuthService);
  protected readonly notificationService = inject(NotificationService);
  protected readonly thermalReceiptService = inject(ThermalReceiptService);

  protected readonly order = signal<OrderResponse | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isUpdating = signal(false);

  // Cancellation Modal & 5-min Client Countdown State
  protected readonly showCancelModal = signal(false);
  protected readonly isCancelling = signal(false);
  protected readonly cancelReason = signal('');
  protected readonly cancelError = signal<string | null>(null);
  protected readonly nowTick = signal(Date.now());
  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  protected readonly restaurantQuickReasons = [
    'Ingrediente principal esgotado',
    'Loja sobrecarregada no momento',
    'Fora da área de entrega',
    'Horário de funcionamento encerrado',
  ];

  protected readonly isRestaurantOrAdmin = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'RESTAURANT' || role === 'ADMIN';
  });

  protected readonly canAdvanceOrderStatus = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'RESTAURANT' || role === 'ADMIN';
  });

  private readonly liveOrderSyncEffect = effect(() => {
    const ev = this.notificationService.lastEvent();
    const currentId = this.order()?.id;
    if (ev && currentId && ev.orderId === currentId) {
      this.loadOrder(true);
    }
  });

  protected readonly clientCancelSecondsRemaining = computed(() => {
    const ord = this.order();
    if (!ord?.createdAt) return 0;
    const elapsedSec = Math.floor((this.nowTick() - new Date(ord.createdAt).getTime()) / 1000);
    return Math.max(0, 300 - Math.max(0, elapsedSec));
  });

  protected readonly clientCancelTimeFormatted = computed(() => {
    const secs = this.clientCancelSecondsRemaining();
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  });

  protected readonly canCancelOrder = computed(() => {
    const ord = this.order();
    if (!ord || ord.status === 'DELIVERED' || ord.status === 'CANCELED') return false;
    if (this.isRestaurantOrAdmin()) return true;
    return this.isClientCancelableStatus(ord.status) && this.clientCancelSecondsRemaining() > 0;
  });

  /** Mesma regra do backend, que ainda limita o cancelamento aos 5 primeiros minutos. */
  protected isClientCancelableStatus(status: OrderStatus): boolean {
    return (
      status === 'CREATED' ||
      status === 'PAID' ||
      status === 'CONFIRMED' ||
      status === 'PREPARING'
    );
  }

  // Payment State
  protected readonly selectedPaymentMethod = signal<'PIX' | 'CREDIT_CARD'>('PIX');
  protected readonly payment = signal<PaymentResponse | null>(null);
  protected readonly isPaymentLoading = signal(false);
  protected readonly isGeneratingPix = signal(false);
  protected readonly isProcessingCard = signal(false);
  protected readonly copiedPix = signal(false);
  protected readonly paymentError = signal<string | null>(null);

  // Card Form State
  protected cardNumber = '';
  protected cardholderName = '';
  protected cardExpiration = '';
  protected securityCode = '';
  protected cardCpf = '';
  protected cardInstallments = 1;

  protected readonly installmentOptions = computed(() => {
    const total = this.order()?.total || 0;
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => ({
      number: num,
      amount: total / num,
      label: `${num}x de R$ ${(total / num).toFixed(2).replace('.', ',')} sem juros`,
    }));
  });

  private pollInterval: ReturnType<typeof setInterval> | null = null;

  protected readonly steps: { status: OrderStatus; label: string; icon: string }[] = [
    { status: 'CREATED', label: 'Criado', icon: 'lucideFileText' },
    { status: 'PAID', label: 'Pago', icon: 'lucideCreditCard' },
    { status: 'PREPARING', label: 'Preparando', icon: 'lucideFlame' },
    { status: 'READY', label: 'Pronto', icon: 'lucideCheckCircle2' },
    { status: 'IN_ROUTE', label: 'Em Rota', icon: 'lucideBike' },
    { status: 'DELIVERED', label: 'Entregue', icon: 'lucidePackageCheck' },
  ];

  ngOnInit(): void {
    const methodParam = this.route.snapshot.queryParamMap.get('method');
    if (methodParam === 'CREDIT_CARD' || methodParam === 'PIX') {
      this.selectedPaymentMethod.set(methodParam);
    }
    const instParam = this.route.snapshot.queryParamMap.get('installments');
    if (instParam) {
      this.cardInstallments = Number(instParam) || 1;
    }
    this.loadOrder();
    if (this.isBrowser) {
      this.countdownInterval = setInterval(() => this.nowTick.set(Date.now()), 1000);
    }
  }

  ngOnDestroy(): void {
    this.stopPolling();
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  openCancelModal(): void {
    this.cancelReason.set('');
    this.cancelError.set(null);
    this.showCancelModal.set(true);
  }

  closeCancelModal(): void {
    if (this.isCancelling()) return;
    this.showCancelModal.set(false);
    this.cancelError.set(null);
  }

  confirmCancelOrder(): void {
    const ord = this.order();
    if (!ord) return;

    const reason = this.cancelReason().trim();
    if (this.isRestaurantOrAdmin() && !reason) {
      this.cancelError.set('Informe o motivo do cancelamento para notificar o cliente.');
      return;
    }

    this.isCancelling.set(true);
    this.cancelError.set(null);
    this.orderService.cancelOrder(ord.id, reason || undefined).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.isCancelling.set(false);
        this.showCancelModal.set(false);
        this.stopPolling();
        this.loadPayment(updated.id);
      },
      error: (err: HttpErrorResponse) => {
        this.isCancelling.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.cancelError.set(problem?.detail || 'Não foi possível cancelar o pedido.');
      },
    });
  }

  selectPaymentTab(method: 'PIX' | 'CREDIT_CARD'): void {
    this.selectedPaymentMethod.set(method);
    this.paymentError.set(null);
    if (
      method === 'PIX' &&
      this.order()?.status === 'CREATED' &&
      (!this.payment() || this.payment()?.paymentMethod !== 'PIX') &&
      !this.isGeneratingPix()
    ) {
      this.generatePix();
    }
  }

  loadOrder(silent = false): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    if (!silent) this.isLoading.set(true);

    this.orderService.getOrderById(id).subscribe({
      next: (data) => {
        const previousStatus = this.order()?.status;
        this.order.set(data);
        if (!silent) this.isLoading.set(false);

        if (data.status === 'CREATED') {
          this.loadPayment(data.id, () => {
            if (this.selectedPaymentMethod() === 'PIX' && !this.payment()) {
              this.generatePix();
            }
          });
          this.startPolling(data.id);
        } else {
          this.stopPolling();
          if (previousStatus === 'CREATED' && data.status === 'PAID') {
            this.loadPayment(data.id);
          }
        }
      },
      error: () => {
        if (!silent) this.isLoading.set(false);
      },
    });
  }

  loadPayment(orderId: string, onComplete?: () => void): void {
    this.isPaymentLoading.set(true);
    this.paymentService.getPaymentByOrderId(orderId).subscribe({
      next: (pay) => {
        this.payment.set(pay);
        this.isPaymentLoading.set(false);
        if (onComplete) onComplete();
      },
      error: () => {
        this.isPaymentLoading.set(false);
        if (onComplete) onComplete();
      },
    });
  }

  generatePix(): void {
    const ord = this.order();
    if (!ord) return;

    this.isGeneratingPix.set(true);
    this.paymentError.set(null);

    this.paymentService.createPixPayment(ord.id).subscribe({
      next: (pay) => {
        this.payment.set(pay);
        this.isGeneratingPix.set(false);
        this.startPolling(ord.id);
      },
      error: (err: HttpErrorResponse) => {
        this.isGeneratingPix.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.paymentError.set(
          problem?.detail || 'Não foi possível gerar a chave Pix. Tente novamente em instantes.'
        );
      },
    });
  }

  copyPixCode(): void {
    const code = this.payment()?.qrCode;
    if (!code || !this.isBrowser) return;

    navigator.clipboard.writeText(code).then(() => {
      this.copiedPix.set(true);
      setTimeout(() => this.copiedPix.set(false), 3000);
    });
  }

  async payWithCreditCard(): Promise<void> {
    const ord = this.order();
    if (!ord || !this.isBrowser) return;

    if (!this.cardNumber.trim() || !this.cardholderName.trim() || !this.cardExpiration.trim() || !this.securityCode.trim()) {
      this.paymentError.set('Por favor, preencha todos os dados do cartão.');
      return;
    }

    this.isProcessingCard.set(true);
    this.paymentError.set(null);

    try {
      const config = await this.paymentService.getPaymentConfig().toPromise();
      const publicKey = config?.publicKey;
      if (!publicKey) {
        throw new Error('Chave pública do Mercado Pago não configurada no servidor.');
      }

      if (typeof MercadoPago === 'undefined') {
        throw new Error('SDK do Mercado Pago não carregou no navegador. Verifique sua conexão.');
      }

      const mp = new MercadoPago(publicKey, { locale: 'pt-BR' });

      // Clean expiration MM/YY
      const expParts = this.cardExpiration.split('/');
      const month = expParts[0]?.trim();
      let year = expParts[1]?.trim() || '';
      if (year.length === 2) {
        year = `20${year}`;
      }

      const cleanCard = this.cardNumber.replace(/\D/g, '');
      const cleanCpf = (this.cardCpf || '12345678909').replace(/\D/g, '');

      // Detect card brand
      const cardBrand = this.detectCardBrand(cleanCard);

      const cardTokenResponse = await mp.createCardToken({
        cardNumber: cleanCard,
        cardholderName: this.cardholderName.trim(),
        cardExpirationMonth: month,
        cardExpirationYear: year,
        securityCode: this.securityCode.trim(),
        identificationType: 'CPF',
        identificationNumber: cleanCpf,
      });

      if (!cardTokenResponse?.id) {
        throw new Error('Não foi possível validar os dados do cartão com o Mercado Pago.');
      }

      this.paymentService.createCardPayment(ord.id, {
        token: cardTokenResponse.id,
        installments: Number(this.cardInstallments) || 1,
        paymentMethodId: cardBrand,
      }).subscribe({
        next: (pay) => {
          this.payment.set(pay);
          this.isProcessingCard.set(false);
          this.loadOrder(true);
        },
        error: (err: HttpErrorResponse) => {
          this.isProcessingCard.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.paymentError.set(
            problem?.detail || 'Pagamento recusado pelo Mercado Pago. Verifique os dados do cartão.'
          );
        },
      });
    } catch (err: any) {
      this.isProcessingCard.set(false);
      this.paymentError.set(err?.message || 'Erro ao processar pagamento com cartão.');
    }
  }

  private detectCardBrand(cardNumber: string): string {
    if (cardNumber.startsWith('4')) return 'visa';
    if (/^5[1-5]/.test(cardNumber) || /^2[2-7]/.test(cardNumber)) return 'master';
    if (/^3[47]/.test(cardNumber)) return 'amex';
    if (/^(4011|4389|4514|4576|5041|5066|5090|6277|6362|6363)/.test(cardNumber)) return 'elo';
    if (/^(606282|3841)/.test(cardNumber)) return 'hipercard';
    return 'master';
  }

  private startPolling(orderId: string): void {
    if (!this.isBrowser || this.pollInterval) return;

    this.pollInterval = setInterval(() => {
      this.orderService.getOrderById(orderId).subscribe({
        next: (data) => {
          this.order.set(data);
          if (data.status !== 'CREATED') {
            this.stopPolling();
            this.loadPayment(orderId);
          }
        },
      });
    }, 4000);
  }

  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  changeStatus(status: OrderStatus): void {
    const ord = this.order();
    if (!ord) return;
    this.isUpdating.set(true);
    this.orderService.updateOrderStatus(ord.id, status).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.isUpdating.set(false);
        if (updated.status !== 'CREATED') {
          this.stopPolling();
        }
      },
      error: () => {
        this.isUpdating.set(false);
      },
    });
  }

  isStepCompleted(current: OrderStatus, target: OrderStatus): boolean {
    // CONFIRMED não tem etapa própria: fica no mesmo ponto de PAID.
    const currentStep = current === 'CONFIRMED' ? 'PAID' : current;
    const orderIdx = this.steps.findIndex((s) => s.status === currentStep);
    const targetIdx = this.steps.findIndex((s) => s.status === target);
    return orderIdx >= targetIdx && orderIdx !== -1;
  }

  getStatusLabel(status: OrderStatus): string {
    const map: Record<OrderStatus, string> = {
      CREATED: 'Aguardando Pagamento',
      PAID: 'Pagamento Confirmado',
      CONFIRMED: 'Pedido Confirmado',
      PREPARING: 'Em Preparo na Cozinha',
      READY: 'Pronto para Coleta',
      IN_ROUTE: 'Saiu para Entrega',
      DELIVERED: 'Pedido Entregue',
      CANCELED: 'Pedido Cancelado',
    };
    return map[status] ?? status;
  }
}
