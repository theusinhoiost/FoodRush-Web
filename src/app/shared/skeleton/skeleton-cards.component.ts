import { Component, computed, input } from '@angular/core';

/** Cards cinza no formato do conteúdo final, para a tela não pular quando os dados chegam. */
@Component({
  selector: 'app-skeleton-cards',
  host: { class: 'block', role: 'status' },
  template: `
    <span class="sr-only">{{ message() }}</span>
    <div [class]="layout()" aria-hidden="true">
      @for (item of items(); track item) {
        @if (variant() === 'row') {
          <div class="rounded-xl border border-border p-3.5 space-y-2 animate-pulse motion-reduce:animate-none">
            <div class="h-3 w-24 rounded bg-muted"></div>
            <div class="h-3 w-3/4 rounded bg-muted"></div>
          </div>
        } @else {
          <div class="rounded-2xl border border-border bg-card p-5 space-y-4 animate-pulse motion-reduce:animate-none">
            <div class="flex items-start justify-between gap-3">
              <div class="flex-1 space-y-2">
                <div class="h-4 w-2/3 rounded bg-muted"></div>
                <div class="h-3 w-2/5 rounded bg-muted"></div>
              </div>
              <div class="h-6 w-16 rounded-full bg-muted"></div>
            </div>
            @if (variant() === 'order') {
              <div class="h-20 rounded-xl bg-muted/60"></div>
            }
            <div class="h-9 rounded-md bg-muted"></div>
          </div>
        }
      }
    </div>
  `,
})
export class SkeletonCardsComponent {
  readonly variant = input<'delivery' | 'order' | 'row'>('delivery');
  readonly count = input(2);
  readonly message = input('Carregando...');

  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
  protected readonly layout = computed(() =>
    this.variant() === 'order' ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : 'space-y-3'
  );
}
