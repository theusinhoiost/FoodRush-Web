import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideBike,
  lucideCheckCircle2,
  lucideChevronRight,
  lucideClock,
  lucideExternalLink,
  lucideFlame,
  lucideMap,
  lucideMapPin,
  lucideNavigation,
  lucidePizza,
  lucidePlus,
  lucideRefreshCw,
  lucideSearch,
  lucideSparkles,
  lucideStar,
  lucideStore,
  lucideUtensils,
  lucideX,
  lucideZap,
} from '@ng-icons/lucide';
import { RestaurantListComponent } from './restaurant-list.component';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AddressService } from '../../../core/services/address.service';
import { AuthService } from '../../../core/services/auth.service';
import { RestaurantResponse, UserResponse } from '../../../core/models';

describe('RestaurantListComponent (RBAC ownership)', () => {
  const carlosOwner: UserResponse = {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Carlos Proprietário',
    email: 'restaurante@foodrush.com',
    phone: '11993334444',
    role: 'RESTAURANT',
    active: true,
  };

  const adminUser: UserResponse = {
    id: '44444444-4444-4444-4444-444444444444',
    name: 'Admin FoodRush',
    email: 'admin@foodrush.com',
    phone: '11997778888',
    role: 'ADMIN',
    active: true,
  };

  const clientUser: UserResponse = {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Matheus Cliente',
    email: 'cliente@foodrush.com',
    phone: '11991112222',
    role: 'CLIENT',
    active: true,
  };

  const mockRestaurants: RestaurantResponse[] = [
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
      ownerId: '22222222-2222-2222-2222-222222222222',
      tradeName: 'FoodRush Burger Artesanal',
      cnpj: '48555407000133',
      baseDeliveryFee: 6.9,
      isOpen: true,
      bannerUrl: 'https://images.example.com/burger-banner.jpg',
    },
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
      ownerId: '55555555-5555-5555-5555-555555555555',
      tradeName: 'Pizzaria Bella Napoli',
      cnpj: '11222333000181',
      baseDeliveryFee: 8.5,
      isOpen: true,
      bannerUrl: 'https://images.example.com/pizza-banner.jpg',
    },
  ];

  let currentUserSignal: ReturnType<typeof signal<UserResponse | null>>;
  let findAll: () => Observable<RestaurantResponse[]>;
  let toggleOpenStatusSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    currentUserSignal = signal<UserResponse | null>(carlosOwner);
    findAll = () => of(mockRestaurants);
    toggleOpenStatusSpy = vi.fn((id: string) => {
      const target = mockRestaurants.find((r) => r.id === id)!;
      return of({ ...target, isOpen: !target.isOpen });
    });

    await TestBed.configureTestingModule({
      imports: [RestaurantListComponent],
      providers: [
        provideRouter([]),
        provideIcons({
          lucideArrowRight,
          lucideBike,
          lucideCheckCircle2,
          lucideChevronRight,
          lucideClock,
          lucideExternalLink,
          lucideFlame,
          lucideMap,
          lucideMapPin,
          lucideNavigation,
          lucidePizza,
          lucidePlus,
          lucideRefreshCw,
          lucideSearch,
          lucideSparkles,
          lucideStar,
          lucideStore,
          lucideUtensils,
          lucideX,
          lucideZap,
        }),
        {
          provide: RestaurantService,
          useValue: {
            findAll: () => findAll(),
            findNearby: () => of(mockRestaurants),
            toggleOpenStatus: toggleOpenStatusSpy,
          },
        },
        {
          provide: AddressService,
          useValue: {
            geocodePreview: () => of(null),
          },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUserSignal.asReadonly(),
            isAuthenticated: () => currentUserSignal() !== null,
          },
        },
      ],
    }).compileComponents();
  });

  it('should show toggle button only for restaurants owned by the logged-in RESTAURANT user', () => {
    const fixture = TestBed.createComponent(RestaurantListComponent);
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('[hlmCard]')) as HTMLElement[];
    const burgerCard = cards.find((el) => el.textContent?.includes('FoodRush Burger Artesanal'));
    const pizzaCard = cards.find((el) => el.textContent?.includes('Pizzaria Bella Napoli'));

    expect(burgerCard?.textContent).toContain('Fechar Loja');
    expect(pizzaCard?.textContent).not.toContain('Fechar Loja');
    expect(pizzaCard?.textContent).not.toContain('Abrir Loja');
  });

  it('should not call toggleOpenStatus when RESTAURANT user attempts to toggle another owner restaurant', () => {
    const fixture = TestBed.createComponent(RestaurantListComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.onToggleStatus(mockRestaurants[1]);

    expect(toggleOpenStatusSpy).not.toHaveBeenCalled();
  });

  it('should show toggle button on all restaurants for ADMIN user', () => {
    currentUserSignal.set(adminUser);
    const fixture = TestBed.createComponent(RestaurantListComponent);
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('[hlmCard]')) as HTMLElement[];
    const burgerCard = cards.find((el) => el.textContent?.includes('FoodRush Burger Artesanal'));
    const pizzaCard = cards.find((el) => el.textContent?.includes('Pizzaria Bella Napoli'));

    expect(burgerCard?.textContent).toContain('Fechar Loja');
    expect(pizzaCard?.textContent).toContain('Fechar Loja');
  });

  it('should hide toggle button on all restaurants for CLIENT user', () => {
    currentUserSignal.set(clientUser);
    const fixture = TestBed.createComponent(RestaurantListComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Fechar Loja');
    expect(text).not.toContain('Abrir Loja');
    expect(text).not.toContain('Minha Loja');
  });

  it('should highlight and pin the owned restaurant first for a RESTAURANT user', () => {
    const marinaOwner: UserResponse = {
      id: '55555555-5555-5555-5555-555555555555',
      name: 'Marina Proprietária',
      email: 'pizzaria@foodrush.com',
      phone: '11994445555',
      role: 'RESTAURANT',
      active: true,
    };
    currentUserSignal.set(marinaOwner);

    const fixture = TestBed.createComponent(RestaurantListComponent);
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('[hlmCard]')) as HTMLElement[];
    expect(cards.length).toBe(2);

    // Pizzaria Bella Napoli (second in API list) must be pinned first for Marina
    expect(cards[0].textContent).toContain('Pizzaria Bella Napoli');
    expect(cards[0].textContent).toContain('Minha Loja');
    expect(cards[0].textContent).toContain('Gerenciar Loja');
    expect(cards[0].className).toContain('ring-4');

    // Other restaurant is subtly dimmed for RESTAURANT user
    expect(cards[1].textContent).toContain('FoodRush Burger Artesanal');
    expect(cards[1].textContent).not.toContain('Minha Loja');
    expect(cards[1].textContent).toContain('Ver Cardápio');
    expect(cards[1].className).toContain('opacity-65');
    expect(cards[0].className).not.toContain('opacity-65');
  });

  describe('carregando, vazio e erro', () => {
    const EMPTY = 'Nenhum restaurante encontrado';

    it('durante a busca mostra spinner, sem "0" nem estado vazio', () => {
      const response = new Subject<RestaurantResponse[]>();
      findAll = () => response;
      const fixture = TestBed.createComponent(RestaurantListComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const openCount = el.querySelector('[data-testid="open-count"]')!;

      expect(el.textContent).toContain('Buscando restaurantes...');
      expect(el.textContent).not.toContain(EMPTY);
      expect(el.textContent).not.toContain('estabelecimento(s)');
      expect(openCount.querySelector('.animate-spin')).not.toBeNull();
      expect(openCount.textContent).not.toContain('0');

      response.next(mockRestaurants);
      fixture.detectChanges();
      expect(openCount.textContent).toContain('2');
      expect(openCount.querySelector('.animate-spin')).toBeNull();
      expect(el.textContent).toContain('estabelecimento(s)');
    });

    it('mostra o estado vazio só quando a API responde uma lista vazia', () => {
      findAll = () => of([]);
      const fixture = TestBed.createComponent(RestaurantListComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(EMPTY);
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    it('erro de rede mostra aviso com nova tentativa, sem parecer lista vazia', () => {
      findAll = () => throwError(() => new Error('offline'));
      const fixture = TestBed.createComponent(RestaurantListComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const alert = el.querySelector('[role="alert"]')!;

      expect(alert.textContent).toContain('Não foi possível conectar');
      expect(el.textContent).not.toContain(EMPTY);
      expect(el.querySelector('[data-testid="open-count"]')!.textContent).toContain('—');

      findAll = () => of(mockRestaurants);
      alert.querySelector('button')!.click();
      fixture.detectChanges();
      expect(el.querySelector('[role="alert"]')).toBeNull();
      expect(el.textContent).toContain('Pizzaria Bella Napoli');
    });
  });
});
