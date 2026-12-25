import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationEvent } from '../../core/models';

@Component({
  selector: 'app-notification-toasts',
  imports: [RouterLink, NgIcon],
  template: `
    @if (notificationService.activeToasts().length > 0) {
      <div
        class="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        aria-live="polite"
      >
        @for (toast of notificationService.activeToasts(); track toast.id) {
          <div
            role="status"
            class="pointer-events-auto rounded-2xl border bg-card/95 backdrop-blur-md text-card-foreground shadow-xl p-4 flex items-start gap-3 transition-all"
            [class]="
              toast.type === 'ORDER_CANCELED'
                ? 'border-destructive/40'
                : toast.type === 'NEW_PAID_ORDER'
                  ? 'border-emerald-500/50'
                  : 'border-primary/40'
            "
          >
            <div
              class="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
              [class]="
                toast.type === 'ORDER_CANCELED'
                  ? 'bg-destructive/15 text-destructive'
                  : toast.type === 'NEW_PAID_ORDER'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-primary/15 text-primary'
              "
            >
              <ng-icon
                [name]="
                  toast.type === 'ORDER_CANCELED'
                    ? 'lucideXCircle'
                    : toast.type === 'NEW_PAID_ORDER'
                      ? 'lucideChefHat'
                      : 'lucideBellRing'
                "
                class="text-base"
              />
            </div>

            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs font-bold leading-snug text-foreground">
                  {{ toast.title }}
                </p>
                <button
                  type="button"
                  aria-label="Fechar notificação"
                  class="text-muted-foreground hover:text-foreground p-0.5 rounded"
                  (click)="notificationService.dismissToast(toast.id)"
                >
                  <ng-icon name="lucideX" class="text-xs" />
                </button>
              </div>
              <p class="text-xs text-muted-foreground leading-relaxed">
                {{ toast.message }}
              </p>
              <a
                [routerLink]="targetRoute(toast)"
                (click)="onOpenToast(toast)"
                class="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline pt-0.5"
              >
                <span>{{ targetLabel(toast) }}</span>
                <ng-icon name="lucideChevronRight" class="text-xs" />
              </a>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class NotificationToastsComponent {
  protected readonly notificationService = inject(NotificationService);

  protected targetLabel(toast: NotificationEvent): string {
    if (toast.audience === 'COURIER') return 'Ver Entregas';
    return this.targetRoute(toast)[0] === '/kds' ? 'Abrir Painel KDS' : 'Ver Pedido';
  }

  protected targetRoute(toast: NotificationEvent): string[] {
    if (toast.audience === 'COURIER') {
      return ['/entregas'];
    }
    if (toast.audience === 'RESTAURANT' && toast.type === 'NEW_PAID_ORDER') {
      return ['/kds'];
    }
    return ['/orders', toast.orderId];
  }

  protected onOpenToast(toast: NotificationEvent): void {
    this.notificationService.markAsRead(toast.id);
    this.notificationService.dismissToast(toast.id);
  }
}
