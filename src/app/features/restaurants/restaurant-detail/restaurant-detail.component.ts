import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  OnDestroy,
  OnInit,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CurrencyPipe, DecimalPipe, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AddressService } from '../../../core/services/address.service';
import { MenuService } from '../../../core/services/menu.service';
import { OrderService } from '../../../core/services/order.service';
import { CouponService } from '../../../core/services/coupon.service';
import { CartService } from '../../../core/services/cart.service';
import { CheckoutAttemptService } from '../../../core/services/checkout-attempt.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  AddressRequest,
  ComplementGroupDetail,
  ComplementGroupType,
  ComplementItemDetail,
  CouponDiscountType,
  CouponResponse,
  CouponValidateResponse,
  DeliveryFeeEstimateResponse,
  MenuCategory,
  MenuItemRequest,
  MenuItemResponse,
  MenuItemSizeDetail,
  OrderCreateRequest,
  PizzaPricingRule,
  ProblemDetail,
  RestaurantResponse,
  UserAddressResponse,
  getFormattedAddress,
  getGoogleMapsUrl,
} from '../../../core/models';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { NgIcon } from '@ng-icons/core';
import {
  MediaActionModalComponent,
  MediaModalMode,
  MediaModalShape,
} from '../../../shared/media-action-modal/media-action-modal.component';
import { SpinnerComponent } from '../../../shared/spinner/spinner.component';

interface RestaurantMediaModalState {
  target: 'logo' | 'banner' | 'dish' | 'menu-item';
  mode: MediaModalMode;
  shape: MediaModalShape;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string | null;
  confirmLabel?: string;
  file?: File;
  fileMeta?: string;
  dishItem?: MenuItemResponse;
}

interface DeliveryQuote {
  addressText: string;
  deliveryAddressId?: string;
  deliveryDestination?: AddressRequest;
}

/** The API stores (0, 0) when it cannot locate an address, so that counts as missing. */
function hasCoordinates(
  place?: { latitude?: number | null; longitude?: number | null } | null
): boolean {
  return (
    place?.latitude != null &&
    place?.longitude != null &&
    !(Number(place.latitude) === 0 && Number(place.longitude) === 0)
  );
}

@Component({
  selector: 'app-restaurant-detail',
  imports: [
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    CurrencyPipe,
    DecimalPipe,
    HlmCardImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    NgIcon,
    MediaActionModalComponent,
    SpinnerComponent,
  ],
  templateUrl: './restaurant-detail.component.html',
})
export class RestaurantDetailComponent implements OnInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly restaurantService = inject(RestaurantService);
  private readonly addressService = inject(AddressService);
  private readonly menuService = inject(MenuService);
  private readonly orderService = inject(OrderService);
  private readonly couponService = inject(CouponService);
  protected readonly cartService = inject(CartService);
  private readonly checkoutAttempt = inject(CheckoutAttemptService);
  protected readonly authService = inject(AuthService);

  protected readonly canManageMenu = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    const rest = this.restaurant();
    return user.role === 'RESTAURANT' && !!rest && rest.ownerId === user.id;
  });

  protected readonly canOrder = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role !== 'RESTAURANT';
  });

  protected readonly restaurantId = signal<string>('');
  protected readonly restaurant = signal<RestaurantResponse | null>(null);
  protected readonly menuItems = signal<MenuItemResponse[]>([]);
  private menuRequest?: Subscription;
  protected readonly selectedCategoryFilter = signal<'ALL' | MenuCategory>('ALL');
  protected readonly isLoadingRestaurant = signal(false);
  protected readonly isLoadingMenu = signal(false);
  protected readonly deliveryEstimate = signal<DeliveryFeeEstimateResponse | null>(null);

  protected readonly menuCategoryOrder: MenuCategory[] = [
    'PIZZA',
    'MAIN',
    'COMBO',
    'SIDE',
    'DRINK',
    'DESSERT',
  ];

  protected readonly availableCategories = computed(() => {
    const present = new Set<MenuCategory>();
    for (const item of this.menuItems()) {
      present.add(item.category ?? 'MAIN');
    }
    return this.menuCategoryOrder.filter((cat) => present.has(cat));
  });

  protected readonly filteredMenuItems = computed(() => {
    const filter = this.selectedCategoryFilter();
    const items = this.menuItems();
    if (filter === 'ALL') return items;
    return items.filter((item) => (item.category ?? 'MAIN') === filter);
  });

  protected readonly availableDrinksForUpsell = computed(() => {
    const cartItems = this.cartService.items();
    if (cartItems.length === 0) return [];
    const hasDrinkInCart = cartItems.some((ci) => ci.category === 'DRINK');
    if (hasDrinkInCart) return [];
    return this.menuItems()
      .filter((item) => item.category === 'DRINK' && item.available && !this.isItemOutOfStock(item))
      .slice(0, 3);
  });

  getCategoryLabel(category: MenuCategory | 'ALL' | undefined): string {
    switch (category) {
      case 'ALL':
        return 'Todos';
      case 'PIZZA':
        return 'Pizzas';
      case 'MAIN':
        return 'Lanches & Pratos';
      case 'SIDE':
        return 'Acompanhamentos';
      case 'DRINK':
        return 'Bebidas';
      case 'DESSERT':
        return 'Sobremesas';
      case 'COMBO':
        return 'Combos';
      default:
        return 'Pratos';
    }
  }

  protected readonly formatAddress = getFormattedAddress;
  protected readonly googleMapsUrl = getGoogleMapsUrl;

  protected customerCep = '';
  protected customerNumber = '';
  protected customerStreet = '';
  protected customerNeighborhood = '';
  protected customerCity = '';
  protected customerState = '';
  protected readonly useFullAddressForEstimate = signal(false);
  protected readonly estimateError = signal<string | null>(null);

  // Item Customization State
  protected readonly activeCustomizingItem = signal<MenuItemResponse | null>(null);
  protected readonly selectedSize = signal<MenuItemSizeDetail | undefined>(undefined);
  protected readonly selectedComplements = signal<Map<string, { item: ComplementItemDetail; quantity: number }>>(
    new Map()
  );
  protected readonly itemQuantity = signal(1);
  protected readonly itemNotes = signal('');
  protected readonly customizationError = signal<string | null>(null);

  // Checkout State
  protected deliveryAddress = '';
  /** Address the current delivery fee was calculated for; null until a fee is calculated. */
  private deliveryQuote: DeliveryQuote | null = null;
  private quoteSubscription?: Subscription;
  protected readonly savedAddresses = signal<UserAddressResponse[]>([]);
  protected readonly selectedSavedAddressId = signal<string | null>(null);
  protected readonly selectedPaymentMethod = signal<
    'PIX' | 'CREDIT_CARD' | 'CASH_ON_DELIVERY' | 'CARD_ON_DELIVERY'
  >('PIX');
  protected changeForAmount: number | null = null;
  protected readonly selectedInstallments = signal<number>(1);
  protected readonly isPlacingOrder = signal(false);
  protected readonly checkoutError = signal<string | null>(null);

  // Cart Coupon State
  protected readonly couponCodeInput = signal('');
  protected readonly appliedCoupon = signal<CouponValidateResponse | null>(null);
  protected readonly couponError = signal<string | null>(null);
  protected readonly isValidatingCoupon = signal(false);

  protected readonly finalCartTotal = computed(() => {
    const base = this.cartService.total();
    const discount = this.appliedCoupon()?.discountAmount ?? 0;
    return Math.max(0, Number((base - discount).toFixed(2)));
  });

  // Owner / Admin Coupon Manager State
  protected readonly isAdminUser = computed(() => this.authService.currentUser()?.role === 'ADMIN');
  protected readonly showCouponsManager = signal(false);

  // Delivery Settings Manager State
  protected readonly showDeliverySettings = signal(false);
  protected readonly showDemoCheckoutModal = signal(false);
  protected readonly isSavingDeliverySettings = signal(false);
  protected readonly deliverySettingsFeedback = signal<string | null>(null);
  protected readonly deliverySettingsForm = this.fb.group({
    baseDeliveryFee: [0, [Validators.required, Validators.min(0)]],
    feePerKm: [1.5, [Validators.required, Validators.min(0)]],
    maxDeliveryRadiusKm: [null as number | null, [Validators.min(0.5)]],
    minOrderValue: [0, [Validators.required, Validators.min(0)]],
  });
  protected readonly coupons = signal<CouponResponse[]>([]);
  protected readonly isSavingCoupon = signal(false);
  protected readonly couponManagerFeedback = signal<string | null>(null);
  protected readonly couponForm = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(40)]],
    description: [''],
    scope: ['RESTAURANT' as 'RESTAURANT' | 'PLATFORM'],
    discountType: ['PERCENTAGE' as CouponDiscountType, [Validators.required]],
    discountValue: [10, [Validators.min(0)]],
    maxDiscount: [null as number | null],
    minOrderValue: [0, [Validators.min(0)]],
    maxUses: [100 as number | null],
    maxUsesPerUser: [1, [Validators.min(1)]],
  });

  protected readonly cartInstallmentOptions = computed(() => {
    const total = this.finalCartTotal();
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => ({
      number: num,
      amount: total / num,
      label: `${num}x de R$ ${(total / num).toFixed(2).replace('.', ',')} sem juros`,
    }));
  });

  // New / Edit Menu Item Form State
  protected readonly showNewItemModal = signal(false);
  protected readonly editingItemId = signal<string | null>(null);
  protected readonly isSavingDish = signal(false);
  protected readonly selectedDishImageFile = signal<File | null>(null);
  protected readonly selectedDishImagePreviewUrl = signal<string | null>(null);
  protected readonly isUploadingRestaurantImage = signal(false);
  protected readonly isUploadingRestaurantBanner = signal(false);
  protected readonly isUploadingDishImage = signal(false);
  protected readonly imageFeedback = signal<string | null>(null);

  protected readonly mediaModal = signal<RestaurantMediaModalState | null>(null);
  protected readonly isMediaModalLoading = computed(
    () => this.isUploadingRestaurantImage() || this.isUploadingRestaurantBanner() || this.isUploadingDishImage()
  );

  protected readonly dishSizes = signal<
    Array<{
      id?: string;
      name: string;
      price: number;
      stockQuantity: number;
      lowStockAlertPercent: number;
      maxFlavors: number;
      slices: number | null;
    }>
  >([{ name: 'Tradicional', price: 29.9, stockQuantity: 30, lowStockAlertPercent: 20, maxFlavors: 1, slices: null }]);

  protected readonly lowStockAlerts = computed(() => {
    const alerts: Array<{
      itemId: string;
      itemName: string;
      size: MenuItemSizeDetail;
    }> = [];
    for (const item of this.menuItems()) {
      for (const size of item.sizes ?? []) {
        const ref = size.initialStock && size.initialStock > 0 ? size.initialStock : Math.max(size.stockQuantity, 1);
        const pct = size.stockPercent ?? Math.round((size.stockQuantity * 100) / ref);
        const threshold = size.lowStockAlertPercent ?? 20;
        const isLow = size.lowStock ?? (size.stockQuantity <= 0 || pct <= threshold);
        if (isLow) {
          alerts.push({ itemId: item.id, itemName: item.name, size });
        }
      }
    }
    return alerts;
  });

  protected readonly stockModal = signal<{
    itemId: string;
    itemName: string;
    sizeId: string;
    sizeName: string;
    stockQuantity: number;
    initialStock: number;
    lowStockAlertPercent: number;
  } | null>(null);
  protected readonly isSavingStock = signal(false);
  protected readonly dishComplementGroups = signal<
    Array<{
      id?: string;
      name: string;
      required: boolean;
      minQuantity: number;
      maxQuantity: number;
      groupType: ComplementGroupType;
      items: Array<{ id?: string; name: string; price: number }>;
    }>
  >([]);

  protected readonly newDishForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: [''],
    basePrice: [29.9, [Validators.required, Validators.min(0)]],
    category: ['MAIN' as MenuCategory, [Validators.required]],
    pizzaPricingRule: ['HIGHEST_PRICE' as PizzaPricingRule],
    alcoholic: [false],
  });

  /** True when the page was opened by a link to the cart (#checkout) and has not scrolled yet. */
  private pendingCheckoutScroll = false;

  constructor() {
    // A conta e o restaurante chegam depois do primeiro carregamento: só então dá para saber
    // que a pessoa gerencia a loja e precisa ver também os pratos pausados.
    effect(() => {
      if (this.canManageMenu() && this.restaurantId()) untracked(() => this.loadMenu());
    });
  }

  ngOnInit(): void {
    this.pendingCheckoutScroll = this.route.snapshot.fragment === 'checkout';
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.restaurantId.set(id);

    const user = this.authService.currentUser();
    if (user?.address) {
      const a = user.address;
      this.deliveryAddress = getFormattedAddress(a);
      if (a.cep) this.customerCep = a.cep;
      if (a.number) this.customerNumber = a.number;
    }

    if (this.authService.isAuthenticated()) {
      this.addressService.getMyAddresses().subscribe({
        next: (list) => {
          this.savedAddresses.set(list ?? []);
          const def = list?.find((a) => a.isDefault) ?? list?.[0];
          if (def) {
            this.selectSavedAddress(def);
          }
        },
        error: () => {},
      });
    }

    if (id) {
      this.loadRestaurantDetails();
      this.loadMenu();
    }
  }

  selectSavedAddress(addr: UserAddressResponse): void {
    this.selectedSavedAddressId.set(addr.id);
    this.deliveryAddress = getFormattedAddress(addr);
    if (addr.cep) this.customerCep = addr.cep;
    if (addr.number) this.customerNumber = addr.number;
    this.quoteSelectedAddress();
  }

  /** Keeps the fee shown at checkout equal to the distance-based fee the API charges. */
  private quoteSelectedAddress(): void {
    this.resetDeliveryQuote();
    const addr = this.savedAddresses().find((a) => a.id === this.selectedSavedAddressId());
    if (!addr || !this.canOrder() || !hasCoordinates(this.restaurant())) return;

    if (!hasCoordinates(addr)) {
      this.estimateError.set('Não localizamos este endereço no mapa. Calcule o frete em "Simular Frete".');
      return;
    }
    this.requestDeliveryQuote(Number(addr.latitude), Number(addr.longitude), {
      addressText: getFormattedAddress(addr),
      deliveryAddressId: addr.id,
    });
  }

  private resetDeliveryQuote(): void {
    this.quoteSubscription?.unsubscribe();
    this.deliveryQuote = null;
    this.deliveryEstimate.set(null);
    this.estimateError.set(null);
  }

  private requestDeliveryQuote(latitude: number, longitude: number, quote: DeliveryQuote): void {
    const id = this.restaurantId();
    this.quoteSubscription = this.restaurantService.estimateDelivery(id, latitude, longitude).subscribe({
      next: (est) => {
        this.deliveryQuote = quote;
        this.deliveryEstimate.set(est);
        this.checkoutError.set(null);
        if (this.cartService.restaurantId() === id) {
          this.cartService.setDeliveryFee(Number(est.totalDeliveryFee));
          if (this.appliedCoupon()) this.applyCoupon();
        }
      },
      error: (err) => {
        this.estimateError.set(
          err?.error?.detail || 'Não foi possível calcular o frete para esse endereço.'
        );
      },
    });
  }

  loadRestaurantDetails(): void {
    this.isLoadingRestaurant.set(true);
    this.restaurantService.findById(this.restaurantId()).subscribe({
      next: (data) => {
        this.restaurant.set(data);
        this.isLoadingRestaurant.set(false);
        this.scrollToCheckoutWhenLoaded();
        if (this.selectedSavedAddressId()) this.quoteSelectedAddress();
      },
      error: () => {
        this.isLoadingRestaurant.set(false);
      },
    });
  }

  loadMenu(): void {
    this.isLoadingMenu.set(this.menuItems().length === 0);
    // A resposta pública não pode chegar depois e esconder os pratos pausados.
    this.menuRequest?.unsubscribe();
    const menu = this.canManageMenu()
      ? this.menuService.getManagedMenu(this.restaurantId())
      : this.menuService.getMenuByRestaurant(this.restaurantId());
    this.menuRequest = menu.subscribe({
      next: (items) => {
        this.menuItems.set(items);
        this.isLoadingMenu.set(false);
        this.scrollToCheckoutWhenLoaded();
      },
      error: () => this.isLoadingMenu.set(false),
    });
  }

  toggleEstimateAddressMode(): void {
    this.useFullAddressForEstimate.update((v) => !v);
    this.estimateError.set(null);
  }

  estimateDeliveryFee(): void {
    const id = this.restaurantId();
    const number = this.customerNumber.trim();
    if (!id || !number) {
      this.estimateError.set('Informe o número do endereço.');
      return;
    }

    const useFull = this.useFullAddressForEstimate();
    const payload = useFull
      ? {
          street: this.customerStreet.trim(),
          number,
          neighborhood: this.customerNeighborhood.trim() || undefined,
          city: this.customerCity.trim(),
          state: this.customerState.trim().toUpperCase(),
        }
      : {
          cep: this.customerCep.trim(),
          number,
        };

    if (useFull && (!payload.street || !payload.city || !payload.state)) {
      this.estimateError.set('Preencha rua, cidade e UF para calcular o frete.');
      return;
    }
    if (!useFull && !payload.cep) {
      this.estimateError.set('Informe o CEP e o número para calcular o frete.');
      return;
    }

    this.resetDeliveryQuote();
    this.selectedSavedAddressId.set(null);
    this.quoteSubscription = this.addressService.geocodePreview(payload).subscribe({
      next: (resolved) => {
        this.deliveryAddress = getFormattedAddress(resolved);
        if (!hasCoordinates(resolved)) {
          this.estimateError.set('Não foi possível localizar o endereço informado.');
          return;
        }
        this.requestDeliveryQuote(Number(resolved.latitude), Number(resolved.longitude), {
          addressText: this.deliveryAddress,
          deliveryDestination: payload,
        });
      },
      error: () => {
        this.estimateError.set('Não foi possível localizar o endereço informado.');
      },
    });
  }

  isItemOutOfStock(item: MenuItemResponse): boolean {
    if (!item.sizes || item.sizes.length === 0) return false;
    return item.sizes.every((s) => !s.available || s.stockQuantity <= 0);
  }

  isSizeOutOfStock(size: MenuItemSizeDetail): boolean {
    return !size.available || size.stockQuantity <= 0;
  }

  getRemainingStockForSize(size: MenuItemSizeDetail | undefined): number | null {
    if (!size) return null;
    const inCartQty = this.cartService
      .items()
      .filter((ci) => ci.sizeId === size.id)
      .reduce((sum, ci) => sum + ci.quantity, 0);
    return Math.max(0, size.stockQuantity - inCartQty);
  }

  canIncrementQuantity(): boolean {
    const remaining = this.getRemainingStockForSize(this.selectedSize());
    if (remaining === null) return true;
    return this.itemQuantity() < remaining;
  }

  incrementItemQuantity(): void {
    if (!this.canIncrementQuantity()) return;
    this.itemQuantity.update((q) => q + 1);
  }

  selectSize(size: MenuItemSizeDetail): void {
    if (this.isSizeOutOfStock(size)) return;
    this.selectedSize.set(size);
    const remaining = this.getRemainingStockForSize(size);
    if (remaining !== null && this.itemQuantity() > Math.max(1, remaining)) {
      this.itemQuantity.set(Math.max(1, remaining));
    }
  }

  canQuickAddDrink(item: MenuItemResponse): boolean {
    return (
      item.category === 'DRINK' &&
      (!item.complementGroups || item.complementGroups.length === 0) &&
      (!item.sizes || item.sizes.length <= 1) &&
      item.available &&
      !this.isItemOutOfStock(item)
    );
  }

  quickAddDrink(item: MenuItemResponse): void {
    const rest = this.restaurant();
    if (!rest || !item.available || this.isItemOutOfStock(item)) return;
    const firstAvailableSize = item.sizes?.find((s) => s.available && s.stockQuantity > 0);
    const fee = this.deliveryEstimate()
      ? Number(this.deliveryEstimate()!.totalDeliveryFee)
      : Number(rest.baseDeliveryFee);

    this.cartService.addItem(
      { id: rest.id, tradeName: rest.tradeName, baseDeliveryFee: fee },
      item,
      1,
      firstAvailableSize,
      []
    );
  }

  getEffectiveMaxQuantity(item: MenuItemResponse, group: ComplementGroupDetail): number {
    if (item.category === 'PIZZA' && group.groupType === 'FLAVOR') {
      const sizeMax = this.selectedSize()?.maxFlavors;
      if (sizeMax && sizeMax > 0) {
        return sizeMax;
      }
    }
    return group.maxQuantity;
  }

  selectItemForCustomization(item: MenuItemResponse): void {
    if (!item.available || this.isItemOutOfStock(item)) {
      return;
    }
    if (this.canQuickAddDrink(item)) {
      this.quickAddDrink(item);
      return;
    }
    if (this.activeCustomizingItem()?.id === item.id) {
      this.activeCustomizingItem.set(null);
      this.customizationError.set(null);
      return;
    }
    this.activeCustomizingItem.set(item);
    this.itemQuantity.set(1);
    this.itemNotes.set('');
    this.selectedComplements.set(new Map());
    this.customizationError.set(null);

    const firstAvailableSize = item.sizes?.find((s) => s.available && s.stockQuantity > 0);
    this.selectedSize.set(firstAvailableSize);
  }

  getComplementQty(compId: string): number {
    return this.selectedComplements().get(compId)?.quantity ?? 0;
  }

  getGroupTotalSelected(group: ComplementGroupDetail): number {
    if (!group.items) return 0;
    return group.items.reduce((sum, comp) => sum + this.getComplementQty(comp.id), 0);
  }

  isGroupFulfilled(group: ComplementGroupDetail): boolean {
    const total = this.getGroupTotalSelected(group);
    const min = group.required
      ? Math.max(1, group.minQuantity != null ? group.minQuantity : 1)
      : (group.minQuantity != null ? group.minQuantity : 0);
    return total >= min;
  }

  isCustomizationValid(item: MenuItemResponse): boolean {
    if (item.sizes && item.sizes.length > 0) {
      const size = this.selectedSize();
      if (!size || this.isSizeOutOfStock(size)) return false;
      const remaining = this.getRemainingStockForSize(size);
      if (remaining !== null && this.itemQuantity() > remaining) return false;
    }
    if (!item.complementGroups || item.complementGroups.length === 0) return true;
    return item.complementGroups.every((g) => this.isGroupFulfilled(g));
  }

  getCustomizationErrorMessage(item: MenuItemResponse): string | null {
    if (!item.complementGroups) return null;
    for (const group of item.complementGroups) {
      const total = this.getGroupTotalSelected(group);
      const min = group.required
        ? Math.max(1, group.minQuantity != null ? group.minQuantity : 1)
        : (group.minQuantity != null ? group.minQuantity : 0);
      if (total < min) {
        return `Escolha pelo menos ${min} opção(ões) em "${group.name}".`;
      }
      const effectiveMax = this.getEffectiveMaxQuantity(item, group);
      if (effectiveMax > 0 && total > effectiveMax) {
        return `Você só pode escolher até ${effectiveMax} opção(ões) em "${group.name}".`;
      }
    }
    return null;
  }

  updateComplementQty(group: ComplementGroupDetail, comp: ComplementItemDetail, delta: number): void {
    const map = new Map(this.selectedComplements());
    const current = map.get(comp.id)?.quantity ?? 0;
    const next = Math.max(0, current + delta);

    if (delta > 0) {
      const groupTotal = this.getGroupTotalSelected(group);
      const activeItem = this.activeCustomizingItem();
      const effectiveMax = activeItem ? this.getEffectiveMaxQuantity(activeItem, group) : group.maxQuantity;
      if (effectiveMax != null && effectiveMax > 0 && groupTotal >= effectiveMax) {
        return;
      }
    }

    if (next === 0) {
      map.delete(comp.id);
    } else {
      map.set(comp.id, { item: comp, quantity: next });
    }
    this.selectedComplements.set(map);
    this.customizationError.set(null);
  }

  confirmAddToCart(item: MenuItemResponse): void {
    const rest = this.restaurant();
    if (!rest) return;

    const error = this.getCustomizationErrorMessage(item);
    if (error) {
      this.customizationError.set(error);
      return;
    }

    const fee = this.deliveryEstimate()
      ? Number(this.deliveryEstimate()!.totalDeliveryFee)
      : Number(rest.baseDeliveryFee);

    this.cartService.addItem(
      { id: rest.id, tradeName: rest.tradeName, baseDeliveryFee: fee },
      item,
      this.itemQuantity(),
      this.selectedSize(),
      Array.from(this.selectedComplements().values()),
      this.itemNotes()
    );

    this.activeCustomizingItem.set(null);
    this.itemNotes.set('');
    this.customizationError.set(null);
  }

  onEditMenuItem(item: MenuItemResponse): void {
    if (!this.canManageMenu()) return;
    this.editingItemId.set(item.id);
    this.newDishForm.patchValue({
      name: item.name,
      description: item.description ?? '',
      basePrice: item.basePrice,
      category: item.category ?? 'MAIN',
      pizzaPricingRule: item.pizzaPricingRule ?? 'HIGHEST_PRICE',
      alcoholic: Boolean(item.alcoholic),
    });
    this.dishSizes.set(
      item.sizes && item.sizes.length > 0
        ? item.sizes.map((s) => ({
            id: s.id,
            name: s.name,
            price: Number(s.price),
            stockQuantity: Number(s.stockQuantity ?? 30),
            lowStockAlertPercent: Number(s.lowStockAlertPercent ?? 20),
            maxFlavors: Number(s.maxFlavors ?? 1),
            slices: s.slices ?? null,
          }))
        : []
    );
    this.dishComplementGroups.set(
      item.complementGroups && item.complementGroups.length > 0
        ? item.complementGroups.map((g) => ({
            id: g.id,
            name: g.name,
            required: Boolean(g.required),
            minQuantity: Number(g.minQuantity ?? 0),
            maxQuantity: Number(g.maxQuantity ?? 1),
            groupType: g.groupType ?? 'STANDARD',
            items: (g.items ?? []).map((i) => ({ id: i.id, name: i.name, price: Number(i.price ?? 0) })),
          }))
        : []
    );
    this.showNewItemModal.set(true);
  }

  applyPizzaPreset(): void {
    this.newDishForm.patchValue({
      category: 'PIZZA',
      pizzaPricingRule: 'HIGHEST_PRICE',
      basePrice: 54.9,
    });
    this.dishSizes.set([
      { name: 'Média (6 fatias)', price: 44.9, stockQuantity: 25, lowStockAlertPercent: 20, maxFlavors: 2, slices: 6 },
      { name: 'Grande (8 fatias)', price: 54.9, stockQuantity: 30, lowStockAlertPercent: 20, maxFlavors: 2, slices: 8 },
      { name: 'Família (12 fatias)', price: 72.9, stockQuantity: 20, lowStockAlertPercent: 20, maxFlavors: 3, slices: 12 },
    ]);
    this.dishComplementGroups.set([
      {
        name: 'Sabores da Pizza',
        required: true,
        minQuantity: 1,
        maxQuantity: 3,
        groupType: 'FLAVOR',
        items: [
          { name: 'Calabresa Artesanal', price: 54.9 },
          { name: 'Margherita Clássica', price: 54.9 },
          { name: 'Portuguesa Tradicional', price: 59.9 },
          { name: 'Quatro Queijos Especial', price: 64.9 },
        ],
      },
      {
        name: 'Borda Recheada',
        required: false,
        minQuantity: 0,
        maxQuantity: 1,
        groupType: 'CRUST',
        items: [
          { name: 'Borda Tradicional', price: 0 },
          { name: 'Borda de Catupiry', price: 12 },
          { name: 'Borda de Cheddar', price: 12 },
        ],
      },
    ]);
  }

  addDishSize(): void {
    const base = Number(this.newDishForm.get('basePrice')?.value ?? 29.9);
    const isPizza = this.newDishForm.get('category')?.value === 'PIZZA';
    this.dishSizes.update((list) => [
      ...list,
      {
        name: '',
        price: base,
        stockQuantity: 30,
        lowStockAlertPercent: 20,
        maxFlavors: isPizza ? 2 : 1,
        slices: isPizza ? 8 : null,
      },
    ]);
  }

  removeDishSize(index: number): void {
    this.dishSizes.update((list) => list.filter((_, i) => i !== index));
  }

  updateDishSize(
    index: number,
    field: 'name' | 'price' | 'stockQuantity' | 'lowStockAlertPercent' | 'maxFlavors' | 'slices',
    value: string | number | null
  ): void {
    this.dishSizes.update((list) =>
      list.map((s, i) => {
        if (i !== index) return s;
        if (field === 'name') return { ...s, name: String(value ?? '') };
        if (field === 'slices') return { ...s, slices: value === '' || value === null ? null : Number(value) };
        return { ...s, [field]: Number(value) };
      })
    );
  }

  openStockModal(item: MenuItemResponse, size: MenuItemSizeDetail): void {
    this.stockModal.set({
      itemId: item.id,
      itemName: item.name,
      sizeId: size.id,
      sizeName: size.name,
      stockQuantity: Number(size.stockQuantity ?? 0),
      initialStock: Number(size.initialStock ?? Math.max(size.stockQuantity ?? 1, 1)),
      lowStockAlertPercent: Number(size.lowStockAlertPercent ?? 20),
    });
  }

  updateStockModalField(field: 'stockQuantity' | 'initialStock' | 'lowStockAlertPercent', value: number): void {
    this.stockModal.update((curr) => (curr ? { ...curr, [field]: Number(value) } : curr));
  }

  onSaveStockModal(): void {
    const modal = this.stockModal();
    if (!modal) return;
    this.isSavingStock.set(true);
    this.menuService
      .updateSizeStock(modal.sizeId, {
        stockQuantity: Math.max(0, Number(modal.stockQuantity)),
        initialStock: Math.max(1, Number(modal.initialStock)),
        lowStockAlertPercent: Math.min(100, Math.max(1, Number(modal.lowStockAlertPercent))),
      })
      .subscribe({
        next: (updatedSize) => {
          this.menuItems.update((items) =>
            items.map((it) =>
              it.id === modal.itemId
                ? {
                    ...it,
                    sizes: it.sizes.map((s) => (s.id === updatedSize.id ? updatedSize : s)),
                  }
                : it
            )
          );
          this.isSavingStock.set(false);
          this.stockModal.set(null);
          this.imageFeedback.set(
            `Estoque de "${modal.itemName} (${modal.sizeName})" atualizado para ${updatedSize.stockQuantity} un. (alerta em ${updatedSize.lowStockAlertPercent}%).`
          );
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingStock.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.imageFeedback.set(problem?.detail || 'Erro ao atualizar estoque.');
        },
      });
  }

  addComplementGroup(): void {
    this.dishComplementGroups.update((list) => [
      ...list,
      {
        name: '',
        required: false,
        minQuantity: 0,
        maxQuantity: 3,
        groupType: 'STANDARD',
        items: [{ name: '', price: 0 }],
      },
    ]);
  }

  removeComplementGroup(groupIndex: number): void {
    this.dishComplementGroups.update((list) => list.filter((_, i) => i !== groupIndex));
  }

  updateComplementGroup(
    groupIndex: number,
    patch: Partial<{ name: string; required: boolean; minQuantity: number; maxQuantity: number; groupType: ComplementGroupType }>
  ): void {
    this.dishComplementGroups.update((list) =>
      list.map((g, i) => {
        if (i !== groupIndex) return g;
        const next = { ...g, ...patch };
        if (patch.required === true && next.minQuantity < 1) {
          next.minQuantity = 1;
        }
        if (next.maxQuantity < Math.max(1, next.minQuantity)) {
          next.maxQuantity = Math.max(1, next.minQuantity);
        }
        return next;
      })
    );
  }

  addComplementOption(groupIndex: number): void {
    this.dishComplementGroups.update((list) =>
      list.map((g, i) => (i === groupIndex ? { ...g, items: [...g.items, { name: '', price: 0 }] } : g))
    );
  }

  removeComplementOption(groupIndex: number, optionIndex: number): void {
    this.dishComplementGroups.update((list) =>
      list.map((g, i) =>
        i === groupIndex ? { ...g, items: g.items.filter((_, oi) => oi !== optionIndex) } : g
      )
    );
  }

  updateComplementOption(
    groupIndex: number,
    optionIndex: number,
    field: 'name' | 'price',
    value: string | number
  ): void {
    this.dishComplementGroups.update((list) =>
      list.map((g, i) =>
        i === groupIndex
          ? {
              ...g,
              items: g.items.map((opt, oi) =>
                oi === optionIndex ? { ...opt, [field]: field === 'name' ? String(value) : Number(value) } : opt
              ),
            }
          : g
      )
    );
  }

  ngOnDestroy(): void {
    this.quoteSubscription?.unsubscribe();
    this.revokeObjectUrl(this.selectedDishImagePreviewUrl());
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

    if (modal.target === 'logo') {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadRestaurantImage(modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteRestaurantImage();
      }
    } else if (modal.target === 'banner') {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadRestaurantBanner(modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteRestaurantBanner();
      }
    } else if (modal.target === 'dish' && modal.dishItem) {
      if (modal.mode === 'preview' && modal.file) {
        this.executeUploadDishImage(modal.dishItem, modal.file);
      } else if (modal.mode === 'delete') {
        this.executeDeleteDishImage(modal.dishItem);
      }
    } else if (modal.target === 'menu-item' && modal.dishItem && modal.mode === 'delete') {
      this.executeDeleteMenuItem(modal.dishItem);
    }
  }

  cancelDishForm(): void {
    this.showNewItemModal.set(false);
    this.editingItemId.set(null);
    this.clearDishImageSelection();
    this.newDishForm.reset({
      basePrice: 29.9,
      category: 'MAIN',
      pizzaPricingRule: 'HIGHEST_PRICE',
      alcoholic: false,
    });
    this.dishSizes.set([
      { name: 'Tradicional', price: 29.9, stockQuantity: 30, lowStockAlertPercent: 20, maxFlavors: 1, slices: null },
    ]);
    this.dishComplementGroups.set([]);
  }

  onSelectDishImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.revokeObjectUrl(this.selectedDishImagePreviewUrl());
    this.selectedDishImageFile.set(file);
    this.selectedDishImagePreviewUrl.set(file && typeof URL !== 'undefined' ? URL.createObjectURL(file) : null);
  }

  clearDishImageSelection(input?: HTMLInputElement): void {
    this.revokeObjectUrl(this.selectedDishImagePreviewUrl());
    this.selectedDishImageFile.set(null);
    this.selectedDishImagePreviewUrl.set(null);
    if (input) input.value = '';
  }

  onUploadRestaurantImage(event: Event): void {
    if (!this.canManageMenu()) return;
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
      subtitle: this.restaurant()?.tradeName || 'Identidade Visual',
      description: 'Confira como ficará a logo antes de salvar.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
    });
    input.value = '';
  }

  private executeUploadRestaurantImage(file: File): void {
    const id = this.restaurantId();
    if (!id) return;

    this.isUploadingRestaurantImage.set(true);
    this.imageFeedback.set(null);
    this.restaurantService.uploadImage(id, file).subscribe({
      next: (updated) => {
        this.restaurant.set(updated);
        this.isUploadingRestaurantImage.set(false);
        this.closeMediaModal();
        this.imageFeedback.set('Foto do restaurante atualizada com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantImage.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.imageFeedback.set(problem?.detail || 'Erro ao enviar foto do restaurante.');
      },
    });
  }

  onDeleteRestaurantImage(): void {
    if (!this.canManageMenu()) return;
    const rest = this.restaurant();
    if (!rest) return;

    this.mediaModal.set({
      target: 'logo',
      mode: 'delete',
      shape: 'square',
      title: 'Remover Logo da Loja?',
      subtitle: rest.tradeName,
      description: 'Esta ação removerá a logo permanentemente do armazenamento.',
      imageUrl: rest.imageUrl ?? null,
    });
  }

  private executeDeleteRestaurantImage(): void {
    const id = this.restaurantId();
    if (!id) return;

    this.isUploadingRestaurantImage.set(true);
    this.restaurantService.deleteImage(id).subscribe({
      next: () => {
        this.restaurant.update((r) => (r ? { ...r, imageUrl: null } : r));
        this.isUploadingRestaurantImage.set(false);
        this.closeMediaModal();
        this.imageFeedback.set('Foto do restaurante removida.');
      },
      error: () => {
        this.isUploadingRestaurantImage.set(false);
      },
    });
  }

  onUploadRestaurantBanner(event: Event): void {
    if (!this.canManageMenu()) return;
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
      subtitle: this.restaurant()?.tradeName || 'Capa do Cardápio',
      description: 'Confira o enquadramento do banner antes de salvar.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
    });
    input.value = '';
  }

  private executeUploadRestaurantBanner(file: File): void {
    const id = this.restaurantId();
    if (!id) return;

    this.isUploadingRestaurantBanner.set(true);
    this.imageFeedback.set(null);
    this.restaurantService.uploadBanner(id, file).subscribe({
      next: (updated) => {
        this.restaurant.set(updated);
        this.isUploadingRestaurantBanner.set(false);
        this.closeMediaModal();
        this.imageFeedback.set('Banner do restaurante atualizado com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantBanner.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.imageFeedback.set(problem?.detail || 'Erro ao enviar banner do restaurante.');
      },
    });
  }

  onDeleteRestaurantBanner(): void {
    if (!this.canManageMenu()) return;
    const rest = this.restaurant();
    if (!rest) return;

    this.mediaModal.set({
      target: 'banner',
      mode: 'delete',
      shape: 'banner',
      title: 'Remover Banner da Loja?',
      subtitle: rest.tradeName,
      description: 'Esta ação removerá o banner permanentemente e voltará ao fundo padrão.',
      imageUrl: rest.bannerUrl ?? null,
    });
  }

  private executeDeleteRestaurantBanner(): void {
    const id = this.restaurantId();
    if (!id) return;

    this.isUploadingRestaurantBanner.set(true);
    this.imageFeedback.set(null);
    this.restaurantService.deleteBanner(id).subscribe({
      next: () => {
        this.restaurant.update((r) => (r ? { ...r, bannerUrl: null } : r));
        this.isUploadingRestaurantBanner.set(false);
        this.closeMediaModal();
        this.imageFeedback.set('Banner do restaurante removido.');
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingRestaurantBanner.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.imageFeedback.set(problem?.detail || 'Erro ao remover banner do restaurante.');
      },
    });
  }

  onUploadDishImage(item: MenuItemResponse, event: Event): void {
    if (!this.canManageMenu()) return;
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.closeMediaModal();
    const previewUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : null;
    this.mediaModal.set({
      target: 'dish',
      mode: 'preview',
      shape: 'square',
      title: 'Pré-visualizar Foto do Prato',
      subtitle: item.name,
      description: 'Confira a imagem do prato antes de salvar no cardápio.',
      imageUrl: previewUrl,
      file,
      fileMeta: this.formatFileMeta(file),
      dishItem: item,
    });
    input.value = '';
  }

  private executeUploadDishImage(item: MenuItemResponse, file: File): void {
    this.isUploadingDishImage.set(true);
    this.menuService.uploadImage(item.id, file).subscribe({
      next: (updated) => {
        this.menuItems.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
        this.isUploadingDishImage.set(false);
        this.closeMediaModal();
        this.imageFeedback.set(`Foto do prato "${item.name}" atualizada com sucesso!`);
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingDishImage.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.imageFeedback.set(problem?.detail || 'Erro ao enviar foto do prato.');
      },
    });
  }

  onDeleteDishImage(item: MenuItemResponse): void {
    if (!this.canManageMenu()) return;

    this.mediaModal.set({
      target: 'dish',
      mode: 'delete',
      shape: 'square',
      title: 'Remover Foto do Prato?',
      subtitle: item.name,
      description: 'Esta ação removerá a foto deste prato permanentemente.',
      imageUrl: item.imageUrl ?? null,
      dishItem: item,
    });
  }

  private executeDeleteDishImage(item: MenuItemResponse): void {
    this.isUploadingDishImage.set(true);
    this.menuService.deleteImage(item.id).subscribe({
      next: () => {
        this.menuItems.update((list) =>
          list.map((i) => (i.id === item.id ? { ...i, imageUrl: null } : i))
        );
        this.isUploadingDishImage.set(false);
        this.closeMediaModal();
        this.imageFeedback.set(`Foto do prato "${item.name}" removida.`);
      },
      error: () => {
        this.isUploadingDishImage.set(false);
      },
    });
  }

  onCreateMenuItem(): void {
    if (!this.canManageMenu()) return;
    if (this.newDishForm.invalid) return;
    this.isSavingDish.set(true);
    const val = this.newDishForm.getRawValue();
    const editId = this.editingItemId();
    const dishFile = this.selectedDishImageFile();
    const original = editId ? this.menuItems().find((i) => i.id === editId) : undefined;

    const sizes = this.dishSizes()
      .filter((s) => s.name.trim().length > 0)
      .map((s) => ({
        id: s.id,
        name: s.name.trim(),
        price: Number(s.price || val.basePrice),
        ...this.getStockPayload(s, original),
        lowStockAlertPercent: Math.min(100, Math.max(1, Number(s.lowStockAlertPercent ?? 20))),
        maxFlavors: Math.min(4, Math.max(1, Number(s.maxFlavors ?? 1))),
        slices: s.slices != null && Number(s.slices) > 0 ? Number(s.slices) : null,
        // Ao editar, o que estava pausado continua pausado.
        available: s.id ? undefined : true,
      }));

    const complementGroups = this.dishComplementGroups()
      .filter((g) => g.name.trim().length > 0)
      .map((g) => ({
        id: g.id,
        name: g.name.trim(),
        required: Boolean(g.required),
        minQuantity: Number(g.minQuantity ?? 0),
        maxQuantity: Math.max(1, Number(g.maxQuantity ?? 1)),
        groupType: g.groupType ?? 'STANDARD',
        items: g.items
          .filter((opt) => opt.name.trim().length > 0)
          .map((opt) => ({
            id: opt.id,
            name: opt.name.trim(),
            price: Number(opt.price ?? 0),
            available: opt.id ? undefined : true,
          })),
      }))
      .filter((g) => g.items.length > 0);

    const payload: MenuItemRequest = {
      name: val.name!,
      description: val.description || undefined,
      basePrice: Number(val.basePrice),
      available: editId ? undefined : true,
      category: (val.category as MenuCategory) ?? 'MAIN',
      pizzaPricingRule: (val.pizzaPricingRule as PizzaPricingRule) ?? 'HIGHEST_PRICE',
      alcoholic: Boolean(val.alcoholic) && val.category === 'DRINK',
      sizes,
      complementGroups,
    };

    const finalizeWithOptionalImage = (savedItem: MenuItemResponse, targetId: string) => {
      if (dishFile) {
        this.menuService.uploadImage(savedItem.id, dishFile).subscribe({
          next: (withImg) => {
            this.menuItems.update((list) => list.map((i) => (i.id === targetId ? withImg : i)));
            this.isSavingDish.set(false);
            this.imageFeedback.set(`Foto do prato "${withImg.name}" enviada com sucesso!`);
            this.cancelDishForm();
          },
          error: () => {
            this.isSavingDish.set(false);
            this.cancelDishForm();
          },
        });
      } else {
        this.isSavingDish.set(false);
        this.cancelDishForm();
      }
    };

    if (editId) {
      this.menuService.updateMenuItem(editId, payload).subscribe({
        next: (updated) => {
          this.menuItems.update((list) => list.map((i) => (i.id === editId ? updated : i)));
          finalizeWithOptionalImage(updated, updated.id);
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingDish.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.imageFeedback.set(problem?.detail || 'Erro ao salvar as alterações do prato.');
        },
      });
      return;
    }

    this.menuService.createMenuItem(this.restaurantId(), payload).subscribe({
      next: (created) => {
        this.menuItems.update((list) => [...list, created]);
        finalizeWithOptionalImage(created, created.id);
      },
      error: () => {
        this.isSavingDish.set(false);
      },
    });
  }

  /** Reenviar o estoque sem mudança desfaria as vendas feitas durante a edição. */
  private getStockPayload(size: { id?: string; stockQuantity: number }, original?: MenuItemResponse) {
    const stockQuantity = Number(size.stockQuantity ?? 20);
    const saved = original?.sizes.find((s) => s.id === size.id);
    if (!saved) return { stockQuantity, initialStock: Math.max(stockQuantity, 1) };
    return saved.stockQuantity === stockQuantity ? {} : { stockQuantity };
  }

  onToggleItemAvailable(item: MenuItemResponse): void {
    if (!this.canManageMenu()) return;
    this.menuService.toggleAvailable(item.id).subscribe({
      next: (updated) => {
        this.menuItems.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
      },
    });
  }

  onDeleteMenuItem(id: string): void {
    if (!this.canManageMenu()) return;
    const item = this.menuItems().find((i) => i.id === id);
    if (!item) return;

    this.mediaModal.set({
      target: 'menu-item',
      mode: 'delete',
      shape: 'square',
      title: 'Excluir Prato do Cardápio?',
      subtitle: item.name,
      description: 'Esta ação removerá o prato, seus tamanhos, adicionais e foto permanentemente do cardápio.',
      imageUrl: item.imageUrl ?? null,
      confirmLabel: 'Excluir Prato',
      dishItem: item,
    });
  }

  private executeDeleteMenuItem(item: MenuItemResponse): void {
    this.isUploadingDishImage.set(true);
    this.menuService.deleteMenuItem(item.id).subscribe({
      next: () => {
        this.menuItems.update((list) => list.filter((i) => i.id !== item.id));
        this.isUploadingDishImage.set(false);
        this.closeMediaModal();
        this.imageFeedback.set(`Prato "${item.name}" excluído do cardápio.`);
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingDishImage.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.imageFeedback.set(problem?.detail || 'Erro ao excluir prato do cardápio.');
      },
    });
  }

  placeOrder(): void {
    const rest = this.restaurant();
    if (rest?.isDemo) {
      this.checkoutError.set(null);
      this.showDemoCheckoutModal.set(true);
      return;
    }

    const user = this.authService.currentUser();
    const restId = this.cartService.restaurantId();
    if (!restId || this.cartService.items().length === 0) return;

    if (restId !== this.restaurantId()) {
      this.checkoutError.set(
        `Sua sacola é de ${this.cartService.restaurantName() ?? 'outro restaurante'}. Abra a página dele para finalizar o pedido.`
      );
      return;
    }

    const typedAddress = this.deliveryAddress.trim();
    const quote =
      this.deliveryQuote && typedAddress.startsWith(this.deliveryQuote.addressText)
        ? this.deliveryQuote
        : null;
    if (!quote && hasCoordinates(rest)) {
      this.checkoutError.set(
        this.estimateError() ||
          'Selecione um endereço salvo ou calcule o frete deste endereço em "Simular Frete" antes de confirmar.'
      );
      return;
    }

    const customerId = user?.id || '11111111-1111-1111-1111-111111111111';

    const selectedMethod = this.selectedPaymentMethod();
    const orderPaymentMethod =
      selectedMethod === 'CASH_ON_DELIVERY' || selectedMethod === 'CARD_ON_DELIVERY'
        ? selectedMethod
        : 'ONLINE';

    if (
      orderPaymentMethod === 'CASH_ON_DELIVERY' &&
      this.changeForAmount !== null &&
      this.changeForAmount > 0 &&
      this.changeForAmount < this.finalCartTotal()
    ) {
      this.checkoutError.set('O valor para troco deve ser maior ou igual ao total do pedido.');
      return;
    }

    this.isPlacingOrder.set(true);
    this.checkoutError.set(null);

    const draft: OrderCreateRequest = {
      customerId,
      restaurantId: restId,
      deliveryAddress: this.deliveryAddress,
      deliveryAddressId: quote?.deliveryAddressId,
      deliveryDestination: quote?.deliveryDestination,
      // Whatever the customer typed after the quoted address (apartment, reference point...)
      deliveryComplement:
        typedAddress
          .slice(quote?.addressText.length ?? typedAddress.length)
          .replace(/^[\s,-]+/, '')
          .slice(0, 100) || undefined,
      paymentMethod: orderPaymentMethod,
      changeFor:
        orderPaymentMethod === 'CASH_ON_DELIVERY' && this.changeForAmount && this.changeForAmount > 0
          ? this.changeForAmount
          : null,
      couponCode: this.appliedCoupon()?.code ?? null,
      items: this.cartService.items().map((i) => ({
        menuItemId: i.menuItemId,
        sizeId: i.sizeId,
        quantity: i.quantity,
        complements: i.complements.map((c) => ({
          complementItemId: c.complementItemId,
          quantity: c.quantity,
        })),
        notes: i.notes?.trim() || undefined,
      })),
    };

    const payload: OrderCreateRequest = {
      ...draft,
      idempotencyKey: this.checkoutAttempt.keyFor(draft),
    };

    this.orderService.createOrder(payload).subscribe({
      next: (order) => {
        this.checkoutAttempt.complete();
        this.isPlacingOrder.set(false);
        this.appliedCoupon.set(null);
        this.couponCodeInput.set('');
        this.cartService.clearCart();
        this.router.navigate(['/orders', order.id], {
          queryParams: {
            method: this.selectedPaymentMethod(),
            installments: this.selectedInstallments(),
          },
        });
      },
      error: (err: HttpErrorResponse) => {
        this.isPlacingOrder.set(false);
        const problem = err.error as ProblemDetail | undefined;
        this.checkoutError.set(
          problem?.detail || 'Não foi possível finalizar o pedido. Verifique o estoque ou login.'
        );
      },
    });
  }

  applyCoupon(): void {
    const code = this.couponCodeInput().trim().toUpperCase();
    const restId = this.cartService.restaurantId() || this.restaurantId();
    if (!code || !restId) return;

    this.isValidatingCoupon.set(true);
    this.couponError.set(null);

    this.couponService
      .validate({
        code,
        restaurantId: restId,
        subtotal: this.cartService.subtotal(),
        deliveryFee: this.cartService.deliveryFee(),
      })
      .subscribe({
        next: (res) => {
          this.isValidatingCoupon.set(false);
          this.appliedCoupon.set(res);
          this.couponCodeInput.set(res.code);
        },
        error: (err: HttpErrorResponse) => {
          this.isValidatingCoupon.set(false);
          this.appliedCoupon.set(null);
          const problem = err.error as ProblemDetail | undefined;
          this.couponError.set(problem?.detail || 'Cupom inválido ou indisponível.');
        },
      });
  }

  /** The cart sits below the menu, so its position is only final after both requests finish. */
  private scrollToCheckoutWhenLoaded(): void {
    if (!this.pendingCheckoutScroll || this.isLoadingRestaurant() || this.isLoadingMenu()) return;
    this.pendingCheckoutScroll = false;
    afterNextRender(() => this.scrollToCheckout(), { injector: this.injector });
  }

  scrollToCheckout(): void {
    this.document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  removeCoupon(): void {
    this.appliedCoupon.set(null);
    this.couponError.set(null);
    this.couponCodeInput.set('');
  }

  toggleDeliverySettings(): void {
    const next = !this.showDeliverySettings();
    this.showDeliverySettings.set(next);
    this.deliverySettingsFeedback.set(null);
    if (next) {
      const rest = this.restaurant();
      if (rest) {
        this.deliverySettingsForm.patchValue({
          baseDeliveryFee: rest.baseDeliveryFee ?? 0,
          feePerKm: rest.feePerKm ?? 1.5,
          maxDeliveryRadiusKm: rest.maxDeliveryRadiusKm ?? null,
          minOrderValue: rest.minOrderValue ?? 0,
        });
      }
    }
  }

  onSaveDeliverySettings(): void {
    const rest = this.restaurant();
    if (!rest || this.deliverySettingsForm.invalid) {
      this.deliverySettingsForm.markAllAsTouched();
      return;
    }

    const val = this.deliverySettingsForm.getRawValue();
    this.isSavingDeliverySettings.set(true);
    this.deliverySettingsFeedback.set(null);

    this.restaurantService
      .patch(rest.id, {
        baseDeliveryFee: Number(val.baseDeliveryFee ?? 0),
        feePerKm: Number(val.feePerKm ?? 1.5),
        maxDeliveryRadiusKm:
          val.maxDeliveryRadiusKm != null && String(val.maxDeliveryRadiusKm).trim() !== ''
            ? Number(val.maxDeliveryRadiusKm)
            : null,
        minOrderValue: Number(val.minOrderValue ?? 0),
      })
      .subscribe({
        next: (updated) => {
          this.restaurant.set(updated);
          this.isSavingDeliverySettings.set(false);
          this.deliverySettingsFeedback.set('Configurações de entrega salvas com sucesso!');
        },
        error: () => {
          this.isSavingDeliverySettings.set(false);
          this.deliverySettingsFeedback.set('Não foi possível salvar as configurações de entrega.');
        },
      });
  }

  toggleCouponsManager(): void {
    const next = !this.showCouponsManager();
    this.showCouponsManager.set(next);
    if (next) {
      this.loadCoupons();
    }
  }

  loadCoupons(): void {
    const restId = this.restaurantId();
    if (!restId) return;
    const req$ = this.isAdminUser()
      ? this.couponService.listAllForAdmin()
      : this.couponService.listForRestaurant(restId);
    req$.subscribe({
      next: (list) => this.coupons.set(list ?? []),
      error: () => {},
    });
  }

  onCreateCoupon(): void {
    if (this.couponForm.invalid) return;
    const val = this.couponForm.getRawValue();
    this.isSavingCoupon.set(true);
    this.couponManagerFeedback.set(null);

    const isGlobal = this.isAdminUser() && val.scope === 'PLATFORM';
    this.couponService
      .create({
        code: (val.code ?? '').trim().toUpperCase(),
        description: val.description?.trim() || undefined,
        restaurantId: isGlobal ? null : this.restaurantId(),
        discountType: (val.discountType as CouponDiscountType) ?? 'PERCENTAGE',
        discountValue: val.discountType === 'FREE_DELIVERY' ? 0 : Number(val.discountValue ?? 0),
        maxDiscount: val.discountType === 'PERCENTAGE' && val.maxDiscount ? Number(val.maxDiscount) : null,
        minOrderValue: Number(val.minOrderValue ?? 0),
        maxUses: val.maxUses ? Number(val.maxUses) : null,
        maxUsesPerUser: Math.max(1, Number(val.maxUsesPerUser ?? 1)),
      })
      .subscribe({
        next: (created) => {
          this.coupons.update((list) => [created, ...list]);
          this.isSavingCoupon.set(false);
          this.couponManagerFeedback.set(`Cupom ${created.code} criado com sucesso!`);
          this.couponForm.reset({
            code: '',
            description: '',
            scope: 'RESTAURANT',
            discountType: 'PERCENTAGE',
            discountValue: 10,
            maxDiscount: null,
            minOrderValue: 0,
            maxUses: 100,
            maxUsesPerUser: 1,
          });
        },
        error: (err: HttpErrorResponse) => {
          this.isSavingCoupon.set(false);
          const problem = err.error as ProblemDetail | undefined;
          this.couponManagerFeedback.set(problem?.detail || 'Erro ao criar cupom.');
        },
      });
  }

  onToggleCoupon(coupon: CouponResponse): void {
    this.couponService.toggleActive(coupon.id).subscribe({
      next: (updated) => {
        this.coupons.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
      },
    });
  }

  onDeleteCoupon(coupon: CouponResponse): void {
    this.couponService.delete(coupon.id).subscribe({
      next: () => {
        this.coupons.update((list) => list.filter((c) => c.id !== coupon.id));
      },
    });
  }
}
