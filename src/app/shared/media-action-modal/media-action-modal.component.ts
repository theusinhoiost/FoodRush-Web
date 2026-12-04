import { Component, HostListener, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NgIcon } from '@ng-icons/core';

export type MediaModalMode = 'preview' | 'delete';
export type MediaModalShape = 'square' | 'banner';

@Component({
  selector: 'app-media-action-modal',
  imports: [HlmButtonImports, NgIcon],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
        (click)="onBackdropClick($event)"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-2xl overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-border/60">
            <div class="flex items-center gap-2.5">
              <div
                class="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                [class]="
                  mode() === 'delete'
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-primary/15 text-primary'
                "
              >
                <ng-icon
                  [name]="mode() === 'delete' ? 'lucideTrash2' : 'lucideImage'"
                  class="text-base"
                />
              </div>
              <div>
                <h3 class="text-sm font-bold leading-tight">{{ title() }}</h3>
                @if (subtitle()) {
                  <p class="text-xs text-muted-foreground mt-0.5">{{ subtitle() }}</p>
                }
              </div>
            </div>
            <button
              type="button"
              class="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              [disabled]="loading()"
              (click)="cancelled.emit()"
            >
              <ng-icon name="lucideX" class="text-sm" />
            </button>
          </div>

          <!-- Body / Image Preview -->
          <div class="p-5 space-y-3">
            @if (imageUrl(); as url) {
              <div
                class="relative overflow-hidden rounded-xl border border-border bg-muted/40 mx-auto"
                [class]="shape() === 'banner' ? 'h-40 w-full' : 'h-48 w-48'"
              >
                <img
                  [src]="url"
                  [alt]="title()"
                  class="h-full w-full object-cover"
                />
                @if (mode() === 'preview') {
                  <span class="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                    Pré-visualização
                  </span>
                }
              </div>
            }

            @if (fileMeta()) {
              <p class="text-[11px] text-center text-muted-foreground font-mono truncate">
                {{ fileMeta() }}
              </p>
            }

            @if (description()) {
              <p class="text-xs text-muted-foreground text-center leading-relaxed">
                {{ description() }}
              </p>
            }
          </div>

          <!-- Footer Actions -->
          <div class="flex items-center justify-end gap-2 px-5 py-3.5 bg-muted/30 border-t border-border/60">
            <button
              hlmBtn
              type="button"
              variant="ghost"
              size="sm"
              [disabled]="loading()"
              (click)="cancelled.emit()"
            >
              Cancelar
            </button>
            <button
              hlmBtn
              type="button"
              size="sm"
              [variant]="mode() === 'delete' ? 'destructive' : 'default'"
              class="gap-1.5"
              [disabled]="loading()"
              (click)="confirmed.emit()"
            >
              <ng-icon
                [name]="mode() === 'delete' ? 'lucideTrash2' : 'lucideCheck'"
                class="text-xs"
              />
              <span>
                {{
                  loading()
                    ? (mode() === 'delete' ? 'Removendo...' : 'Enviando...')
                    : (confirmLabel() || (mode() === 'delete' ? 'Confirmar Exclusão' : 'Confirmar e Enviar'))
                }}
              </span>
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class MediaActionModalComponent {
  readonly open = input<boolean>(false);
  readonly mode = input<MediaModalMode>('preview');
  readonly shape = input<MediaModalShape>('square');
  readonly title = input<string>('');
  readonly subtitle = input<string | null>(null);
  readonly description = input<string | null>(null);
  readonly imageUrl = input<string | null>(null);
  readonly fileMeta = input<string | null>(null);
  readonly confirmLabel = input<string | null>(null);
  readonly loading = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open() && !this.loading()) {
      this.cancelled.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.loading()) {
      this.cancelled.emit();
    }
  }
}
