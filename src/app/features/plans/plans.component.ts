import { Component, computed, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-plans',
  imports: [
    CurrencyPipe,
    FormsModule,
    RouterLink,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    NgIcon,
  ],
  template: `
    <div class="container mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-12">
      <!-- Hero -->
      <section class="text-center space-y-3 max-w-2xl mx-auto">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-3 py-1 text-xs font-bold text-primary">
          <ng-icon name="lucideSparkles" class="text-xs" />
          <span>7 dias grátis com 0% de comissão para testar tudo</span>
        </span>
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Escolha o plano ideal para o seu restaurante
        </h1>
        <p class="text-sm sm:text-base text-muted-foreground">
          Sem pegar 25% do seu faturamento. Nunca cobramos mensalidade e comissão ao mesmo tempo — pagamento na entrega nunca gera comissão.
        </p>
      </section>

      <!-- 3 Plan Cards -->
      <section class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <!-- Comissão -->
        <div hlmCard class="rounded-2xl border-border p-6 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <h2 class="text-lg font-bold text-foreground">Comissão</h2>
              <p class="text-xs text-muted-foreground">Para começar sem custo fixo e sem risco.</p>
            </div>
            <div>
              <span class="text-3xl font-extrabold text-foreground">R$ 0</span>
              <span class="text-xs text-muted-foreground">/mês</span>
            </div>
            <ul class="space-y-2.5 text-xs text-foreground">
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>10%</strong> apenas em vendas online (Pix/Cartão via Mercado Pago)</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>0%</strong> em pagamento na entrega (dinheiro/maquininha)</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span>Sem limite de pedidos</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span>KDS, cupons, pizza ½ a ½ e impressão de comanda</span>
              </li>
            </ul>
          </div>
          <a hlmBtn variant="outline" routerLink="/register/restaurant" class="w-full justify-center font-semibold">
            Começar 7 dias grátis
          </a>
        </div>

        <!-- Pro -->
        <div hlmCard class="rounded-2xl border-2 border-primary shadow-xl p-6 flex flex-col justify-between space-y-6 relative overflow-visible">
          <span class="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-full bg-primary text-primary-foreground px-3.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow-md">
            Mais Popular
          </span>
          <div class="space-y-4">
            <div>
              <h2 class="text-lg font-bold text-foreground">Pro</h2>
              <p class="text-xs text-muted-foreground">Ideal para restaurantes com movimento diário.</p>
            </div>
            <div>
              <span class="text-3xl font-extrabold text-primary">R$ 99,90</span>
              <span class="text-xs text-muted-foreground">/mês</span>
            </div>
            <ul class="space-y-2.5 text-xs text-foreground">
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>0% de comissão</strong> em todas as vendas</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span>Até <strong>200 pedidos/ciclo</strong> inclusos</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideZap" class="text-amber-500 text-sm shrink-0 mt-0.5" />
                <span>Excedente: <strong>R$ 0,50 por pedido extra</strong> (ex.: 300 = R$ 149,90; 400 = R$ 199,90)</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span>Avisos automáticos em 180 e 200 pedidos</span>
              </li>
            </ul>
          </div>
          <a hlmBtn routerLink="/register/restaurant" class="w-full justify-center font-semibold shadow-md">
            Testar Pro por 7 dias grátis
          </a>
        </div>

        <!-- Scale -->
        <div hlmCard class="rounded-2xl border-border p-6 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <h2 class="text-lg font-bold text-foreground">Scale</h2>
              <p class="text-xs text-muted-foreground">Para lojas de alto volume sem surpresa na fatura.</p>
            </div>
            <div>
              <span class="text-3xl font-extrabold text-foreground">R$ 199,90</span>
              <span class="text-xs text-muted-foreground">/mês</span>
            </div>
            <ul class="space-y-2.5 text-xs text-foreground">
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>0% de comissão</strong> em todas as vendas</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>Pedidos ilimitados</strong> (zero excedente!)</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span><strong>Suporte prioritário</strong> direto com o time</span>
              </li>
              <li class="flex items-start gap-2">
                <ng-icon name="lucideCheckCircle2" class="text-emerald-500 text-sm shrink-0 mt-0.5" />
                <span>Compensa automaticamente acima de 400 pedidos/mês</span>
              </li>
            </ul>
          </div>
          <a hlmBtn variant="outline" routerLink="/register/restaurant" class="w-full justify-center font-semibold">
            Começar 7 dias grátis
          </a>
        </div>
      </section>

      <!-- Savings Calculator -->
      <section hlmCard class="rounded-2xl border-primary/25 bg-muted/20 p-6 sm:p-8 space-y-6">
        <div class="space-y-1">
          <h2 class="text-xl font-extrabold text-foreground">Calculadora de Economia</h2>
          <p class="text-xs text-muted-foreground">
            Simule seu faturamento online mensal e número de pedidos para descobrir qual plano do FoodRush compensa mais (comparado a ~25% no marketplace).
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground">Faturamento mensal online (R$)</label>
            <input
              hlmInput
              type="number"
              min="0"
              step="500"
              [ngModel]="monthlyRevenue()"
              (ngModelChange)="monthlyRevenue.set(+$event || 0)"
              class="w-full"
            />
          </div>
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-foreground">Quantidade de pedidos no ciclo</label>
            <input
              hlmInput
              type="number"
              min="0"
              step="10"
              [ngModel]="monthlyOrders()"
              (ngModelChange)="monthlyOrders.set(+$event || 0)"
              class="w-full"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center">
          <div class="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div class="text-[11px] font-semibold text-destructive">Marketplace (~25%)</div>
            <div class="text-lg font-extrabold text-destructive mt-1">
              {{ marketplaceCost() | currency:'BRL':'symbol':'1.2-2' }}
            </div>
          </div>

          <div
            class="rounded-xl border p-4"
            [class]="bestPlan() === 'COMMISSION' ? 'border-emerald-500 bg-emerald-500/10' : 'border-border bg-card'"
          >
            <div class="text-[11px] font-semibold text-muted-foreground">Plano Comissão (10%)</div>
            <div class="text-lg font-extrabold text-foreground mt-1">
              {{ commissionCost() | currency:'BRL':'symbol':'1.2-2' }}
            </div>
            @if (bestPlan() === 'COMMISSION') {
              <div class="text-[10px] font-bold text-emerald-600 mt-0.5">Melhor opção</div>
            }
          </div>

          <div
            class="rounded-xl border p-4"
            [class]="bestPlan() === 'PRO' ? 'border-emerald-500 bg-emerald-500/10' : 'border-border bg-card'"
          >
            <div class="text-[11px] font-semibold text-muted-foreground">
              Plano Pro
              @if (proOverage() > 0) {
                <span>(+ {{ proOverage() | currency:'BRL':'symbol':'1.2-2' }} extra)</span>
              }
            </div>
            <div class="text-lg font-extrabold text-foreground mt-1">
              {{ proCost() | currency:'BRL':'symbol':'1.2-2' }}
            </div>
            @if (bestPlan() === 'PRO') {
              <div class="text-[10px] font-bold text-emerald-600 mt-0.5">Melhor opção</div>
            }
          </div>

          <div
            class="rounded-xl border p-4"
            [class]="bestPlan() === 'SCALE' ? 'border-emerald-500 bg-emerald-500/10' : 'border-border bg-card'"
          >
            <div class="text-[11px] font-semibold text-muted-foreground">Plano Scale (Ilimitado)</div>
            <div class="text-lg font-extrabold text-foreground mt-1">
              {{ scaleCost | currency:'BRL':'symbol':'1.2-2' }}
            </div>
            @if (bestPlan() === 'SCALE') {
              <div class="text-[10px] font-bold text-emerald-600 mt-0.5">Melhor opção</div>
            }
          </div>
        </div>

        <div class="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-center text-sm">
          Economia estimada com o plano <strong>{{ bestPlanLabel() }}</strong>:
          <strong class="text-emerald-700 dark:text-emerald-300 text-base">
            {{ savingsVsMarketplace() | currency:'BRL':'symbol':'1.2-2' }}/mês
          </strong>
          ({{ savingsVsMarketplace() * 12 | currency:'BRL':'symbol':'1.2-2' }}/ano)!
        </div>
      </section>

      <!-- Referral CTA -->
      <section class="rounded-2xl bg-linear-to-r from-red-500 via-orange-500 to-amber-500 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
        <div class="space-y-1 text-center sm:text-left">
          <h3 class="text-xl font-extrabold">Conhece um restaurante? Indique e ganhe R$ 100!</h3>
          <p class="text-xs sm:text-sm text-white/90">
            Quem indica ganha R$ 100 via Pix e o restaurante indicado ganha o dobro de teste grátis: <strong>14 dias</strong>.
          </p>
        </div>
        <a
          routerLink="/indique"
          class="shrink-0 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-red-600 shadow hover:bg-white/90 transition"
        >
          <span>Quero Indicar</span>
          <ng-icon name="lucideArrowRight" class="text-sm" />
        </a>
      </section>
    </div>
  `,
})
export class PlansComponent {
  protected readonly monthlyRevenue = signal(10000);
  protected readonly monthlyOrders = signal(250);
  protected readonly scaleCost = 199.9;

  protected readonly marketplaceCost = computed(() => this.monthlyRevenue() * 0.25);
  protected readonly commissionCost = computed(() => this.monthlyRevenue() * 0.1);
  protected readonly proOverage = computed(() => {
    const extra = Math.max(0, this.monthlyOrders() - 200);
    return extra * 0.5;
  });
  protected readonly proCost = computed(() => 99.9 + this.proOverage());

  protected readonly bestPlan = computed<'COMMISSION' | 'PRO' | 'SCALE'>(() => {
    const comm = this.commissionCost();
    const pro = this.proCost();
    const scale = this.scaleCost;
    if (comm <= pro && comm <= scale) return 'COMMISSION';
    if (pro <= scale) return 'PRO';
    return 'SCALE';
  });

  protected readonly bestPlanLabel = computed(() => {
    const best = this.bestPlan();
    if (best === 'COMMISSION') return 'Comissão';
    if (best === 'PRO') return 'Pro';
    return 'Scale';
  });

  protected readonly bestPlanCost = computed(() => {
    const best = this.bestPlan();
    if (best === 'COMMISSION') return this.commissionCost();
    if (best === 'PRO') return this.proCost();
    return this.scaleCost;
  });

  protected readonly savingsVsMarketplace = computed(() =>
    Math.max(0, this.marketplaceCost() - this.bestPlanCost())
  );
}
