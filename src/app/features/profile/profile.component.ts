import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { AddressService } from '../../core/services/address.service';
import { RestaurantService } from '../../core/services/restaurant.service';
import { PaymentService } from '../../core/services/payment.service';
import {
  AddressRequest,
  USER_ROLE_LABELS,
  UserRole,
  AddressResponse,
  DayOfWeek,
  OperatingHour,
  PlanType,
  ProblemDetail,
  RestaurantBillingResponse,
  RestaurantClosure,
  RestaurantInvoiceResponse,
  RestaurantResponse,
  UserAddressResponse,
  UserPatchRequest,
  UserResponse,
  getFormattedAddress,
  getGoogleMapsUrl,
} from '../../core/models';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { NgIcon } from '@ng-icons/core';
import { CourierTeamCardComponent } from '../courier/team-card/courier-team-card.component';
import {
  MediaActionModalComponent,
  MediaModalMode,
  MediaModalShape,
} from '../../shared/media-action-modal/media-action-modal.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { SkeletonCardsComponent } from '../../shared/skeleton/skeleton-cards.component';
import { AddressMapComponent } from '../../shared/address-map/address-map.component';

interface ProfileMediaModalState {
  target: 'avatar' | 'logo' | 'banner';
  mode: MediaModalMode;
  shape: MediaModalShape;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string | null;
  file?: File;
  fileMeta?: string;
}

@Component({
  selector: 'app-profile',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    HlmCardImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
    MediaActionModalComponent,
    CourierTeamCardComponent,
    SpinnerComponent,
    SkeletonCardsComponent,
    AddressMapComponent,
  ],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly addressService = inject(AddressService);
  private readonly restaurantService = inject(RestaurantService);
  private readonly paymentService = inject(PaymentService);

  protected readonly isAdmin = computed(() => {
    return this.authService.currentUser()?.role === 'ADMIN';
  });

  protected readonly isRestaurantOwner = computed(() => {
    return this.authService.currentUser()?.role === 'RESTAURANT';
  });

  protected readonly canManageRestaurant = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'RESTAURANT' || role === 'ADMIN';
  });

  /** Restaurante usa duas colunas em telas grandes; cliente e entregador têm poucos cards. */
  protected readonly pageClass = computed(() => {
    if (this.isAdmin()) return 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start';
    return this.canManageRestaurant() ? 'max-w-2xl mx-auto lg:max-w-none' : 'max-w-2xl mx-auto';
  });

  protected readonly contentClass = computed(() => {
    if (this.isAdmin()) return 'lg:col-span-5 space-y-6';
    return this.canManageRestaurant() ? 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-start' : 'w-full space-y-6';
  });

  protected readonly myRestaurant = signal<RestaurantResponse | null>(null);
  protected readonly isLoadingRestaurant = signal(false);
  protected readonly restaurantError = signal(false);
  protected readonly myRestaurantBilling = signal<RestaurantBillingResponse | null>(null);
  protected readonly isGeneratingInvoice = signal(false);
  protected readonly isChangingPlan = signal(false);
  protected readonly activePixInvoice = signal<RestaurantInvoiceResponse | null>(null);
  protected readonly billingFeedback = signal<string | null>(null);
  protected readonly allowQuickConnect = signal(false);
  protected readonly isConnectingMp = signal(false);
  protected readonly isUploadingRestaurantPhoto = signal(false);
  protected readonly isUploadingRestaurantBanner = signal(false);
  protected readonly storeMediaFeedback = signal<string | null>(null);
  protected readonly mpFeedback = signal<string | null>(null);

  // Operating Hours & Scheduled Closures State
  protected readonly dayLabels: Record<DayOfWeek, string> = {
    MONDAY: 'Segunda-feira',
    TUESDAY: 'Terça-feira',
    WEDNESDAY: 'Quarta-feira',
    THURSDAY: 'Quinta-feira',
    FRIDAY: 'Sexta-feira',
    SATURDAY: 'Sábado',
    SUNDAY: 'Domingo',
  };
  protected readonly autoScheduleEnabled = signal(false);
  protected readonly scheduleEffectivelyOpen = signal<boolean | null>(null);
  protected readonly scheduleClosedReason = signal<string | null>(null);
  protected readonly operatingHours = signal<OperatingHour[]>([
    { dayOfWeek: 'MONDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'TUESDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'WEDNESDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'THURSDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'FRIDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'SATURDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
    { dayOfWeek: 'SUNDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
  ]);
  protected readonly closures = signal<RestaurantClosure[]>([]);
  protected readonly isSavingSchedule = signal(false);
  protected readonly isSavingClosure = signal(false);
  protected readonly scheduleFeedback = signal<string | null>(null);
  protected readonly scheduleError = signal<string | null>(null);
  protected newClosureStartDate = '';
  protected newClosureEndDate = '';
  protected newClosureReason = '';

  protected readonly mediaModal = signal<ProfileMediaModalState | null>(null);
  protected readonly isMediaModalLoading = computed(
    () => this.isUploadingAvatar() || this.isUploadingRestaurantPhoto() || this.isUploadingRestaurantBanner()
  );

  protected readonly formatAddress = getFormattedAddress;
  protected readonly googleMapsUrl = getGoogleMapsUrl;

  protected roleLabel(role?: UserRole): string {
    return role ? USER_ROLE_LABELS[role] : '';
  }

  protected readonly rightPanelTab = signal<'USERS' | 'ADDRESSES'>('USERS');
  protected readonly users = signal<UserResponse[]>([]);
  protected readonly addresses = signal<AddressResponse[]>([]);
  protected readonly mySavedAddresses = signal<UserAddressResponse[]>([]);
  protected readonly isLoadingSavedAddresses = signal(false);
  protected readonly showAddAddressForm = signal(false);
  protected readonly isSavingNewAddress = signal(false);
  protected readonly savedAddressesFeedback = signal<string | null>(null);
  protected newAddrLabel = 'Casa';
  protected newAddrCep = '';
  protected newAddrStreet = '';
  protected newAddrNumber = '';
  protected newAddrComplement = '';
  protected newAddrNeighborhood = '';
  protected newAddrCity = '';
  protected newAddrState = '';
  protected newAddrIsDefault = false;
  protected readonly isSaving = signal(false);
  protected readonly isUploadingAvatar = signal(false);
  protected readonly saveMessage = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);

  protected readonly isPreviewingProfileAddress = signal(false);
  protected readonly profileAddressPreview = signal<AddressResponse | null>(null);
  protected readonly profileAddressError = signal<string | null>(null);
  protected readonly useFullProfileAddress = signal(false);

  protected readonly isAddressActionLoading = signal(false);
  protected readonly addressError = signal<string | null>(null);
  protected readonly highlightedAddress = signal<AddressResponse | null>(null);
  protected readonly highlightedAddressTitle = signal<string>('Preview do Endereço');
  protected searchAddressId = '';

  protected readonly profileForm = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required]],
    address: this.fb.group({
      cep: [''],
      number: [''],
      complement: [''],
      street: [''],
      neighborhood: [''],
      city: [''],
      state: [''],
    }),
  });

  protected readonly standaloneAddressForm = this.fb.group({
    cep: ['', [Validators.required]],
    number: ['', [Validators.required]],
    complement: [''],
  });

  ngOnInit(): void {
    const current = this.authService.currentUser();
    if (current) {
      this.profileForm.patchValue({
        name: current.name,
        email: current.email,
        phone: current.phone,
        address: {
          cep: current.address?.cep ?? '',
          number: current.address?.number ?? '',
          complement: current.address?.complement ?? '',
          street: current.address?.street ?? '',
          neighborhood: current.address?.neighborhood ?? '',
          city: current.address?.city ?? '',
          state: current.address?.state ?? '',
        },
      });
    }

    if (this.authService.isAuthenticated()) {
      this.userService.getProfile().subscribe({
        next: (freshProfile) => {
          this.authService.setCurrentUser(freshProfile);
          this.profileForm.patchValue({
            name: freshProfile.name,
            email: freshProfile.email,
            phone: freshProfile.phone,
            address: {
              cep: freshProfile.address?.cep ?? '',
              number: freshProfile.address?.number ?? '',
              complement: freshProfile.address?.complement ?? '',
              street: freshProfile.address?.street ?? '',
              neighborhood: freshProfile.address?.neighborhood ?? '',
              city: freshProfile.address?.city ?? '',
              state: freshProfile.address?.state ?? '',
            },
          });
        },
      });
    }

    if (this.authService.isAuthenticated()) {
      this.loadMySavedAddresses();
    }

    if (this.authService.isAuthenticated() && this.isAdmin()) {
      this.loadUsers();
      this.loadAddresses();
    }

    if (this.authService.isAuthenticated() && this.canManageRestaurant()) {
      this.loadMyRestaurant();
      this.handleMpOAuthCallbackIfPresent();
      this.paymentService.getPaymentConfig().subscribe({
        next: (cfg) => this.allowQuickConnect.set(Boolean(cfg?.allowQuickConnect)),
        error: () => this.allowQuickConnect.set(false),
      });
    }
  }

  ngOnDestroy(): void {
    this.closeMediaModal();
  }

  private revokeObjectUrl(url: string | null | undefined): void {
    if (url && url.startsWith('blob:') && typeof URL !== 'undefined') {
      URL.revokeObjectURL(url);
    }
  }

  private formatFileMeta(file: File): string {
    const sizeKb = file.size / 1024;
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${Math.round(sizeKb)} KB`;
    return `${file.name} • ${sizeLabel}`;
  }

  closeMediaModal(): void {
    const current = this.mediaModal();
    if (current?.mode === 'preview') {
      this.revokeObjectUrl(current.imageUrl);
    }
    this.mediaModal.set(null);
  }

  onConfirmMediaModal(): void {
    const modal = this.mediaModal();
    if (!modal) return;

    if (modal.target === 'avatar') {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadAvatar(modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteAvatar();
      }
    } else if (modal.target === 'logo') {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadMyRestaurantImage(modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteMyRestaurantImage();
      }
    } else if (modal.target === 'banner') {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadMyRestaurantBanner(modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteMyRestaurantBanner();
      }
    }
  }

  private mergeRestaurantPreservingMedia(updated: RestaurantResponse): void {
    this.myRestaurant.update((curr) => ({
      ...updated,
      imageUrl: updated.imageUrl ?? curr?.imageUrl ?? null,
      bannerUrl: updated.bannerUrl ?? curr?.bannerUrl ?? null,
    }));
  }

  private handleMpOAuthCallbackIfPresent(): void {
    const code = this.route.snapshot.queryParamMap.get('code');
    const state = this.route.snapshot.queryParamMap.get('state');
    if (!code || !state) return;

    this.isConnectingMp.set(true);
    this.mpFeedback.set('Finalizando conexão com o Mercado Pago...');
    this.paymentService.connectMpAccount(state, code).subscribe({
      next: (updated) => {
        this.mergeRestaurantPreservingMedia(updated);
        this.isConnectingMp.set(false);
        this.mpFeedback.set(
          `Conta Mercado Pago (${updated.mpCollectorId || 'OAuth'}) conectada com sucesso para split automático!`
        );
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        setTimeout(() => this.mpFeedback.set(null), 6000);
      },
      error: (err: HttpErrorResponse) => {
        this.isConnectingMp.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.mpFeedback.set(problem?.detail || 'Não foi possível concluir a conexão OAuth com o Mercado Pago.');
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      },
    });
  }

  loadMySavedAddresses(): void {
    this.isLoadingSavedAddresses.set(this.mySavedAddresses().length === 0);
    this.addressService.getMyAddresses().subscribe({
      next: (list) => {
        this.mySavedAddresses.set(list ?? []);
        this.isLoadingSavedAddresses.set(false);
      },
      error: () => this.isLoadingSavedAddresses.set(false),
    });
  }

  onAddSavedAddress(): void {
    if (!this.newAddrNumber.trim()) {
      this.savedAddressesFeedback.set('Informe o número do endereço.');
      return;
    }
    this.isSavingNewAddress.set(true);
    this.savedAddressesFeedback.set(null);

    this.addressService
      .addMyAddress({
        label: this.newAddrLabel.trim() || 'Casa',
        cep: this.newAddrCep.replace(/\D/g, '') || undefined,
        street: this.newAddrStreet.trim() || undefined,
        number: this.newAddrNumber.trim(),
        complement: this.newAddrComplement.trim() || undefined,
        neighborhood: this.newAddrNeighborhood.trim() || undefined,
        city: this.newAddrCity.trim() || undefined,
        state: this.newAddrState.trim().toUpperCase() || undefined,
        isDefault: this.newAddrIsDefault,
      })
      .subscribe({
        next: () => {
          this.isSavingNewAddress.set(false);
          this.showAddAddressForm.set(false);
          this.newAddrLabel = 'Casa';
          this.newAddrCep = '';
          this.newAddrStreet = '';
          this.newAddrNumber = '';
          this.newAddrComplement = '';
          this.newAddrNeighborhood = '';
          this.newAddrCity = '';
          this.newAddrState = '';
          this.newAddrIsDefault = false;
          this.savedAddressesFeedback.set('Novo endereço salvo com sucesso!');
          this.loadMySavedAddresses();
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingNewAddress.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.savedAddressesFeedback.set(problem?.detail || 'Erro ao salvar novo endereço.');
        },
      });
  }

  onSetDefaultAddress(addressId: string): void {
    this.addressService.setDefaultAddress(addressId).subscribe({
      next: () => {
        this.savedAddressesFeedback.set('Endereço padrão atualizado!');
        this.loadMySavedAddresses();
      },
      error: () => {
        this.savedAddressesFeedback.set('Erro ao definir endereço padrão.');
      },
    });
  }

  onDeleteSavedAddress(addressId: string): void {
    this.addressService.deleteMyAddress(addressId).subscribe({
      next: () => {
        this.savedAddressesFeedback.set('Endereço removido.');
        this.loadMySavedAddresses();
      },
      error: () => {
        this.savedAddressesFeedback.set('Erro ao remover endereço.');
      },
    });
  }

  loadMyRestaurant(): void {
    const user = this.authService.currentUser();
    if (!user?.id) return;
    this.isLoadingRestaurant.set(true);
    this.restaurantError.set(false);
    this.restaurantService.findAll().subscribe({
      next: (list) => {
        this.isLoadingRestaurant.set(false);
        const found = list.find((r) => r.ownerId === user.id);
        if (found) {
          this.myRestaurant.set(found);
          this.loadRestaurantSchedule(found.id);
          this.loadRestaurantBilling(found.id);
        } else if (this.isAdmin() && list.length > 0) {
          this.myRestaurant.set(list[0]);
          this.loadRestaurantSchedule(list[0].id);
          this.loadRestaurantBilling(list[0].id);
        }
      },
      error: () => {
        this.isLoadingRestaurant.set(false);
        this.restaurantError.set(true);
      },
    });
  }

  loadRestaurantBilling(restaurantId: string): void {
    this.restaurantService.getBilling(restaurantId).subscribe({
      next: (res) => {
        this.myRestaurantBilling.set(res);
      },
      error: () => {},
    });
  }

  onGenerateMonthlyPix(): void {
    const rest = this.myRestaurant();
    if (!rest?.id) return;
    this.isGeneratingInvoice.set(true);
    this.billingFeedback.set(null);

    this.restaurantService.generateMonthlyPixInvoice(rest.id).subscribe({
      next: (invoice) => {
        this.isGeneratingInvoice.set(false);
        this.activePixInvoice.set(invoice);
        this.billingFeedback.set(
          'Pix da mensalidade gerado! Assim que o pagamento for confirmado pelo Mercado Pago, seus 30 dias serão ativados automaticamente.'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.isGeneratingInvoice.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.billingFeedback.set(problem?.detail || 'Não foi possível gerar o Pix da mensalidade.');
      },
    });
  }

  copyInvoicePix(qrCode: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(qrCode);
      this.billingFeedback.set('Código Pix Copia e Cola copiado para a área de transferência!');
    }
  }

  onChangePlan(planType: PlanType): void {
    const rest = this.myRestaurant();
    if (!rest?.id || this.isChangingPlan()) return;
    this.isChangingPlan.set(true);
    this.billingFeedback.set(null);

    this.restaurantService.changePlan(rest.id, planType).subscribe({
      next: (updated) => {
        this.isChangingPlan.set(false);
        this.myRestaurantBilling.set(updated);
        if (updated.pendingPlanType && updated.pendingPlanType !== updated.planType) {
          this.billingFeedback.set(
            `Downgrade para ${this.planLabel(updated.pendingPlanType)} agendado para o próximo ciclo de renovação.`
          );
        } else {
          this.billingFeedback.set(
            `Plano alterado para ${this.planLabel(updated.planType ?? planType)} com sucesso!`
          );
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isChangingPlan.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.billingFeedback.set(problem?.detail || 'Não foi possível alterar o plano.');
      },
    });
  }

  planLabel(plan?: PlanType | null): string {
    if (plan === 'PRO') return 'Pro';
    if (plan === 'SCALE') return 'Scale';
    return 'Comissão';
  }

  proProgressPercent(billing: RestaurantBillingResponse): number {
    const count = billing.cycleOrderCount ?? 0;
    const limit = billing.includedOrdersPerCycle ?? 200;
    return Math.min(100, Math.round((count / Math.max(limit, 1)) * 100));
  }

  loadRestaurantSchedule(restaurantId: string): void {
    this.restaurantService.getSchedule(restaurantId).subscribe({
      next: (res) => {
        this.autoScheduleEnabled.set(Boolean(res.autoScheduleEnabled));
        this.scheduleEffectivelyOpen.set(Boolean(res.effectivelyOpen));
        this.scheduleClosedReason.set(res.closedReason ?? null);
        if (res.hours && res.hours.length > 0) {
          this.operatingHours.set(
            res.hours.map((h) => ({
              ...h,
              openTime: (h.openTime || '11:00').slice(0, 5),
              closeTime: (h.closeTime || '23:00').slice(0, 5),
            }))
          );
        }
        this.closures.set(res.closures ?? []);
      },
    });
  }

  updateOperatingHour(
    day: DayOfWeek,
    patch: Partial<Pick<OperatingHour, 'enabled' | 'openTime' | 'closeTime'>>
  ): void {
    this.operatingHours.update((list) =>
      list.map((h) => (h.dayOfWeek === day ? { ...h, ...patch } : h))
    );
  }

  applyFirstDayHoursToAllEnabled(): void {
    const firstEnabled = this.operatingHours().find((h) => h.enabled) ?? this.operatingHours()[0];
    if (!firstEnabled) return;
    this.operatingHours.update((list) =>
      list.map((h) =>
        h.enabled
          ? { ...h, openTime: firstEnabled.openTime, closeTime: firstEnabled.closeTime }
          : h
      )
    );
  }

  onSaveSchedule(): void {
    const rest = this.myRestaurant();
    if (!rest?.id) return;

    this.isSavingSchedule.set(true);
    this.scheduleFeedback.set(null);
    this.scheduleError.set(null);

    this.restaurantService
      .updateSchedule(rest.id, {
        autoScheduleEnabled: this.autoScheduleEnabled(),
        hours: this.operatingHours(),
      })
      .subscribe({
        next: (res) => {
          this.isSavingSchedule.set(false);
          this.autoScheduleEnabled.set(Boolean(res.autoScheduleEnabled));
          this.scheduleEffectivelyOpen.set(Boolean(res.effectivelyOpen));
          this.scheduleClosedReason.set(res.closedReason ?? null);
          this.closures.set(res.closures ?? []);
          this.scheduleFeedback.set('Horários de funcionamento salvos com sucesso!');
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingSchedule.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.scheduleError.set(problem?.detail || 'Não foi possível salvar os horários.');
        },
      });
  }

  onAddClosure(): void {
    const rest = this.myRestaurant();
    if (!rest?.id) return;

    if (!this.newClosureStartDate || !this.newClosureEndDate) {
      this.scheduleError.set('Informe a data inicial e a data final do fechamento.');
      return;
    }
    if (this.newClosureEndDate < this.newClosureStartDate) {
      this.scheduleError.set('A data final não pode ser anterior à data inicial.');
      return;
    }

    this.isSavingClosure.set(true);
    this.scheduleFeedback.set(null);
    this.scheduleError.set(null);

    this.restaurantService
      .addClosure(rest.id, {
        startDate: this.newClosureStartDate,
        endDate: this.newClosureEndDate,
        reason: this.newClosureReason.trim() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.isSavingClosure.set(false);
          this.closures.update((list) =>
            [...list, created].sort((a, b) => a.startDate.localeCompare(b.startDate))
          );
          this.newClosureStartDate = '';
          this.newClosureEndDate = '';
          this.newClosureReason = '';
          this.scheduleFeedback.set('Período de fechamento programado adicionado com sucesso!');
          this.loadRestaurantSchedule(rest.id);
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingClosure.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.scheduleError.set(problem?.detail || 'Não foi possível adicionar o fechamento.');
        },
      });
  }

  onDeleteClosure(closureId: string): void {
    const rest = this.myRestaurant();
    if (!rest?.id) return;

    this.restaurantService.deleteClosure(rest.id, closureId).subscribe({
      next: () => {
        this.closures.update((list) => list.filter((c) => c.id !== closureId));
        this.scheduleFeedback.set('Período de fechamento removido.');
        this.loadRestaurantSchedule(rest.id);
      },
      error: (err: HttpErrorResponse) => {
        const problem = err.error as ProblemDetail | undefined;
        this.scheduleError.set(problem?.detail || 'Não foi possível remover o fechamento.');
      },
    });
  }

  formatDateBr(isoDate: string): string {
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  onQuickConnectMp(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;
    this.isConnectingMp.set(true);
    this.paymentService.quickConnectMp(r.id).subscribe({
      next: (updated) => {
        this.mergeRestaurantPreservingMedia(updated);
        this.isConnectingMp.set(false);
        this.mpFeedback.set(`Conta Mercado Pago (${updated.mpCollectorId}) associada com sucesso para repasse automático!`);
        setTimeout(() => this.mpFeedback.set(null), 5000);
      },
      error: () => {
        this.isConnectingMp.set(false);
        this.mpFeedback.set('Erro ao associar conta teste do Mercado Pago.');
        setTimeout(() => this.mpFeedback.set(null), 5000);
      },
    });
  }

  onOfficialConnectMp(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;
    this.paymentService.getConnectAuthorizeUrl(r.id).subscribe({
      next: (res) => {
        if (res?.authorizeUrl) {
          window.location.href = res.authorizeUrl;
        }
      },
      error: () => {
        this.mpFeedback.set('Não foi possível obter URL de autorização do Mercado Pago.');
      },
    });
  }

  onDisconnectMp(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;
    this.isConnectingMp.set(true);
    this.paymentService.disconnectMpAccount(r.id).subscribe({
      next: (updated) => {
        this.mergeRestaurantPreservingMedia(updated);
        this.isConnectingMp.set(false);
        this.mpFeedback.set('Conta Mercado Pago desconectada. Sua loja continua aceitando pagamento na entrega.');
        setTimeout(() => this.mpFeedback.set(null), 5000);
      },
      error: () => {
        this.isConnectingMp.set(false);
      },
    });
  }

  onUploadMyRestaurantImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.closeMediaModal();
    const previewUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : null;
    this.mediaModal.set({
      target: 'logo',
      mode: 'preview',
      shape: 'square',
      title: 'Pré-visualizar Logo da Loja',
      subtitle: this.myRestaurant()?.tradeName || 'Identidade Visual',
      description: 'Confira como ficará a logo antes de salvar.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
    });
    input.value = '';
  }

  private executeUploadMyRestaurantImage(file: File): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.isUploadingRestaurantPhoto.set(true);
    this.storeMediaFeedback.set(null);
    this.restaurantService.uploadImage(r.id, file).subscribe({
      next: (updated) => {
        this.myRestaurant.set(updated);
        this.isUploadingRestaurantPhoto.set(false);
        this.closeMediaModal();
        this.storeMediaFeedback.set('Foto do restaurante atualizada com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantPhoto.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.storeMediaFeedback.set(problem?.detail || 'Erro ao atualizar foto do restaurante.');
      },
    });
  }

  onDeleteMyRestaurantImage(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.mediaModal.set({
      target: 'logo',
      mode: 'delete',
      shape: 'square',
      title: 'Remover Logo da Loja?',
      subtitle: r.tradeName,
      description: 'Esta ação removerá a logo permanentemente do armazenamento.',
      imageUrl: r.imageUrl ?? null,
    });
  }

  private executeDeleteMyRestaurantImage(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.isUploadingRestaurantPhoto.set(true);
    this.storeMediaFeedback.set(null);
    this.restaurantService.deleteImage(r.id).subscribe({
      next: () => {
        this.myRestaurant.update((curr) => (curr ? { ...curr, imageUrl: null } : curr));
        this.isUploadingRestaurantPhoto.set(false);
        this.closeMediaModal();
        this.storeMediaFeedback.set('Foto do restaurante removida.');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantPhoto.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.storeMediaFeedback.set(problem?.detail || 'Erro ao remover foto do restaurante.');
      },
    });
  }

  onUploadMyRestaurantBanner(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.closeMediaModal();
    const previewUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : null;
    this.mediaModal.set({
      target: 'banner',
      mode: 'preview',
      shape: 'banner',
      title: 'Pré-visualizar Banner da Loja',
      subtitle: this.myRestaurant()?.tradeName || 'Capa do Cardápio',
      description: 'Confira o enquadramento do banner antes de salvar.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
    });
    input.value = '';
  }

  private executeUploadMyRestaurantBanner(file: File): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.isUploadingRestaurantBanner.set(true);
    this.storeMediaFeedback.set(null);
    this.restaurantService.uploadBanner(r.id, file).subscribe({
      next: (updated) => {
        this.myRestaurant.set(updated);
        this.isUploadingRestaurantBanner.set(false);
        this.closeMediaModal();
        this.storeMediaFeedback.set('Banner do restaurante atualizado com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantBanner.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.storeMediaFeedback.set(problem?.detail || 'Erro ao atualizar banner do restaurante.');
      },
    });
  }

  onDeleteMyRestaurantBanner(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.mediaModal.set({
      target: 'banner',
      mode: 'delete',
      shape: 'banner',
      title: 'Remover Banner da Loja?',
      subtitle: r.tradeName,
      description: 'Esta ação removerá o banner permanentemente e voltará ao fundo padrão.',
      imageUrl: r.bannerUrl ?? null,
    });
  }

  private executeDeleteMyRestaurantBanner(): void {
    const r = this.myRestaurant();
    if (!r?.id) return;

    this.isUploadingRestaurantBanner.set(true);
    this.storeMediaFeedback.set(null);
    this.restaurantService.deleteBanner(r.id).subscribe({
      next: () => {
        this.myRestaurant.update((curr) => (curr ? { ...curr, bannerUrl: null } : curr));
        this.isUploadingRestaurantBanner.set(false);
        this.closeMediaModal();
        this.storeMediaFeedback.set('Banner do restaurante removido.');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantBanner.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.storeMediaFeedback.set(problem?.detail || 'Erro ao remover banner do restaurante.');
      },
    });
  }

  switchToAddressesTab(): void {
    if (!this.isAdmin()) return;
    this.rightPanelTab.set('ADDRESSES');
    if (this.addresses().length === 0) {
      this.loadAddresses();
    }
  }

  loadUsers(): void {
    if (!this.isAdmin()) return;
    this.userService.findAll().subscribe({
      next: (list) => {
        this.users.set(list);
      },
    });
  }

  loadAddresses(): void {
    if (!this.isAdmin()) return;
    this.addressError.set(null);
    this.addressService.findAll().subscribe({
      next: (list) => {
        this.addresses.set(list);
      },
      error: () => {
        this.addressError.set('Não foi possível carregar a lista de endereços.');
      },
    });
  }

  /** Endereço do formulário, ou `null` se estiver incompleto. */
  private profileAddressPayload(): AddressRequest | null {
    const addr = this.profileForm.getRawValue().address;
    const digits = (cep?: string | null) => (cep ?? '').replace(/\D/g, '');
    const cep = addr.cep?.trim() || undefined;
    // Com o CEP trocado no modo "só CEP", a rua e a cidade ocultas ainda são as do endereço antigo
    const sameCep = digits(cep) === digits(this.authService.currentUser()?.address?.cep);
    const useDetails = this.useFullProfileAddress() || sameCep;
    const detail = (value?: string | null) => (useDetails && value?.trim()) || undefined;

    const address: AddressRequest = {
      cep,
      number: addr.number?.trim() ?? '',
      complement: addr.complement?.trim() || undefined,
      street: detail(addr.street),
      neighborhood: detail(addr.neighborhood),
      city: detail(addr.city),
      state: detail(addr.state)?.toUpperCase(),
    };
    const isComplete = cep || (address.street && address.city && address.state);
    return address.number && isComplete ? address : null;
  }

  onPreviewProfileAddress(): void {
    this.profileAddressPreview.set(null);
    this.profileAddressError.set(null);
    const address = this.profileAddressPayload();
    if (!address) {
      this.profileAddressError.set(
        this.useFullProfileAddress()
          ? 'Preencha o número e o CEP, ou o número com rua, cidade e UF, para ver no mapa.'
          : 'Preencha o CEP e o número para ver no mapa.'
      );
      return;
    }

    this.isPreviewingProfileAddress.set(true);
    this.addressService
      .geocodePreview(address)
      .subscribe({
        next: (res) => {
          this.isPreviewingProfileAddress.set(false);
          this.profileAddressPreview.set(res);
        },
        error: (err: HttpErrorResponse) => {
          this.isPreviewingProfileAddress.set(false);
          this.profileAddressError.set(
            (err.error as ProblemDetail | undefined)?.detail ||
              'Não foi possível localizar o endereço. Confira os dados e tente novamente.'
          );
        },
      });
  }

  onStandaloneGeocodePreview(): void {
    if (this.standaloneAddressForm.invalid) return;
    const val = this.standaloneAddressForm.getRawValue();
    this.isAddressActionLoading.set(true);
    this.addressError.set(null);

    this.addressService
      .geocodePreview({
        cep: val.cep!.trim(),
        number: val.number!.trim(),
        complement: val.complement?.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.isAddressActionLoading.set(false);
          this.highlightedAddressTitle.set('Preview sem Salvar (POST /api/v1/addresses/geocode)');
          this.highlightedAddress.set(res);
        },
        error: (err: HttpErrorResponse) => {
          this.isAddressActionLoading.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.addressError.set(problem?.detail || 'Erro ao consultar preview de geocoding.');
        },
      });
  }

  onCreateStandaloneAddress(): void {
    if (this.standaloneAddressForm.invalid) return;
    const val = this.standaloneAddressForm.getRawValue();
    this.isAddressActionLoading.set(true);
    this.addressError.set(null);

    this.addressService
      .create({
        cep: val.cep!.trim(),
        number: val.number!.trim(),
        complement: val.complement?.trim() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.isAddressActionLoading.set(false);
          this.highlightedAddressTitle.set('Endereço Persistido com Sucesso (POST /api/v1/addresses)');
          this.highlightedAddress.set(created);
          this.addresses.update((list) => [created, ...list]);
        },
        error: (err: HttpErrorResponse) => {
          this.isAddressActionLoading.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.addressError.set(problem?.detail || 'Erro ao salvar endereço.');
        },
      });
  }

  onFindAddressById(): void {
    const id = this.searchAddressId.trim();
    if (!id) return;
    this.addressError.set(null);

    this.addressService.findById(id).subscribe({
      next: (found) => {
        this.highlightedAddressTitle.set('Endereço Encontrado por UUID (GET /api/v1/addresses/{id})');
        this.highlightedAddress.set(found);
      },
      error: (err: HttpErrorResponse) => {
        const problem = err.error as ProblemDetail | undefined;
        this.addressError.set(problem?.detail || 'Endereço não encontrado para o UUID informado.');
      },
    });
  }

  onUpdateProfile(): void {
    const current = this.authService.currentUser();
    if (!current?.id) return;

    this.isSaving.set(true);
    this.saveMessage.set(null);
    this.saveError.set(null);

    const val = this.profileForm.getRawValue();
    const payload: UserPatchRequest = {
      name: val.name || undefined,
      phone: val.phone || undefined,
    };

    const address = this.profileAddressPayload();
    if (address) {
      payload.address = address;
    }

    this.userService.updateProfile(payload).subscribe({
      next: (updated) => {
        this.isSaving.set(false);
        this.authService.setCurrentUser(updated);
        this.saveMessage.set('Perfil atualizado com sucesso!');
        if (this.isAdmin()) {
          this.loadUsers();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.saveError.set(problem?.detail || 'Não foi possível salvar o perfil. Tente novamente.');
      },
    });
  }

  onToggleUserActive(user: UserResponse): void {
    if (!this.isAdmin()) return;
    this.userService.toggleActive(user.id).subscribe({
      next: (updated) => {
        this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      },
    });
  }

  onUploadAvatar(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.closeMediaModal();
    const previewUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : null;
    this.mediaModal.set({
      target: 'avatar',
      mode: 'preview',
      shape: 'square',
      title: 'Pré-visualizar Foto de Perfil',
      subtitle: this.authService.currentUser()?.name || 'Seu Avatar',
      description: 'Confira como ficará sua foto de perfil antes de salvar.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
    });
    input.value = '';
  }

  private executeUploadAvatar(file: File): void {
    this.isUploadingAvatar.set(true);
    this.saveMessage.set(null);

    this.userService.uploadAvatar(file).subscribe({
      next: (updated) => {
        this.isUploadingAvatar.set(false);
        this.authService.setCurrentUser(updated);
        this.closeMediaModal();
        this.saveMessage.set('Foto de perfil atualizada com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingAvatar.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.saveMessage.set(problem?.detail || 'Erro ao enviar foto de perfil.');
      },
    });
  }

  onDeleteAvatar(): void {
    const current = this.authService.currentUser();
    if (!current) return;

    this.mediaModal.set({
      target: 'avatar',
      mode: 'delete',
      shape: 'square',
      title: 'Remover Foto de Perfil?',
      subtitle: current.name,
      description: 'Esta ação removerá sua foto de perfil permanentemente.',
      imageUrl: current.imageUrl ?? null,
    });
  }

  private executeDeleteAvatar(): void {
    const current = this.authService.currentUser();
    if (!current) return;

    this.isUploadingAvatar.set(true);
    this.userService.deleteAvatar().subscribe({
      next: () => {
        this.isUploadingAvatar.set(false);
        this.authService.setCurrentUser({ ...current, imageUrl: null });
        this.closeMediaModal();
        this.saveMessage.set('Foto de perfil removida.');
      },
      error: () => {
        this.isUploadingAvatar.set(false);
      },
    });
  }
}
