import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription, forkJoin } from 'rxjs';
import { CourierService } from '../../../core/services/courier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Delivery, ProblemDetail } from '../../../core/models';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { NgIcon } from '@ng-icons/core';
import { SkeletonCardsComponent } from '../../../shared/skeleton/skeleton-cards.component';
import { CourierEarningsComponent } from '../earnings/courier-earnings.component';

const REFRESH_MS = 20_000;

@Component({
  selector: 'app-deliveries',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    FormsModule,
    HlmButtonImports,
    HlmCardImports,
    HlmInputImports,
    NgIcon,
    SkeletonCardsComponent,
    CourierEarningsComponent,
  ],
  templateUrl: './deliveries.component.html',
})
export class DeliveriesComponent implements OnInit, OnDestroy {
  private readonly courierService = inject(CourierService);
  private readonly notificationService = inject(NotificationService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly activeTab = signal<'DELIVERIES' | 'EARNINGS'>('DELIVERIES');
  protected readonly tabs = [
    { id: 'DELIVERIES' as const, label: 'Entregas' },
    { id: 'EARNINGS' as const, label: 'Ganhos e histórico' },
  ];
  /** `null` até a primeira resposta da API. */
  protected readonly online = signal<boolean | null>(null);
  protected readonly loadError = signal(false);
  protected readonly available = signal<Delivery[]>([]);
  protected readonly mine = signal<Delivery[]>([]);
  protected readonly isDemo = computed(() => [...this.mine(), ...this.available()].some((d) => d.demo));
  protected readonly isLoading = signal(true);
  protected readonly isBusy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly feedback = signal<string | null>(null);

  /** Entrega com o formulário de devolução aberto. */
  protected readonly returningId = signal<string | null>(null);
  protected readonly returnReasons = ['Cliente ausente', 'Endereço não encontrado', 'Cliente recusou o pedido'];
  protected codes: Record<string, string> = {};

  private loadRequest: Subscription | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      if (this.notificationService.lastEvent()?.audience === 'COURIER') {
        this.load();
      }
    });
  }

  ngOnInit(): void {
    this.load();
    if (this.isBrowser) {
      this.refreshTimer = setInterval(() => {
        if (!document.hidden) this.load();
      }, REFRESH_MS);
    }
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.loadRequest?.unsubscribe();
  }

  load(): void {
    // Uma resposta antiga não pode sobrescrever o resultado de uma ação mais recente
    this.loadRequest?.unsubscribe();
    this.loadRequest = forkJoin([
      this.courierService.getMine(),
      this.courierService.getAvailable(),
      this.courierService.getAvailability(),
    ]).subscribe({
      next: ([mine, available, availability]) => {
        this.mine.set(mine);
        this.available.set(available);
        this.online.set(availability.online);
        this.loadError.set(false);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(true);
      },
    });
  }

  toggleOnline(): void {
    const next = !this.online();
    this.run(
      this.courierService.setAvailability(next),
      next ? 'Você está online e vai receber novas entregas.' : 'Você está offline. Suas entregas aceitas continuam com você.'
    );
  }

  claim(delivery: Delivery): void {
    this.run(this.courierService.claim(delivery.orderId), 'Entrega aceita! Retire o pedido no restaurante.');
  }

  start(delivery: Delivery): void {
    this.run(this.courierService.start(delivery.orderId), 'Boa entrega! O cliente foi avisado.');
  }

  complete(delivery: Delivery): void {
    const code = (this.codes[delivery.orderId] ?? '').trim();
    if (!/^\d{4}$/.test(code)) {
      this.error.set('Digite os 4 números do código que o cliente informar.');
      return;
    }
    this.run(this.courierService.complete(delivery.orderId, code), 'Entrega concluída!');
  }

  giveBack(delivery: Delivery, reason?: string): void {
    this.run(
      this.courierService.giveBack(delivery.orderId, reason),
      reason ? 'Leve o pedido de volta ao restaurante.' : 'Você desistiu desta entrega.'
    );
  }

  mapsUrl(address: string): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  }

  wazeUrl(address: string): string {
    return `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;
  }

  private run(action: Observable<unknown>, success: string): void {
    if (this.isBusy()) return;
    this.isBusy.set(true);
    this.error.set(null);
    this.feedback.set(null);
    action.subscribe({
      next: () => {
        this.isBusy.set(false);
        this.returningId.set(null);
        this.feedback.set(success);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.isBusy.set(false);
        this.error.set((err.error as ProblemDetail | undefined)?.detail || 'Não foi possível concluir. Tente novamente.');
        this.load();
      },
    });
  }
}
