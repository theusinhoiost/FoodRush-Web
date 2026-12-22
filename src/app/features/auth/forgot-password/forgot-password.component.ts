import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { getPasswordChecks, strongPasswordValidator } from '../../../core/validators/password.validator';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-forgot-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmCardImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
  ],
  template: `
    <div
      class="flex min-h-[calc(100vh-8rem)] items-center justify-center p-4 bg-gradient-to-b from-red-500/5 via-background to-background"
    >
      <div class="w-full max-w-md space-y-4">
        <div hlmCard class="w-full shadow-xl border-border/80 rounded-2xl overflow-hidden">
          <div hlmCardHeader class="space-y-1.5 text-center pt-6">
            <div
              class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md mb-1"
            >
              <ng-icon name="lucideShieldCheck" class="size-6 text-white" />
            </div>
            <h2 hlmCardTitle class="text-2xl font-extrabold tracking-tight">
              Recuperar Senha
            </h2>
            <p hlmCardDescription class="text-xs text-muted-foreground">
              @if (step() === 'request') {
                Informe seu e-mail ou celular cadastrado para receber um código de 6 dígitos
              } @else if (step() === 'verify') {
                Digite o código de 6 dígitos recebido no seu e-mail e escolha sua nova senha
              } @else {
                Sua senha foi redefinida com sucesso!
              }
            </p>
          </div>

          <div hlmCardContent class="space-y-4">
            @if (errorMessage()) {
              <div
                class="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-xs font-medium text-destructive"
              >
                {{ errorMessage() }}
              </div>
            }

            @if (infoMessage()) {
              <div
                class="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                {{ infoMessage() }}
              </div>
            }

            @if (step() === 'request') {
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="flex items-center justify-center gap-1.5 rounded-xl border-2 border-primary bg-primary/10 px-3 py-2 text-xs font-bold text-primary"
                >
                  <ng-icon name="lucideMail" class="size-3.5" />
                  <span>E-mail</span>
                </button>
                <button
                  type="button"
                  disabled
                  title="Envio por WhatsApp estará disponível em breve"
                  class="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground opacity-70 cursor-not-allowed"
                >
                  <span>WhatsApp</span>
                  <span class="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">Em breve</span>
                </button>
              </div>

              <form [formGroup]="requestForm" (ngSubmit)="onRequestCode()" class="space-y-4">
                <div class="space-y-1.5">
                  <label hlmLabel for="identifier">E-mail ou Celular cadastrado</label>
                  <input
                    hlmInput
                    id="identifier"
                    type="text"
                    formControlName="identifier"
                    placeholder="cliente@foodrush.com ou (11) 99999-8888"
                    class="w-full"
                  />
                  @if (
                    requestForm.get('identifier')?.touched &&
                    requestForm.get('identifier')?.hasError('required')
                  ) {
                    <span class="text-xs text-destructive">Informe seu e-mail ou celular.</span>
                  }
                </div>

                <button
                  hlmBtn
                  type="submit"
                  class="w-full shadow-md"
                  [disabled]="requestForm.invalid || isLoading()"
                >
                  @if (isLoading()) {
                    <span>Enviando código...</span>
                  } @else {
                    <span>Enviar código por e-mail</span>
                  }
                </button>
              </form>
            }

            @if (step() === 'verify') {
              <form [formGroup]="resetForm" (ngSubmit)="onResetPassword()" class="space-y-4">
                <div class="space-y-1.5">
                  <label hlmLabel for="otp-code">Código de 6 dígitos</label>
                  <input
                    hlmInput
                    id="otp-code"
                    type="text"
                    inputmode="numeric"
                    maxlength="6"
                    formControlName="code"
                    placeholder="000000"
                    class="w-full text-center text-lg font-mono tracking-[0.4em]"
                  />
                  @if (resetForm.get('code')?.touched && resetForm.get('code')?.invalid) {
                    <span class="text-xs text-destructive">Digite os 6 dígitos numéricos recebidos.</span>
                  }
                </div>

                <div class="space-y-1.5">
                  <label hlmLabel for="new-password">Nova Senha</label>
                  <div class="relative">
                    <input
                      hlmInput
                      id="new-password"
                      [type]="showNewPassword() ? 'text' : 'password'"
                      formControlName="newPassword"
                      placeholder="Ex: NovaSenha@2026"
                      class="w-full pr-10"
                    />
                    <button
                      type="button"
                      (click)="showNewPassword.set(!showNewPassword())"
                      [attr.aria-label]="showNewPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                      [title]="showNewPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                      class="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ng-icon [name]="showNewPassword() ? 'lucideEyeOff' : 'lucideEye'" class="size-4" />
                    </button>
                  </div>
                  <div class="text-[11px] space-y-0.5 pt-1" data-testid="reset-password-checklist">
                    <div [class]="passwordChecks().minLength ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'">
                      {{ passwordChecks().minLength ? '✓' : '•' }} Mínimo de 8 caracteres
                    </div>
                    <div [class]="passwordChecks().hasUppercase ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'">
                      {{ passwordChecks().hasUppercase ? '✓' : '•' }} Pelo menos 1 letra maiúscula
                    </div>
                    <div [class]="passwordChecks().hasSpecialChar ? 'text-emerald-600 font-semibold' : 'text-muted-foreground'">
                      {{ passwordChecks().hasSpecialChar ? '✓' : '•' }} Pelo menos 1 caractere especial (!&#64;#$%...)
                    </div>
                  </div>
                </div>

                <div class="space-y-1.5">
                  <label hlmLabel for="confirm-password">Confirmar Nova Senha</label>
                  <div class="relative">
                    <input
                      hlmInput
                      id="confirm-password"
                      [type]="showConfirmPassword() ? 'text' : 'password'"
                      formControlName="confirmPassword"
                      placeholder="Repita a nova senha"
                      class="w-full pr-10"
                    />
                    <button
                      type="button"
                      (click)="showConfirmPassword.set(!showConfirmPassword())"
                      [attr.aria-label]="showConfirmPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                      [title]="showConfirmPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                      class="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ng-icon [name]="showConfirmPassword() ? 'lucideEyeOff' : 'lucideEye'" class="size-4" />
                    </button>
                  </div>
                </div>

                <button
                  hlmBtn
                  type="submit"
                  class="w-full shadow-md"
                  [disabled]="resetForm.invalid || isLoading()"
                >
                  @if (isLoading()) {
                    <span>Redefinindo...</span>
                  } @else {
                    <span>Redefinir Senha</span>
                  }
                </button>

                <button
                  type="button"
                  (click)="resendCode()"
                  [disabled]="isLoading()"
                  class="w-full text-center text-xs font-semibold text-primary hover:underline pt-1"
                >
                  Não recebeu? Reenviar código por e-mail
                </button>
              </form>
            }

            @if (step() === 'done') {
              <div class="text-center space-y-4 py-2">
                <div
                  class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600"
                >
                  <ng-icon name="lucideCheckCircle2" class="size-7" />
                </div>
                <p class="text-sm font-medium text-foreground">
                  Agora você já pode entrar na sua conta com a nova senha.
                </p>
                <a hlmBtn routerLink="/login" class="w-full shadow-md inline-flex justify-center">
                  Ir para o Login
                </a>
              </div>
            }
          </div>

          <div
            hlmCardFooter
            class="flex justify-center text-xs text-muted-foreground border-t border-border/60 pt-4"
          >
            <a
              routerLink="/login"
              class="inline-flex items-center gap-1.5 text-primary font-semibold hover:underline"
            >
              <ng-icon name="lucideArrowLeft" class="size-3.5" />
              Voltar para o login
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  protected readonly step = signal<'request' | 'verify' | 'done'>('request');
  protected readonly isLoading = signal(false);
  protected readonly showNewPassword = signal(false);
  protected readonly showConfirmPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly infoMessage = signal<string | null>(null);
  protected readonly activeIdentifier = signal<string>('');

  protected readonly requestForm = this.fb.nonNullable.group({
    identifier: ['', [Validators.required]],
  });

  protected readonly resetForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    newPassword: ['', [Validators.required, strongPasswordValidator]],
    confirmPassword: ['', [Validators.required]],
  });

  protected readonly passwordChecks = () =>
    getPasswordChecks(this.resetForm.get('newPassword')?.value);

  onRequestCode(): void {
    if (this.requestForm.invalid) return;
    const identifier = this.requestForm.getRawValue().identifier.trim();
    this.activeIdentifier.set(identifier);
    this.sendOtpRequest(identifier);
  }

  resendCode(): void {
    const identifier = this.activeIdentifier();
    if (!identifier) return;
    this.sendOtpRequest(identifier);
  }

  onResetPassword(): void {
    if (this.resetForm.invalid) return;
    const { code, newPassword, confirmPassword } = this.resetForm.getRawValue();

    if (newPassword !== confirmPassword) {
      this.errorMessage.set('As senhas digitadas não conferem.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.confirmPasswordReset(this.activeIdentifier(), code, newPassword).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.infoMessage.set(res.message || 'Senha redefinida com sucesso!');
        this.step.set('done');
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.detail || 'Código inválido ou expirado. Verifique os 6 dígitos e tente novamente.'
        );
      },
    });
  }

  private sendOtpRequest(identifier: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    this.authService.requestPasswordReset(identifier, 'EMAIL').subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.infoMessage.set(
          res.message ||
            'Se existir uma conta vinculada, enviaremos um código de 6 dígitos para o seu e-mail cadastrado.'
        );
        this.step.set('verify');
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.detail || 'Não foi possível solicitar o código agora. Tente novamente.'
        );
      },
    });
  }
}
