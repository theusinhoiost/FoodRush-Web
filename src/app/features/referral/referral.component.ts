import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { NgIcon } from '@ng-icons/core';
import { ReferralService } from '../../core/services/referral.service';
import { ReferralResponse } from '../../core/models/referral.models';

@Component({
  selector: 'app-referral',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
  ],
  template: `
    <div class="container mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-8">
      <div class="text-center space-y-2">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <ng-icon name="lucideSparkles" class="text-xs" />
          <span>Programa de Indicação FoodRush</span>
        </span>
        <h1 class="text-3xl font-extrabold tracking-tight text-foreground">
          Indique um restaurante e ganhe <span class="text-primary">R$ 100 via Pix</span>
        </h1>
        <p class="text-sm text-muted-foreground max-w-xl mx-auto">
          Qualquer pessoa pode indicar (cliente, amigo, funcionário ou entregador). O restaurante indicado ganha
          <strong>14 dias grátis</strong> (o dobro do trial padrão!) e você recebe R$ 100 assim que ele cumprir o critério.
        </p>
      </div>

      <!-- Simple Rules -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div hlmCard class="p-4 rounded-2xl border-border space-y-1">
          <div class="font-extrabold text-primary">1. Gere seu link</div>
          <p class="text-muted-foreground">Preencha seus dados e chave Pix para receber seu link exclusivo.</p>
        </div>
        <div hlmCard class="p-4 rounded-2xl border-border space-y-1">
          <div class="font-extrabold text-primary">2. Loja ganha 14 dias</div>
          <p class="text-muted-foreground">O restaurante se cadastra pelo seu link e ganha o dobro do teste grátis.</p>
        </div>
        <div hlmCard class="p-4 rounded-2xl border-border space-y-1">
          <div class="font-extrabold text-primary">3. R$ 100 no seu Pix</div>
          <p class="text-muted-foreground">Liberado após 2 meses pagos (Pro/Scale) ou R$ 200 pagos à plataforma.</p>
        </div>
      </div>

      @if (createdReferral(); as ref) {
        <div hlmCard class="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 p-6 space-y-4">
          <div class="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-extrabold text-base">
            <ng-icon name="lucideCheckCircle2" class="text-xl" />
            <span>Link de indicação gerado com sucesso!</span>
          </div>

          <div class="rounded-xl border border-border bg-background p-3.5 space-y-2">
            <div class="text-[11px] text-muted-foreground uppercase font-semibold">Seu código exclusivo</div>
            <div class="text-2xl font-mono font-extrabold tracking-widest text-primary">{{ ref.code }}</div>
            <div class="text-[11px] text-muted-foreground uppercase font-semibold pt-2">Link para compartilhar</div>
            <div class="flex flex-col sm:flex-row gap-2">
              <input hlmInput type="text" readonly [value]="ref.shareLink" class="flex-1 text-xs font-mono" />
              <button hlmBtn type="button" size="sm" class="gap-1.5 font-semibold" (click)="copyLink(ref.shareLink)">
                <ng-icon name="lucideCopy" class="text-xs" />
                <span>{{ copied() ? 'Copiado!' : 'Copiar Link' }}</span>
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <a
              hlmBtn
              [href]="whatsappShareUrl(ref.shareLink)"
              target="_blank"
              rel="noopener noreferrer"
              class="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              <ng-icon name="lucideExternalLink" class="text-xs" />
              <span>Compartilhar no WhatsApp</span>
            </a>
            <button hlmBtn type="button" variant="outline" (click)="createdReferral.set(null)">
              Gerar outra indicação
            </button>
          </div>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" hlmCard class="rounded-2xl border-border p-6 space-y-4">
          @if (errorMessage()) {
            <div class="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
              {{ errorMessage() }}
            </div>
          }

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label hlmLabel for="ref-name">Seu Nome *</label>
              <input hlmInput id="ref-name" formControlName="referrerName" placeholder="Ex: João Silva" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="ref-phone">Seu WhatsApp *</label>
              <input hlmInput id="ref-phone" formControlName="referrerPhone" placeholder="19999998888" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="ref-email">Seu E-mail *</label>
              <input hlmInput id="ref-email" type="email" formControlName="referrerEmail" placeholder="voce@email.com" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="ref-pix">Sua Chave Pix *</label>
              <input hlmInput id="ref-pix" formControlName="referrerPixKey" placeholder="CPF, e-mail, telefone ou aleatória" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="ref-doc">Seu CPF/CNPJ *</label>
              <input hlmInput id="ref-doc" formControlName="referrerDocument" placeholder="Apenas números (11 ou 14 dígitos)" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label hlmLabel for="ref-addr">Seu Endereço (opcional)</label>
              <input hlmInput id="ref-addr" formControlName="referrerAddress" placeholder="Rua, número e CEP" class="w-full" />
            </div>
          </div>

          <button hlmBtn type="submit" class="w-full font-semibold shadow-md" [disabled]="form.invalid || isSubmitting()">
            {{ isSubmitting() ? 'Gerando link...' : 'Gerar Meu Link de Indicação' }}
          </button>

          <p class="text-[11px] text-muted-foreground text-center leading-relaxed">
            Ao gerar seu link, você concorda com os
            <a routerLink="/terms" class="text-primary font-semibold hover:underline">Termos de Uso</a>
            e a
            <a routerLink="/privacy" class="text-primary font-semibold hover:underline">Política de Privacidade</a>
            (incluindo as regras de auditoria e bloqueio por autoindicação).
            Quer ver os planos antes? <a routerLink="/planos" class="text-primary font-semibold hover:underline">Ver planos</a>.
          </p>
        </form>
      }
    </div>
  `,
})
export class ReferralComponent {
  private readonly fb = inject(FormBuilder);
  private readonly referralService = inject(ReferralService);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly createdReferral = signal<ReferralResponse | null>(null);
  protected readonly copied = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    referrerName: ['', [Validators.required, Validators.maxLength(120)]],
    referrerEmail: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    referrerPhone: ['', [Validators.required, Validators.maxLength(20)]],
    referrerPixKey: ['', [Validators.required, Validators.maxLength(150)]],
    referrerDocument: ['', [Validators.required, Validators.maxLength(20)]],
    referrerAddress: [''],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const val = this.form.getRawValue();
    this.referralService
      .createReferral({
        referrerName: val.referrerName,
        referrerEmail: val.referrerEmail,
        referrerPhone: val.referrerPhone,
        referrerPixKey: val.referrerPixKey,
        referrerDocument: val.referrerDocument.trim(),
        referrerAddress: val.referrerAddress || undefined,
      })
      .subscribe({
        next: (created) => {
          this.createdReferral.set(created);
          this.isSubmitting.set(false);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(
            err?.error?.detail || 'Não foi possível gerar o link de indicação.'
          );
        },
      });
  }

  copyLink(link: string): void {
    navigator.clipboard?.writeText(link).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    });
  }

  whatsappShareUrl(link: string): string {
    const text = `Oi! Te indiquei o FoodRush — seu delivery próprio com Pix direto na conta, pizza ½ a ½, cupons e KDS. Cadastre pelo meu link e ganhe 14 dias grátis: ${link}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
}
