import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { CourierService } from '../../../core/services/courier.service';
import { UserService } from '../../../core/services/user.service';
import { strongPasswordValidator } from '../../../core/validators/password.validator';
import { CourierInvite, ProblemDetail } from '../../../core/models';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

@Component({
  selector: 'app-courier-invite',
  imports: [ReactiveFormsModule, RouterLink, HlmButtonImports, HlmCardImports, HlmInputImports, HlmLabelImports, SpinnerComponent],
  templateUrl: './courier-invite.component.html',
})
export class CourierInviteComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly courierService = inject(CourierService);
  private readonly userService = inject(UserService);
  protected readonly authService = inject(AuthService);

  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';
  protected readonly inviteUrl = `/entregador/convite/${this.token}`;

  protected readonly invite = signal<CourierInvite | null>(null);
  protected readonly isBusy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly canAccept = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'CLIENT' || role === 'COURIER';
  });

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.required]],
    cpf: ['', [Validators.required]],
    password: ['', [Validators.required, strongPasswordValidator]],
    acceptTerms: [false, [Validators.requiredTrue]],
  });

  ngOnInit(): void {
    this.courierService.previewInvite(this.token).subscribe({
      next: (invite) => this.invite.set(invite),
      error: (err) => this.fail(err),
    });
  }

  accept(): void {
    this.isBusy.set(true);
    this.error.set(null);
    this.courierService
      .acceptInvite(this.token)
      .pipe(
        switchMap(() => this.userService.getProfile()),
        tap((profile) => this.authService.setCurrentUser(profile))
      )
      .subscribe({
        next: () => this.router.navigate(['/entregas']),
        error: (err) => this.fail(err),
      });
  }

  register(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Preencha os campos obrigatórios. A senha precisa de 8 caracteres, 1 maiúscula e 1 caractere especial.');
      return;
    }
    this.isBusy.set(true);
    this.error.set(null);
    const { name, email, phone, cpf, password } = this.form.getRawValue();
    this.courierService
      .registerWithInvite(this.token, { name, email, phone, password, cpf })
      .pipe(switchMap(() => this.authService.login({ email, password })))
      .subscribe({
        next: () => this.router.navigate(['/entregas']),
        error: (err) => this.fail(err),
      });
  }

  private fail(err: HttpErrorResponse): void {
    this.isBusy.set(false);
    this.error.set((err.error as ProblemDetail | undefined)?.detail || 'Não foi possível usar este convite.');
  }
}
