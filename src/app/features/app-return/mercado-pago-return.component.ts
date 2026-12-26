import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';

/** Devolve ao app a pessoa que autorizou o Mercado Pago. Quem conclui a conexão é o app. */
@Component({
  selector: 'app-mercado-pago-return',
  imports: [HlmButtonImports, HlmCardImports],
  template: `
    <div class="flex min-h-[calc(100vh-8rem)] items-center justify-center p-4">
      <div hlmCard class="w-full max-w-md rounded-2xl border-border/80 p-6 text-center shadow-xl space-y-4">
        <h1 class="text-2xl font-extrabold tracking-tight">Volte para o app</h1>
        <p class="text-sm text-muted-foreground">
          Falta um passo: abra o app do FoodRush para concluir a conexão com o Mercado Pago.
        </p>
        <a hlmBtn class="w-full" [href]="appUrl">Abrir o app</a>
      </div>
    </div>
  `,
})
export class MercadoPagoReturnComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly appUrl = buildAppUrl(inject(ActivatedRoute).snapshot.queryParams);

  ngOnInit(): void {
    // Alguns navegadores só abrem o app com um toque; para eles existe o botão.
    if (isPlatformBrowser(this.platformId)) window.location.href = this.appUrl;
  }
}

/** Sem `code`, a pessoa recusou a autorização, e o app mostra isso. */
export function buildAppUrl({ code, state }: { code?: string; state?: string }): string {
  const params = new URLSearchParams();
  if (code) params.set('code', code);
  if (state) params.set('state', state);
  return `foodrush://mercado-pago?${params}`;
}
