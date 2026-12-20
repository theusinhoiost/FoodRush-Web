import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DemoModeNoticeService {
  readonly message = signal<string | null>(null);
  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  show(detail?: string): void {
    this.message.set(
      detail || 'Esta ação está desativada no modo demonstração. Nenhuma alteração foi salva.'
    );
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    this.timeoutId = setTimeout(() => {
      this.message.set(null);
      this.timeoutId = null;
    }, 6000);
  }

  dismiss(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.message.set(null);
  }
}
