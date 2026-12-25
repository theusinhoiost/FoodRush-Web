import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { CourierService } from '../../../core/services/courier.service';
import { Courier, CourierInvite, ProblemDetail } from '../../../core/models';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { NgIcon } from '@ng-icons/core';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

@Component({
  selector: 'app-courier-team-card',
  host: { class: 'block' },
  imports: [DatePipe, HlmButtonImports, HlmCardImports, HlmInputImports, NgIcon, SpinnerComponent],
  template: `
    <div hlmCard class="rounded-2xl border-border p-5 shadow-sm space-y-4" data-testid="courier-team">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div class="flex items-center gap-2.5">
          <div class="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <ng-icon name="lucideBike" class="text-lg" />
          </div>
          <div>
            <h3 class="text-sm font-bold leading-tight">Meus Entregadores</h3>
            <p class="text-[11px] text-muted-foreground">
              Opcional. Sem equipe, você mesmo avança o pedido até a entrega no KDS.
            </p>
          </div>
        </div>
        <button hlmBtn size="sm" type="button" [disabled]="isBusy()" (click)="createInvite()">Convidar entregador</button>
      </div>

      @if (error()) {
        <p role="alert" class="text-xs text-destructive">{{ error() }}</p>
      }

      @if (invite(); as inv) {
        <div class="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
          <label for="courier-invite-link" class="text-xs font-semibold">
            Envie este link ao entregador. Vale para uma pessoa, até {{ inv.expiresAt | date:'dd/MM/yyyy' }}.
          </label>
          <input hlmInput id="courier-invite-link" type="text" readonly class="w-full h-9 text-xs" [value]="inviteLink()" />
          <div class="grid grid-cols-2 gap-2">
            <button hlmBtn size="sm" variant="outline" type="button" class="gap-1.5" (click)="copyLink()">
              <ng-icon name="lucideCopy" class="text-xs" />
              <span>{{ copied() ? 'Copiado!' : 'Copiar link' }}</span>
            </button>
            <a hlmBtn size="sm" variant="outline" target="_blank" rel="noopener" [href]="whatsAppUrl()">Enviar no WhatsApp</a>
          </div>
        </div>
      }

      @if (isLoading()) {
        <app-spinner message="Carregando equipe..." />
      } @else {
      <ul class="divide-y divide-border/60">
        @for (courier of team(); track courier.id) {
          <li class="flex items-center justify-between gap-3 py-2.5">
            <div class="min-w-0">
              <p class="text-sm font-semibold truncate">{{ courier.name }}</p>
              <p class="text-xs text-muted-foreground">{{ courier.phone }}</p>
            </div>
            @if (removingId() === courier.id) {
              <div class="flex items-center gap-1.5 shrink-0">
                <button hlmBtn size="xs" variant="destructive" type="button" [disabled]="isBusy()" (click)="remove(courier)">Confirmar</button>
                <button hlmBtn size="xs" variant="ghost" type="button" (click)="removingId.set(null)">Voltar</button>
              </div>
            } @else {
              <button hlmBtn size="xs" variant="outline" type="button" (click)="removingId.set(courier.id)">Remover</button>
            }
          </li>
        } @empty {
          <li class="py-3 text-center text-xs text-muted-foreground">Nenhum entregador na equipe.</li>
        }
      </ul>
      }
    </div>
  `,
})
export class CourierTeamCardComponent {
  private readonly courierService = inject(CourierService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly restaurantId = input.required<string>();

  protected readonly team = signal<Courier[]>([]);
  protected readonly invite = signal<CourierInvite | null>(null);
  protected readonly removingId = signal<string | null>(null);
  protected readonly isBusy = signal(false);
  protected readonly isLoading = signal(true);
  protected readonly copied = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly inviteLink = computed(() => {
    const token = this.invite()?.token;
    return token && this.isBrowser ? `${window.location.origin}/entregador/convite/${token}` : '';
  });

  protected readonly whatsAppUrl = computed(() => {
    const text = `${this.invite()?.restaurantName} convidou você para fazer entregas no FoodRush: ${this.inviteLink()}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  });

  constructor() {
    effect(() => {
      const restaurantId = this.restaurantId();
      this.invite.set(null);
      this.isLoading.set(true);
      this.loadTeam(restaurantId);
    });
  }

  createInvite(): void {
    this.isBusy.set(true);
    this.error.set(null);
    this.copied.set(false);
    this.courierService.createInvite(this.restaurantId()).subscribe({
      next: (invite) => {
        this.isBusy.set(false);
        this.invite.set(invite);
      },
      error: (err) => this.fail(err),
    });
  }

  copyLink(): void {
    navigator.clipboard.writeText(this.inviteLink()).then(
      () => this.copied.set(true),
      () => this.error.set('Não foi possível copiar. Selecione o link e copie manualmente.')
    );
  }

  remove(courier: Courier): void {
    this.isBusy.set(true);
    this.error.set(null);
    this.courierService.removeCourier(this.restaurantId(), courier.id).subscribe({
      next: () => {
        this.isBusy.set(false);
        this.removingId.set(null);
        this.loadTeam(this.restaurantId());
      },
      error: (err) => this.fail(err),
    });
  }

  private loadTeam(restaurantId: string): void {
    this.courierService.getTeam(restaurantId).subscribe({
      next: (team) => {
        this.team.set(team);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.fail(err);
      },
    });
  }

  private fail(err: HttpErrorResponse): void {
    this.isBusy.set(false);
    this.error.set((err.error as ProblemDetail | undefined)?.detail || 'Não foi possível concluir. Tente novamente.');
  }
}
