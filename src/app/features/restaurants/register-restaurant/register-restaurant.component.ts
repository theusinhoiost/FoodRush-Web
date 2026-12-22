import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AddressService } from '../../../core/services/address.service';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import {
  AddressResponse,
  ProblemDetail,
  RestaurantRequest,
  getFormattedAddress,
  getGoogleMapsUrl,
  getOpenStreetMapUrl,
} from '../../../core/models';
import { NgIcon } from '@ng-icons/core';
import { formatTwoDecimalsInput } from '../../../core/utils/currency';

@Component({
  selector: 'app-register-restaurant',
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
  templateUrl: './register-restaurant.component.html',
})
export class RegisterRestaurantComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  protected readonly authService = inject(AuthService);
  private readonly restaurantService = inject(RestaurantService);
  private readonly addressService = inject(AddressService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly formatAddress = getFormattedAddress;
  protected readonly googleMapsUrl = getGoogleMapsUrl;
  protected readonly openStreetMapUrl = getOpenStreetMapUrl;

  protected readonly isLoading = signal(false);
  protected readonly isGeocoding = signal(false);
  protected readonly selectedImageFile = signal<File | null>(null);
  protected readonly selectedImagePreviewUrl = signal<string | null>(null);
  protected readonly selectedBannerFile = signal<File | null>(null);
  protected readonly selectedBannerPreviewUrl = signal<string | null>(null);
  protected readonly addressPreview = signal<AddressResponse | null>(null);
  protected readonly useFullAddress = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly referralApplied = signal(false);

  protected readonly isAdmin = computed(() => {
    return this.authService.currentUser()?.role === 'ADMIN';
  });

  protected readonly restaurantForm = this.fb.group({
    ownerId: ['', [Validators.required]],
    tradeName: ['', [Validators.required, Validators.maxLength(120)]],
    cnpj: ['', [Validators.required]],
    phone: ['', [Validators.required]],
    baseDeliveryFee: ['6.90' as string | number, [Validators.required, Validators.min(0)]],
    feePerKm: ['1.50' as string | number, [Validators.min(0)]],
    maxDeliveryRadiusKm: [10 as number | null, [Validators.min(0.5)]],
    minOrderValue: ['0.00' as string | number, [Validators.min(0)]],
    referralCode: [''],
    address: this.fb.group({
      cep: [''],
      number: ['', [Validators.required]],
      complement: [''],
      street: [''],
      neighborhood: [''],
      city: [''],
      state: [''],
    }),
  });

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.id) {
      this.restaurantForm.patchValue({ ownerId: user.id });
    }
    const queryRef = this.route.snapshot.queryParamMap.get('ref');
    let storedRef: string | null = null;
    if (typeof window !== 'undefined') {
      try {
        storedRef = window.localStorage.getItem('foodrush_ref_code');
      } catch {
        storedRef = null;
      }
    }
    const refCode = (queryRef || storedRef || '').trim().toUpperCase();
    if (refCode) {
      this.restaurantForm.patchValue({ referralCode: refCode });
      this.referralApplied.set(true);
    }
  }

  onFormatMoneyBlur(controlName: 'baseDeliveryFee' | 'feePerKm' | 'minOrderValue', event: Event): void {
    const formatted = formatTwoDecimalsInput(event);
    if (formatted !== null) {
      this.restaurantForm.get(controlName)?.setValue(formatted, { emitEvent: false });
    }
  }

  toggleAddressMode(): void {
    this.useFullAddress.update((v) => !v);
    this.errorMessage.set(null);
  }

  onPreviewGeocode(): void {
    const addr = this.restaurantForm.get('address')?.getRawValue();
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

  ngOnDestroy(): void {
    this.revokeObjectUrl(this.selectedImagePreviewUrl());
    this.revokeObjectUrl(this.selectedBannerPreviewUrl());
  }

  private revokeObjectUrl(url: string | null): void {
    if (url && typeof URL !== 'undefined') {
      URL.revokeObjectURL(url);
    }
  }

  onSelectRestaurantImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.revokeObjectUrl(this.selectedImagePreviewUrl());
    this.selectedImageFile.set(file);
    this.selectedImagePreviewUrl.set(file && typeof URL !== 'undefined' ? URL.createObjectURL(file) : null);
  }

  onClearRestaurantImage(input?: HTMLInputElement): void {
    this.revokeObjectUrl(this.selectedImagePreviewUrl());
    this.selectedImageFile.set(null);
    this.selectedImagePreviewUrl.set(null);
    if (input) input.value = '';
  }

  onSelectRestaurantBanner(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.revokeObjectUrl(this.selectedBannerPreviewUrl());
    this.selectedBannerFile.set(file);
    this.selectedBannerPreviewUrl.set(file && typeof URL !== 'undefined' ? URL.createObjectURL(file) : null);
  }

  onClearRestaurantBanner(input?: HTMLInputElement): void {
    this.revokeObjectUrl(this.selectedBannerPreviewUrl());
    this.selectedBannerFile.set(null);
    this.selectedBannerPreviewUrl.set(null);
    if (input) input.value = '';
  }

  onSubmit(): void {
    const user = this.authService.currentUser();
    if (!this.restaurantForm.get('ownerId')?.value && user?.id) {
      this.restaurantForm.patchValue({ ownerId: user.id });
    }

    if (this.restaurantForm.invalid) {
      this.restaurantForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const val = this.restaurantForm.getRawValue();
    const ownerId = val.ownerId?.trim() || user?.id;

    if (!ownerId) {
      this.errorMessage.set('Usuário não autenticado para definir o proprietário.');
      this.isLoading.set(false);
      return;
    }

    const hasCep = Boolean(val.address?.cep?.trim());
    const hasFull = Boolean(val.address?.street?.trim() && val.address?.city?.trim() && val.address?.state?.trim());
    if (!hasCep && !hasFull) {
      this.errorMessage.set('Informe um CEP válido ou preencha rua, cidade e UF.');
      this.isLoading.set(false);
      return;
    }

    const payload: RestaurantRequest = {
      ownerId,
      tradeName: val.tradeName!,
      cnpj: val.cnpj!,
      phone: val.phone!,
      baseDeliveryFee: Number(val.baseDeliveryFee),
      feePerKm: val.feePerKm != null ? Number(val.feePerKm) : 1.5,
      maxDeliveryRadiusKm:
        val.maxDeliveryRadiusKm != null && String(val.maxDeliveryRadiusKm).trim() !== ''
          ? Number(val.maxDeliveryRadiusKm)
          : null,
      minOrderValue: val.minOrderValue != null ? Number(val.minOrderValue) : 0,
      referralCode: val.referralCode?.trim() ? val.referralCode.trim().toUpperCase() : undefined,
      address: {
        cep: val.address?.cep?.trim() || undefined,
        number: val.address!.number!.trim(),
        complement: val.address?.complement?.trim() || undefined,
        street: val.address?.street?.trim() || undefined,
        neighborhood: val.address?.neighborhood?.trim() || undefined,
        city: val.address?.city?.trim() || undefined,
        state: val.address?.state?.trim().toUpperCase() || undefined,
      },
    };

    this.restaurantService.create(payload).subscribe({
      next: (created) => {
        const imgFile = this.selectedImageFile();
        const bannerFile = this.selectedBannerFile();
        const finishSuccess = () => {
          this.isLoading.set(false);
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.removeItem('foodrush_ref_code');
            } catch {
              // ignore
            }
          }
          this.successMessage.set(`Restaurante "${created.tradeName}" cadastrado com sucesso!`);
          setTimeout(() => {
            this.router.navigate(['/restaurants']);
          }, 1500);
        };

        const uploads: Observable<unknown>[] = [];
        if (imgFile) {
          uploads.push(this.restaurantService.uploadImage(created.id, imgFile).pipe(catchError(() => of(null))));
        }
        if (bannerFile) {
          uploads.push(this.restaurantService.uploadBanner(created.id, bannerFile).pipe(catchError(() => of(null))));
        }

        if (uploads.length > 0) {
          forkJoin(uploads).subscribe({
            next: () => finishSuccess(),
            error: () => finishSuccess(),
          });
        } else {
          finishSuccess();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        const problem = err.error as ProblemDetail | undefined;
        let detail = problem?.detail || 'Erro ao cadastrar restaurante.';
        if (problem?.invalidParameters) {
          const params = Object.values(problem.invalidParameters).join(' ');
          detail = `${detail} ${params}`;
        }
        this.errorMessage.set(detail);
      },
    });
  }
}
