import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from '../../../core/models';
import { NgIcon } from '@ng-icons/core';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
  ],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly isLoading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showQuickLogin = environment.enableQuickLogin;
  protected readonly returnUrl = signal<string | null>(this.resolveSafeReturnUrl());

  protected readonly demoAccounts = [
    { label: 'Cliente Demo', email: 'cliente@foodrush.com', icon: 'lucideShoppingBag', adminOnly: false },
    { label: 'Hamburgueria Demo', email: 'restaurante@foodrush.com', icon: 'lucideChefHat', adminOnly: false },
    { label: 'Pizzaria Demo', email: 'pizzaria@foodrush.com', icon: 'lucidePizza', adminOnly: false },
    { label: 'Entregador Demo', email: 'entregador@foodrush.com', icon: 'lucideBike', adminOnly: false },
    { label: 'Admin', email: 'admin@foodrush.com', icon: 'lucideShieldCheck', adminOnly: true },
  ].filter((acc) => !acc.adminOnly || environment.enableAdminQuickLogin);

  protected readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  fillDemoAccount(email: string): void {
    this.loginForm.patchValue({ email, password: 'FoodRush@2026' });
    this.onSubmit();
  }

  private resolveSafeReturnUrl(): string | null {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl')?.trim();
    if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
      return null;
    }
    return raw;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.authService.login({ email: email!, password: password! }).subscribe({
      next: () => {
        this.isLoading.set(false);
        const target = this.returnUrl();
        if (target) {
          this.router.navigateByUrl(target);
        } else {
          this.router.navigate([this.authService.currentUser()?.role === 'COURIER' ? '/entregas' : '/restaurants']);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.errorMessage.set(
          problem?.detail || 'Erro ao realizar login. Verifique seu e-mail e senha.',
        );
      },
    });
  }
}
