import { Component, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AddressService } from '../../../core/services/address.service';
import { getPasswordChecks, strongPasswordValidator } from '../../../core/validators/password.validator';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AddressResponse,
  ProblemDetail,
  UserRequest,
  UserRole,
  getFormattedAddress,
  getGoogleMapsUrl,
  getOpenStreetMapUrl,
} from '../../../core/models';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-register-client',
  imports: [
    ReactiveFormsModule,
    DecimalPipe,
    RouterLink,
    HlmCardImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
  ],
  templateUrl: './register-client.component.html',
})
export class RegisterClientComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly addressService = inject(AddressService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly returnUrl = signal<string | null>(this.resolveSafeReturnUrl());

  protected readonly formatAddress = getFormattedAddress;
  protected readonly passwordChecks = () =>
    getPasswordChecks(this.registerForm.get('password')?.value);
  protected readonly googleMapsUrl = getGoogleMapsUrl;
  protected readonly openStreetMapUrl = getOpenStreetMapUrl;

  protected readonly isLoading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly isGeocoding = signal(false);
  protected readonly addressPreview = signal<AddressResponse | null>(null);
  protected readonly useFullAddress = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly selectedRole = signal<UserRole>('CLIENT');

  protected readonly roles: { value: UserRole; label: string; icon: string }[] = [
    { value: 'CLIENT', label: 'Cliente', icon: 'lucideShoppingBag' },
    { value: 'RESTAURANT', label: 'Restaurante', icon: 'lucideChefHat' },
    { value: 'COURIER', label: 'Entregador', icon: 'lucideBike' },
  ];

  protected readonly selectedRoleLabel = computed(() => {
    const found = this.roles.find((r) => r.value === this.selectedRole());
    return found ? found.label : 'Cliente';
  });

  protected readonly registerForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    password: ['', [Validators.required, strongPasswordValidator]],
    phone: ['', [Validators.required]],
    cpf: [''],
    address: this.fb.group({
      cep: [''],
      number: [''],
      complement: [''],
      street: [''],
      neighborhood: [''],
      city: [''],
      state: [''],
    }),
    acceptTerms: [false, [Validators.requiredTrue]],
  });

  private resolveSafeReturnUrl(): string | null {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl')?.trim();
    if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
      return null;
    }
    return raw;
  }

  toggleAddressMode(): void {
    this.useFullAddress.update((v) => !v);
    this.errorMessage.set(null);
  }

  onPreviewGeocode(): void {
    const addr = this.registerForm.get('address')?.getRawValue();
    const hasCep = Boolean(addr?.cep?.trim());
    const hasFull = Boolean(addr?.street?.trim() && addr?.city?.trim() && addr?.state?.trim());
    if (!addr?.number?.trim() || (!hasCep && !hasFull)) {
      this.errorMessage.set(
        this.useFullAddress()
          ? 'Informe rua, número, cidade e UF para simular o endereço.'
          : 'Informe o CEP e o número (ou use o endereço por extenso) para simular no mapa.'
      );
      return;
    }

    this.isGeocoding.set(true);
    this.errorMessage.set(null);

    this.addressService
      .geocodePreview({
        cep: addr.cep?.trim() || undefined,
        number: addr.number.trim(),
        complement: addr.complement?.trim() || undefined,
        street: addr.street?.trim() || undefined,
        neighborhood: addr.neighborhood?.trim() || undefined,
        city: addr.city?.trim() || undefined,
        state: addr.state?.trim().toUpperCase() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.isGeocoding.set(false);
          this.addressPreview.set(res);
        },
        error: (err: HttpErrorResponse) => {
          this.isGeocoding.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.errorMessage.set(problem?.detail || 'Não foi possível resolver o endereço informado.');
        },
      });
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const val = this.registerForm.getRawValue();

    const payload: UserRequest = {
      name: val.name!,
      email: val.email!,
      password: val.password!,
      phone: val.phone!,
      cpf: val.cpf || undefined,
      role: this.selectedRole(),
    };

    const hasCep = Boolean(val.address?.cep?.trim());
    const hasFull = Boolean(val.address?.street?.trim() && val.address?.city?.trim() && val.address?.state?.trim());
    if (val.address?.number?.trim() && (hasCep || hasFull)) {
      payload.address = {
        cep: val.address.cep?.trim() || undefined,
        number: val.address.number.trim(),
        complement: val.address.complement?.trim() || undefined,
        street: val.address.street?.trim() || undefined,
        neighborhood: val.address.neighborhood?.trim() || undefined,
        city: val.address.city?.trim() || undefined,
        state: val.address.state?.trim().toUpperCase() || undefined,
      };
    }

    this.authService.register(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.successMessage.set('Cadastro realizado com sucesso! Conectando...');
        this.authService.login({ email: payload.email, password: payload.password }).subscribe({
          next: () => {
            const target = this.returnUrl();
            if (this.selectedRole() === 'RESTAURANT') {
              this.router.navigate(['/register/restaurant']);
            } else if (target) {
              this.router.navigateByUrl(target);
            } else {
              this.router.navigate(['/restaurants']);
            }
          },
          error: () =>
            this.router.navigate(['/login'], {
              queryParams: this.returnUrl() ? { returnUrl: this.returnUrl() } : undefined,
            }),
        });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        const problem = err.error as ProblemDetail | undefined;
        let detail = problem?.detail || 'Erro ao realizar cadastro.';
        if (problem?.invalidParameters) {
          const params = Object.values(problem.invalidParameters).join(' ');
          detail = `${detail} ${params}`;
        }
        this.errorMessage.set(detail);
      },
    });
  }
}
