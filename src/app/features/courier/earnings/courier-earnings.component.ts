import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { CourierService } from '../../../core/services/courier.service';
import { CourierEarnings, CourierHistoryItem } from '../../../core/models';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { SkeletonCardsComponent } from '../../../shared/skeleton/skeleton-cards.component';

/** Resumo de ganhos e histórico das entregas concluídas pelo entregador. */
@Component({
  selector: 'app-courier-earnings',
  imports: [CurrencyPipe, DatePipe, HlmButtonImports, HlmCardImports, SkeletonCardsComponent],
  templateUrl: './courier-earnings.component.html',
})
export class CourierEarningsComponent implements OnInit {
  private readonly courierService = inject(CourierService);

  protected readonly earnings = signal<CourierEarnings | null>(null);
  protected readonly history = signal<CourierHistoryItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isLoadingMore = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly error = signal<string | null>(null);
  private page = 0;

  protected readonly periods = computed(() => {
    const earnings = this.earnings();
    if (!earnings) return [];
    return [
      { label: 'Hoje', ...earnings.today },
      { label: 'Esta semana', ...earnings.week },
      { label: 'Este mês', ...earnings.month },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.error.set(null);
    forkJoin([this.courierService.getEarnings(), this.courierService.getHistory(0)]).subscribe({
      next: ([earnings, history]) => {
        this.page = 0;
        this.earnings.set(earnings);
        this.history.set(history.content);
        this.hasMore.set(!history.last);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.error.set('Não foi possível carregar seus ganhos. Verifique sua conexão.');
      },
    });
  }

  loadMore(): void {
    if (this.isLoadingMore()) return;
    this.isLoadingMore.set(true);
    this.error.set(null);
    this.courierService.getHistory(this.page + 1).subscribe({
      next: (history) => {
        this.page += 1;
        this.history.update((list) => [
          ...list,
          ...history.content.filter((item) => !list.some((known) => known.orderId === item.orderId)),
        ]);
        this.hasMore.set(!history.last);
        this.isLoadingMore.set(false);
      },
      error: () => {
        this.isLoadingMore.set(false);
        this.error.set('Não foi possível carregar mais entregas. Tente novamente.');
      },
    });
  }
}
