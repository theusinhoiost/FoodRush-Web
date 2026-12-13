import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideBanknote,
  lucideBellRing,
  lucideCheck,
  lucideCheckCircle2,
  lucideChefHat,
  lucideCreditCard,
  lucideFlame,
  lucideMapPin,
  lucideSparkles,
  lucideStore,
  lucideUtensils,
  lucideZap,
} from '@ng-icons/lucide';
import { AuthService } from '../../core/services/auth.service';
import { UserResponse } from '../../core/models';
import { LandingComponent } from './landing.component';

describe('LandingComponent', () => {
  let currentUserSignal: ReturnType<typeof signal<UserResponse | null>>;

  beforeEach(async () => {
    currentUserSignal = signal<UserResponse | null>(null);

    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [
        provideRouter([]),
        provideIcons({
          lucideArrowRight,
          lucideBanknote,
          lucideBellRing,
          lucideCheck,
          lucideCheckCircle2,
          lucideChefHat,
          lucideCreditCard,
          lucideFlame,
          lucideMapPin,
          lucideSparkles,
          lucideStore,
          lucideUtensils,
          lucideZap,
        }),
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

  it('should render FoodRush hero, trial badge, and calculate savings accurately', () => {
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('sem taxas abusivas');
    expect(el.textContent).toContain('30 dias grátis');

    // Default: R$ 15.000 * 27% = R$ 4.050,00 - R$ 99,90 = R$ 3.950,10 / mês
    const monthlySavings = el.querySelector('[data-testid="monthly-savings"]')?.textContent ?? '';
    expect(monthlySavings).toMatch(/3[.,]950[.,]10/);

    // Update revenue to R$ 20.000 via component handler -> 20.000 * 27% = 5.400 - 99,90 = 5.300,10
    fixture.componentInstance.onRevenueChange(20000);
    fixture.detectChanges();
    const updatedSavings = el.querySelector('[data-testid="monthly-savings"]')?.textContent ?? '';
    expect(updatedSavings).toMatch(/5[.,]300[.,]10/);
  });

  it('should hide partner CTA and show KDS shortcut for RESTAURANT role', () => {
    currentUserSignal.set({
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Carlos Proprietário',
      email: 'restaurante@foodrush.com',
      phone: '11993334444',
      role: 'RESTAURANT',
      active: true,
    });

    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Começar 30 Dias Grátis');
    expect(text).toContain('Ir para Painel KDS');
  });
});
